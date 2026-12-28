import type { ApiErrorInfo, ExtractedLabel, LabelPhoto, Language } from '../types/label';

export class ExtractionApiError extends Error {
  info: ApiErrorInfo;
  constructor(info: ApiErrorInfo) {
    super(info.message);
    this.info = info;
  }
}

export const CLIENT_EXTRACT_TIMEOUT_MS = 52_000;

export async function extractLabelWithGemini(
  photos: LabelPhoto[],
  lang: Language,
  signal?: AbortSignal
): Promise<ExtractedLabel> {
  const combinedController = new AbortController();
  let didTimeout = false;

  const onCallerAbort = () => {
    combinedController.abort(signal?.reason);
  };

  if (signal?.aborted) {
    throw new DOMException('Extraction cancelled by user.', 'AbortError');
  }
  signal?.addEventListener('abort', onCallerAbort, { once: true });

  const timeoutId = globalThis.setTimeout(() => {
    didTimeout = true;
    combinedController.abort(new Error('CLIENT_TIMEOUT'));
  }, CLIENT_EXTRACT_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch('/api/extract-label', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: combinedController.signal,
      body: JSON.stringify({
        lang,
        images: photos.map((p) => ({
          data: p.base64Data,
          mimeType: p.mimeType,
          name: p.name,
        })),
      }),
    });
  } catch (err: unknown) {
    if (didTimeout) {
      throw new ExtractionApiError({
        errorCode: 'CLIENT_TIMEOUT',
        message:
          lang === 'hi'
            ? 'लेबल पढ़ने में उम्मीद से ज़्यादा समय लगा। आपकी फ़ोटो सुरक्षित हैं — कृपया फिर से प्रयास करें।'
            : 'Reading the label timed out before the server responded. Your photos are still ready—please retry.',
        status: 504,
      });
    }
    if (signal?.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
      throw err instanceof DOMException
        ? err
        : new DOMException('Extraction cancelled by user.', 'AbortError');
    }
    throw new ExtractionApiError({
      errorCode: 'NETWORK_ERROR',
      message:
        lang === 'hi'
          ? 'एक्सट्रैक्शन सर्वर से संपर्क नहीं हो सका। अपना कनेक्शन जाँचें और फिर से प्रयास करें।'
          : 'Could not reach the extraction server. Check your connection and retry.',
      status: 0,
    });
  } finally {
    globalThis.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onCallerAbort);
  }

  let payload: Record<string, unknown> = {};
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    throw new ExtractionApiError({
      errorCode: 'BAD_RESPONSE',
      message: 'Received an unreadable response from the server.',
      status: response.status,
    });
  }

  if (!response.ok) {
    throw new ExtractionApiError({
      errorCode: typeof payload.errorCode === 'string' ? payload.errorCode : 'HTTP_ERROR',
      message:
        typeof payload.message === 'string'
          ? payload.message
          : 'Live Gemini extraction failed.',
      status: response.status,
    });
  }

  return {
    productName: typeof payload.productName === 'string' ? payload.productName : null,
    printedStorageInstructions:
      typeof payload.printedStorageInstructions === 'string'
        ? payload.printedStorageInstructions
        : null,
    minTempC: typeof payload.minTempC === 'number' ? payload.minTempC : null,
    minTempInclusive:
      typeof payload.minTempInclusive === 'boolean' ? payload.minTempInclusive : true,
    maxTempC: typeof payload.maxTempC === 'number' ? payload.maxTempC : null,
    maxTempInclusive:
      typeof payload.maxTempInclusive === 'boolean' ? payload.maxTempInclusive : true,
    doNotFreeze: typeof payload.doNotFreeze === 'boolean' ? payload.doNotFreeze : null,
    doNotRefrigerate:
      typeof payload.doNotRefrigerate === 'boolean' ? payload.doNotRefrigerate : null,
    qualitativeWarnings: Array.isArray(payload.qualitativeWarnings)
      ? payload.qualitativeWarnings.filter((x): x is string => typeof x === 'string')
      : [],
    expiryRaw: typeof payload.expiryRaw === 'string' ? payload.expiryRaw : null,
    expiryNormalized:
      typeof payload.expiryNormalized === 'string' ? payload.expiryNormalized : null,
    isDemoPackaging: Boolean(payload.isDemoPackaging),
    uncertainties: Array.isArray(payload.uncertainties)
      ? payload.uncertainties.filter((x): x is string => typeof x === 'string')
      : [],
    modelUsed: typeof payload.modelUsed === 'string' ? payload.modelUsed : undefined,
    processedImageCount:
      typeof payload.processedImageCount === 'number'
        ? payload.processedImageCount
        : photos.length,
    sourceMode: 'live_gemini',
  };
}
