import type {
  ForecastWeatherResponse,
  StorageScenarioId,
  WeatherHourlySample,
} from '../types/label';

export interface BoundConfig {
  minTempC: number | null;
  minTempInclusive: boolean;
  maxTempC: number | null;
  maxTempInclusive: boolean;
}

export type CheckedBoundsMode = 'both' | 'upper_only' | 'lower_only' | 'none';

export type ExposureStatus = 'outside_bounds' | 'within_checked_bounds' | 'inconclusive';

export type InconclusiveReason =
  | 'none'
  | 'no_numeric_bounds'
  | 'no_weather_data'
  | 'incomplete_weather_data';

export interface EvaluatedHourlySample {
  time: string;
  date: string;
  hour: number;
  outdoorTempC: number | null;
  isDay: boolean | null;
  modeledTempC: number | null;
  isMissing: boolean;
  isBelowMin: boolean;
  isAboveMax: boolean;
  isExcursion: boolean;
}

export interface ExposureSummary {
  scenarioId: StorageScenarioId;
  status: ExposureStatus;
  inconclusiveReason: InconclusiveReason;
  checkedBoundsMode: CheckedBoundsMode;
  expectedSamples: number;
  validSamples: number;
  missingSamples: number;
  coveragePercent: number;
  excursionHours: number;
  belowMinHours: number;
  aboveMaxHours: number;
  peakTempC: number | null;
  peakTime: string | null;
  minObservedTempC: number | null;
  minObservedTime: string | null;
  isConstantAssumption: boolean;
  series: EvaluatedHourlySample[];
}

export const SCENARIO_ORDER: StorageScenarioId[] = [
  'bedroom_shelf',
  'kitchen',
  'handbag',
  'parked_car',
  'refrigerator',
];

export const REFRIGERATOR_ASSUMED_C = 5.0;

export function getCheckedBoundsMode(bounds: BoundConfig): CheckedBoundsMode {
  const hasMin = bounds.minTempC !== null && Number.isFinite(bounds.minTempC);
  const hasMax = bounds.maxTempC !== null && Number.isFinite(bounds.maxTempC);
  if (hasMin && hasMax) return 'both';
  if (hasMax) return 'upper_only';
  if (hasMin) return 'lower_only';
  return 'none';
}

export function isBelowLowerBound(
  tempC: number,
  minTempC: number | null,
  minTempInclusive: boolean
): boolean {
  if (minTempC === null || !Number.isFinite(minTempC)) return false;
  return minTempInclusive ? tempC < minTempC : tempC <= minTempC;
}

export function isAboveUpperBound(
  tempC: number,
  maxTempC: number | null,
  maxTempInclusive: boolean
): boolean {
  if (maxTempC === null || !Number.isFinite(maxTempC)) return false;
  return maxTempInclusive ? tempC > maxTempC : tempC >= maxTempC;
}

export function computeScenarioTempC(
  scenarioId: StorageScenarioId,
  outdoorTempC: number | null,
  isDay: boolean | null
): number | null {
  if (scenarioId === 'refrigerator') {
    return REFRIGERATOR_ASSUMED_C;
  }
  if (outdoorTempC === null || !Number.isFinite(outdoorTempC)) {
    return null;
  }
  let value: number;
  switch (scenarioId) {
    case 'bedroom_shelf':
      value = outdoorTempC;
      break;
    case 'kitchen':
      value = outdoorTempC + 4;
      break;
    case 'handbag':
      value = outdoorTempC + 3;
      break;
    case 'parked_car':
      if (isDay === null) return null;
      value = isDay ? outdoorTempC + 15 : outdoorTempC;
      break;
  }
  return Math.round(value * 10) / 10;
}

export function evaluateScenarioExposure(
  hourly: WeatherHourlySample[],
  bounds: BoundConfig,
  scenarioId: StorageScenarioId
): ExposureSummary {
  const checkedBoundsMode = getCheckedBoundsMode(bounds);
  const expectedSamples = hourly.length;
  let validSamples = 0;
  let missingSamples = 0;
  let excursionHours = 0;
  let belowMinHours = 0;
  let aboveMaxHours = 0;
  let peakTempC: number | null = null;
  let peakTime: string | null = null;
  let minObservedTempC: number | null = null;
  let minObservedTime: string | null = null;

  const series: EvaluatedHourlySample[] = hourly.map((sample) => {
    const modeledTempC = computeScenarioTempC(scenarioId, sample.tempC, sample.isDay);
    if (modeledTempC === null) {
      missingSamples += 1;
      return {
        time: sample.time,
        date: sample.date,
        hour: sample.hour,
        outdoorTempC: sample.tempC,
        isDay: sample.isDay,
        modeledTempC: null,
        isMissing: true,
        isBelowMin: false,
        isAboveMax: false,
        isExcursion: false,
      };
    }

    validSamples += 1;
    if (peakTempC === null || modeledTempC > peakTempC) {
      peakTempC = modeledTempC;
      peakTime = sample.time;
    }
    if (minObservedTempC === null || modeledTempC < minObservedTempC) {
      minObservedTempC = modeledTempC;
      minObservedTime = sample.time;
    }

    const isBelowMin = isBelowLowerBound(
      modeledTempC,
      bounds.minTempC,
      bounds.minTempInclusive
    );
    const isAboveMax = isAboveUpperBound(
      modeledTempC,
      bounds.maxTempC,
      bounds.maxTempInclusive
    );
    const isExcursion = isBelowMin || isAboveMax;

    if (isBelowMin) belowMinHours += 1;
    if (isAboveMax) aboveMaxHours += 1;
    if (isExcursion) excursionHours += 1;

    return {
      time: sample.time,
      date: sample.date,
      hour: sample.hour,
      outdoorTempC: sample.tempC,
      isDay: sample.isDay,
      modeledTempC,
      isMissing: false,
      isBelowMin,
      isAboveMax,
      isExcursion,
    };
  });

  const coveragePercent =
    expectedSamples > 0 ? Math.round((validSamples / expectedSamples) * 1000) / 10 : 0;

  let status: ExposureStatus;
  let inconclusiveReason: InconclusiveReason = 'none';

  if (checkedBoundsMode === 'none') {
    status = 'inconclusive';
    inconclusiveReason = 'no_numeric_bounds';
  } else if (validSamples === 0) {
    status = 'inconclusive';
    inconclusiveReason = 'no_weather_data';
  } else if (missingSamples > 0) {
    status = 'inconclusive';
    inconclusiveReason = 'incomplete_weather_data';
  } else if (excursionHours > 0) {
    status = 'outside_bounds';
  } else {
    status = 'within_checked_bounds';
  }

  return {
    scenarioId,
    status,
    inconclusiveReason,
    checkedBoundsMode,
    expectedSamples,
    validSamples,
    missingSamples,
    coveragePercent,
    excursionHours,
    belowMinHours,
    aboveMaxHours,
    peakTempC,
    peakTime,
    minObservedTempC,
    minObservedTime,
    isConstantAssumption: scenarioId === 'refrigerator',
    series,
  };
}

export function formatBoundExpression(bounds: BoundConfig): string {
  const hasMin = bounds.minTempC !== null;
  const hasMax = bounds.maxTempC !== null;
  const minOp = bounds.minTempInclusive ? '>=' : '>';
  const maxOp = bounds.maxTempInclusive ? '<=' : '<';

  if (hasMin && hasMax) {
    const minSym = bounds.minTempInclusive ? '≤' : '<';
    const maxSym = bounds.maxTempInclusive ? '≤' : '<';
    return `${bounds.minTempC}°C ${minSym} T ${maxSym} ${bounds.maxTempC}°C`;
  }
  if (hasMax) {
    return `${maxOp === '<=' ? '≤' : '<'} ${bounds.maxTempC}°C`;
  }
  if (hasMin) {
    return `${minOp === '>=' ? '≥' : '>'} ${bounds.minTempC}°C`;
  }
  return 'Unknown';
}

export function findPeakContrastDate(
  shelfSeries: EvaluatedHourlySample[],
  carSeries: EvaluatedHourlySample[]
): string | null {
  const byDate = new Map<string, { maxCar: number; validCount: number }>();
  for (let i = 0; i < carSeries.length; i += 1) {
    const c = carSeries[i];
    const s = shelfSeries[i];
    if (c.modeledTempC === null || !s || s.modeledTempC === null) continue;
    const prev = byDate.get(c.date) ?? { maxCar: -Infinity, validCount: 0 };
    byDate.set(c.date, {
      maxCar: Math.max(prev.maxCar, c.modeledTempC),
      validCount: prev.validCount + 1,
    });
  }
  let bestDate: string | null = null;
  let bestScore = -Infinity;
  for (const [date, info] of byDate.entries()) {
    if (info.validCount < 18) continue;
    if (info.maxCar > bestScore) {
      bestScore = info.maxCar;
      bestDate = date;
    }
  }
  if (!bestDate && byDate.size > 0) {
    bestDate = Array.from(byDate.keys())[byDate.size - 1];
  }
  return bestDate;
}

export function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  return `${monthNames[monthIdx] ?? parts[1]} ${day}`;
}

export type DayStatus = 'outside' | 'within' | 'unknown';

export interface DailyEvaluation {
  date: string;
  status: DayStatus;
  hasMissingSamples: boolean;
  validSamples: number;
  expectedSamples: number;
  peakTempC: number | null;
}

export interface MonthlyDayGroup {
  monthKey: string; // YYYY-MM
  label: string;
  totalDays: number;
  outsideDays: number;
  withinDays: number;
  unknownDays: number;
  peakTempC: number | null;
}

export interface DailySummary {
  totalDays: number;
  outsideDays: number;
  withinDays: number;
  unknownDays: number;
  incompleteDays: number; // days with >=1 missing hourly sample (including outside days that also had gaps)
  hasIncompleteCoverage: boolean;
  days: DailyEvaluation[];
  monthlyGroups: MonthlyDayGroup[];
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-');
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const idx = Number(m) - 1;
  return `${monthNames[idx] ?? m} ${y.slice(-2)}`;
}

/**
 * Deterministic day-level rollup from internal hourly evaluations.
 * Rules:
 * - Never divides hours by 24.
 * - If no numeric bounds confirmed, every day is 'unknown'.
 * - If ANY modeled sample on a day violates confirmed bounds (strict/inclusive respected),
 *   that day counts ONCE as 'outside' (even if it also has missing samples; flagged via hasMissingSamples).
 * - A day is 'within' ONLY if ALL expected samples on that day are present and none violate.
 * - Otherwise the day is 'unknown'.
 * Invariant: outsideDays + withinDays + unknownDays === totalDays.
 */
export function evaluateDailyExposure(summary: ExposureSummary): DailySummary {
  const byDate = new Map<string, EvaluatedHourlySample[]>();
  for (const sample of summary.series) {
    const bucket = byDate.get(sample.date);
    if (bucket) bucket.push(sample);
    else byDate.set(sample.date, [sample]);
  }

  const dates = Array.from(byDate.keys()).sort();
  const days: DailyEvaluation[] = [];
  let outsideDays = 0;
  let withinDays = 0;
  let unknownDays = 0;
  let incompleteDays = 0;

  for (const date of dates) {
    const samples = byDate.get(date) ?? [];
    const expectedSamples = samples.length;
    let validSamples = 0;
    let hasMissing = false;
    let hasExcursion = false;
    let dayPeak: number | null = null;

    for (const s of samples) {
      if (s.isMissing || s.modeledTempC === null) {
        hasMissing = true;
      } else {
        validSamples += 1;
        if (dayPeak === null || s.modeledTempC > dayPeak) {
          dayPeak = s.modeledTempC;
        }
        if (s.isExcursion) {
          hasExcursion = true;
        }
      }
    }

    if (hasMissing) incompleteDays += 1;

    let status: DayStatus;
    if (summary.checkedBoundsMode === 'none') {
      status = 'unknown';
    } else if (hasExcursion) {
      status = 'outside';
    } else if (!hasMissing && validSamples === expectedSamples && expectedSamples > 0) {
      status = 'within';
    } else {
      status = 'unknown';
    }

    if (status === 'outside') outsideDays += 1;
    else if (status === 'within') withinDays += 1;
    else unknownDays += 1;

    days.push({
      date,
      status,
      hasMissingSamples: hasMissing,
      validSamples,
      expectedSamples,
      peakTempC: dayPeak,
    });
  }

  const monthMap = new Map<string, MonthlyDayGroup>();
  for (const d of days) {
    const mk = d.date.slice(0, 7);
    let grp = monthMap.get(mk);
    if (!grp) {
      grp = {
        monthKey: mk,
        label: formatMonthLabel(mk),
        totalDays: 0,
        outsideDays: 0,
        withinDays: 0,
        unknownDays: 0,
        peakTempC: null,
      };
      monthMap.set(mk, grp);
    }
    grp.totalDays += 1;
    if (d.status === 'outside') grp.outsideDays += 1;
    else if (d.status === 'within') grp.withinDays += 1;
    else grp.unknownDays += 1;
    if (d.peakTempC !== null && (grp.peakTempC === null || d.peakTempC > grp.peakTempC)) {
      grp.peakTempC = d.peakTempC;
    }
  }

  return {
    totalDays: days.length,
    outsideDays,
    withinDays,
    unknownDays,
    incompleteDays,
    hasIncompleteCoverage: incompleteDays > 0,
    days,
    monthlyGroups: Array.from(monthMap.values()),
  };
}

/**
 * Formats a temperature for display with at least 1 decimal place.
 * If rounding at 1 decimal would make the displayed number appear equal to or on
 * the wrong side of a confirmed numeric bound (e.g. 24.96 vs <25°C), increases
 * precision up to 4 decimals so the relation to the bound stays visually accurate.
 * Does not alter any underlying calculation or classification.
 */
export function formatTempDisplay(
  tempC: number | null | undefined,
  bounds?: BoundConfig
): string {
  if (tempC === null || tempC === undefined || !Number.isFinite(tempC)) return '—';
  const limits: number[] = [];
  if (bounds?.minTempC !== null && bounds?.minTempC !== undefined && Number.isFinite(bounds.minTempC)) {
    limits.push(bounds.minTempC);
  }
  if (bounds?.maxTempC !== null && bounds?.maxTempC !== undefined && Number.isFinite(bounds.maxTempC)) {
    limits.push(bounds.maxTempC);
  }
  for (let decimals = 1; decimals <= 4; decimals += 1) {
    const formatted = tempC.toFixed(decimals);
    const parsed = Number(formatted);
    const flipsRelation = limits.some(
      (limit) => (tempC < limit && parsed >= limit) || (tempC > limit && parsed <= limit)
    );
    if (!flipsRelation) return `${formatted}°C`;
  }
  return `${tempC.toFixed(4)}°C`;
}

export type ForecastDayStatus = 'may_cross' | 'no_crossing' | 'unavailable';

export interface ForecastDayEval {
  date: string;
  isToday: boolean;
  hasMissingSamples: boolean;
  noRemainingHours: boolean;
  hasValidData: boolean;
  minTempC: number | null;
  maxTempC: number | null;
  status: ForecastDayStatus;
  crossedLower: boolean;
  crossedUpper: boolean;
  isConstantAssumption: boolean;
}

export interface ShortTermForecastEvaluation {
  today: ForecastDayEval;
  tomorrow: ForecastDayEval;
  timezone: string;
  localTimeLabel: string;
}

function evaluateSingleForecastDay(params: {
  date: string;
  isToday: boolean;
  startHourInclusive: number;
  byTime: Map<string, WeatherHourlySample>;
  bounds: BoundConfig;
  scenarioId: StorageScenarioId;
}): ForecastDayEval {
  const { date, isToday, startHourInclusive, byTime, bounds, scenarioId } = params;
  const checkedBoundsMode = getCheckedBoundsMode(bounds);
  const isConstantAssumption = scenarioId === 'refrigerator';

  const expectedHours: number[] = [];
  for (let h = Math.max(0, startHourInclusive); h <= 23; h += 1) {
    expectedHours.push(h);
  }

  if (expectedHours.length === 0) {
    return {
      date,
      isToday,
      hasMissingSamples: false,
      noRemainingHours: isToday,
      hasValidData: false,
      minTempC: null,
      maxTempC: null,
      status: 'unavailable',
      crossedLower: false,
      crossedUpper: false,
      isConstantAssumption,
    };
  }

  let validCount = 0;
  let hasMissingSamples = false;
  let minTempC: number | null = null;
  let maxTempC: number | null = null;
  let crossedLower = false;
  let crossedUpper = false;

  for (const h of expectedHours) {
    const key = `${date}T${String(h).padStart(2, '0')}:00`;
    const sample = byTime.get(key);

    let modeledTempC: number | null;
    if (isConstantAssumption) {
      modeledTempC = REFRIGERATOR_ASSUMED_C;
    } else if (!sample) {
      modeledTempC = null;
    } else {
      modeledTempC = computeScenarioTempC(scenarioId, sample.tempC, sample.isDay);
    }

    if (modeledTempC === null) {
      hasMissingSamples = true;
      continue;
    }

    validCount += 1;
    if (minTempC === null || modeledTempC < minTempC) minTempC = modeledTempC;
    if (maxTempC === null || modeledTempC > maxTempC) maxTempC = modeledTempC;

    if (isBelowLowerBound(modeledTempC, bounds.minTempC, bounds.minTempInclusive)) {
      crossedLower = true;
    }
    if (isAboveUpperBound(modeledTempC, bounds.maxTempC, bounds.maxTempInclusive)) {
      crossedUpper = true;
    }
  }

  const hasValidData = validCount > 0;
  let status: ForecastDayStatus;

  if (checkedBoundsMode === 'none' || !hasValidData) {
    status = 'unavailable';
  } else if (crossedLower || crossedUpper) {
    status = 'may_cross';
  } else if (!hasMissingSamples && validCount === expectedHours.length) {
    status = 'no_crossing';
  } else {
    status = 'unavailable';
  }

  return {
    date,
    isToday,
    hasMissingSamples,
    noRemainingHours: false,
    hasValidData,
    minTempC,
    maxTempC,
    status,
    crossedLower,
    crossedUpper,
    isConstantAssumption,
  };
}

/**
 * Deterministic short-term forecast evaluator for "Plan ahead — today & tomorrow".
 * - Today evaluates ONLY remaining future local hourly slots (hour > currentLocalHour).
 * - Tomorrow evaluates the full local calendar day (00:00..23:00).
 * - Respects confirmed strict/inclusive bounds (including lower bound) and scenario offsets.
 * - Never returns hourly counts for UI display.
 */
export function evaluateShortTermForecast(
  forecast: ForecastWeatherResponse,
  bounds: BoundConfig,
  scenarioId: StorageScenarioId
): ShortTermForecastEvaluation {
  const byTime = new Map<string, WeatherHourlySample>();
  for (const sample of forecast.hourly) {
    if (!byTime.has(sample.time)) {
      byTime.set(sample.time, sample);
    }
  }

  const safeCurrentHour =
    Number.isFinite(forecast.currentLocalHour) && forecast.currentLocalHour >= 0
      ? Math.floor(forecast.currentLocalHour)
      : 0;

  const today = evaluateSingleForecastDay({
    date: forecast.localToday,
    isToday: true,
    startHourInclusive: safeCurrentHour + 1,
    byTime,
    bounds,
    scenarioId,
  });

  const tomorrow = evaluateSingleForecastDay({
    date: forecast.localTomorrow,
    isToday: false,
    startHourInclusive: 0,
    byTime,
    bounds,
    scenarioId,
  });

  return {
    today,
    tomorrow,
    timezone: forecast.timezone,
    localTimeLabel: forecast.localTimeLabel,
  };
}



