import type { Language, StorageScenarioId } from '../types/label';

export interface ScenarioCopy {
  label: string;
  formula: string;
  assumption: string;
}

export interface TranslationCopy {
  brand: string;
  stepScan: string;
  stepConfirm: string;
  stepExposure: string;
  skipNotice: string;
  langEn: string;
  langHi: string;
  navHome: string;
  navAbout: string;
  // Home view
  homeHeadline: string;
  homeSubhead: string;
  homePrimaryCta: string;
  homeDemoCta: string;
  homeDemoNote: string;
  homeCredibility: string;
  homeResumeConfirm: string;
  homeResumeExposure: string;
  homeResumeScan: string;
  homeNewCheckBtn: string;
  howTitle: string;
  howStep1Title: string;
  howStep1Body: string;
  howStep2Title: string;
  howStep2Body: string;
  howStep3Title: string;
  howStep3Body: string;
  aboutTitle: string;
  aboutCredit: string;
  aboutWhyMatters: string;
  aboutLimitationsTitle: string;
  aboutLimitationsBody: string;
  // Scan view
  scanKicker: string;
  scanTitle: string;
  scanSubtitle: string;
  trayLabel: string;
  trayHint: string;
  photoSlotEmpty: string;
  photoSlotAdd: string;
  takePhoto: string;
  uploadPhoto: string;
  removePhoto: string;
  clearTray: string;
  extractCta: string;
  extracting: string;
  extractingNote: string;
  extractingElapsed: (seconds: number) => string;
  extractingTimeoutHint: string;
  extractingSlowHint: string;
  extractCancelledNote: string;
  extractTimeoutError: string;
  extractRetryHint: string;
  cancelExtract: string;
  sampleSectionTitle: string;
  sampleSectionDesc: string;
  loadSamplePhotos: string;
  loadSamplePhotosHint: string;
  openSamplePreset: string;
  openSamplePresetHint: string;
  privacyLine: string;
  photoSourceUpload: string;
  photoSourceCamera: string;
  photoSourceSample: string;
  maxPhotosReached: string;
  unsupportedFileError: string;
  emptyTrayError: string;
  fileReadError: string;
  retryCta: string;
  liveErrorPrefix: string;
  sampleNoSubstitution: string;
  sourceLiveGemini: string;
  sourceSamplePreset: string;
  sourceDemoBoxDetected: string;
  // Confirm view
  confirmKicker: string;
  confirmTitle: string;
  confirmSubtitle: string;
  referencePhotosTitle: string;
  noPhotosInPreset: string;
  printedQuoteLabel: string;
  productNameLabel: string;
  productNamePlaceholder: string;
  storageInstructionsLabel: string;
  storageInstructionsPlaceholder: string;
  lowerLimitLabel: string;
  upperLimitLabel: string;
  boundOperatorLabel: string;
  boundInclusiveMax: string;
  boundExclusiveMax: string;
  boundInclusiveMin: string;
  boundExclusiveMin: string;
  boundStrictNote: string;
  expiryRawLabel: string;
  expiryNormalizedLabel: string;
  expiryNormalizedHint: string;
  handlingFlagsLabel: string;
  qualitativeWarningsTitle: string;
  qualitativeWarningsNote: string;
  noQualitativeWarnings: string;
  flagDoNotFreeze: string;
  flagDoNotRefrigerate: string;
  flagNotStated: string;
  flagYes: string;
  flagNo: string;
  unknownText: string;
  markUnknown: string;
  editedLabel: string;
  uncertaintiesTitle: string;
  noUncertainties: string;
  thermalScaleTitle: string;
  thermalScaleCaption: string;
  thermalBelowLimit: string;
  thermalWithinRange: string;
  thermalAboveLimit: string;
  thermalNoNumeric: string;
  thermalFreezeSeparateNote: string;
  backToScan: string;
  confirmCta: string;
  validationMinMax: string;
  validationTempRange: string;
  // Exposure Phase 2
  exposureKicker: string;
  exposureTitle: string;
  exposureSubtitle: string;
  modeLiveWeather: string;
  modeSampleIllustration: string;
  sampleModeBanner: string;
  citySearchLabel: string;
  citySearchPlaceholder: string;
  citySearchButton: string;
  citySearching: string;
  cityNoResults: string;
  cityQuickLabel: string;
  cityFetchError: string;
  weatherLoading: string;
  weatherEmptyPrompt: string;
  weatherRetry: string;
  weatherNeverFallback: string;
  metaLocation: string;
  metaDateRange: string;
  metaTimeZone: string;
  metaDataSource: string;
  scenariosTitle: string;
  scenariosAssumptionNote: string;
  scenarios: Record<StorageScenarioId, ScenarioCopy>;
  fridgeCaveat: string;
  // Hero result
  heroLabelOutside: string;
  heroLabelWithin: string;
  heroLabelInconclusive: string;
  heroHeadline: string;
  heroStatusOutside: string;
  heroStatusWithin: string;
  heroStatusInconclusive: string;
  // Storage period & provenance
  periodTitle: string;
  periodPresetLabel: (days: number) => string;
  periodStartLabel: string;
  periodEndLabel: string;
  periodApplyBtn: string;
  periodCustomLabel: string;
  periodHypotheticalLabel: string;
  periodHypotheticalHint: string;
  periodHypotheticalBadge: string;
  periodInvalidDates: string;
  periodMaxRangeError: string;
  periodRequestedLabel: string;
  periodAvailableLabel: string;
  periodNoneAvailable: string;
  periodSourceLabel: string;
  periodCoverageNote: (valid: number, expected: number, unavailableDays: number) => string;
  periodLoadingDynamic: (days: number) => string;
  compareTitlePeriod: (days: number) => string;
  compareSubPeriod: (days: number, start: string, end: string) => string;
  compareTitle30d: string;
  compareTitleSample: string;
  compareSub30d: string;
  compareSubSample: string;
  compareDiffMore: (diff: number) => string;
  compareDiffLess: (diff: number) => string;
  compareDiffSame: string;
  compareAssumptionsLine: string;
  chartSingleDayBadge: string;
  copySummaryBtn: string;
  copySummaryCopied: string;
  copySummaryFailed: string;
  copySummaryPrivacyHint: string;
  // Consumer decision-support states & actions
  statePossibleTitle: string;
  statePossibleTag: string;
  stateNoExcursionTitle: string;
  stateNoExcursionTag: string;
  stateUnableTitle: string;
  stateUnableTag: string;
  supportingEvidenceLabel: string;
  stateModeledOnlyNote: string;
  periodTypeActual: string;
  periodTypeHypothetical: string;
  periodTypeSample: string;
  whatToDoTitle: string;
  actionCheckTitle: string;
  actionCheckBody: string;
  actionPastExposureNote: string;
  actionCompareTitle: string;
  actionCompareBodyNone: string;
  actionCompareBodyBest: (bestLabel: string, bestHours: number, total: number) => string;
  actionCompareBodySame: string;
  actionCompareNoFridgeNote: string;
  actionCompareSwitchBtn: (label: string) => string;
  actionPharmacistTitle: string;
  actionPharmacistBody: string;
  pharmacistQuestionLabel: string;
  pharmacistQuestionText: string;
  expiryCardTitle: string;
  expirySeparateBadge: string;
  expiryUnknownAlert: string;
  expiryPastAlert: (raw: string) => string;
  expiryUpcomingNote: (raw: string, days: number) => string;
  expiryValidNote: (raw: string) => string;
  seeEvidenceShow: string;
  seeEvidenceHide: string;
  seeEvidenceSub: string;
  // Final consumer UX redesign copy
  checkMyStorageCta: string;
  editSetupBtn: string;
  closerLookTitle: string;
  closerLookSummary: string;
  noCrossingTitle: string;
  noCrossingSummary: string;
  couldntCompleteTitle: string;
  couldntCompleteNoBounds: string;
  couldntCompleteIncomplete: string;
  couldntCompleteNoWeather: string;
  fixDetailsBtn: string;
  fixDatesBtn: string;
  labelMetricTitle: string;
  peakMetricTitle: string;
  compactDisclaimer: string;
  askPharmacistCompactTitle: string;
  askPharmacistCompactSub: string;
  copyReportQuestionBtn: string;
  storeCorrectlyTitle: string;
  storeCorrectlyHint: string;
  manualTempLabel: string;
  manualTempPlaceholder: string;
  manualTempTag: string;
  compareBarsTitle: string;
  compareBarsSub: string;
  compareFewerTag: string;
  compareFridgeHeader: string;
  compareFridgeTag: string;
  heroOutsideExplanation: (hours: number, total: number, bound: string) => string;
  heroWithinExplanation: (total: number, bound: string) => string;
  heroInconclusiveNoBounds: string;
  heroInconclusiveNoWeather: string;
  heroInconclusiveIncomplete: (valid: number, expected: number, observedExcursions: number) => string;
  heroHoursOutside: string;
  heroTotalSamples: string;
  heroCoverage: string;
  heroPeakTemp: string;
  heroBelowBound: string;
  heroAboveBound: string;
  heroCheckedBoundLabel: string;
  checkedBoth: string;
  checkedUpperOnly: string;
  checkedLowerOnly: string;
  checkedNone: string;
  heroMissingSamplesNote: (missing: number) => string;
  heroFridgeAssumptionLine: string;
  // Comparison chart
  chartSectionTitle: string;
  chartFixedScaleNote: string;
  chartLegendShelf: string;
  chartLegendCar: string;
  chartLegendLimit: string;
  chartLegendLowerLimit: string;
  chartDaySelectLabel: string;
  chartPeakDayOption: string;
  chartTimeLabel: string;
  chartShelfLabel: string;
  chartCarLabel: string;
  chartOutdoorLabel: string;
  chartMissingLabel: string;
  chartHoursOutsideShort: string;
  // Day-based 3-question result copy
  q1Title: string;
  q2Title: string;
  q3Title: string;
  worthCheckingTag: string;
  coolerSpotFallback: string;
  checkNowCrossings: string;
  checkNowNoCrossings: string;
  checkNowInconclusive: string;
  incompleteCoverageNote: (count: number) => string;
  chartDayCrossed: string;
  chartDayWithin: string;
  chartDayIncomplete: string;
  dailyCoverageLabel: string;
  comparePeakTieBreak: string;
  // Detailed label record & footer
  confirmedSummaryTitle: string;
  editDetailsCta: string;
  scanAnotherCta: string;
  assumptionsTitle: string;
  pharmacistTitle: string;
  pharmacistBody: string;
  pharmacistDisclaimer: string;
  openMeteoCreditPrefix: string;
  openMeteoLicenseText: string;
  footerNote: string;
  footerPrivacy: string;
  // Plan ahead forecast card & Home prevention note
  homePreventionNote: string;
  planAheadTitle: string;
  planAheadSubtitle: string;
  planAheadToday: string;
  planAheadTomorrow: string;
  planAheadMayCross: string;
  planAheadNoCrossing: string;
  planAheadUnavailable: string;
  planAheadCaveat: string;
  planAheadSampleOmitted: string;
  planAheadLoading: string;
  planAheadRetry: string;
  planAheadPeakLabel: string;
  planAheadMinLabel: string;
  planAheadPartialNote: string;
  planAheadNoHoursLeft: string;
  planAheadRestOfDay: string;
  planAheadFullDay: string;
  planAheadSourcePrefix: string;
  planAheadFridgeAssumption: string;
  planAheadNoBoundsNote: string;
  planAheadFetchFailed: string;
}

const EN: TranslationCopy = {
  brand: 'Heat-Check',
  stepScan: 'Scan',
  stepConfirm: 'Confirm',
  stepExposure: 'Exposure',
  skipNotice: 'Phase 2 · Label & modeled exposure',
  langEn: 'EN',
  langHi: 'हिं',
  navHome: 'Home',
  navAbout: 'About',
  homeHeadline: 'Was your medicine stored at the right temperature?',
  homeSubhead:
    'Scan the label. Compare estimated storage temperatures with its printed limits. Know what to check next.',
  homePrimaryCta: 'Check my medicine storage',
  homeDemoCta: 'Try a demo',
  homeDemoNote:
    'Opens fictional sample packaging clearly marked as a demo. Real Gemini scanning stays available separately.',
  homeCredibility: 'Gemini-powered label reading · Live weather from Open-Meteo · English & Hindi',
  homeResumeConfirm: 'Resume label confirmation',
  homeResumeExposure: 'Return to your result',
  homeResumeScan: 'Resume current scan',
  homeNewCheckBtn: 'Start a new check',
  howTitle: 'How it works',
  howStep1Title: 'Scan label',
  howStep1Body:
    'Upload or photograph the box showing storage instructions, or jump straight in with fictional sample packaging.',
  howStep2Title: 'Check storage & dates',
  howStep2Body:
    'Confirm the printed temperature limit, then pick where the medicine stayed, the city, and the date range.',
  howStep3Title: 'Compare and report',
  howStep3Body:
    'Review estimated days outside the limit, compare storage spots, and copy a plain-language report for a pharmacist.',
  aboutTitle: 'About Heat-Check',
  aboutCredit:
    'Heat-Check is an independent health-track prototype developed by J. Bhanu Chandra for Gemini 4 Sprints – Hyderabad, December 2026. Label extraction uses Gemini; weather data is provided by Open-Meteo.',
  aboutWhyMatters:
    'Why it matters: Everyday places like warm bedrooms, kitchens, bags, and parked cars can heat up beyond printed storage limits, and most people have no thermometer history to check afterward.',
  aboutLimitationsTitle: 'Important limitations',
  aboutLimitationsBody:
    'Weather-based estimates are not measured medicine temperatures and cannot determine safety, potency, or suitability for use. Always follow printed label instructions and consult a licensed pharmacist.',
  scanKicker: 'Step 1 of 3 · Label Capture',
  scanTitle: 'Capture your medicine label',
  scanSubtitle:
    'Add up to four photos showing the front, storage instructions, and expiry date. Missing print stays marked unknown—nothing is ever guessed.',
  trayLabel: 'Label photo tray',
  trayHint: 'JPEG, PNG, or WebP · Sent to Gemini on extract',
  photoSlotEmpty: 'Empty slot',
  photoSlotAdd: 'Add photo',
  takePhoto: 'Use camera',
  uploadPhoto: 'Upload photos',
  removePhoto: 'Remove',
  clearTray: 'Clear all',
  extractCta: 'Read label',
  extracting: 'Reading label…',
  extractingNote:
    'Sending photos to Gemini for structured extraction. Heat-Check does not retain your images.',
  extractingElapsed: (seconds) => `${seconds}s elapsed`,
  extractingTimeoutHint: 'Stops automatically after 45s so you can retry.',
  extractingSlowHint: 'Still waiting on Gemini — you can cancel anytime and retry.',
  extractCancelledNote:
    'Extraction cancelled. Your photos are still in the tray and no demo data was substituted.',
  extractTimeoutError:
    'Reading the label took too long and was stopped. Your photos are still ready—please retry.',
  extractRetryHint: 'Your photos are still in the tray. Check your connection and retry anytime.',
  cancelExtract: 'Cancel',
  sampleSectionTitle: 'Sample mode',
  sampleSectionDesc:
    'No medicine box nearby? Test the full live extraction pipeline with fictional demo packaging, or jump straight to the confirmation step.',
  loadSamplePhotos: 'Load sample photos',
  loadSamplePhotosHint: 'Adds front & back demo images so you can run live extraction',
  openSamplePreset: 'Open demo preset',
  openSamplePresetHint: 'Loads pre-filled fictional data directly in Step 2',
  privacyLine:
    'Photos are sent to Gemini for extraction. Heat-Check itself does not store or retain your images.',
  photoSourceUpload: 'Uploaded',
  photoSourceCamera: 'Camera',
  photoSourceSample: 'Sample',
  maxPhotosReached: 'You can attach up to 4 photos per scan. Remove one to add another.',
  unsupportedFileError: 'Unsupported file format. Please choose a JPEG, PNG, or WebP image.',
  emptyTrayError: 'Add at least one label photo before extracting instructions.',
  fileReadError: 'One of the selected images could not be processed. Try another photo.',
  retryCta: 'Retry extraction',
  liveErrorPrefix: 'Live extraction unavailable',
  sampleNoSubstitution: 'Sample data is never substituted automatically when a live request fails.',
  sourceLiveGemini: 'Live Gemini scan',
  sourceSamplePreset: 'Sample preset',
  sourceDemoBoxDetected: 'Demo packaging detected',
  confirmKicker: 'Step 2 of 3 · Human Confirmation',
  confirmTitle: 'Review and confirm printed details',
  confirmSubtitle:
    'Small print, glare, and multi-side packaging can cause gaps. Check every value and whether equality is allowed against your photos before continuing.',
  referencePhotosTitle: 'Captured reference',
  noPhotosInPreset: 'Loaded from fictional sample preset (no uploaded photos).',
  printedQuoteLabel: 'Verbatim printed storage instruction',
  productNameLabel: 'Product name',
  productNamePlaceholder: 'Not detected — enter if printed',
  storageInstructionsLabel: 'Exact printed storage text',
  storageInstructionsPlaceholder: 'Not detected — copy text as printed',
  lowerLimitLabel: 'Lower limit (°C)',
  upperLimitLabel: 'Upper limit (°C)',
  boundOperatorLabel: 'Boundary rule',
  boundInclusiveMax: '≤ (not exceeding)',
  boundExclusiveMax: '< (strictly below)',
  boundInclusiveMin: '≥ (at least)',
  boundExclusiveMin: '> (strictly above)',
  boundStrictNote:
    '“Below 25°C” means strictly < 25°C (25.0°C is outside). “Not exceeding 25°C” allows 25.0°C.',
  expiryRawLabel: 'Printed expiry text',
  expiryNormalizedLabel: 'Normalized expiry',
  expiryNormalizedHint: 'YYYY-MM or YYYY-MM-DD',
  handlingFlagsLabel: 'Additional label flags',
  qualitativeWarningsTitle: 'Qualitative handling warnings (kept separate)',
  qualitativeWarningsNote:
    'Non-numeric instructions are never converted into guessed °C limits (for example, “Do not freeze” is never assumed to mean 0°C).',
  noQualitativeWarnings: 'No separate qualitative warnings captured.',
  flagDoNotFreeze: 'Do not freeze',
  flagDoNotRefrigerate: 'Do not refrigerate',
  flagNotStated: 'Not stated',
  flagYes: 'Yes',
  flagNo: 'No',
  unknownText: 'Unknown',
  markUnknown: 'Mark unknown',
  editedLabel: 'Edited',
  uncertaintiesTitle: 'Notes & uncertainties',
  noUncertainties: 'No legibility warnings reported.',
  thermalScaleTitle: 'Confirmed numeric temperature band',
  thermalScaleCaption: 'Updates live as you edit the lower or upper numeric limit.',
  thermalBelowLimit: 'Below lower bound',
  thermalWithinRange: 'Within confirmed numeric bound(s)',
  thermalAboveLimit: 'Above upper bound',
  thermalNoNumeric: 'No numeric °C limit confirmed yet',
  thermalFreezeSeparateNote:
    '“Do not freeze” is tracked separately as a qualitative warning—no 0°C numeric limit is assumed.',
  backToScan: 'Back to scan',
  confirmCta: 'Confirm & check exposure',
  validationMinMax: 'Lower temperature limit cannot exceed the upper limit.',
  validationTempRange: 'Temperature limits must be between -40°C and 80°C.',
  exposureKicker: 'Step 3 of 3 · Modeled Exposure',
  exposureTitle: 'Compare label limits with weather',
  exposureSubtitle:
    'Search a city to pull the last 30 completed local days from Open-Meteo and compare modeled storage conditions against your confirmed numeric bounds.',
  modeLiveWeather: 'Live weather (Open-Meteo)',
  modeSampleIllustration: 'Sample mode (fictional day)',
  sampleModeBanner:
    'Sample mode active — displaying a reproducible fictional 24-hour warm day, not live Open-Meteo weather data.',
  citySearchLabel: 'City search',
  citySearchPlaceholder: 'Search city (e.g. Hyderabad)',
  citySearchButton: 'Search',
  citySearching: 'Searching…',
  cityNoResults: 'No matching cities found.',
  cityQuickLabel: 'Quick check:',
  cityFetchError: 'Could not retrieve weather data',
  weatherLoading: 'Fetching last 30 completed local days from Open-Meteo…',
  weatherEmptyPrompt:
    'Select a city above to run a live 30-day calculation, or switch explicitly to Sample Mode.',
  weatherRetry: 'Retry weather fetch',
  weatherNeverFallback: 'Heat-Check never silently replaces failed live weather with sample data.',
  metaLocation: 'Location',
  metaDateRange: 'Period (30 completed days)',
  metaTimeZone: 'Time zone',
  metaDataSource: 'Data source',
  scenariosTitle: 'Storage scenario (assumed)',
  scenariosAssumptionNote:
    'All scenarios below are modeled assumptions relative to outdoor hourly air temperature, not measured temperatures inside packaging.',
  scenarios: {
    bedroom_shelf: {
      label: 'Bedroom shelf',
      formula: 'outdoor',
      assumption: 'Assumes outdoor ambient air temperature (0°C offset).',
    },
    kitchen: {
      label: 'Kitchen',
      formula: 'outdoor + 4°C',
      assumption: 'Assumes warm indoor air +4°C above outdoor air temperature.',
    },
    handbag: {
      label: 'Handbag',
      formula: 'outdoor + 3°C',
      assumption: 'Assumes carried bag air +3°C above outdoor air temperature.',
    },
    parked_car: {
      label: 'Parked car',
      formula: 'outdoor + 15°C (daylight)',
      assumption: 'Assumes +15°C during Open-Meteo daylight, outdoor temp at night.',
    },
    refrigerator: {
      label: 'Refrigerator',
      formula: 'constant 5°C (assumption)',
      assumption:
        'Illustrative constant 5°C assumption only. Does not confirm a refrigerator actually maintained 5°C.',
    },
  },
  fridgeCaveat:
    'Illustrative constant 5°C assumption only — Heat-Check does not measure or claim your refrigerator actually maintained 5°C.',
  heroLabelOutside: 'Modeled hours outside confirmed bound(s)',
  heroLabelWithin: 'No modeled hours outside checked bound(s)',
  heroLabelInconclusive: 'Inconclusive result',
  heroHeadline: 'Estimated temperature exposure',
  heroStatusOutside: 'Outside confirmed bound(s)',
  heroStatusWithin: 'Within checked bound(s)',
  heroStatusInconclusive: 'Inconclusive',
  periodTitle: 'Storage period',
  periodPresetLabel: (days) => `${days} days`,
  periodStartLabel: 'Start date',
  periodEndLabel: 'End date',
  periodApplyBtn: 'Apply dates',
  periodCustomLabel: 'Custom',
  periodHypotheticalLabel: 'Actual storage dates unknown (use hypothetical period)',
  periodHypotheticalHint:
    'Marks this comparison as an illustrative hypothetical window rather than your product’s actual storage history.',
  periodHypotheticalBadge: 'Hypothetical period',
  periodInvalidDates: 'Enter valid dates with start date on or before end date.',
  periodMaxRangeError: 'Maximum supported period is 366 days.',
  periodRequestedLabel: 'Requested',
  periodAvailableLabel: 'Available',
  periodNoneAvailable: 'No completed data available',
  periodSourceLabel: 'Source',
  periodCoverageNote: (valid, expected, unavailableDays) =>
    unavailableDays > 0
      ? `${valid} of ${expected} hrs available · ${unavailableDays} day(s) unavailable — estimate marked inconclusive (not truncated).`
      : `${valid} of ${expected} hrs available.`,
  periodLoadingDynamic: (days) =>
    days > 31
      ? `Fetching ${days} days from Open-Meteo Historical Archive (+ recent tail if needed)…`
      : `Fetching ${days} completed local days from Open-Meteo…`,
  compareTitlePeriod: (days) => `${days}-day comparison: bedroom shelf vs. parked car`,
  compareSubPeriod: (days, start, end) =>
    `Totals across ${days} requested days (${start} → ${end}).`,
  compareTitle30d: '30-day comparison: bedroom shelf vs. parked car',
  compareTitleSample: 'Sample 24-hour comparison: bedroom shelf vs. parked car',
  compareSub30d: 'Full 30 completed local days (totals across all hourly estimates).',
  compareSubSample: 'Fictional 24-hour warm day totals (not live weather).',
  compareDiffMore: (diff) => `${diff} more hrs in parked car`,
  compareDiffLess: (diff) => `${diff} fewer hrs in parked car`,
  compareDiffSame: 'Same hour count in both scenarios',
  compareAssumptionsLine:
    'Assumptions: bedroom shelf = outdoor · parked car = outdoor + 15°C during daylight (modeled, not measured inside packaging).',
  chartSingleDayBadge: 'Single-day curve',
  copySummaryBtn: 'Copy summary for pharmacist',
  copySummaryCopied: 'Summary copied',
  copySummaryFailed: 'Could not copy automatically',
  copySummaryPrivacyHint: 'Copies to your device; no photos included or sent automatically.',
  statePossibleTitle: 'Possible temperature exposure',
  statePossibleTag: 'Estimated exposure only · not a safety verdict',
  stateNoExcursionTitle: 'No modeled temperature excursion found',
  stateNoExcursionTag: 'Not proof of safety or potency',
  stateUnableTitle: 'Unable to assess',
  stateUnableTag: 'Missing label, unknown period, or incomplete data',
  supportingEvidenceLabel: 'Supporting modeled evidence',
  stateModeledOnlyNote:
    'These states reflect estimated storage exposure only—never medicine safety, potency, or suitability for use.',
  periodTypeActual: 'User-selected dates',
  periodTypeHypothetical: 'Hypothetical period (actual duration unknown)',
  periodTypeSample: 'Sample day (fictional weather)',
  whatToDoTitle: 'What to do now',
  actionCheckTitle: 'Check actual storage & follow the label',
  actionCheckBody:
    'Check the real temperature where the medicine is kept and follow all printed storage and handling instructions.',
  actionPastExposureNote:
    'Important: moving a medicine to a cooler spot now does not undo any past temperature exposure.',
  actionCompareTitle: 'Compare storage locations',
  actionCompareBodyNone:
    'Confirm numeric label limits and load complete weather data to compare modeled storage locations.',
  actionCompareBodyBest: (bestLabel, bestHours, total) =>
    `Among modeled non-refrigerated options, “${bestLabel}” had the fewest modeled excursions (${bestHours} of ${total} hrs). This does not guarantee any spot is appropriate.`,
  actionCompareBodySame:
    'All modeled non-refrigerated options showed the same excursion count. None is guaranteed appropriate.',
  actionCompareNoFridgeNote:
    'Refrigeration is never automatically recommended—follow the printed label only.',
  actionCompareSwitchBtn: (label) => `Inspect ${label}`,
  actionPharmacistTitle: 'Ask a pharmacist',
  actionPharmacistBody:
    'Share this report with a licensed pharmacist before deciding anything about your existing medicine. Heat-Check never advises starting, stopping, or replacing a medicine.',
  pharmacistQuestionLabel: 'Suggested question',
  pharmacistQuestionText:
    'This is the estimated storage exposure. Can you confirm whether my medicine is still suitable for use or needs replacement?',
  expiryCardTitle: 'Expiry date & qualitative warnings',
  expirySeparateBadge: 'Separate from temperature modeling',
  expiryUnknownAlert:
    'Printed expiry date is unknown or unreadable — check the packaging directly and ask a pharmacist. This is not a temperature verdict.',
  expiryPastAlert: (raw) =>
    `Printed expiry date (${raw}) appears to be in the past — verify directly on the packaging and consult a pharmacist. This is date information, not a temperature-derived verdict.`,
  expiryUpcomingNote: (raw, days) =>
    `Printed expiry (${raw}) is within ${days} day(s). Verify directly on the packaging; separate from temperature modeling.`,
  expiryValidNote: (raw) =>
    `Printed expiry (${raw}) is in the future based on calendar date only — separate from temperature exposure.`,
  seeEvidenceShow: 'See the evidence',
  seeEvidenceHide: 'Hide the evidence',
  seeEvidenceSub: 'Charts, period comparison, weather provenance, assumptions & confirmed label',
  checkMyStorageCta: 'Check my storage',
  editSetupBtn: 'Edit',
  closerLookTitle: 'Storage needs a closer look',
  closerLookSummary: 'Your medicine may have been stored outside its printed temperature limit.',
  noCrossingTitle: 'No estimated limit crossings found',
  noCrossingSummary: 'Every complete modeled day stayed within the checked printed limit.',
  couldntCompleteTitle: "We couldn't complete the storage check",
  couldntCompleteNoBounds: 'No numeric °C limit was confirmed on the label.',
  couldntCompleteIncomplete: 'Some weather data for the selected dates is missing.',
  couldntCompleteNoWeather: 'No weather data is available for the selected dates.',
  fixDetailsBtn: 'Edit label details',
  fixDatesBtn: 'Edit dates',
  labelMetricTitle: 'Label',
  peakMetricTitle: 'Estimated peak',
  compactDisclaimer: 'Weather-based estimate, not a lab test or medicine safety decision.',
  askPharmacistCompactTitle: 'Ask a pharmacist',
  askPharmacistCompactSub: 'Share this estimate to check whether your medicine is suitable for use or needs replacement.',
  copyReportQuestionBtn: 'Copy report & question',
  storeCorrectlyTitle: 'Store it correctly from now on',
  storeCorrectlyHint: 'Measure the actual spot with a thermometer. Moving it now cannot establish past stability.',
  manualTempLabel: 'Optional current reading (°C)',
  manualTempPlaceholder: 'e.g. 23.5',
  manualTempTag: 'Current measurement',
  compareBarsTitle: 'Compare storage locations',
  compareBarsSub: 'Days estimated outside the printed limit—fewer days is not a safety rating.',
  compareFewerTag: 'Worth checking',
  compareFridgeHeader: 'Hypothetical comparison (not automatically recommended)',
  compareFridgeTag: 'Assumed constant 5°C · follow label only',
  heroOutsideExplanation: (hours, total, bound) =>
    `${hours} of ${total} hourly modeled samples fell outside ${bound} under the selected assumption.`,
  heroWithinExplanation: (total, bound) =>
    `All ${total} hourly modeled samples stayed within ${bound} under the selected assumption. This is not a safety or potency check.`,
  heroInconclusiveNoBounds:
    'No numeric °C bound is confirmed on the label, so hourly temperature excursions cannot be calculated.',
  heroInconclusiveNoWeather:
    'Weather samples are unavailable for this location. Pick another city or retry.',
  heroInconclusiveIncomplete: (valid, expected, observedExcursions) =>
    `Incomplete coverage: ${valid} of ${expected} expected hourly samples were available (${observedExcursions} modeled hours fell outside bounds among available samples).`,
  heroHoursOutside: 'Hours outside bound(s)',
  heroTotalSamples: 'Total samples',
  heroCoverage: 'Data coverage',
  heroPeakTemp: 'Peak modeled temp',
  heroBelowBound: 'Below lower bound',
  heroAboveBound: 'Above upper bound',
  heroCheckedBoundLabel: 'Checked bound',
  checkedBoth: 'Both lower and upper numeric bounds',
  checkedUpperOnly: 'Upper numeric bound only (lower limit unknown)',
  checkedLowerOnly: 'Lower numeric bound only (upper limit unknown)',
  checkedNone: 'No numeric bound confirmed',
  heroMissingSamplesNote: (missing) =>
    `${missing} hourly sample(s) missing — result marked inconclusive rather than assuming missing hours were within limits.`,
  heroFridgeAssumptionLine:
    'Calculated using an illustrative constant 5°C assumption, not a measured refrigerator log.',
  chartSectionTitle: 'Bedroom shelf vs. parked car comparison',
  chartFixedScaleNote: 'Fixed temperature scale keeps visual contrast consistent across days.',
  chartLegendShelf: 'Bedroom shelf (outdoor)',
  chartLegendCar: 'Parked car (+15°C daylight)',
  chartLegendLimit: 'Upper bound',
  chartLegendLowerLimit: 'Lower bound',
  chartDaySelectLabel: 'Day shown',
  chartPeakDayOption: 'Peak contrast day',
  chartTimeLabel: 'Hour',
  chartShelfLabel: 'Bedroom shelf',
  chartCarLabel: 'Parked car',
  chartOutdoorLabel: 'Outdoor',
  chartMissingLabel: 'Missing',
  chartHoursOutsideShort: 'days outside',
  q1Title: 'What happened?',
  q2Title: 'What should I check now?',
  q3Title: 'Where might storage be better?',
  worthCheckingTag: 'Worth checking',
  coolerSpotFallback: 'Check actual temperature in a cooler suitable spot against the label.',
  checkNowCrossings:
    'Verify actual storage temperature, follow the printed label, and share this report with a pharmacist to assess suitability or replacement.',
  checkNowNoCrossings:
    'This estimate stayed within the printed numeric limit. Still verify the actual storage spot and follow all printed handling instructions.',
  checkNowInconclusive:
    'Resolve the missing label limit or weather dates above to finish this day-by-day check, and follow the printed label directly.',
  incompleteCoverageNote: (count) =>
    `Incomplete coverage on ${count} ${count === 1 ? 'day' : 'days'} (missing samples).`,
  chartDayCrossed: 'Crossed limit',
  chartDayWithin: 'No crossing',
  chartDayIncomplete: 'Incomplete day',
  dailyCoverageLabel: 'Daily coverage',
  comparePeakTieBreak: 'Compare the estimated number of days and highest temperature.',
  confirmedSummaryTitle: 'Detailed confirmed label record',
  editDetailsCta: 'Edit label details',
  scanAnotherCta: 'Scan another label',
  assumptionsTitle: 'Explicit modeling assumptions',
  pharmacistTitle: 'Discuss with a pharmacist',
  pharmacistBody:
    'Share this confirmed label record, the modeled scenario assumptions, and details about where the product was kept when speaking with a licensed pharmacist.',
  pharmacistDisclaimer:
    'Heat-Check is an informational comparison tool. It is not a laboratory test, not a medical safety verdict, and never recommends whether to use or replace a medicine.',
  openMeteoCreditPrefix: 'Weather & geocoding data by',
  openMeteoLicenseText: 'Open-Meteo (CC BY 4.0 license)',
  footerNote: 'Heat-Check · Label & weather exposure comparison',
  footerPrivacy: 'Images sent to Gemini for extraction · Not retained by Heat-Check',
  homePreventionNote:
    'You can also check today’s and tomorrow’s forecast after a scan to plan ahead for warm weather.',
  planAheadTitle: 'Plan ahead — today & tomorrow',
  planAheadSubtitle: 'Modeled outdoor-based outlook using your confirmed limit.',
  planAheadToday: 'Today',
  planAheadTomorrow: 'Tomorrow',
  planAheadMayCross: 'Temperature may cross printed limit',
  planAheadNoCrossing: 'No crossings predicted',
  planAheadUnavailable: 'Forecast unavailable or incomplete',
  planAheadCaveat:
    'Conditions can change. Check your actual storage temperature and follow the printed label.',
  planAheadSampleOmitted:
    'Live forecast is omitted in sample mode. Switch to live weather with a city to view today and tomorrow.',
  planAheadLoading: 'Loading forecast for today and tomorrow…',
  planAheadRetry: 'Retry forecast',
  planAheadPeakLabel: 'Peak',
  planAheadMinLabel: 'Low',
  planAheadPartialNote: 'Partial forecast data available.',
  planAheadNoHoursLeft: 'Day nearly complete — no remaining window left today.',
  planAheadRestOfDay: 'Remaining today',
  planAheadFullDay: 'Full day',
  planAheadSourcePrefix: 'Open-Meteo Forecast',
  planAheadFridgeAssumption: 'Hypothetical constant 5°C only — not automatically recommended.',
  planAheadNoBoundsNote: 'Confirm a numeric °C limit on the label to evaluate the forecast.',
  planAheadFetchFailed: 'Could not reach Open-Meteo right now.',
};

const HI: TranslationCopy = {
  brand: 'Heat-Check',
  stepScan: 'स्कैन',
  stepConfirm: 'पुष्टि',
  stepExposure: 'तापमान प्रभाव',
  skipNotice: 'चरण 2 · लेबल और अनुमानित प्रभाव',
  langEn: 'EN',
  langHi: 'हिं',
  navHome: 'होम',
  navAbout: 'परिचय',
  homeHeadline: 'क्या आपकी दवा सही तापमान पर रखी गई थी?',
  homeSubhead:
    'लेबल स्कैन करें। अनुमानित भंडारण तापमान की तुलना छपी हुई सीमाओं से करें। जानें कि आगे क्या जाँचना है।',
  homePrimaryCta: 'अपनी दवा का भंडारण जाँचें',
  homeDemoCta: 'डेमो आज़माएँ',
  homeDemoNote:
    'यह स्पष्ट रूप से चिह्नित काल्पनिक सैंपल पैकेजिंग खोलता है। वास्तविक Gemini फ़ोटो स्कैन अलग से उपलब्ध है।',
  homeCredibility: 'Gemini आधारित लेबल पठन · Open-Meteo से लाइव मौसम · अंग्रेज़ी और हिंदी',
  homeResumeConfirm: 'लेबल पुष्टि जारी रखें',
  homeResumeExposure: 'अपने परिणाम पर लौटें',
  homeResumeScan: 'मौजूदा स्कैन जारी रखें',
  homeNewCheckBtn: 'नई जाँच शुरू करें',
  howTitle: 'यह कैसे काम करता है',
  howStep1Title: 'लेबल स्कैन करें',
  howStep1Body:
    'भंडारण निर्देश दिखाने वाली डिब्बे की फ़ोटो जोड़ें, या सीधे काल्पनिक सैंपल पैकेजिंग से शुरुआत करें।',
  howStep2Title: 'भंडारण और तारीख़ें चुनें',
  howStep2Body:
    'छपी हुई तापमान सीमा की पुष्टि करें, फिर जगह, शहर और तारीख़ की अवधि चुनें।',
  howStep3Title: 'तुलना करें और रिपोर्ट बनाएँ',
  howStep3Body:
    'सीमा से बाहर अनुमानित दिन देखें, अलग-अलग जगहों की तुलना करें, और फ़ार्मासिस्ट के लिए सरल रिपोर्ट कॉपी करें।',
  aboutTitle: 'Heat-Check के बारे में',
  aboutCredit:
    'Heat-Check एक स्वतंत्र हेल्थ-ट्रैक प्रोटोटाइप है जिसे J. Bhanu Chandra ने Gemini 4 Sprints – Hyderabad, December 2026 के लिए विकसित किया है। लेबल पढ़ने के लिए Gemini और मौसम डेटा के लिए Open-Meteo का उपयोग किया जाता है।',
  aboutWhyMatters:
    'यह क्यों ज़रूरी है: गर्म कमरे, रसोई, बैग और पार्क की हुई कार जैसी रोज़मर्रा की जगहों का तापमान छपी हुई सीमा से अधिक हो सकता है, और बाद में जाँचने के लिए अक्सर थर्मामीटर का रिकॉर्ड नहीं होता।',
  aboutLimitationsTitle: 'महत्वपूर्ण सीमाएँ',
  aboutLimitationsBody:
    'मौसम आधारित अनुमान दवा के भीतर मापा गया तापमान नहीं हैं और इनसे दवा की सुरक्षा, प्रभावकारिता या उपयोग योग्यता तय नहीं की जा सकती। हमेशा छपे हुए लेबल का पालन करें और लाइसेंस प्राप्त फ़ार्मासिस्ट से सलाह लें।',
  scanKicker: 'चरण 1 / 3 · लेबल कैप्चर',
  scanTitle: 'अपनी दवा का लेबल स्कैन करें',
  scanSubtitle:
    'सामने का हिस्सा, भंडारण निर्देश और एक्सपायरी तारीख़ दिखाने वाली अधिकतम 4 फ़ोटो जोड़ें। जो जानकारी छपी नहीं है वह अज्ञात रहेगी—कोई अनुमान नहीं लगाया जाता।',
  trayLabel: 'लेबल फ़ोटो ट्रे',
  trayHint: 'JPEG, PNG या WebP · निकालने के लिए Gemini को भेजी जाती हैं',
  photoSlotEmpty: 'खाली स्लॉट',
  photoSlotAdd: 'फ़ोटो जोड़ें',
  takePhoto: 'कैमरा खोलें',
  uploadPhoto: 'फ़ोटो अपलोड करें',
  removePhoto: 'हटाएँ',
  clearTray: 'सभी हटाएँ',
  extractCta: 'लेबल पढ़ें',
  extracting: 'लेबल पढ़ा जा रहा है…',
  extractingNote:
    'संरचित पाठ निकालने के लिए फ़ोटो Gemini को भेजी जा रही हैं। Heat-Check इन्हें सहेजता नहीं है।',
  extractingElapsed: (seconds) => `${seconds} सेकंड हुए`,
  extractingTimeoutHint: '45 सेकंड बाद यह अपने-आप रुक जाएगा ताकि आप फिर से प्रयास कर सकें।',
  extractingSlowHint: 'अभी भी Gemini की प्रतीक्षा है — आप कभी भी रद्द करके फिर से प्रयास कर सकते हैं।',
  extractCancelledNote:
    'एक्सट्रैक्शन रद्द कर दिया गया। आपकी फ़ोटो सुरक्षित हैं और कोई डेमो डेटा नहीं जोड़ा गया।',
  extractTimeoutError:
    'लेबल पढ़ने में बहुत समय लगा और अनुरोध रोक दिया गया। आपकी फ़ोटो सुरक्षित हैं — कृपया फिर से प्रयास करें।',
  extractRetryHint: 'आपकी फ़ोटो ट्रे में सुरक्षित हैं। आप कभी भी फिर से प्रयास कर सकते हैं।',
  cancelExtract: 'रद्द करें',
  sampleSectionTitle: 'सैंपल मोड',
  sampleSectionDesc:
    'पास में दवा का डिब्बा नहीं है? काल्पनिक डेमो पैकेजिंग से लाइव एक्सट्रैक्शन आज़माएँ, या सीधे पुष्टि चरण पर जाएँ।',
  loadSamplePhotos: 'सैंपल फ़ोटो लोड करें',
  loadSamplePhotosHint: 'लाइव एक्सट्रैक्शन के लिए आगे व पीछे की डेमो फ़ोटो जोड़ता है',
  openSamplePreset: 'डेमो प्रीसेट खोलें',
  openSamplePresetHint: 'पहले से भरा काल्पनिक डेटा सीधे चरण 2 में खोलता है',
  privacyLine:
    'पाठ निकालने के लिए फ़ोटो Gemini को भेजी जाती हैं। Heat-Check स्वयं आपकी छवियों को संग्रहीत या सुरक्षित नहीं रखता।',
  photoSourceUpload: 'अपलोड की गई',
  photoSourceCamera: 'कैमरा',
  photoSourceSample: 'सैंपल',
  maxPhotosReached: 'प्रति स्कैन अधिकतम 4 फ़ोटो जोड़ी जा सकती हैं। नई जोड़ने के लिए एक हटाएँ।',
  unsupportedFileError: 'असमर्थित फ़ाइल प्रारूप। कृपया JPEG, PNG या WebP फ़ोटो चुनें।',
  emptyTrayError: 'निर्देश पढ़ने से पहले कम से कम एक लेबल फ़ोटो जोड़ें।',
  fileReadError: 'चुनी गई किसी फ़ोटो को संसाधित नहीं किया जा सका। दूसरी फ़ोटो आज़माएँ।',
  retryCta: 'फिर से प्रयास करें',
  liveErrorPrefix: 'लाइव एक्सट्रैक्शन उपलब्ध नहीं है',
  sampleNoSubstitution: 'लाइव अनुरोध विफल होने पर सैंपल डेटा अपने-आप नहीं दिखाया जाता।',
  sourceLiveGemini: 'लाइव Gemini स्कैन',
  sourceSamplePreset: 'सैंपल प्रीसेट',
  sourceDemoBoxDetected: 'डेमो पैकेजिंग पहचानी गई',
  confirmKicker: 'चरण 2 / 3 · उपयोगकर्ता पुष्टि',
  confirmTitle: 'छपी हुई जानकारी जाँचें और पुष्टि करें',
  confirmSubtitle:
    'छोटे अक्षर, चमक या अलग-अलग किनारों की वजह से जानकारी छूट सकती है। आगे बढ़ने से पहले हर मान और बराबर तापमान की अनुमति को फ़ोटो से मिलाएँ।',
  referencePhotosTitle: 'कैप्चर की गई फ़ोटो',
  noPhotosInPreset: 'काल्पनिक सैंपल प्रीसेट से लोड किया गया (कोई अपलोड की गई फ़ोटो नहीं)।',
  printedQuoteLabel: 'लेबल पर हूबहू छपे भंडारण निर्देश',
  productNameLabel: 'उत्पाद का नाम',
  productNamePlaceholder: 'नहीं मिला — छपा हो तो दर्ज करें',
  storageInstructionsLabel: 'सटीक छपा हुआ भंडारण पाठ',
  storageInstructionsPlaceholder: 'नहीं मिला — जैसा छपा है वैसा लिखें',
  lowerLimitLabel: 'न्यूनतम सीमा (°C)',
  upperLimitLabel: 'अधिकतम सीमा (°C)',
  boundOperatorLabel: 'सीमा नियम',
  boundInclusiveMax: '≤ (से अधिक नहीं)',
  boundExclusiveMax: '< (से बिल्कुल कम)',
  boundInclusiveMin: '≥ (कम से कम)',
  boundExclusiveMin: '> (से बिल्कुल अधिक)',
  boundStrictNote:
    '“Below 25°C” का अर्थ सख्ती से < 25°C है (25.0°C बाहर माना जाएगा)। “Not exceeding 25°C” में 25.0°C की अनुमति है।',
  expiryRawLabel: 'छपी हुई एक्सपायरी तारीख़',
  expiryNormalizedLabel: 'मानकीकृत एक्सपायरी',
  expiryNormalizedHint: 'YYYY-MM या YYYY-MM-DD',
  handlingFlagsLabel: 'अतिरिक्त लेबल संकेत',
  qualitativeWarningsTitle: 'गुणात्मक चेतावनी (अलग रखी जाती हैं)',
  qualitativeWarningsNote:
    'गैर-संख्यात्मक निर्देशों को कभी काल्पनिक °C सीमा में नहीं बदला जाता (जैसे “Do not freeze” को 0°C नहीं माना जाता)।',
  noQualitativeWarnings: 'कोई अलग गुणात्मक चेतावनी दर्ज नहीं है।',
  flagDoNotFreeze: 'फ़्रीज़ न करें',
  flagDoNotRefrigerate: 'फ़्रिज में न रखें',
  flagNotStated: 'उल्लेख नहीं',
  flagYes: 'हाँ',
  flagNo: 'नहीं',
  unknownText: 'अज्ञात',
  markUnknown: 'अज्ञात रखें',
  editedLabel: 'संपादित',
  uncertaintiesTitle: 'नोट्स और अनिश्चितताएँ',
  noUncertainties: 'पठनीयता संबंधी कोई चेतावनी नहीं।',
  thermalScaleTitle: 'पुष्ट की गई संख्यात्मक तापमान सीमा',
  thermalScaleCaption: 'न्यूनतम या अधिकतम संख्या बदलते ही यह पट्टी तुरंत अपडेट होती है।',
  thermalBelowLimit: 'न्यूनतम सीमा से कम',
  thermalWithinRange: 'पुष्ट संख्यात्मक सीमा के भीतर',
  thermalAboveLimit: 'अधिकतम सीमा से ऊपर',
  thermalNoNumeric: 'अभी कोई संख्यात्मक °C सीमा पुष्ट नहीं हुई है',
  thermalFreezeSeparateNote:
    '“Do not freeze” को अलग गुणात्मक चेतावनी के रूप में रखा गया है — 0°C की संख्यात्मक सीमा नहीं मानी गई।',
  backToScan: 'स्कैन पर लौटें',
  confirmCta: 'पुष्टि करें और प्रभाव देखें',
  validationMinMax: 'न्यूनतम तापमान सीमा अधिकतम सीमा से ज़्यादा नहीं हो सकती।',
  validationTempRange: 'तापमान सीमा -40°C से 80°C के बीच होनी चाहिए।',
  exposureKicker: 'चरण 3 / 3 · अनुमानित तापमान प्रभाव',
  exposureTitle: 'लेबल सीमा की मौसम से तुलना',
  exposureSubtitle:
    'Open-Meteo से पिछले 30 पूरे स्थानीय दिनों का मौसम डेटा देखने के लिए शहर खोजें और अनुमानित भंडारण स्थितियों की तुलना पुष्ट सीमाओं से करें।',
  modeLiveWeather: 'लाइव मौसम (Open-Meteo)',
  modeSampleIllustration: 'सैंपल मोड (काल्पनिक दिन)',
  sampleModeBanner:
    'सैंपल मोड सक्रिय है — यह एक काल्पनिक 24-घंटे का गर्म दिन दिखा रहा है, लाइव Open-Meteo मौसम नहीं।',
  citySearchLabel: 'शहर खोजें',
  citySearchPlaceholder: 'शहर खोजें (जैसे Hyderabad)',
  citySearchButton: 'खोजें',
  citySearching: 'खोज रहे हैं…',
  cityNoResults: 'कोई मिलता-जुलता शहर नहीं मिला।',
  cityQuickLabel: 'त्वरित चुनें:',
  cityFetchError: 'मौसम डेटा प्राप्त नहीं हो सका',
  weatherLoading: 'Open-Meteo से पिछले 30 पूरे स्थानीय दिनों का डेटा लाया जा रहा है…',
  weatherEmptyPrompt: 'लाइव 30-दिन की गणना के लिए ऊपर शहर चुनें, या स्पष्ट रूप से सैंपल मोड खोलें।',
  weatherRetry: 'फिर से प्रयास करें',
  weatherNeverFallback: 'लाइव मौसम विफल होने पर Heat-Check कभी सैंपल डेटा को चुपचाप नहीं दिखाता।',
  metaLocation: 'स्थान',
  metaDateRange: 'अवधि (30 पूरे दिन)',
  metaTimeZone: 'समय क्षेत्र',
  metaDataSource: 'डेटा स्रोत',
  scenariosTitle: 'भंडारण परिदृश्य (मान्यता आधारित)',
  scenariosAssumptionNote:
    'नीचे दिए गए सभी परिदृश्य बाहरी तापमान पर आधारित मॉडल मान्यताएँ हैं, पैकिंग के भीतर मापे गए तापमान नहीं।',
  scenarios: {
    bedroom_shelf: {
      label: 'बेडरूम शेल्फ़',
      formula: 'बाहरी तापमान',
      assumption: 'बाहरी हवा के बराबर तापमान (0°C अंतर) की मान्यता।',
    },
    kitchen: {
      label: 'रसोई',
      formula: 'बाहरी + 4°C',
      assumption: 'बाहरी तापमान से +4°C अधिक इनडोर हवा की मान्यता।',
    },
    handbag: {
      label: 'हैंडबैग',
      formula: 'बाहरी + 3°C',
      assumption: 'बाहरी तापमान से +3°C अधिक बैग के तापमान की मान्यता।',
    },
    parked_car: {
      label: 'पार्क की हुई कार',
      formula: 'दिन में बाहरी + 15°C',
      assumption: 'Open-Meteo के दिन के घंटों में +15°C और रात में बाहरी तापमान की मान्यता।',
    },
    refrigerator: {
      label: 'फ़्रिज',
      formula: 'स्थिर 5°C (मान्यता)',
      assumption: 'केवल काल्पनिक 5°C स्थिर मान्यता। यह दावा नहीं कि फ़्रिज वास्तव में 5°C पर रहा।',
    },
  },
  fridgeCaveat:
    'केवल काल्पनिक स्थिर 5°C मान्यता — Heat-Check यह मापता या दावा नहीं करता कि आपका फ़्रिज वास्तव में 5°C पर था।',
  heroLabelOutside: 'पुष्ट सीमा से बाहर अनुमानित घंटे',
  heroLabelWithin: 'जाँची गई सीमा के बाहर कोई अनुमानित घंटा नहीं',
  heroLabelInconclusive: 'अनिर्णायक परिणाम',
  heroHeadline: 'अनुमानित तापमान प्रभाव',
  heroStatusOutside: 'पुष्ट सीमा से बाहर',
  heroStatusWithin: 'जाँची गई सीमा के भीतर',
  heroStatusInconclusive: 'अनिर्णायक',
  periodTitle: 'भंडारण अवधि',
  periodPresetLabel: (days) => `${days} दिन`,
  periodStartLabel: 'शुरू की तारीख़',
  periodEndLabel: 'अंतिम तारीख़',
  periodApplyBtn: 'तारीख़ लागू करें',
  periodCustomLabel: 'कस्टम',
  periodHypotheticalLabel: 'सटीक भंडारण तारीख़ें अज्ञात हैं (काल्पनिक अवधि चुनें)',
  periodHypotheticalHint:
    'इसे आपके उत्पाद के वास्तविक इतिहास के बजाय एक उदाहरण (काल्पनिक) अवधि के रूप में चिह्नित करता है।',
  periodHypotheticalBadge: 'काल्पनिक अवधि',
  periodInvalidDates: 'सही तारीख़ें चुनें (शुरू की तारीख़ अंतिम तारीख़ के बाद नहीं होनी चाहिए)।',
  periodMaxRangeError: 'अधिकतम 366 दिनों की अवधि समर्थित है।',
  periodRequestedLabel: 'अनुरोधित',
  periodAvailableLabel: 'उपलब्ध',
  periodNoneAvailable: 'कोई पूर्ण डेटा उपलब्ध नहीं',
  periodSourceLabel: 'स्रोत',
  periodCoverageNote: (valid, expected, unavailableDays) =>
    unavailableDays > 0
      ? `${expected} में से ${valid} घंटे उपलब्ध · ${unavailableDays} दिन अनुपलब्ध — परिणाम अनिर्णायक रखा गया है (काटा नहीं गया)।`
      : `${expected} में से ${valid} घंटे उपलब्ध।`,
  periodLoadingDynamic: (days) =>
    days > 31
      ? `Open-Meteo ऐतिहासिक आर्काइव से ${days} दिनों का डेटा लाया जा रहा है…`
      : `Open-Meteo से पिछले ${days} पूरे स्थानीय दिनों का डेटा लाया जा रहा है…`,
  compareTitlePeriod: (days) => `${days}-दिन की तुलना: बेडरूम शेल्फ़ बनाम पार्क की हुई कार`,
  compareSubPeriod: (days, start, end) =>
    `अनुरोधित ${days} दिनों का कुल योग (${start} → ${end})।`,
  compareTitle30d: '30-दिन की तुलना: बेडरूम शेल्फ़ बनाम पार्क की हुई कार',
  compareTitleSample: 'सैंपल 24-घंटे तुलना: बेडरूम शेल्फ़ बनाम पार्क की हुई कार',
  compareSub30d: 'पिछले 30 पूरे स्थानीय दिनों का कुल योग।',
  compareSubSample: 'काल्पनिक 24-घंटे के गर्म दिन का योग (लाइव मौसम नहीं)।',
  compareDiffMore: (diff) => `पार्क की हुई कार में ${diff} घंटे अधिक`,
  compareDiffLess: (diff) => `पार्क की हुई कार में ${diff} घंटे कम`,
  compareDiffSame: 'दोनों परिदृश्यों में समान घंटे',
  compareAssumptionsLine:
    'मान्यताएँ: बेडरूम शेल्फ़ = बाहरी · पार्क की हुई कार = दिन में बाहरी + 15°C (पैकिंग के अंदर मापे गए नहीं)।',
  chartSingleDayBadge: 'एक दिन का तापमान ग्राफ़',
  copySummaryBtn: 'फ़ार्मासिस्ट के लिए सारांश कॉपी करें',
  copySummaryCopied: 'सारांश कॉपी हो गया',
  copySummaryFailed: 'अपने-आप कॉपी नहीं हो सका',
  copySummaryPrivacyHint: 'आपके डिवाइस पर कॉपी होगा; इसमें कोई फ़ोटो शामिल नहीं है और कुछ भी अपने-आप नहीं भेजा जाता।',
  statePossibleTitle: 'संभावित तापमान प्रभाव',
  statePossibleTag: 'केवल अनुमानित प्रभाव · सुरक्षा निर्णय नहीं',
  stateNoExcursionTitle: 'अनुमानित तापमान सीमा उल्लंघन नहीं मिला',
  stateNoExcursionTag: 'सुरक्षा या प्रभावकारिता का प्रमाण नहीं',
  stateUnableTitle: 'आकलन संभव नहीं',
  stateUnableTag: 'अधूरा लेबल, अज्ञात अवधि या अपर्याप्त डेटा',
  supportingEvidenceLabel: 'सहायक अनुमानित प्रमाण',
  stateModeledOnlyNote:
    'ये स्थितियाँ केवल अनुमानित भंडारण प्रभाव बताती हैं—दवा की सुरक्षा, प्रभावकारिता या उपयोग योग्यता का निर्णय नहीं।',
  periodTypeActual: 'चुनी गई तारीख़ें',
  periodTypeHypothetical: 'काल्पनिक अवधि (वास्तविक समय अज्ञात)',
  periodTypeSample: 'सैंपल दिन (काल्पनिक मौसम)',
  whatToDoTitle: 'अब क्या करें',
  actionCheckTitle: 'वास्तविक तापमान जाँचें और लेबल मानें',
  actionCheckBody:
    'दवा जहाँ रखी है वहाँ का असली तापमान जाँचें और पैकेजिंग पर छपे सभी भंडारण व हैंडलिंग निर्देशों का पालन करें।',
  actionPastExposureNote:
    'महत्वपूर्ण: दवा को अभी किसी ठंडी जगह रखने से पहले का तापमान प्रभाव समाप्त नहीं होता।',
  actionCompareTitle: 'भंडारण स्थानों की तुलना करें',
  actionCompareBodyNone:
    'अनुमानित स्थानों की तुलना करने के लिए संख्यात्मक लेबल सीमा पुष्ट करें और पूरा मौसम डेटा लोड करें।',
  actionCompareBodyBest: (bestLabel, bestHours, total) =>
    `बिना फ़्रिज वाले मॉडल विकल्पों में “${bestLabel}” में सबसे कम अनुमानित उल्लंघन (${total} में से ${bestHours} घंटे) दिखे। इसका अर्थ यह नहीं कि कोई भी स्थान पूर्णतः उपयुक्त है।`,
  actionCompareBodySame:
    'सभी बिना फ़्रिज वाले मॉडल विकल्पों में समान उल्लंघन घंटे दिखे। कोई भी स्थान पूर्णतः उपयुक्त होने की गारंटी नहीं है।',
  actionCompareNoFridgeNote:
    'फ़्रिज में रखने की सलाह कभी अपने-आप नहीं दी जाती—केवल लेबल पर छपे निर्देश मानें।',
  actionCompareSwitchBtn: (label) => `${label} देखें`,
  actionPharmacistTitle: 'फ़ार्मासिस्ट से पूछें',
  actionPharmacistBody:
    'अपनी मौजूदा दवा के बारे में कोई भी निर्णय लेने से पहले यह रिपोर्ट लाइसेंस प्राप्त फ़ार्मासिस्ट को दिखाएँ। Heat-Check दवा शुरू करने, रोकने या बदलने की सलाह नहीं देता।',
  pharmacistQuestionLabel: 'सुझाया गया प्रश्न',
  pharmacistQuestionText:
    'यह अनुमानित तापमान प्रभाव है। क्या आप पुष्टि कर सकते हैं कि मेरी दवा अभी उपयोग के लिए उपयुक्त है या इसे बदलने की आवश्यकता है?',
  expiryCardTitle: 'एक्सपायरी तारीख़ और गुणात्मक चेतावनी',
  expirySeparateBadge: 'तापमान मॉडल से अलग',
  expiryUnknownAlert:
    'छपी हुई एक्सपायरी तारीख़ अज्ञात या अस्पष्ट है — सीधे पैकेजिंग जाँचें और फ़ार्मासिस्ट से पूछें। यह तापमान आधारित निर्णय नहीं है।',
  expiryPastAlert: (raw) =>
    `छपी हुई एक्सपायरी तारीख़ (${raw}) बीत चुकी प्रतीत होती है — पैकेजिंग पर पुष्टि करें और फ़ार्मासिस्ट से सलाह लें। यह तारीख़ की जानकारी है, तापमान आधारित निर्णय नहीं।`,
  expiryUpcomingNote: (raw, days) =>
    `छपी हुई एक्सपायरी (${raw}) ${days} दिनों के भीतर है। पैकेजिंग पर जाँचें; यह तापमान मॉडल से अलग है।`,
  expiryValidNote: (raw) =>
    `छपी हुई एक्सपायरी (${raw}) कैलेंडर तारीख़ के अनुसार भविष्य में है — यह तापमान प्रभाव से अलग है।`,
  seeEvidenceShow: 'प्रमाण देखें',
  seeEvidenceHide: 'प्रमाण छिपाएँ',
  seeEvidenceSub: 'चार्ट, अवधि तुलना, मौसम स्रोत, मान्यताएँ और पुष्ट लेबल रिकॉर्ड',
  checkMyStorageCta: 'भंडारण जाँचें',
  editSetupBtn: 'बदलें',
  closerLookTitle: 'भंडारण की जाँच ज़रूरी है',
  closerLookSummary: 'आपकी दवा छपी हुई तापमान सीमा के बाहर रखी गई हो सकती है।',
  noCrossingTitle: 'इस अनुमान में कोई सीमा उल्लंघन नहीं मिला',
  noCrossingSummary: 'हर पूर्ण मॉडल किया गया दिन जाँची गई छपी सीमा के भीतर रहा।',
  couldntCompleteTitle: 'हम भंडारण जाँच पूरी नहीं कर सके',
  couldntCompleteNoBounds: 'लेबल पर कोई संख्यात्मक °C सीमा पुष्ट नहीं हुई।',
  couldntCompleteIncomplete: 'चुनी गई तारीख़ों का कुछ मौसम डेटा उपलब्ध नहीं है।',
  couldntCompleteNoWeather: 'चुनी गई तारीख़ों के लिए मौसम डेटा उपलब्ध नहीं है।',
  fixDetailsBtn: 'लेबल विवरण सुधारें',
  fixDatesBtn: 'तारीख़ें बदलें',
  labelMetricTitle: 'लेबल सीमा',
  peakMetricTitle: 'अनुमानित अधिकतम',
  compactDisclaimer: 'मौसम आधारित अनुमान है, लैब टेस्ट या दवा सुरक्षा निर्णय नहीं।',
  askPharmacistCompactTitle: 'फ़ार्मासिस्ट से पूछें',
  askPharmacistCompactSub: 'यह रिपोर्ट साझा करके पूछें कि क्या दवा अभी उपयोग योग्य है या बदलनी होगी।',
  copyReportQuestionBtn: 'रिपोर्ट और प्रश्न कॉपी करें',
  storeCorrectlyTitle: 'अब से सही तरीके से रखें',
  storeCorrectlyHint: 'जगह का असली तापमान थर्मामीटर से मापें। अभी जगह बदलने से पिछली स्थिरता साबित नहीं होती।',
  manualTempLabel: 'वैकल्पिक वर्तमान तापमान (°C)',
  manualTempPlaceholder: 'जैसे 23.5',
  manualTempTag: 'वर्तमान माप',
  compareBarsTitle: 'भंडारण स्थानों की तुलना करें',
  compareBarsSub: 'सीमा से बाहर अनुमानित दिन — कम दिन सुरक्षा रेटिंग नहीं हैं।',
  compareFewerTag: 'जाँचने योग्य',
  compareFridgeHeader: 'काल्पनिक तुलना (अपने-आप अनुशंसित नहीं)',
  compareFridgeTag: 'स्थिर 5°C मान्यता · केवल लेबल मानें',
  heroOutsideExplanation: (hours, total, bound) =>
    `चुनी गई मान्यता के अनुसार ${total} में से ${hours} प्रति घंटा सैंपल ${bound} की सीमा से बाहर रहे।`,
  heroWithinExplanation: (total, bound) =>
    `चुनी गई मान्यता के अनुसार सभी ${total} प्रति घंटा सैंपल ${bound} के भीतर रहे। यह सुरक्षा या प्रभावकारिता की जाँच नहीं है।`,
  heroInconclusiveNoBounds:
    'लेबल पर कोई संख्यात्मक °C सीमा पुष्ट नहीं है, इसलिए तापमान उल्लंघन की गणना नहीं हो सकती।',
  heroInconclusiveNoWeather:
    'इस स्थान के लिए मौसम सैंपल उपलब्ध नहीं हैं। दूसरा शहर चुनें या फिर प्रयास करें।',
  heroInconclusiveIncomplete: (valid, expected, observedExcursions) =>
    `अधूरा डेटा: अपेक्षित ${expected} में से ${valid} घंटे उपलब्ध थे (उपलब्ध घंटों में ${observedExcursions} सीमा से बाहर रहे)।`,
  heroHoursOutside: 'सीमा से बाहर घंटे',
  heroTotalSamples: 'कुल सैंपल',
  heroCoverage: 'डेटा कवरेज',
  heroPeakTemp: 'अधिकतम अनुमानित तापमान',
  heroBelowBound: 'न्यूनतम सीमा से नीचे',
  heroAboveBound: 'अधिकतम सीमा से ऊपर',
  heroCheckedBoundLabel: 'जाँची गई सीमा',
  checkedBoth: 'न्यूनतम और अधिकतम दोनों संख्यात्मक सीमाएँ',
  checkedUpperOnly: 'केवल अधिकतम संख्यात्मक सीमा (न्यूनतम सीमा अज्ञात)',
  checkedLowerOnly: 'केवल न्यूनतम संख्यात्मक सीमा (अधिकतम सीमा अज्ञात)',
  checkedNone: 'कोई संख्यात्मक सीमा पुष्ट नहीं',
  heroMissingSamplesNote: (missing) =>
    `${missing} घंटे का डेटा अनुपलब्ध है — इसे सीमा के भीतर मानने के बजाय परिणाम को अनिर्णायक दिखाया गया है।`,
  heroFridgeAssumptionLine:
    'काल्पनिक स्थिर 5°C मान्यता से गणना की गई है, किसी वास्तविक फ़्रिज लॉग से नहीं।',
  chartSectionTitle: 'बेडरूम शेल्फ़ बनाम पार्क की हुई कार',
  chartFixedScaleNote: 'सभी दिनों में निष्पक्ष तुलना के लिए स्थिर तापमान पैमाना।',
  chartLegendShelf: 'बेडरूम शेल्फ़ (बाहरी)',
  chartLegendCar: 'पार्क की हुई कार (दिन में +15°C)',
  chartLegendLimit: 'अधिकतम सीमा',
  chartLegendLowerLimit: 'न्यूनतम सीमा',
  chartDaySelectLabel: 'चुना गया दिन',
  chartPeakDayOption: 'अधिकतम अंतर वाला दिन',
  chartTimeLabel: 'समय',
  chartShelfLabel: 'बेडरूम शेल्फ़',
  chartCarLabel: 'पार्क की हुई कार',
  chartOutdoorLabel: 'बाहरी',
  chartMissingLabel: 'अनुपलब्ध',
  chartHoursOutsideShort: 'दिन बाहर',
  q1Title: 'क्या हुआ?',
  q2Title: 'अब मुझे क्या जाँचना चाहिए?',
  q3Title: 'भंडारण कहाँ बेहतर हो सकता है?',
  worthCheckingTag: 'जाँचने योग्य',
  coolerSpotFallback: 'किसी ठंडी उपयुक्त जगह का वास्तविक तापमान लेबल के अनुसार जाँचें।',
  checkNowCrossings:
    'वास्तविक भंडारण तापमान जाँचें, छपे हुए लेबल का पालन करें, और उपयोग योग्यता या बदलने के लिए यह रिपोर्ट फ़ार्मासिस्ट के साथ साझा करें।',
  checkNowNoCrossings:
    'यह अनुमान छपी हुई संख्यात्मक सीमा के भीतर रहा। फिर भी वास्तविक जगह और सभी छपे निर्देशों की जाँच करें।',
  checkNowInconclusive:
    'इस दैनिक जाँच को पूरा करने के लिए ऊपर छूटी हुई लेबल सीमा या मौसम तारीख़ें सुधारें, और सीधे लेबल के निर्देश मानें।',
  incompleteCoverageNote: (count) =>
    `${count} दिन का डेटा अधूरा है (कुछ मौसम मान अनुपलब्ध)।`,
  chartDayCrossed: 'सीमा पार',
  chartDayWithin: 'उल्लंघन नहीं',
  chartDayIncomplete: 'अधूरा दिन',
  dailyCoverageLabel: 'दैनिक कवरेज',
  comparePeakTieBreak: 'अनुमानित दिनों की संख्या और अधिकतम तापमान की तुलना करें।',
  confirmedSummaryTitle: 'विस्तृत पुष्ट लेबल रिकॉर्ड',
  editDetailsCta: 'लेबल विवरण बदलें',
  scanAnotherCta: 'दूसरा लेबल स्कैन करें',
  assumptionsTitle: 'स्पष्ट मॉडलिंग मान्यताएँ',
  pharmacistTitle: 'फ़ार्मासिस्ट से सलाह लें',
  pharmacistBody:
    'किसी लाइसेंस प्राप्त फ़ार्मासिस्ट से बात करते समय यह पुष्ट लेबल रिकॉर्ड, परिदृश्य मान्यताएँ और दवा रखने की जगह का विवरण साझा करें।',
  pharmacistDisclaimer:
    'Heat-Check केवल सूचनात्मक तुलना टूल है। यह लैब टेस्ट या चिकित्सीय सुरक्षा निर्णय नहीं है और दवा उपयोग करने या बदलने की सिफारिश नहीं करता।',
  openMeteoCreditPrefix: 'मौसम और शहर खोज डेटा:',
  openMeteoLicenseText: 'Open-Meteo (CC BY 4.0 लाइसेंस)',
  footerNote: 'Heat-Check · लेबल और मौसम प्रभाव तुलना',
  footerPrivacy: 'निष्कर्षण हेतु फ़ोटो Gemini को भेजी जाती हैं · Heat-Check उन्हें सहेजता नहीं',
  homePreventionNote:
    'स्कैन के बाद आप गर्मी से बचाव की आगे की योजना के लिए आज और कल का पूर्वानुमान भी देख सकते हैं।',
  planAheadTitle: 'आगे की योजना — आज और कल',
  planAheadSubtitle: 'आपकी पुष्ट सीमा के साथ मौसम आधारित अनुमानित झलक।',
  planAheadToday: 'आज',
  planAheadTomorrow: 'कल',
  planAheadMayCross: 'तापमान छपी हुई सीमा पार कर सकता है',
  planAheadNoCrossing: 'किसी उल्लंघन का पूर्वानुमान नहीं',
  planAheadUnavailable: 'पूर्वानुमान उपलब्ध नहीं या अधूरा है',
  planAheadCaveat:
    'स्थितियाँ बदल सकती हैं। अपने वास्तविक भंडारण तापमान की जाँच करें और छपे हुए लेबल का पालन करें।',
  planAheadSampleOmitted:
    'सैंपल मोड में लाइव पूर्वानुमान नहीं दिखाया जाता। आज और कल का अनुमान देखने के लिए लाइव मौसम चुनें।',
  planAheadLoading: 'आज और कल का पूर्वानुमान लोड हो रहा है…',
  planAheadRetry: 'पूर्वानुमान पुनः प्रयास करें',
  planAheadPeakLabel: 'अधिकतम',
  planAheadMinLabel: 'न्यूनतम',
  planAheadPartialNote: 'आंशिक पूर्वानुमान डेटा उपलब्ध है।',
  planAheadNoHoursLeft: 'आज का दिन लगभग समाप्त है — शेष अवधि उपलब्ध नहीं।',
  planAheadRestOfDay: 'आज शेष',
  planAheadFullDay: 'पूरा दिन',
  planAheadSourcePrefix: 'Open-Meteo पूर्वानुमान',
  planAheadFridgeAssumption: 'केवल काल्पनिक स्थिर 5°C मान्यता — अपने-आप अनुशंसित नहीं।',
  planAheadNoBoundsNote: 'पूर्वानुमान जाँचने के लिए लेबल पर संख्यात्मक °C सीमा की पुष्टि करें।',
  planAheadFetchFailed: 'अभी Open-Meteo से संपर्क नहीं हो सका।',
};

export const COPY: Record<Language, TranslationCopy> = { en: EN, hi: HI };
