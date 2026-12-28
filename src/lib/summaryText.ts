import type {
  ConfirmedLabel,
  GeoLocationResult,
  Language,
  StorageScenarioId,
  WeatherSourceBreakdown,
} from '../types/label';
import {
  evaluateDailyExposure,
  formatTempDisplay,
  type BoundConfig,
  type DailySummary,
  type ExposureSummary,
} from './exposureCalc';

export function formatBoundPhrase(bounds: BoundConfig, lang: Language): {
  violating: string;
  satisfying: string;
  shortUpperLabel: string;
  shortLowerLabel: string;
} {
  const { minTempC, minTempInclusive, maxTempC, maxTempInclusive } = bounds;
  const hasMin = minTempC !== null && Number.isFinite(minTempC);
  const hasMax = maxTempC !== null && Number.isFinite(maxTempC);

  if (lang === 'hi') {
    const upperViol = hasMax
      ? maxTempInclusive
        ? `${maxTempC}°C से अधिक`
        : `${maxTempC}°C या उससे अधिक`
      : '';
    const upperSat = hasMax
      ? maxTempInclusive
        ? `${maxTempC}°C या उससे कम`
        : `${maxTempC}°C से कम`
      : '';
    const lowerViol = hasMin
      ? minTempInclusive
        ? `${minTempC}°C से कम`
        : `${minTempC}°C या उससे कम`
      : '';
    const lowerSat = hasMin
      ? minTempInclusive
        ? `${minTempC}°C या उससे अधिक`
        : `${minTempC}°C से अधिक`
      : '';

    return {
      violating:
        hasMin && hasMax
          ? `${lowerViol} या ${upperViol}`
          : hasMax
            ? upperViol
            : hasMin
              ? lowerViol
              : '',
      satisfying:
        hasMin && hasMax
          ? `${lowerSat} और ${upperSat}`
          : hasMax
            ? upperSat
            : hasMin
              ? lowerSat
              : '',
      shortUpperLabel: hasMax
        ? maxTempInclusive
          ? `${maxTempC}°C से अधिक`
          : `${maxTempC}°C या अधिक`
        : 'अधिकतम सीमा से अधिक',
      shortLowerLabel: hasMin
        ? minTempInclusive
          ? `${minTempC}°C से कम`
          : `${minTempC}°C या कम`
        : 'न्यूनतम सीमा से कम',
    };
  }

  const upperViol = hasMax
    ? maxTempInclusive
      ? `above ${maxTempC}°C`
      : `at or above ${maxTempC}°C`
    : '';
  const upperSat = hasMax
    ? maxTempInclusive
      ? `at or below ${maxTempC}°C`
      : `strictly below ${maxTempC}°C`
    : '';
  const lowerViol = hasMin
    ? minTempInclusive
      ? `below ${minTempC}°C`
      : `at or below ${minTempC}°C`
    : '';
  const lowerSat = hasMin
    ? minTempInclusive
      ? `at or above ${minTempC}°C`
      : `strictly above ${minTempC}°C`
    : '';

  return {
    violating:
      hasMin && hasMax
        ? `${lowerViol} or ${upperViol}`
        : hasMax
          ? upperViol
          : hasMin
            ? lowerViol
            : '',
    satisfying:
      hasMin && hasMax
        ? `${lowerSat} and ${upperSat}`
        : hasMax
          ? upperSat
          : hasMin
            ? lowerSat
            : '',
    shortUpperLabel: hasMax
      ? maxTempInclusive
        ? `Above ${maxTempC}°C`
        : `At or above ${maxTempC}°C`
      : 'Above upper bound',
    shortLowerLabel: hasMin
      ? minTempInclusive
        ? `Below ${minTempC}°C`
        : `At or below ${minTempC}°C`
      : 'Below lower bound',
  };
}

export function describeExposureCount(
  summary: ExposureSummary,
  bounds: BoundConfig,
  lang: Language,
  dailyInput?: DailySummary
): string {
  const daily = dailyInput ?? evaluateDailyExposure(summary);
  if (summary.checkedBoundsMode === 'none') {
    return lang === 'hi'
      ? 'लेबल पर कोई संख्यात्मक °C सीमा पुष्ट नहीं है, इसलिए दैनिक तुलना नहीं की जा सकी।'
      : 'No numeric °C limit is confirmed on the label, so days could not be checked against a numeric bound.';
  }
  if (summary.validSamples === 0 || daily.totalDays === 0) {
    return lang === 'hi'
      ? 'इस स्थान और अवधि के लिए मौसम अनुमान उपलब्ध नहीं हैं। दूसरा शहर चुनें या फिर प्रयास करें।'
      : 'No weather estimates are available for this location and period. Pick another city or retry.';
  }

  const phrase = formatBoundPhrase(bounds, lang);
  const unit = daily.totalDays === 1 ? 'day' : 'days';

  if (daily.unknownDays > 0) {
    return lang === 'hi'
      ? `डेटा अधूरा है (बाहर: ${daily.outsideDays} दिन · भीतर: ${daily.withinDays} दिन · अज्ञात: ${daily.unknownDays} दिन, कुल ${daily.totalDays} दिन)। उपलब्ध डेटा में अनुमानित उल्लंघन (${phrase.violating}) शामिल हो सकते हैं।`
      : `Incomplete coverage (Outside: ${daily.outsideDays} · Within: ${daily.withinDays} · Unknown: ${daily.unknownDays} of ${daily.totalDays} ${unit}). Checked condition: ${phrase.violating}.`;
  }

  if (daily.outsideDays > 0) {
    const gapEn = daily.hasIncompleteCoverage
      ? ` Incomplete coverage noted on ${daily.incompleteDays} ${daily.incompleteDays === 1 ? 'day' : 'days'}.`
      : '';
    const gapHi = daily.hasIncompleteCoverage
      ? ` (${daily.incompleteDays} दिन का डेटा अधूरा था।)`
      : '';
    return lang === 'hi'
      ? `${daily.totalDays} में से ${daily.outsideDays} दिन तापमान ${phrase.violating} रहने का अनुमान था।${gapHi}`
      : `Temperature was estimated to be outside the printed limit (${phrase.violating}) on ${daily.outsideDays} of ${daily.totalDays} ${unit}.${gapEn}`;
  }

  return lang === 'hi'
    ? `${daily.totalDays} दिनों में तापमान सीमा उल्लंघन का कोई अनुमान नहीं मिला (सभी दिन ${phrase.satisfying})। यह सुरक्षा या प्रभावकारिता की जाँच नहीं है।`
    : `No estimated limit crossings in ${daily.totalDays} ${unit} (all days stayed ${phrase.satisfying}). This is not a safety or potency check.`;
}

export interface PharmacistSummaryInput {
  confirmed: ConfirmedLabel;
  bounds: BoundConfig;
  lang: Language;
  dataMode: 'live' | 'sample';
  location: GeoLocationResult | null;
  requestedDays?: number | null;
  requestedDateRange?: string | null;
  availableDateRange?: string | null;
  isHypotheticalPeriod?: boolean;
  dateRange: string | null;
  timezone: string | null;
  sourceBreakdown?: WeatherSourceBreakdown[];
  scenarioId: StorageScenarioId;
  scenarioLabel: string;
  scenarioFormula: string;
  scenarioAssumption: string;
  storageCheckStateLabel?: string;
  expiryStatusNote?: string;
  suggestedQuestion?: string;
  summary: ExposureSummary;
  shelfSummary: ExposureSummary;
  carSummary: ExposureSummary;
  scenarioSummaries?: Array<{
    label: string;
    formula: string;
    summary: ExposureSummary;
  }>;
  qualitativeWarnings: string[];
}

export function buildPharmacistSummaryText(input: PharmacistSummaryInput): string {
  const {
    confirmed,
    bounds,
    lang,
    dataMode,
    location,
    requestedDays,
    requestedDateRange,
    availableDateRange,
    isHypotheticalPeriod,
    dateRange,
    timezone,
    sourceBreakdown,
    scenarioLabel,
    scenarioFormula,
    scenarioAssumption,
    storageCheckStateLabel,
    expiryStatusNote,
    suggestedQuestion,
    summary,
    shelfSummary,
    carSummary,
    scenarioSummaries,
    qualitativeWarnings,
  } = input;

  const daily = evaluateDailyExposure(summary);
  const shelfDaily = evaluateDailyExposure(shelfSummary);
  const carDaily = evaluateDailyExposure(carSummary);

  const modeLabel =
    dataMode === 'live'
      ? 'Live Open-Meteo weather data'
      : 'Sample Mode (fictional sample day — NOT live weather)';

  const locationLine =
    dataMode === 'live' && location
      ? `${location.name}${location.admin1 ? `, ${location.admin1}` : ''}, ${location.country} (${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)})`
      : 'Fictional sample day';

  const countSentence = describeExposureCount(summary, bounds, lang, daily);
  const totalDays = requestedDays ?? daily.totalDays;
  const periodLabel =
    dataMode === 'live'
      ? `${totalDays}-${totalDays === 1 ? 'day' : 'day'} totals`
      : 'Sample day totals';

  const comparisonLines: string[] = [];
  if (summary.checkedBoundsMode === 'none') {
    comparisonLines.push(`Comparison (${periodLabel}): Unavailable (no numeric °C bound confirmed).`);
  } else if (shelfDaily.totalDays === 0 || carDaily.totalDays === 0) {
    comparisonLines.push(`Comparison (${periodLabel}): Unavailable (no weather data loaded).`);
  } else if (scenarioSummaries && scenarioSummaries.length > 0) {
    comparisonLines.push(`Comparison by local calendar day (${periodLabel}):`);
    for (const row of scenarioSummaries) {
      const d = evaluateDailyExposure(row.summary);
      const peakStr = row.summary.peakTempC !== null ? formatTempDisplay(row.summary.peakTempC, bounds) : '—';
      const unStr = d.unknownDays > 0 ? `, ${d.unknownDays} unknown` : '';
      const incStr = d.hasIncompleteCoverage && d.unknownDays === 0 ? ' (incomplete coverage)' : '';
      comparisonLines.push(
        `- ${row.label} (${row.formula}): ${d.outsideDays} of ${d.totalDays} days outside${unStr}${incStr}, peak ${peakStr}`
      );
    }
  } else {
    const diff = carDaily.outsideDays - shelfDaily.outsideDays;
    comparisonLines.push(
      `Comparison by local calendar day (${periodLabel}):`,
      `- Bedroom shelf (outdoor): ${shelfDaily.outsideDays} of ${shelfDaily.totalDays} days outside, peak ${shelfSummary.peakTempC !== null ? formatTempDisplay(shelfSummary.peakTempC, bounds) : '—'}`,
      `- Parked car (outdoor + 15°C daylight): ${carDaily.outsideDays} of ${carDaily.totalDays} days outside, peak ${carSummary.peakTempC !== null ? formatTempDisplay(carSummary.peakTempC, bounds) : '—'}`,
      `- Difference (car vs. shelf): ${diff >= 0 ? '+' : ''}${diff} ${Math.abs(diff) === 1 ? 'day' : 'days'}`
    );
  }

  const lines: string[] = [
    'Heat-Check — Storage Exposure Report (For Pharmacist Discussion)',
    '----------------------------------------------------------------',
    ...(storageCheckStateLabel ? [`Storage-check state: ${storageCheckStateLabel}`] : []),
    `Product: ${confirmed.productName ?? 'Unknown'}`,
    `Label source: ${confirmed.sourceMode === 'live_gemini' ? 'Live Gemini Vision scan (user-confirmed)' : 'Fictional sample preset'}${confirmed.isDemoPackaging ? ' [Demo packaging]' : ''}`,
    `Printed storage instructions: ${confirmed.printedStorageInstructions ? `"${confirmed.printedStorageInstructions}"` : 'Unknown'}`,
    `Confirmed lower limit: ${bounds.minTempC !== null ? `${bounds.minTempInclusive ? '>=' : '>'} ${bounds.minTempC}°C` : 'Unknown (not assumed)'}`,
    `Confirmed upper limit: ${bounds.maxTempC !== null ? `${bounds.maxTempInclusive ? '<=' : '<'} ${bounds.maxTempC}°C` : 'Unknown'}`,
    `Printed expiry (separate from temperature): ${confirmed.expiryRaw ?? 'Unknown'}${expiryStatusNote ? ` — ${expiryStatusNote}` : ''}`,
    `Qualitative warnings (kept separate): ${qualitativeWarnings.length > 0 ? qualitativeWarnings.join('; ') : 'None recorded'}`,
    '',
    `Weather source: ${modeLabel}`,
    ...(sourceBreakdown && sourceBreakdown.length > 0
      ? sourceBreakdown.map((s) => `  - ${s.label}: ${s.startDate} to ${s.endDate}`)
      : []),
    `Location: ${locationLine}`,
    ...(requestedDateRange
      ? [
          `Requested period: ${requestedDateRange}${timezone ? ` (${timezone})` : ''}${isHypotheticalPeriod ? ' [Hypothetical period — actual storage duration unknown]' : ' [User-selected storage period]'}`,
        ]
      : dateRange
        ? [`Period: ${dateRange}${timezone ? ` (${timezone})` : ''}`]
        : []),
    ...(dataMode === 'live'
      ? [`Available dates: ${availableDateRange ?? 'None available'}`]
      : []),
    `Daily summary: Outside: ${daily.outsideDays} · Within: ${daily.withinDays} · Unknown: ${daily.unknownDays} of ${daily.totalDays} total days`,
    ...(daily.hasIncompleteCoverage
      ? [
          `Incomplete coverage: ${daily.incompleteDays} ${daily.incompleteDays === 1 ? 'day' : 'days'} had missing weather samples (days with a crossing count once as outside; clean days with missing samples stay unknown).`,
        ]
      : []),
    '',
    `Selected scenario (modeled assumption): ${scenarioLabel} (${scenarioFormula})`,
    `Assumption detail: ${scenarioAssumption}`,
    `Result: ${countSentence}`,
    `Modeled peak temperature: ${summary.peakTempC !== null ? formatTempDisplay(summary.peakTempC, bounds) : 'Unavailable'}`,
    '',
    ...comparisonLines,
  ];

  if (suggestedQuestion) {
    lines.push('', `Suggested question for pharmacist: "${suggestedQuestion}"`);
  }

  if (confirmed.uncertainties.length > 0) {
    lines.push('', 'Uncertainties & notes:');
    confirmed.uncertainties.forEach((u) => lines.push(`- ${u}`));
  }

  lines.push(
    '',
    'Important: Moving a medicine now does not undo past exposure or establish past stability.',
    'Refrigeration is never automatically recommended—follow printed label instructions only.',
    'All temperatures above are modeled estimates from weather data, not measured inside packaging.',
    'This report is informational only—not a medical safety verdict, potency test, or advice to start, stop, or replace a medicine.',
    'Attribution: Weather & geocoding by Open-Meteo (https://open-meteo.com/en/license).'
  );

  return lines.join('\n');
}
