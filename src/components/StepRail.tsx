import type { StepId } from '../types/label';
import type { TranslationCopy } from '../lib/i18n';

interface StepRailProps {
  currentStep: StepId;
  canOpenConfirm: boolean;
  canOpenExposure: boolean;
  onSelectStep: (step: StepId) => void;
  copy: TranslationCopy;
}

const STEPS: Array<{ id: StepId; num: string }> = [
  { id: 'scan', num: '01' },
  { id: 'confirm', num: '02' },
  { id: 'exposure', num: '03' },
];

export function StepRail({
  currentStep,
  canOpenConfirm,
  canOpenExposure,
  onSelectStep,
  copy,
}: StepRailProps) {
  const labels: Record<StepId, string> = {
    scan: copy.stepScan,
    confirm: copy.stepConfirm,
    exposure: copy.stepExposure,
  };

  const activeIdx = STEPS.findIndex((s) => s.id === currentStep);

  return (
    <nav aria-label="Progress" className="border-b border-rule bg-surface/90">
      <div className="mx-auto max-w-6xl px-3 sm:px-6 lg:px-8">
        <ol className="grid grid-cols-[repeat(3,minmax(0,1fr))] sm:flex sm:items-stretch gap-1 sm:gap-6">
          {STEPS.map((step, idx) => {
            const isActive = step.id === currentStep;
            const isComplete = idx < activeIdx;
            const isEnabled =
              step.id === 'scan' ||
              (step.id === 'confirm' && canOpenConfirm) ||
              (step.id === 'exposure' && canOpenExposure);

            return (
              <li key={step.id} className="flex items-center min-w-0">
                <button
                  type="button"
                  disabled={!isEnabled}
                  onClick={() => isEnabled && onSelectStep(step.id)}
                  aria-current={isActive ? 'step' : undefined}
                  className={`relative flex min-h-[46px] w-full sm:w-auto items-center justify-center sm:justify-start gap-1.5 sm:gap-2 px-1 sm:pr-5 text-left transition-colors duration-150 whitespace-nowrap min-w-0 ${
                    isActive
                      ? 'text-ink font-semibold'
                      : isComplete
                        ? 'text-cobalt hover:text-cobalt-hover font-medium'
                        : isEnabled
                          ? 'text-ink-secondary hover:text-ink font-medium'
                          : 'text-ink-muted/70 cursor-not-allowed'
                  }`}
                >
                  <span
                    className={`font-mono text-[11px] tabular-nums shrink-0 ${
                      isActive
                        ? 'text-cobalt font-semibold'
                        : isComplete
                          ? 'text-cobalt'
                          : 'text-ink-muted'
                    }`}
                  >
                    {step.num}
                  </span>
                  <span className="text-xs sm:text-sm truncate">{labels[step.id]}</span>
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-0 left-0 right-0 sm:right-5 h-[2px] origin-left transition-transform duration-200 ${
                      isActive
                        ? 'bg-cobalt scale-x-100'
                        : isComplete
                          ? 'bg-cobalt/35 scale-x-100'
                          : 'bg-transparent scale-x-0'
                    }`}
                  />
                </button>
                {idx < STEPS.length - 1 && (
                  <span aria-hidden="true" className="hidden sm:block h-px w-8 bg-rule shrink-0" />
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
