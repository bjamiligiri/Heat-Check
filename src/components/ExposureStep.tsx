import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Pencil,
  ScanLine,
  Stethoscope,
  RotateCcw,
  ExternalLink,
  AlertTriangle,
  Copy,
  Check,
  Calendar,
  ChevronDown,
  ChevronUp,
  Thermometer,
  ArrowRight,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  ConfirmedLabel,
  GeoLocationResult,
  Language,
  StorageScenarioId,
  WeatherHistoryResponse,
} from '../types/label';
import type { TranslationCopy } from '../lib/i18n';
import { SAMPLE_MODE_HOURLY } from '../lib/sampleData';
import {
  searchCities,
  fetchWeatherHistory,
  WeatherApiError,
  type WeatherPeriodQuery,
} from '../lib/weatherApi';
import {
  evaluateDailyExposure,
  evaluateScenarioExposure,
  findPeakContrastDate,
  formatBoundExpression,
  formatShortDate,
  formatTempDisplay,
  SCENARIO_ORDER,
} from '../lib/exposureCalc';
import { buildPharmacistSummaryText } from '../lib/summaryText';
import {
  buildDayHeadline,
  buildSegmentBarCaption,
  buildShortInstructionChips,
  compareNonRefrigeratedScenarios,
  deriveStorageCheckState,
  evaluateCurrentReading,
  evaluateExpiryStatus,
  formatCompactBoundTile,
  NON_REFRIGERATED_SCENARIOS,
} from '../lib/decisionSupport';
import { ThermalRangeBar } from './ThermalRangeBar';
import { ExposureChart } from './ExposureChart';
import { ThermalStatusIcon } from './ThermalStatusIcon';
import { DailyStrip } from './DailyStrip';
import { PlanAheadCard } from './PlanAheadCard';

interface ExposureStepProps {
  confirmed: ConfirmedLabel;
  lang: Language;
  onEditDetails: () => void;
  onScanAnother: () => void;
  copy: TranslationCopy;
}

const QUICK_CITIES: GeoLocationResult[] = [
  {
    id: 1269843,
    name: 'Hyderabad',
    admin1: 'Telangana',
    country: 'India',
    countryCode: 'IN',
    latitude: 17.38405,
    longitude: 78.45636,
    timezone: 'Asia/Kolkata',
    population: 6993262,
  },
  {
    id: 1275339,
    name: 'Mumbai',
    admin1: 'Maharashtra',
    country: 'India',
    countryCode: 'IN',
    latitude: 19.07283,
    longitude: 72.88261,
    timezone: 'Asia/Kolkata',
    population: 12691836,
  },
  {
    id: 1273294,
    name: 'Delhi',
    admin1: 'Delhi',
    country: 'India',
    countryCode: 'IN',
    latitude: 28.65195,
    longitude: 77.23149,
    timezone: 'Asia/Kolkata',
    population: 10927986,
  },
  {
    id: 2643743,
    name: 'London',
    admin1: 'England',
    country: 'United Kingdom',
    countryCode: 'GB',
    latitude: 51.50853,
    longitude: -0.12574,
    timezone: 'Europe/London',
    population: 8961989,
  },
];

const PERIOD_PRESETS = [7, 30, 90, 180, 365] as const;

function calcIsoDaysInclusive(startDate: string, endDate: string): number {
  const [sy, sm, sd] = startDate.split('-').map(Number);
  const [ey, em, ed] = endDate.split('-').map(Number);
  return Math.floor((Date.UTC(ey, em - 1, ed) - Date.UTC(sy, sm - 1, sd)) / 86_400_000) + 1;
}

function getDefaultDateSpan(days: number): { startDate: string; endDate: string } {
  const now = new Date();
  const yesterday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1)
  );
  const start = new Date(yesterday.getTime() - (days - 1) * 86_400_000);
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: yesterday.toISOString().slice(0, 10),
  };
}

function formatCompactDateRange(startIso: string, endIso: string): string {
  const s = formatShortDate(startIso);
  const e = formatShortDate(endIso);
  const sMonth = s.split(' ')[0];
  const eMonth = e.split(' ')[0];
  const eDay = e.split(' ')[1];
  if (sMonth === eMonth && startIso.slice(0, 4) === endIso.slice(0, 4)) {
    return `${s}–${eDay}`;
  }
  return `${s}–${e}`;
}

export function ExposureStep({
  confirmed,
  lang,
  onEditDetails,
  onScanAnother,
  copy,
}: ExposureStepProps) {
  const [viewMode, setViewMode] = useState<'setup' | 'result'>('setup');
  const [dataMode, setDataMode] = useState<'live' | 'sample'>('live');
  const [scenario, setScenario] = useState<StorageScenarioId>('bedroom_shelf');

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GeoLocationResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [selectedLocation, setSelectedLocation] = useState<GeoLocationResult>(QUICK_CITIES[0]);
  const [weather, setWeather] = useState<WeatherHistoryResponse | null>(null);
  const [isLoadingWeather, setIsLoadingWeather] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const [selectedChartDate, setSelectedChartDate] = useState<string>('');
  const [showEvidence, setShowEvidence] = useState<boolean>(false);
  const [manualTempInput, setManualTempInput] = useState<string>('');
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');

  const copyTimerRef = useRef<number | null>(null);
  const weatherAbortRef = useRef<AbortController | null>(null);
  const resultTopRef = useRef<HTMLDivElement | null>(null);

  const initialSpan = useMemo(() => getDefaultDateSpan(7), []);
  const [periodMode, setPeriodMode] = useState<'preset' | 'custom'>('preset');
  const [presetDays, setPresetDays] = useState<number>(7);
  const [customStartInput, setCustomStartInput] = useState<string>(initialSpan.startDate);
  const [customEndInput, setCustomEndInput] = useState<string>(initialSpan.endDate);
  const [activeCustomRange, setActiveCustomRange] = useState<{
    startDate: string;
    endDate: string;
  } | null>(null);
  const [periodError, setPeriodError] = useState<string | null>(null);
  const [isHypotheticalPeriod, setIsHypotheticalPeriod] = useState<boolean>(false);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (weatherAbortRef.current) {
        weatherAbortRef.current.abort();
      }
    };
  }, []);

  const bounds = useMemo(
    () => ({
      minTempC: confirmed.minTempC,
      minTempInclusive: confirmed.minTempInclusive,
      maxTempC: confirmed.maxTempC,
      maxTempInclusive: confirmed.maxTempInclusive,
    }),
    [
      confirmed.minTempC,
      confirmed.minTempInclusive,
      confirmed.maxTempC,
      confirmed.maxTempInclusive,
    ]
  );

  const boundExpression = formatBoundExpression(bounds);
  const compactBoundLabel = useMemo(() => formatCompactBoundTile(bounds, lang), [bounds, lang]);

  const scrollToResultTop = () => {
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      resultTopRef.current?.focus({ preventScroll: true });
    });
  };

  const buildPeriodQuery = (): WeatherPeriodQuery | null => {
    if (periodMode === 'custom') {
      if (!customStartInput || !customEndInput || customStartInput > customEndInput) {
        setPeriodError(copy.periodInvalidDates);
        return null;
      }
      const span = calcIsoDaysInclusive(customStartInput, customEndInput);
      if (!Number.isFinite(span) || span < 1) {
        setPeriodError(copy.periodInvalidDates);
        return null;
      }
      if (span > 366) {
        setPeriodError(copy.periodMaxRangeError);
        return null;
      }
      setPeriodError(null);
      setActiveCustomRange({ startDate: customStartInput, endDate: customEndInput });
      return { startDate: customStartInput, endDate: customEndInput };
    }
    setPeriodError(null);
    return { days: presetDays };
  };

  const runLiveCheck = async (
    loc: GeoLocationResult,
    overridePeriod?: WeatherPeriodQuery,
    openResult = true
  ) => {
    const periodQuery = overridePeriod ?? buildPeriodQuery();
    if (!periodQuery) return;

    if (weatherAbortRef.current) {
      weatherAbortRef.current.abort();
    }
    const controller = new AbortController();
    weatherAbortRef.current = controller;

    setDataMode('live');
    setSelectedLocation(loc);
    setWeatherError(null);
    setIsLoadingWeather(true);
    setSelectedChartDate('');

    if (openResult) {
      setViewMode('result');
      setShowEvidence(false);
      scrollToResultTop();
    }

    try {
      const result = await fetchWeatherHistory(loc, periodQuery, controller.signal);
      if (weatherAbortRef.current !== controller) return;
      setWeather(result);
      setCustomStartInput(result.requestedStartDate);
      setCustomEndInput(result.requestedEndDate);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (weatherAbortRef.current !== controller) return;
      setWeather(null);
      setWeatherError(
        err instanceof WeatherApiError ? err.message : copy.cityFetchError
      );
    } finally {
      if (weatherAbortRef.current === controller) {
        setIsLoadingWeather(false);
      }
    }
  };

  const handleCheckMyStorage = () => {
    if (dataMode === 'sample') {
      setWeatherError(null);
      setViewMode('result');
      setShowEvidence(false);
      scrollToResultTop();
      return;
    }
    void runLiveCheck(selectedLocation, undefined, true);
  };

  const handleSelectCity = (loc: GeoLocationResult) => {
    setSelectedLocation(loc);
    setSearchResults([]);
    setHasSearched(false);
    setSearchError(null);
    setWeatherError(null);
  };

  const handleSelectPresetDays = (days: number) => {
    setPeriodError(null);
    setPeriodMode('preset');
    setPresetDays(days);
    setActiveCustomRange(null);
    const span = getDefaultDateSpan(days);
    setCustomStartInput(span.startDate);
    setCustomEndInput(span.endDate);
  };

  const handleCustomDateChange = (side: 'start' | 'end', val: string) => {
    setPeriodError(null);
    setPeriodMode('custom');
    if (side === 'start') setCustomStartInput(val);
    else setCustomEndInput(val);
  };

  const handleCitySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q.length < 2) return;
    setIsSearching(true);
    setSearchError(null);
    setHasSearched(true);
    try {
      const results = await searchCities(q, lang);
      setSearchResults(results);
    } catch (err: unknown) {
      setSearchResults([]);
      setSearchError(err instanceof WeatherApiError ? err.message : copy.cityFetchError);
    } finally {
      setIsSearching(false);
    }
  };

  const activeHourly = useMemo(() => {
    if (dataMode === 'sample') return SAMPLE_MODE_HOURLY;
    return weather ? weather.hourly : [];
  }, [dataMode, weather]);

  const activeSummary = useMemo(
    () => evaluateScenarioExposure(activeHourly, bounds, scenario),
    [activeHourly, bounds, scenario]
  );

  const activeDaily = useMemo(
    () => evaluateDailyExposure(activeSummary),
    [activeSummary]
  );

  const allScenarioSummaries = useMemo(
    () =>
      SCENARIO_ORDER.map((id) => {
        const summary = evaluateScenarioExposure(activeHourly, bounds, id);
        return {
          id,
          summary,
          daily: evaluateDailyExposure(summary),
        };
      }),
    [activeHourly, bounds]
  );

  const shelfSummary = useMemo(
    () => evaluateScenarioExposure(activeHourly, bounds, 'bedroom_shelf'),
    [activeHourly, bounds]
  );

  const carSummary = useMemo(
    () => evaluateScenarioExposure(activeHourly, bounds, 'parked_car'),
    [activeHourly, bounds]
  );

  const fridgeSummary = useMemo(
    () => evaluateScenarioExposure(activeHourly, bounds, 'refrigerator'),
    [activeHourly, bounds]
  );

  const fridgeDaily = useMemo(
    () => evaluateDailyExposure(fridgeSummary),
    [fridgeSummary]
  );

  const locationInsight = useMemo(
    () => compareNonRefrigeratedScenarios(activeHourly, bounds, scenario),
    [activeHourly, bounds, scenario]
  );

  const storageState = useMemo(
    () => deriveStorageCheckState(activeSummary, activeDaily),
    [activeSummary, activeDaily]
  );

  const segmentInfo = useMemo(
    () => buildSegmentBarCaption(activeSummary, activeDaily, bounds, lang),
    [activeSummary, activeDaily, bounds, lang]
  );

  const dayHeadline = useMemo(
    () => buildDayHeadline(activeSummary, activeDaily, lang),
    [activeSummary, activeDaily, lang]
  );

  const instructionChips = useMemo(
    () => buildShortInstructionChips(confirmed, bounds, lang),
    [confirmed, bounds, lang]
  );

  const currentReadingEval = useMemo(
    () => evaluateCurrentReading(manualTempInput, bounds, lang),
    [manualTempInput, bounds, lang]
  );

  const referenceDateIso = useMemo(() => {
    if (dataMode === 'live' && weather?.localToday) return weather.localToday;
    return new Date().toISOString().slice(0, 10);
  }, [dataMode, weather]);

  const expiryEval = useMemo(
    () => evaluateExpiryStatus(confirmed.expiryRaw, confirmed.expiryNormalized, referenceDateIso),
    [confirmed.expiryRaw, confirmed.expiryNormalized, referenceDateIso]
  );

  const expiryStatusNote = useMemo(() => {
    if (expiryEval.status === 'unknown') return copy.expiryUnknownAlert;
    if (expiryEval.status === 'past') return copy.expiryPastAlert(confirmed.expiryRaw ?? '');
    if (expiryEval.status === 'upcoming') {
      return copy.expiryUpcomingNote(confirmed.expiryRaw ?? '', expiryEval.daysUntilExpiry ?? 0);
    }
    return copy.expiryValidNote(confirmed.expiryRaw ?? '');
  }, [expiryEval, confirmed.expiryRaw, copy]);

  const availableDates = useMemo(() => {
    const set = new Set<string>();
    activeHourly.forEach((h) => set.add(h.date));
    return Array.from(set);
  }, [activeHourly]);

  const peakContrastDate = useMemo(
    () => findPeakContrastDate(shelfSummary.series, carSummary.series),
    [shelfSummary.series, carSummary.series]
  );

  useEffect(() => {
    if (peakContrastDate && (!selectedChartDate || !availableDates.includes(selectedChartDate))) {
      setSelectedChartDate(peakContrastDate);
    }
  }, [peakContrastDate, availableDates, selectedChartDate]);

  const effectiveChartDate = selectedChartDate || peakContrastDate || availableDates[0] || '';

  const shelfDaySeries = useMemo(
    () => shelfSummary.series.filter((s) => s.date === effectiveChartDate),
    [shelfSummary.series, effectiveChartDate]
  );

  const carDaySeries = useMemo(
    () => carSummary.series.filter((s) => s.date === effectiveChartDate),
    [carSummary.series, effectiveChartDate]
  );

  const combinedQualitativeWarnings = Array.from(
    new Set([
      ...confirmed.qualitativeWarnings,
      ...(confirmed.doNotFreeze === true &&
      !confirmed.qualitativeWarnings.some((w) => /freeze/i.test(w))
        ? ['Do not freeze']
        : []),
      ...(confirmed.doNotRefrigerate === true &&
      !confirmed.qualitativeWarnings.some((w) => /refrigerat/i.test(w))
        ? ['Do not refrigerate']
        : []),
    ])
  );

  const stateHeadline = dayHeadline;

  const stateSummary = (() => {
    if (storageState === 'possible_exposure') return copy.closerLookSummary;
    if (storageState === 'no_excursion') return copy.noCrossingSummary;
    if (activeSummary.checkedBoundsMode === 'none') {
      return copy.couldntCompleteNoBounds;
    }
    if (activeSummary.validSamples === 0 || activeDaily.totalDays === 0) {
      return copy.couldntCompleteNoWeather;
    }
    return copy.couldntCompleteIncomplete;
  })();

  const checkNowGuidance = (() => {
    if (storageState === 'possible_exposure') return copy.checkNowCrossings;
    if (storageState === 'no_excursion') return copy.checkNowNoCrossings;
    return copy.checkNowInconclusive;
  })();

  const contextStripText = useMemo(() => {
    const scenLabel = copy.scenarios[scenario].label;
    if (dataMode === 'sample') {
      return `${scenLabel} · ${copy.periodTypeSample}`;
    }
    if (weather) {
      const rangeStr = formatCompactDateRange(
        weather.requestedStartDate,
        weather.requestedEndDate
      );
      const dayLabel =
        lang === 'hi' ? `${weather.requestedDays} दिन` : `${weather.requestedDays} days`;
      return `${scenLabel} · ${selectedLocation.name} · ${rangeStr} · ${dayLabel}`;
    }
    return `${scenLabel} · ${selectedLocation.name}`;
  }, [copy.scenarios, copy.periodTypeSample, scenario, dataMode, weather, selectedLocation, lang]);

  const roundedPeakDisplay = formatTempDisplay(activeSummary.peakTempC, bounds);

  const sourceText =
    confirmed.sourceMode === 'live_gemini' ? copy.sourceLiveGemini : copy.sourceSamplePreset;

  const handleCopyPharmacistSummary = async () => {
    const info = copy.scenarios[scenario];
    const dateRange =
      dataMode === 'live' && weather
        ? `${weather.requestedStartDate} to ${weather.requestedEndDate}`
        : dataMode === 'sample'
          ? 'Fictional sample day'
          : null;

    const summaryText = buildPharmacistSummaryText({
      confirmed,
      bounds,
      lang,
      dataMode,
      location: selectedLocation,
      requestedDays: dataMode === 'live' && weather ? weather.requestedDays : null,
      requestedDateRange:
        dataMode === 'live' && weather
          ? `${weather.requestedStartDate} to ${weather.requestedEndDate}`
          : null,
      availableDateRange:
        dataMode === 'live' && weather
          ? weather.availableStartDate && weather.availableEndDate
            ? `${weather.availableStartDate} to ${weather.availableEndDate}`
            : null
          : null,
      isHypotheticalPeriod: dataMode === 'live' && isHypotheticalPeriod,
      dateRange,
      timezone: dataMode === 'live' && weather ? weather.timezone : null,
      sourceBreakdown: dataMode === 'live' && weather ? weather.sourceBreakdown : undefined,
      scenarioId: scenario,
      scenarioLabel: info.label,
      scenarioFormula: info.formula,
      scenarioAssumption: info.assumption,
      storageCheckStateLabel: stateHeadline,
      expiryStatusNote,
      suggestedQuestion: copy.pharmacistQuestionText,
      summary: activeSummary,
      shelfSummary,
      carSummary,
      scenarioSummaries: allScenarioSummaries.map((row) => ({
        label: copy.scenarios[row.id].label,
        formula: copy.scenarios[row.id].formula,
        summary: row.summary,
      })),
      qualitativeWarnings: combinedQualitativeWarnings,
    });

    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }

    let ok = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(summaryText);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = summaryText;
        textarea.setAttribute('readonly', '');
        textarea.className = 'fixed -top-[9999px] left-0 opacity-0';
        document.body.appendChild(textarea);
        textarea.select();
        ok = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        ok = false;
      }
    }

    setCopyState(ok ? 'copied' : 'error');
    copyTimerRef.current = window.setTimeout(() => {
      setCopyState('idle');
      copyTimerRef.current = null;
    }, 2800);
  };

  // Visual theme tokens for the 3 consumer status states
  const statusTheme =
    storageState === 'possible_exposure'
      ? {
          card: 'border-[#E5B86E] bg-[#FFF8EB]',
          heading: 'text-[#92400E]',
          barFill: 'bg-[#C26605]',
          barTrack: 'bg-[#F3DFBC]',
          tile: 'bg-white/80 border-[#EAD0A3]',
          divider: 'border-[#EAD0A3]',
        }
      : storageState === 'no_excursion'
        ? {
            card: 'border-rule-strong bg-surface',
            heading: 'text-ink',
            barFill: 'bg-cobalt',
            barTrack: 'bg-[#E2E8F0]',
            tile: 'bg-canvas border-rule',
            divider: 'border-rule',
          }
        : {
            card: 'border-[#CBD5E1] bg-[#F3F6FA]',
            heading: 'text-ink',
            barFill: 'bg-[#94A3B8]',
            barTrack: 'bg-[#E2E8F0]',
            tile: 'bg-white border-rule',
            divider: 'border-[#CBD5E1]',
          };

  const nonFridgeRows = allScenarioSummaries.filter((row) =>
    NON_REFRIGERATED_SCENARIOS.includes(row.id)
  );
  const canShowBars =
    activeSummary.checkedBoundsMode !== 'none' &&
    nonFridgeRows.some((r) => r.summary.validSamples > 0 && r.daily.totalDays > 0);

  // ========== SETUP VIEW ==========
  if (viewMode === 'setup') {
    return (
      <section className="animate-hc-enter mx-auto max-w-3xl px-3 sm:px-6 py-5 sm:py-9">
        <div className="mb-5">
          <p className="font-mono text-xs text-cobalt font-medium mb-1">
            {copy.exposureKicker}
            {confirmed.isDemoPackaging ? ` · ${copy.sourceDemoBoxDetected}` : ''}
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink leading-[1.15] [text-wrap:balance]">
            {confirmed.productName ?? copy.exposureTitle}
          </h1>
          <p className="mt-1.5 text-sm text-ink-secondary">
            {bounds.minTempC !== null || bounds.maxTempC !== null
              ? `${copy.labelMetricTitle}: ${compactBoundLabel}`
              : copy.thermalNoNumeric}
            {confirmed.expiryRaw ? ` · ${confirmed.expiryRaw}` : ''}
          </p>
        </div>

        {/* Live vs Sample switcher */}
        <div
          role="group"
          aria-label="Weather data mode"
          className="mb-4 flex flex-col sm:inline-flex sm:flex-row rounded-lg border border-rule-strong bg-surface p-0.5 w-full sm:w-auto"
        >
          <button
            type="button"
            onClick={() => setDataMode('live')}
            aria-pressed={dataMode === 'live'}
            className={`min-h-[44px] rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              dataMode === 'live' ? 'bg-ink text-white' : 'text-ink-muted hover:text-ink'
            }`}
          >
            {copy.modeLiveWeather}
          </button>
          <button
            type="button"
            onClick={() => setDataMode('sample')}
            aria-pressed={dataMode === 'sample'}
            className={`min-h-[44px] rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              dataMode === 'sample'
                ? 'bg-amber-soft text-amber border border-amber/40'
                : 'text-ink-muted hover:text-ink border border-transparent'
            }`}
          >
            {copy.modeSampleIllustration}
          </button>
        </div>

        {dataMode === 'sample' && (
          <div className="mb-4 rounded-xl border border-amber/40 bg-amber-soft px-4 py-3 flex items-start gap-2.5 text-xs font-medium text-ink leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-amber shrink-0 mt-0.5" aria-hidden="true" />
            <span>{copy.sampleModeBanner}</span>
          </div>
        )}

        {/* Focused setup card */}
        <div className="rounded-2xl border border-rule bg-surface p-4 sm:p-6 hc-card space-y-5">
          {dataMode === 'live' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="hc-city-search" className="text-sm font-semibold text-ink">
                  {copy.citySearchLabel}
                </label>
                <span className="font-mono text-xs text-cobalt font-medium">
                  {selectedLocation.name}, {selectedLocation.countryCode ?? selectedLocation.country}
                </span>
              </div>

              <form onSubmit={handleCitySearch} className="flex gap-2">
                <div className="relative flex-1 min-w-0">
                  <Search
                    className="pointer-events-none w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="hc-city-search"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={copy.citySearchPlaceholder}
                    className="w-full min-h-[44px] rounded-lg border border-rule-strong bg-canvas pl-9 pr-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-cobalt focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSearching || searchQuery.trim().length < 2}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-rule-strong bg-surface px-4 text-xs sm:text-sm font-semibold text-ink hover:border-cobalt hover:text-cobalt transition-colors whitespace-nowrap disabled:opacity-45"
                >
                  {isSearching ? copy.citySearching : copy.citySearchButton}
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-2">
                {QUICK_CITIES.map((city) => {
                  const active = selectedLocation.id === city.id;
                  return (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => handleSelectCity(city)}
                      aria-pressed={active}
                      className={`min-h-[40px] rounded-lg px-3 text-xs border transition-colors whitespace-nowrap ${
                        active
                          ? 'border-cobalt bg-cobalt-soft text-cobalt font-semibold'
                          : 'border-rule bg-canvas text-ink-secondary hover:border-ink hover:text-ink'
                      }`}
                    >
                      {city.name}
                    </button>
                  );
                })}
              </div>

              {searchError && (
                <p role="alert" className="text-xs font-medium text-danger">
                  {searchError}
                </p>
              )}

              {searchResults.length > 0 && (
                <ul className="divide-y divide-rule rounded-lg border border-rule bg-canvas overflow-hidden">
                  {searchResults.map((loc) => (
                    <li key={loc.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectCity(loc)}
                        className="w-full min-h-[44px] flex items-center justify-between gap-2 px-3.5 py-2 text-left hover:bg-cobalt-soft/45 transition-colors"
                      >
                        <span className="min-w-0 truncate">
                          <span className="text-sm font-semibold text-ink">{loc.name}</span>
                          <span className="text-xs text-ink-muted ml-2">
                            {[loc.admin1, loc.country].filter(Boolean).join(', ')}
                          </span>
                        </span>
                        <span className="font-mono text-[11px] text-ink-muted shrink-0">
                          {loc.timezone}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {hasSearched && !isSearching && searchResults.length === 0 && !searchError && (
                <p className="text-xs text-ink-muted">{copy.cityNoResults}</p>
              )}
            </div>
          )}

          {/* Storage period */}
          {dataMode === 'live' && (
            <div className="pt-4 border-t border-rule space-y-3">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-cobalt shrink-0" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-ink">{copy.periodTitle}</h2>
              </div>

              <div
                role="group"
                aria-label={copy.periodTitle}
                className="grid grid-cols-[repeat(3,minmax(0,1fr))] sm:grid-cols-[repeat(5,minmax(0,1fr))] gap-2"
              >
                {PERIOD_PRESETS.map((days) => {
                  const active = periodMode === 'preset' && presetDays === days;
                  return (
                    <button
                      key={days}
                      type="button"
                      onClick={() => handleSelectPresetDays(days)}
                      aria-pressed={active}
                      className={`min-h-[44px] rounded-lg px-2 text-xs border transition-colors whitespace-nowrap tabular-nums ${
                        active
                          ? 'border-cobalt bg-cobalt-soft text-cobalt font-semibold'
                          : 'border-rule bg-canvas text-ink-secondary hover:border-ink hover:text-ink'
                      }`}
                    >
                      {copy.periodPresetLabel(days)}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2.5">
                <div className="min-w-0">
                  <label htmlFor="hc-start-date" className="block text-[11px] text-ink-muted mb-1">
                    {copy.periodStartLabel}
                  </label>
                  <input
                    id="hc-start-date"
                    type="date"
                    value={customStartInput}
                    onChange={(e) => handleCustomDateChange('start', e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-rule-strong bg-canvas px-2.5 py-2 font-mono text-xs text-ink focus:border-cobalt focus:outline-none"
                  />
                </div>
                <div className="min-w-0">
                  <label htmlFor="hc-end-date" className="block text-[11px] text-ink-muted mb-1">
                    {copy.periodEndLabel}
                  </label>
                  <input
                    id="hc-end-date"
                    type="date"
                    value={customEndInput}
                    onChange={(e) => handleCustomDateChange('end', e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-rule-strong bg-canvas px-2.5 py-2 font-mono text-xs text-ink focus:border-cobalt focus:outline-none"
                  />
                </div>
              </div>

              {periodError && (
                <p role="alert" className="text-xs font-medium text-danger">
                  {periodError}
                </p>
              )}

              <label className="flex items-start gap-2.5 text-xs text-ink-secondary cursor-pointer select-none min-h-[44px] py-1">
                <input
                  type="checkbox"
                  checked={isHypotheticalPeriod}
                  onChange={(e) => setIsHypotheticalPeriod(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-rule-strong text-cobalt accent-cobalt shrink-0"
                />
                <span className="min-w-0 leading-snug">
                  <span className="font-medium text-ink">{copy.periodHypotheticalLabel}</span>
                </span>
              </label>
            </div>
          )}

          {/* Storage location */}
          <div className={dataMode === 'live' ? 'pt-4 border-t border-rule space-y-2.5' : 'space-y-2.5'}>
            <h2 className="text-sm font-semibold text-ink">{copy.scenariosTitle}</h2>
            <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] sm:grid-cols-[repeat(3,minmax(0,1fr))] gap-2">
              {SCENARIO_ORDER.map((id) => {
                const info = copy.scenarios[id];
                const active = scenario === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setScenario(id)}
                    aria-pressed={active}
                    className={`min-w-0 flex flex-col items-start justify-between rounded-xl p-3 border text-left transition-colors min-h-[64px] ${
                      active
                        ? 'border-cobalt bg-cobalt-soft text-ink'
                        : 'border-rule bg-canvas text-ink-secondary hover:border-rule-strong hover:text-ink'
                    }`}
                  >
                    <span className="text-xs sm:text-sm font-semibold text-ink leading-tight break-words w-full">
                      {info.label}
                    </span>
                    <span className="font-mono text-[10px] text-ink-muted mt-1 leading-snug break-words w-full">
                      {info.formula}
                    </span>
                  </button>
                );
              })}
            </div>
            {scenario === 'refrigerator' && (
              <p className="text-xs text-amber font-medium leading-relaxed">{copy.fridgeCaveat}</p>
            )}
          </div>

          {/* Primary action CTA */}
          <button
            type="button"
            onClick={handleCheckMyStorage}
            className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-xl bg-cobalt px-5 py-3 text-base font-semibold text-white hover:bg-cobalt-hover transition-colors"
          >
            <span>{copy.checkMyStorageCta}</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>

          <p className="text-center text-[11px] text-ink-muted leading-relaxed">
            {copy.compactDisclaimer}
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onEditDetails}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-rule-strong bg-surface px-4 py-2 text-xs font-medium text-ink hover:border-ink transition-colors"
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            {copy.editDetailsCta}
          </button>
          <button
            type="button"
            onClick={onScanAnother}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-rule-strong bg-surface px-4 py-2 text-xs font-medium text-ink hover:border-ink transition-colors"
          >
            <ScanLine className="w-3.5 h-3.5" aria-hidden="true" />
            {copy.scanAnotherCta}
          </button>
        </div>
      </section>
    );
  }

  // ========== DEDICATED CONSUMER RESULT VIEW ==========
  return (
    <section
      ref={resultTopRef}
      tabIndex={-1}
      className="animate-hc-enter mx-auto max-w-3xl px-3 sm:px-6 py-4 sm:py-8 focus:outline-none"
    >
      {/* Compact context strip with Edit button */}
      <div className="mb-3.5 flex items-center justify-between gap-2 rounded-xl border border-rule bg-surface px-3.5 py-2 min-h-[48px]">
        <div className="min-w-0">
          <p className="font-mono text-xs font-medium text-ink truncate">{contextStripText}</p>
          {dataMode === 'live' && isHypotheticalPeriod && (
            <p className="font-mono text-[10px] font-semibold text-amber">
              {copy.periodHypotheticalBadge}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setViewMode('setup')}
          className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-rule-strong bg-canvas px-3 py-1.5 text-xs font-semibold text-ink hover:border-cobalt hover:text-cobalt transition-colors whitespace-nowrap"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          {copy.editSetupBtn}
        </button>
      </div>

      {/* Loading / Upstream Error States */}
      {isLoadingWeather && dataMode === 'live' ? (
        <div className="rounded-2xl border border-rule bg-surface p-8 hc-card mb-4">
          <div className="h-1.5 w-full rounded-full bg-surface-subtle hc-scan-bar mb-4" />
          <p className="text-sm font-medium text-ink-secondary">
            {copy.periodLoadingDynamic(
              periodMode === 'custom' && activeCustomRange
                ? calcIsoDaysInclusive(activeCustomRange.startDate, activeCustomRange.endDate)
                : presetDays
            )}
          </p>
        </div>
      ) : weatherError && dataMode === 'live' ? (
        <div
          role="alert"
          className="rounded-2xl border border-danger/30 bg-danger-soft p-6 mb-4 space-y-3"
        >
          <p className="text-base font-semibold text-danger">{copy.couldntCompleteTitle}</p>
          <p className="text-sm text-ink-secondary">{weatherError}</p>
          <p className="text-xs text-ink-muted">{copy.weatherNeverFallback}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => void runLiveCheck(selectedLocation, undefined, true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-white"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              {copy.weatherRetry}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('setup')}
              className="inline-flex min-h-[44px] items-center rounded-lg border border-rule-strong bg-surface px-4 py-2 text-xs font-semibold text-ink"
            >
              {copy.fixDatesBtn}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* 1. WHAT HAPPENED? */}
          <div className={`rounded-2xl border p-5 sm:p-6 hc-card ${statusTheme.card}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-[11px] uppercase tracking-wider font-semibold text-ink-secondary">
                  {copy.q1Title}
                  {confirmed.productName ? ` · ${confirmed.productName}` : ''}
                </p>
                <h1
                  className={`mt-1.5 text-[22px] sm:text-[28px] font-semibold tracking-tight leading-[1.18] [text-wrap:balance] ${statusTheme.heading}`}
                >
                  {stateHeadline}
                </h1>
              </div>
              <ThermalStatusIcon state={storageState} />
            </div>

            <p className="mt-2.5 text-sm sm:text-base text-ink leading-relaxed">
              {stateSummary}
            </p>

            {/* Clear action button when storage check couldn't complete */}
            {storageState === 'unable_to_assess' && (
              <div className="mt-3.5 flex flex-wrap gap-2">
                {activeSummary.checkedBoundsMode === 'none' ? (
                  <button
                    type="button"
                    onClick={onEditDetails}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-white hover:bg-navy-surface transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    {copy.fixDetailsBtn}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setViewMode('setup')}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-white hover:bg-navy-surface transition-colors"
                  >
                    <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                    {copy.fixDatesBtn}
                  </button>
                )}
              </div>
            )}

            {/* Supporting context metric tiles */}
            <div className="mt-4 grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2.5">
              <div className={`min-w-0 rounded-xl border px-3.5 py-3 ${statusTheme.tile}`}>
                <p className="text-[11px] text-ink-muted">{copy.labelMetricTitle}</p>
                <p className="font-mono text-base sm:text-lg font-semibold text-ink tabular-nums mt-0.5 break-words">
                  {compactBoundLabel}
                </p>
              </div>
              <div className={`min-w-0 rounded-xl border px-3.5 py-3 ${statusTheme.tile}`}>
                <p className="text-[11px] text-ink-muted">{copy.peakMetricTitle}</p>
                <p className="font-mono text-base sm:text-lg font-semibold text-ink tabular-nums mt-0.5">
                  {roundedPeakDisplay}
                </p>
              </div>
            </div>

            {/* Day-by-day strip (tiles <= 31 days, monthly summary > 31 days) */}
            {activeDaily.totalDays > 0 && (
              <div className={`mt-4 pt-3.5 border-t ${statusTheme.divider}`}>
                <DailyStrip
                  daily={activeDaily}
                  bounds={bounds}
                  lang={lang}
                  selectedDate={effectiveChartDate}
                  onSelectDate={(d) => {
                    setSelectedChartDate(d);
                    setShowEvidence(true);
                  }}
                />
                {activeDaily.hasIncompleteCoverage && (
                  <p className="mt-2 font-mono text-[11px] font-medium text-[#92400E] leading-snug">
                    {copy.incompleteCoverageNote(activeDaily.incompleteDays)}
                  </p>
                )}
              </div>
            )}

            {/* Immediate compact disclaimer */}
            <p className={`mt-4 pt-3 border-t text-[11px] text-ink-muted leading-snug ${statusTheme.divider}`}>
              {copy.compactDisclaimer}
            </p>
          </div>

          {/* 2. WHAT SHOULD I CHECK NOW? */}
          <div className="rounded-2xl border border-rule bg-surface p-4 sm:p-5 hc-card space-y-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider font-semibold text-cobalt">
                {copy.q2Title}
              </p>
              <p className="mt-1.5 text-sm text-ink leading-relaxed">{checkNowGuidance}</p>
            </div>

            {/* Short label instructions + separate expiry flag */}
            <div className="flex flex-wrap gap-1.5">
              {instructionChips.map((chip) => (
                <span
                  key={chip}
                  className="inline-flex items-center rounded-md border border-rule-strong bg-canvas px-2.5 py-1 text-xs font-medium text-ink"
                >
                  {chip}
                </span>
              ))}
              {confirmed.expiryRaw ? (
                <span
                  className={`inline-flex items-center rounded-md border px-2.5 py-1 font-mono text-xs font-medium tabular-nums ${
                    expiryEval.requiresAttention
                      ? 'border-[#E5B86E] bg-[#FFF8EB] text-[#92400E]'
                      : 'border-rule bg-canvas text-ink-secondary'
                  }`}
                >
                  {confirmed.expiryRaw}
                </span>
              ) : (
                <span className="inline-flex items-center rounded-md border border-[#E5B86E] bg-[#FFF8EB] px-2.5 py-1 text-xs font-medium text-[#92400E]">
                  {copy.expiryRawLabel}: {copy.unknownText}
                </span>
              )}
            </div>

            {expiryEval.requiresAttention && (
              <p className="text-xs font-medium text-[#92400E] leading-snug">{expiryStatusNote}</p>
            )}

            {/* Thermometer note & optional current reading */}
            <div className="pt-3.5 border-t border-rule space-y-2.5">
              <p className="text-xs text-ink-secondary leading-relaxed">
                {copy.storeCorrectlyHint}
              </p>
              <div className="flex items-center gap-1.5">
                <Thermometer className="w-3.5 h-3.5 text-cobalt shrink-0" aria-hidden="true" />
                <label htmlFor="hc-manual-temp" className="text-xs font-semibold text-ink">
                  {copy.manualTempLabel}
                </label>
                <span className="font-mono text-[10px] text-ink-muted ml-auto">
                  {copy.manualTempTag}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="hc-manual-temp"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={manualTempInput}
                  onChange={(e) => setManualTempInput(e.target.value)}
                  placeholder={copy.manualTempPlaceholder}
                  className="w-32 min-h-[44px] rounded-lg border border-rule-strong bg-canvas px-3 py-2 font-mono text-sm text-ink placeholder:text-ink-muted focus:border-cobalt focus:outline-none"
                />
                {manualTempInput && (
                  <button
                    type="button"
                    onClick={() => setManualTempInput('')}
                    className="min-h-[44px] px-2.5 text-xs font-medium text-ink-muted hover:text-ink"
                  >
                    {copy.clearTray}
                  </button>
                )}
              </div>
              {currentReadingEval.status !== 'idle' && (
                <p
                  className={`text-xs leading-snug ${
                    currentReadingEval.status === 'outside'
                      ? 'font-medium text-[#92400E]'
                      : currentReadingEval.status === 'invalid'
                        ? 'font-medium text-danger'
                        : 'text-ink-secondary'
                  }`}
                >
                  {currentReadingEval.text}
                </p>
              )}
            </div>

            {/* Compact Ask a pharmacist block */}
            <div className="rounded-xl border border-cobalt/25 bg-cobalt-soft/45 p-3.5 sm:p-4">
              <div className="flex items-start gap-2.5">
                <Stethoscope className="w-4 h-4 text-cobalt shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-semibold text-ink leading-snug">
                    {copy.askPharmacistCompactTitle}
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-secondary leading-snug">
                    “{copy.pharmacistQuestionText}”
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyPharmacistSummary}
                className="mt-3 w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-cobalt px-4 py-2 text-sm font-semibold text-white hover:bg-cobalt-hover transition-colors"
              >
                {copyState === 'copied' ? (
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {copyState === 'copied'
                    ? copy.copySummaryCopied
                    : copyState === 'error'
                      ? copy.copySummaryFailed
                      : copy.copyReportQuestionBtn}
                </span>
              </button>
              <p className="mt-2 text-[11px] text-ink-muted leading-snug">
                {copy.copySummaryPrivacyHint}
              </p>
            </div>
          </div>

          {/* 2b. PLAN AHEAD — TODAY & TOMORROW (independent non-blocking forecast) */}
          <PlanAheadCard
            location={selectedLocation}
            dataMode={dataMode}
            scenario={scenario}
            bounds={bounds}
            copy={copy}
          />

          {/* 3. WHERE MIGHT STORAGE BE BETTER? */}
          <div className="rounded-2xl border border-rule bg-surface p-4 sm:p-5 hc-card">
            <div className="mb-3">
              <p className="font-mono text-[11px] uppercase tracking-wider font-semibold text-cobalt">
                {copy.q3Title}
              </p>
              <h2 className="mt-1 text-sm sm:text-base font-semibold text-ink">
                {copy.compareBarsTitle}
              </h2>
              <p className="text-xs text-ink-muted mt-0.5 leading-snug">
                {copy.compareBarsSub} {copy.comparePeakTieBreak}
              </p>
            </div>

            {locationInsight.comparable && !locationInsight.worthCheckingScenarioId && (
              <div className="mb-3 rounded-lg border border-rule bg-canvas px-3 py-2 text-xs text-ink-secondary leading-snug">
                {copy.coolerSpotFallback}
              </div>
            )}

            <div className="space-y-2">
              {nonFridgeRows.map(({ id, summary, daily }) => {
                const info = copy.scenarios[id];
                const isSelected = scenario === id;
                const isWorthChecking =
                  locationInsight.comparable && locationInsight.worthCheckingScenarioId === id;
                const barWidth =
                  canShowBars && daily.totalDays > 0
                    ? Math.round((daily.outsideDays / daily.totalDays) * 100)
                    : 0;
                const dayLabel = daily.totalDays === 1 ? 'day' : 'days';
                const dayMetric =
                  canShowBars && daily.totalDays > 0
                    ? lang === 'hi'
                      ? `${daily.outsideDays}/${daily.totalDays} दिन`
                      : `${daily.outsideDays}/${daily.totalDays} ${dayLabel}`
                    : '—';
                const peakText =
                  summary.peakTempC !== null ? formatTempDisplay(summary.peakTempC, bounds) : null;

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setScenario(id)}
                    aria-pressed={isSelected}
                    className={`w-full min-h-[58px] rounded-xl border p-3 text-left transition-colors ${
                      isSelected
                        ? 'border-cobalt bg-cobalt-soft/55'
                        : 'border-rule bg-canvas hover:border-rule-strong'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="min-w-0 truncate text-xs sm:text-sm font-semibold text-ink">
                        {info.label}
                        <span className="font-mono text-[10px] font-normal text-ink-muted ml-1.5">
                          {info.formula}
                        </span>
                      </span>
                      <span className="font-mono text-xs font-semibold text-ink tabular-nums shrink-0">
                        {dayMetric}
                        {peakText && canShowBars ? (
                          <span className="font-normal text-ink-muted ml-1.5">· {peakText}</span>
                        ) : null}
                      </span>
                    </div>

                    <div className="mt-2 h-2 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                      {canShowBars && daily.totalDays > 0 && (
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            daily.outsideDays > 0 ? 'bg-[#C26605]' : 'bg-[#94A3B8]'
                          }`}
                          style={{
                            width: `${Math.min(100, Math.max(daily.outsideDays > 0 ? 4 : 0, barWidth))}%`,
                          }}
                        />
                      )}
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                      {isWorthChecking ? (
                        <span className="text-[11px] font-semibold text-cobalt">
                          {copy.worthCheckingTag}
                        </span>
                      ) : (
                        <span className="text-[11px] text-ink-muted">
                          {daily.unknownDays > 0
                            ? lang === 'hi'
                              ? `${daily.unknownDays} दिन अज्ञात`
                              : `${daily.unknownDays} unknown`
                            : daily.hasIncompleteCoverage
                              ? lang === 'hi'
                                ? 'अधूरा कवरेज'
                                : 'Incomplete coverage'
                              : ''}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Refrigerator separated as hypothetical assumption (never auto-recommended) */}
            <div className="mt-3.5 pt-3.5 border-t border-dashed border-rule-strong">
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-2">
                {copy.compareFridgeHeader}
              </p>
              <button
                type="button"
                onClick={() => setScenario('refrigerator')}
                aria-pressed={scenario === 'refrigerator'}
                className={`w-full min-h-[56px] rounded-xl border p-3 text-left transition-colors ${
                  scenario === 'refrigerator'
                    ? 'border-cobalt bg-cobalt-soft/55'
                    : 'border-rule bg-surface-subtle/60 hover:border-rule-strong'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-ink">
                    {copy.scenarios.refrigerator.label}
                  </span>
                  <span className="font-mono text-xs font-semibold text-ink-secondary tabular-nums shrink-0">
                    {activeSummary.checkedBoundsMode !== 'none' && fridgeDaily.totalDays > 0
                      ? lang === 'hi'
                        ? `${fridgeDaily.outsideDays}/${fridgeDaily.totalDays} दिन`
                        : `${fridgeDaily.outsideDays}/${fridgeDaily.totalDays} ${fridgeDaily.totalDays === 1 ? 'day' : 'days'}`
                      : '—'}
                  </span>
                </div>
                <p className="text-[11px] text-ink-muted mt-1">{copy.compareFridgeTag}</p>
              </button>
            </div>
          </div>

          {/* 5. EXPANDABLE "SEE THE EVIDENCE" SECTION */}
          <div className="rounded-2xl border border-rule bg-surface hc-card overflow-hidden">
            <button
              type="button"
              onClick={() => setShowEvidence((prev) => !prev)}
              aria-expanded={showEvidence}
              aria-controls="hc-evidence-panel"
              className="w-full min-h-[56px] flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 text-left hover:bg-surface-subtle/60 transition-colors"
            >
              <div className="min-w-0">
                <span className="text-sm font-semibold text-ink block">
                  {showEvidence ? copy.seeEvidenceHide : copy.seeEvidenceShow}
                </span>
                <span className="text-xs text-ink-muted block mt-0.5 truncate">
                  {copy.seeEvidenceSub}
                </span>
              </div>
              {showEvidence ? (
                <ChevronUp className="w-5 h-5 text-cobalt shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-5 h-5 text-cobalt shrink-0" aria-hidden="true" />
              )}
            </button>

            {showEvidence && (
              <div
                id="hc-evidence-panel"
                className="border-t border-rule p-4 sm:p-5 space-y-5 bg-canvas"
              >
                {/* Single-day interactive chart */}
                <div className="rounded-xl border border-rule bg-surface p-4 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-rule mb-3.5">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] font-medium text-cobalt">
                        {copy.chartSingleDayBadge}
                        {effectiveChartDate ? ` · ${formatShortDate(effectiveChartDate)}` : ''}
                      </p>
                      <h3 className="text-sm sm:text-base font-semibold text-ink">
                        {copy.chartSectionTitle}
                      </h3>
                    </div>

                    {availableDates.length > 1 && (
                      <select
                        aria-label={copy.chartDaySelectLabel}
                        value={effectiveChartDate}
                        onChange={(e) => setSelectedChartDate(e.target.value)}
                        className="min-h-[40px] rounded-md border border-rule-strong bg-canvas px-2.5 py-1 font-mono text-xs text-ink focus:border-cobalt focus:outline-none"
                      >
                        {availableDates.map((d) => (
                          <option key={d} value={d}>
                            {formatShortDate(d)}
                            {d === peakContrastDate ? ` · ${copy.chartPeakDayOption}` : ''}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <ExposureChart
                    shelfDaySeries={shelfDaySeries}
                    carDaySeries={carDaySeries}
                    minTempC={bounds.minTempC}
                    minTempInclusive={bounds.minTempInclusive}
                    maxTempC={bounds.maxTempC}
                    maxTempInclusive={bounds.maxTempInclusive}
                    copy={copy}
                  />
                </div>

                {/* Weather provenance & exact numbers */}
                <div className="rounded-xl border border-rule bg-surface p-4 text-xs space-y-2">
                  <h3 className="text-sm font-semibold text-ink">
                    {copy.periodSourceLabel} & {copy.heroCoverage}
                  </h3>
                  {dataMode === 'live' && weather ? (
                    <dl className="space-y-1.5">
                      <div className="flex flex-wrap justify-between gap-1">
                        <dt className="text-ink-muted">{copy.metaLocation}</dt>
                        <dd className="font-mono text-ink">
                          {selectedLocation.name}, {selectedLocation.country} ({weather.timezone})
                        </dd>
                      </div>
                      <div className="flex flex-wrap justify-between gap-1">
                        <dt className="text-ink-muted">{copy.periodRequestedLabel}</dt>
                        <dd className="font-mono text-ink tabular-nums">
                          {weather.requestedStartDate} → {weather.requestedEndDate} (
                          {weather.requestedDays}d)
                        </dd>
                      </div>
                      <div className="flex flex-wrap justify-between gap-1">
                        <dt className="text-ink-muted">{copy.periodAvailableLabel}</dt>
                        <dd className="font-mono text-ink tabular-nums">
                          {weather.availableStartDate && weather.availableEndDate
                            ? `${weather.availableStartDate} → ${weather.availableEndDate}`
                            : copy.periodNoneAvailable}
                        </dd>
                      </div>
                      <div className="flex flex-wrap justify-between gap-1">
                        <dt className="text-ink-muted">{copy.dailyCoverageLabel}</dt>
                        <dd className="font-mono text-ink tabular-nums">
                          {segmentInfo.text}
                        </dd>
                      </div>
                      <div className="flex flex-wrap justify-between gap-1">
                        <dt className="text-ink-muted">{copy.peakMetricTitle}</dt>
                        <dd className="font-mono text-ink tabular-nums">
                          {formatTempDisplay(activeSummary.peakTempC, bounds)}
                        </dd>
                      </div>
                      <div className="pt-1.5 space-y-1 font-mono text-[11px] text-ink-secondary">
                        {weather.sourceBreakdown.map((s) => (
                          <div key={s.source} className="tabular-nums">
                            {s.label} ({s.startDate} → {s.endDate})
                          </div>
                        ))}
                      </div>
                    </dl>
                  ) : (
                    <p className="text-ink-secondary">{copy.sampleModeBanner}</p>
                  )}

                  <p className="pt-2 border-t border-rule text-ink-muted">
                    {copy.openMeteoCreditPrefix}{' '}
                    <a
                      href="https://open-meteo.com/en/license"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-cobalt hover:underline font-medium"
                    >
                      {copy.openMeteoLicenseText}
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                    .
                  </p>
                </div>

                {/* Confirmed label record + warnings + assumptions */}
                <div className="rounded-xl border border-rule bg-surface p-4 space-y-3 text-xs">
                  <div className="flex flex-wrap items-baseline justify-between gap-1">
                    <h3 className="text-sm font-semibold text-ink">{copy.confirmedSummaryTitle}</h3>
                    <span className="font-mono text-[11px] text-ink-muted">{sourceText}</span>
                  </div>
                  <p className="font-mono text-ink bg-canvas border border-rule rounded-lg p-3 leading-relaxed break-words">
                    {confirmed.printedStorageInstructions
                      ? `“${confirmed.printedStorageInstructions}”`
                      : copy.unknownText}
                  </p>
                  <p className="text-ink-secondary">
                    <span className="font-semibold text-ink">{copy.heroCheckedBoundLabel}:</span>{' '}
                    <span className="font-mono">{boundExpression}</span>
                  </p>
                  <p className="text-ink-secondary">
                    <span className="font-semibold text-ink">{copy.expiryRawLabel}:</span>{' '}
                    {confirmed.expiryRaw ?? copy.unknownText} — {expiryStatusNote}
                  </p>
                  {combinedQualitativeWarnings.length > 0 && (
                    <p className="text-ink-secondary">
                      <span className="font-semibold text-ink">
                        {copy.qualitativeWarningsTitle}:
                      </span>{' '}
                      {combinedQualitativeWarnings.join(' · ')}
                    </p>
                  )}
                  <ThermalRangeBar
                    minTempC={bounds.minTempC}
                    minTempInclusive={bounds.minTempInclusive}
                    maxTempC={bounds.maxTempC}
                    maxTempInclusive={bounds.maxTempInclusive}
                    doNotFreeze={confirmed.doNotFreeze}
                    copy={copy}
                    compact
                  />
                  <div className="pt-3 border-t border-rule space-y-1.5">
                    <p className="font-semibold text-ink">{copy.assumptionsTitle}</p>
                    {SCENARIO_ORDER.map((id) => (
                      <p key={id} className="text-ink-secondary leading-snug">
                        <span className="font-semibold text-ink">{copy.scenarios[id].label}:</span>{' '}
                        <span className="font-mono text-ink">{copy.scenarios[id].formula}</span> —{' '}
                        {copy.scenarios[id].assumption}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quiet bottom navigation */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={onEditDetails}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-rule-strong bg-surface px-4 py-2 text-xs font-medium text-ink hover:border-ink transition-colors"
        >
          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
          {copy.editDetailsCta}
        </button>
        <button
          type="button"
          onClick={onScanAnother}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-white hover:bg-navy-surface transition-colors"
        >
          <ScanLine className="w-3.5 h-3.5" aria-hidden="true" />
          {copy.scanAnotherCta}
        </button>
      </div>
    </section>
  );
}
