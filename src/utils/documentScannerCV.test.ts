import test from 'node:test';
import assert from 'node:assert/strict';
import { detectDocumentFromImageData, type Point2D, type QuadCorners } from './documentScannerCV';

function pointInPoly(px: number, py: number, poly: Point2D[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function fillQuad(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  quad: Point2D[],
  color: [number, number, number]
) {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (pointInPoly(x / w, y / h, quad)) {
        const p = (y * w + x) * 4;
        data[p] = color[0];
        data[p + 1] = color[1];
        data[p + 2] = color[2];
        data[p + 3] = 255;
      }
    }
  }
}

function fillRectNorm(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: [number, number, number]
) {
  const px0 = Math.max(0, Math.floor(x0 * w));
  const px1 = Math.min(w, Math.floor(x1 * w));
  const py0 = Math.max(0, Math.floor(y0 * h));
  const py1 = Math.min(h, Math.floor(y1 * h));
  for (let y = py0; y < py1; y++) {
    for (let x = px0; x < px1; x++) {
      const p = (y * w + x) * 4;
      data[p] = color[0];
      data[p + 1] = color[1];
      data[p + 2] = color[2];
      data[p + 3] = 255;
    }
  }
}

function fillBg(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  colorFn: (x: number, y: number) => [number, number, number]
) {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [r, g, b] = colorFn(x / w, y / h);
      const p = (y * w + x) * 4;
      data[p] = Math.max(0, Math.min(255, Math.round(r)));
      data[p + 1] = Math.max(0, Math.min(255, Math.round(g)));
      data[p + 2] = Math.max(0, Math.min(255, Math.round(b)));
      data[p + 3] = 255;
    }
  }
}

function maxCornerError(detected: QuadCorners, expected: Point2D[]): number {
  const det = [detected.topLeft, detected.topRight, detected.bottomRight, detected.bottomLeft];
  let worst = 0;
  for (let i = 0; i < 4; i++) {
    const err = Math.hypot(det[i].x - expected[i].x, det[i].y - expected[i].y);
    if (err > worst) worst = err;
  }
  return worst;
}

test('detects tilted white Aadhaar-like card on textured wooden desk', () => {
  const w = 320;
  const h = 240;
  const data = new Uint8ClampedArray(w * h * 4);
  fillBg(data, w, h, (x, y) => {
    const grain = Math.sin(y * 120 + x * 4) * 10 + Math.sin(y * 270) * 6;
    return [92 + grain, 64 + grain * 0.8, 42 + grain * 0.6];
  });
  const card: Point2D[] = [
    { x: 0.16, y: 0.18 },
    { x: 0.84, y: 0.14 },
    { x: 0.87, y: 0.82 },
    { x: 0.13, y: 0.86 },
  ];
  fillQuad(data, w, h, card, [246, 248, 252]);
  // Internal header bar, text lines, and photo box
  fillRectNorm(data, w, h, 0.2, 0.24, 0.8, 0.31, [14, 58, 138]);
  fillRectNorm(data, w, h, 0.22, 0.4, 0.56, 0.43, [40, 45, 55]);
  fillRectNorm(data, w, h, 0.22, 0.48, 0.52, 0.51, [40, 45, 55]);
  fillRectNorm(data, w, h, 0.62, 0.38, 0.78, 0.65, [110, 120, 135]);

  const res = detectDocumentFromImageData(data, w, h, 960, 720);
  const err = maxCornerError(res.corners, card);
  assert.ok(res.methodUsed !== 'fallback', `expected real detection, got fallback (${res.confidence}%)`);
  assert.ok(err < 0.035, `corner error too large: ${err.toFixed(4)} (got ${JSON.stringify(res.corners)})`);
  assert.ok(res.confidence >= 66, `expected confident detection, got ${res.confidence}%`);
});

test('detects blue PAN-like card on light beige desk', () => {
  const w = 320;
  const h = 240;
  const data = new Uint8ClampedArray(w * h * 4);
  fillBg(data, w, h, (x, y) => [222 - y * 12, 214 - x * 10, 200]);
  const card: Point2D[] = [
    { x: 0.18, y: 0.22 },
    { x: 0.82, y: 0.22 },
    { x: 0.82, y: 0.78 },
    { x: 0.18, y: 0.78 },
  ];
  fillQuad(data, w, h, card, [45, 118, 178]);
  fillRectNorm(data, w, h, 0.22, 0.26, 0.78, 0.34, [24, 54, 108]);
  fillRectNorm(data, w, h, 0.23, 0.42, 0.5, 0.46, [240, 244, 248]);
  fillRectNorm(data, w, h, 0.64, 0.4, 0.77, 0.68, [220, 200, 185]);

  const res = detectDocumentFromImageData(data, w, h, 960, 720);
  const err = maxCornerError(res.corners, card);
  assert.ok(res.methodUsed !== 'fallback', `expected real detection, got fallback`);
  assert.ok(err < 0.03, `PAN corner error too large: ${err.toFixed(4)} (${JSON.stringify(res.corners)})`);
});

test('does NOT crop onto internal photo/header box of an already-cropped white digital card', () => {
  const w = 320;
  const h = 200;
  const data = new Uint8ClampedArray(w * h * 4);
  fillBg(data, w, h, () => [250, 250, 252]);
  // Internal dark header stripe, text lines, and photo box + QR box inside full-frame card
  fillRectNorm(data, w, h, 0.05, 0.08, 0.95, 0.22, [20, 62, 130]);
  fillRectNorm(data, w, h, 0.08, 0.32, 0.30, 0.82, [85, 90, 95]); // photo
  fillRectNorm(data, w, h, 0.35, 0.36, 0.72, 0.40, [30, 35, 45]);
  fillRectNorm(data, w, h, 0.35, 0.46, 0.66, 0.50, [30, 35, 45]);
  fillRectNorm(data, w, h, 0.35, 0.56, 0.68, 0.60, [30, 35, 45]);
  fillRectNorm(data, w, h, 0.75, 0.48, 0.93, 0.86, [25, 25, 25]); // QR

  const res = detectDocumentFromImageData(data, w, h, 960, 600);
  // Must stay near full frame (area >= 0.80) OR cleanly fall back to full frame, NOT crop photo/QR!
  assert.ok(
    res.areaRatio >= 0.80 || res.methodUsed === 'fallback',
    `falsely cropped internal element! method=${res.methodUsed} area=${res.areaRatio} corners=${JSON.stringify(res.corners)}`
  );
});

test('detects white card under diagonal uneven lighting / shadow gradient', () => {
  const w = 320;
  const h = 240;
  const data = new Uint8ClampedArray(w * h * 4);
  fillBg(data, w, h, (x, y) => {
    const shade = 1 - Math.max(0, x + y - 0.8) * 0.42;
    return [75 * shade, 72 * shade, 70 * shade];
  });
  const card: Point2D[] = [
    { x: 0.14, y: 0.16 },
    { x: 0.86, y: 0.18 },
    { x: 0.84, y: 0.84 },
    { x: 0.16, y: 0.82 },
  ];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      const ny = y / h;
      if (pointInPoly(nx, ny, card)) {
        const shade = 1 - Math.max(0, nx + ny - 0.8) * 0.35;
        const p = (y * w + x) * 4;
        data[p] = Math.round(245 * shade);
        data[p + 1] = Math.round(245 * shade);
        data[p + 2] = Math.round(242 * shade);
        data[p + 3] = 255;
      }
    }
  }
  const res = detectDocumentFromImageData(data, w, h, 960, 720);
  const err = maxCornerError(res.corners, card);
  assert.ok(res.methodUsed !== 'fallback', `expected shadow-card detection`);
  assert.ok(err < 0.04, `shadow-card corner error too large: ${err.toFixed(4)} (${JSON.stringify(res.corners)})`);
});

test('detects white A4 document on pale gray desk via enclosed edge contour', () => {
  const w = 240;
  const h = 320;
  const data = new Uint8ClampedArray(w * h * 4);
  fillBg(data, w, h, () => [206, 208, 212]);
  const page: Point2D[] = [
    { x: 0.12, y: 0.10 },
    { x: 0.88, y: 0.10 },
    { x: 0.88, y: 0.90 },
    { x: 0.12, y: 0.90 },
  ];
  fillQuad(data, w, h, page, [252, 252, 254]);
  fillRectNorm(data, w, h, 0.2, 0.2, 0.8, 0.23, [35, 35, 45]);
  fillRectNorm(data, w, h, 0.2, 0.3, 0.75, 0.32, [45, 45, 55]);
  fillRectNorm(data, w, h, 0.2, 0.38, 0.78, 0.40, [45, 45, 55]);

  const res = detectDocumentFromImageData(data, w, h, 720, 960);
  const err = maxCornerError(res.corners, page);
  assert.ok(res.methodUsed !== 'fallback', `expected low-contrast A4 detection`);
  assert.ok(err < 0.035, `A4 corner error too large: ${err.toFixed(4)} (${JSON.stringify(res.corners)})`);
});

test('falls back cleanly instead of hallucinating a random box on cluttered random noise', () => {
  const w = 240;
  const h = 180;
  const data = new Uint8ClampedArray(w * h * 4);
  // Deterministic pseudo-random textured clutter with no document rectangle
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  fillBg(data, w, h, (x, y) => {
    const wave = Math.sin(x * 38) * Math.cos(y * 32) * 35;
    const n = (rand() - 0.5) * 45;
    return [120 + wave + n, 115 + wave * 0.6 + n, 110 - wave * 0.4 + n];
  });

  const res = detectDocumentFromImageData(data, w, h, 720, 540);
  assert.ok(
    res.methodUsed === 'fallback' || res.confidence < 66,
    `expected fallback or low confidence on noise, got ${res.methodUsed} ${res.confidence}%`
  );
});

test('detects strongly tilted (16°) card accurately', () => {
  const w = 320;
  const h = 240;
  const data = new Uint8ClampedArray(w * h * 4);
  fillBg(data, w, h, () => [52, 58, 68]);
  // Rotated ~16 degrees around center (0.5, 0.5)
  const cos = Math.cos((16 * Math.PI) / 180);
  const sin = Math.sin((16 * Math.PI) / 180);
  const aspect = w / h;
  const rotPt = (lx: number, ly: number): Point2D => {
    const rx = lx * aspect * cos - ly * sin;
    const ry = lx * aspect * sin + ly * cos;
    return { x: 0.5 + rx / aspect, y: 0.5 + ry };
  };
  const card: Point2D[] = [
    rotPt(-0.27, -0.22),
    rotPt(0.27, -0.22),
    rotPt(0.27, 0.22),
    rotPt(-0.27, 0.22),
  ];
  fillQuad(data, w, h, card, [248, 248, 244]);

  const res = detectDocumentFromImageData(data, w, h, 960, 720);
  const err = maxCornerError(res.corners, card);
  assert.ok(res.methodUsed !== 'fallback', `expected rotated card detection`);
  assert.ok(err < 0.035, `rotated corner error too large: ${err.toFixed(4)} (${JSON.stringify(res.corners)})`);
});
