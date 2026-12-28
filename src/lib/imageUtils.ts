import type { LabelPhoto } from '../types/label';
import { SAMPLE_PACKAGING_ASSETS } from './sampleData';

export const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_DIMENSION = 1600;
const JPEG_QUALITY = 0.88;

function createId(): string {
  return `photo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image data'));
    reader.readAsDataURL(blob);
  });
}

async function resizeIfNeeded(file: Blob, mimeType: string): Promise<{ base64Data: string; mimeType: string; byteSize: number; previewUrl: string }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode image'));
      el.src = objectUrl;
    });

    const largestSide = Math.max(img.naturalWidth, img.naturalHeight);
    if (largestSide <= MAX_DIMENSION && file.size <= 1_800_000) {
      const dataUrl = await blobToDataUrl(file);
      const base64Data = dataUrl.split(',')[1] ?? '';
      return {
        base64Data,
        mimeType,
        byteSize: file.size,
        previewUrl: objectUrl,
      };
    }

    const scale = Math.min(1, MAX_DIMENSION / largestSide);
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas unavailable');
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const outMime = mimeType === 'image/png' && file.size < 1_800_000 ? 'image/png' : 'image/jpeg';
    const dataUrl = canvas.toDataURL(outMime, JPEG_QUALITY);
    const base64Data = dataUrl.split(',')[1] ?? '';
    const approxBytes = Math.round((base64Data.length * 3) / 4);
    URL.revokeObjectURL(objectUrl);
    return {
      base64Data,
      mimeType: outMime,
      byteSize: approxBytes,
      previewUrl: dataUrl,
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

export async function fileToLabelPhoto(
  file: File,
  source: 'upload' | 'camera'
): Promise<LabelPhoto> {
  const mime = file.type.toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mime)) {
    throw new Error('UNSUPPORTED_MIME');
  }

  const processed = await resizeIfNeeded(file, mime);
  return {
    id: createId(),
    name: file.name || `label-${Date.now()}.jpg`,
    mimeType: processed.mimeType,
    base64Data: processed.base64Data,
    previewUrl: processed.previewUrl,
    source,
    byteSize: processed.byteSize,
  };
}

export async function loadSamplePackagingPhotos(): Promise<LabelPhoto[]> {
  const results = await Promise.all(
    SAMPLE_PACKAGING_ASSETS.map(async (asset) => {
      const response = await fetch(asset.url);
      if (!response.ok) {
        throw new Error(`Failed to fetch sample image: ${asset.name}`);
      }
      const blob = await response.blob();
      const processed = await resizeIfNeeded(blob, asset.mimeType);
      return {
        id: createId(),
        name: asset.name,
        mimeType: processed.mimeType,
        base64Data: processed.base64Data,
        previewUrl: processed.previewUrl,
        source: 'sample' as const,
        byteSize: processed.byteSize,
      };
    })
  );
  return results;
}

export function revokePhotoPreview(photo: LabelPhoto) {
  if (photo.previewUrl.startsWith('blob:')) {
    URL.revokeObjectURL(photo.previewUrl);
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
