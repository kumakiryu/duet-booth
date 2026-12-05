import { useEffect, useRef, type RefObject } from 'react';
import {
  applyCameraEffectToCanvas,
  computeCrispPreviewDimensions,
  isGpuFastPathEffect,
  type CameraEffectId,
  type CameraEffectScratchBuffers,
} from '../../lib/photobooth/camera-effects';

interface LiveCameraEffectCanvasProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  effectId: CameraEffectId;
  active: boolean;
  mirrored?: boolean;
  cssFilter?: string;
  /** Cap internal preview canvas width (GPU effects stay full HD; pixel effects adapt gently if needed) */
  maxPreviewWidth?: number;
  /** Target live preview FPS (automatically adapts downward if main-thread frame time rises) */
  targetFps?: number;
}

/**
 * Real-time WebcamToy-style live preview canvas layered seamlessly over the live `<video>` stream.
 * - Zero CPU overhead when `effectId === 'none'` or `active === false`.
 * - Separates hardware-accelerated GPU canvas (`quadcam`, mirrors, kaleidoscope, 9-cam, flip)
 *   from `willReadFrequently` pixel-pipeline canvas so GPU effects stay razor-sharp at native HD.
 * - Uses DPR-aware resolution + gentle adaptive pacing so effects stay crisp without starving WebRTC.
 */
export function LiveCameraEffectCanvas({
  videoRef,
  effectId,
  active,
  mirrored = false,
  cssFilter = 'none',
  maxPreviewWidth = 1280,
  targetFps = 30,
}: LiveCameraEffectCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scratchRef = useRef<CameraEffectScratchBuffers>({
    scratchCanvas: null,
    srcBuffer: null,
    lumBuffer: null,
  });

  const gpuFastPath = isGpuFastPathEffect(effectId);

  useEffect(() => {
    if (!active || effectId === 'none') {
      const scratch = scratchRef.current;
      if (scratch.scratchCanvas) {
        scratch.scratchCanvas.width = 0;
        scratch.scratchCanvas.height = 0;
        scratch.scratchCanvas = null;
      }
      scratch.srcBuffer = null;
      scratch.lumBuffer = null;
      return;
    }

    let rafId = 0;
    let lastRenderMs = 0;
    let cancelled = false;
    const baseIntervalMs = Math.max(16, Math.round(1000 / Math.max(10, targetFps)));
    let dynamicIntervalMs = baseIntervalMs;
    let adaptiveScale = 1;
    let slowFrameStreak = 0;
    let fastFrameStreak = 0;

    const renderFrame = (now: number) => {
      if (cancelled) return;
      rafId = window.requestAnimationFrame(renderFrame);

      // Pause effect rendering while tab is hidden so background WebRTC/WS stays lightweight
      if (typeof document !== 'undefined' && document.hidden) {
        return;
      }

      if (now - lastRenderMs < dynamicIntervalMs) {
        return;
      }

      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2 || video.videoWidth <= 0 || video.videoHeight <= 0) {
        return;
      }

      lastRenderMs = now;
      const frameStart = performance.now();

      const { width: w, height: h } = computeCrispPreviewDimensions({
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight,
        effectId,
        maxPreviewWidth,
        displayWidth: canvas.clientWidth,
        displayHeight: canvas.clientHeight,
        devicePixelRatio: typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
        adaptiveScale,
      });

      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      const ctx = gpuFastPath
        ? canvas.getContext('2d', { alpha: false })
        : canvas.getContext('2d', { willReadFrequently: true, alpha: false });
      if (!ctx) return;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      ctx.save();
      if (mirrored) {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, 0, 0, w, h);
      ctx.restore();

      applyCameraEffectToCanvas(ctx, w, h, effectId, scratchRef.current);

      // Gentle adaptive safeguard: stay at full crisp resolution on normal hardware,
      // and only back off if multiple consecutive frames take >22ms on a constrained CPU.
      const elapsed = performance.now() - frameStart;
      if (elapsed > 22) {
        slowFrameStreak += 1;
        fastFrameStreak = 0;
        dynamicIntervalMs = Math.min(90, Math.round(elapsed * 2.4));
        if (!gpuFastPath && slowFrameStreak >= 4 && adaptiveScale > 0.65) {
          adaptiveScale = Math.max(0.65, Number((adaptiveScale - 0.1).toFixed(2)));
          slowFrameStreak = 0;
        }
      } else {
        slowFrameStreak = 0;
        dynamicIntervalMs = baseIntervalMs;
        if (elapsed < 10 && adaptiveScale < 1) {
          fastFrameStreak += 1;
          if (fastFrameStreak >= 20) {
            adaptiveScale = Math.min(1, Number((adaptiveScale + 0.1).toFixed(2)));
            fastFrameStreak = 0;
          }
        }
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      cancelled = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [active, effectId, gpuFastPath, mirrored, videoRef, maxPreviewWidth, targetFps]);

  useEffect(() => {
    const scratch = scratchRef.current;
    return () => {
      if (scratch.scratchCanvas) {
        scratch.scratchCanvas.width = 0;
        scratch.scratchCanvas.height = 0;
        scratch.scratchCanvas = null;
      }
      scratch.srcBuffer = null;
      scratch.lumBuffer = null;
    };
  }, []);

  if (!active || effectId === 'none') {
    return null;
  }

  return (
    <canvas
      key={gpuFastPath ? 'gpu-effect-canvas' : 'cpu-effect-canvas'}
      ref={canvasRef}
      aria-hidden="true"
      data-testid="booth-effect-canvas"
      style={{ filter: cssFilter }}
      className="absolute inset-0 w-full h-full object-cover bg-black pointer-events-none select-none z-10"
    />
  );
}
