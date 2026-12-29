import * as pdfjsLib from 'pdfjs-dist';
import { PDFDocument } from 'pdf-lib';

// Configure local bundled PDF.js worker (zero external CDN dependency)
pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

export interface Point2D {
  /** Normalized [0..1] coordinate relative to image width / height */
  x: number;
  y: number;
}

export interface QuadCorners {
  topLeft: Point2D;
  topRight: Point2D;
  bottomRight: Point2D;
  bottomLeft: Point2D;
}

export type EnhancementMode = 'auto' | 'original' | 'crisp';
export type ShadowLevel = 'low' | 'medium' | 'high';
export type EdgeSensitivity = 'standard' | 'high' | 'strict';

export interface AiDocumentAnalysis {
  documentType: string;
  side: 'front' | 'back' | 'single' | 'unknown';
  confidence: number;
  rotationDegrees: 0 | 90 | 180 | 270;
  corners: {
    topLeft: { x: number; y: number };
    topRight: { x: number; y: number };
    bottomRight: { x: number; y: number };
    bottomLeft: { x: number; y: number };
  };
  isBlurry: boolean;
  isIncomplete: boolean;
  hasMultipleDocuments: boolean;
  qualityHintEn: string;
  qualityHintMr: string;
}

export interface CvDetectionResult {
  corners: QuadCorners;
  confidence: number; // 0..100
  areaRatio: number;
  sharpnessScore: number;
  meanBrightness: number;
  shadowScore: number; // 0..100 uneven lighting indicator
  tiltAngleDeg: number;
  estimatedFormFactor: 'id-card' | 'a4-portrait' | 'a4-landscape' | 'document';
  isBlurryLocal: boolean;
  isDarkLocal: boolean;
  hasShadowLocal: boolean;
  hasMultipleLocal: boolean;
  methodUsed: 'adaptive-color' | 'otsu-contrast' | 'canny-edge' | 'fallback';
}

export interface EnhanceOptions {
  mode: EnhancementMode;
  shadowRemovalEnabled: boolean;
  shadowLevel: ShadowLevel;
  brightness: number; // 70..140, default 102
  contrast: number; // 70..150, default 106
  sharpness: number; // 0..100, default 36
  shadowReduction: number; // 0..100 legacy numeric mirror
}

export const SHADOW_LEVEL_STRENGTH: Record<ShadowLevel, number> = {
  low: 38,
  medium: 68,
  high: 94,
};

export const DEFAULT_ENHANCE: EnhanceOptions = {
  mode: 'auto',
  shadowRemovalEnabled: true,
  shadowLevel: 'medium',
  brightness: 102,
  contrast: 106,
  sharpness: 36,
  shadowReduction: 68,
};

export interface CardOffsetMm {
  xMm: number;
  yMm: number;
}

export interface IdCardA4LayoutOptions {
  orientation: 'vertical' | 'horizontal';
  sizeMode: 'iso-id' | 'large-id' | 'auto-fit';
  spacingMm: number; // 4..40
  marginMm: number; // 8..30
  showCutGuides: boolean;
  frontOffset?: CardOffsetMm;
  backOffset?: CardOffsetMm;
  dpi?: number;
}

export const DEFAULT_ID_A4_OPTIONS: IdCardA4LayoutOptions = {
  orientation: 'vertical',
  sizeMode: 'iso-id',
  spacingMm: 14,
  marginMm: 15,
  showCutGuides: true,
  frontOffset: { xMm: 0, yMm: 0 },
  backOffset: { xMm: 0, yMm: 0 },
  dpi: 300,
};

/**
 * Loads an uploaded image file (JPG/PNG/WEBP) or PDF file into one or more full-resolution Data URLs.
 */
export async function decodeUploadedDocument(
  file: File,
  maxPages = 2
): Promise<{ dataUrl: string; width: number; height: number; pageIndex: number }[]> {
  const isPdf =
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

  if (isPdf) {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
    const count = Math.min(pdf.numPages, maxPages);
    const results: { dataUrl: string; width: number; height: number; pageIndex: number }[] = [];

    for (let p = 1; p <= count; p++) {
      const page = await pdf.getPage(p);
      const viewport = page.getViewport({ scale: 2.2 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      results.push({
        dataUrl: canvas.toDataURL('image/png'),
        width: canvas.width,
        height: canvas.height,
        pageIndex: p,
      });
    }
    return results;
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });

  const img = await loadImageFromDataUrl(dataUrl);
  return [
    {
      dataUrl,
      width: img.naturalWidth,
      height: img.naturalHeight,
      pageIndex: 1,
    },
  ];
}

export function loadImageFromDataUrl(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image'));
    img.src = dataUrl;
  });
}

/**
 * Produces a lightweight JPEG base64 thumbnail (max 1024px) for optional Gemini Vision classification.
 */
export function createAiAnalysisThumbnail(img: HTMLImageElement): {
  base64: string;
  mimeType: 'image/jpeg';
} {
  const maxDim = 1024;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const dataUrl = c.toDataURL('image/jpeg', 0.82);
  return {
    base64: dataUrl.split(',')[1],
    mimeType: 'image/jpeg',
  };
}

/**
 * Optional backend Gemini Vision classification (ONLY runs when user explicitly checks AI consent).
 */
export async function analyzeDocumentWithGemini(
  img: HTMLImageElement,
  expectedSide: 'front' | 'back' | 'auto',
  consentGiven: boolean
): Promise<{ analysis: AiDocumentAnalysis | null; error?: string }> {
  if (!consentGiven) {
    return { analysis: null };
  }
  try {
    const { base64, mimeType } = createAiAnalysisThumbnail(img);
    const resp = await fetch('/api/document/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageBase64: base64,
        mimeType,
        consentGiven: true,
        expectedSide,
      }),
    });
    const payload = (await resp.json()) as { analysis?: AiDocumentAnalysis; error?: string };
    if (!resp.ok || !payload.analysis) {
      return { analysis: null, error: payload.error || 'AI analysis unavailable' };
    }
    return { analysis: payload.analysis };
  } catch {
    return {
      analysis: null,
      error: 'Could not reach AI classification endpoint. Local CV detection used.',
    };
  }
}

/* ============================================================================
 * FEATURE 1: MULTI-STRATEGY SMART EDGE DETECTION ENGINE
 * Combines Illumination-Invariant Normalization, Adaptive Border Color Distance,
 * Dual-Polarity Otsu Thresholding, Sobel-Canny Edge Contours, Connected Component
 * Selection, Convex Hull, Douglas-Peucker 4-Corner Fitting & Aspect Classification
 * ============================================================================ */

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function cross(o: Point2D, a: Point2D, b: Point2D): number {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}

function convexHull(points: Point2D[]): Point2D[] {
  if (points.length <= 3) return points;
  const sorted = [...points].sort((a, b) => (a.x === b.x ? a.y - b.y : a.x - b.x));
  const lower: Point2D[] = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper: Point2D[] = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

/**
 * Reduces a convex polygon hull to the 4 sharpest quadrilateral vertices that maximize enclosed area
 * (far more accurate than naive sum/diff on heavily rotated or perspective-tilted cards!).
 */
function fitBestQuadFromHull(hull: Point2D[]): QuadCorners {
  if (hull.length <= 4) {
    return orderQuadCorners(hull);
  }

  // First downsample very dense hulls evenly to <= 28 vertices for fast exact search
  let verts = hull;
  if (verts.length > 28) {
    const step = verts.length / 28;
    const sampled: Point2D[] = [];
    for (let i = 0; i < 28; i++) {
      sampled.push(verts[Math.floor(i * step)]);
    }
    verts = sampled;
  }

  // Find maximum-area inscribed quadrilateral on the convex hull (handles 15°-45° tilted cards!)
  const n = verts.length;
  let bestArea = -1;
  let bestPts: Point2D[] = [verts[0], verts[1], verts[2], verts[3]];

  for (let a = 0; a < n - 3; a++) {
    for (let c = a + 2; c < n - 1; c++) {
      // Best b between a+1..c-1
      let maxTri1 = -1;
      let bestB = a + 1;
      for (let b = a + 1; b < c; b++) {
        const area1 = Math.abs(cross(verts[a], verts[b], verts[c]));
        if (area1 > maxTri1) {
          maxTri1 = area1;
          bestB = b;
        }
      }
      // Best d between c+1..n-1
      let maxTri2 = -1;
      let bestD = c + 1;
      for (let d = c + 1; d < n; d++) {
        const area2 = Math.abs(cross(verts[a], verts[c], verts[d]));
        if (area2 > maxTri2) {
          maxTri2 = area2;
          bestD = d;
        }
      }
      const total = maxTri1 + maxTri2;
      if (total > bestArea) {
        bestArea = total;
        bestPts = [verts[a], verts[bestB], verts[c], verts[bestD]];
      }
    }
  }

  return orderQuadCorners(bestPts);
}

export function orderQuadCorners(pts: Point2D[]): QuadCorners {
  if (pts.length === 0) {
    return {
      topLeft: { x: 0.03, y: 0.03 },
      topRight: { x: 0.97, y: 0.03 },
      bottomRight: { x: 0.97, y: 0.97 },
      bottomLeft: { x: 0.03, y: 0.97 },
    };
  }

  // Sort by centroid polar angle (clockwise in screen space) then rotate so TL is first
  const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
  const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;

  const unique = pts.length === 4 ? [...pts] : [
    pts.reduce((a, b) => (a.x + a.y < b.x + b.y ? a : b)),
    pts.reduce((a, b) => (a.x - a.y > b.x - b.y ? a : b)),
    pts.reduce((a, b) => (a.x + a.y > b.x + b.y ? a : b)),
    pts.reduce((a, b) => (a.x - a.y < b.x - b.y ? a : b)),
  ];

  // Clockwise sort around centroid (y increases downward)
  unique.sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));

  // Rotate cyclic order so topLeft (smallest x+y) is index 0
  let tlIdx = 0;
  let minSum = Infinity;
  for (let i = 0; i < 4; i++) {
    const s = unique[i].x + unique[i].y;
    if (s < minSum) {
      minSum = s;
      tlIdx = i;
    }
  }

  const ordered = [
    unique[tlIdx],
    unique[(tlIdx + 1) % 4],
    unique[(tlIdx + 2) % 4],
    unique[(tlIdx + 3) % 4],
  ];

  return {
    topLeft: { x: clamp01(ordered[0].x), y: clamp01(ordered[0].y) },
    topRight: { x: clamp01(ordered[1].x), y: clamp01(ordered[1].y) },
    bottomRight: { x: clamp01(ordered[2].x), y: clamp01(ordered[2].y) },
    bottomLeft: { x: clamp01(ordered[3].x), y: clamp01(ordered[3].y) },
  };
}

export function quadArea(q: QuadCorners): number {
  const pts = [q.topLeft, q.topRight, q.bottomRight, q.bottomLeft];
  let sum = 0;
  for (let i = 0; i < 4; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % 4];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) * 0.5;
}

export function isConvexQuad(q: QuadCorners): boolean {
  const pts = [q.topLeft, q.topRight, q.bottomRight, q.bottomLeft];
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const c = cross(pts[i], pts[(i + 1) % 4], pts[(i + 2) % 4]);
    if (Math.abs(c) < 1e-6) return false;
    const s = c > 0 ? 1 : -1;
    if (sign === 0) sign = s;
    else if (sign !== s) return false;
  }
  return true;
}

function computeOtsuThreshold(gray: Float32Array): number {
  const hist = new Int32Array(256);
  const total = gray.length;
  for (let i = 0; i < total; i++) {
    const b = Math.max(0, Math.min(255, Math.round(gray[i])));
    hist[b]++;
  }
  let sumAll = 0;
  for (let t = 0; t < 256; t++) sumAll += t * hist[t];

  let sumB = 0;
  let wB = 0;
  let maxVar = -1;
  let threshold = 128;

  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (wB === 0) continue;
    const wF = total - wB;
    if (wF === 0) break;
    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sumAll - sumB) / wF;
    const betweenVar = wB * wF * (mB - mF) * (mB - mF);
    if (betweenVar > maxVar) {
      maxVar = betweenVar;
      threshold = t;
    }
  }
  return threshold;
}

interface CandidateQuadResult {
  quad: QuadCorners;
  confidence: number;
  areaRatio: number;
  hasMultiple: boolean;
  score: number;
  edgeSupport: number;
  minSideSupport: number;
  method: 'adaptive-color' | 'otsu-contrast' | 'canny-edge';
}

interface EdgeStats {
  meanSupport: number;
  minSideSupport: number;
  sideSupports: [number, number, number, number];
  polarityConsistency: number;
  edgeColorDiff: number;
  outsideQuietness: number;
  outNonBgRatio: number;
}

/**
 * Fast separable symmetric morphological closing (dilate r -> erode r).
 * Unlike asymmetric dilate/erode, symmetric closing preserves exact card boundaries.
 */
function symmetricClose(rawMask: Uint8Array, w: number, h: number, radius: number): Uint8Array {
  if (radius <= 0) return rawMask;
  const total = w * h;
  const dH = new Uint8Array(total);
  const dilate = new Uint8Array(total);
  const eH = new Uint8Array(total);
  const closed = new Uint8Array(total);

  // Horizontal dilate
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      let any = 0;
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(w - 1, x + radius);
      for (let xx = x0; xx <= x1; xx++) {
        if (rawMask[row + xx]) {
          any = 1;
          break;
        }
      }
      dH[row + x] = any;
    }
  }
  // Vertical dilate
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(h - 1, y + radius);
    for (let x = 0; x < w; x++) {
      let any = 0;
      for (let yy = y0; yy <= y1; yy++) {
        if (dH[yy * w + x]) {
          any = 1;
          break;
        }
      }
      dilate[y * w + x] = any;
    }
  }
  // Horizontal erode
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      let all = 1;
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(w - 1, x + radius);
      for (let xx = x0; xx <= x1; xx++) {
        if (!dilate[row + xx]) {
          all = 0;
          break;
        }
      }
      eH[row + x] = all;
    }
  }
  // Vertical erode
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(h - 1, y + radius);
    for (let x = 0; x < w; x++) {
      let all = 1;
      for (let yy = y0; yy <= y1; yy++) {
        if (!eH[yy * w + x]) {
          all = 0;
          break;
        }
      }
      closed[y * w + x] = all;
    }
  }
  return closed;
}

/**
 * Flood-fills from the outer image perimeter through non-edge pixels to find
 * exterior background, returning the solid enclosed interior mask.
 */
function floodFillEnclosedInterior(edgeMask: Uint8Array, w: number, h: number): Uint8Array {
  const total = w * h;
  const exterior = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const push = (idx: number) => {
    if (!exterior[idx] && !edgeMask[idx]) {
      exterior[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    push(x);
    push((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    push(y * w);
    push(y * w + (w - 1));
  }

  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % w;
    const cy = (cur - cx) / w;
    if (cx > 0) push(cur - 1);
    if (cx < w - 1) push(cur + 1);
    if (cy > 0) push(cur - w);
    if (cy < h - 1) push(cur + w);
  }

  const interior = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    if (!exterior[i]) interior[i] = 1;
  }
  return interior;
}

function medianValue(vals: number[]): number {
  if (vals.length === 0) return 0;
  const sorted = [...vals].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) * 0.5;
}

/**
 * Evaluates directional edge alignment, consistent brightness/color polarity across all 4 sides,
 * inner-vs-outer color contrast, and outside clutter (to avoid cropping inner headers/photos).
 */
function measureQuadEdgeStats(
  quad: QuadCorners,
  data: Uint8ClampedArray,
  w: number,
  h: number,
  gxArr: Float32Array,
  gyArr: Float32Array,
  gradMag: Float32Array,
  adaptiveThresh: number,
  bgRGB: [number, number, number]
): EdgeStats {
  const edges: [Point2D, Point2D][] = [
    [quad.topLeft, quad.topRight],
    [quad.topRight, quad.bottomRight],
    [quad.bottomRight, quad.bottomLeft],
    [quad.bottomLeft, quad.topLeft],
  ];

  const sideSupports: [number, number, number, number] = [0, 0, 0, 0];
  let totalPosPol = 0;
  let totalNegPol = 0;
  let colorDiffSum = 0;
  let colorDiffCount = 0;

  const sampleRGB = (px: number, py: number): [number, number, number] => {
    const sx = Math.max(0, Math.min(w - 1, Math.round(px)));
    const sy = Math.max(0, Math.min(h - 1, Math.round(py)));
    const p = (sy * w + sx) * 4;
    return [data[p], data[p + 1], data[p + 2]];
  };

  for (let ei = 0; ei < 4; ei++) {
    const [p1, p2] = edges[ei];
    const x1 = p1.x * w;
    const y1 = p1.y * h;
    const x2 = p2.x * w;
    const y2 = p2.y * h;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 8) continue;

    // Outward normal for clockwise quad in screen coords (y down)
    const nx = dy / len;
    const ny = -dx / len;

    let hits = 0;
    let samples = 0;
    for (let t = 0.08; t <= 0.92; t += 0.056) {
      const bx = x1 + dx * t;
      const by = y1 + dy * t;
      samples++;

      // Search +/- 3px along normal for strongest aligned directional edge
      let bestAligned = 0;
      let bestSigned = 0;
      for (let off = -3; off <= 3; off++) {
        const sx = Math.max(1, Math.min(w - 2, Math.round(bx + nx * off)));
        const sy = Math.max(1, Math.min(h - 2, Math.round(by + ny * off)));
        const idx = sy * w + sx;
        const mag = gradMag[idx];
        if (mag < 1) continue;
        // Outward gradient dot product (negative = bright inside, dark outside)
        const dot = gxArr[idx] * nx + gyArr[idx] * ny;
        const absDot = Math.abs(dot);
        if (absDot > bestAligned) {
          bestAligned = absDot;
          bestSigned = dot;
        }
      }

      // Measure RGB step across boundary (inside 6px vs outside 6px)
      const [ir, ig, ib] = sampleRGB(bx - nx * 6, by - ny * 6);
      const [or, og, ob] = sampleRGB(bx + nx * 6, by + ny * 6);
      const cDiff = Math.hypot(ir - or, ig - og, ib - ob);
      colorDiffSum += cDiff;
      colorDiffCount++;

      // Count hit if EITHER aligned Sobel gradient is strong OR clean RGB jump exists across the edge
      if (bestAligned >= adaptiveThresh || (cDiff >= 26 && bestAligned >= adaptiveThresh * 0.45)) {
        hits++;
        if (bestSigned < 0) totalPosPol++;
        else totalNegPol++;
      }
    }
    sideSupports[ei] = hits / Math.max(1, samples);
  }

  const meanSupport = (sideSupports[0] + sideSupports[1] + sideSupports[2] + sideSupports[3]) * 0.25;
  const minSideSupport = Math.min(...sideSupports);
  const totalHits = totalPosPol + totalNegPol;
  const polarityConsistency =
    totalHits > 0 ? Math.max(totalPosPol, totalNegPol) / totalHits : 0;
  const edgeColorDiff = colorDiffSum / Math.max(1, colorDiffCount);

  // Measure "outside quietness" — if lots of text/graphics exist strictly outside the quad,
  // we might have accidentally cropped onto an internal header/photo/QR box!
  const pts = [quad.topLeft, quad.topRight, quad.bottomRight, quad.bottomLeft];
  const pointInQuad = (px: number, py: number): boolean => {
    for (let i = 0; i < 4; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % 4];
      if ((b.x - a.x) * (py - a.y) - (b.y - a.y) * (px - a.x) < 0) return false;
    }
    return true;
  };
  let outStrong = 0;
  let outNonBg = 0;
  let outTotal = 0;
  const stepX = Math.max(2, Math.floor(w / 70));
  const stepY = Math.max(2, Math.floor(h / 70));
  for (let y = 2; y < h - 2; y += stepY) {
    for (let x = 2; x < w - 2; x += stepX) {
      if (!pointInQuad(x / w, y / h)) {
        outTotal++;
        const idx = y * w + x;
        if (gradMag[idx] > adaptiveThresh * 1.15) outStrong++;
        const p = idx * 4;
        const dBg = Math.hypot(
          data[p] - bgRGB[0],
          data[p + 1] - bgRGB[1],
          data[p + 2] - bgRGB[2]
        );
        if (dBg > 32) outNonBg++;
      }
    }
  }
  const outEdgeDensity = outTotal > 0 ? outStrong / outTotal : 0;
  const outNonBgRatio = outTotal > 0 ? outNonBg / outTotal : 0;
  const outsideQuietness = Math.max(0, Math.min(1, 1 - outEdgeDensity * 3.2));

  return {
    meanSupport,
    minSideSupport,
    sideSupports,
    polarityConsistency,
    edgeColorDiff,
    outsideQuietness,
    outNonBgRatio,
  };
}

/**
 * Fits a robust straight line to 2D points using median slope (Theil-Sen-lite) + median offset
 * so outlier edge points (fingers, shadows, text near border) cannot pull the line off the card edge.
 */
function fitRobustLine(pts: [number, number][]): { nx: number; ny: number; d: number } | null {
  if (pts.length < 4) return null;
  // Determine dominant axis
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of pts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const isHorizontal = maxX - minX >= maxY - minY;
  const slopes: number[] = [];
  const step = Math.max(1, Math.floor(pts.length / 10));
  for (let i = 0; i < pts.length; i += step) {
    for (let j = i + step; j < pts.length; j += step) {
      const dx = pts[j][0] - pts[i][0];
      const dy = pts[j][1] - pts[i][1];
      if (isHorizontal) {
        if (Math.abs(dx) > 4) slopes.push(dy / dx);
      } else {
        if (Math.abs(dy) > 4) slopes.push(dx / dy);
      }
    }
  }
  if (slopes.length === 0) return null;
  const m = medianValue(slopes);
  let nx: number, ny: number;
  if (isHorizontal) {
    const len = Math.hypot(-m, 1);
    nx = -m / len;
    ny = 1 / len;
  } else {
    const len = Math.hypot(1, -m);
    nx = 1 / len;
    ny = -m / len;
  }
  const offsets = pts.map(([x, y]) => nx * x + ny * y);
  const d = medianValue(offsets);
  return { nx, ny, d };
}

function intersectLines(
  l1: { nx: number; ny: number; d: number },
  l2: { nx: number; ny: number; d: number }
): [number, number] | null {
  const det = l1.nx * l2.ny - l2.nx * l1.ny;
  if (Math.abs(det) < 1e-4) return null;
  const x = (l1.d * l2.ny - l2.d * l1.ny) / det;
  const y = (l1.nx * l2.d - l2.nx * l1.d) / det;
  return [x, y];
}

/**
 * Snaps each of the 4 quad sides onto the exact nearest strong directional Sobel edge
 * and computes crisp corner intersections.
 */
function refineQuadEdges(
  quad: QuadCorners,
  w: number,
  h: number,
  gxArr: Float32Array,
  gyArr: Float32Array,
  gradMag: Float32Array,
  adaptiveThresh: number
): QuadCorners {
  const pts: Point2D[] = [quad.topLeft, quad.topRight, quad.bottomRight, quad.bottomLeft];
  const lines: ({ nx: number; ny: number; d: number } | null)[] = [null, null, null, null];

  for (let ei = 0; ei < 4; ei++) {
    const p1 = pts[ei];
    const p2 = pts[(ei + 1) % 4];
    const x1 = p1.x * w;
    const y1 = p1.y * h;
    const x2 = p2.x * w;
    const y2 = p2.y * h;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 16) continue;
    const nx = dy / len;
    const ny = -dx / len;

    const edgePts: [number, number][] = [];
    for (let t = 0.1; t <= 0.9; t += 0.045) {
      const bx = x1 + dx * t;
      const by = y1 + dy * t;
      let bestScore = 0;
      let bestPt: [number, number] | null = null;
      for (let off = -6; off <= 6; off++) {
        const sx = Math.max(1, Math.min(w - 2, Math.round(bx + nx * off)));
        const sy = Math.max(1, Math.min(h - 2, Math.round(by + ny * off)));
        const idx = sy * w + sx;
        const mag = gradMag[idx];
        if (mag < adaptiveThresh * 0.65) continue;
        const aligned = Math.abs(gxArr[idx] * nx + gyArr[idx] * ny);
        // Gentle preference for edge closest to initial mask boundary
        const weight = 1 - Math.abs(off) * 0.04;
        const s = aligned * weight;
        if (s > bestScore) {
          bestScore = s;
          bestPt = [sx, sy];
        }
      }
      if (bestPt && bestScore >= adaptiveThresh * 0.6) {
        edgePts.push(bestPt);
      }
    }

    lines[ei] = fitRobustLine(edgePts);
  }

  if (!lines[0] || !lines[1] || !lines[2] || !lines[3]) return quad;

  const newTL = intersectLines(lines[3], lines[0]);
  const newTR = intersectLines(lines[0], lines[1]);
  const newBR = intersectLines(lines[1], lines[2]);
  const newBL = intersectLines(lines[2], lines[3]);
  if (!newTL || !newTR || !newBR || !newBL) return quad;

  const refined: QuadCorners = {
    topLeft: { x: clamp01(newTL[0] / w), y: clamp01(newTL[1] / h) },
    topRight: { x: clamp01(newTR[0] / w), y: clamp01(newTR[1] / h) },
    bottomRight: { x: clamp01(newBR[0] / w), y: clamp01(newBR[1] / h) },
    bottomLeft: { x: clamp01(newBL[0] / w), y: clamp01(newBL[1] / h) },
  };

  if (!isConvexQuad(refined)) return quad;

  // Reject refinement if any corner jumped too wildly (> 7.5% of image dimension)
  const origArr = [quad.topLeft, quad.topRight, quad.bottomRight, quad.bottomLeft];
  const refArr = [refined.topLeft, refined.topRight, refined.bottomRight, refined.bottomLeft];
  for (let i = 0; i < 4; i++) {
    if (Math.hypot(refArr[i].x - origArr[i].x, refArr[i].y - origArr[i].y) > 0.075) {
      return quad;
    }
  }

  return refined;
}

function evaluateBinaryMask(
  rawMask: Uint8Array,
  data: Uint8ClampedArray,
  w: number,
  h: number,
  gxArr: Float32Array,
  gyArr: Float32Array,
  gradMag: Float32Array,
  adaptiveThresh: number,
  method: 'adaptive-color' | 'otsu-contrast' | 'canny-edge',
  closeRadius = 2,
  bgLum = 128,
  bgSpread = 30,
  bgRGB: [number, number, number] = [128, 128, 128]
): CandidateQuadResult | null {
  const closed = symmetricClose(rawMask, w, h, closeRadius);

  // BFS Connected Components
  const totalPixels = w * h;
  const labels = new Int32Array(totalPixels);
  const compSizes: number[] = [0];
  const compBorderTouch: number[] = [0];
  const compCenterDist: number[] = [0];
  let currentLabel = 0;
  const queue = new Int32Array(totalPixels);
  const cxImg = w * 0.5;
  const cyImg = h * 0.5;

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const start = y * w + x;
      if (closed[start] === 1 && labels[start] === 0) {
        currentLabel++;
        let head = 0;
        let tail = 0;
        queue[tail++] = start;
        labels[start] = currentLabel;
        let size = 0;
        let borderTouch = 0;
        let sumX = 0;
        let sumY = 0;

        while (head < tail) {
          const cur = queue[head++];
          size++;
          const cx = cur % w;
          const cy = (cur - cx) / w;
          sumX += cx;
          sumY += cy;
          if (cx <= 2 || cx >= w - 3 || cy <= 2 || cy >= h - 3) {
            borderTouch++;
          }

          if (cx > 0 && closed[cur - 1] === 1 && labels[cur - 1] === 0) {
            labels[cur - 1] = currentLabel;
            queue[tail++] = cur - 1;
          }
          if (cx < w - 1 && closed[cur + 1] === 1 && labels[cur + 1] === 0) {
            labels[cur + 1] = currentLabel;
            queue[tail++] = cur + 1;
          }
          if (cy > 0 && closed[cur - w] === 1 && labels[cur - w] === 0) {
            labels[cur - w] = currentLabel;
            queue[tail++] = cur - w;
          }
          if (cy < h - 1 && closed[cur + w] === 1 && labels[cur + w] === 0) {
            labels[cur + w] = currentLabel;
            queue[tail++] = cur + w;
          }
        }
        compSizes.push(size);
        compBorderTouch.push(borderTouch);
        const mx = sumX / Math.max(1, size);
        const my = sumY / Math.max(1, size);
        compCenterDist.push(Math.hypot((mx - cxImg) / w, (my - cyImg) / h));
      }
    }
  }

  // Pick best document-like component (large, reasonably centered, not wrapping the outer border)
  const perimeterLimit = (w + h) * 0.65;
  const candidateLabels: { label: number; size: number; rank: number }[] = [];

  for (let l = 1; l <= currentLabel; l++) {
    const s = compSizes[l];
    const ratio = s / totalPixels;
    if (ratio < 0.08 || ratio > 0.96) continue;
    const btRatio = compBorderTouch[l] / Math.max(1, perimeterLimit);
    // Reject giant background slabs that hug the image border
    if (btRatio > 0.72 && ratio > 0.45) continue;
    if (btRatio > 1.05) continue;

    // Gentle centrality preference so a centered card beats a corner desk patch
    const centrality = Math.max(0, 1 - compCenterDist[l] * 1.45);
    const sizeBonus = Math.min(1, ratio / 0.55);
    const rank = sizeBonus * 0.65 + centrality * 0.35 - btRatio * 0.35;
    candidateLabels.push({ label: l, size: s, rank });
  }

  if (candidateLabels.length === 0) return null;
  candidateLabels.sort((a, b) => b.rank - a.rank);

  const topTwo = candidateLabels.slice(0, 2);
  let bestResult: CandidateQuadResult | null = null;
  const bestLabelSize = topTwo[0].size;
  const hasMultiple =
    topTwo.length >= 2 &&
    topTwo[0].size / totalPixels > 0.09 &&
    topTwo[1].size / totalPixels > 0.09 &&
    topTwo[1].size > bestLabelSize * 0.42;

  for (const cand of topTwo) {
    const lbl = cand.label;
    const compRatio = cand.size / totalPixels;

    const boundaryPts: Point2D[] = [];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (labels[i] === lbl) {
          if (
            labels[i - 1] !== lbl ||
            labels[i + 1] !== lbl ||
            labels[i - w] !== lbl ||
            labels[i + w] !== lbl
          ) {
            boundaryPts.push({ x: x / w, y: y / h });
          }
        }
      }
    }

    if (boundaryPts.length < 16) continue;
    const hull = convexHull(boundaryPts);
    if (hull.length < 4) continue;

    let quad = fitBestQuadFromHull(hull);
    if (!isConvexQuad(quad)) continue;

    const rawArea = quadArea(quad);
    if (rawArea < 0.08 || rawArea > 0.96) continue;

    // Refine quad sides directly onto crisp directional Sobel edges
    quad = refineQuadEdges(quad, w, h, gxArr, gyArr, gradMag, adaptiveThresh);
    if (!isConvexQuad(quad)) continue;

    const qArea = quadArea(quad);
    if (qArea < 0.08 || qArea > 0.97) continue;

    // Rectangularity: how solidly the component fills its fitted quadrilateral
    const rectangularity = Math.min(1, compRatio / Math.max(0.01, qArea));
    if (rectangularity < 0.62) continue;

    // Aspect ratio sanity check (covers ID cards, A4, letters, certificates, receipts)
    const sideTop = Math.hypot(
      (quad.topRight.x - quad.topLeft.x) * w,
      (quad.topRight.y - quad.topLeft.y) * h
    );
    const sideLeft = Math.hypot(
      (quad.bottomLeft.x - quad.topLeft.x) * w,
      (quad.bottomLeft.y - quad.topLeft.y) * h
    );
    const sideBot = Math.hypot(
      (quad.bottomRight.x - quad.bottomLeft.x) * w,
      (quad.bottomRight.y - quad.bottomLeft.y) * h
    );
    const sideRight = Math.hypot(
      (quad.bottomRight.x - quad.topRight.x) * w,
      (quad.bottomRight.y - quad.topRight.y) * h
    );
    const avgW = (sideTop + sideBot) * 0.5;
    const avgH = (sideLeft + sideRight) * 0.5;
    const aspect = avgW / Math.max(1, avgH);
    if (aspect < 0.42 || aspect > 2.45) continue;

    // Reject severely distorted/skewed non-rectangular blobs
    const cornersArr = [quad.topLeft, quad.topRight, quad.bottomRight, quad.bottomLeft];
    let anglePenalty = 0;
    let rejectAngle = false;
    for (let i = 0; i < 4; i++) {
      const prev = cornersArr[(i + 3) % 4];
      const curr = cornersArr[i];
      const next = cornersArr[(i + 1) % 4];
      const v1x = (prev.x - curr.x) * w;
      const v1y = (prev.y - curr.y) * h;
      const v2x = (next.x - curr.x) * w;
      const v2y = (next.y - curr.y) * h;
      const len = Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y);
      if (len < 1e-3) {
        rejectAngle = true;
        break;
      }
      const cosA = Math.abs((v1x * v2x + v1y * v2y) / len);
      // Reject extreme acute/obtuse angles (< 48° or > 132°)
      if (cosA > 0.67) {
        rejectAngle = true;
        break;
      }
      if (cosA > 0.45) anglePenalty += (cosA - 0.45) * 0.6;
    }
    if (rejectAngle) continue;

    // Directional edge support + polarity consistency + outside quietness
    const edgeStats = measureQuadEdgeStats(
      quad,
      data,
      w,
      h,
      gxArr,
      gyArr,
      gradMag,
      adaptiveThresh,
      bgRGB
    );

    // A genuine document MUST have real edges on all 4 sides — not just 1-2 stripe lines!
    if (edgeStats.minSideSupport < 0.28 || edgeStats.meanSupport < 0.48) continue;

    // Protect against cropping an internal photo/header/QR box inside an already-cropped card/document!
    // On a real card sitting on a desk, the surrounding area matches the border background color.
    // On an internal box inside a white digital card, text/header/QR elements sit outside the box!
    let innerBoxPenalty = 0;
    if (bgLum > 200 && bgSpread < 30 && qArea < 0.62) {
      if (edgeStats.outNonBgRatio > 0.045) {
        continue;
      }
      if (edgeStats.outsideQuietness < 0.85) {
        innerBoxPenalty = 0.45;
      }
    }
    if (qArea < 0.28 && edgeStats.outNonBgRatio > 0.14) {
      continue;
    }

    const sizePreference = qArea >= 0.16 && qArea <= 0.88 ? 0.1 : 0.04;
    const score =
      rectangularity * 0.28 +
      edgeStats.meanSupport * 0.30 +
      edgeStats.minSideSupport * 0.18 +
      edgeStats.polarityConsistency * 0.12 +
      edgeStats.outsideQuietness * 0.12 +
      sizePreference -
      anglePenalty -
      innerBoxPenalty;

    const confidence = Math.round(
      Math.max(
        32,
        Math.min(
          97,
          (rectangularity * 30 +
            edgeStats.meanSupport * 34 +
            edgeStats.minSideSupport * 22 +
            edgeStats.polarityConsistency * 10 +
            edgeStats.outsideQuietness * 8) -
            (anglePenalty + innerBoxPenalty) * 42
        )
      )
    );

    const res: CandidateQuadResult = {
      quad,
      confidence,
      areaRatio: qArea,
      hasMultiple,
      score,
      edgeSupport: edgeStats.meanSupport,
      minSideSupport: edgeStats.minSideSupport,
      method,
    };

    if (!bestResult || res.score > bestResult.score) {
      bestResult = res;
    }
  }

  return bestResult;
}

/**
 * Core pixel-buffer Smart Edge Detection (works with both HTMLImageElement & raw ImageData for testing!).
 */
export function detectDocumentFromImageData(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  origWidth: number,
  origHeight: number,
  sensitivity: EdgeSensitivity = 'standard'
): CvDetectionResult {
  const totalPixels = w * h;

  // 1. Grayscale, luminance & 3x3 uneven-lighting (shadow) score
  const gray = new Float32Array(totalPixels);
  let lumSum = 0;
  const gridSum = new Float32Array(9);
  const gridCount = new Int32Array(9);

  for (let y = 0; y < h; y++) {
    const gy = Math.min(2, Math.floor((y / h) * 3));
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const p = i * 4;
      const g = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
      gray[i] = g;
      lumSum += g;
      const gx = Math.min(2, Math.floor((x / w) * 3));
      const cell = gy * 3 + gx;
      gridSum[cell] += g;
      gridCount[cell]++;
    }
  }
  const meanBrightness = lumSum / totalPixels;

  let minCellLum = 255;
  let maxCellLum = 0;
  for (let c = 0; c < 9; c++) {
    const m = gridSum[c] / Math.max(1, gridCount[c]);
    if (m < minCellLum) minCellLum = m;
    if (m > maxCellLum) maxCellLum = m;
  }
  const shadowScore = Math.min(100, Math.round(((maxCellLum - minCellLum) / 140) * 100));

  // 2. Local Sharpness via Laplacian Variance on center 60%
  let lapSum = 0;
  let lapSqSum = 0;
  let lapCount = 0;
  const lx0 = Math.floor(w * 0.2);
  const lx1 = Math.floor(w * 0.8);
  const ly0 = Math.floor(h * 0.2);
  const ly1 = Math.floor(h * 0.8);
  for (let y = ly0; y < ly1; y++) {
    for (let x = lx0; x < lx1; x++) {
      const idx = y * w + x;
      const lap =
        gray[idx - 1] + gray[idx + 1] + gray[idx - w] + gray[idx + w] - 4 * gray[idx];
      lapSum += lap;
      lapSqSum += lap * lap;
      lapCount++;
    }
  }
  const lapMean = lapSum / Math.max(1, lapCount);
  const sharpnessScore = lapSqSum / Math.max(1, lapCount) - lapMean * lapMean;

  // 3. Robust per-strip median border background RGB (resists uneven lighting & hands on one side!)
  const padX = Math.max(2, Math.floor(w * 0.04));
  const padY = Math.max(2, Math.floor(h * 0.04));
  const stripColors: [number, number, number][] = [];
  const allBgLum: number[] = [];
  const allBgR: number[] = [];
  const allBgG: number[] = [];
  const allBgB: number[] = [];

  const collectStrip = (x0: number, x1: number, y0: number, y1: number) => {
    const rs: number[] = [];
    const gs: number[] = [];
    const bs: number[] = [];
    for (let y = y0; y < y1; y += 2) {
      for (let x = x0; x < x1; x += 2) {
        const idx = y * w + x;
        const p = idx * 4;
        rs.push(data[p]);
        gs.push(data[p + 1]);
        bs.push(data[p + 2]);
        allBgR.push(data[p]);
        allBgG.push(data[p + 1]);
        allBgB.push(data[p + 2]);
        allBgLum.push(gray[idx]);
      }
    }
    if (rs.length > 0) {
      stripColors.push([medianValue(rs), medianValue(gs), medianValue(bs)]);
    }
  };

  collectStrip(0, w, 0, padY); // top
  collectStrip(0, w, h - padY, h); // bottom
  collectStrip(0, padX, padY, h - padY); // left
  collectStrip(w - padX, w, padY, h - padY); // right

  const bgR = medianValue(allBgR);
  const bgG = medianValue(allBgG);
  const bgB = medianValue(allBgB);
  const bgLum = medianValue(allBgLum);

  let bgDistSum = 0;
  for (let i = 0; i < allBgR.length; i++) {
    bgDistSum += Math.hypot(allBgR[i] - bgR, allBgG[i] - bgG, allBgB[i] - bgB);
  }
  const bgSpread = bgDistSum / Math.max(1, allBgR.length);

  // Also measure median chroma (saturation proxy) of border background
  const bgChroma = Math.max(bgR, bgG, bgB) - Math.min(bgR, bgG, bgB);

  // 4. 3x3 Gaussian smooth + directional Sobel gradients (gx, gy, mag) + histogram threshold
  const smooth = new Float32Array(totalPixels);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      smooth[i] =
        (gray[i - w - 1] +
          gray[i - w] * 2 +
          gray[i - w + 1] +
          gray[i - 1] * 2 +
          gray[i] * 4 +
          gray[i + 1] * 2 +
          gray[i + w - 1] +
          gray[i + w] * 2 +
          gray[i + w + 1]) /
        16;
    }
  }

  const gxArr = new Float32Array(totalPixels);
  const gyArr = new Float32Array(totalPixels);
  const gradMag = new Float32Array(totalPixels);
  const gHist = new Int32Array(256);
  let nonZeroG = 0;

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx =
        -smooth[i - w - 1] +
        smooth[i - w + 1] -
        2 * smooth[i - 1] +
        2 * smooth[i + 1] -
        smooth[i + w - 1] +
        smooth[i + w + 1];
      const gy =
        -smooth[i - w - 1] -
        2 * smooth[i - w] -
        smooth[i - w + 1] +
        smooth[i + w - 1] +
        2 * smooth[i + w] +
        smooth[i + w + 1];
      const mag = Math.hypot(gx, gy);
      gxArr[i] = gx;
      gyArr[i] = gy;
      gradMag[i] = mag;
      if (mag > 4) {
        const bin = Math.min(255, Math.round(mag * 0.5));
        gHist[bin]++;
        nonZeroG++;
      }
    }
  }

  // Compute 75th percentile of active gradients so noisy desks don't fake 100% edge support
  let gP75 = 30;
  if (nonZeroG > 0) {
    const target = Math.floor(nonZeroG * 0.75);
    let acc = 0;
    for (let b = 0; b < 256; b++) {
      acc += gHist[b];
      if (acc >= target) {
        gP75 = b * 2;
        break;
      }
    }
  }

  const sensFactor = sensitivity === 'high' ? 0.78 : sensitivity === 'strict' ? 1.2 : 1.0;
  const adaptiveEdgeThresh = Math.max(20, Math.min(72, gP75 * 0.85 * sensFactor));

  const candidates: CandidateQuadResult[] = [];

  // --- CANDIDATE A: Per-Strip Adaptive Border Color Distance (NO raw noise OR!) ---
  const colorThresh = Math.max(24, Math.min(82, (bgSpread * 1.9 + 20) * sensFactor));
  const maskA = new Uint8Array(totalPixels);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const p = i * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      // Minimum distance to any of the 4 outer border strip medians (handles uneven lighting/shadow!)
      let minDist = Math.hypot(r - bgR, g - bgG, b - bgB);
      for (let s = 0; s < stripColors.length; s++) {
        const sc = stripColors[s];
        const d = Math.hypot(r - sc[0], g - sc[1], b - sc[2]);
        if (d < minDist) minDist = d;
      }
      if (minDist > colorThresh) {
        maskA[i] = 1;
      }
    }
  }
  const bgRGB: [number, number, number] = [bgR, bgG, bgB];
  const resA = evaluateBinaryMask(
    maskA,
    data,
    w,
    h,
    gxArr,
    gyArr,
    gradMag,
    adaptiveEdgeThresh,
    'adaptive-color',
    2,
    bgLum,
    bgSpread,
    bgRGB
  );
  if (resA) candidates.push(resA);

  // --- CANDIDATE B1 & B2: Dual-Polarity Otsu Thresholding (tests BOTH bright-card AND dark/blue-card polarities!) ---
  const otsuT = computeOtsuThreshold(smooth);
  const maskBPos = new Uint8Array(totalPixels);
  const maskBNeg = new Uint8Array(totalPixels);
  const tPos = otsuT * (sensitivity === 'high' ? 0.92 : sensitivity === 'strict' ? 1.05 : 0.98);
  const tNeg = otsuT * (sensitivity === 'high' ? 1.08 : sensitivity === 'strict' ? 0.95 : 1.02);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (smooth[i] > tPos) maskBPos[i] = 1;
      if (smooth[i] < tNeg) maskBNeg[i] = 1;
    }
  }
  const resBPos = evaluateBinaryMask(
    maskBPos,
    data,
    w,
    h,
    gxArr,
    gyArr,
    gradMag,
    adaptiveEdgeThresh,
    'otsu-contrast',
    2,
    bgLum,
    bgSpread,
    bgRGB
  );
  if (resBPos) candidates.push(resBPos);
  const resBNeg = evaluateBinaryMask(
    maskBNeg,
    data,
    w,
    h,
    gxArr,
    gyArr,
    gradMag,
    adaptiveEdgeThresh,
    'otsu-contrast',
    2,
    bgLum,
    bgSpread,
    bgRGB
  );
  if (resBNeg) candidates.push(resBNeg);

  // --- CANDIDATE B3: Chroma/Saturation Foreground Mask (great for blue PAN / colorful cards on gray/beige desk!) ---
  if (bgChroma < 42) {
    const maskChroma = new Uint8Array(totalPixels);
    const chromaThresh = Math.max(22, bgChroma + 20 * sensFactor);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        const p = i * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const ch = Math.max(r, g, b) - Math.min(r, g, b);
        if (ch > chromaThresh || Math.hypot(r - bgR, g - bgG, b - bgB) > colorThresh * 0.92) {
          maskChroma[i] = 1;
        }
      }
    }
    const resChroma = evaluateBinaryMask(
      maskChroma,
      data,
      w,
      h,
      gxArr,
      gyArr,
      gradMag,
      adaptiveEdgeThresh,
      'adaptive-color',
      2,
      bgLum,
      bgSpread,
      bgRGB
    );
    if (resChroma) candidates.push(resChroma);
  }

  // --- CANDIDATE C: Enclosed Edge Contour (Border Flood-Fill Interior — handles white A4 on pale desk!) ---
  const edgeThreshC = Math.max(18, adaptiveEdgeThresh * 0.85);
  const rawEdges = new Uint8Array(totalPixels);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (gradMag[i] > edgeThreshC) rawEdges[i] = 1;
    }
  }
  // Seal tiny 1-2px gaps in the outer document border, then flood-fill from image border corners
  const sealedEdges = symmetricClose(rawEdges, w, h, 1);
  const enclosedMask = floodFillEnclosedInterior(sealedEdges, w, h);
  const resC = evaluateBinaryMask(
    enclosedMask,
    data,
    w,
    h,
    gxArr,
    gyArr,
    gradMag,
    adaptiveEdgeThresh,
    'canny-edge',
    1,
    bgLum,
    bgSpread,
    bgRGB
  );
  if (resC) candidates.push(resC);

  // Pick highest-scoring verified candidate
  candidates.sort((a, b) => b.score - a.score);
  const best = candidates[0];

  // Safe clean fallback if NO candidate passed genuine 4-sided edge verification
  const fallbackCorners: QuadCorners = {
    topLeft: { x: 0.02, y: 0.02 },
    topRight: { x: 0.98, y: 0.02 },
    bottomRight: { x: 0.98, y: 0.98 },
    bottomLeft: { x: 0.02, y: 0.98 },
  };

  let finalQuad = fallbackCorners;
  let confidence = 38;
  let areaRatio = 0.92;
  let methodUsed: CvDetectionResult['methodUsed'] = 'fallback';
  let hasMultipleLocal = false;

  if (best && best.score >= 0.42 && best.confidence >= 52) {
    finalQuad = best.quad;
    confidence = best.confidence;
    areaRatio = best.areaRatio;
    methodUsed = best.method;
    hasMultipleLocal = best.hasMultiple;
  }

  // If document already fills > 91% cleanly (pre-cropped digital card/PDF), snap neatly to 1% inset
  if (best && areaRatio > 0.91 && confidence >= 65) {
    finalQuad = {
      topLeft: { x: 0.01, y: 0.01 },
      topRight: { x: 0.99, y: 0.01 },
      bottomRight: { x: 0.99, y: 0.99 },
      bottomLeft: { x: 0.01, y: 0.99 },
    };
    confidence = Math.max(confidence, 86);
  }

  // Estimate tilt angle and physical form factor (ID Card 1.585:1 vs A4 0.707:1 / 1.414:1)
  const topDx = (finalQuad.topRight.x - finalQuad.topLeft.x) * origWidth;
  const topDy = (finalQuad.topRight.y - finalQuad.topLeft.y) * origHeight;
  const tiltAngleDeg = Math.round((Math.atan2(topDy, topDx) * 180) / Math.PI);

  const estW = Math.hypot(topDx, topDy);
  const estH = Math.hypot(
    (finalQuad.bottomLeft.x - finalQuad.topLeft.x) * origWidth,
    (finalQuad.bottomLeft.y - finalQuad.topLeft.y) * origHeight
  );
  const aspect = estW / Math.max(1, estH);

  let estimatedFormFactor: CvDetectionResult['estimatedFormFactor'] = 'document';
  if ((aspect >= 1.45 && aspect <= 1.74) || (aspect >= 0.57 && aspect <= 0.69)) {
    estimatedFormFactor = 'id-card';
  } else if (aspect >= 0.66 && aspect <= 0.78) {
    estimatedFormFactor = 'a4-portrait';
  } else if (aspect >= 1.28 && aspect <= 1.48) {
    estimatedFormFactor = 'a4-landscape';
  }

  return {
    corners: finalQuad,
    confidence,
    areaRatio,
    sharpnessScore,
    meanBrightness,
    shadowScore,
    tiltAngleDeg,
    estimatedFormFactor,
    isBlurryLocal: sharpnessScore < 85,
    isDarkLocal: meanBrightness < 82,
    hasShadowLocal: shadowScore >= 26,
    hasMultipleLocal,
    methodUsed,
  };
}

/**
 * Pure browser-local Smart Edge Detector taking an HTMLImageElement.
 */
export function detectDocumentCV(
  img: HTMLImageElement,
  sensitivity: EdgeSensitivity = 'standard'
): CvDetectionResult {
  const maxDim = 420;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(48, Math.round(img.naturalWidth * scale));
  const h = Math.max(48, Math.round(img.naturalHeight * scale));

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  return detectDocumentFromImageData(data, w, h, img.naturalWidth, img.naturalHeight, sensitivity);
}

/**
 * Combines Computer Vision pixel-precise corners with optional Gemini Vision classification hints.
 */
export function fuseCornersWithAi(
  cv: CvDetectionResult,
  ai: AiDocumentAnalysis | null
): { corners: QuadCorners; confidence: number; needsConfirmation: boolean } {
  if (!ai?.corners) {
    return {
      corners: cv.corners,
      confidence: cv.confidence,
      needsConfirmation: cv.confidence < 66 || cv.hasMultipleLocal,
    };
  }

  const aiQuad = orderQuadCorners([
    { x: clamp01(ai.corners.topLeft.x / 1000), y: clamp01(ai.corners.topLeft.y / 1000) },
    { x: clamp01(ai.corners.topRight.x / 1000), y: clamp01(ai.corners.topRight.y / 1000) },
    { x: clamp01(ai.corners.bottomRight.x / 1000), y: clamp01(ai.corners.bottomRight.y / 1000) },
    { x: clamp01(ai.corners.bottomLeft.x / 1000), y: clamp01(ai.corners.bottomLeft.y / 1000) },
  ]);
  const aiValid = isConvexQuad(aiQuad) && quadArea(aiQuad) >= 0.08;

  if (cv.confidence >= 64) {
    const combinedConfidence = Math.round(cv.confidence * 0.65 + ai.confidence * 0.35);
    return {
      corners: cv.corners,
      confidence: combinedConfidence,
      needsConfirmation:
        combinedConfidence < 68 || ai.isIncomplete || ai.hasMultipleDocuments || cv.hasMultipleLocal,
    };
  }

  if (aiValid && ai.confidence >= 55) {
    return {
      corners: aiQuad,
      confidence: Math.min(66, ai.confidence),
      needsConfirmation: true,
    };
  }

  return {
    corners: cv.corners,
    confidence: Math.min(cv.confidence, ai.confidence),
    needsConfirmation: true,
  };
}

/* ============================================================================
 * PERSPECTIVE HOMOGRAPHY WARP + FEATURE 2: SMART SHADOW REMOVAL ENGINE
 * ============================================================================ */

function solveLinearSystem8(A: number[][], b: number[]): number[] | null {
  const n = 8;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r][col]);
      if (v > maxVal) {
        maxVal = v;
        pivotRow = r;
      }
    }
    if (maxVal < 1e-10) return null;
    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }

    const diag = M[col][col];
    for (let j = col; j <= n; j++) M[col][j] /= diag;

    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      for (let j = col; j <= n; j++) {
        M[r][j] -= factor * M[col][j];
      }
    }
  }

  return M.map((row) => row[n]);
}

function computeHomography(
  dstPts: [number, number][],
  srcPts: [number, number][]
): number[] | null {
  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i++) {
    const [x, y] = dstPts[i];
    const [u, v] = srcPts[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }
  const h = solveLinearSystem8(A, b);
  if (!h) return null;
  return [...h, 1];
}

function rotateCanvas(src: HTMLCanvasElement, degreesCw: 0 | 90 | 180 | 270): HTMLCanvasElement {
  if (degreesCw === 0) return src;
  const out = document.createElement('canvas');
  if (degreesCw === 90 || degreesCw === 270) {
    out.width = src.height;
    out.height = src.width;
  } else {
    out.width = src.width;
    out.height = src.height;
  }
  const ctx = out.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.translate(out.width / 2, out.height / 2);
  ctx.rotate((degreesCw * Math.PI) / 180);
  ctx.drawImage(src, -src.width / 2, -src.height / 2);
  return out;
}

/**
 * Computes a morphological max-dilated illumination background map (ignoring dark text/lines!)
 * on a small grid, then smooths it so cast shadows are cleanly separated from real content.
 */
function buildMorphologicalShadowMap(
  canvas: HTMLCanvasElement,
  gridW: number,
  gridH: number
): Uint8ClampedArray {
  const small = document.createElement('canvas');
  small.width = gridW;
  small.height = gridH;
  const sCtx = small.getContext('2d')!;
  sCtx.drawImage(canvas, 0, 0, gridW, gridH);
  const src = sCtx.getImageData(0, 0, gridW, gridH);
  const sd = src.data;

  // Step 1: Separable max-filter (morphological dilation radius 4) to erase dark text & keep paper illumination
  const rad = 4;
  const tmpH = new Uint8ClampedArray(sd.length);
  for (let y = 0; y < gridH; y++) {
    for (let x = 0; x < gridW; x++) {
      let maxR = 0;
      let maxG = 0;
      let maxB = 0;
      const x0 = Math.max(0, x - rad);
      const x1 = Math.min(gridW - 1, x + rad);
      for (let kx = x0; kx <= x1; kx++) {
        const idx = (y * gridW + kx) * 4;
        if (sd[idx] > maxR) maxR = sd[idx];
        if (sd[idx + 1] > maxG) maxG = sd[idx + 1];
        if (sd[idx + 2] > maxB) maxB = sd[idx + 2];
      }
      const outIdx = (y * gridW + x) * 4;
      tmpH[outIdx] = maxR;
      tmpH[outIdx + 1] = maxG;
      tmpH[outIdx + 2] = maxB;
      tmpH[outIdx + 3] = 255;
    }
  }

  const dilated = new Uint8ClampedArray(sd.length);
  for (let y = 0; y < gridH; y++) {
    const y0 = Math.max(0, y - rad);
    const y1 = Math.min(gridH - 1, y + rad);
    for (let x = 0; x < gridW; x++) {
      let maxR = 0;
      let maxG = 0;
      let maxB = 0;
      for (let ky = y0; ky <= y1; ky++) {
        const idx = (ky * gridW + x) * 4;
        if (tmpH[idx] > maxR) maxR = tmpH[idx];
        if (tmpH[idx + 1] > maxG) maxG = tmpH[idx + 1];
        if (tmpH[idx + 2] > maxB) maxB = tmpH[idx + 2];
      }
      const outIdx = (y * gridW + x) * 4;
      dilated[outIdx] = maxR;
      dilated[outIdx + 1] = maxG;
      dilated[outIdx + 2] = maxB;
      dilated[outIdx + 3] = 255;
    }
  }

  // Step 2: Smooth illumination map with separable 5-radius box blur (2 passes ~ Gaussian)
  const blurPass = (input: Uint8ClampedArray): Uint8ClampedArray => {
    const bRad = 4;
    const hOut = new Uint8ClampedArray(input.length);
    for (let y = 0; y < gridH; y++) {
      for (let x = 0; x < gridW; x++) {
        let rS = 0,
          gS = 0,
          bS = 0,
          cnt = 0;
        const x0 = Math.max(0, x - bRad);
        const x1 = Math.min(gridW - 1, x + bRad);
        for (let kx = x0; kx <= x1; kx++) {
          const i = (y * gridW + kx) * 4;
          rS += input[i];
          gS += input[i + 1];
          bS += input[i + 2];
          cnt++;
        }
        const oi = (y * gridW + x) * 4;
        hOut[oi] = rS / cnt;
        hOut[oi + 1] = gS / cnt;
        hOut[oi + 2] = bS / cnt;
        hOut[oi + 3] = 255;
      }
    }
    const vOut = new Uint8ClampedArray(input.length);
    for (let y = 0; y < gridH; y++) {
      const y0 = Math.max(0, y - bRad);
      const y1 = Math.min(gridH - 1, y + bRad);
      for (let x = 0; x < gridW; x++) {
        let rS = 0,
          gS = 0,
          bS = 0,
          cnt = 0;
        for (let ky = y0; ky <= y1; ky++) {
          const i = (ky * gridW + x) * 4;
          rS += hOut[i];
          gS += hOut[i + 1];
          bS += hOut[i + 2];
          cnt++;
        }
        const oi = (y * gridW + x) * 4;
        vOut[oi] = rS / cnt;
        vOut[oi + 1] = gS / cnt;
        vOut[oi + 2] = bS / cnt;
        vOut[oi + 3] = 255;
      }
    }
    return vOut;
  };

  const smoothMap = blurPass(blurPass(dilated));
  const mapImgData = sCtx.createImageData(gridW, gridH);
  mapImgData.data.set(smoothMap);
  sCtx.putImageData(mapImgData, 0, 0);

  // Upsample cleanly via hardware bilinear canvas scaling to full document resolution
  const up = document.createElement('canvas');
  up.width = canvas.width;
  up.height = canvas.height;
  const uCtx = up.getContext('2d')!;
  uCtx.imageSmoothingEnabled = true;
  uCtx.imageSmoothingQuality = 'high';
  uCtx.drawImage(small, 0, 0, canvas.width, canvas.height);
  return uCtx.getImageData(0, 0, canvas.width, canvas.height).data;
}

/**
 * Pure pixel-level Smart Shadow Removal + Document Enhancement (also unit-testable directly!).
 * Preserves stamps, signatures, photos, and light-colored text while neutralizing cast shadows.
 */
export function applySmartShadowAndEnhancePixels(
  d: Uint8ClampedArray,
  w: number,
  h: number,
  illumData: Uint8ClampedArray | null,
  opt: EnhanceOptions
): void {
  const shadowPct = opt.shadowRemovalEnabled
    ? SHADOW_LEVEL_STRENGTH[opt.shadowLevel] ?? opt.shadowReduction
    : 0;
  const shadowStrength = (shadowPct / 100) * (opt.mode === 'crisp' ? 0.96 : 0.85);
  const brightFactor = opt.mode === 'original' ? 1.0 : opt.brightness / 100;
  const contrastFactor =
    opt.mode === 'original' ? 1.0 : (opt.contrast / 100) * (opt.mode === 'crisp' ? 1.24 : 1.0);

  // Target bright white paper ceiling (kept slightly below 255 to avoid erasing pale text!)
  const targetPaper = opt.shadowLevel === 'high' ? 246 : opt.shadowLevel === 'medium' ? 240 : 234;

  for (let i = 0; i < d.length; i += 4) {
    let r = d[i];
    let g = d[i + 1];
    let b = d[i + 2];

    if (illumData && shadowStrength > 0.02) {
      const bgR = Math.max(48, illumData[i]);
      const bgG = Math.max(48, illumData[i + 1]);
      const bgB = Math.max(48, illumData[i + 2]);
      const bgLum = 0.299 * bgR + 0.587 * bgG + 0.114 * bgB;

      // Protect vivid stamps, logos & photo skin tones from over-whitening
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC - minC;
      const colorProtect = sat > 55 ? Math.max(0.45, 1 - (sat - 55) / 170) : 1.0;

      // Division-based illumination normalization (Retinex / morphological background division)
      const normR = Math.min(255, (r / bgR) * targetPaper);
      const normG = Math.min(255, (g / bgG) * targetPaper);
      const normB = Math.min(255, (b / bgB) * targetPaper);

      // Weight stronger where background is actually shadowed (bgLum < 228)
      const shadowNeed = bgLum < 232 ? Math.min(1, (238 - bgLum) / 95 + 0.35) : 0.25;
      const blend = Math.min(0.95, shadowStrength * shadowNeed * colorProtect);

      r = r * (1 - blend) + normR * blend;
      g = g * (1 - blend) + normG * blend;
      b = b * (1 - blend) + normB * blend;

      // Soft-knee text contrast protection: gently deepen dark ink strokes relative to local paper
      const relLum = (0.299 * r + 0.587 * g + 0.114 * b) / targetPaper;
      if (relLum < 0.72 && sat < 45) {
        const inkDeepen = 1 - (0.72 - relLum) * 0.16 * shadowStrength;
        r *= inkDeepen;
        g *= inkDeepen;
        b *= inkDeepen;
      }
    }

    if (opt.mode !== 'original') {
      r = (r * brightFactor - 128) * contrastFactor + 128;
      g = (g * brightFactor - 128) * contrastFactor + 128;
      b = (b * brightFactor - 128) * contrastFactor + 128;

      if (opt.mode === 'crisp') {
        // Gently brighten neutral paper background while preserving light-colored ink
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        if (lum > 214 && sat < 20) {
          r = Math.min(255, r + 18);
          g = Math.min(255, g + 18);
          b = Math.min(255, b + 18);
        }
      }
    }

    d[i] = r < 0 ? 0 : r > 255 ? 255 : r;
    d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
    d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
  }

  // Gentle 3x3 Unsharp Mask for crisp text legibility (noise-gated so flat paper stays spotless)
  const sharpAmount =
    opt.mode === 'original'
      ? opt.shadowRemovalEnabled
        ? 0.18
        : 0
      : (opt.sharpness / 100) * (opt.mode === 'crisp' ? 0.72 : 0.45);

  if (sharpAmount > 0.03 && w > 4 && h > 4) {
    const copy = new Uint8ClampedArray(d);
    const stride = w * 4;
    for (let y = 1; y < h - 1; y++) {
      const row = y * stride;
      for (let x = 1; x < w - 1; x++) {
        const i = row + x * 4;
        for (let ch = 0; ch < 3; ch++) {
          const blur =
            (copy[i - stride - 4 + ch] +
              copy[i - stride + ch] * 2 +
              copy[i - stride + 4 + ch] +
              copy[i - 4 + ch] * 2 +
              copy[i + ch] * 4 +
              copy[i + 4 + ch] * 2 +
              copy[i + stride - 4 + ch] +
              copy[i + stride + ch] * 2 +
              copy[i + stride + 4 + ch]) /
            16;
          const detail = copy[i + ch] - blur;
          const val = Math.abs(detail) > 3.5 ? copy[i + ch] + detail * sharpAmount : copy[i + ch];
          d[i + ch] = val < 0 ? 0 : val > 255 ? 255 : val;
        }
      }
    }
  }
}

/**
 * Warps the 4-corner quadrilateral to a clean rectangular document canvas preserving original resolution
 * and aspect ratio, returning BOTH the raw rectified crop (for Shadow Removal "Before" preview)
 * and the final shadow-removed & enhanced crop ("After" preview).
 */
export function warpAndEnhanceDocument(
  img: HTMLImageElement,
  corners: QuadCorners,
  rotationDegrees: 0 | 90 | 180 | 270,
  enhance: EnhanceOptions = DEFAULT_ENHANCE
): {
  canvas: HTMLCanvasElement;
  dataUrl: string;
  beforeShadowDataUrl: string;
  width: number;
  height: number;
} {
  const srcW = img.naturalWidth;
  const srcH = img.naturalHeight;

  const tl: [number, number] = [corners.topLeft.x * srcW, corners.topLeft.y * srcH];
  const tr: [number, number] = [corners.topRight.x * srcW, corners.topRight.y * srcH];
  const br: [number, number] = [corners.bottomRight.x * srcW, corners.bottomRight.y * srcH];
  const bl: [number, number] = [corners.bottomLeft.x * srcW, corners.bottomLeft.y * srcH];

  // Natural aspect-ratio-preserving dimensions from the 4 quad edge lengths
  const topW = Math.hypot(tr[0] - tl[0], tr[1] - tl[1]);
  const botW = Math.hypot(br[0] - bl[0], br[1] - bl[1]);
  const leftH = Math.hypot(bl[0] - tl[0], bl[1] - tl[1]);
  const rightH = Math.hypot(br[0] - tr[0], br[1] - tr[1]);

  let outW = Math.max(80, Math.round(Math.max(topW, botW)));
  let outH = Math.max(80, Math.round(Math.max(leftH, rightH)));

  // Preserve original high resolution cleanly up to 3200px longest side
  const maxOut = 3200;
  if (Math.max(outW, outH) > maxOut) {
    const s = maxOut / Math.max(outW, outH);
    outW = Math.round(outW * s);
    outH = Math.round(outH * s);
  }

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = srcW;
  srcCanvas.height = srcH;
  const sCtx = srcCanvas.getContext('2d')!;
  sCtx.fillStyle = '#ffffff';
  sCtx.fillRect(0, 0, srcW, srcH);
  sCtx.drawImage(img, 0, 0);
  const srcImgData = sCtx.getImageData(0, 0, srcW, srcH).data;

  const H = computeHomography(
    [
      [0, 0],
      [outW - 1, 0],
      [outW - 1, outH - 1],
      [0, outH - 1],
    ],
    [tl, tr, br, bl]
  );

  const warpedCanvas = document.createElement('canvas');
  warpedCanvas.width = outW;
  warpedCanvas.height = outH;
  const wCtx = warpedCanvas.getContext('2d')!;
  wCtx.fillStyle = '#ffffff';
  wCtx.fillRect(0, 0, outW, outH);

  if (H) {
    const dstImgData = wCtx.createImageData(outW, outH);
    const dst = dstImgData.data;
    const h0 = H[0],
      h1 = H[1],
      h2 = H[2],
      h3 = H[3],
      h4 = H[4],
      h5 = H[5],
      h6 = H[6],
      h7 = H[7];

    for (let y = 0; y < outH; y++) {
      const rowOffset = y * outW;
      for (let x = 0; x < outW; x++) {
        const denom = h6 * x + h7 * y + 1;
        const u = (h0 * x + h1 * y + h2) / denom;
        const v = (h3 * x + h4 * y + h5) / denom;
        const dIdx = (rowOffset + x) * 4;

        if (u < 0 || u >= srcW - 1 || v < 0 || v >= srcH - 1) {
          dst[dIdx] = 255;
          dst[dIdx + 1] = 255;
          dst[dIdx + 2] = 255;
          dst[dIdx + 3] = 255;
          continue;
        }

        const x0 = u | 0;
        const y0 = v | 0;
        const fx = u - x0;
        const fy = v - y0;
        const ifx = 1 - fx;
        const ify = 1 - fy;

        const i00 = (y0 * srcW + x0) * 4;
        const i10 = i00 + 4;
        const i01 = i00 + srcW * 4;
        const i11 = i01 + 4;

        const w00 = ifx * ify;
        const w10 = fx * ify;
        const w01 = ifx * fy;
        const w11 = fx * fy;

        dst[dIdx] =
          srcImgData[i00] * w00 +
          srcImgData[i10] * w10 +
          srcImgData[i01] * w01 +
          srcImgData[i11] * w11;
        dst[dIdx + 1] =
          srcImgData[i00 + 1] * w00 +
          srcImgData[i10 + 1] * w10 +
          srcImgData[i01 + 1] * w01 +
          srcImgData[i11 + 1] * w11;
        dst[dIdx + 2] =
          srcImgData[i00 + 2] * w00 +
          srcImgData[i10 + 2] * w10 +
          srcImgData[i01 + 2] * w01 +
          srcImgData[i11 + 2] * w11;
        dst[dIdx + 3] = 255;
      }
    }
    wCtx.putImageData(dstImgData, 0, 0);
  } else {
    wCtx.drawImage(img, 0, 0, outW, outH);
  }

  const oriented = rotateCanvas(warpedCanvas, rotationDegrees);
  const beforeShadowDataUrl = oriented.toDataURL('image/png');

  if (enhance.shadowRemovalEnabled || enhance.mode !== 'original') {
    const ctx = oriented.getContext('2d');
    if (ctx) {
      let illumData: Uint8ClampedArray | null = null;
      if (enhance.shadowRemovalEnabled) {
        const gridScale = Math.min(1, 140 / Math.max(oriented.width, oriented.height));
        const gridW = Math.max(24, Math.round(oriented.width * gridScale));
        const gridH = Math.max(24, Math.round(oriented.height * gridScale));
        illumData = buildMorphologicalShadowMap(oriented, gridW, gridH);
      }
      const imgData = ctx.getImageData(0, 0, oriented.width, oriented.height);
      applySmartShadowAndEnhancePixels(
        imgData.data,
        oriented.width,
        oriented.height,
        illumData,
        enhance
      );
      ctx.putImageData(imgData, 0, 0);
    }
  }

  return {
    canvas: oriented,
    dataUrl: oriented.toDataURL('image/png'),
    beforeShadowDataUrl,
    width: oriented.width,
    height: oriented.height,
  };
}

/* ============================================================================
 * FEATURE 5: HIGH-RES A4 LAYOUT CANVAS COMPOSITOR & PDF / JPG EXPORTS
 * ============================================================================ */

export interface A4SlotRectMm {
  xMm: number;
  yMm: number;
  wMm: number;
  hMm: number;
}

/**
 * Computes exact Front & Back slot positions on an A4 sheet (210 × 297 mm) including
 * any user drag offsets, clamped cleanly within the printable A4 page area.
 */
export function computeIdCardA4Slots(options: IdCardA4LayoutOptions): {
  a4Wmm: number;
  a4Hmm: number;
  front: A4SlotRectMm;
  back: A4SlotRectMm;
} {
  const a4Wmm = 210;
  const a4Hmm = 297;
  const usableW = a4Wmm - options.marginMm * 2;
  const usableH = a4Hmm - options.marginMm * 2;

  let slotW = 85.6;
  let slotH = 54.0;
  if (options.sizeMode === 'large-id') {
    slotW = 110;
    slotH = 69.4;
  } else if (options.sizeMode === 'auto-fit') {
    if (options.orientation === 'vertical') {
      slotW = Math.min(176, usableW);
      slotH = (usableH - options.spacingMm) / 2;
    } else {
      slotW = (usableW - options.spacingMm) / 2;
      slotH = Math.min(110, usableH);
    }
  }

  if (options.orientation === 'horizontal') {
    const maxEachW = (usableW - options.spacingMm) / 2;
    if (slotW > maxEachW) {
      const s = maxEachW / slotW;
      slotW *= s;
      slotH *= s;
    }
    if (slotH > usableH) {
      const s = usableH / slotH;
      slotW *= s;
      slotH *= s;
    }
  } else {
    if (slotW > usableW) {
      const s = usableW / slotW;
      slotW *= s;
      slotH *= s;
    }
    const maxEachH = (usableH - options.spacingMm) / 2;
    if (slotH > maxEachH) {
      const s = maxEachH / slotH;
      slotW *= s;
      slotH *= s;
    }
  }

  let baseFrontX: number;
  let baseFrontY: number;
  let baseBackX: number;
  let baseBackY: number;

  if (options.orientation === 'horizontal') {
    const totalW = slotW * 2 + options.spacingMm;
    baseFrontX = (a4Wmm - totalW) / 2;
    baseFrontY = options.marginMm;
    baseBackX = baseFrontX + slotW + options.spacingMm;
    baseBackY = options.marginMm;
  } else {
    baseFrontX = (a4Wmm - slotW) / 2;
    baseFrontY = options.marginMm;
    baseBackX = baseFrontX;
    baseBackY = options.marginMm + slotH + options.spacingMm;
  }

  const fOff = options.frontOffset ?? { xMm: 0, yMm: 0 };
  const bOff = options.backOffset ?? { xMm: 0, yMm: 0 };

  const clampX = (x: number) => Math.max(2, Math.min(a4Wmm - slotW - 2, x));
  const clampY = (y: number) => Math.max(2, Math.min(a4Hmm - slotH - 2, y));

  return {
    a4Wmm,
    a4Hmm,
    front: {
      xMm: clampX(baseFrontX + fOff.xMm),
      yMm: clampY(baseFrontY + fOff.yMm),
      wMm: slotW,
      hMm: slotH,
    },
    back: {
      xMm: clampX(baseBackX + bOff.xMm),
      yMm: clampY(baseBackY + bOff.yMm),
      wMm: slotW,
      hMm: slotH,
    },
  };
}

/**
 * Renders Front & Back ID cards (or a single card) onto a pure white A4 Canvas at exact mm dimensions
 * (e.g. 210 × 297 mm at 300 DPI = 2480 × 3508 px, or preview scale) honoring drag offsets with zero stretching.
 */
export async function renderIdCardA4Canvas(
  frontUrl: string | null,
  backUrl: string | null,
  options: IdCardA4LayoutOptions = DEFAULT_ID_A4_OPTIONS
): Promise<HTMLCanvasElement> {
  const dpi = options.dpi ?? 300;
  const pxPerMm = dpi / 25.4;
  const slots = computeIdCardA4Slots(options);

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(slots.a4Wmm * pxPerMm);
  canvas.height = Math.round(slots.a4Hmm * pxPerMm);
  const ctx = canvas.getContext('2d')!;

  // Pure white A4 background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const drawCardInSlot = async (
    url: string | null,
    slot: A4SlotRectMm,
    label: string
  ) => {
    const slotX = slot.xMm * pxPerMm;
    const slotY = slot.yMm * pxPerMm;
    const slotW = slot.wMm * pxPerMm;
    const slotH = slot.hMm * pxPerMm;

    if (!url) {
      ctx.save();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = Math.max(1.5, pxPerMm * 0.35);
      ctx.setLineDash([pxPerMm * 2, pxPerMm * 2]);
      ctx.strokeRect(slotX, slotY, slotW, slotH);
      ctx.fillStyle = '#94a3b8';
      ctx.font = `600 ${Math.round(pxPerMm * 4.2)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, slotX + slotW / 2, slotY + slotH / 2);
      ctx.restore();
      return;
    }

    const img = await loadImageFromDataUrl(url);
    const scale = Math.min(slotW / img.naturalWidth, slotH / img.naturalHeight);
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    const dx = slotX + (slotW - drawW) / 2;
    const dy = slotY + (slotH - drawH) / 2;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, dx, dy, drawW, drawH);

    if (options.showCutGuides) {
      ctx.save();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = Math.max(1, pxPerMm * 0.22);
      ctx.setLineDash([pxPerMm * 1.8, pxPerMm * 1.4]);
      ctx.strokeRect(dx, dy, drawW, drawH);
      ctx.restore();
    }
  };

  await drawCardInSlot(frontUrl, slots.front, 'FRONT SIDE');
  await drawCardInSlot(backUrl, slots.back, 'BACK SIDE');

  return canvas;
}

export interface SingleDocA4Placement {
  xMm: number; // offset from centered position in mm
  yMm: number; // offset from centered position in mm
  scalePct: number; // 30..100 (% of usable A4 page)
}

export const DEFAULT_SINGLE_A4_PLACEMENT: SingleDocA4Placement = {
  xMm: 0,
  yMm: 0,
  scalePct: 92,
};

/**
 * Computes exact document rect in mm on an A4 page (Portrait or Landscape) with user drag offset & scale.
 */
export function computeSingleDocA4Rect(
  imgWidth: number,
  imgHeight: number,
  placement: SingleDocA4Placement = DEFAULT_SINGLE_A4_PLACEMENT
): {
  pageWmm: number;
  pageHmm: number;
  isLandscape: boolean;
  rect: A4SlotRectMm;
} {
  const isLandscape = imgWidth > imgHeight * 1.15;
  const pageWmm = isLandscape ? 297 : 210;
  const pageHmm = isLandscape ? 210 : 297;
  const marginMm = 10;
  const usableW = (pageWmm - marginMm * 2) * (Math.max(25, Math.min(100, placement.scalePct)) / 100);
  const usableH = (pageHmm - marginMm * 2) * (Math.max(25, Math.min(100, placement.scalePct)) / 100);

  const scale = Math.min(usableW / Math.max(1, imgWidth), usableH / Math.max(1, imgHeight));
  const wMm = imgWidth * scale;
  const hMm = imgHeight * scale;

  const baseX = (pageWmm - wMm) / 2;
  const baseY = (pageHmm - hMm) / 2;

  const xMm = Math.max(2, Math.min(pageWmm - wMm - 2, baseX + placement.xMm));
  const yMm = Math.max(2, Math.min(pageHmm - hMm - 2, baseY + placement.yMm));

  return {
    pageWmm,
    pageHmm,
    isLandscape,
    rect: { xMm, yMm, wMm, hMm },
  };
}

/**
 * Renders a single cropped document onto a pure-white A4 canvas at the user's exact dragged position & scale.
 */
export async function renderSingleDocA4Canvas(
  croppedDataUrl: string,
  placement: SingleDocA4Placement = DEFAULT_SINGLE_A4_PLACEMENT,
  dpi = 300
): Promise<{ canvas: HTMLCanvasElement; isLandscape: boolean }> {
  const img = await loadImageFromDataUrl(croppedDataUrl);
  const layout = computeSingleDocA4Rect(img.naturalWidth, img.naturalHeight, placement);
  const pxPerMm = dpi / 25.4;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(layout.pageWmm * pxPerMm);
  canvas.height = Math.round(layout.pageHmm * pxPerMm);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    img,
    layout.rect.xMm * pxPerMm,
    layout.rect.yMm * pxPerMm,
    layout.rect.wMm * pxPerMm,
    layout.rect.hMm * pxPerMm
  );

  return { canvas, isLandscape: layout.isLandscape };
}

/**
 * Exports one or more scanned documents to an A4 PDF honoring each page's custom drag position & scale.
 */
export async function exportPlacedPagesToPdf(
  items: { dataUrl: string; placement?: SingleDocA4Placement }[]
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const a4Wpt = 595.28;
  const a4Hpt = 841.89;

  for (const item of items) {
    const { canvas, isLandscape } = await renderSingleDocA4Canvas(
      item.dataUrl,
      item.placement ?? DEFAULT_SINGLE_A4_PLACEMENT,
      260
    );
    const jpegUrl = canvas.toDataURL('image/jpeg', 0.95);
    const base64 = jpegUrl.split(',')[1];
    const bytes = Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0));
    const embedded = await pdf.embedJpg(bytes);

    const pageW = isLandscape ? a4Hpt : a4Wpt;
    const pageH = isLandscape ? a4Wpt : a4Hpt;
    const page = pdf.addPage([pageW, pageH]);
    page.drawImage(embedded, { x: 0, y: 0, width: pageW, height: pageH });
  }

  return pdf.save();
}

/**
 * Generates an A4 PDF directly from the composed ID Card A4 Canvas (exact 210 × 297 mm print scale!).
 */
export async function exportIdCardA4Pdf(
  frontUrl: string | null,
  backUrl: string | null,
  options: IdCardA4LayoutOptions = DEFAULT_ID_A4_OPTIONS
): Promise<Uint8Array> {
  const a4Canvas = await renderIdCardA4Canvas(frontUrl, backUrl, { ...options, dpi: 300 });
  const jpegUrl = a4Canvas.toDataURL('image/jpeg', 0.96);
  const base64 = jpegUrl.split(',')[1];
  const bytes = Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0));

  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]);
  const embedded = await pdf.embedJpg(bytes);
  page.drawImage(embedded, { x: 0, y: 0, width: 595.28, height: 841.89 });
  return pdf.save();
}

/**
 * Generates a high-resolution A4 JPG Data URL from the composed ID Card A4 Canvas.
 */
export async function exportIdCardA4Jpg(
  frontUrl: string | null,
  backUrl: string | null,
  options: IdCardA4LayoutOptions = DEFAULT_ID_A4_OPTIONS
): Promise<string> {
  const a4Canvas = await renderIdCardA4Canvas(frontUrl, backUrl, { ...options, dpi: 300 });
  return a4Canvas.toDataURL('image/jpeg', 0.96);
}

/**
 * Generates a high-resolution multi-page A4 PDF with each scanned document neatly fitted on its own white A4 page.
 */
export async function exportScannedPagesToPdf(dataUrls: string[]): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const a4W = 595.28;
  const a4H = 841.89;
  const margin = 32;

  for (const url of dataUrls) {
    const img = await loadImageFromDataUrl(url);
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0);
    const jpegUrl = c.toDataURL('image/jpeg', 0.94);
    const base64 = jpegUrl.split(',')[1];
    const bytes = Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0));
    const embedded = await pdf.embedJpg(bytes);

    const isLandscape = embedded.width > embedded.height * 1.15;
    const pageW = isLandscape ? a4H : a4W;
    const pageH = isLandscape ? a4W : a4H;
    const page = pdf.addPage([pageW, pageH]);

    const maxW = pageW - margin * 2;
    const maxH = pageH - margin * 2;
    const scale = Math.min(maxW / embedded.width, maxH / embedded.height);
    const drawW = embedded.width * scale;
    const drawH = embedded.height * scale;

    page.drawImage(embedded, {
      x: (pageW - drawW) / 2,
      y: (pageH - drawH) / 2,
      width: drawW,
      height: drawH,
    });
  }

  return pdf.save();
}

/**
 * Places both Front (top) and Back (bottom) scanned images neatly onto a SINGLE Portrait A4 PDF page.
 */
export async function exportFrontBackOnSinglePdfPage(
  frontUrl: string,
  backUrl: string
): Promise<Uint8Array> {
  return exportIdCardA4Pdf(frontUrl, backUrl, {
    orientation: 'vertical',
    sizeMode: 'auto-fit',
    spacingMm: 14,
    marginMm: 14,
    showCutGuides: false,
    dpi: 300,
  });
}

export function exportCanvasAsFormat(
  dataUrl: string,
  format: 'jpg' | 'png'
): Promise<string> {
  if (format === 'png') return Promise.resolve(dataUrl);
  return loadImageFromDataUrl(dataUrl).then((img) => {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0);
    return c.toDataURL('image/jpeg', 0.95);
  });
}
