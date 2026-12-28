import { useRef, useState } from 'react';
import {
  Camera,
  Upload,
  Trash2,
  ArrowRight,
  RotateCcw,
  ImagePlus,
  FlaskConical,
  ShieldCheck,
} from 'lucide-react';
import type { ApiErrorInfo, LabelPhoto, Language } from '../types/label';
import type { TranslationCopy } from '../lib/i18n';
import { formatBytes } from '../lib/imageUtils';

interface ScanStepProps {
  photos: LabelPhoto[];
  maxPhotos: number;
  lang: Language;
  isExtracting: boolean;
  extractionElapsedSec: number;
  cancelledNotice: boolean;
  isLoadingSamples: boolean;
  localError: string | null;
  apiError: ApiErrorInfo | null;
  onAddFiles: (files: FileList | File[], source: 'upload' | 'camera') => void;
  onRemovePhoto: (id: string) => void;
  onClearTray: () => void;
  onExtract: () => void;
  onCancelExtract: () => void;
  onLoadSamplePhotos: () => void;
  onOpenSamplePreset: () => void;
  copy: TranslationCopy;
}

function PackageScanGuide({ lang }: { lang: Language }) {
  const tips =
    lang === 'hi'
      ? ['नाम और मात्रा', 'भंडारण निर्देश', 'एक्सपायरी तारीख़']
      : ['Front name & strength', 'Storage instructions', 'Expiry date panel'];

  return (
    <div className="rounded-xl border border-rule bg-surface/90 p-3.5 sm:p-4 flex items-center gap-3.5 sm:gap-4 min-w-0">
      <svg
        viewBox="0 0 88 68"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-16 h-12 sm:w-[82px] sm:h-[62px] shrink-0"
        aria-hidden="true"
      >
        {/* Corner viewfinder brackets */}
        <path d="M2 14V6a4 4 0 0 1 4-4h8" stroke="#1D4ED8" strokeWidth="2" strokeLinecap="round" />
        <path d="M86 14V6a4 4 0 0 0-4-4h-8" stroke="#1D4ED8" strokeWidth="2" strokeLinecap="round" />
        <path d="M2 54v8a4 4 0 0 0 4 4h8" stroke="#1D4ED8" strokeWidth="2" strokeLinecap="round" />
        <path d="M86 54v8a4 4 0 0 1-4 4h-8" stroke="#1D4ED8" strokeWidth="2" strokeLinecap="round" />
        {/* Stylized medicine carton */}
        <rect x="20" y="10" width="48" height="48" rx="4" fill="#FFFFFF" stroke="#0F1E36" strokeWidth="1.4" />
        <rect x="20" y="42" width="48" height="16" rx="0" fill="#EEF4FF" />
        <line x1="20" y1="42" x2="68" y2="42" stroke="#1D4ED8" strokeWidth="1.2" />
        {/* Text lines */}
        <rect x="28" y="18" width="24" height="3.5" rx="1.5" fill="#0F1E36" />
        <rect x="28" y="25" width="30" height="2.2" rx="1" fill="#94A3B8" />
        <rect x="28" y="30" width="20" height="2.2" rx="1" fill="#94A3B8" />
        {/* Amber temperature threshold marker */}
        <rect x="28" y="47" width="18" height="3" rx="1.5" fill="#C26605" />
        <rect x="52" y="47" width="10" height="3" rx="1.5" fill="#1D4ED8" />
      </svg>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-ink">
          {lang === 'hi' ? 'साफ़ फ़ोटो गाइड' : 'Label scan guide'}
        </p>
        <p className="mt-1 text-[11px] sm:text-xs text-ink-secondary leading-snug">
          {tips.join(' · ')}
        </p>
      </div>
    </div>
  );
}

export function ScanStep({
  photos,
  maxPhotos,
  lang,
  isExtracting,
  extractionElapsedSec,
  cancelledNotice,
  isLoadingSamples,
  localError,
  apiError,
  onAddFiles,
  onRemovePhoto,
  onClearTray,
  onExtract,
  onCancelExtract,
  onLoadSamplePhotos,
  onOpenSamplePreset,
  copy,
}: ScanStepProps) {
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const slotsRemaining = Math.max(0, maxPhotos - photos.length);
  const traySlots = Array.from({ length: maxPhotos }, (_, i) => photos[i] ?? null);

  const sourceLabel = (source: LabelPhoto['source']) => {
    if (source === 'camera') return copy.photoSourceCamera;
    if (source === 'sample') return copy.photoSourceSample;
    return copy.photoSourceUpload;
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (isExtracting || slotsRemaining === 0) return;
    if (e.dataTransfer.files?.length) {
      onAddFiles(e.dataTransfer.files, 'upload');
    }
  };

  return (
    <section className="hc-scan-backdrop animate-hc-enter">
      <div className="mx-auto max-w-6xl px-3 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-12">
        {/* Compact above-the-fold header row */}
        <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] gap-5 lg:gap-8 items-end mb-6 sm:mb-8">
          <div className="min-w-0">
            <p className="font-mono text-xs text-cobalt font-medium tracking-wide mb-2">
              {copy.scanKicker}
            </p>
            <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-ink leading-[1.12] [text-wrap:balance]">
              {copy.scanTitle}
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-ink-secondary leading-relaxed max-w-[60ch]">
              {copy.scanSubtitle}
            </p>

            {/* Primary above-the-fold quick actions: Camera / Upload / Try Demo */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={isExtracting || slotsRemaining === 0}
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-navy-surface transition-colors disabled:opacity-45 whitespace-nowrap"
              >
                <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
                {copy.takePhoto}
              </button>

              <button
                type="button"
                disabled={isExtracting || slotsRemaining === 0}
                onClick={() => uploadInputRef.current?.click()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-rule-strong bg-surface px-4 py-2 text-sm font-semibold text-ink hover:border-cobalt hover:text-cobalt transition-colors disabled:opacity-45 whitespace-nowrap"
              >
                <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                {copy.uploadPhoto}
              </button>

              <button
                type="button"
                disabled={isExtracting || isLoadingSamples}
                onClick={onLoadSamplePhotos}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-amber/35 bg-amber-soft px-3.5 py-2 text-sm font-semibold text-amber hover:border-amber transition-colors disabled:opacity-45 whitespace-nowrap"
              >
                <FlaskConical className="w-4 h-4 shrink-0" aria-hidden="true" />
                {isLoadingSamples ? '…' : lang === 'hi' ? 'डेमो आज़माएँ' : 'Try Demo'}
              </button>
            </div>
          </div>

          <div className="min-w-0">
            <PackageScanGuide lang={lang} />
          </div>
        </div>

        {/* Hidden file inputs */}
        <input
          ref={uploadInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) {
              onAddFiles(e.target.files, 'upload');
              e.target.value = '';
            }
          }}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) {
              onAddFiles(e.target.files, 'camera');
              e.target.value = '';
            }
          }}
        />

        {/* Main 2-column responsive layout with strict minmax(0, 1fr) tracks */}
        <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-5 sm:gap-6 items-start">
          {/* Left: Root-cause fixed 4-photo tray */}
          <div
            className={`min-w-0 w-full rounded-xl border bg-surface p-3.5 sm:p-5 hc-card transition-colors duration-150 ${
              isDragging ? 'border-cobalt bg-cobalt-soft/40' : 'border-rule'
            }`}
            onDragOver={(e) => {
              e.preventDefault();
              if (!isExtracting && slotsRemaining > 0) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-rule min-w-0">
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-semibold text-ink">{copy.trayLabel}</h2>
                <p className="text-xs text-ink-muted mt-0.5 leading-snug">{copy.trayHint}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-xs font-semibold text-ink tabular-nums">
                  {photos.length} / {maxPhotos}
                </span>
                {photos.length > 0 && !isExtracting && (
                  <button
                    type="button"
                    onClick={onClearTray}
                    className="text-xs font-medium text-ink-muted hover:text-danger transition-colors min-h-[36px] px-1 whitespace-nowrap"
                  >
                    {copy.clearTray}
                  </button>
                )}
              </div>
            </div>

            {/*
              Root-cause fix:
              - Explicit minmax(0, 1fr) tracks prevent long filenames or buttons from expanding column widths
              - 1 col below 400px, 2 equal cols at >= 400px
              - min-w-0 w-full on every child
              - No fixed min-width / conflicting aspect+min-height stretching
              - object-contain shows full medicine carton label without cropping or distortion
            */}
            <div className="mt-4 grid grid-cols-[minmax(0,1fr)] min-[400px]:grid-cols-[repeat(2,minmax(0,1fr))] gap-3">
              {traySlots.map((photo, index) => {
                if (photo) {
                  return (
                    <div
                      key={photo.id}
                      className="group min-w-0 w-full flex flex-col rounded-lg border border-rule bg-surface-subtle/50 overflow-hidden animate-hc-fade"
                    >
                      <div className="aspect-[4/3] w-full bg-surface-subtle p-1.5 flex items-center justify-center overflow-hidden">
                        <img
                          src={photo.previewUrl}
                          alt={photo.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-contain rounded-sm transition-transform duration-300 group-hover:scale-[1.02]"
                        />
                      </div>
                      <div className="flex items-center gap-2 px-2.5 py-2 bg-surface border-t border-rule min-w-0">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-ink truncate" title={photo.name}>
                            {photo.name}
                          </p>
                          <p className="font-mono text-[11px] text-ink-muted tabular-nums truncate">
                            {sourceLabel(photo.source)} · {formatBytes(photo.byteSize)}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={isExtracting}
                          onClick={() => onRemovePhoto(photo.id)}
                          aria-label={`${copy.removePhoto} ${photo.name}`}
                          className="min-h-[36px] min-w-[36px] shrink-0 flex items-center justify-center rounded-md text-ink-muted hover:text-danger hover:bg-danger-soft transition-colors disabled:opacity-40"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <button
                    key={`empty-${index}`}
                    type="button"
                    disabled={isExtracting || slotsRemaining === 0}
                    onClick={() => uploadInputRef.current?.click()}
                    className="min-w-0 w-full flex flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-rule-strong bg-canvas hover:bg-cobalt-soft/45 hover:border-cobalt transition-colors duration-150 aspect-[4/3] p-3 text-center disabled:opacity-50"
                  >
                    <ImagePlus className="w-5 h-5 text-ink-muted shrink-0" aria-hidden="true" />
                    <span className="text-xs font-medium text-ink-secondary leading-tight">
                      {copy.photoSlotAdd}
                    </span>
                    <span className="font-mono text-[11px] text-ink-muted tabular-nums leading-tight">
                      0{index + 1} · {copy.photoSlotEmpty}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Primary extraction card + Sample mode */}
          <div className="min-w-0 w-full flex flex-col gap-4 sm:gap-5">
            <div className="rounded-xl border border-rule bg-surface p-5 sm:p-6 hc-card min-w-0">
              <button
                type="button"
                disabled={photos.length === 0 || isExtracting || isLoadingSamples}
                onClick={onExtract}
                className={`inline-flex w-full min-h-[52px] items-center justify-center gap-2.5 rounded-lg bg-cobalt px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-cobalt-hover active:scale-[0.99] disabled:opacity-45 disabled:cursor-not-allowed ${
                  isExtracting ? 'hc-scan-bar' : ''
                }`}
              >
                <span>
                  {isExtracting
                    ? `${copy.extracting}${extractionElapsedSec > 0 ? ` · ${extractionElapsedSec}s` : ''}`
                    : copy.extractCta}
                </span>
                {!isExtracting && <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />}
              </button>

              {isExtracting ? (
                <div className="mt-4 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <p className="font-mono text-[11px] font-medium text-cobalt tabular-nums">
                      {copy.extractingElapsed(extractionElapsedSec)}
                    </p>
                    <p className="text-xs text-ink-secondary leading-relaxed">
                      {extractionElapsedSec >= 15
                        ? copy.extractingSlowHint
                        : copy.extractingNote}
                    </p>
                    <p className="text-[11px] text-ink-muted leading-snug">
                      {copy.extractingTimeoutHint}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onCancelExtract}
                    className="text-xs font-medium text-ink-muted hover:text-ink underline underline-offset-4 whitespace-nowrap shrink-0 min-h-[32px]"
                  >
                    {copy.cancelExtract}
                  </button>
                </div>
              ) : (
                <div className="mt-4 flex items-start gap-2.5 text-xs text-ink-muted leading-relaxed">
                  <ShieldCheck className="w-4 h-4 text-cobalt shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="min-w-0">{copy.privacyLine}</p>
                </div>
              )}

              {!isExtracting && cancelledNotice && !apiError && (
                <div
                  role="status"
                  className="mt-4 rounded-lg border border-rule-strong bg-canvas px-3.5 py-3 text-xs text-ink-secondary leading-relaxed flex items-start justify-between gap-3"
                >
                  <span className="min-w-0">{copy.extractCancelledNote}</span>
                  <button
                    type="button"
                    onClick={onExtract}
                    className="shrink-0 inline-flex items-center gap-1 font-semibold text-cobalt hover:underline whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    {copy.retryCta}
                  </button>
                </div>
              )}

              {localError && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-danger/30 bg-danger-soft px-3.5 py-3 text-xs text-danger leading-relaxed"
                >
                  {localError}
                </div>
              )}

              {apiError && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-danger/30 bg-danger-soft p-4"
                >
                  <p className="text-xs font-semibold text-danger">
                    {copy.liveErrorPrefix}
                    {apiError.status ? ` (HTTP ${apiError.status})` : ''}
                  </p>
                  <p className="mt-1 text-xs text-danger/90 leading-relaxed break-words">
                    {apiError.errorCode === 'EXTRACTION_TIMEOUT' ||
                    apiError.errorCode === 'CLIENT_TIMEOUT'
                      ? copy.extractTimeoutError
                      : apiError.message}
                  </p>
                  <p className="mt-1.5 text-[11px] text-ink-secondary leading-relaxed">
                    {copy.extractRetryHint} {copy.sampleNoSubstitution}
                  </p>
                  <button
                    type="button"
                    onClick={onExtract}
                    className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-danger/40 bg-surface px-3 py-1.5 text-xs font-medium text-danger hover:bg-danger-soft transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    {copy.retryCta}
                  </button>
                </div>
              )}
            </div>

            {/* Clearly labeled Sample Mode options */}
            <div className="rounded-xl border border-rule bg-surface p-5 sm:p-6 min-w-0">
              <div className="flex items-center gap-2 text-ink">
                <FlaskConical className="w-4 h-4 text-amber shrink-0" aria-hidden="true" />
                <h2 className="text-sm font-semibold">{copy.sampleSectionTitle}</h2>
              </div>
              <p className="mt-2 text-xs text-ink-secondary leading-relaxed">
                {copy.sampleSectionDesc}
              </p>

              <div className="mt-4 flex flex-col gap-2.5">
                <button
                  type="button"
                  disabled={isExtracting || isLoadingSamples}
                  onClick={onLoadSamplePhotos}
                  className="w-full min-w-0 flex flex-col items-start rounded-lg border border-rule-strong bg-canvas hover:border-cobalt hover:bg-cobalt-soft/40 transition-colors px-4 py-3 text-left min-h-[48px] disabled:opacity-50"
                >
                  <span className="text-sm font-semibold text-ink">
                    {isLoadingSamples ? '…' : copy.loadSamplePhotos}
                  </span>
                  <span className="text-xs text-ink-muted mt-0.5 leading-snug">
                    {copy.loadSamplePhotosHint}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isExtracting || isLoadingSamples}
                  onClick={onOpenSamplePreset}
                  className="w-full min-w-0 flex flex-col items-start rounded-lg border border-rule bg-surface-subtle/60 hover:border-ink-secondary transition-colors px-4 py-3 text-left min-h-[48px] disabled:opacity-50"
                >
                  <span className="text-sm font-medium text-ink">
                    {copy.openSamplePreset}
                  </span>
                  <span className="text-xs text-ink-muted mt-0.5 leading-snug">
                    {copy.openSamplePresetHint}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
