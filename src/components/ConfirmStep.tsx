import { useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, Maximize2, X, AlertCircle } from 'lucide-react';
import type { ExtractedLabel, LabelPhoto } from '../types/label';
import type { TranslationCopy } from '../lib/i18n';
import { ThermalRangeBar } from './ThermalRangeBar';

interface ConfirmStepProps {
  photos: LabelPhoto[];
  draft: ExtractedLabel;
  editedFields: Set<string>;
  onUpdateField: <K extends keyof ExtractedLabel>(field: K, value: ExtractedLabel[K]) => void;
  onBackToScan: () => void;
  onConfirm: () => void;
  copy: TranslationCopy;
}

export function ConfirmStep({
  photos,
  draft,
  editedFields,
  onUpdateField,
  onBackToScan,
  onConfirm,
  copy,
}: ConfirmStepProps) {
  const [zoomedPhoto, setZoomedPhoto] = useState<LabelPhoto | null>(null);
  const [tempError, setTempError] = useState<string | null>(null);

  const parseTempInput = (raw: string): number | null => {
    const trimmed = raw.trim();
    if (trimmed === '') return null;
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) return null;
    return Math.round(parsed * 10) / 10;
  };

  const handleConfirmClick = () => {
    const { minTempC, maxTempC } = draft;
    if (
      (minTempC !== null && (minTempC < -40 || minTempC > 80)) ||
      (maxTempC !== null && (maxTempC < -40 || maxTempC > 80))
    ) {
      setTempError(copy.validationTempRange);
      return;
    }
    if (minTempC !== null && maxTempC !== null && minTempC > maxTempC) {
      setTempError(copy.validationMinMax);
      return;
    }
    setTempError(null);
    onConfirm();
  };

  const sourceText =
    draft.sourceMode === 'live_gemini' ? copy.sourceLiveGemini : copy.sourceSamplePreset;

  const combinedQualitativeWarnings = Array.from(
    new Set([
      ...draft.qualitativeWarnings,
      ...(draft.doNotFreeze === true &&
      !draft.qualitativeWarnings.some((w) => /freeze/i.test(w))
        ? ['Do not freeze']
        : []),
      ...(draft.doNotRefrigerate === true &&
      !draft.qualitativeWarnings.some((w) => /refrigerat/i.test(w))
        ? ['Do not refrigerate']
        : []),
    ])
  );

  return (
    <section className="animate-hc-enter mx-auto max-w-6xl px-3 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-12">
      {/* Header */}
      <div className="max-w-2xl mb-6 sm:mb-8">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs mb-2">
          <span className="text-cobalt font-medium">{copy.confirmKicker}</span>
          <span className="text-rule-strong" aria-hidden="true">·</span>
          <span
            className={
              draft.sourceMode === 'sample_preset' ? 'text-amber font-medium' : 'text-ink-muted'
            }
          >
            {sourceText}
          </span>
          {draft.isDemoPackaging && (
            <>
              <span className="text-rule-strong" aria-hidden="true">·</span>
              <span className="text-amber font-medium">{copy.sourceDemoBoxDetected}</span>
            </>
          )}
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink leading-[1.15] [text-wrap:balance]">
          {copy.confirmTitle}
        </h1>
        <p className="mt-2 text-sm text-ink-secondary leading-relaxed max-w-[62ch]">
          {copy.confirmSubtitle}
        </p>
      </div>

      {/* Main 2-column responsive layout */}
      <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,0.42fr)_minmax(0,1fr)] gap-5 sm:gap-6 items-start">
        {/* Left: Extraction evidence photos + uncertainties */}
        <aside className="min-w-0 w-full lg:sticky lg:top-6 flex flex-col gap-4">
          <div className="rounded-xl border border-rule bg-surface p-4 sm:p-5 hc-card min-w-0">
            <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-rule">
              <h2 className="text-sm font-semibold text-ink">{copy.referencePhotosTitle}</h2>
              <span className="font-mono text-xs text-ink-muted tabular-nums">
                {photos.length}
              </span>
            </div>

            {photos.length === 0 ? (
              <p className="mt-3 text-xs text-ink-muted leading-relaxed">
                {copy.noPhotosInPreset}
              </p>
            ) : (
              <div className="mt-3 grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2.5">
                {photos.map((photo) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setZoomedPhoto(photo)}
                    className="group relative aspect-[4/3] w-full min-w-0 overflow-hidden rounded-lg border border-rule bg-surface-subtle p-1"
                  >
                    <img
                      src={photo.previewUrl}
                      alt={photo.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain rounded-sm transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                    <span className="absolute bottom-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-md bg-surface/95 border border-rule text-ink">
                      <Maximize2 className="w-3 h-3" aria-hidden="true" />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Uncertainties always visible */}
          <div className="rounded-xl border border-rule bg-surface p-4 sm:p-5 min-w-0">
            <div className="flex items-center gap-2 pb-2.5 border-b border-rule">
              <AlertCircle className="w-4 h-4 text-amber shrink-0" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-ink">{copy.uncertaintiesTitle}</h2>
            </div>
            {draft.uncertainties.length === 0 ? (
              <p className="mt-3 text-xs text-ink-muted">{copy.noUncertainties}</p>
            ) : (
              <ul className="mt-3 space-y-2 text-xs text-ink-secondary leading-relaxed">
                {draft.uncertainties.map((note, idx) => (
                  <li key={`${idx}-${note.slice(0, 12)}`} className="flex items-start gap-2 min-w-0">
                    <span className="font-mono text-[11px] text-amber mt-0.5 tabular-nums shrink-0">
                      0{idx + 1}
                    </span>
                    <span className="min-w-0 break-words">{note}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>

        {/* Right: Elegant editable medicine-label card */}
        <div className="min-w-0 w-full flex flex-col gap-5">
          <div className="rounded-xl border border-rule bg-surface hc-card overflow-hidden min-w-0">
            {/* Verbatim evidence quote banner */}
            <div className="bg-surface-subtle/75 px-4 sm:px-6 py-4 border-b border-rule">
              <p className="font-mono text-[11px] text-ink-muted mb-1.5">
                {copy.printedQuoteLabel}
              </p>
              <p className="font-mono text-sm sm:text-base text-ink leading-relaxed break-words">
                {draft.printedStorageInstructions
                  ? `“${draft.printedStorageInstructions}”`
                  : copy.unknownText}
              </p>
            </div>

            <div className="divide-y divide-rule">
              {/* Product Name + Printed Expiry compact row */}
              <div className="p-4 sm:p-6 grid grid-cols-[minmax(0,1fr)] sm:grid-cols-[minmax(0,1.45fr)_minmax(0,0.85fr)] gap-4">
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label htmlFor="hc-product-name" className="text-sm font-semibold text-ink truncate">
                      {copy.productNameLabel}
                      {editedFields.has('productName') && (
                        <span className="ml-1.5 font-mono text-[11px] font-normal text-cobalt">
                          · {copy.editedLabel}
                        </span>
                      )}
                    </label>
                    <button
                      type="button"
                      onClick={() => onUpdateField('productName', null)}
                      className="text-xs font-medium text-ink-muted hover:text-ink underline underline-offset-4 whitespace-nowrap shrink-0 min-h-[32px]"
                    >
                      {copy.markUnknown}
                    </button>
                  </div>
                  <input
                    id="hc-product-name"
                    type="text"
                    value={draft.productName ?? ''}
                    placeholder={copy.productNamePlaceholder}
                    onChange={(e) =>
                      onUpdateField(
                        'productName',
                        e.target.value.trim() === '' ? null : e.target.value
                      )
                    }
                    className="w-full min-h-[44px] rounded-lg border border-rule-strong bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-cobalt focus:outline-none"
                  />
                </div>

                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label htmlFor="hc-expiry-raw" className="text-sm font-semibold text-ink truncate">
                      {copy.expiryRawLabel}
                    </label>
                    <button
                      type="button"
                      onClick={() => onUpdateField('expiryRaw', null)}
                      className="text-xs font-medium text-ink-muted hover:text-ink underline underline-offset-4 whitespace-nowrap shrink-0 min-h-[32px]"
                    >
                      {copy.markUnknown}
                    </button>
                  </div>
                  <input
                    id="hc-expiry-raw"
                    type="text"
                    value={draft.expiryRaw ?? ''}
                    placeholder={copy.unknownText}
                    onChange={(e) =>
                      onUpdateField(
                        'expiryRaw',
                        e.target.value.trim() === '' ? null : e.target.value
                      )
                    }
                    className="w-full min-h-[44px] rounded-lg border border-rule-strong bg-canvas px-3 py-2 font-mono text-sm tabular-nums text-ink placeholder:font-sans placeholder:text-ink-muted focus:border-cobalt focus:outline-none"
                  />
                </div>
              </div>

              {/* Numeric temperature bounds + inclusivity controls + live scale */}
              <div className="p-4 sm:p-6">
                <div className="grid grid-cols-[minmax(0,1fr)] sm:grid-cols-[repeat(2,minmax(0,1fr))] gap-5">
                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label htmlFor="hc-min-temp" className="text-sm font-semibold text-ink">
                        {copy.lowerLimitLabel}
                        {editedFields.has('minTempC') && (
                          <span className="ml-1.5 font-mono text-[11px] font-normal text-cobalt">
                            · {copy.editedLabel}
                          </span>
                        )}
                      </label>
                      <button
                        type="button"
                        onClick={() => onUpdateField('minTempC', null)}
                        className="text-xs font-medium text-ink-muted hover:text-ink underline underline-offset-4 whitespace-nowrap shrink-0 min-h-[32px]"
                      >
                        {copy.markUnknown}
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        id="hc-min-temp"
                        type="number"
                        step="0.5"
                        min="-40"
                        max="80"
                        value={draft.minTempC ?? ''}
                        placeholder={copy.unknownText}
                        onChange={(e) => {
                          setTempError(null);
                          onUpdateField('minTempC', parseTempInput(e.target.value));
                        }}
                        className="w-full min-h-[44px] rounded-lg border border-rule-strong bg-canvas px-3 pr-10 py-2 font-mono text-base tabular-nums text-ink placeholder:font-sans placeholder:text-sm placeholder:text-ink-muted focus:border-cobalt focus:outline-none"
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-ink-muted">
                        °C
                      </span>
                    </div>
                    {draft.minTempC !== null && (
                      <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label={copy.boundOperatorLabel}>
                        <button
                          type="button"
                          onClick={() => onUpdateField('minTempInclusive', true)}
                          className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-mono border transition-colors whitespace-nowrap ${
                            draft.minTempInclusive
                              ? 'border-cobalt bg-cobalt-soft text-cobalt font-semibold'
                              : 'border-rule bg-canvas text-ink-muted hover:text-ink'
                          }`}
                        >
                          {copy.boundInclusiveMin}
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateField('minTempInclusive', false)}
                          className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-mono border transition-colors whitespace-nowrap ${
                            !draft.minTempInclusive
                              ? 'border-cobalt bg-cobalt-soft text-cobalt font-semibold'
                              : 'border-rule bg-canvas text-ink-muted hover:text-ink'
                          }`}
                        >
                          {copy.boundExclusiveMin}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label htmlFor="hc-max-temp" className="text-sm font-semibold text-ink">
                        {copy.upperLimitLabel}
                        {editedFields.has('maxTempC') && (
                          <span className="ml-1.5 font-mono text-[11px] font-normal text-cobalt">
                            · {copy.editedLabel}
                          </span>
                        )}
                      </label>
                      <button
                        type="button"
                        onClick={() => onUpdateField('maxTempC', null)}
                        className="text-xs font-medium text-ink-muted hover:text-ink underline underline-offset-4 whitespace-nowrap shrink-0 min-h-[32px]"
                      >
                        {copy.markUnknown}
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        id="hc-max-temp"
                        type="number"
                        step="0.5"
                        min="-40"
                        max="80"
                        value={draft.maxTempC ?? ''}
                        placeholder={copy.unknownText}
                        onChange={(e) => {
                          setTempError(null);
                          onUpdateField('maxTempC', parseTempInput(e.target.value));
                        }}
                        className="w-full min-h-[44px] rounded-lg border border-rule-strong bg-canvas px-3 pr-10 py-2 font-mono text-base tabular-nums text-ink placeholder:font-sans placeholder:text-sm placeholder:text-ink-muted focus:border-cobalt focus:outline-none"
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-ink-muted">
                        °C
                      </span>
                    </div>
                    {draft.maxTempC !== null && (
                      <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label={copy.boundOperatorLabel}>
                        <button
                          type="button"
                          onClick={() => onUpdateField('maxTempInclusive', false)}
                          className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-mono border transition-colors whitespace-nowrap ${
                            !draft.maxTempInclusive
                              ? 'border-amber bg-amber-soft text-amber font-semibold'
                              : 'border-rule bg-canvas text-ink-muted hover:text-ink'
                          }`}
                        >
                          {copy.boundExclusiveMax}
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateField('maxTempInclusive', true)}
                          className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-mono border transition-colors whitespace-nowrap ${
                            draft.maxTempInclusive
                              ? 'border-cobalt bg-cobalt-soft text-cobalt font-semibold'
                              : 'border-rule bg-canvas text-ink-muted hover:text-ink'
                          }`}
                        >
                          {copy.boundInclusiveMax}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <p className="mt-3 text-xs text-ink-muted leading-relaxed">
                  {copy.boundStrictNote}
                </p>

                {tempError && (
                  <p role="alert" className="mt-2.5 text-xs font-medium text-danger">
                    {tempError}
                  </p>
                )}

                <div className="mt-5">
                  <ThermalRangeBar
                    minTempC={draft.minTempC}
                    minTempInclusive={draft.minTempInclusive}
                    maxTempC={draft.maxTempC}
                    maxTempInclusive={draft.maxTempInclusive}
                    doNotFreeze={draft.doNotFreeze}
                    copy={copy}
                  />
                </div>
              </div>

              {/* Qualitative handling warnings ALWAYS visible */}
              <div className="p-4 sm:px-6 sm:py-4 bg-amber-soft/35">
                <p className="text-xs font-semibold text-ink">{copy.qualitativeWarningsTitle}</p>
                <p className="mt-0.5 text-[11px] text-ink-muted leading-relaxed">
                  {copy.qualitativeWarningsNote}
                </p>
                {combinedQualitativeWarnings.length === 0 ? (
                  <p className="mt-2 text-xs text-ink-secondary">{copy.noQualitativeWarnings}</p>
                ) : (
                  <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono font-medium text-ink">
                    {combinedQualitativeWarnings.map((warning) => (
                      <li key={warning} className="break-words">
                        · {warning}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Secondary details grouped cleanly to avoid excessive scrolling */}
              <details className="group bg-canvas">
                <summary className="list-none flex items-center justify-between gap-2 px-4 sm:px-6 py-4 text-sm font-medium text-ink-secondary hover:text-ink min-h-[48px]">
                  <span>
                    {copy.storageInstructionsLabel} · {copy.expiryNormalizedLabel} ·{' '}
                    {copy.handlingFlagsLabel}
                  </span>
                  <ChevronDown
                    className="w-4 h-4 shrink-0 transition-transform duration-200 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <div className="px-4 sm:px-6 pb-5 pt-2 space-y-5 border-t border-rule/70">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label htmlFor="hc-storage-text" className="text-xs font-semibold text-ink">
                        {copy.storageInstructionsLabel}
                      </label>
                      <button
                        type="button"
                        onClick={() => onUpdateField('printedStorageInstructions', null)}
                        className="text-xs font-medium text-ink-muted hover:text-ink underline underline-offset-4 whitespace-nowrap min-h-[30px]"
                      >
                        {copy.markUnknown}
                      </button>
                    </div>
                    <textarea
                      id="hc-storage-text"
                      rows={3}
                      value={draft.printedStorageInstructions ?? ''}
                      placeholder={copy.storageInstructionsPlaceholder}
                      onChange={(e) =>
                        onUpdateField(
                          'printedStorageInstructions',
                          e.target.value.trim() === '' ? null : e.target.value
                        )
                      }
                      className="w-full rounded-lg border border-rule-strong bg-canvas px-3 py-2 font-mono text-xs sm:text-sm text-ink leading-relaxed focus:border-cobalt focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label htmlFor="hc-expiry-norm" className="text-xs font-semibold text-ink">
                        {copy.expiryNormalizedLabel}
                      </label>
                      <span className="font-mono text-[11px] text-ink-muted">
                        {copy.expiryNormalizedHint}
                      </span>
                    </div>
                    <input
                      id="hc-expiry-norm"
                      type="text"
                      value={draft.expiryNormalized ?? ''}
                      placeholder={copy.unknownText}
                      onChange={(e) =>
                        onUpdateField(
                          'expiryNormalized',
                          e.target.value.trim() === '' ? null : e.target.value
                        )
                      }
                      className="w-full sm:max-w-xs min-h-[42px] rounded-lg border border-rule-strong bg-canvas px-3 py-2 font-mono text-sm tabular-nums text-ink focus:border-cobalt focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-[minmax(0,1fr)] sm:grid-cols-[repeat(2,minmax(0,1fr))] gap-4">
                    {(
                      [
                        { field: 'doNotFreeze', label: copy.flagDoNotFreeze },
                        { field: 'doNotRefrigerate', label: copy.flagDoNotRefrigerate },
                      ] as const
                    ).map(({ field, label }) => {
                      const val = draft[field];
                      return (
                        <div key={field} className="flex flex-col gap-1.5">
                          <span className="text-xs font-semibold text-ink">{label}</span>
                          <div className="inline-flex rounded-lg border border-rule-strong bg-surface p-0.5 self-start flex-wrap">
                            {(
                              [
                                { state: null, text: copy.flagNotStated },
                                { state: true, text: copy.flagYes },
                                { state: false, text: copy.flagNo },
                              ] as const
                            ).map((option) => {
                              const selected = val === option.state;
                              return (
                                <button
                                  key={String(option.state)}
                                  type="button"
                                  onClick={() => onUpdateField(field, option.state)}
                                  className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                                    selected
                                      ? 'bg-canvas text-ink border border-rule-strong'
                                      : 'text-ink-muted hover:text-ink border border-transparent'
                                  }`}
                                >
                                  {option.text}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </details>
            </div>
          </div>

          {/* Action bar */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
            <button
              type="button"
              onClick={onBackToScan}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-rule-strong bg-surface px-5 py-2.5 text-sm font-medium text-ink hover:border-ink transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              {copy.backToScan}
            </button>

            <button
              type="button"
              onClick={handleConfirmClick}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-cobalt px-6 py-2.5 text-sm font-semibold text-white hover:bg-cobalt-hover active:scale-[0.99] transition-colors whitespace-nowrap"
            >
              {copy.confirmCta}
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Lightbox photo zoom */}
      {zoomedPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={zoomedPhoto.name}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/80 p-4 animate-hc-fade"
          onClick={() => setZoomedPhoto(null)}
        >
          <div
            className="relative max-w-2xl w-full rounded-xl bg-surface border border-rule p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 pb-2.5 px-1">
              <p className="text-xs font-medium text-ink truncate">{zoomedPhoto.name}</p>
              <button
                type="button"
                onClick={() => setZoomedPhoto(null)}
                aria-label="Close"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-ink-secondary hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={zoomedPhoto.previewUrl}
              alt={zoomedPhoto.name}
              referrerPolicy="no-referrer"
              className="w-full max-h-[78vh] object-contain rounded-lg bg-surface-subtle"
            />
          </div>
        </div>
      )}
    </section>
  );
}
