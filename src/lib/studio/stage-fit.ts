export interface FittedStageBox {
  width: number;
  height: number;
}

/**
 * Computes the largest pixel rectangle with `contentWidth / contentHeight` aspect ratio
 * that fits completely inside `(containerWidth, containerHeight)` without clipping or distortion.
 */
export function computeFittedStageBox(
  containerWidth: number,
  containerHeight: number,
  contentWidth: number,
  contentHeight: number
): FittedStageBox | null {
  if (
    !Number.isFinite(containerWidth) ||
    !Number.isFinite(containerHeight) ||
    !Number.isFinite(contentWidth) ||
    !Number.isFinite(contentHeight) ||
    containerWidth <= 0 ||
    containerHeight <= 0 ||
    contentWidth <= 0 ||
    contentHeight <= 0
  ) {
    return null;
  }

  const contentAspect = contentWidth / contentHeight;
  const containerAspect = containerWidth / containerHeight;

  if (containerAspect > contentAspect) {
    const height = Math.floor(containerHeight);
    const width = Math.max(1, Math.floor(height * contentAspect));
    return { width, height };
  }

  const width = Math.floor(containerWidth);
  const height = Math.max(1, Math.floor(width / contentAspect));
  return { width, height };
}
