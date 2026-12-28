import type {
  ForecastWeatherResponse,
  GeoLocationResult,
  Language,
  WeatherHistoryResponse,
} from '../types/label';

export class WeatherApiError extends Error {
  status: number;
  errorCode: string;
  constructor(message: string, status = 0, errorCode = 'WEATHER_ERROR') {
    super(message);
    this.status = status;
    this.errorCode = errorCode;
  }
}

export async function searchCities(
  query: string,
  lang: Language,
  signal?: AbortSignal
): Promise<GeoLocationResult[]> {
  const url = `/api/geocode?q=${encodeURIComponent(query)}&lang=${encodeURIComponent(lang)}`;
  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new WeatherApiError('Could not reach Open-Meteo city search.', 0, 'NETWORK_ERROR');
  }

  let data: Record<string, unknown> = {};
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    throw new WeatherApiError('Invalid response from geocoding endpoint.', response.status);
  }

  if (!response.ok) {
    throw new WeatherApiError(
      typeof data.message === 'string' ? data.message : 'City search failed.',
      response.status,
      typeof data.errorCode === 'string' ? data.errorCode : 'GEOCODE_ERROR'
    );
  }

  return Array.isArray(data.results) ? (data.results as GeoLocationResult[]) : [];
}

export interface WeatherPeriodQuery {
  days?: number;
  startDate?: string;
  endDate?: string;
}

export async function fetchWeatherHistory(
  location: Pick<GeoLocationResult, 'latitude' | 'longitude' | 'timezone'>,
  period?: WeatherPeriodQuery,
  signal?: AbortSignal
): Promise<WeatherHistoryResponse> {
  const params = new URLSearchParams({
    lat: String(location.latitude),
    lon: String(location.longitude),
    tz: location.timezone || 'auto',
  });
  if (period?.startDate && period?.endDate) {
    params.set('start_date', period.startDate);
    params.set('end_date', period.endDate);
  } else if (period?.days) {
    params.set('days', String(period.days));
  }
  const url = `/api/weather?${params.toString()}`;

  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new WeatherApiError('Could not reach live Open-Meteo weather service.', 0, 'NETWORK_ERROR');
  }

  let data: Record<string, unknown> = {};
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    throw new WeatherApiError('Invalid response from weather endpoint.', response.status);
  }

  if (!response.ok) {
    throw new WeatherApiError(
      typeof data.message === 'string' ? data.message : 'Could not fetch historical weather.',
      response.status,
      typeof data.errorCode === 'string' ? data.errorCode : 'WEATHER_ERROR'
    );
  }

  return data as unknown as WeatherHistoryResponse;
}

export async function fetchShortTermForecast(
  location: Pick<GeoLocationResult, 'latitude' | 'longitude'>,
  signal?: AbortSignal
): Promise<ForecastWeatherResponse> {
  const params = new URLSearchParams({
    lat: String(location.latitude),
    lon: String(location.longitude),
  });
  const url = `/api/forecast?${params.toString()}`;

  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new WeatherApiError(
      'Could not reach live Open-Meteo forecast service.',
      0,
      'NETWORK_ERROR'
    );
  }

  let data: Record<string, unknown> = {};
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    throw new WeatherApiError('Invalid response from forecast endpoint.', response.status);
  }

  if (!response.ok) {
    throw new WeatherApiError(
      typeof data.message === 'string' ? data.message : 'Could not fetch short-term forecast.',
      response.status,
      typeof data.errorCode === 'string' ? data.errorCode : 'FORECAST_ERROR'
    );
  }

  return data as unknown as ForecastWeatherResponse;
}
