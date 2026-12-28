import { useEffect, useRef, useState } from 'react';
import { COPY } from './lib/i18n';
import {
  ALLOWED_MIME_TYPES,
  fileToLabelPhoto,
  loadSamplePackagingPhotos,
  revokePhotoPreview,
} from './lib/imageUtils';
import { extractLabelWithGemini, ExtractionApiError } from './lib/extractionApi';
import { getSamplePreset } from './lib/sampleData';
import type {
  ApiErrorInfo,
  ConfirmedLabel,
  ExtractedLabel,
  LabelPhoto,
  Language,
  StepId,
} from './types/label';
import { HeatCheckMark } from './components/HeatCheckMark';
import { StepRail } from './components/StepRail';
import { HomeView } from './components/HomeView';
import { ScanStep } from './components/ScanStep';
import { ConfirmStep } from './components/ConfirmStep';
import { ExposureStep } from './components/ExposureStep';

type AppView = 'home' | StepId;

const MAX_PHOTOS = 4;

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [view, setView] = useState<AppView>('home');
  const [lastWorkflowStep, setLastWorkflowStep] = useState<StepId>('scan');
  const [photos, setPhotos] = useState<LabelPhoto[]>([]);
  const [draft, setDraft] = useState<ExtractedLabel | null>(null);
  const [editedFields, setEditedFields] = useState<Set<string>>(new Set());
  const [confirmed, setConfirmed] = useState<ConfirmedLabel | null>(null);
  const [exposureSessionKey, setExposureSessionKey] = useState<number>(0);

  const [isExtracting, setIsExtracting] = useState(false);
  const [extractionElapsedSec, setExtractionElapsedSec] = useState(0);
  const [cancelledNotice, setCancelledNotice] = useState(false);
  const [isLoadingSamples, setIsLoadingSamples] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<ApiErrorInfo | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const photosRef = useRef<LabelPhoto[]>([]);
  photosRef.current = photos;

  const copy = COPY[lang];

  const goToStep = (nextStep: StepId) => {
    setLastWorkflowStep(nextStep);
    setView(nextStep);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goHome = () => {
    setView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goAbout = () => {
    if (view === 'home') {
      document.getElementById('hc-about')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    setView('home');
    window.setTimeout(() => {
      document.getElementById('hc-about')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    if (!isExtracting) {
      setExtractionElapsedSec(0);
      return;
    }
    const startedAt = Date.now();
    setExtractionElapsedSec(0);
    const intervalId = window.setInterval(() => {
      setExtractionElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => {
      window.clearInterval(intervalId);
    };
  }, [isExtracting]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      photosRef.current.forEach(revokePhotoPreview);
    };
  }, []);

  const handleAddFiles = async (files: FileList | File[], source: 'upload' | 'camera') => {
    setLocalError(null);
    setApiError(null);
    setCancelledNotice(false);

    const list = Array.from(files);
    const remaining = MAX_PHOTOS - photos.length;
    if (remaining <= 0) {
      setLocalError(copy.maxPhotosReached);
      return;
    }

    const validFiles: File[] = [];
    let hadUnsupported = false;
    for (const file of list) {
      if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
        hadUnsupported = true;
      } else {
        validFiles.push(file);
      }
    }

    if (hadUnsupported) {
      setLocalError(copy.unsupportedFileError);
    }

    const batch = validFiles.slice(0, remaining);
    if (validFiles.length > remaining) {
      setLocalError(copy.maxPhotosReached);
    }

    if (batch.length === 0) return;

    try {
      const processed = await Promise.all(batch.map((f) => fileToLabelPhoto(f, source)));
      setPhotos((prev) => [...prev, ...processed].slice(0, MAX_PHOTOS));
    } catch {
      setLocalError(copy.fileReadError);
    }
  };

  const handleRemovePhoto = (id: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) revokePhotoPreview(target);
      return prev.filter((p) => p.id !== id);
    });
    setLocalError(null);
    setApiError(null);
    setCancelledNotice(false);
  };

  const handleClearTray = () => {
    photos.forEach(revokePhotoPreview);
    setPhotos([]);
    setLocalError(null);
    setApiError(null);
    setCancelledNotice(false);
  };

  const handleLoadSamplePhotos = async () => {
    setLocalError(null);
    setApiError(null);
    setCancelledNotice(false);
    setIsLoadingSamples(true);
    try {
      const samples = await loadSamplePackagingPhotos();
      photos.forEach(revokePhotoPreview);
      setPhotos(samples);
    } catch {
      setLocalError(copy.fileReadError);
    } finally {
      setIsLoadingSamples(false);
    }
  };

  const handleOpenSamplePreset = () => {
    setLocalError(null);
    setApiError(null);
    const preset = getSamplePreset(lang);
    setDraft(preset);
    setEditedFields(new Set());
    setConfirmed(null);
    goToStep('confirm');
  };

  const handleExtract = async () => {
    if (photos.length === 0) {
      setLocalError(copy.emptyTrayError);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLocalError(null);
    setApiError(null);
    setCancelledNotice(false);
    setIsExtracting(true);

    try {
      const result = await extractLabelWithGemini(photos, lang, controller.signal);
      if (abortRef.current !== controller) return;
      setDraft(result);
      setEditedFields(new Set());
      setConfirmed(null);
      goToStep('confirm');
    } catch (err: unknown) {
      if (abortRef.current !== controller) return;
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      if (err instanceof ExtractionApiError) {
        setApiError(err.info);
      } else {
        setApiError({
          errorCode: 'UNKNOWN_ERROR',
          message: 'Unexpected error while extracting label instructions.',
          status: 0,
        });
      }
    } finally {
      if (abortRef.current === controller) {
        setIsExtracting(false);
        abortRef.current = null;
      }
    }
  };

  const handleCancelExtract = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsExtracting(false);
    setCancelledNotice(true);
  };

  const handleUpdateDraftField = <K extends keyof ExtractedLabel>(
    field: K,
    value: ExtractedLabel[K]
  ) => {
    setDraft((prev) => (prev ? { ...prev, [field]: value } : prev));
    setEditedFields((prev) => {
      const next = new Set(prev);
      next.add(String(field));
      return next;
    });
  };

  const handleConfirm = () => {
    if (!draft) return;
    setConfirmed({
      ...draft,
      confirmedAt: new Date().toISOString(),
      editedFields: Array.from(editedFields),
    });
    setExposureSessionKey((k) => k + 1);
    goToStep('exposure');
  };

  const handleScanAnother = () => {
    abortRef.current?.abort();
    photos.forEach(revokePhotoPreview);
    setPhotos([]);
    setDraft(null);
    setEditedFields(new Set());
    setConfirmed(null);
    setLocalError(null);
    setApiError(null);
    setCancelledNotice(false);
    setExposureSessionKey((k) => k + 1);
    goToStep('scan');
  };

  const hasActiveCheck = photos.length > 0 || draft !== null || confirmed !== null;
  const resumeTarget: StepId =
    confirmed !== null && lastWorkflowStep === 'exposure'
      ? 'exposure'
      : draft !== null && (lastWorkflowStep === 'confirm' || confirmed === null)
        ? 'confirm'
        : 'scan';
  const resumeLabel =
    resumeTarget === 'exposure'
      ? copy.homeResumeExposure
      : resumeTarget === 'confirm'
        ? copy.homeResumeConfirm
        : copy.homeResumeScan;

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      {/* Clean Swiss warm-white header */}
      <header className="border-b border-rule bg-surface">
        <div className="mx-auto max-w-6xl px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-8">
          <button
            type="button"
            onClick={goHome}
            className="inline-flex items-center gap-2 text-ink whitespace-nowrap shrink-0 rounded-md"
          >
            <HeatCheckMark className="w-6 h-6 shrink-0" />
            <span className="text-[15px] sm:text-lg font-semibold tracking-tight">{copy.brand}</span>
          </button>

          <nav aria-label="Primary" className="flex items-center gap-3.5 sm:gap-6 text-xs sm:text-sm font-medium text-ink-secondary">
            <button
              type="button"
              onClick={goHome}
              aria-current={view === 'home' ? 'page' : undefined}
              className={`whitespace-nowrap shrink-0 hover:text-ink hover:underline underline-offset-4 transition-colors ${
                view === 'home' ? 'text-ink font-semibold' : ''
              }`}
            >
              {copy.navHome}
            </button>
            <button
              type="button"
              onClick={goAbout}
              className="whitespace-nowrap shrink-0 hover:text-ink hover:underline underline-offset-4 transition-colors"
            >
              {copy.navAbout}
            </button>
          </nav>

          <div
            role="group"
            aria-label="Language"
            className="inline-flex items-center rounded-lg border border-rule-strong bg-canvas p-0.5 shrink-0"
          >
            <button
              type="button"
              onClick={() => setLang('en')}
              aria-pressed={lang === 'en'}
              className={`min-h-[34px] rounded-md px-2 sm:px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                lang === 'en'
                  ? 'bg-ink text-white'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {copy.langEn}
            </button>
            <button
              type="button"
              onClick={() => setLang('hi')}
              aria-pressed={lang === 'hi'}
              className={`min-h-[34px] rounded-md px-2 sm:px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                lang === 'hi'
                  ? 'bg-ink text-white'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {copy.langHi}
            </button>
          </div>
        </div>
      </header>

      {/* Hairline 3-step indicator (workflow views only) */}
      {view !== 'home' && (
        <StepRail
          currentStep={view}
          canOpenConfirm={draft !== null}
          canOpenExposure={confirmed !== null}
          onSelectStep={goToStep}
          copy={copy}
        />
      )}

      {/* Main view */}
      <main className="flex-1">
        {view === 'home' && (
          <HomeView
            lang={lang}
            hasActiveCheck={hasActiveCheck}
            resumeLabel={resumeLabel}
            onStartScan={() => goToStep('scan')}
            onTryDemo={handleOpenSamplePreset}
            onResumeCheck={() => goToStep(resumeTarget)}
            onResetCheck={handleScanAnother}
            copy={copy}
          />
        )}

        {view === 'scan' && (
          <ScanStep
            photos={photos}
            maxPhotos={MAX_PHOTOS}
            lang={lang}
            isExtracting={isExtracting}
            extractionElapsedSec={extractionElapsedSec}
            cancelledNotice={cancelledNotice}
            isLoadingSamples={isLoadingSamples}
            localError={localError}
            apiError={apiError}
            onAddFiles={handleAddFiles}
            onRemovePhoto={handleRemovePhoto}
            onClearTray={handleClearTray}
            onExtract={handleExtract}
            onCancelExtract={handleCancelExtract}
            onLoadSamplePhotos={handleLoadSamplePhotos}
            onOpenSamplePreset={handleOpenSamplePreset}
            copy={copy}
          />
        )}

        {view === 'confirm' && draft && (
          <ConfirmStep
            photos={photos}
            draft={draft}
            editedFields={editedFields}
            onUpdateField={handleUpdateDraftField}
            onBackToScan={() => goToStep('scan')}
            onConfirm={handleConfirm}
            copy={copy}
          />
        )}

        {/* Keep ExposureStep mounted once confirmed so returning Home never loses results */}
        {confirmed && (
          <div className={view === 'exposure' ? '' : 'hidden'}>
            <ExposureStep
              key={exposureSessionKey}
              confirmed={confirmed}
              lang={lang}
              onEditDetails={() => goToStep('confirm')}
              onScanAnother={handleScanAnother}
              copy={copy}
            />
          </div>
        )}
      </main>

      {/* Quiet footer */}
      <footer className="mt-auto border-t border-rule bg-surface">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-ink-muted">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{copy.footerNote}</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={goAbout}
              className="text-ink-secondary hover:text-ink hover:underline"
            >
              {copy.navAbout}
            </button>
            <span aria-hidden="true">·</span>
            <a
              href="https://open-meteo.com/en/license"
              target="_blank"
              rel="noopener noreferrer"
              className="text-cobalt hover:underline"
            >
              Open-Meteo
            </a>
          </span>
          <span>{copy.footerPrivacy}</span>
        </div>
      </footer>
    </div>
  );
}
