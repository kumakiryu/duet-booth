import { useEffect, useRef } from 'react';
import { drawVectorStickerOnCanvas } from '../../lib/studio/stickers';
import type { VectorStickerId } from '../../lib/studio/types';

interface VectorStickerThumbProps {
  vectorId: VectorStickerId;
  className?: string;
}

export function VectorStickerThumb({ vectorId, className = 'w-10 h-10' }: VectorStickerThumbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    const s = (canvas.width * 0.82) / 100;
    ctx.scale(s, s);
    drawVectorStickerOnCanvas(ctx, vectorId);
    ctx.restore();
  }, [vectorId]);

  return (
    <canvas
      ref={canvasRef}
      width={80}
      height={80}
      aria-hidden="true"
      className={className}
    />
  );
}
