import type { QuadCorners } from './documentScannerCV';

export type QuadCornerKey = 'topLeft' | 'topRight' | 'bottomRight' | 'bottomLeft';

export interface StageRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ViewportSize {
  width: number;
  height: number;
}

export interface LoupePlacement {
  left: number;
  top: number;
  placement: 'above' | 'below' | 'left' | 'right';
}

export interface LoupeImageMetrics {
  width: number;
  height: number;
  left: number;
  top: number;
}

export const CORNER_KEYS: QuadCornerKey[] = [
  'topLeft',
  'topRight',
  'bottomRight',
  'bottomLeft',
];

export const CORNER_LABELS: Record<QuadCornerKey, string> = {
  topLeft: 'TL',
  topRight: 'TR',
  bottomRight: 'BR',
  bottomLeft: 'BL',
};

/**
 * Finds the nearest corner handle within a screen-pixel proximity radius.
 * Returns null if the cursor is not close enough to any corner.
 */
export function findNearestCorner(
  clientX: number,
  clientY: number,
  corners: QuadCorners,
  rect: StageRect,
  radiusPx = 42
): QuadCornerKey | null {
  if (rect.width <= 0 || rect.height <= 0 || radiusPx <= 0) return null;
  let bestKey: QuadCornerKey | null = null;
  let bestDistSq = radiusPx * radiusPx;

  for (const key of CORNER_KEYS) {
    const pt = corners[key];
    const cx = rect.left + pt.x * rect.width;
    const cy = rect.top + pt.y * rect.height;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const distSq = dx * dx + dy * dy;
    if (distSq <= bestDistSq) {
      bestDistSq = distSq;
      bestKey = key;
    }
  }

  return bestKey;
}

/**
 * Computes viewport-fixed (left, top) coordinates for the circular magnifier loupe
 * so it sits cleanly adjacent to the active corner without covering it or clipping
 * outside the viewport edges.
 */
export function computeLoupePlacement(
  anchorX: number,
  anchorY: number,
  loupeSize: number,
  viewport: ViewportSize,
  options?: { gap?: number; margin?: number; preferOppositeOf?: QuadCornerKey }
): LoupePlacement {
  const gap = options?.gap ?? 26;
  const margin = options?.margin ?? 12;
  const badgeHeight = 24;
  const totalHeight = loupeSize + badgeHeight;

  const canFitAbove = anchorY - gap - loupeSize >= margin;
  const canFitBelow = anchorY + gap + totalHeight <= viewport.height - margin;

  let top: number;
  let placement: LoupePlacement['placement'] = 'above';
  let left = anchorX - loupeSize / 2;

  const isTopCorner =
    options?.preferOppositeOf === 'topLeft' || options?.preferOppositeOf === 'topRight';

  if (!isTopCorner && canFitAbove) {
    top = anchorY - gap - loupeSize;
    placement = 'above';
  } else if (isTopCorner && canFitBelow) {
    top = anchorY + gap;
    placement = 'below';
  } else if (canFitAbove) {
    top = anchorY - gap - loupeSize;
    placement = 'above';
  } else if (canFitBelow) {
    top = anchorY + gap;
    placement = 'below';
  } else {
    // Tight vertical space: place to the left or right of the corner
    const canFitRight = anchorX + gap + loupeSize <= viewport.width - margin;
    if (canFitRight) {
      left = anchorX + gap;
      placement = 'right';
    } else {
      left = anchorX - gap - loupeSize;
      placement = 'left';
    }
    top = anchorY - loupeSize / 2;
  }

  // Gently offset diagonally so top/bottom corners feel even clearer when there's room
  if (placement === 'above' || placement === 'below') {
    if (options?.preferOppositeOf === 'topLeft' || options?.preferOppositeOf === 'bottomLeft') {
      left = anchorX + gap * 0.45;
    } else if (
      options?.preferOppositeOf === 'topRight' ||
      options?.preferOppositeOf === 'bottomRight'
    ) {
      left = anchorX - loupeSize - gap * 0.45;
    }
  }

  const maxLeft = Math.max(margin, viewport.width - loupeSize - margin);
  const maxTop = Math.max(margin, viewport.height - totalHeight - margin);

  return {
    left: Math.min(maxLeft, Math.max(margin, Math.round(left))),
    top: Math.min(maxTop, Math.max(margin, Math.round(top))),
    placement,
  };
}

/**
 * Computes exact pixel size and offset for an <img> / matching <svg> rendered inside
 * the circular loupe so that normalized corner (nx, ny) lands dead-center under the crosshair.
 */
export function computeLoupeImageMetrics(
  nx: number,
  ny: number,
  stageWidth: number,
  stageHeight: number,
  loupeSize: number,
  zoomFactor: number
): LoupeImageMetrics {
  const width = stageWidth * zoomFactor;
  const height = stageHeight * zoomFactor;
  const center = loupeSize / 2;
  return {
    width,
    height,
    left: center - nx * width,
    top: center - ny * height,
  };
}
