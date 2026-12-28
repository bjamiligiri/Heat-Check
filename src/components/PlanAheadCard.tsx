import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarCheck2,
  CircleSlash,
  CloudSun,
  ExternalLink,
  RotateCcw,
} from 'lucide-react';
import type { ForecastWeatherResponse, GeoLocationResult, StorageScenarioId } from '../types/label';
import type { TranslationCopy } from '../lib/i18n';
import { fetchShortTermForecast, WeatherApiError } from '../lib/weatherApi';
import {
  evaluateShortTermForecast,
  formatShortDate,
  formatTempDisplay,
  getCheckedBoundsMode,
  type BoundConfig,
  type ForecastDayEval,
} from '../lib/exposureCalc';

interface PlanAheadCardProps {
  location: GeoLocationResult;
  dataMode: 'live' | 'sample';
  scenario: StorageScenarioId;
  bounds: BoundConfig;
  copy: TranslationCopy;
}

function ForecastTile({
  day,
  bounds,
  copy,
}: {
  day: ForecastDayEval;
  bounds: BoundConfig;
  copy: TranslationCopy;
}) {
  const title = day.isToday ? copy.planAheadToday : copy.planAheadTomorrow;
  const windowLabel = day.isToday ? copy.planAheadRestOfDay : copy.planAheadFullDay;
  const dateLabel = formatShortDate(day.date);

  const statusText =
    day.status === 'may_cross'
      ? copy.planAheadMayCross
      : day.status === 'no_crossing'
        ? copy.planAheadNoCrossing
        : copy.planAheadUnavailable;

  const tileClasses =
    day.status === 'may_cross'
      ? 'border-[#E5B86E] bg-[#FFF8EB]'
      : day.status === 'no_crossing'
        ? 'border-rule-strong bg-canvas'
        : 'border-dashed border-[#CBD5E1] bg-[#F3F6FA]';

  const statusTextClass =
    day.status === 'may_cross'
      ? 'text-[#92400E]'
      : day.status === 'no_crossing'
        ? 'text-ink'
        : 'text-ink-secondary';

  const Icon =
    day.status === 'may_cross'
      ? AlertTriangle
      : day.status === 'no_crossing'
        ? CalendarCheck2
        : CircleSlash;

  const iconClass =
    day.status === 'may_cross'
      ? 'text-[#C26605]'
      : day.status === 'no_crossing'
        ? 'text-cobalt'
        : 'text-[#64748B]';

  const showTemps = day.hasValidData && (day.maxTempC !== null || day.minTempC !== null);

  return (
    <div className={`min-w-0 rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${tileClasses}`}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
          <p className="text-xs font-semibold text-ink">
            {title}{' '}
            <span className="font-mono font-normal text-ink-muted">· {dateLabel}</span>
          </p>
          <span className="text-[10px] font-medium text-ink-muted">{windowLabel}</span>
        </div>

        <div className="mt-2 flex items-start gap-1.5">
          <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconClass}`} aria-hidden="true" />
          <p className={`text-xs font-semibold leading-snug ${statusTextClass}`}>{statusText}</p>
        </div>

        {day.noRemainingHours && (
          <p className="mt-1.5 text-[11px] text-ink-muted leading-snug">
            {copy.planAheadNoHoursLeft}
          </p>
        )}
        {!day.noRemainingHours && day.hasMissingSamples && day.hasValidData && (
          <p className="mt-1.5 text-[11px] text-[#92400E] leading-snug">
            {copy.planAheadPartialNote}
          </p>
        )}
      </div>

      {showTemps && (
        <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2 pt-2 border-t border-black/8">
          <div className="min-w-0">
            <span className="block text-[10px] text-ink-muted">{copy.planAheadPeakLabel}</span>
            <span className="font-mono text-sm font-semibold text-ink tabular-nums">
              {formatTempDisplay(day.maxTempC, bounds)}
            </span>
          </div>
          <div className="min-w-0">
            <span className="block text-[10px] text-ink-muted">{copy.planAheadMinLabel}</span>
            <span className="font-mono text-sm font-semibold text-ink tabular-nums">
              {formatTempDisplay(day.minTempC, bounds)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export function PlanAheadCard({
  location,
  dataMode,
  scenario,
  bounds,
  copy,
}: PlanAheadCardProps) {
  const [forecast, setForecast] = useState<ForecastWeatherResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    if (dataMode !== 'live') {
      setForecast(null);
      setIsLoading(false);
      setFetchError(null);
      return;
    }

    const controller = new AbortController();
    let active = true;

    setIsLoading(true);
    setFetchError(null);

    fetchShortTermForecast(location, controller.signal)
      .then((res) => {
        if (!active) return;
        setForecast(res);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setForecast(null);
        setFetchError(err instanceof WeatherApiError ? err.message : copy.planAheadFetchFailed);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [dataMode, location.latitude, location.longitude, retryToken, copy.planAheadFetchFailed]);

  const checkedBoundsMode = getCheckedBoundsMode(bounds);

  const evaluation = useMemo(() => {
    if (!forecast) return null;
    return evaluateShortTermForecast(forecast, bounds, scenario);
  }, [forecast, bounds, scenario]);

  const scenarioLabel = copy.scenarios[scenario].label;

  return (
    <section
      aria-labelledby="hc-plan-ahead-title"
      className="rounded-2xl border border-rule bg-surface p-4 sm:p-5 hc-card space-y-3.5"
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-cobalt">
            <CloudSun className="w-4 h-4 shrink-0" aria-hidden="true" />
            <h2
              id="hc-plan-ahead-title"
              className="text-sm sm:text-base font-semibold text-ink leading-snug"
            >
              {copy.planAheadTitle}
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-ink-muted leading-snug">
            {copy.planAheadSubtitle} {dataMode === 'live' ? `· ${location.name} · ${scenarioLabel}` : ''}
          </p>
        </div>
      </div>

      {dataMode === 'sample' ? (
        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F3F6FA] px-3.5 py-3 text-xs text-ink-secondary leading-relaxed">
          {copy.planAheadSampleOmitted}
        </div>
      ) : isLoading ? (
        <div className="space-y-2.5">
          <div className="h-1.5 w-full rounded-full bg-surface-subtle hc-scan-bar" />
          <p className="text-xs text-ink-muted">{copy.planAheadLoading}</p>
        </div>
      ) : fetchError || !evaluation ? (
        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F3F6FA] p-3.5 space-y-2.5">
          <div className="flex items-start gap-2">
            <CircleSlash className="w-4 h-4 text-[#64748B] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-ink-secondary">
                {copy.planAheadUnavailable}
              </p>
              {fetchError && (
                <p className="mt-0.5 text-[11px] text-ink-muted leading-snug">{fetchError}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRetryToken((prev) => prev + 1)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-rule-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:border-cobalt hover:text-cobalt transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{copy.planAheadRetry}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="grid grid-cols-[minmax(0,1fr)] sm:grid-cols-[repeat(2,minmax(0,1fr))] gap-2.5">
            <ForecastTile day={evaluation.today} bounds={bounds} copy={copy} />
            <ForecastTile day={evaluation.tomorrow} bounds={bounds} copy={copy} />
          </div>

          {checkedBoundsMode === 'none' && (
            <p className="text-[11px] text-ink-secondary leading-snug">
              {copy.planAheadNoBoundsNote}
            </p>
          )}
          {scenario === 'refrigerator' && (
            <p className="text-[11px] font-medium text-[#92400E] leading-snug">
              {copy.planAheadFridgeAssumption}
            </p>
          )}
        </div>
      )}

      <div className="pt-2.5 border-t border-rule flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 text-[11px] text-ink-muted leading-snug">
        <p>{copy.planAheadCaveat}</p>
        {dataMode === 'live' && forecast && (
          <a
            href={forecast.licenseUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-mono text-[10px] text-ink-muted hover:text-cobalt whitespace-nowrap shrink-0"
          >
            <span>
              {copy.planAheadSourcePrefix} · {forecast.localTimeLabel} {forecast.timezone}
            </span>
            <ExternalLink className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
          </a>
        )}
      </div>
    </section>
  );
}
