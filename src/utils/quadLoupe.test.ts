import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLoupeImageMetrics,
  computeLoupePlacement,
  findNearestCorner,
} from './quadLoupe';
import type { QuadCorners } from './documentScannerCV';

const SAMPLE_CORNERS: QuadCorners = {
  topLeft: { x: 0.1, y: 0.15 },
  topRight: { x: 0.9, y: 0.12 },
  bottomRight: { x: 0.88, y: 0.85 },
  bottomLeft: { x: 0.12, y: 0.88 },
};

const STAGE = { left: 100, top: 200, width: 400, height: 300 };

test('findNearestCorner matches hovered corner within radius', () => {
  // Exact topLeft pixel is (140, 245)
  assert.equal(findNearestCorner(140, 245, SAMPLE_CORNERS, STAGE, 42), 'topLeft');
  // Slightly offset inside radius
  assert.equal(findNearestCorner(165, 260, SAMPLE_CORNERS, STAGE, 42), 'topLeft');
  // Exact bottomRight pixel is (452, 455)
  assert.equal(findNearestCorner(440, 465, SAMPLE_CORNERS, STAGE, 42), 'bottomRight');
  // Center of image is far from all corners
  assert.equal(findNearestCorner(300, 350, SAMPLE_CORNERS, STAGE, 42), null);
});

test('findNearestCorner handles zero-sized stage gracefully', () => {
  assert.equal(
    findNearestCorner(100, 100, SAMPLE_CORNERS, { left: 0, top: 0, width: 0, height: 0 }, 42),
    null
  );
});

test('computeLoupePlacement stays inside viewport and avoids covering top/bottom corners', () => {
  const viewport = { width: 1440, height: 900 };

  // Top-left corner near top edge should place loupe below and inward
  const tl = computeLoupePlacement(10, 16, 140, viewport, {
    preferOppositeOf: 'topLeft',
  });
  assert.equal(tl.placement, 'below');
  assert.ok(tl.left >= 12);
  assert.ok(tl.top >= 16 + 26);

  // Bottom-right corner near bottom-right edge should place loupe above and stay in viewport
  const br = computeLoupePlacement(1430, 880, 140, viewport, {
    preferOppositeOf: 'bottomRight',
  });
  assert.equal(br.placement, 'above');
  assert.ok(br.left + 140 <= viewport.width - 12);
  assert.ok(br.top < 880 - 140);
});

test('computeLoupeImageMetrics centers the exact corner coordinate under the crosshair', () => {
  const loupeSize = 140;
  const zoom = 3;
  const m = computeLoupeImageMetrics(0.25, 0.5, 400, 300, loupeSize, zoom);
  assert.equal(m.width, 1200);
  assert.equal(m.height, 900);
  // Screen position of corner inside loupe = left + nx * width = loupeSize / 2
  assert.equal(m.left + 0.25 * m.width, loupeSize / 2);
  assert.equal(m.top + 0.5 * m.height, loupeSize / 2);
});
