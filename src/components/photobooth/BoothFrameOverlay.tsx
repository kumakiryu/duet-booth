import { useEffect, useRef } from 'react';
import {
  FrameAssetCache,
  getBoothFrame,
  renderBoothFrameOnCanvas,
  type BoothFrameId,
} from '../../lib/photobooth/booth-frames';

interface BoothFrameOverlayProps {
  frameId: BoothFrameId;
  assetCache?: FrameAssetCache;
  className?: string;
}

/**
 * Live camera preview overlay for the selected photo frame.
 * Renders via the exact same `renderBoothFrameOnCanvas` pipeline used by
 * PhotoCaptureService and PhotoCompositionService so live preview matches final export.
 * Releases canvas backing memory cleanly when switched back to 'none' or unmounted.
 */
export function BoothFrameOverlay({
  frameId,
  assetCache,
  className = '',
}: BoothFrameOverlayProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const localCacheRef = useRef<FrameAssetCache | null>(null);

  useEffect(() => {
    return () => {
      localCacheRef.current?.dispose();
      localCacheRef.current = null;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || frameId === 'none') {
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
      return;
    }

    if (!assetCache && !localCacheRef.current) {
      localCacheRef.current = new FrameAssetCache(6);
    }
    const cache = assetCache ?? localCacheRef.current ?? undefined;
    let cancelled = false;

    const redraw = async () => {
      const rect = container.getBoundingClientRect();
      const cssW = Math.round(rect.width);
      const cssH = Math.round(rect.height);
      if (cssW < 4 || cssH < 4 || cancelled) return;

      const dpr = Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx || cancelled) return;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, targetW, targetH);
      ctx.scale(dpr, dpr);

      await renderBoothFrameOnCanvas(ctx, frameId, 0, 0, cssW, cssH, cache);
    };

    void redraw();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        void redraw();
      });
      ro.observe(container);
    }

    return () => {
      cancelled = true;
      ro?.disconnect();
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
    };
  }, [frameId, assetCache]);

  if (frameId === 'none') {
    return null;
  }

  const frame = getBoothFrame(frameId);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      data-testid="booth-frame-overlay"
      data-frame-id={frame.id}
      data-licensing-status={frame.licensingStatus}
      className={`absolute inset-0 pointer-events-none z-10 overflow-hidden ${className}`}
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
