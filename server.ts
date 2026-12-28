import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGES = 4;
const MAX_IMAGE_BASE64_LENGTH = 5_500_000; // ~4 MB binary image
const GEMINI_MODEL = 'gemini-helium';
const GEMINI_TIMEOUT_MS = 45_000;

interface ImagePayload {
  data: string;
  mimeType: string;
  name?: string;
}

interface ExtractedLabelResponse {
  productName: string | null;
  printedStorageInstructions: string | null;
  minTempC: number | null;
  minTempInclusive: boolean;
  maxTempC: number | null;
  maxTempInclusive: boolean;
  doNotFreeze: boolean | null;
  doNotRefrigerate: boolean | null;
  qualitativeWarnings: string[];
  expiryRaw: string | null;
  expiryNormalized: string | null;
  isDemoPackaging: boolean;
  uncertainties: string[];
  modelUsed: string;
  processedImageCount: number;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error('GEMINI_API_KEY_MISSING');
    (err as Error & { statusCode?: number; code?: string }).statusCode = 503;
    (err as Error & { statusCode?: number; code?: string }).code = 'GEMINI_API_KEY_MISSING';
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
      timeout: GEMINI_TIMEOUT_MS,
      retryOptions: { attempts: 1 },
    },
  });
}

function sanitizeNullableString(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed || trimmed.toLowerCase() === 'null' || trimmed.toLowerCase() === 'n/a') {
    return null;
  }
  return trimmed;
}

function sanitizeNullableTemp(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) {
    if (val >= -50 && val <= 100) {
      return Math.round(val * 10) / 10;
    }
    return null;
  }
  return null;
}

function sanitizeNullableBoolean(val: unknown): boolean | null {
  if (typeof val === 'boolean') return val;
  return null;
}

function sanitizeStringList(val: unknown, maxItems = 8): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim())
    .slice(0, maxItems);
}

function sanitizeExpiryNormalized(val: unknown): string | null {
  const str = sanitizeNullableString(val);
  if (!str) return null;
  if (/^\d{4}-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?$/.test(str)) {
    return str;
  }
  return null;
}

function inferBoundInclusivity(
  text: string | null,
  side: 'min' | 'max',
  modelFlag: unknown
): boolean {
  if (text) {
    if (side === 'max') {
      if (/\b(not exceeding|do not exceed|up to|at most|no more than|or below|or less)\b|<=|≤/i.test(text)) {
        return true;
      }
      if (/\b(below|under|less than)\b|(?<!=)</i.test(text)) {
        return false;
      }
    } else {
      if (/\b(at least|not below|no less than|or above|or more)\b|>=|≥|\bto\b/i.test(text)) {
        return true;
      }
      if (/\b(above|over|greater than|more than)\b|(?<!=)>/i.test(text)) {
        return false;
      }
    }
  }
  if (typeof modelFlag === 'boolean') return modelFlag;
  return true;
}

function buildExtractionSchema() {
  return {
    type: 'object',
    properties: {
      productName: {
        type: ['string', 'null'],
        description:
          'Exact product name printed on the packaging (including form/strength/volume if visible). Null if unreadable or absent.',
      },
      printedStorageInstructions: {
        type: ['string', 'null'],
        description:
          'Verbatim storage and handling text copied exactly as printed on the packaging, keeping original language and units. Null if no storage instructions are visible.',
      },
      minTempC: {
        type: ['number', 'null'],
        description:
          'Explicit lower temperature limit in Celsius ONLY if a numeric lower limit is printed (e.g. 2 for "2°C to 8°C", or converted from explicit °F). Leave null for "Store below 25°C" or "Do not freeze" without a printed number. Never assume 0°C.',
      },
      minTempInclusive: {
        type: 'boolean',
        description:
          'False ONLY if wording is strictly exclusive like "above 2°C" (> 2°C). True for inclusive wording like "2°C to 8°C", "at least 2°C", or "not below 2°C".',
      },
      maxTempC: {
        type: ['number', 'null'],
        description:
          'Explicit upper temperature limit in Celsius ONLY if a numeric upper limit is printed (e.g. 25 for "Store below 25°C" or "Do not store above 30°C", or converted from explicit °F). Leave null if absent or unclear.',
      },
      maxTempInclusive: {
        type: 'boolean',
        description:
          'False if wording is strictly exclusive like "below 25°C" or "under 25°C" (< 25°C). True if wording allows equality like "not exceeding 25°C", "up to 25°C", "≤ 25°C", or "2°C to 8°C".',
      },
      doNotFreeze: {
        type: ['boolean', 'null'],
        description:
          'True if text explicitly states "Do not freeze" or equivalent, false only if text explicitly requires freezing, otherwise null.',
      },
      doNotRefrigerate: {
        type: ['boolean', 'null'],
        description:
          'True if text explicitly states "Do not refrigerate" or equivalent, false only if text explicitly instructs refrigeration, otherwise null.',
      },
      qualitativeWarnings: {
        type: 'array',
        items: { type: 'string' },
        description:
          'Separate non-numeric handling warnings printed on the label (e.g. "Do not freeze", "Protect from direct sunlight", "Keep bottle tightly closed", "Keep away from moisture"). Keep exact phrasing without inventing warnings.',
      },
      expiryRaw: {
        type: ['string', 'null'],
        description:
          'Exact expiry text as printed (e.g. "EXP 11/2027"). Null if not visible or unreadable.',
      },
      expiryNormalized: {
        type: ['string', 'null'],
        description:
          'Unambiguous ISO date formatted strictly as YYYY-MM or YYYY-MM-DD when clearly readable. Otherwise null.',
      },
      isDemoPackaging: {
        type: 'boolean',
        description:
          'True only if the packaging explicitly states it is demo, fictional, or sample packaging.',
      },
      uncertainties: {
        type: 'array',
        items: { type: 'string' },
        description:
          'Short plain-language notes about missing sides, glare, unreadable text, unit conversions, or limits that are not numerically specified.',
      },
    },
    required: [
      'productName',
      'printedStorageInstructions',
      'minTempC',
      'minTempInclusive',
      'maxTempC',
      'maxTempInclusive',
      'doNotFreeze',
      'doNotRefrigerate',
      'qualitativeWarnings',
      'expiryRaw',
      'expiryNormalized',
      'isDemoPackaging',
      'uncertainties',
    ],
  };
}

function parseRawJson(text: string): Record<string, unknown> {
  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned) as Record<string, unknown>;
}

function formatDateInTimeZone(date: Date, timeZone: string): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

function shiftIsoDate(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function isValidIsoDate(val: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const [y, m, d] = val.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() + 1 === m &&
    dt.getUTCDate() === d
  );
}

function diffIsoDaysInclusive(startDate: string, endDate: string): number {
  const [sy, sm, sd] = startDate.split('-').map(Number);
  const [ey, em, ed] = endDate.split('-').map(Number);
  const startMs = Date.UTC(sy, sm - 1, sd);
  const endMs = Date.UTC(ey, em - 1, ed);
  return Math.floor((endMs - startMs) / 86_400_000) + 1;
}

function buildExpectedLocalHours(startDate: string, days: number): string[] {
  const slots: string[] = [];
  for (let d = 0; d < days; d += 1) {
    const dateStr = shiftIsoDate(startDate, d);
    for (let h = 0; h < 24; h += 1) {
      slots.push(`${dateStr}T${String(h).padStart(2, '0')}:00`);
    }
  }
  return slots;
}

function resolveLocalToday(timeZone: string): string {
  try {
    return formatDateInTimeZone(new Date(), timeZone);
  } catch {
    return formatDateInTimeZone(new Date(), 'UTC');
  }
}

function resolveLocalNowParts(
  now: Date,
  timeZone: string
): { date: string; hour: number; minute: number; localTimeLabel: string } {
  let effectiveTz = timeZone;
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: effectiveTz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);
  } catch {
    effectiveTz = 'UTC';
    parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: effectiveTz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);
  }

  const getPart = (type: string): string =>
    parts.find((p) => p.type === type)?.value ?? '00';
  const year = getPart('year');
  const month = getPart('month');
  const day = getPart('day');
  const rawHour = Number(getPart('hour'));
  const hour = Number.isFinite(rawHour) ? (rawHour === 24 ? 0 : rawHour) : 0;
  const rawMin = Number(getPart('minute'));
  const minute = Number.isFinite(rawMin) ? rawMin : 0;
  const date = `${year}-${month}-${day}`;
  const localTimeLabel = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  return { date, hour, minute, localTimeLabel };
}

interface OpenMeteoHourlyPayload {
  latitude?: number;
  longitude?: number;
  timezone?: string;
  utc_offset_seconds?: number;
  hourly?: {
    time?: unknown[];
    temperature_2m?: unknown[];
    is_day?: unknown[];
  };
}

type WeatherSourceId = 'open_meteo_forecast' | 'open_meteo_archive';

interface ParsedHourlyPoint {
  tempC: number | null;
  isDay: boolean | null;
  source: WeatherSourceId;
}

async function fetchOpenMeteoSegment(params: {
  source: WeatherSourceId;
  endpoint: string;
  lat: number;
  lon: number;
  tz: string;
  startDate: string;
  endDate: string;
  timeoutMs: number;
}): Promise<OpenMeteoHourlyPayload> {
  const url = new URL(params.endpoint);
  url.searchParams.set('latitude', String(params.lat));
  url.searchParams.set('longitude', String(params.lon));
  url.searchParams.set('start_date', params.startDate);
  url.searchParams.set('end_date', params.endDate);
  url.searchParams.set('hourly', 'temperature_2m,is_day');
  url.searchParams.set('timezone', params.tz || 'auto');

  const upstream = await fetch(url.toString(), {
    signal: AbortSignal.timeout(params.timeoutMs),
    headers: { Accept: 'application/json' },
  });

  if (!upstream.ok) {
    const errText = await upstream.text().catch(() => '');
    const err = new Error(
      `Open-Meteo ${params.source === 'open_meteo_archive' ? 'Historical Archive' : 'Forecast'} API returned HTTP ${upstream.status}${errText ? `: ${errText.slice(0, 140)}` : '.'}`
    );
    (err as Error & { statusCode?: number; code?: string }).statusCode = 502;
    (err as Error & { statusCode?: number; code?: string }).code =
      params.source === 'open_meteo_archive' ? 'ARCHIVE_UPSTREAM_ERROR' : 'FORECAST_UPSTREAM_ERROR';
    throw err;
  }

  return (await upstream.json()) as OpenMeteoHourlyPayload;
}

const app = express();
app.disable('x-powered-by');
// Keep browser-visible API responses out of shared caches and prevent MIME sniffing.
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (req.path.startsWith('/api/')) res.setHeader('Cache-Control', 'no-store');
  next();
});
// Per-instance limits bound public model usage before parsing potentially large bodies.
// They complement, rather than replace, a restricted API key and cloud quotas.
let extractionWindowStarted = Date.now();
let extractionRequests = 0;
let activeExtractions = 0;
app.post('/api/extract-label', (_req, res, next) => {
  const now = Date.now();
  if (now - extractionWindowStarted >= 60_000) {
    extractionWindowStarted = now;
    extractionRequests = 0;
  }
  if (extractionRequests >= 20 || activeExtractions >= 4) {
    res.setHeader('Retry-After', '60');
    res.status(429).json({ errorCode: 'RATE_LIMITED', message: 'The scanner is busy. Please try again shortly.' });
    return;
  }
  extractionRequests += 1;
  activeExtractions += 1;
  let released = false;
  const release = () => { if (!released) { released = true; activeExtractions -= 1; } };
  res.once('finish', release);
  res.once('close', release);
  next();
});
app.use(express.json({ limit: '16mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  const key = process.env.GEMINI_API_KEY;
  res.json({
    ok: true,
    geminiConfigured: Boolean(key && key.trim() !== '' && key !== 'MY_GEMINI_API_KEY'),
  });
});

app.get('/api/geocode', async (req: Request, res: Response) => {
  const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const lang = req.query.lang === 'hi' ? 'hi' : 'en';

  if (rawQuery.length < 2) {
    res.status(400).json({
      errorCode: 'QUERY_TOO_SHORT',
      message: 'Please enter at least 2 characters to search for a city.',
    });
    return;
  }

  if (rawQuery.length > 100) {
    res.status(400).json({
      errorCode: 'QUERY_TOO_LONG',
      message: 'Search query is too long.',
    });
    return;
  }

  try {
    const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
    url.searchParams.set('name', rawQuery);
    url.searchParams.set('count', '8');
    url.searchParams.set('language', lang);
    url.searchParams.set('format', 'json');

    const upstream = await fetch(url.toString(), {
      signal: AbortSignal.timeout(10_000),
      headers: { Accept: 'application/json' },
    });

    if (!upstream.ok) {
      res.status(502).json({
        errorCode: 'GEOCODE_UPSTREAM_ERROR',
        message: `Open-Meteo geocoding returned HTTP ${upstream.status}.`,
      });
      return;
    }

    const data = (await upstream.json()) as {
      results?: Array<{
        id: number;
        name: string;
        admin1?: string;
        country?: string;
        country_code?: string;
        latitude: number;
        longitude: number;
        timezone?: string;
        population?: number;
      }>;
    };

    const results = (data.results ?? [])
      .filter(
        (r) =>
          typeof r.latitude === 'number' &&
          typeof r.longitude === 'number' &&
          typeof r.name === 'string'
      )
      .map((r) => ({
        id: r.id,
        name: r.name,
        admin1: r.admin1 ?? null,
        country: r.country ?? '',
        countryCode: r.country_code ?? null,
        latitude: r.latitude,
        longitude: r.longitude,
        timezone: r.timezone || 'UTC',
        population: typeof r.population === 'number' ? r.population : null,
      }));

    res.json({ results });
  } catch (err: unknown) {
    console.error('[geocode] error:', (err as Error)?.message?.slice(0, 160));
    res.status(502).json({
      errorCode: 'GEOCODE_FAILED',
      message: 'Could not reach Open-Meteo city search right now. Please try again.',
    });
  }
});

const MAX_WEATHER_RANGE_DAYS = 366;
const RECENT_FORECAST_LOOKBACK_DAYS = 31;
const FORECAST_MAX_PAST_DAYS = 90;
const ARCHIVE_MIN_DATE = '1940-01-01';
const ARCHIVE_LAG_DAYS = 6; // Open-Meteo Archive API documented ~5-day reanalysis lag

app.get('/api/weather', async (req: Request, res: Response) => {
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);
  const requestedTz = typeof req.query.tz === 'string' && req.query.tz.trim() ? req.query.tz.trim() : 'auto';
  const rawStart = typeof req.query.start_date === 'string' ? req.query.start_date.trim() : '';
  const rawEnd = typeof req.query.end_date === 'string' ? req.query.end_date.trim() : '';
  const rawDays = typeof req.query.days === 'string' ? Number(req.query.days) : NaN;

  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    res.status(400).json({
      errorCode: 'INVALID_LATITUDE',
      message: 'Latitude must be between -90 and 90.',
    });
    return;
  }

  if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
    res.status(400).json({
      errorCode: 'INVALID_LONGITUDE',
      message: 'Longitude must be between -180 and 180.',
    });
    return;
  }

  if ((rawStart && !rawEnd) || (!rawStart && rawEnd)) {
    res.status(400).json({
      errorCode: 'INCOMPLETE_DATE_RANGE',
      message: 'Both start_date and end_date are required when specifying a custom period.',
    });
    return;
  }

  if (rawStart && rawEnd) {
    if (!isValidIsoDate(rawStart) || !isValidIsoDate(rawEnd)) {
      res.status(400).json({
        errorCode: 'INVALID_DATE_FORMAT',
        message: 'Dates must be valid calendar dates formatted as YYYY-MM-DD.',
      });
      return;
    }
    if (rawStart > rawEnd) {
      res.status(400).json({
        errorCode: 'INVALID_DATE_ORDER',
        message: 'Start date cannot be after end date.',
      });
      return;
    }
    const spanDays = diffIsoDaysInclusive(rawStart, rawEnd);
    if (spanDays > MAX_WEATHER_RANGE_DAYS) {
      res.status(400).json({
        errorCode: 'RANGE_TOO_LARGE',
        message: `Selected period (${spanDays} days) exceeds the ${MAX_WEATHER_RANGE_DAYS}-day maximum.`,
      });
      return;
    }
  } else if (req.query.days !== undefined) {
    if (!Number.isInteger(rawDays) || rawDays < 1 || rawDays > MAX_WEATHER_RANGE_DAYS) {
      res.status(400).json({
        errorCode: 'INVALID_DAYS_PARAM',
        message: `days must be a whole number between 1 and ${MAX_WEATHER_RANGE_DAYS}.`,
      });
      return;
    }
  }

  try {
    // Establish initial localToday for date clamping (re-verified against API response timezone below)
    const initialTz = requestedTz !== 'auto' ? requestedTz : 'UTC';
    const initialLocalToday = resolveLocalToday(initialTz);
    const initialLocalYesterday = shiftIsoDate(initialLocalToday, -1);

    const requestedDaysInitial = rawStart && rawEnd
      ? diffIsoDaysInclusive(rawStart, rawEnd)
      : Number.isInteger(rawDays)
        ? rawDays
        : 30;
    const requestedEndDate = rawEnd || initialLocalYesterday;
    const requestedStartDate = rawStart || shiftIsoDate(requestedEndDate, -(requestedDaysInitial - 1));
    const requestedDays = diffIsoDaysInclusive(requestedStartDate, requestedEndDate);

    // Clamp only the UPSTREAM fetch window so we never fail on future/pre-1940 dates.
    // The expectedSlots array keeps the FULL requested range so missing periods remain null (inconclusive).
    const recentThreshold = shiftIsoDate(initialLocalToday, -RECENT_FORECAST_LOOKBACK_DAYS);
    const forecastPastFloor = shiftIsoDate(initialLocalToday, -FORECAST_MAX_PAST_DAYS);
    const archiveCutoff = shiftIsoDate(initialLocalToday, -ARCHIVE_LAG_DAYS);

    const fetchStart = requestedStartDate < ARCHIVE_MIN_DATE ? ARCHIVE_MIN_DATE : requestedStartDate;
    const fetchEnd = requestedEndDate > initialLocalYesterday ? initialLocalYesterday : requestedEndDate;

    type SegmentRequest = {
      source: WeatherSourceId;
      endpoint: string;
      label: string;
      startDate: string;
      endDate: string;
      timeoutMs: number;
    };

    const segments: SegmentRequest[] = [];

    if (fetchStart <= fetchEnd) {
      // Preserve recent-weather Forecast API integration when the entire fetchable range is recent
      if (fetchStart >= recentThreshold) {
        segments.push({
          source: 'open_meteo_forecast',
          endpoint: 'https://api.open-meteo.com/v1/forecast',
          label: 'Open-Meteo Forecast API (recent hourly weather)',
          startDate: fetchStart,
          endDate: fetchEnd,
          timeoutMs: 12_000,
        });
      } else {
        // Longer or older period: use Open-Meteo documented Historical Archive API
        const archiveEnd = fetchEnd < archiveCutoff ? fetchEnd : archiveCutoff;
        if (fetchStart <= archiveEnd) {
          segments.push({
            source: 'open_meteo_archive',
            endpoint: 'https://archive-api.open-meteo.com/v1/archive',
            label: 'Open-Meteo Historical Archive API (ERA5 reanalysis)',
            startDate: fetchStart,
            endDate: archiveEnd,
            timeoutMs: 20_000,
          });
        }

        // Bridge recent tail past the Archive API's ~5-day reanalysis delay using the Forecast API
        if (fetchEnd > archiveCutoff) {
          const tailStartCandidate = shiftIsoDate(archiveCutoff, 1);
          const tailStart = fetchStart > tailStartCandidate ? fetchStart : tailStartCandidate;
          if (tailStart >= forecastPastFloor && tailStart <= fetchEnd) {
            segments.push({
              source: 'open_meteo_forecast',
              endpoint: 'https://api.open-meteo.com/v1/forecast',
              label: 'Open-Meteo Forecast API (recent tail past archive delay)',
              startDate: tailStart,
              endDate: fetchEnd,
              timeoutMs: 12_000,
            });
          }
        }
      }
    }

    const segmentResults = await Promise.all(
      segments.map(async (seg) => {
        const payload = await fetchOpenMeteoSegment({
          source: seg.source,
          endpoint: seg.endpoint,
          lat,
          lon,
          tz: requestedTz,
          startDate: seg.startDate,
          endDate: seg.endDate,
          timeoutMs: seg.timeoutMs,
        });
        return { seg, payload };
      })
    );

    const primaryPayload = segmentResults[0]?.payload;
    const resolvedTz =
      typeof primaryPayload?.timezone === 'string' && primaryPayload.timezone.trim() !== ''
        ? primaryPayload.timezone
        : requestedTz !== 'auto'
          ? requestedTz
          : 'UTC';
    const localToday = resolveLocalToday(resolvedTz);

    // Deduplicated timestamp map. If both endpoints return the same hour,
    // Archive reanalysis takes precedence over Forecast unless Archive has null.
    const byTime = new Map<string, ParsedHourlyPoint>();
    let duplicateTimestampsDeduplicated = 0;

    for (const { seg, payload } of segmentResults) {
      const times = Array.isArray(payload.hourly?.time) ? payload.hourly!.time! : [];
      const temps = Array.isArray(payload.hourly?.temperature_2m)
        ? payload.hourly!.temperature_2m!
        : [];
      const isDayArr = Array.isArray(payload.hourly?.is_day) ? payload.hourly!.is_day! : [];

      for (let i = 0; i < times.length; i += 1) {
        const t = times[i];
        if (typeof t !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:00$/.test(t)) continue;
        const rawTemp = temps[i];
        const tempC = typeof rawTemp === 'number' && Number.isFinite(rawTemp) ? rawTemp : null;
        const rawDay = isDayArr[i];
        const isDay = rawDay === 1 ? true : rawDay === 0 ? false : null;

        const existing = byTime.get(t);
        if (!existing) {
          byTime.set(t, { tempC, isDay, source: seg.source });
        } else {
          duplicateTimestampsDeduplicated += 1;
          const preferNew =
            (existing.tempC === null && tempC !== null) ||
            (seg.source === 'open_meteo_archive' &&
              existing.source !== 'open_meteo_archive' &&
              tempC !== null);
          if (preferNew) {
            byTime.set(t, {
              tempC: tempC !== null ? tempC : existing.tempC,
              isDay: isDay !== null ? isDay : existing.isDay,
              source: seg.source,
            });
          } else if (existing.isDay === null && isDay !== null) {
            byTime.set(t, {
              tempC: existing.tempC,
              isDay,
              source: existing.source,
            });
          }
        }
      }
    }

    const expectedSlots = buildExpectedLocalHours(requestedStartDate, requestedDays);

    let validTempSamples = 0;
    let validDaylightSamples = 0;
    let missingTempSamples = 0;
    let missingDaylightSamples = 0;
    let availableStartDate: string | null = null;
    let availableEndDate: string | null = null;

    const perDateValidCount = new Map<string, number>();
    const breakdownMap = new Map<
      WeatherSourceId,
      { startDate: string; endDate: string; hourCount: number }
    >();

    const hourly = expectedSlots.map((slot) => {
      const dateStr = slot.slice(0, 10);
      const match = byTime.get(slot);
      const tempC = match ? match.tempC : null;
      const isDay = match ? match.isDay : null;
      const source: WeatherSourceId | null = match && tempC !== null ? match.source : null;

      if (!perDateValidCount.has(dateStr)) {
        perDateValidCount.set(dateStr, 0);
      }

      if (tempC !== null) {
        validTempSamples += 1;
        perDateValidCount.set(dateStr, (perDateValidCount.get(dateStr) ?? 0) + 1);
        if (availableStartDate === null) availableStartDate = dateStr;
        availableEndDate = dateStr;
        if (source) {
          const prev = breakdownMap.get(source);
          if (!prev) {
            breakdownMap.set(source, { startDate: dateStr, endDate: dateStr, hourCount: 1 });
          } else {
            prev.endDate = dateStr;
            prev.hourCount += 1;
          }
        }
      } else {
        missingTempSamples += 1;
      }

      if (isDay !== null) validDaylightSamples += 1;
      else missingDaylightSamples += 1;

      return {
        time: slot,
        date: dateStr,
        hour: Number(slot.slice(11, 13)),
        tempC,
        isDay,
        source,
      };
    });

    let unavailableDatesCount = 0;
    let partialDatesCount = 0;
    for (const count of perDateValidCount.values()) {
      if (count === 0) unavailableDatesCount += 1;
      else if (count < 24) partialDatesCount += 1;
    }

    const expectedSamples = expectedSlots.length;
    const coveragePercent =
      expectedSamples > 0 ? Math.round((validTempSamples / expectedSamples) * 1000) / 10 : 0;

    const sourceBreakdown = Array.from(breakdownMap.entries()).map(([source, info]) => ({
      source,
      label:
        source === 'open_meteo_archive'
          ? 'Open-Meteo Historical Archive API (ERA5)'
          : 'Open-Meteo Forecast API (recent weather)',
      endpoint:
        source === 'open_meteo_archive'
          ? 'https://archive-api.open-meteo.com/v1/archive'
          : 'https://api.open-meteo.com/v1/forecast',
      startDate: info.startDate,
      endDate: info.endDate,
      hourCount: info.hourCount,
    }));

    const sourcesUsed = sourceBreakdown.map((s) => s.source);
    const dataSource =
      sourcesUsed.length === 2
        ? 'Open-Meteo Historical Archive + Forecast APIs (temperature_2m, is_day)'
        : sourcesUsed[0] === 'open_meteo_archive'
          ? 'Open-Meteo Historical Archive API (temperature_2m, is_day)'
          : sourcesUsed[0] === 'open_meteo_forecast'
            ? 'Open-Meteo Forecast API (temperature_2m, is_day)'
            : 'Open-Meteo (no completed data available for requested period)';

    res.json({
      latitude: typeof primaryPayload?.latitude === 'number' ? primaryPayload.latitude : lat,
      longitude: typeof primaryPayload?.longitude === 'number' ? primaryPayload.longitude : lon,
      timezone: resolvedTz,
      utcOffsetSeconds:
        typeof primaryPayload?.utc_offset_seconds === 'number'
          ? primaryPayload.utc_offset_seconds
          : 0,
      localToday,
      requestedDays,
      requestedStartDate,
      requestedEndDate,
      availableStartDate,
      availableEndDate,
      startDate: requestedStartDate,
      endDate: requestedEndDate,
      expectedSamples,
      validTempSamples,
      validDaylightSamples,
      missingTempSamples,
      missingDaylightSamples,
      unavailableDatesCount,
      partialDatesCount,
      duplicateTimestampsDeduplicated,
      coveragePercent,
      sourcesUsed,
      sourceBreakdown,
      dataSource,
      licenseUrl: 'https://open-meteo.com/en/license',
      hourly,
    });
  } catch (err: unknown) {
    const errorObj = err as Error & { code?: string };
    console.error('[weather] error:', errorObj?.code || '', errorObj?.message?.slice(0, 180));
    res.status(502).json({
      errorCode: errorObj?.code || 'WEATHER_FAILED',
      message:
        errorObj?.message && /Open-Meteo/.test(errorObj.message)
          ? errorObj.message
          : 'Could not retrieve live historical weather from Open-Meteo. Please try again.',
    });
  }
});

app.get('/api/forecast', async (req: Request, res: Response) => {
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);

  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    res.status(400).json({
      errorCode: 'INVALID_LATITUDE',
      message: 'Latitude must be between -90 and 90.',
    });
    return;
  }

  if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
    res.status(400).json({
      errorCode: 'INVALID_LONGITUDE',
      message: 'Longitude must be between -180 and 180.',
    });
    return;
  }

  try {
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.searchParams.set('latitude', String(lat));
    url.searchParams.set('longitude', String(lon));
    url.searchParams.set('hourly', 'temperature_2m,is_day');
    url.searchParams.set('timezone', 'auto');
    url.searchParams.set('forecast_days', '2');

    const upstream = await fetch(url.toString(), {
      signal: AbortSignal.timeout(10_000),
      headers: { Accept: 'application/json' },
    });

    if (!upstream.ok) {
      const errText = await upstream.text().catch(() => '');
      res.status(502).json({
        errorCode: 'FORECAST_UPSTREAM_ERROR',
        message: `Open-Meteo Forecast API returned HTTP ${upstream.status}${errText ? `: ${errText.slice(0, 140)}` : '.'}`,
      });
      return;
    }

    const payload = (await upstream.json()) as OpenMeteoHourlyPayload;
    const resolvedTz =
      typeof payload.timezone === 'string' && payload.timezone.trim() !== ''
        ? payload.timezone
        : 'UTC';

    const now = new Date();
    const localNow = resolveLocalNowParts(now, resolvedTz);
    const localToday = localNow.date;
    const localTomorrow = shiftIsoDate(localToday, 1);

    const times = Array.isArray(payload.hourly?.time) ? payload.hourly!.time! : [];
    const temps = Array.isArray(payload.hourly?.temperature_2m)
      ? payload.hourly!.temperature_2m!
      : [];
    const isDayArr = Array.isArray(payload.hourly?.is_day) ? payload.hourly!.is_day! : [];

    const byTime = new Map<string, { tempC: number | null; isDay: boolean | null }>();
    for (let i = 0; i < times.length; i += 1) {
      const t = times[i];
      if (typeof t !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:00$/.test(t)) continue;
      const rawTemp = temps[i];
      const tempC = typeof rawTemp === 'number' && Number.isFinite(rawTemp) ? rawTemp : null;
      const rawDay = isDayArr[i];
      const isDay = rawDay === 1 ? true : rawDay === 0 ? false : null;
      if (!byTime.has(t)) {
        byTime.set(t, { tempC, isDay });
      }
    }

    const hourly = Array.from(byTime.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([time, point]) => ({
        time,
        date: time.slice(0, 10),
        hour: Number(time.slice(11, 13)),
        tempC: point.tempC,
        isDay: point.isDay,
      }));

    res.json({
      latitude: typeof payload.latitude === 'number' ? payload.latitude : lat,
      longitude: typeof payload.longitude === 'number' ? payload.longitude : lon,
      timezone: resolvedTz,
      utcOffsetSeconds:
        typeof payload.utc_offset_seconds === 'number' ? payload.utc_offset_seconds : 0,
      fetchedAt: now.toISOString(),
      localToday,
      localTomorrow,
      currentLocalHour: localNow.hour,
      localTimeLabel: localNow.localTimeLabel,
      dataSource: 'Open-Meteo Forecast API (temperature_2m, is_day, forecast_days=2)',
      licenseUrl: 'https://open-meteo.com/en/license',
      hourly,
    });
  } catch (err: unknown) {
    console.error('[forecast] error:', (err as Error)?.message?.slice(0, 180));
    res.status(502).json({
      errorCode: 'FORECAST_FAILED',
      message: 'Could not retrieve live forecast from Open-Meteo. Please try again.',
    });
  }
});

app.post('/api/extract-label', async (req: Request, res: Response) => {
  try {
    const body = req.body as { images?: unknown; lang?: unknown };
    const lang = body?.lang === 'hi' ? 'hi' : 'en';

    if (!Array.isArray(body?.images) || body.images.length === 0) {
      res.status(400).json({
        errorCode: 'NO_IMAGES',
        message: 'Please provide at least one label photo to analyze.',
      });
      return;
    }

    if (body.images.length > MAX_IMAGES) {
      res.status(400).json({
        errorCode: 'TOO_MANY_IMAGES',
        message: `Maximum ${MAX_IMAGES} photos can be analyzed at once.`,
      });
      return;
    }

    const validImages: ImagePayload[] = [];
    for (let i = 0; i < body.images.length; i += 1) {
      const candidate = body.images[i] as Partial<ImagePayload> | null;
      if (!candidate || typeof candidate.data !== 'string' || typeof candidate.mimeType !== 'string') {
        res.status(400).json({
          errorCode: 'INVALID_IMAGE_PAYLOAD',
          message: `Photo ${i + 1} is missing valid image data or MIME type.`,
        });
        return;
      }

      const mimeType = candidate.mimeType.toLowerCase().trim();
      if (!ALLOWED_MIME_TYPES.has(mimeType)) {
        res.status(400).json({
          errorCode: 'UNSUPPORTED_MIME_TYPE',
          message: `Photo ${i + 1} uses an unsupported format (${mimeType}). Use JPEG, PNG, or WebP.`,
        });
        return;
      }

      const strippedBase64 = candidate.data.replace(/^data:image\/[a-z+]+;base64,/i, '').trim();
      if (!strippedBase64 || strippedBase64.length < 32) {
        res.status(400).json({
          errorCode: 'EMPTY_IMAGE_DATA',
          message: `Photo ${i + 1} appears empty or unreadable.`,
        });
        return;
      }

      if (strippedBase64.length > MAX_IMAGE_BASE64_LENGTH) {
        res.status(413).json({
          errorCode: 'IMAGE_TOO_LARGE',
          message: `Photo ${i + 1} exceeds the 4 MB upload limit. Please use a smaller image.`,
        });
        return;
      }

      // Validate actual image signatures as well as the caller-provided MIME type.
      const validBase64 = /^[A-Za-z0-9+/]+={0,2}$/.test(strippedBase64) && strippedBase64.length % 4 === 0;
      const bytes = validBase64 ? Buffer.from(strippedBase64, 'base64') : Buffer.alloc(0);
      const jpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
      const png = bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
      const webp = bytes.length >= 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
      if (!validBase64 || !(mimeType === 'image/jpeg' && jpeg || mimeType === 'image/png' && png || mimeType === 'image/webp' && webp)) {
        res.status(400).json({ errorCode: 'INVALID_IMAGE_PAYLOAD', message: `Photo ${i + 1} does not match its image format.` });
        return;
      }
      validImages.push({
        data: strippedBase64,
        mimeType,
        name: typeof candidate.name === 'string' ? candidate.name.slice(0, 80) : undefined,
      });
    }

    const ai = getGeminiClient();

    const languageInstruction =
      lang === 'hi'
        ? 'Write every item inside the `uncertainties` array in clear, plain Hindi (Devanagari). Keep `productName`, `printedStorageInstructions`, and `expiryRaw` strictly verbatim in the exact language printed on the label.'
        : 'Write every item inside the `uncertainties` array in clear, plain English. Keep `productName`, `printedStorageInstructions`, and `expiryRaw` strictly verbatim in the exact language printed on the label.';

    const systemInstruction = [
      'You are a strict pharmaceutical packaging text extractor assisting consumers and caregivers.',
      'Combine information visible across all provided photos of the same product.',
      'CRITICAL ANTI-HALLUCINATION RULES:',
      '1. Never invent, guess, or assume missing temperature limits, expiry dates, or product names.',
      '2. For "Store below 25°C" or "under 25°C", set maxTempC: 25, maxTempInclusive: false, and minTempC: null.',
      '3. For "not exceeding 25°C", "up to 25°C", "at most 25°C", or "≤ 25°C", set maxTempC: 25 and maxTempInclusive: true.',
      '4. For "Do not freeze" without a printed lower number, set doNotFreeze: true, keep minTempC strictly null (NEVER assume 0°C), add "Do not freeze" to qualitativeWarnings, and note in uncertainties that no numeric lower °C limit is printed.',
      '5. If a closed range like "2°C to 8°C" or "15°C–25°C" is printed, extract both minTempC and maxTempC with minTempInclusive: true and maxTempInclusive: true. For "above 2°C", set minTempInclusive: false.',
      '6. Put non-numeric handling instructions (e.g., "Do not freeze", "Protect from direct sunlight", "Keep bottle tightly closed") into qualitativeWarnings separately from numeric limits.',
      '7. If temperatures are printed only in °F, keep the °F text verbatim in printedStorageInstructions, convert to nearest 0.1 °C for numeric fields, and note the conversion in uncertainties.',
      '8. Never give clinical advice, safety decisions, or tell the user to take or discard a medicine.',
      '9. Copy printedStorageInstructions verbatim without paraphrasing.',
      '10. If photos appear to show different products, mention the mismatch in uncertainties.',
      languageInstruction,
    ].join('\n');

    const inputBlocks: Array<
      | { type: 'image'; mime_type: string; data: string }
      | { type: 'text'; text: string }
    > = validImages.map((img) => ({
      type: 'image',
      mime_type: img.mimeType,
      data: img.data,
    }));

    inputBlocks.push({
      type: 'text',
      text: `Analyze ${validImages.length} label photo(s) from the same product and extract the exact JSON schema fields. Keep missing, obscured, or unprinted values strictly null.`,
    });

    const upstreamController = new AbortController();
    let timedOut = false;
    let clientDisconnected = false;

    const timeoutTimer = setTimeout(() => {
      timedOut = true;
      upstreamController.abort(new Error('GEMINI_TIMEOUT'));
    }, GEMINI_TIMEOUT_MS);

    const onClientDisconnect = () => {
      if (!res.writableEnded) {
        clientDisconnected = true;
        upstreamController.abort(new Error('CLIENT_DISCONNECTED'));
      }
    };
    const onRequestAborted = () => {
      clientDisconnected = true;
      upstreamController.abort(new Error('CLIENT_ABORTED'));
    };

    res.once('close', onClientDisconnect);
    req.once('aborted', onRequestAborted);

    if (req.destroyed || res.writableEnded) {
      clearTimeout(timeoutTimer);
      res.removeListener('close', onClientDisconnect);
      req.removeListener('aborted', onRequestAborted);
      return;
    }

    let interaction;
    try {
      interaction = await ai.interactions.create(
        {
          model: GEMINI_MODEL,
          input: inputBlocks,
          system_instruction: systemInstruction,
          generation_config: {
            thinking_level: 'minimal',
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: buildExtractionSchema(),
          },
          automatic_continuation: false,
          store: false,
        },
        {
          timeout_ms: GEMINI_TIMEOUT_MS,
          retries: { strategy: 'none' },
          maxRetries: 0,
          signal: upstreamController.signal,
        }
      );
    } catch (callErr: unknown) {
      if (clientDisconnected) {
        return;
      }
      if (timedOut) {
        const err = new Error('EXTRACTION_TIMEOUT');
        (err as Error & { statusCode?: number; code?: string }).statusCode = 504;
        (err as Error & { statusCode?: number; code?: string }).code = 'EXTRACTION_TIMEOUT';
        throw err;
      }
      throw callErr;
    } finally {
      clearTimeout(timeoutTimer);
      res.removeListener('close', onClientDisconnect);
      req.removeListener('aborted', onRequestAborted);
    }

    if (clientDisconnected || res.writableEnded) {
      return;
    }

    const rawOutput = interaction.output_text;
    if (!rawOutput || typeof rawOutput !== 'string') {
      res.status(502).json({
        errorCode: 'EMPTY_MODEL_OUTPUT',
        message: 'Gemini returned an empty response. Please try again with a clearer photo.',
      });
      return;
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = parseRawJson(rawOutput);
    } catch {
      res.status(502).json({
        errorCode: 'INVALID_MODEL_JSON',
        message: 'Could not read structured extraction output from Gemini. Please retry.',
      });
      return;
    }

    let minTempC = sanitizeNullableTemp(parsed.minTempC);
    let maxTempC = sanitizeNullableTemp(parsed.maxTempC);
    const uncertainties = Array.isArray(parsed.uncertainties)
      ? parsed.uncertainties
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          .map((item) => item.trim())
          .slice(0, 8)
      : [];

    if (minTempC !== null && maxTempC !== null && minTempC > maxTempC) {
      uncertainties.unshift(
        lang === 'hi'
          ? 'निकाली गई न्यूनतम और अधिकतम तापमान सीमा आपस में मेल नहीं खा रही थीं; कृपया उन्हें मैन्युअल रूप से जाँचें।'
          : 'Extracted lower and upper temperature limits conflicted; both were cleared for manual review.'
      );
      minTempC = null;
      maxTempC = null;
    }

    const printedStorageInstructions = sanitizeNullableString(parsed.printedStorageInstructions);
    const minTempInclusive = inferBoundInclusivity(
      printedStorageInstructions,
      'min',
      parsed.minTempInclusive
    );
    const maxTempInclusive = inferBoundInclusivity(
      printedStorageInstructions,
      'max',
      parsed.maxTempInclusive
    );
    const qualitativeWarnings = sanitizeStringList(parsed.qualitativeWarnings, 10);

    const result: ExtractedLabelResponse = {
      productName: sanitizeNullableString(parsed.productName),
      printedStorageInstructions,
      minTempC,
      minTempInclusive,
      maxTempC,
      maxTempInclusive,
      doNotFreeze: sanitizeNullableBoolean(parsed.doNotFreeze),
      doNotRefrigerate: sanitizeNullableBoolean(parsed.doNotRefrigerate),
      qualitativeWarnings,
      expiryRaw: sanitizeNullableString(parsed.expiryRaw),
      expiryNormalized: sanitizeExpiryNormalized(parsed.expiryNormalized),
      isDemoPackaging: Boolean(parsed.isDemoPackaging),
      uncertainties,
      modelUsed: GEMINI_MODEL,
      processedImageCount: validImages.length,
    };

    res.json(result);
  } catch (err: unknown) {
    const errorObj = err as Error & { status?: number; statusCode?: number; code?: string };
    const code = errorObj?.code || '';
    const msg = errorObj?.message || 'Unexpected extraction error';
    const rawStatus = errorObj?.statusCode || errorObj?.status || 500;

    if (code === 'EXTRACTION_TIMEOUT' || rawStatus === 504 || /timeout|timed out/i.test(msg)) {
      res.status(504).json({
        errorCode: 'EXTRACTION_TIMEOUT',
        message:
          'Reading the label took longer than 45 seconds and was stopped. Your photos are still ready—please retry.',
      });
      return;
    }

    if (code === 'GEMINI_API_KEY_MISSING') {
      res.status(503).json({
        errorCode: 'GEMINI_API_KEY_MISSING',
        message: 'Server Gemini API key is not configured. Check Settings > Secrets.',
      });
      return;
    }

    if (rawStatus === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(msg)) {
      res.status(429).json({
        errorCode: 'RATE_LIMITED',
        message: 'Gemini API rate limit or quota reached. Please wait a moment and try again.',
      });
      return;
    }

    if (rawStatus === 403 || /PERMISSION_DENIED|API_KEY_INVALID/i.test(msg)) {
      res.status(502).json({
        errorCode: 'API_KEY_REJECTED',
        message: 'Gemini API rejected the server credentials. Check Settings > Secrets.',
      });
      return;
    }

    // Do not log upstream messages, prompts, or uploaded medicine images.
    console.error('[extract-label] request failed:', rawStatus);
    res.status(502).json({
      errorCode: 'EXTRACTION_FAILED',
      message: 'Live Gemini extraction failed. You can retry or explicitly load Sample Mode.',
    });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Heat-Check server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
