import { createUniqueId } from './protocol';
import type { CapturedFrame } from './types';
import {
  applyBoothFilterToRgba,
  type BoothFilterSelection,
} from './booth-filters';
import {
  getBoothFrame,
  renderBoothFrameOnCanvas,
  type BoothFrameId,
  type FrameAssetCache,
} from './booth-frames';
import {
  applyCameraEffectToCanvas,
  getCameraEffect,
  type CameraEffectId,
} from './camera-effects';
import { renderVirtualStudioFrame } from '../virtual-studio/renderer';
import type { VirtualStudioConfig } from '../virtual-studio/types';

export interface VideoFrameSourceLike {
  readonly readyState: number;
  readonly videoWidth: number;
  readonly videoHeight: number;
  readonly srcObject: unknown;
}

export interface CaptureFrameOptions {
  readonly video: VideoFrameSourceLike | null;
  readonly source: 'local' | 'remote_stream';
  readonly mirrored?: boolean;
  readonly permissionGranted?: boolean;
  readonly preferredMimeType?: 'image/webp' | 'image/jpeg' | 'image/png';
  readonly quality?: number;
  readonly maxDimension?: number;
  readonly boothFilter?: BoothFilterSelection | null;
  readonly boothFrameId?: BoothFrameId | null;
  readonly cameraEffectId?: CameraEffectId | null;
  readonly frameAssetCache?: FrameAssetCache;
  readonly virtualStudio?: VirtualStudioConfig | null;
}

export type CaptureFrameResult =
  | { readonly ok: true; readonly frame: CapturedFrame }
  | { readonly ok: false; readonly code: string; readonly error: string };

/**
 * Tracks all temporary Object URLs created during an in-session photobooth workflow
 * so retakes, sequence restarts, and session teardown release browser memory cleanly.
 */
export class PhotoResourceRegistry {
  private readonly urls = new Set<string>();
  private readonly revokeFn: (url: string) => void;

  constructor(
    revokeFn: (url: string) => void = (url) => {
      if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(url);
      }
    }
  ) {
    this.revokeFn = revokeFn;
  }

  public register(url: string): string {
    this.urls.add(url);
    return url;
  }

  public revoke(url: string | null | undefined) {
    if (!url) return;
    if (this.urls.has(url)) {
      this.urls.delete(url);
      try {
        this.revokeFn(url);
      } catch {
        // Ignore already-revoked URL
      }
    }
  }

  public revokeAll() {
    for (const url of this.urls) {
      try {
        this.revokeFn(url);
      } catch {
        // Ignore
      }
    }
    this.urls.clear();
  }

  public getActiveCount(): number {
    return this.urls.size;
  }
}

export function validateVideoReadiness(options: {
  video: VideoFrameSourceLike | null;
  source: 'local' | 'remote_stream';
  permissionGranted?: boolean;
}): { ok: true; width: number; height: number } | { ok: false; code: string; error: string } {
  if (options.source === 'local' && options.permissionGranted === false) {
    return {
      ok: false,
      code: 'CAMERA_PERMISSION_REQUIRED',
      error: 'Camera permission has not been granted. Enable your camera before capturing.',
    };
  }

  const video = options.video;
  if (!video) {
    return {
      ok: false,
      code: 'VIDEO_ELEMENT_MISSING',
      error:
        options.source === 'local'
          ? 'Local camera preview is unavailable.'
          : 'Remote participant video stream is not active.',
    };
  }

  const stream = video.srcObject as { getVideoTracks?: () => Array<{ readyState: string; enabled: boolean }> } | null;
  if (!stream || typeof stream.getVideoTracks !== 'function') {
    return {
      ok: false,
      code: 'NO_ACTIVE_STREAM',
      error:
        options.source === 'local'
          ? 'Your camera stream is not active. Turn on your camera before capturing.'
          : 'Remote participant has no active video stream.',
    };
  }

  const liveTrack = stream
    .getVideoTracks()
    .find((t) => t.readyState === 'live' && t.enabled !== false);
  if (!liveTrack) {
    return {
      ok: false,
      code: 'NO_LIVE_VIDEO_TRACK',
      error:
        options.source === 'local'
          ? 'Camera video track has ended or is disabled.'
          : 'Remote video track is not live.',
    };
  }

  // HTMLMediaElement.HAVE_CURRENT_DATA = 2
  if (video.readyState < 2 || video.videoWidth <= 0 || video.videoHeight <= 0) {
    return {
      ok: false,
      code: 'VIDEO_FRAME_NOT_READY',
      error: 'Camera frame is still initializing. Wait a moment and retry.',
    };
  }

  return {
    ok: true,
    width: video.videoWidth,
    height: video.videoHeight,
  };
}

function encodeCanvasToBlob(
  canvas: HTMLCanvasElement,
  preferredMime: 'image/webp' | 'image/jpeg' | 'image/png',
  quality: number
): Promise<{ blob: Blob; mimeType: string }> {
  const candidates: Array<'image/webp' | 'image/jpeg' | 'image/png'> = [
    preferredMime,
    'image/jpeg',
    'image/png',
  ].filter((v, i, arr) => arr.indexOf(v) === i) as Array<'image/webp' | 'image/jpeg' | 'image/png'>;

  return new Promise((resolve, reject) => {
    const attempt = (idx: number) => {
      if (idx >= candidates.length) {
        reject(new Error('Browser could not encode the captured photo frame.'));
        return;
      }
      const mime = candidates[idx];
      canvas.toBlob(
        (blob) => {
          if (blob && blob.size > 0) {
            resolve({ blob, mimeType: blob.type || mime });
          } else {
            attempt(idx + 1);
          }
        },
        mime,
        mime === 'image/png' ? undefined : quality
      );
    };
    attempt(0);
  });
}

/**
 * PhotoCaptureService captures real frames from a live HTMLVideoElement using an offscreen
 * HTML5 Canvas, preserves aspect ratio, enforces video readiness & permissions, and releases
 * canvas memory immediately after encoding.
 */
export class PhotoCaptureService {
  private readonly registry: PhotoResourceRegistry;

  constructor(registry: PhotoResourceRegistry) {
    this.registry = registry;
  }

  public async captureFromVideo(options: CaptureFrameOptions): Promise<CaptureFrameResult> {
    const check = validateVideoReadiness({
      video: options.video,
      source: options.source,
      permissionGranted: options.permissionGranted,
    });
    if (!check.ok) {
      return check;
    }

    if (typeof document === 'undefined') {
      return {
        ok: false,
        code: 'DOM_UNAVAILABLE',
        error: 'Canvas photo capture requires a browser environment.',
      };
    }

    const maxDim = options.maxDimension ?? 1920;
    const scale = Math.min(1, maxDim / Math.max(check.width, check.height));
    const targetW = Math.max(1, Math.round(check.width * scale));
    const targetH = Math.max(1, Math.round(check.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;

    try {
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return {
          ok: false,
          code: 'CANVAS_CONTEXT_FAILED',
          error: 'Could not initialize 2D graphics context for photo capture.',
        };
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      renderVirtualStudioFrame({
        ctx,
        source: options.video as unknown as CanvasImageSource,
        width: targetW,
        height: targetH,
        mirrored: Boolean(options.mirrored),
        config: options.virtualStudio ?? null,
      });

      const activeEffect = getCameraEffect(options.cameraEffectId);
      if (activeEffect.id !== 'none') {
        applyCameraEffectToCanvas(ctx, targetW, targetH, activeEffect.id);
      }

      if (
        options.boothFilter &&
        options.boothFilter.id !== 'original' &&
        options.boothFilter.intensity > 0
      ) {
        const imageData = ctx.getImageData(0, 0, targetW, targetH);
        applyBoothFilterToRgba(
          imageData.data,
          targetW,
          targetH,
          options.boothFilter.id,
          options.boothFilter.intensity
        );
        ctx.putImageData(imageData, 0, 0);
      }

      const activeFrame = getBoothFrame(options.boothFrameId);
      const hasFrame = activeFrame.id !== 'none';
      const preferredMime = options.preferredMimeType ?? 'image/webp';
      const quality = options.quality ?? 0.94;

      // When a decorative frame is active, capture the clean filtered photo first so multi-aspect
      // strip layouts can crop the photo cleanly and apply exact-dimension frame art without clipping.
      let unframedBlob: Blob | undefined;
      if (hasFrame) {
        const cleanEncoded = await encodeCanvasToBlob(canvas, preferredMime, quality);
        unframedBlob = cleanEncoded.blob;
        await renderBoothFrameOnCanvas(
          ctx,
          activeFrame.id,
          0,
          0,
          targetW,
          targetH,
          options.frameAssetCache
        );
      }

      const { blob, mimeType } = await encodeCanvasToBlob(canvas, preferredMime, quality);

      const objectUrl = this.registry.register(URL.createObjectURL(blob));
      return {
        ok: true,
        frame: {
          id: createUniqueId('frm'),
          source: options.source,
          blob,
          objectUrl,
          mimeType,
          width: targetW,
          height: targetH,
          capturedAtLocalMs: Date.now(),
          mirrored: Boolean(options.mirrored),
          unframedBlob,
          boothFrameId: activeFrame.id,
          cameraEffectId: activeEffect.id,
        },
      };
    } catch (err) {
      return {
        ok: false,
        code: 'CAPTURE_FAILED',
        error: err instanceof Error ? err.message : 'Failed to capture video frame.',
      };
    } finally {
      // Immediately free GPU/RAM backing store for temporary capture canvas
      canvas.width = 0;
      canvas.height = 0;
    }
  }
}
