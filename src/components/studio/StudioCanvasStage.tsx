import { useCallback, useEffect, useRef, useState } from 'react';
import { Move, RotateCw, Trash2 } from 'lucide-react';
import { getPhotoboothLayout } from '../../lib/photobooth/layouts';
import { getFilterPreset } from '../../lib/studio/filters';
import {
  computeRenderedDimensions,
  type StudioCanvasRenderer,
} from '../../lib/studio/renderer';
import { computeFittedStageBox } from '../../lib/studio/stage-fit';
import { clampCropTransform } from '../../lib/studio/recipe';
import type {
  CropTransform,
  OverlayLayer,
  StudioEditRecipe,
  StudioSessionPayload,
} from '../../lib/studio/types';

interface StudioCanvasStageProps {
  renderer: StudioCanvasRenderer;
  session: StudioSessionPayload;
  recipe: StudioEditRecipe;
  selectedLayerId: string | null;
  cropModeActive: boolean;
  cropTarget: 'composition' | number;
  onSelectLayer: (layerId: string | null) => void;
  onLiveUpdateLayer: (layerId: string, patch: Partial<OverlayLayer>) => void;
  onCommitLayerDrag: (dragStartRecipe: StudioEditRecipe) => void;
  onDeleteLayer: (layerId: string) => void;
  onLiveUpdateCrop: (nextCrop: CropTransform) => void;
  onCommitCropDrag: (dragStartRecipe: StudioEditRecipe) => void;
}

const PREVIEW_MAX_DIM = 780;

export function StudioCanvasStage({
  renderer,
  session,
  recipe,
  selectedLayerId,
  cropModeActive,
  cropTarget,
  onSelectLayer,
  onLiveUpdateLayer,
  onCommitLayerDrag,
  onDeleteLayer,
  onLiveUpdateCrop,
  onCommitCropDrag,
}: StudioCanvasStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const matRef = useRef<HTMLDivElement | null>(null);
  const stageBoxRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const renderTokenRef = useRef(0);
  const [canvasDims, setCanvasDims] = useState<{ width: number; height: number }>({
    width: 1200,
    height: 1280,
  });
  const [matInnerDims, setMatInnerDims] = useState<{ width: number; height: number } | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);

  const showInteractiveCrop = cropModeActive && cropTarget === 'composition';

  // Measure the available mat stage area so the canvas scales cleanly on mobile & desktop without vertical scrolling
  useEffect(() => {
    const el = matRef.current;
    if (!el) return;

    const measure = () => {
      const style = window.getComputedStyle(el);
      const padX =
        (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
      const padY =
        (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
      const innerW = Math.max(0, el.clientWidth - padX);
      const innerH = Math.max(0, el.clientHeight - padY);
      setMatInnerDims((prev) =>
        prev && prev.width === innerW && prev.height === innerH
          ? prev
          : { width: innerW, height: innerH }
      );
    };

    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }

    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Coalesced requestAnimationFrame Canvas rendering so rapid slider drags stay responsive
  useEffect(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
    }

    const token = ++renderTokenRef.current;
    rafRef.current = window.requestAnimationFrame(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      void renderer
        .renderToCanvas(canvas, session, recipe, {
          maxDimension: PREVIEW_MAX_DIM,
          applyCompositionCrop: !showInteractiveCrop,
        })
        .then((metrics) => {
          if (token !== renderTokenRef.current) return;
          setCanvasDims({ width: metrics.width, height: metrics.height });
          setRenderError(null);
        })
        .catch((err) => {
          if (token !== renderTokenRef.current) return;
          setRenderError(err instanceof Error ? err.message : 'Unable to render studio preview.');
        });
    });

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, [renderer, session, recipe, showInteractiveCrop]);

  const fittedStageBox = matInnerDims
    ? computeFittedStageBox(
        matInnerDims.width,
        matInnerDims.height,
        canvasDims.width,
        canvasDims.height
      )
    : null;
  const canvasAspect = `${canvasDims.width} / ${canvasDims.height}`;

  const layout = getPhotoboothLayout(recipe.layoutId);
  const fullOutputDims = computeRenderedDimensions(
    layout.canvasWidth,
    layout.canvasHeight,
    recipe.compositionCrop
  );
  const activeFilter = getFilterPreset(recipe.filterId);

  // Interactive pointer drag for Overlay layers (move, scale, rotate)
  const startLayerPointerOp = useCallback(
    (
      e: React.PointerEvent,
      layer: OverlayLayer,
      mode: 'move' | 'scale' | 'rotate'
    ) => {
      e.preventDefault();
      e.stopPropagation();
      onSelectLayer(layer.id);

      const box = stageBoxRef.current;
      if (!box) return;
      const rect = box.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const dragStartRecipe = recipe;
      const startX = e.clientX;
      const startY = e.clientY;
      const origX = layer.x;
      const origY = layer.y;
      const origScale = layer.scale;
      const origRot = layer.rotationDeg;

      const centerPxX = rect.left + layer.x * rect.width;
      const centerPxY = rect.top + layer.y * rect.height;
      const startAngle = Math.atan2(startY - centerPxY, startX - centerPxX);
      const startDist = Math.max(18, Math.hypot(startX - centerPxX, startY - centerPxY));

      const handleMove = (ev: PointerEvent) => {
        if (mode === 'move') {
          const dx = (ev.clientX - startX) / rect.width;
          const dy = (ev.clientY - startY) / rect.height;
          onLiveUpdateLayer(layer.id, {
            x: origX + dx,
            y: origY + dy,
          });
        } else if (mode === 'scale') {
          const dist = Math.max(12, Math.hypot(ev.clientX - centerPxX, ev.clientY - centerPxY));
          const ratio = dist / startDist;
          onLiveUpdateLayer(layer.id, {
            scale: Math.round(origScale * ratio * 100) / 100,
          });
        } else if (mode === 'rotate') {
          const angle = Math.atan2(ev.clientY - centerPxY, ev.clientX - centerPxX);
          const deltaDeg = ((angle - startAngle) * 180) / Math.PI;
          let nextDeg = Math.round(origRot + deltaDeg);
          while (nextDeg > 180) nextDeg -= 360;
          while (nextDeg < -180) nextDeg += 360;
          onLiveUpdateLayer(layer.id, { rotationDeg: nextDeg });
        }
      };

      const handleUp = () => {
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleUp);
        onCommitLayerDrag(dragStartRecipe);
      };

      window.addEventListener('pointermove', handleMove);
      window.addEventListener('pointerup', handleUp);
    },
    [recipe, onSelectLayer, onLiveUpdateLayer, onCommitLayerDrag]
  );

  // Interactive pointer drag for Composition Crop box (move or corner resize)
  const startCropPointerOp = useCallback(
    (
      e: React.PointerEvent,
      handle: 'move' | 'nw' | 'ne' | 'sw' | 'se'
    ) => {
      e.preventDefault();
      e.stopPropagation();

      const box = stageBoxRef.current;
      if (!box) return;
      const rect = box.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const dragStartRecipe = recipe;
      const orig = recipe.compositionCrop;
      const startX = e.clientX;
      const startY = e.clientY;

      const handleMove = (ev: PointerEvent) => {
        const dx = (ev.clientX - startX) / rect.width;
        const dy = (ev.clientY - startY) / rect.height;

        if (handle === 'move') {
          onLiveUpdateCrop(
            clampCropTransform({
              ...orig,
              x: Math.max(0, Math.min(1 - orig.w, orig.x + dx)),
              y: Math.max(0, Math.min(1 - orig.h, orig.y + dy)),
            })
          );
          return;
        }

        let nx = orig.x;
        let ny = orig.y;
        let nw = orig.w;
        let nh = orig.h;

        if (handle.includes('e')) {
          nw = Math.max(0.18, Math.min(1 - orig.x, orig.w + dx));
        }
        if (handle.includes('s')) {
          nh = Math.max(0.18, Math.min(1 - orig.y, orig.h + dy));
        }
        if (handle.includes('w')) {
          const right = orig.x + orig.w;
          nx = Math.max(0, Math.min(right - 0.18, orig.x + dx));
          nw = right - nx;
        }
        if (handle.includes('n')) {
          const bottom = orig.y + orig.h;
          ny = Math.max(0, Math.min(bottom - 0.18, orig.y + dy));
          nh = bottom - ny;
        }

        onLiveUpdateCrop(
          clampCropTransform({
            ...orig,
            x: nx,
            y: ny,
            w: nw,
            h: nh,
            aspectRatio: 'free',
          })
        );
      };

      const handleUp = () => {
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleUp);
        onCommitCropDrag(dragStartRecipe);
      };

      window.addEventListener('pointermove', handleMove);
      window.addEventListener('pointerup', handleUp);
    },
    [recipe, onLiveUpdateCrop, onCommitCropDrag]
  );

  const orderedLayers = [...recipe.layers].sort((a, b) => a.zIndex - b.zIndex);
  const compCrop = clampCropTransform(recipe.compositionCrop);

  return (
    <div className="flex flex-col gap-1 lg:gap-3 h-full min-h-0 lg:h-auto">
      {/* Main Studio Mat Stage */}
      <div
        ref={matRef}
        onClick={() => onSelectLayer(null)}
        className="relative flex-1 min-h-0 w-full rounded-xl lg:rounded-2xl bg-subtle border border-hairline p-2 sm:p-3 lg:p-6 flex items-center justify-center lg:min-h-[540px] lg:h-[68vh] select-none overflow-hidden"
      >
        {renderError ? (
          <p className="text-sm text-danger font-medium">{renderError}</p>
        ) : (
          <div
            ref={stageBoxRef}
            style={
              fittedStageBox
                ? {
                    width: `${fittedStageBox.width}px`,
                    height: `${fittedStageBox.height}px`,
                  }
                : { aspectRatio: canvasAspect }
            }
            className="relative max-h-full max-w-full shadow-md rounded-lg overflow-visible"
          >
            <canvas
              ref={canvasRef}
              data-testid="studio-preview-canvas"
              className="block w-full h-full rounded-lg border border-hairline"
            />

            {/* Interactive Overlay Hit Targets & Selected Layer Handles */}
            {!showInteractiveCrop ? (
              <div className="absolute inset-0 overflow-visible rounded-lg pointer-events-none">
                {orderedLayers.map((layer) => {
                  const selected = layer.id === selectedLayerId;
                  const boxWidthPct =
                    layer.kind === 'sticker'
                      ? Math.min(48, Math.max(12, 14 * layer.scale))
                      : Math.min(
                          85,
                          Math.max(
                            18,
                            ((layer.text.length || 4) * layer.fontSize * layer.scale) / 56
                          )
                        );
                  const boxHeightPct =
                    layer.kind === 'sticker'
                      ? Math.min(48, Math.max(12, 14 * layer.scale))
                      : Math.min(40, Math.max(8, (layer.fontSize * layer.scale) / 7.2));

                  return (
                    <div
                      key={layer.id}
                      data-testid={`canvas-layer-handle-${layer.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectLayer(layer.id);
                      }}
                      onPointerDown={(e) => startLayerPointerOp(e, layer, 'move')}
                      style={{
                        left: `${layer.x * 100}%`,
                        top: `${layer.y * 100}%`,
                        width: `${boxWidthPct}%`,
                        height: `${boxHeightPct}%`,
                        transform: `translate(-50%, -50%) rotate(${layer.rotationDeg}deg)`,
                      }}
                      className={[
                        'absolute pointer-events-auto cursor-move rounded-md transition-colors min-h-[42px] min-w-[68px]',
                        selected
                          ? 'ring-2 ring-shutter bg-shutter/5'
                          : 'hover:ring-1 hover:ring-shutter/50',
                      ].join(' ')}
                    >
                      {selected ? (
                        <>
                          {/* Top Rotate Handle */}
                          <button
                            type="button"
                            aria-label="Rotate selected layer"
                            onPointerDown={(e) => startLayerPointerOp(e, layer, 'rotate')}
                            className="absolute -top-8 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-surface border border-shutter text-shutter shadow-xs flex items-center justify-center cursor-grab active:cursor-grabbing"
                          >
                            <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>

                          {/* Top-Right Delete Handle */}
                          <button
                            type="button"
                            aria-label="Delete selected layer"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteLayer(layer.id);
                            }}
                            className="absolute -top-3.5 -right-3.5 w-7 h-7 rounded-full bg-danger text-white shadow-xs flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>

                          {/* Bottom-Right Resize Handle */}
                          <button
                            type="button"
                            aria-label="Resize selected layer"
                            onPointerDown={(e) => startLayerPointerOp(e, layer, 'scale')}
                            className="absolute -bottom-3 -right-3 w-7 h-7 rounded-full bg-shutter text-shutter-ink shadow-xs flex items-center justify-center cursor-nwse-resize"
                          >
                            <Move className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : null}

            {/* Interactive Composition Crop Overlay */}
            {showInteractiveCrop ? (
              <div className="absolute inset-0 rounded-lg overflow-hidden">
                {/* Darkened outer matte */}
                <div
                  className="absolute inset-0 bg-black/45 pointer-events-none"
                  style={{
                    clipPath: `polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% ${compCrop.y * 100}%, ${compCrop.x * 100}% ${compCrop.y * 100}%, ${compCrop.x * 100}% ${(compCrop.y + compCrop.h) * 100}%, ${(compCrop.x + compCrop.w) * 100}% ${(compCrop.y + compCrop.h) * 100}%, ${(compCrop.x + compCrop.w) * 100}% ${compCrop.y * 100}%, 0% ${compCrop.y * 100}%)`,
                  }}
                />
                {/* Draggable Crop Box */}
                <div
                  data-testid="studio-crop-overlay-box"
                  onPointerDown={(e) => startCropPointerOp(e, 'move')}
                  style={{
                    left: `${compCrop.x * 100}%`,
                    top: `${compCrop.y * 100}%`,
                    width: `${compCrop.w * 100}%`,
                    height: `${compCrop.h * 100}%`,
                  }}
                  className="absolute border-2 border-white shadow-sm cursor-move"
                >
                  {/* Rule of thirds guide lines */}
                  <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none">
                    {Array.from({ length: 9 }).map((_, idx) => (
                      <div key={idx} className="border border-white/25" />
                    ))}
                  </div>
                  {/* 4 Corner Handles */}
                  {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
                    <button
                      key={corner}
                      type="button"
                      aria-label={`Resize crop ${corner}`}
                      onPointerDown={(e) => startCropPointerOp(e, corner)}
                      className={[
                        'absolute w-5 h-5 rounded-full bg-shutter border-2 border-white shadow cursor-pointer',
                        corner === 'nw' ? '-top-2.5 -left-2.5 cursor-nwse-resize' : '',
                        corner === 'ne' ? '-top-2.5 -right-2.5 cursor-nesw-resize' : '',
                        corner === 'sw' ? '-bottom-2.5 -left-2.5 cursor-nesw-resize' : '',
                        corner === 'se' ? '-bottom-2.5 -right-2.5 cursor-nwse-resize' : '',
                      ].join(' ')}
                    />
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* Plain Editorial Metadata Bar (Zero Pills — compact single line on mobile) */}
      <div className="shrink-0 flex items-center justify-between gap-2 px-1 text-[10px] lg:text-xs font-mono text-muted">
        <span className="truncate">
          {layout.name} · {fullOutputDims.width}×{fullOutputDims.height}
          {recipe.compositionCrop.rotationDeg !== 0
            ? ` · ${recipe.compositionCrop.rotationDeg}°`
            : ''}
        </span>
        <span className="truncate shrink-0">
          {activeFilter.name}
          {recipe.filterId !== 'original' ? ` ${recipe.filterIntensity}%` : ''}
          {recipe.layers.length > 0
            ? ` · ${recipe.layers.length} ${recipe.layers.length === 1 ? 'layer' : 'layers'}`
            : ''}
        </span>
      </div>
    </div>
  );
}
