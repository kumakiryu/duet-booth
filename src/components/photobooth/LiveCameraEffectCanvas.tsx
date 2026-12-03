import { useEffect, useRef, type RefObject } from 'react';
import {
  applyCameraEffectToCanvas,
  type CameraEffectId,
  type CameraEffectScratchBuffers,
} from '../../lib/photobooth/camera-effects';

interface LiveCameraEffectCanvasProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  effectId: CameraEffectId;
  active: boolean;
  mirrored?: boolean;
  cssFilter?: string;
  /** Cap internal preview canvas width (lower for dual online sessions to keep WebRTC silky smooth) */
  maxPreviewWidth?: number;
  /** Target live preview FPS (automatically adapts downward if main-thread frame time rises) */
  targetFps?: number;
}

/**
 * Real-time WebcamToy-style live preview canvas layered seamlessly over the live `<video>` stream.
 * - Zero CPU overhead when `effectId === 'none'` or `active === false`.
 * - Reuses scratch canvas & typed-array buffers across frames (zero per-frame GC spikes).
 * - Uses adaptive frame pacing so heavy pixel effects never starve WebRTC or WebSocket heartbeats.
 */
export function LiveCameraEffectCanvas({
  videoRef,
  effectId,
  active,
  mirrored = false,
  cssFilter = 'none',
  maxPreviewWidth = 360,
  targetFps = 24,
}: LiveCameraEffectCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scratchRef = useRef<CameraEffectScratchBuffers>({
    scratchCanvas: null,
    srcBuffer: null,
    lumBuffer: null,
  });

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
    const baseIntervalMs = Math.max(33, Math.round(1000 / Math.max(10, targetFps)));
    let dynamicIntervalMs = baseIntervalMs;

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

      const scale = Math.min(1, maxPreviewWidth / Math.max(video.videoWidth, video.videoHeight));
      const w = Math.max(2, Math.round(video.videoWidth * scale));
      const h = Math.max(2, Math.round(video.videoHeight * scale));

      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      ctx.save();
      if (mirrored) {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, 0, 0, w, h);
      ctx.restore();

      applyCameraEffectToCanvas(ctx, w, h, effectId, scratchRef.current);

      // Adaptive pacing: if this frame took >14ms on CPU, back off slightly so main thread stays responsive
      const elapsed = performance.now() - frameStart;
      if (elapsed > 14) {
        dynamicIntervalMs = Math.min(110, Math.round(elapsed * 3.2));
      } else {
        dynamicIntervalMs = baseIntervalMs;
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      cancelled = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [active, effectId, mirrored, videoRef, maxPreviewWidth, targetFps]);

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
      ref={canvasRef}
      aria-hidden="true"
      data-testid="booth-effect-canvas"
      style={{ filter: cssFilter }}
      className="absolute inset-0 w-full h-full object-cover bg-black pointer-events-none select-none z-10"
    />
  );
}
