import { useMemo, useState } from 'react';
import { formatTempDisplay, type EvaluatedHourlySample } from '../lib/exposureCalc';
import type { TranslationCopy } from '../lib/i18n';

interface ExposureChartProps {
  shelfDaySeries: EvaluatedHourlySample[];
  carDaySeries: EvaluatedHourlySample[];
  minTempC: number | null;
  minTempInclusive: boolean;
  maxTempC: number | null;
  maxTempInclusive: boolean;
  copy: TranslationCopy;
}

const CHART_W = 720;
const CHART_H = 290;
const PAD = { top: 26, right: 16, bottom: 38, left: 42 };
const PLOT_W = CHART_W - PAD.left - PAD.right;
const PLOT_H = CHART_H - PAD.top - PAD.bottom;

function buildSegmentedPath(
  samples: EvaluatedHourlySample[],
  xScale: (i: number) => number,
  yScale: (t: number) => number
): string {
  let d = '';
  let penDown = false;
  for (let i = 0; i < samples.length; i += 1) {
    const val = samples[i].modeledTempC;
    if (val === null || !Number.isFinite(val)) {
      penDown = false;
      continue;
    }
    d += `${penDown ? 'L' : 'M'} ${xScale(i).toFixed(1)} ${yScale(val).toFixed(1)} `;
    penDown = true;
  }
  return d.trim();
}

export function ExposureChart({
  shelfDaySeries,
  carDaySeries,
  minTempC,
  minTempInclusive,
  maxTempC,
  maxTempInclusive,
  copy,
}: ExposureChartProps) {
  const count = Math.max(shelfDaySeries.length, carDaySeries.length, 1);

  const defaultIdx = useMemo(() => {
    let best = 0;
    let bestTemp = -Infinity;
    for (let i = 0; i < carDaySeries.length; i += 1) {
      const t = carDaySeries[i].modeledTempC;
      if (t !== null && t > bestTemp) {
        bestTemp = t;
        best = i;
      }
    }
    return best;
  }, [carDaySeries]);

  const [hoveredIdx, setHoveredIdx] = useState<number>(defaultIdx);
  const safeIdx = Math.min(Math.max(0, hoveredIdx), count - 1);

  // Fixed baseline scale 0°C–60°C so visual comparisons remain consistent across days/cities
  const yBounds = useMemo(() => {
    const vals: number[] = [];
    shelfDaySeries.forEach((s) => s.modeledTempC !== null && vals.push(s.modeledTempC));
    carDaySeries.forEach((c) => c.modeledTempC !== null && vals.push(c.modeledTempC));
    if (minTempC !== null) vals.push(minTempC);
    if (maxTempC !== null) vals.push(maxTempC);

    const minVal = vals.length > 0 ? Math.min(...vals) : 0;
    const maxVal = vals.length > 0 ? Math.max(...vals) : 50;
    const yMin = minVal < 0 ? Math.floor(minVal / 10) * 10 : 0;
    const yMax = maxVal > 60 ? Math.ceil(maxVal / 10) * 10 : 60;
    return { yMin, yMax };
  }, [shelfDaySeries, carDaySeries, minTempC, maxTempC]);

  const xScale = (idx: number) =>
    count <= 1 ? PAD.left + PLOT_W / 2 : PAD.left + (idx / (count - 1)) * PLOT_W;
  const yScale = (temp: number) =>
    PAD.top + ((yBounds.yMax - temp) / (yBounds.yMax - yBounds.yMin)) * PLOT_H;

  const yTicks = useMemo(() => {
    const step = yBounds.yMax - yBounds.yMin > 70 ? 20 : 10;
    const ticks: number[] = [];
    for (let t = yBounds.yMin; t <= yBounds.yMax; t += step) {
      ticks.push(t);
    }
    return ticks;
  }, [yBounds]);

  const shelfPath = buildSegmentedPath(shelfDaySeries, xScale, yScale);
  const carPath = buildSegmentedPath(carDaySeries, xScale, yScale);

  const upperLimitY =
    maxTempC !== null && maxTempC >= yBounds.yMin && maxTempC <= yBounds.yMax
      ? yScale(maxTempC)
      : null;
  const lowerLimitY =
    minTempC !== null && minTempC >= yBounds.yMin && minTempC <= yBounds.yMax
      ? yScale(minTempC)
      : null;

  const activeShelf = shelfDaySeries[safeIdx];
  const activeCar = carDaySeries[safeIdx];
  const activeHourLabel = activeShelf
    ? `${String(activeShelf.hour).padStart(2, '0')}:00`
    : activeCar
      ? `${String(activeCar.hour).padStart(2, '0')}:00`
      : '—';

  const getDaySummary = (series: EvaluatedHourlySample[]) => {
    const hasCrossing = series.some((s) => s.isExcursion);
    const hasMissing = series.length === 0 || series.some((s) => s.isMissing || s.modeledTempC === null);
    let peak: number | null = null;
    for (const s of series) {
      if (s.modeledTempC !== null && (peak === null || s.modeledTempC > peak)) {
        peak = s.modeledTempC;
      }
    }
    const statusLabel = hasCrossing
      ? copy.chartDayCrossed
      : hasMissing
        ? copy.chartDayIncomplete
        : copy.chartDayWithin;
    return { statusLabel, peak, hasCrossing, hasMissing };
  };

  const shelfDayInfo = getDaySummary(shelfDaySeries);
  const carDayInfo = getDaySummary(carDaySeries);

  const chartBounds = { minTempC, minTempInclusive, maxTempC, maxTempInclusive };

  const xTickIndices = [0, 6, 12, 18, count - 1].filter(
    (v, i, arr) => v >= 0 && v < count && arr.indexOf(v) === i
  );

  const handlePointer = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * CHART_W;
    const ratio = (relX - PAD.left) / PLOT_W;
    const idx = Math.round(Math.max(0, Math.min(1, ratio)) * (count - 1));
    setHoveredIdx(idx);
  };

  return (
    <div className="w-full overflow-hidden">
      {/* Live interactive readout header strip */}
      <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] sm:grid-cols-[repeat(4,minmax(0,1fr))] gap-3 sm:gap-4 border-y border-rule py-3.5 mb-5 text-left">
        <div>
          <p className="text-[11px] sm:text-xs text-ink-muted">{copy.chartTimeLabel}</p>
          <p className="font-mono text-sm sm:text-base font-semibold text-ink tabular-nums mt-0.5">
            {activeHourLabel}
          </p>
        </div>
        <div>
          <p className="text-[11px] sm:text-xs text-cobalt font-medium">{copy.chartShelfLabel}</p>
          <p className="font-mono text-sm sm:text-base font-semibold text-ink tabular-nums mt-0.5">
            {activeShelf?.modeledTempC !== null && activeShelf?.modeledTempC !== undefined
              ? formatTempDisplay(activeShelf.modeledTempC, chartBounds)
              : copy.chartMissingLabel}
          </p>
        </div>
        <div>
          <p className="text-[11px] sm:text-xs text-amber font-medium">{copy.chartCarLabel}</p>
          <p className="font-mono text-sm sm:text-base font-semibold text-ink tabular-nums mt-0.5">
            {activeCar?.modeledTempC !== null && activeCar?.modeledTempC !== undefined
              ? formatTempDisplay(activeCar.modeledTempC, chartBounds)
              : copy.chartMissingLabel}
          </p>
        </div>
        <div>
          <p className="text-[11px] sm:text-xs text-ink-muted">{copy.chartOutdoorLabel}</p>
          <p className="font-mono text-sm sm:text-base font-semibold text-ink-secondary tabular-nums mt-0.5">
            {activeShelf?.outdoorTempC !== null && activeShelf?.outdoorTempC !== undefined
              ? formatTempDisplay(activeShelf.outdoorTempC, chartBounds)
              : copy.chartMissingLabel}
          </p>
        </div>
      </div>

      {/* Zero-overflow responsive SVG chart */}
      <div className="w-full">
        <svg
          viewBox={`0 0 ${CHART_W} ${CHART_H}`}
          className="block w-full h-auto select-none touch-none"
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          role="img"
          aria-label={copy.chartSectionTitle}
        >
          {/* Horizontal hairline grid */}
          {yTicks.map((tick) => {
            const y = yScale(tick);
            return (
              <g key={tick}>
                <line
                  x1={PAD.left}
                  y1={y}
                  x2={CHART_W - PAD.right}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeWidth="1"
                />
                <text
                  x={PAD.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#64748B] font-mono text-[11px] tabular-nums"
                >
                  {tick}°
                </text>
              </g>
            );
          })}

          {/* Shaded caution zone strictly above confirmed upper limit */}
          {upperLimitY !== null && (
            <rect
              x={PAD.left}
              y={PAD.top}
              width={PLOT_W}
              height={Math.max(0, upperLimitY - PAD.top)}
              fill="#FEF8EC"
              opacity="0.85"
            />
          )}

          {/* Shaded caution zone strictly below confirmed lower limit */}
          {lowerLimitY !== null && (
            <rect
              x={PAD.left}
              y={lowerLimitY}
              width={PLOT_W}
              height={Math.max(0, PAD.top + PLOT_H - lowerLimitY)}
              fill="#FEF8EC"
              opacity="0.65"
            />
          )}

          {/* Lower bound line */}
          {lowerLimitY !== null && minTempC !== null && (
            <g>
              <line
                x1={PAD.left}
                y1={lowerLimitY}
                x2={CHART_W - PAD.right}
                y2={lowerLimitY}
                stroke="#334155"
                strokeWidth="1.4"
                strokeDasharray="4 4"
              />
              <text
                x={CHART_W - PAD.right - 4}
                y={Math.min(PAD.top + PLOT_H - 6, lowerLimitY + 14)}
                textAnchor="end"
                className="fill-[#334155] font-mono text-[11px] font-medium tabular-nums"
              >
                {`${copy.chartLegendLowerLimit} ${minTempInclusive ? '≥' : '>'}${minTempC}°C`}
              </text>
            </g>
          )}

          {/* Upper bound line */}
          {upperLimitY !== null && maxTempC !== null && (
            <g>
              <line
                x1={PAD.left}
                y1={upperLimitY}
                x2={CHART_W - PAD.right}
                y2={upperLimitY}
                stroke="#B45309"
                strokeWidth="1.6"
                strokeDasharray="6 4"
              />
              <text
                x={PAD.left + 6}
                y={Math.max(PAD.top + 13, upperLimitY - 6)}
                className="fill-[#B45309] font-mono text-[11px] font-semibold tabular-nums"
              >
                {`${copy.chartLegendLimit} ${maxTempInclusive ? '≤' : '<'}${maxTempC}°C`}
              </text>
            </g>
          )}

          {/* Bedroom shelf line */}
          {shelfPath && (
            <path
              d={shelfPath}
              fill="none"
              stroke="#1D4ED8"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {/* Parked car line */}
          {carPath && (
            <path
              d={carPath}
              fill="none"
              stroke="#D97706"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {/* Sparse non-crowded X-axis labels */}
          {xTickIndices.map((idx) => {
            const sample = shelfDaySeries[idx] ?? carDaySeries[idx];
            const label = sample ? `${String(sample.hour).padStart(2, '0')}:00` : '';
            return (
              <g key={idx}>
                <line
                  x1={xScale(idx)}
                  y1={PAD.top + PLOT_H}
                  x2={xScale(idx)}
                  y2={PAD.top + PLOT_H + 5}
                  stroke="#CBD5E1"
                  strokeWidth="1"
                />
                <text
                  x={xScale(idx)}
                  y={PAD.top + PLOT_H + 22}
                  textAnchor={idx === 0 ? 'start' : idx === count - 1 ? 'end' : 'middle'}
                  className="fill-[#64748B] font-mono text-[11px] tabular-nums"
                >
                  {label}
                </text>
              </g>
            );
          })}

          {/* Crosshair */}
          <line
            x1={xScale(safeIdx)}
            y1={PAD.top}
            x2={xScale(safeIdx)}
            y2={PAD.top + PLOT_H}
            stroke="#0F1E36"
            strokeWidth="1"
            strokeOpacity="0.28"
          />

          {/* Active points */}
          {activeShelf?.modeledTempC !== null && activeShelf?.modeledTempC !== undefined && (
            <circle
              cx={xScale(safeIdx)}
              cy={yScale(activeShelf.modeledTempC)}
              r="5"
              fill="#1D4ED8"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
          )}
          {activeCar?.modeledTempC !== null && activeCar?.modeledTempC !== undefined && (
            <circle
              cx={xScale(safeIdx)}
              cy={yScale(activeCar.modeledTempC)}
              r="5"
              fill="#D97706"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
          )}
        </svg>
      </div>

      {/* Legend + day contrast strip */}
      <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-ink-secondary border-t border-rule pt-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          <span className="inline-flex items-center gap-2">
            <span className="inline-block w-4 h-[2.5px] bg-cobalt" aria-hidden="true" />
            {copy.chartLegendShelf}
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="inline-block w-4 h-[2.5px] bg-amber" aria-hidden="true" />
            {copy.chartLegendCar}
          </span>
        </div>

        {(minTempC !== null || maxTempC !== null) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] tabular-nums">
            <span className="text-cobalt font-medium">
              {copy.chartShelfLabel}: {shelfDayInfo.statusLabel}
              {shelfDayInfo.peak !== null ? ` · ${formatTempDisplay(shelfDayInfo.peak, chartBounds)}` : ''}
            </span>
            <span className="text-amber font-medium">
              {copy.chartCarLabel}: {carDayInfo.statusLabel}
              {carDayInfo.peak !== null ? ` · ${formatTempDisplay(carDayInfo.peak, chartBounds)}` : ''}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
