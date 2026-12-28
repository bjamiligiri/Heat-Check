import type { TranslationCopy } from '../lib/i18n';
import { formatBoundExpression } from '../lib/exposureCalc';

interface ThermalRangeBarProps {
  minTempC: number | null;
  minTempInclusive: boolean;
  maxTempC: number | null;
  maxTempInclusive: boolean;
  doNotFreeze?: boolean | null;
  copy: TranslationCopy;
  compact?: boolean;
}

const SCALE_MIN = -10;
const SCALE_MAX = 50;
const TICKS = [-10, 0, 10, 20, 30, 40, 50];

function toPercent(temp: number): number {
  const clamped = Math.max(SCALE_MIN, Math.min(SCALE_MAX, temp));
  return ((clamped - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 100;
}

export function ThermalRangeBar({
  minTempC,
  minTempInclusive,
  maxTempC,
  maxTempInclusive,
  doNotFreeze,
  copy,
  compact = false,
}: ThermalRangeBarProps) {
  const hasMin = minTempC !== null && Number.isFinite(minTempC);
  const hasMax = maxTempC !== null && Number.isFinite(maxTempC);
  const hasAny = hasMin || hasMax;
  const isInvalidOrder = hasMin && hasMax && minTempC > maxTempC;

  const minPct = hasMin ? toPercent(minTempC) : 0;
  const maxPct = hasMax ? toPercent(maxTempC) : 100;

  const expr = formatBoundExpression({
    minTempC,
    minTempInclusive,
    maxTempC,
    maxTempInclusive,
  });

  return (
    <div className={compact ? '' : 'border-t border-rule pt-5'}>
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <p className="text-sm font-semibold text-ink">{copy.thermalScaleTitle}</p>
        <p className="font-mono text-xs text-ink-secondary tabular-nums">
          {!hasAny ? copy.thermalNoNumeric : isInvalidOrder ? copy.validationMinMax : expr}
        </p>
      </div>

      {/* Calibrated bar — NEVER assumes 0°C when lower limit is unknown */}
      <div className="relative pt-5 pb-7" role="img" aria-label={copy.thermalScaleTitle}>
        <div className="relative h-3 w-full bg-surface-subtle overflow-hidden border border-rule">
          {!hasAny || isInvalidOrder ? (
            <div
              className="absolute inset-0"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(135deg, #e2e8f0, #e2e8f0 4px, #f8fafc 4px, #f8fafc 8px)',
              }}
            />
          ) : (
            <>
              {/* Below explicit lower bound */}
              {hasMin && (
                <div
                  className="absolute inset-y-0 left-0 bg-amber/25"
                  style={{ width: `${minPct}%` }}
                />
              )}

              {/* Within confirmed numeric range (open hatched left edge if lower bound is unknown) */}
              {!hasMin ? (
                <>
                  <div
                    className="absolute inset-y-0 left-0 bg-cobalt transition-all duration-200"
                    style={{ width: `${maxPct}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 w-10 pointer-events-none"
                    style={{
                      background:
                        'linear-gradient(90deg, #F1F5F9 0%, rgba(29,78,216,0) 100%)',
                    }}
                  />
                </>
              ) : (
                <div
                  className="absolute inset-y-0 bg-cobalt transition-all duration-200"
                  style={{
                    left: `${minPct}%`,
                    width: `${Math.max(0, maxPct - minPct)}%`,
                  }}
                />
              )}

              {/* Above explicit upper bound */}
              {hasMax && (
                <div
                  className="absolute inset-y-0 right-0 transition-all duration-200"
                  style={{
                    left: `${maxPct}%`,
                    background:
                      'linear-gradient(90deg, #F59E0B 0%, #D97706 60%, #B45309 100%)',
                  }}
                />
              )}
            </>
          )}
        </div>

        {/* Lower marker */}
        {hasMin && !isInvalidOrder && (
          <div
            className="absolute top-0 flex flex-col items-center -translate-x-1/2 pointer-events-none transition-all duration-200"
            style={{ left: `${minPct}%` }}
          >
            <span className="font-mono text-[11px] font-semibold text-ink tabular-nums leading-none mb-1 whitespace-nowrap">
              {minTempInclusive ? '≥' : '>'}
              {minTempC}°
            </span>
            <span className="w-[2px] h-6 bg-ink" />
          </div>
        )}

        {/* Upper marker */}
        {hasMax && !isInvalidOrder && (
          <div
            className="absolute top-0 flex flex-col items-center -translate-x-1/2 pointer-events-none transition-all duration-200"
            style={{ left: `${maxPct}%` }}
          >
            <span className="font-mono text-[11px] font-semibold text-amber tabular-nums leading-none mb-1 whitespace-nowrap">
              {maxTempInclusive ? '≤' : '<'}
              {maxTempC}°
            </span>
            <span className="w-[2px] h-6 bg-amber" />
          </div>
        )}

        {/* Clean non-crowded tick marks */}
        <div className="relative mt-2 h-4">
          {TICKS.map((tick) => {
            const pct = toPercent(tick);
            const hideOnNarrow = tick === -10 || tick === 10 || tick === 30 || tick === 50;
            return (
              <div
                key={tick}
                className="absolute top-0 flex flex-col items-center"
                style={{
                  left: `${pct}%`,
                  transform:
                    tick === SCALE_MIN
                      ? 'translateX(0%)'
                      : tick === SCALE_MAX
                        ? 'translateX(-100%)'
                        : 'translateX(-50%)',
                }}
              >
                <span className="block w-px h-1.5 bg-rule-strong" />
                <span
                  className={`mt-1 font-mono text-[10px] tabular-nums text-ink-muted whitespace-nowrap ${
                    hideOnNarrow ? 'hidden sm:inline' : ''
                  }`}
                >
                  {tick}°C
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Plain unboxed legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-ink-secondary">
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 bg-cobalt" aria-hidden="true" />
          {copy.thermalWithinRange}
        </span>
        {hasMax && (
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 bg-amber" aria-hidden="true" />
            {copy.thermalAboveLimit}
          </span>
        )}
        {hasMin && (
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 bg-amber/35" aria-hidden="true" />
            {copy.thermalBelowLimit}
          </span>
        )}
      </div>

      {!hasMin && doNotFreeze && (
        <p className="mt-2.5 text-xs text-ink-muted leading-relaxed">
          {copy.thermalFreezeSeparateNote}
        </p>
      )}
    </div>
  );
}
