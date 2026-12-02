import { useEffect, useRef, type RefObject } from 'react';
import { applyCameraEffectToCanvas, type CameraEffectId } from '../../lib/photobooth/camera-effects';

interface LiveCameraEffectCanvasProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  effectId: CameraEffectId;
  active: boolean;
  mirrored?: boolean;
  cssFilter?: string;
}

/**
 * Real-time WebcamToy-style live preview canvas layered seamlessly over the live `<video>` stream.
 * Only activates when `effectId !== 'none'` and `active` is true (zero CPU overhead in Normal mode).
 */
export function LiveCameraEffectCanvas({
  videoRef,
  effectId,
  active,
  mirrored = false,
  cssFilter = 'none',
}: LiveCameraEffectCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active || effectId === 'none') {
      return;
    }

    let rafId = 0;
    let lastRenderMs = 0;
    let cancelled = false;
    const targetFrameIntervalMs = 33; // ~30fps smooth live effect preview

    const renderFrame = (now: number) => {
      if (cancelled) return;
      rafId = window.requestAnimationFrame(renderFrame);

      if (now - lastRenderMs < targetFrameIntervalMs) {
        return;
      }

      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2 || video.videoWidth <= 0 || video.videoHeight <= 0) {
        return;
      }

      lastRenderMs = now;

      // Cap internal preview buffer to 480px wide so fisheye/swirl/thermal run smoothly at 30fps
      const maxPreviewW = 480;
      const scale = Math.min(1, maxPreviewW / Math.max(video.videoWidth, video.videoHeight));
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

      applyCameraEffectToCanvas(ctx, w, h, effectId);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      cancelled = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [active, effectId, mirrored, videoRef]);

  if (!active || effectId === 'none') {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="booth-effect-canvas"
      style={{ filter: cssFilter }}
      className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none z-10"
    />
  );
}
