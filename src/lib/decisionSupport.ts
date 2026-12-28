import type {
  ConfirmedLabel,
  Language,
  StorageScenarioId,
  WeatherHourlySample,
} from '../types/label';
import {
  evaluateDailyExposure,
  evaluateScenarioExposure,
  formatShortDate,
  type BoundConfig,
  type DailySummary,
  type ExposureSummary,
} from './exposureCalc';
import { formatBoundPhrase } from './summaryText';

export type StorageCheckState =
  | 'possible_exposure'
  | 'no_excursion'
  | 'unable_to_assess';

/**
 * Deterministic mapping from calculated exposure summary (and daily rollup)
 * to one of three consumer-friendly storage-check states.
 * Never infers safety, potency, or suitability.
 * - Missing bounds or zero weather samples -> unable_to_assess
 * - Any unknown day (missing weather / incomplete clean day) -> unable_to_assess
 * - Any outside day (even if that same day had missing samples; caller flags incomplete coverage) -> possible_exposure
 * - Complete non-empty period with 0 outside days and 0 unknown days -> no_excursion
 */
export function deriveStorageCheckState(
  summary: ExposureSummary,
  daily?: DailySummary
): StorageCheckState {
  if (summary.checkedBoundsMode === 'none' || summary.validSamples === 0) {
    return 'unable_to_assess';
  }
  const d = daily ?? evaluateDailyExposure(summary);
  if (d.totalDays === 0 || d.unknownDays > 0) return 'unable_to_assess';
  if (d.outsideDays > 0) return 'possible_exposure';
  return 'no_excursion';
}

export type ExpiryStatus = 'past' | 'upcoming' | 'valid' | 'unknown';

export interface ExpiryEvaluation {
  status: ExpiryStatus;
  parsedIso: string | null;
  requiresAttention: boolean;
  daysUntilExpiry: number | null;
}

function lastDayOfMonth(year: number, month1Based: number): number {
  return new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
}

function parseIsoToUtcMs(iso: string): number | null {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3) return null;
  const [y, m, d] = parts;
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return null;
  return Date.UTC(y, m - 1, d);
}

/**
 * Evaluates printed expiry date strictly as calendar date information
 * separate from any temperature modeling.
 * For YYYY-MM, treats the last calendar day of that month as the printed end date.
 */
export function evaluateExpiryStatus(
  expiryRaw: string | null,
  expiryNormalized: string | null,
  referenceDateIso: string
): ExpiryEvaluation {
  if (!expiryRaw && !expiryNormalized) {
    return {
      status: 'unknown',
      parsedIso: null,
      requiresAttention: true,
      daysUntilExpiry: null,
    };
  }

  let effectiveIso: string | null = null;
  if (expiryNormalized && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(expiryNormalized)) {
    effectiveIso = expiryNormalized;
  } else if (expiryNormalized && /^\d{4}-(0[1-9]|1[0-2])$/.test(expiryNormalized)) {
    const [y, m] = expiryNormalized.split('-').map(Number);
    const ld = String(lastDayOfMonth(y, m)).padStart(2, '0');
    effectiveIso = `${expiryNormalized}-${ld}`;
  }

  if (!effectiveIso) {
    return {
      status: 'unknown',
      parsedIso: null,
      requiresAttention: true,
      daysUntilExpiry: null,
    };
  }

  const expiryMs = parseIsoToUtcMs(effectiveIso);
  const refMs = parseIsoToUtcMs(referenceDateIso);
  if (expiryMs === null || refMs === null) {
    return {
      status: 'unknown',
      parsedIso: effectiveIso,
      requiresAttention: true,
      daysUntilExpiry: null,
    };
  }

  const daysUntilExpiry = Math.floor((expiryMs - refMs) / 86_400_000);
  if (daysUntilExpiry < 0) {
    return {
      status: 'past',
      parsedIso: effectiveIso,
      requiresAttention: true,
      daysUntilExpiry,
    };
  }
  if (daysUntilExpiry <= 30) {
    return {
      status: 'upcoming',
      parsedIso: effectiveIso,
      requiresAttention: false,
      daysUntilExpiry,
    };
  }
  return {
    status: 'valid',
    parsedIso: effectiveIso,
    requiresAttention: false,
    daysUntilExpiry,
  };
}

/**
 * Non-refrigerated scenarios compared for "fewer modeled excursions".
 * Refrigerator is intentionally excluded so the app NEVER automatically
 * recommends refrigeration, especially when the label is incomplete or silent.
 */
export const NON_REFRIGERATED_SCENARIOS: StorageScenarioId[] = [
  'bedroom_shelf',
  'kitchen',
  'handbag',
  'parked_car',
];

export interface LocationComparisonInsight {
  comparable: boolean;
  lowestScenarioId: StorageScenarioId | null;
  worthCheckingScenarioId: StorageScenarioId | null;
  lowestDays: number | null;
  currentDays: number | null;
  savingsDays: number;
  allTiedAtZero: boolean;
  ranked: Array<{
    scenarioId: StorageScenarioId;
    outsideDays: number;
    withinDays: number;
    unknownDays: number;
    totalDays: number;
    hasIncompleteCoverage: boolean;
    peakTempC: number | null;
  }>;
}

/**
 * Compares all non-refrigerated storage scenarios strictly by crossing DAY counts
 * (tie-break by unknownDays ascending, then peakTempC ascending as supporting severity).
 * Refrigerator is intentionally excluded so it is never auto-recommended.
 * worthCheckingScenarioId is set ONLY when a non-refrigerated option has strictly
 * fewer crossing days than the currently selected scenario.
 */
export function compareNonRefrigeratedScenarios(
  hourly: WeatherHourlySample[],
  bounds: BoundConfig,
  currentScenarioId: StorageScenarioId
): LocationComparisonInsight {
  const evaluated = NON_REFRIGERATED_SCENARIOS.map((id) => {
    const summary = evaluateScenarioExposure(hourly, bounds, id);
    const daily = evaluateDailyExposure(summary);
    return { scenarioId: id, summary, daily };
  });

  const currentEval = evaluateScenarioExposure(hourly, bounds, currentScenarioId);
  const currentDaily = evaluateDailyExposure(currentEval);
  const canCompare =
    currentEval.checkedBoundsMode !== 'none' &&
    evaluated.some((s) => s.summary.validSamples > 0 && s.daily.totalDays > 0);

  if (!canCompare) {
    return {
      comparable: false,
      lowestScenarioId: null,
      worthCheckingScenarioId: null,
      lowestDays: null,
      currentDays: null,
      savingsDays: 0,
      allTiedAtZero: false,
      ranked: [],
    };
  }

  const ranked = evaluated
    .filter((s) => s.summary.validSamples > 0 && s.daily.totalDays > 0)
    .map((s) => ({
      scenarioId: s.scenarioId,
      outsideDays: s.daily.outsideDays,
      withinDays: s.daily.withinDays,
      unknownDays: s.daily.unknownDays,
      totalDays: s.daily.totalDays,
      hasIncompleteCoverage: s.daily.hasIncompleteCoverage,
      peakTempC: s.summary.peakTempC,
    }))
    .sort((a, b) => {
      if (a.outsideDays !== b.outsideDays) return a.outsideDays - b.outsideDays;
      if (a.unknownDays !== b.unknownDays) return a.unknownDays - b.unknownDays;
      return (a.peakTempC ?? Infinity) - (b.peakTempC ?? Infinity);
    });

  const best = ranked[0];
  const allTiedAtZero =
    ranked.length > 0 && ranked.every((r) => r.outsideDays === 0 && r.unknownDays === 0);
  const currentDays =
    currentEval.validSamples > 0 && currentDaily.totalDays > 0
      ? currentDaily.outsideDays
      : null;

  const hasStrictlyFewer =
    best !== undefined &&
    currentDays !== null &&
    currentScenarioId !== best.scenarioId &&
    best.outsideDays < currentDays;

  const savingsDays = hasStrictlyFewer ? currentDays - best.outsideDays : 0;
  const worthCheckingScenarioId = hasStrictlyFewer ? best.scenarioId : null;

  return {
    comparable: ranked.length > 0,
    lowestScenarioId: best ? best.scenarioId : null,
    worthCheckingScenarioId,
    lowestDays: best ? best.outsideDays : null,
    currentDays,
    savingsDays,
    allTiedAtZero,
    ranked,
  };
}

export interface PlainLanguageInput {
  confirmed: ConfirmedLabel;
  bounds: BoundConfig;
  summary: ExposureSummary;
  scenarioLabel: string;
  dataMode: 'live' | 'sample';
  startDate: string | null;
  endDate: string | null;
  days: number | null;
  isHypotheticalPeriod: boolean;
  lang: Language;
}

export function buildTwoSentenceExplanation(input: PlainLanguageInput): {
  sentence1: string;
  sentence2: string;
} {
  const {
    confirmed,
    bounds,
    summary,
    scenarioLabel,
    dataMode,
    startDate,
    endDate,
    days,
    isHypotheticalPeriod,
    lang,
  } = input;

  const state = deriveStorageCheckState(summary);
  const phrase = formatBoundPhrase(bounds, lang);

  if (lang === 'hi') {
    const product = confirmed.productName?.trim() || 'इस दवा';
    const labelText = confirmed.printedStorageInstructions?.trim()
      ? `“${confirmed.printedStorageInstructions.trim()}”`
      : 'स्पष्ट संख्यात्मक °C सीमा नहीं';
    const periodText =
      dataMode === 'sample'
        ? 'काल्पनिक 24-घंटे के सैंपल दिन'
        : startDate && endDate && days
          ? `${isHypotheticalPeriod ? 'काल्पनिक ' : ''}${days}-दिन की अवधि (${formatShortDate(startDate)}–${formatShortDate(endDate)})`
          : 'चुनी गई अवधि';

    if (state === 'possible_exposure') {
      return {
        sentence1: `${product} के लेबल पर ${labelText} लिखा है, और ${periodText} के लिए “${scenarioLabel}” परिदृश्य के कुछ अनुमानित तापमान इस सीमा के बाहर (${phrase.violating}) जाते हैं।`,
        sentence2:
          'यह बाहरी मौसम पर आधारित एक अनुमान है, पैकिंग के भीतर मापा गया तापमान नहीं—इसलिए यह तय करने के लिए कि दवा उपयोग के लिए उपयुक्त है या नहीं, फ़ार्मासिस्ट से सलाह लें।',
      };
    }

    if (state === 'no_excursion') {
      return {
        sentence1: `${product} के लेबल पर ${labelText} लिखा है, और ${periodText} के लिए “${scenarioLabel}” परिदृश्य का कोई भी अनुमानित घंटा जाँची गई सीमा से बाहर नहीं गया।`,
        sentence2:
          'फिर भी यह सुरक्षा या प्रभावकारिता का प्रमाण नहीं है, क्योंकि वास्तविक इनडोर तापमान, धूप या नमी इससे भिन्न हो सकते हैं।',
      };
    }

    const reasonHi =
      summary.inconclusiveReason === 'no_numeric_bounds'
        ? 'लेबल पर कोई संख्यात्मक °C सीमा पुष्ट नहीं है'
        : summary.inconclusiveReason === 'incomplete_weather_data'
          ? 'चुनी गई अवधि का कुछ मौसम डेटा अनुपलब्ध है'
          : 'इस अवधि के लिए मौसम डेटा उपलब्ध नहीं है';

    return {
      sentence1: `${product} के लिए ${periodText} में “${scenarioLabel}” का पूरा आकलन नहीं हो सका क्योंकि ${reasonHi}।`,
      sentence2:
        'कृपया सीधे पैकेजिंग के निर्देशों का पालन करें, उपलब्ध होने पर सही तारीख़ें चुनें, और किसी भी शंका पर फ़ार्मासिस्ट से बात करें।',
    };
  }

  const product = confirmed.productName?.trim() || 'This medicine';
  const labelText = confirmed.printedStorageInstructions?.trim()
    ? `“${confirmed.printedStorageInstructions.trim()}”`
    : 'no printed numeric °C storage limit';
  const periodText =
    dataMode === 'sample'
      ? 'a fictional 24-hour sample day'
      : startDate && endDate && days
        ? `${isHypotheticalPeriod ? 'a hypothetical ' : 'the '}${days}-day period (${formatShortDate(startDate)}–${formatShortDate(endDate)})`
        : 'the selected period';

  if (state === 'possible_exposure') {
    return {
      sentence1: `For ${product} (label: ${labelText}), modeled temperatures in a ${scenarioLabel.toLowerCase()} setting during ${periodText} reached ${phrase.violating}.`,
      sentence2:
        'These figures are modeled estimates from weather data—not measured inside the package—so please check with a pharmacist rather than assuming the medicine is safe or ruined.',
    };
  }

  if (state === 'no_excursion') {
    return {
      sentence1: `For ${product} (label: ${labelText}), no hourly modeled temperature in a ${scenarioLabel.toLowerCase()} setting during ${periodText} fell outside the checked limit.`,
      sentence2:
        'This is not proof of safety or potency, because actual indoor heat, direct sunlight, or humidity may differ from modeled estimates.',
    };
  }

  const reasonEn =
    summary.inconclusiveReason === 'no_numeric_bounds'
      ? 'no numeric °C limit is confirmed on the label'
      : summary.inconclusiveReason === 'incomplete_weather_data'
        ? 'part of the requested weather period is unavailable'
        : 'weather data is unavailable for the selected period';

  return {
    sentence1: `We could not complete an exposure check for ${product} in a ${scenarioLabel.toLowerCase()} setting over ${periodText} because ${reasonEn}.`,
    sentence2:
      'Follow the printed label instructions directly, adjust the dates if known, and ask a licensed pharmacist if you are unsure about past storage.',
  };
}

/**
 * Friendly printed-limit label for compact consumer metric tiles.
 */
export function formatCompactBoundTile(bounds: BoundConfig, lang: Language): string {
  const { minTempC, minTempInclusive, maxTempC, maxTempInclusive } = bounds;
  const hasMin = minTempC !== null && Number.isFinite(minTempC);
  const hasMax = maxTempC !== null && Number.isFinite(maxTempC);

  if (lang === 'hi') {
    if (hasMin && hasMax) return `${minTempC}–${maxTempC}°C`;
    if (hasMax) return maxTempInclusive ? `≤ ${maxTempC}°C` : `${maxTempC}°C से कम`;
    if (hasMin) return minTempInclusive ? `≥ ${minTempC}°C` : `${minTempC}°C से अधिक`;
    return 'अज्ञात';
  }

  if (hasMin && hasMax) {
    const minOp = minTempInclusive ? '≥' : '>';
    const maxOp = maxTempInclusive ? '≤' : '<';
    if (minTempInclusive && maxTempInclusive) return `${minTempC}–${maxTempC}°C`;
    return `${minOp}${minTempC}°C & ${maxOp}${maxTempC}°C`;
  }
  if (hasMax) return maxTempInclusive ? `up to ${maxTempC}°C` : `below ${maxTempC}°C`;
  if (hasMin) return minTempInclusive ? `at least ${minTempC}°C` : `above ${minTempC}°C`;
  return 'Unknown';
}

/**
 * Formats the main consumer-facing day headline without exposing hours or hourly percentages.
 */
export function buildDayHeadline(
  summary: ExposureSummary,
  daily: DailySummary,
  lang: Language
): string {
  const state = deriveStorageCheckState(summary, daily);
  const total = daily.totalDays;
  const dayUnit = total === 1 ? 'day' : 'days';

  if (state === 'possible_exposure') {
    return lang === 'hi'
      ? `${total} में से ${daily.outsideDays} दिन तापमान छपी हुई सीमा से बाहर रहने का अनुमान था`
      : `Temperature was estimated to be outside the printed limit on ${daily.outsideDays} of ${total} ${dayUnit}`;
  }
  if (state === 'no_excursion') {
    return lang === 'hi'
      ? `${total} दिनों में तापमान सीमा उल्लंघन का कोई अनुमान नहीं मिला`
      : `No estimated limit crossings in ${total} ${dayUnit}`;
  }
  if (summary.checkedBoundsMode === 'none') {
    return lang === 'hi'
      ? 'हम भंडारण जाँच पूरी नहीं कर सके'
      : "We couldn't complete the storage check";
  }
  if (summary.validSamples === 0 || total === 0) {
    return lang === 'hi'
      ? 'इस अवधि के लिए मौसम डेटा उपलब्ध नहीं है'
      : 'Weather data is unavailable for this period';
  }
  if (daily.outsideDays > 0) {
    return lang === 'hi'
      ? `${total} में से कम से कम ${daily.outsideDays} दिन सीमा से बाहर रहने का अनुमान (डेटा अधूरा)`
      : `Estimated outside the printed limit on at least ${daily.outsideDays} of ${total} ${dayUnit} (incomplete data)`;
  }
  return lang === 'hi'
    ? `डेटा अधूरा है (${total} में से ${daily.unknownDays} दिन अज्ञात)`
    : `Storage check inconclusive (${daily.unknownDays} of ${total} ${dayUnit} unknown)`;
}

/**
 * Day-level summary caption (no hours, no hourly percentages).
 */
export function buildSegmentBarCaption(
  summary: ExposureSummary,
  daily: DailySummary,
  bounds: BoundConfig,
  lang: Language
): { text: string; barPercent: number | null; isComplete: boolean } {
  if (summary.checkedBoundsMode === 'none') {
    return {
      text:
        lang === 'hi'
          ? 'लेबल पर संख्यात्मक °C सीमा नहीं मिली।'
          : 'No numeric °C limit confirmed on the label.',
      barPercent: null,
      isComplete: false,
    };
  }
  if (summary.validSamples === 0 || daily.totalDays === 0) {
    return {
      text:
        lang === 'hi'
          ? 'इस अवधि के लिए मौसम अनुमान उपलब्ध नहीं।'
          : 'No weather estimates available for this period.',
      barPercent: null,
      isComplete: false,
    };
  }

  const phrase = formatBoundPhrase(bounds, lang);
  const isComplete = !daily.hasIncompleteCoverage && daily.unknownDays === 0;

  if (lang === 'hi') {
    const coverageSuffix = daily.hasIncompleteCoverage
      ? ` (${daily.incompleteDays} दिन का डेटा अधूरा)`
      : '';
    return {
      text: `सीमा से बाहर: ${daily.outsideDays} दिन · भीतर: ${daily.withinDays} दिन · अज्ञात: ${daily.unknownDays} दिन (${phrase.violating})${coverageSuffix}।`,
      barPercent: isComplete ? Math.round((daily.outsideDays / daily.totalDays) * 100) : null,
      isComplete,
    };
  }

  const coverageSuffix = daily.hasIncompleteCoverage
    ? ` (${daily.incompleteDays} ${daily.incompleteDays === 1 ? 'day' : 'days'} had incomplete data)`
    : '';
  return {
    text: `Outside: ${daily.outsideDays} · Within: ${daily.withinDays} · Unknown: ${daily.unknownDays} of ${daily.totalDays} ${daily.totalDays === 1 ? 'day' : 'days'} (${phrase.violating})${coverageSuffix}.`,
    barPercent: isComplete ? Math.round((daily.outsideDays / daily.totalDays) * 100) : null,
    isComplete,
  };
}

/**
 * Compact bullet chips for the "Store it correctly from now on" card.
 */
export function buildShortInstructionChips(
  confirmed: ConfirmedLabel,
  bounds: BoundConfig,
  lang: Language
): string[] {
  const chips: string[] = [];
  const boundText = formatCompactBoundTile(bounds, lang);
  if (bounds.minTempC !== null || bounds.maxTempC !== null) {
    chips.push(lang === 'hi' ? `सीमा: ${boundText}` : boundText.charAt(0).toUpperCase() + boundText.slice(1));
  }
  if (confirmed.doNotFreeze === true) {
    chips.push(lang === 'hi' ? 'फ़्रीज़ न करें' : 'Do not freeze');
  }
  if (confirmed.doNotRefrigerate === true) {
    chips.push(lang === 'hi' ? 'फ़्रिज में न रखें' : 'Do not refrigerate');
  }
  for (const w of confirmed.qualitativeWarnings) {
    const clean = w.trim().replace(/\.$/, '');
    if (!clean) continue;
    const isDupFreeze = confirmed.doNotFreeze === true && /do not freeze|फ़्रीज़/i.test(clean);
    const isDupFridge =
      confirmed.doNotRefrigerate === true && /do not refrigerat|फ़्रिज/i.test(clean);
    if (!isDupFreeze && !isDupFridge && !chips.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      chips.push(clean);
    }
  }
  return chips.slice(0, 6);
}

/**
 * Compares a user-entered current thermometer reading strictly against confirmed numeric bounds.
 * Never infers medicine safety, past stability, or recommends refrigeration.
 */
export function evaluateCurrentReading(
  rawValue: string,
  bounds: BoundConfig,
  lang: Language
): { status: 'idle' | 'invalid' | 'no_bounds' | 'within' | 'outside'; text: string } {
  const trimmed = rawValue.trim();
  if (!trimmed) return { status: 'idle', text: '' };
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < -50 || num > 100) {
    return {
      status: 'invalid',
      text: lang === 'hi' ? '-50°C से 100°C के बीच मान दर्ज करें।' : 'Enter a reading between -50°C and 100°C.',
    };
  }
  const hasMin = bounds.minTempC !== null && Number.isFinite(bounds.minTempC);
  const hasMax = bounds.maxTempC !== null && Number.isFinite(bounds.maxTempC);
  if (!hasMin && !hasMax) {
    return {
      status: 'no_bounds',
      text:
        lang === 'hi'
          ? `वर्तमान माप: ${num}°C। तुलना के लिए लेबल पर संख्यात्मक °C सीमा नहीं है।`
          : `Current measurement: ${num}°C. No numeric °C bound is confirmed for comparison.`,
    };
  }
  const belowMin = hasMin && (bounds.minTempInclusive ? num < bounds.minTempC! : num <= bounds.minTempC!);
  const aboveMax = hasMax && (bounds.maxTempInclusive ? num > bounds.maxTempC! : num >= bounds.maxTempC!);
  const phrase = formatBoundPhrase(bounds, lang);

  if (belowMin || aboveMax) {
    return {
      status: 'outside',
      text:
        lang === 'hi'
          ? `वर्तमान माप (${num}°C) पुष्ट सीमा से बाहर (${phrase.violating}) है। यह पिछली स्थिति की पुष्टि नहीं करता।`
          : `Current measurement (${num}°C) is outside the confirmed limit (${phrase.violating}). This does not establish past stability.`,
    };
  }
  return {
    status: 'within',
    text:
      lang === 'hi'
        ? `वर्तमान माप (${num}°C) जाँची गई सीमा (${phrase.satisfying}) के भीतर है। यह पिछली स्थिरता या सुरक्षा का प्रमाण नहीं है।`
        : `Current measurement (${num}°C) is ${phrase.satisfying}. This does not establish past stability or safety.`,
  };
}
