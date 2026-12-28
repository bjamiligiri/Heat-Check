import { ArrowRight, CalendarRange, ClipboardCheck, RotateCcw, ScanLine } from 'lucide-react';
import type { Language } from '../types/label';
import type { TranslationCopy } from '../lib/i18n';
import { HeroThermalIllustration } from './HeroThermalIllustration';

interface HomeViewProps {
  lang: Language;
  hasActiveCheck: boolean;
  resumeLabel: string;
  onStartScan: () => void;
  onTryDemo: () => void;
  onResumeCheck: () => void;
  onResetCheck: () => void;
  copy: TranslationCopy;
}

export function HomeView({
  lang,
  hasActiveCheck,
  resumeLabel,
  onStartScan,
  onTryDemo,
  onResumeCheck,
  onResetCheck,
  copy,
}: HomeViewProps) {
  const steps = [
    {
      num: '01',
      icon: ScanLine,
      title: copy.howStep1Title,
      body: copy.howStep1Body,
    },
    {
      num: '02',
      icon: CalendarRange,
      title: copy.howStep2Title,
      body: copy.howStep2Body,
    },
    {
      num: '03',
      icon: ClipboardCheck,
      title: copy.howStep3Title,
      body: copy.howStep3Body,
    },
  ];

  return (
    <div className="hc-scan-backdrop">
      {/* Above-the-fold Hero */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-6 pb-10 sm:pt-12 sm:pb-14 lg:pt-16 lg:pb-16">
        <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] gap-7 lg:gap-12 items-center">
          {/* Copy + primary actions */}
          <div className="animate-hc-enter min-w-0">
            <h1 className="text-[30px] sm:text-[42px] lg:text-[50px] font-semibold tracking-tight text-ink leading-[1.09] [text-wrap:balance] max-w-xl">
              {copy.homeHeadline}
            </h1>

            <p className="mt-3.5 sm:mt-5 text-[15px] sm:text-[17px] text-ink-secondary leading-relaxed max-w-[54ch]">
              {copy.homeSubhead}
            </p>

            {/* Primary & demo actions — visible in first viewport on mobile & desktop */}
            <div className="mt-5 sm:mt-7 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={onStartScan}
                className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-cobalt px-6 py-3 text-sm sm:text-base font-semibold text-white hover:bg-cobalt-hover transition-colors whitespace-nowrap"
              >
                <span>{copy.homePrimaryCta}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onTryDemo}
                className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-rule-strong bg-surface px-6 py-3 text-sm sm:text-base font-semibold text-ink hover:border-ink transition-colors whitespace-nowrap"
              >
                {copy.homeDemoCta}
              </button>
            </div>

            <p className="mt-2.5 text-xs text-ink-muted leading-snug">
              {copy.homeDemoNote}
            </p>

            {/* Optional resume / intentional reset row when a check is already in progress */}
            {hasActiveCheck && (
              <div className="mt-4 pt-3.5 border-t border-rule flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
                <button
                  type="button"
                  onClick={onResumeCheck}
                  className="inline-flex min-h-[36px] items-center gap-1.5 font-semibold text-cobalt hover:underline"
                >
                  <span>{resumeLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onResetCheck}
                  className="inline-flex min-h-[36px] items-center gap-1.5 text-ink-muted hover:text-ink transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copy.homeNewCheckBtn}</span>
                </button>
              </div>
            )}

            {/* Compact unboxed credibility line */}
            <p className="mt-5 sm:mt-6 text-xs text-ink-muted leading-relaxed">
              {copy.homeCredibility}
            </p>
            <p className="mt-1.5 text-xs text-ink-secondary leading-relaxed">
              {copy.homePreventionNote}
            </p>
          </div>

          {/* Custom SVG/CSS hero visual */}
          <div className="animate-hc-enter-delay min-w-0 max-w-md mx-auto w-full lg:max-w-none">
            <HeroThermalIllustration lang={lang} />
          </div>
        </div>
      </section>

      {/* Concise 3-step How it works */}
      <section
        aria-labelledby="hc-how-title"
        className="border-t border-rule bg-surface"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <h2
            id="hc-how-title"
            className="text-xl sm:text-2xl font-semibold tracking-tight text-ink mb-6 sm:mb-8"
          >
            {copy.howTitle}
          </h2>

          <ol className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[repeat(3,minmax(0,1fr))] gap-6 md:gap-10">
            {steps.map((item) => {
              const Icon = item.icon;
              return (
                <li
                  key={item.num}
                  className="min-w-0 pt-4 md:pt-5 border-t border-rule flex flex-col gap-2"
                >
                  <div className="flex items-center gap-2.5 text-cobalt">
                    <span className="font-mono text-xs font-semibold tabular-nums text-ink-muted">
                      {item.num}
                    </span>
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold text-ink leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-sm text-ink-secondary leading-relaxed">
                    {item.body}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* About, why it matters, limitations & prototype attribution */}
      <section
        id="hc-about"
        aria-labelledby="hc-about-title"
        className="border-t border-rule bg-canvas scroll-mt-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] gap-8 md:gap-12">
            <div className="min-w-0 space-y-3">
              <h2
                id="hc-about-title"
                className="text-xl sm:text-2xl font-semibold tracking-tight text-ink"
              >
                {copy.aboutTitle}
              </h2>
              <p className="text-sm sm:text-[15px] text-ink leading-relaxed max-w-[62ch]">
                {copy.aboutCredit}
              </p>
              <p className="text-sm text-ink-secondary leading-relaxed max-w-[62ch]">
                {copy.aboutWhyMatters}
              </p>
            </div>

            <div className="min-w-0 space-y-2.5 md:pt-9">
              <h3 className="text-sm font-semibold text-ink">
                {copy.aboutLimitationsTitle}
              </h3>
              <p className="text-sm text-ink-secondary leading-relaxed max-w-[54ch]">
                {copy.aboutLimitationsBody}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
