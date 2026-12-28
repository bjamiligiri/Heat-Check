export type Language = 'en' | 'hi';

export type StepId = 'scan' | 'confirm' | 'exposure';

export type SourceMode = 'live_gemini' | 'sample_preset';

export type StorageScenarioId =
  | 'bedroom_shelf'
  | 'kitchen'
  | 'handbag'
  | 'parked_car'
  | 'refrigerator';

export interface LabelPhoto {
  id: string;
  name: string;
  mimeType: string;
  base64Data: string;
  previewUrl: string;
  source: 'upload' | 'camera' | 'sample';
  byteSize: number;
}

export interface ExtractedLabel {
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
  modelUsed?: string;
  processedImageCount?: number;
  sourceMode: SourceMode;
}

export interface ConfirmedLabel extends ExtractedLabel {
  confirmedAt: string;
  editedFields: string[];
}

export interface ApiErrorInfo {
  errorCode: string;
  message: string;
  status: number;
}

export interface GeoLocationResult {
  id: number;
  name: string;
  admin1: string | null;
  country: string;
  countryCode: string | null;
  latitude: number;
  longitude: number;
  timezone: string;
  population: number | null;
}

export type WeatherSourceId = 'open_meteo_forecast' | 'open_meteo_archive';

export interface WeatherSourceBreakdown {
  source: WeatherSourceId;
  label: string;
  endpoint: string;
  startDate: string;
  endDate: string;
  hourCount: number;
}

export interface WeatherHourlySample {
  time: string;
  date: string;
  hour: number;
  tempC: number | null;
  isDay: boolean | null;
  source?: WeatherSourceId | null;
}

export interface WeatherHistoryResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  utcOffsetSeconds: number;
  localToday: string;
  requestedDays: number;
  requestedStartDate: string;
  requestedEndDate: string;
  availableStartDate: string | null;
  availableEndDate: string | null;
  startDate: string;
  endDate: string;
  expectedSamples: number;
  validTempSamples: number;
  validDaylightSamples: number;
  missingTempSamples: number;
  missingDaylightSamples: number;
  unavailableDatesCount: number;
  partialDatesCount: number;
  duplicateTimestampsDeduplicated: number;
  coveragePercent: number;
  sourcesUsed: WeatherSourceId[];
  sourceBreakdown: WeatherSourceBreakdown[];
  dataSource: string;
  licenseUrl: string;
  hourly: WeatherHourlySample[];
}

export interface ForecastWeatherResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  utcOffsetSeconds: number;
  fetchedAt: string;
  localToday: string;
  localTomorrow: string;
  currentLocalHour: number;
  localTimeLabel: string;
  dataSource: string;
  licenseUrl: string;
  hourly: WeatherHourlySample[];
}

export interface HourlyIllustrationPoint {
  hour: number;
  label: string;
  bedroomTempC: number;
  parkedCarTempC: number;
  outdoorTempC: number;
  isDay: boolean;
}
