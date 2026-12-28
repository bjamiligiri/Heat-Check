import type { BoundConfig, DailySummary, DayStatus } from '../lib/exposureCalc';
import { formatShortDate, formatTempDisplay } from '../lib/exposureCalc';
import type { Language } from '../types/label';

interface DailyStripProps {
  daily: DailySummary;
  bounds?: BoundConfig;
  lang: Language;
  selectedDate?: string;
  onSelectDate?: (date: string) => void;
}

const STATUS_SWATCH: Record<DayStatus, string> = {
  outside: 'bg-[#C26605] text-white border-[#B45309]',
  within: 'bg-[#CBD5E1] text-[#0F1E36] border-[#94A3B8]',
  unknown: 'bg-[#F8FAFC] text-[#64748B] border-dashed border-[#94A3B8]',
};

const BAR_COLOR: Record<DayStatus, string> = {
  outside: 'bg-[#C26605]',
  within: 'bg-[#94A3B8]',
  unknown: 'bg-[#E2E8F0]',
};

/**
 * Compact day-by-day strip for <= 31 days, or monthly grouped summary bars
 * for longer periods (90/180/365 days). Never uses green safety colors.
 */
export function DailyStrip({ daily, bounds, lang, selectedDate, onSelectDate }: DailyStripProps) {
  if (daily.totalDays === 0) return null;

  const labels =
    lang === 'hi'
      ? {
          outside: 'सीमा से बाहर',
          within: 'सीमा के भीतर',
          unknown: 'अज्ञात',
          daySuffix: 'दिन',
          incompleteNote: 'अधूरा डेटा',
        }
      : {
          outside: 'Outside',
          within: 'Within',
          unknown: 'Unknown',
          daySuffix: 'd',
          incompleteNote: 'incomplete',
        };

  return (
    <div className="space-y-2.5">
      {/* Compact count legend — sums strictly to totalDays */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-secondary font-mono tabular-nums">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-[3px] bg-[#C26605]" aria-hidden="true" />
          <span className="font-sans">{labels.outside}:</span>
          <strong className="text-ink font-semibold">{daily.outsideDays}</strong>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-[3px] bg-[#94A3B8]" aria-hidden="true" />
          <span className="font-sans">{labels.within}:</span>
          <strong className="text-ink font-semibold">{daily.withinDays}</strong>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-[3px] border border-dashed border-[#64748B] bg-white"
            aria-hidden="true"
          />
          <span className="font-sans">{labels.unknown}:</span>
          <strong className="text-ink font-semibold">{daily.unknownDays}</strong>
        </span>
      </div>

      {/* Individual day tiles for <= 31 days */}
      {daily.totalDays <= 31 ? (
        <div
          className={
            daily.totalDays <= 7
              ? 'grid grid-cols-[repeat(7,minmax(0,1fr))] gap-1.5'
              : 'grid grid-cols-[repeat(7,minmax(0,1fr))] sm:grid-cols-[repeat(10,minmax(0,1fr))] gap-1.5'
          }
          role="list"
          aria-label={lang === 'hi' ? 'दैनिक स्थिति पट्टी' : 'Daily status strip'}
        >
          {daily.days.map((d) => {
            const dayNum = Number(d.date.slice(8, 10));
            const statusText =
              d.status === 'outside'
                ? labels.outside
                : d.status === 'within'
                  ? labels.within
                  : labels.unknown;
            const titleText = `${formatShortDate(d.date)}: ${statusText}${
              d.peakTempC !== null ? ` · ${formatTempDisplay(d.peakTempC, bounds)}` : ''
            }${d.hasMissingSamples ? ` (${labels.incompleteNote})` : ''}`;
            const isSelected = selectedDate === d.date;

            return (
              <button
                key={d.date}
                type="button"
                role="listitem"
                onClick={() => onSelectDate?.(d.date)}
                title={titleText}
                aria-label={titleText}
                className={`relative flex flex-col items-center justify-center rounded-lg border min-h-[40px] px-0.5 py-1 transition-transform active:scale-95 ${
                  STATUS_SWATCH[d.status]
                } ${isSelected ? 'ring-2 ring-cobalt ring-offset-1' : ''}`}
              >
                <span className="font-mono text-[11px] font-semibold tabular-nums leading-none">
                  {dayNum}
                </span>
                {daily.totalDays <= 7 && (
                  <span className="font-mono text-[9px] leading-none mt-0.5 opacity-90">
                    {d.date.slice(5, 7)}/{d.date.slice(8, 10)}
                  </span>
                )}
                {d.hasMissingSamples && (
                  <span
                    className="absolute top-0.5 right-0.5 h-1.5 w-1.5 rounded-full bg-ink/60"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      ) : (
        /* Grouped monthly summary bars for longer periods (90/180/365 days) */
        <div
          className="space-y-2"
          role="list"
          aria-label={lang === 'hi' ? 'मासिक सारांश पट्टी' : 'Monthly summary strip'}
        >
          {daily.monthlyGroups.map((m) => {
            const outW = (m.outsideDays / m.totalDays) * 100;
            const inW = (m.withinDays / m.totalDays) * 100;
            const unW = (m.unknownDays / m.totalDays) * 100;
            return (
              <div
                key={m.monthKey}
                role="listitem"
                className="grid grid-cols-[54px_minmax(0,1fr)_auto] items-center gap-2.5 text-xs"
              >
                <span className="font-mono text-[11px] font-semibold text-ink tabular-nums">
                  {m.label}
                </span>
                <div
                  className="flex h-3 w-full overflow-hidden rounded-full bg-[#F1F5F9] border border-rule"
                  aria-hidden="true"
                >
                  {m.outsideDays > 0 && (
                    <div className={`h-full ${BAR_COLOR.outside}`} style={{ width: `${outW}%` }} />
                  )}
                  {m.withinDays > 0 && (
                    <div className={`h-full ${BAR_COLOR.within}`} style={{ width: `${inW}%` }} />
                  )}
                  {m.unknownDays > 0 && (
                    <div className={`h-full ${BAR_COLOR.unknown}`} style={{ width: `${unW}%` }} />
                  )}
                </div>
                <span className="font-mono text-[11px] text-ink-secondary tabular-nums whitespace-nowrap">
                  {m.outsideDays}/{m.totalDays}
                  {labels.daySuffix}
                  {m.unknownDays > 0 ? ` · ${m.unknownDays}?` : ''}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
