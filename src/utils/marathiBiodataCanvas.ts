import { PDFDocument } from 'pdf-lib';
import {
  getBiodataFontOption,
  getBiodataLayoutMode,
  isIllustratedTemplate,
  resolveWatermarkId,
  type BiodataField,
  type BiodataTemplate,
  type DeityIconId,
  type MandalaWatermarkId,
  type MarathiBiodataData,
} from '../data/biodataTemplates';
import { resolveBiodataArtwork } from '../data/biodataWeddingAssets';

const A4_WIDTH_PX = 1860; // ~225 DPI A4 (210mm)
const A4_HEIGHT_PX = 2630; // ~225 DPI A4 (297mm)
const DEFAULT_FONT_FAMILY = "'Noto Sans Devanagari', 'Plus Jakarta Sans', 'DM Sans', sans-serif";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCornerOrnament(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  flipX: number,
  flipY: number,
  template: BiodataTemplate
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flipX, flipY);

  const primary = template.primary;
  const accent = template.accent;

  if (template.borderStyle === 'floral-corners') {
    // Graceful floral petals in corner
    ctx.strokeStyle = accent;
    ctx.fillStyle = primary;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(size * 0.55, size * 0.1, size * 0.9, size * 0.14);
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(size * 0.1, size * 0.55, size * 0.14, size * 0.9);
    ctx.stroke();

    // Decorative lotus petals
    const petals = [
      { cx: size * 0.24, cy: size * 0.24, rx: size * 0.2, ry: size * 0.08, rot: Math.PI / 4 },
      { cx: size * 0.44, cy: size * 0.14, rx: size * 0.15, ry: size * 0.06, rot: 0.18 },
      { cx: size * 0.14, cy: size * 0.44, rx: size * 0.15, ry: size * 0.06, rot: Math.PI / 2 - 0.18 },
    ];
    for (const p of petals) {
      ctx.save();
      ctx.translate(p.cx, p.cy);
      ctx.rotate(p.rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.28;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = primary;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(size * 0.14, size * 0.14, size * 0.07, 0, Math.PI * 2);
    ctx.fillStyle = primary;
    ctx.fill();
  } else if (template.borderStyle === 'diamond-frame') {
    // Geometric royal diamonds
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.42);
    ctx.lineTo(size * 0.42, 0);
    ctx.lineTo(size * 0.84, size * 0.42);
    ctx.stroke();

    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(size * 0.24, size * 0.08);
    ctx.lineTo(size * 0.4, size * 0.24);
    ctx.lineTo(size * 0.24, size * 0.4);
    ctx.lineTo(size * 0.08, size * 0.24);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  } else if (template.borderStyle === 'scallop-corner') {
    // Auspicious mandapa scallop arc
    ctx.strokeStyle = primary;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.56, 0, Math.PI / 2);
    ctx.stroke();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.42, 0, Math.PI / 2);
    ctx.stroke();

    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.arc(size * 0.22, size * 0.22, size * 0.075, 0, Math.PI * 2);
    ctx.fill();
  } else if (template.borderStyle === 'minimal-gold') {
    // Clean executive L-brackets
    ctx.strokeStyle = accent;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.72);
    ctx.lineTo(0, 0);
    ctx.lineTo(size * 0.72, 0);
    ctx.stroke();

    ctx.fillStyle = primary;
    ctx.fillRect(10, 10, 14, 14);
  } else {
    // Classic Royal Ornate Corner (used for ornate-double, temple-arch, paithani-dots, royal-band, palace-crest)
    ctx.strokeStyle = primary;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.85);
    ctx.lineTo(0, 0);
    ctx.lineTo(size * 0.85, 0);
    ctx.stroke();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(14, size * 0.66);
    ctx.lineTo(14, 14);
    ctx.lineTo(size * 0.66, 14);
    ctx.stroke();

    // Inner filigree square + jewel dot
    ctx.strokeStyle = primary;
    ctx.lineWidth = 2.8;
    ctx.strokeRect(24, 24, size * 0.26, size * 0.26);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(24 + size * 0.13, 24 + size * 0.13, size * 0.065, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawTemplateBorder(ctx: CanvasRenderingContext2D, template: BiodataTemplate) {
  const W = A4_WIDTH_PX;
  const H = A4_HEIGHT_PX;

  // Paper base fill
  ctx.fillStyle = template.paperBg;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative top tint for royal-band / palace-crest
  if (template.borderStyle === 'royal-band') {
    ctx.fillStyle = template.sectionBg;
    ctx.fillRect(54, 54, W - 108, 360);
  }

  const m1 = 54;
  const m2 = 76;

  // Outer frame
  ctx.strokeStyle = template.primary;
  ctx.lineWidth = template.borderStyle === 'minimal-gold' ? 5 : 10;
  ctx.strokeRect(m1, m1, W - m1 * 2, H - m1 * 2);

  // Inner accent frame
  ctx.strokeStyle = template.accent;
  ctx.lineWidth = template.borderStyle === 'minimal-gold' ? 2.5 : 4;
  ctx.strokeRect(m2, m2, W - m2 * 2, H - m2 * 2);

  // Third ultra-thin framing line for ornate & palace styles
  if (
    template.borderStyle === 'ornate-double' ||
    template.borderStyle === 'palace-crest' ||
    template.borderStyle === 'royal-band'
  ) {
    const m3 = 90;
    ctx.strokeStyle = template.primary;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 2;
    ctx.strokeRect(m3, m3, W - m3 * 2, H - m3 * 2);
    ctx.globalAlpha = 1;
  }

  // Paithani golden woven dots between outer & inner border
  if (template.borderStyle === 'paithani-dots') {
    ctx.fillStyle = template.accent;
    const step = 42;
    for (let x = m1 + 36; x <= W - m1 - 36; x += step) {
      ctx.beginPath();
      ctx.arc(x, (m1 + m2) / 2, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, H - (m1 + m2) / 2, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let y = m1 + 36; y <= H - m1 - 36; y += step) {
      ctx.beginPath();
      ctx.arc((m1 + m2) / 2, y, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(W - (m1 + m2) / 2, y, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Temple Arch / Palace Crest Top Decorative Arch
  if (template.borderStyle === 'temple-arch' || template.borderStyle === 'palace-crest') {
    ctx.save();
    ctx.strokeStyle = template.accent;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(W * 0.24, m2 + 24);
    ctx.quadraticCurveTo(W * 0.38, m2 + 22, W * 0.5, m2 - 2);
    ctx.quadraticCurveTo(W * 0.62, m2 + 22, W * 0.76, m2 + 24);
    ctx.stroke();

    ctx.strokeStyle = template.primary;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(W * 0.29, m2 + 34);
    ctx.quadraticCurveTo(W * 0.41, m2 + 30, W * 0.5, m2 + 12);
    ctx.quadraticCurveTo(W * 0.59, m2 + 30, W * 0.71, m2 + 34);
    ctx.stroke();
    ctx.restore();
  }

  // Four ornamental corners
  const cornerInset = m2 + 8;
  const cornerSize = 112;
  drawCornerOrnament(ctx, cornerInset, cornerInset, cornerSize, 1, 1, template);
  drawCornerOrnament(ctx, W - cornerInset, cornerInset, cornerSize, -1, 1, template);
  drawCornerOrnament(ctx, cornerInset, H - cornerInset, cornerSize, 1, -1, template);
  drawCornerOrnament(ctx, W - cornerInset, H - cornerInset, cornerSize, -1, -1, template);
}

export function drawMandalaWatermark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  styleId: MandalaWatermarkId,
  template: { primary: string; accent: string },
  opacity: number
) {
  if (styleId === 'none' || opacity <= 0) return;

  ctx.save();
  ctx.translate(cx, cy);
  const scale = radius / 200;
  ctx.scale(scale, scale);
  ctx.globalAlpha = opacity;

  const { primary, accent } = template;

  const strokeCircle = (r: number, color: string, width: number, dash?: number[]) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    if (dash) ctx.setLineDash(dash);
    ctx.stroke();
    ctx.restore();
  };

  const fillCircle = (x: number, y: number, r: number, color: string, alpha = 1) => {
    ctx.save();
    ctx.globalAlpha = opacity * alpha;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  };

  if (styleId === 'lotus-mandala') {
    strokeCircle(184, accent, 2, [6, 6]);
    strokeCircle(172, primary, 2.4);
    strokeCircle(118, accent, 1.8);
    strokeCircle(68, primary, 2);
    fillCircle(0, 0, 24, accent, 0.25);
    strokeCircle(24, primary, 2);

    for (let i = 0; i < 16; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 16);
      ctx.beginPath();
      ctx.moveTo(0, -118);
      ctx.bezierCurveTo(22, -136, 22, -158, 0, -178);
      ctx.bezierCurveTo(-22, -158, -22, -136, 0, -118);
      ctx.closePath();
      ctx.fillStyle = accent;
      ctx.globalAlpha = opacity * 0.14;
      ctx.fill();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = primary;
      ctx.lineWidth = 2.1;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -126);
      ctx.lineTo(0, -166);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.3;
      ctx.stroke();

      fillCircle(0, -184, 3.4, primary);
      ctx.restore();
    }

    for (let i = 0; i < 12; i++) {
      ctx.save();
      ctx.rotate(((i * 30 + 15) * Math.PI) / 180);
      ctx.beginPath();
      ctx.moveTo(0, -68);
      ctx.bezierCurveTo(18, -86, 16, -106, 0, -118);
      ctx.bezierCurveTo(-16, -106, -18, -86, 0, -68);
      ctx.closePath();
      ctx.fillStyle = primary;
      ctx.globalAlpha = opacity * 0.12;
      ctx.fill();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.bezierCurveTo(12, -38, 11, -54, 0, -66);
      ctx.bezierCurveTo(-11, -54, -12, -38, 0, -24);
      ctx.closePath();
      ctx.fillStyle = primary;
      ctx.globalAlpha = opacity * 0.18;
      ctx.fill();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = primary;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    fillCircle(0, 0, 8, primary);
  } else if (styleId === 'sunburst-chakra') {
    strokeCircle(186, primary, 2);
    strokeCircle(174, accent, 2.5, [3, 7]);
    strokeCircle(134, primary, 2.4);
    strokeCircle(88, accent, 2);
    strokeCircle(44, primary, 2.2);

    for (let i = 0; i < 24; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 12);
      ctx.beginPath();
      ctx.moveTo(0, -184);
      ctx.lineTo(7, -136);
      ctx.lineTo(-7, -136);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? primary : accent;
      ctx.globalAlpha = opacity * 0.22;
      ctx.fill();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = primary;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -88);
      ctx.lineTo(0, -134);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      fillCircle(0, -112, 3, primary);
      ctx.restore();
    }

    for (let i = 0; i < 12; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 6);
      ctx.beginPath();
      ctx.moveTo(0, -88);
      ctx.lineTo(12, -46);
      ctx.lineTo(0, -36);
      ctx.lineTo(-12, -46);
      ctx.closePath();
      ctx.fillStyle = accent;
      ctx.globalAlpha = opacity * 0.18;
      ctx.fill();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = primary;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }
    fillCircle(0, 0, 18, primary, 0.22);
    strokeCircle(18, primary, 2.2);
    fillCircle(0, 0, 7, primary);
  } else if (styleId === 'peacock-floral') {
    strokeCircle(182, accent, 1.8);
    strokeCircle(110, primary, 1.8, [5, 5]);
    strokeCircle(54, accent, 2);

    for (let i = 0; i < 12; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 6);
      ctx.beginPath();
      ctx.moveTo(0, -54);
      ctx.bezierCurveTo(36, -88, 32, -154, 0, -184);
      ctx.bezierCurveTo(-32, -154, -36, -88, 0, -54);
      ctx.closePath();
      ctx.fillStyle = accent;
      ctx.globalAlpha = opacity * 0.12;
      ctx.fill();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = primary;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, -142, 13, 21, 0, 0, Math.PI * 2);
      ctx.fillStyle = primary;
      ctx.globalAlpha = opacity * 0.16;
      ctx.fill();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, -145, 6, 10, 0, 0, Math.PI * 2);
      ctx.fillStyle = primary;
      ctx.globalAlpha = opacity * 0.35;
      ctx.fill();
      ctx.globalAlpha = opacity;

      fillCircle(0, -94, 4, accent);
      ctx.restore();
    }

    for (let i = 0; i < 12; i++) {
      ctx.save();
      ctx.rotate(((i * 30 + 15) * Math.PI) / 180);
      ctx.beginPath();
      ctx.ellipse(0, -34, 6, 16, 0, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.globalAlpha = opacity * 0.2;
      ctx.fill();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = primary;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
    fillCircle(0, 0, 14, primary, 0.28);
    strokeCircle(14, primary, 2);
  } else if (styleId === 'paithani-star') {
    strokeCircle(186, primary, 2.4);
    strokeCircle(172, accent, 2);

    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16;
      fillCircle(Math.cos(a) * 179, Math.sin(a) * 179, 3.2, accent);
    }

    for (const deg of [0, 45]) {
      ctx.save();
      ctx.rotate((deg * Math.PI) / 180);
      ctx.fillStyle = accent;
      ctx.globalAlpha = opacity * 0.08;
      ctx.fillRect(-118, -118, 236, 236);
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = primary;
      ctx.lineWidth = 2.6;
      ctx.strokeRect(-118, -118, 236, 236);
      ctx.restore();
    }
    for (const deg of [22.5, 67.5]) {
      ctx.save();
      ctx.rotate((deg * Math.PI) / 180);
      ctx.fillStyle = primary;
      ctx.globalAlpha = opacity * 0.07;
      ctx.fillRect(-86, -86, 172, 172);
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(-86, -86, 172, 172);
      ctx.restore();
    }

    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      ctx.beginPath();
      ctx.moveTo(0, -162);
      ctx.lineTo(12, -142);
      ctx.lineTo(0, -122);
      ctx.lineTo(-12, -142);
      ctx.closePath();
      ctx.fillStyle = accent;
      ctx.globalAlpha = opacity * 0.22;
      ctx.fill();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = primary;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      fillCircle(0, -64, 4.5, primary);
      ctx.restore();
    }
    fillCircle(0, 0, 48, accent, 0.14);
    strokeCircle(48, primary, 2.2);
    strokeCircle(22, accent, 2);
    fillCircle(0, 0, 8, primary);
  } else if (styleId === 'kalash-ring') {
    strokeCircle(184, accent, 2);
    strokeCircle(144, primary, 2.4);
    strokeCircle(96, accent, 1.8);
    strokeCircle(48, primary, 2);

    for (let i = 0; i < 16; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 8);
      ctx.beginPath();
      ctx.ellipse(0, -144, 26, 34, 0, Math.PI, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.globalAlpha = opacity * 0.14;
      ctx.fill();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = primary;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, -144, 16, 22, 0, Math.PI, Math.PI * 2);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      fillCircle(0, -164, 3.6, primary);

      ctx.beginPath();
      ctx.moveTo(0, -138);
      ctx.lineTo(11, -116);
      ctx.lineTo(0, -98);
      ctx.lineTo(-11, -116);
      ctx.closePath();
      ctx.fillStyle = primary;
      ctx.globalAlpha = opacity * 0.14;
      ctx.fill();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = primary;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      ctx.beginPath();
      ctx.moveTo(0, -48);
      ctx.quadraticCurveTo(22, -72, 0, -94);
      ctx.quadraticCurveTo(-22, -72, 0, -48);
      ctx.closePath();
      ctx.fillStyle = accent;
      ctx.globalAlpha = opacity * 0.18;
      ctx.fill();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    fillCircle(0, 0, 16, primary, 0.22);
    strokeCircle(16, primary, 2);
  } else if (styleId === 'royal-jaali') {
    strokeCircle(186, primary, 2.5);
    strokeCircle(176, accent, 1.6);
    strokeCircle(130, accent, 1.8);
    strokeCircle(76, primary, 2);

    for (let i = 0; i < 12; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 6);
      ctx.beginPath();
      ctx.arc(0, -104, 52, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.globalAlpha = opacity * 0.05;
      ctx.fill();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = primary;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -132);
      ctx.quadraticCurveTo(16, -156, 0, -176);
      ctx.quadraticCurveTo(-16, -156, 0, -132);
      ctx.closePath();
      ctx.fillStyle = primary;
      ctx.globalAlpha = opacity * 0.16;
      ctx.fill();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.stroke();
      fillCircle(0, -154, 3.2, accent);
      ctx.restore();
    }

    for (let i = 0; i < 12; i++) {
      ctx.save();
      ctx.rotate(((i * 30 + 15) * Math.PI) / 180);
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.quadraticCurveTo(14, -48, 0, -74);
      ctx.quadraticCurveTo(-14, -48, 0, -22);
      ctx.closePath();
      ctx.fillStyle = accent;
      ctx.globalAlpha = opacity * 0.16;
      ctx.fill();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = primary;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }
    fillCircle(0, 0, 22, primary, 0.18);
    strokeCircle(22, primary, 2.2);
    fillCircle(0, 0, 9, accent);
  } else if (styleId === 'rangoli-bloom') {
    strokeCircle(178, accent, 2, [4, 6]);
    strokeCircle(122, primary, 2);
    strokeCircle(64, accent, 2);

    for (let i = 0; i < 12; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 6);
      ctx.beginPath();
      ctx.moveTo(0, -64);
      ctx.bezierCurveTo(24, -96, 28, -132, 0, -178);
      ctx.bezierCurveTo(-28, -132, -24, -96, 0, -64);
      ctx.closePath();
      ctx.fillStyle = primary;
      ctx.globalAlpha = opacity * 0.1;
      ctx.fill();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = primary;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -84);
      ctx.bezierCurveTo(12, -106, 14, -130, 0, -156);
      ctx.bezierCurveTo(-14, -130, -12, -106, 0, -84);
      ctx.closePath();
      ctx.fillStyle = accent;
      ctx.globalAlpha = opacity * 0.16;
      ctx.fill();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      fillCircle(0, -186, 4.5, primary);
      ctx.restore();
    }

    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12 + Math.PI / 24;
      fillCircle(Math.cos(a) * 168, Math.sin(a) * 168, 3, accent);
    }

    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.ellipse(0, -34, 13, 26, 0, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.globalAlpha = opacity * 0.18;
      ctx.fill();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = primary;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    fillCircle(0, 0, 12, primary);
  } else if (styleId === 'shree-yantra') {
    strokeCircle(186, primary, 2.4);
    strokeCircle(174, accent, 2);
    strokeCircle(134, primary, 2.2);
    strokeCircle(102, accent, 1.8);

    for (let i = 0; i < 16; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 8);
      ctx.beginPath();
      ctx.moveTo(-18, -134);
      ctx.quadraticCurveTo(0, -174, 18, -134);
      ctx.fillStyle = accent;
      ctx.globalAlpha = opacity * 0.14;
      ctx.fill();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = primary;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      ctx.beginPath();
      ctx.moveTo(-22, -102);
      ctx.quadraticCurveTo(0, -136, 22, -102);
      ctx.fillStyle = primary;
      ctx.globalAlpha = opacity * 0.12;
      ctx.fill();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    const drawTri = (pts: [number, number][], strokeColor: string, lw: number, fillColor?: string, fa = 0) => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      ctx.lineTo(pts[1][0], pts[1][1]);
      ctx.lineTo(pts[2][0], pts[2][1]);
      ctx.closePath();
      if (fillColor && fa > 0) {
        ctx.fillStyle = fillColor;
        ctx.globalAlpha = opacity * fa;
        ctx.fill();
        ctx.globalAlpha = opacity;
      }
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lw;
      ctx.stroke();
    };

    drawTri([[0, -96], [84, 50], [-84, 50]], primary, 2.4, accent, 0.08);
    drawTri([[0, 96], [84, -50], [-84, -50]], primary, 2.4, primary, 0.06);
    drawTri([[0, -68], [60, 36], [-60, 36]], accent, 2);
    drawTri([[0, 68], [60, -36], [-60, -36]], accent, 2);
    drawTri([[0, -40], [35, 21], [-35, 21]], primary, 1.8);
    drawTri([[0, 40], [35, -21], [-35, -21]], primary, 1.8);
    fillCircle(0, 0, 6, primary);
  }

  ctx.restore();
}

function drawDeityBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  deity: DeityIconId,
  template: BiodataTemplate
) {
  if (deity === 'none') return;

  ctx.save();
  // Subtle gold/primary medallion circle
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = template.sectionBg;
  ctx.fill();
  ctx.strokeStyle = template.accent;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, radius - 7, 0, Math.PI * 2);
  ctx.strokeStyle = template.primary;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.fillStyle = template.primary;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (deity === 'om') {
    ctx.font = `700 ${Math.round(radius * 1.18)}px ${DEFAULT_FONT_FAMILY}`;
    ctx.fillText('ॐ', cx, cy + 4);
  } else if (deity === 'swastik') {
    // Crisp vector Swastik
    const s = radius * 0.48;
    ctx.strokeStyle = template.primary;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy - s);
    ctx.lineTo(cx, cy + s);
    ctx.moveTo(cx - s, cy);
    ctx.lineTo(cx + s, cy);
    // Four arms
    ctx.moveTo(cx, cy - s);
    ctx.lineTo(cx + s * 0.72, cy - s);
    ctx.moveTo(cx + s, cy);
    ctx.lineTo(cx + s, cy + s * 0.72);
    ctx.moveTo(cx, cy + s);
    ctx.lineTo(cx - s * 0.72, cy + s);
    ctx.moveTo(cx - s, cy);
    ctx.lineTo(cx - s, cy - s * 0.72);
    ctx.stroke();
    // Four dots
    const d = s * 0.45;
    for (const [dx, dy] of [
      [-d, -d],
      [d, -d],
      [d, d],
      [-d, d],
    ]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (deity === 'kalash') {
    // Traditional Kalash with mango leaves & coconut
    ctx.fillStyle = template.primary;
    ctx.beginPath();
    ctx.ellipse(cx, cy + radius * 0.22, radius * 0.38, radius * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - radius * 0.2, cy - radius * 0.14, radius * 0.4, radius * 0.14);
    // Coconut
    ctx.fillStyle = template.accent;
    ctx.beginPath();
    ctx.ellipse(cx, cy - radius * 0.28, radius * 0.22, radius * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    // Side leaves
    ctx.strokeStyle = '#197542';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - radius * 0.18, cy - radius * 0.12);
    ctx.quadraticCurveTo(cx - radius * 0.48, cy - radius * 0.38, cx - radius * 0.34, cy - radius * 0.04);
    ctx.moveTo(cx + radius * 0.18, cy - radius * 0.12);
    ctx.quadraticCurveTo(cx + radius * 0.48, cy - radius * 0.38, cx + radius * 0.34, cy - radius * 0.04);
    ctx.stroke();
  } else if (deity === 'dhamma') {
    // 8-spoke Dhammachakra wheel
    const rOuter = radius * 0.58;
    const rInner = radius * 0.16;
    ctx.strokeStyle = template.primary;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, rInner, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * rInner, cy + Math.sin(ang) * rInner);
      ctx.lineTo(cx + Math.cos(ang) * rOuter, cy + Math.sin(ang) * rOuter);
      ctx.stroke();
    }
  } else if (deity === 'cross') {
    ctx.strokeStyle = template.primary;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy - radius * 0.56);
    ctx.lineTo(cx, cy + radius * 0.56);
    ctx.moveTo(cx - radius * 0.42, cy - radius * 0.16);
    ctx.lineTo(cx + radius * 0.42, cy - radius * 0.16);
    ctx.stroke();
  } else if (deity === 'crescent') {
    ctx.fillStyle = template.primary;
    ctx.beginPath();
    ctx.arc(cx - 2, cy, radius * 0.48, 0.35 * Math.PI, 1.65 * Math.PI, false);
    ctx.arc(cx + radius * 0.18, cy, radius * 0.38, 1.55 * Math.PI, 0.45 * Math.PI, true);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = template.accent;
    ctx.beginPath();
    ctx.arc(cx + radius * 0.3, cy - radius * 0.08, 6.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Shree Ganesh iconic minimalist devotional calligraphy glyph ("श्री" + Ganesh tilak crown)
    ctx.font = `700 ${Math.round(radius * 0.96)}px ${DEFAULT_FONT_FAMILY}`;
    ctx.fillText('श्री', cx, cy + 5);
    // Decorative top dot/crown
    ctx.fillStyle = template.accent;
    ctx.beginPath();
    ctx.arc(cx, cy - radius * 0.62, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const clean = text.trim();
  if (!clean) return ['—'];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      // If single word exceeds maxWidth, split characters gracefully
      if (ctx.measureText(word).width > maxWidth) {
        let chunk = '';
        for (const ch of Array.from(word)) {
          if (ctx.measureText(chunk + ch).width <= maxWidth) {
            chunk += ch;
          } else {
            if (chunk) lines.push(chunk);
            chunk = ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawSectionBanner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  title: string,
  template: BiodataTemplate,
  fontSize: number,
  fontFamily: string
) {
  ctx.save();
  if (template.headerStyle === 'filled-band') {
    drawRoundedRectPath(ctx, x, y, width, height, 10);
    ctx.fillStyle = template.primary;
    ctx.fill();
    // Subtle gold inner hairline
    ctx.strokeStyle = template.accent;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${fontSize}px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, x + 28, y + height / 2 + 2);
  } else if (template.headerStyle === 'tinted-bar') {
    drawRoundedRectPath(ctx, x, y, width, height, 10);
    ctx.fillStyle = template.sectionBg;
    ctx.fill();
    ctx.strokeStyle = template.accent;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Small diamond bullet
    ctx.fillStyle = template.primary;
    ctx.beginPath();
    ctx.moveTo(x + 24, y + height / 2 - 7);
    ctx.lineTo(x + 31, y + height / 2);
    ctx.lineTo(x + 24, y + height / 2 + 7);
    ctx.lineTo(x + 17, y + height / 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = template.primary;
    ctx.font = `700 ${fontSize}px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, x + 46, y + height / 2 + 2);
  } else if (template.headerStyle === 'centered-crest') {
    // Centered pill-crest with side ornamental lines
    ctx.strokeStyle = template.accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y + height / 2);
    ctx.lineTo(x + width, y + height / 2);
    ctx.stroke();

    ctx.font = `700 ${fontSize}px ${fontFamily}`;
    const textW = ctx.measureText(title).width;
    const boxW = Math.min(width - 80, textW + 86);
    const boxX = x + (width - boxW) / 2;

    drawRoundedRectPath(ctx, boxX, y, boxW, height, height / 2);
    ctx.fillStyle = template.sectionBg;
    ctx.fill();
    ctx.strokeStyle = template.primary;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = template.primary;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, x + width / 2, y + height / 2 + 2);
  } else {
    // underline-ornament
    ctx.fillStyle = template.primary;
    ctx.font = `700 ${fontSize + 2}px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, x + 6, y + height / 2 - 2);

    ctx.strokeStyle = template.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y + height - 2);
    ctx.lineTo(x + width, y + height - 2);
    ctx.stroke();

    ctx.strokeStyle = template.primary;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, y + height - 2);
    ctx.lineTo(x + Math.min(280, width * 0.35), y + height - 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCoverBackground(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetW: number,
  targetH: number
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const targetRatio = targetW / targetH;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (imgRatio > targetRatio) {
    sw = img.naturalHeight * targetRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / targetRatio;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
}

async function drawFramedPhoto(
  ctx: CanvasRenderingContext2D,
  data: MarathiBiodataData,
  photoX: number,
  photoY: number,
  photoW: number,
  photoH: number,
  frameBg: string,
  framePrimary: string,
  frameAccent: string
) {
  if (!data.showPhoto || !data.photoDataUrl) return;
  try {
    const img = await loadImage(data.photoDataUrl);
    ctx.save();
    const shapePath = (inset = 0) => {
      const px = photoX + inset;
      const py = photoY + inset;
      const pw = photoW - inset * 2;
      const ph = photoH - inset * 2;
      if (data.photoShape === 'oval' || data.photoShape === 'circle') {
        ctx.beginPath();
        ctx.ellipse(px + pw / 2, py + ph / 2, pw / 2, ph / 2, 0, 0, Math.PI * 2);
      } else if (data.photoShape === 'rounded') {
        drawRoundedRectPath(ctx, px, py, pw, ph, 22);
      } else {
        ctx.beginPath();
        ctx.rect(px, py, pw, ph);
      }
    };

    shapePath(-7);
    ctx.fillStyle = frameBg;
    ctx.fill();
    ctx.strokeStyle = frameAccent;
    ctx.lineWidth = 4.5;
    ctx.stroke();

    ctx.save();
    shapePath(0);
    ctx.clip();

    const zoom = Math.max(1, Math.min(1.8, data.photoZoom ?? 1));
    const offsetYRatio = Math.max(0, Math.min(1, (data.photoOffsetY ?? 20) / 100));
    const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
    const boxRatio = photoW / photoH;
    let baseSw = img.naturalWidth;
    let baseSh = img.naturalHeight;
    if (imgRatio > boxRatio) {
      baseSw = img.naturalHeight * boxRatio;
    } else {
      baseSh = img.naturalWidth / boxRatio;
    }
    const sw = baseSw / zoom;
    const sh = baseSh / zoom;
    const sx = (img.naturalWidth - sw) / 2;
    const sy = Math.max(0, Math.min(img.naturalHeight - sh, (img.naturalHeight - sh) * offsetYRatio));
    ctx.drawImage(img, sx, sy, sw, sh, photoX, photoY, photoW, photoH);
    ctx.restore();

    shapePath(0);
    ctx.strokeStyle = framePrimary;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  } catch {
    // Gracefully skip photo if decoding fails
  }
}

function drawCompactSectionBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  title: string,
  primary: string,
  accent: string,
  sectionBg: string,
  fontSize: number,
  fontFamily: string,
  darkSurface: boolean,
  headerStyle: BiodataTemplate['headerStyle']
) {
  ctx.save();
  if (headerStyle === 'filled-band' && !darkSurface) {
    drawRoundedRectPath(ctx, x, y, w, h, 8);
    ctx.fillStyle = primary;
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${fontSize}px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, x + 20, y + h / 2 + 1, w - 36);
  } else if (headerStyle === 'underline-ornament') {
    ctx.fillStyle = primary;
    ctx.font = `700 ${fontSize + 1}px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, x + 4, y + h / 2 - 2, w - 12);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y + h - 2);
    ctx.lineTo(x + w, y + h - 2);
    ctx.stroke();
    ctx.strokeStyle = primary;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y + h - 2);
    ctx.lineTo(x + Math.min(200, w * 0.36), y + h - 2);
    ctx.stroke();
  } else {
    drawRoundedRectPath(ctx, x, y, w, h, 8);
    ctx.fillStyle = sectionBg;
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(x + 16, y + h / 2 - 5);
    ctx.lineTo(x + 21, y + h / 2);
    ctx.lineTo(x + 16, y + h / 2 + 5);
    ctx.lineTo(x + 11, y + h / 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = primary;
    ctx.font = `700 ${fontSize}px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, x + 32, y + h / 2 + 1, w - 42);
  }
  ctx.restore();
}

function drawFittedFieldStack(
  ctx: CanvasRenderingContext2D,
  fields: BiodataField[],
  x: number,
  startY: number,
  w: number,
  labelFrac: number,
  fontSize: number,
  lineH: number,
  rowGap: number,
  fontFamily: string,
  labelColor: string,
  textColor: string,
  accentColor: string,
  maxY: number
): number {
  let y = startY;
  const labelW = Math.round(w * labelFrac);
  const colonX = x + labelW + 6;
  const valX = colonX + 20;
  const valW = Math.max(110, x + w - valX);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  for (const field of fields) {
    if (y + lineH > maxY + 8) break;
    ctx.fillStyle = labelColor;
    ctx.font = `700 ${fontSize}px ${fontFamily}`;
    ctx.fillText(field.label.trim() || 'तपशील', x + 4, y, labelW - 6);
    ctx.fillStyle = accentColor;
    ctx.fillText(':', colonX, y);
    ctx.fillStyle = textColor;
    ctx.font = `500 ${fontSize}px ${fontFamily}`;
    const lines = wrapTextLines(ctx, field.value.trim() || '—', valW);
    lines.forEach((line, idx) => {
      if (y + idx * lineH + lineH <= maxY + 12) {
        ctx.fillText(line, valX, y + idx * lineH);
      }
    });
    y += Math.max(1, lines.length) * lineH + rowGap;
  }
  return y;
}

async function renderIllustratedBiodataCanvas(
  ctx: CanvasRenderingContext2D,
  data: MarathiBiodataData,
  template: BiodataTemplate,
  bgUrl: string
): Promise<void> {
  const W = A4_WIDTH_PX;
  const H = A4_HEIGHT_PX;
  const layoutMode = getBiodataLayoutMode(template);
  const isDark = Boolean(template.isDark);
  const fontOption = getBiodataFontOption(data.fontFamily || template.defaultFontId);
  const activeFont = fontOption.cssFamily;
  const headingFont = fontOption.headingFamily;
  const insets = template.safeInsets || { top: 30, right: 8, bottom: 8, left: 8 };

  ctx.fillStyle = template.paperBg;
  ctx.fillRect(0, 0, W, H);

  try {
    const bgImg = await loadImage(bgUrl);
    drawCoverBackground(ctx, bgImg, W, H);
  } catch {
    // Keep solid paper background fallback
  }

  // Optional user-selected mandala overlay
  if (data.watermarkStyle !== 'auto' && data.watermarkStyle !== 'none') {
    const wmId = resolveWatermarkId(data, template);
    drawMandalaWatermark(ctx, W / 2, H * 0.62, W * 0.28, wmId, template, data.watermarkOpacity ?? 0.08);
  }

  const personalRows = data.showPersonalSection
    ? data.personalFields.filter((f) => f.enabled && (f.label.trim() || f.value.trim()))
    : [];
  const familyRows = data.showFamilySection
    ? data.familyFields.filter((f) => f.enabled && (f.label.trim() || f.value.trim()))
    : [];
  const contactRows = data.showContactSection
    ? data.contactFields.filter((f) => f.enabled && (f.label.trim() || f.value.trim()))
    : [];
  const totalRows = personalRows.length + familyRows.length + contactRows.length;

  const sizeMult = data.fontSize === 'compact' ? 0.92 : data.fontSize === 'large' ? 1.06 : 1.0;

  if (layoutMode === 'illustrated-split') {
    const leftX = W * 0.045;
    const leftW = W * 0.415;
    const leftCenter = leftX + leftW / 2;
    const leftText = template.splitLeftText || '#FFF8EC';
    const leftAccent = template.splitLeftAccent || '#F6D478';

    let ly = H * 0.38;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    if (data.deityText.trim()) {
      ctx.fillStyle = leftAccent;
      ctx.font = `700 28px ${activeFont}`;
      ctx.fillText(data.deityText.trim(), leftCenter, ly, leftW - 36);
      ly += 42;
    }
    if (data.docTitle.trim()) {
      ctx.fillStyle = leftText;
      ctx.font = `700 48px ${headingFont}`;
      ctx.fillText(data.docTitle.trim(), leftCenter, ly, leftW - 36);
      ly += 66;
    }
    ctx.strokeStyle = leftAccent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(leftCenter - 100, ly);
    ctx.lineTo(leftCenter + 100, ly);
    ctx.stroke();
    ly += 36;

    if (data.showPhoto && data.photoDataUrl) {
      const pw = Math.round(leftW * 0.56);
      const ph = data.photoShape === 'circle' ? pw : Math.round(pw * 1.2);
      await drawFramedPhoto(ctx, data, leftCenter - pw / 2, ly, pw, ph, '#1C0910', leftAccent, leftAccent);
      ly += ph + 30;
    }

    if (personalRows[0]?.value?.trim()) {
      ctx.fillStyle = leftAccent;
      ctx.font = `700 32px ${activeFont}`;
      ctx.fillText(personalRows[0].value.trim(), leftCenter, ly, leftW - 44);
      ly += 56;
    }

    if (contactRows.length > 0) {
      const boxPad = 28;
      const boxX = leftX + 26;
      const boxW = leftW - 52;
      const boxBottom = H * 0.93;
      const estH = Math.min(boxBottom - ly, Math.max(240, contactRows.length * 90 + 96));
      const boxY = Math.max(ly + 16, boxBottom - estH);
      drawRoundedRectPath(ctx, boxX, boxY, boxW, boxBottom - boxY, 18);
      ctx.fillStyle = template.splitLeftBg || 'rgba(40,5,16,0.66)';
      ctx.fill();
      ctx.strokeStyle = leftAccent;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = leftAccent;
      ctx.font = `700 28px ${activeFont}`;
      ctx.textAlign = 'left';
      ctx.fillText(data.contactHeading || 'संपर्क व पत्ता', boxX + boxPad, boxY + 24);
      ctx.strokeStyle = `${leftAccent}66`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(boxX + boxPad, boxY + 66);
      ctx.lineTo(boxX + boxW - boxPad, boxY + 66);
      ctx.stroke();

      let cy = boxY + 84;
      for (const f of contactRows) {
        if (cy > boxBottom - 36) break;
        const lines = wrapTextLines(ctx, `${f.label}: ${f.value || '—'}`, boxW - boxPad * 2);
        ctx.font = `500 22px ${activeFont}`;
        ctx.fillStyle = leftText;
        lines.forEach((line, idx) => {
          ctx.fillText(line, boxX + boxPad, cy + idx * 32);
        });
        cy += Math.max(1, lines.length) * 32 + 16;
      }
    }

    // Right warm ivory column
    const rx = W * 0.53;
    const rw = W * (1 - 0.53 - 0.048);
    let ry = H * 0.105;
    const maxRightY = H * 0.935;
    const fSize = Math.round(23 * sizeMult);
    const lH = Math.round(33 * sizeMult);
    const rGap = Math.round(8 * sizeMult);

    if (personalRows.length > 0) {
      drawCompactSectionBar(ctx, rx, ry, rw, 46, data.personalHeading || 'वैयक्तिक माहिती', template.primary, template.accent, template.sectionBg, 25, activeFont, false, template.headerStyle);
      ry = drawFittedFieldStack(ctx, personalRows, rx, ry + 58, rw, 0.39, fSize, lH, rGap, activeFont, template.labelColor, template.textColor, template.accent, maxRightY);
      ry += 28;
    }
    if (familyRows.length > 0) {
      drawCompactSectionBar(ctx, rx, ry, rw, 46, data.familyHeading || 'कौटुंबिक माहिती', template.primary, template.accent, template.sectionBg, 25, activeFont, false, template.headerStyle);
      drawFittedFieldStack(ctx, familyRows, rx, ry + 58, rw, 0.39, fSize, lH, rGap, activeFont, template.labelColor, template.textColor, template.accent, maxRightY);
    }
    return;
  }

  if (layoutMode === 'illustrated-wave') {
    const x = (W * insets.left) / 100;
    const w = W - x - (W * insets.right) / 100;
    let y = (H * insets.top) / 100;
    const maxY = H - (H * insets.bottom) / 100;

    const photoOn = data.showPhoto && Boolean(data.photoDataUrl);
    const headerW = photoOn ? w - 185 : w;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    if (data.deityText.trim()) {
      ctx.fillStyle = template.accent;
      ctx.font = `700 24px ${activeFont}`;
      ctx.fillText(data.deityText.trim(), x, y + 6, headerW);
    }
    if (data.docTitle.trim()) {
      ctx.fillStyle = template.primary;
      ctx.font = `700 38px ${headingFont}`;
      ctx.fillText(data.docTitle.trim(), x, y + 42, headerW);
    }
    if (photoOn) {
      await drawFramedPhoto(ctx, data, x + w - 155, y, 150, data.photoShape === 'circle' ? 150 : 185, template.paperBg, template.primary, template.accent);
      y += Math.max(115, data.photoShape === 'circle' ? 162 : 196);
    } else {
      y += 108;
    }

    ctx.strokeStyle = template.accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y - 10);
    ctx.lineTo(x + w, y - 10);
    ctx.stroke();

    const fSize = Math.round(21 * sizeMult);
    const lH = Math.round(30 * sizeMult);
    const rGap = 6;
    const sections = [
      { title: data.personalHeading || 'वैयक्तिक माहिती', rows: personalRows },
      { title: data.familyHeading || 'कौटुंबिक माहिती', rows: familyRows },
      { title: data.contactHeading || 'संपर्क व पत्ता', rows: contactRows },
    ].filter((s) => s.rows.length > 0);

    for (const sec of sections) {
      if (y > maxY - 60) break;
      drawCompactSectionBar(ctx, x, y, w, 40, sec.title, template.primary, template.accent, template.sectionBg, 22, activeFont, false, template.headerStyle);
      y = drawFittedFieldStack(ctx, sec.rows, x, y + 50, w, 0.39, fSize, lH, rGap, activeFont, template.labelColor, template.textColor, template.accent, maxY);
      y += 20;
    }
    return;
  }

  if (layoutMode === 'illustrated-right-focus') {
    const ux = (W * insets.left) / 100;
    const uw = W - ux - (W * insets.right) / 100;
    let uy = (H * insets.top) / 100;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    if (data.deityText.trim()) {
      ctx.fillStyle = template.accent;
      ctx.font = `700 28px ${activeFont}`;
      ctx.fillText(data.deityText.trim(), W / 2, uy);
      uy += 38;
    }
    if (data.docTitle.trim()) {
      ctx.fillStyle = template.primary;
      ctx.font = `700 44px ${headingFont}`;
      ctx.fillText(data.docTitle.trim(), W / 2, uy);
      uy += 60;
    }

    const photoOn = data.showPhoto && Boolean(data.photoDataUrl);
    const pAreaW = photoOn ? uw - 270 : uw;
    if (photoOn) {
      await drawFramedPhoto(ctx, data, ux + uw - 245, uy, 240, data.photoShape === 'circle' ? 240 : 290, template.paperBg, template.primary, template.accent);
    }

    if (personalRows.length > 0) {
      drawCompactSectionBar(ctx, ux, uy, pAreaW, 42, data.personalHeading || 'वैयक्तिक माहिती', template.primary, template.accent, template.sectionBg, 23, activeFont, false, template.headerStyle);
      const colW = (pAreaW - 28) / 2;
      const colSize = Math.round(21 * sizeMult);
      let pyL = uy + 52;
      let pyR = uy + 52;
      personalRows.forEach((f, idx) => {
        const isLeft = idx % 2 === 0;
        const cx = isLeft ? ux : ux + colW + 28;
        const cy = isLeft ? pyL : pyR;
        const lines = wrapTextLines(ctx, `${f.label}: ${f.value || '—'}`, colW);
        ctx.font = `500 ${colSize}px ${activeFont}`;
        ctx.fillStyle = template.textColor;
        ctx.textAlign = 'left';
        lines.forEach((ln, li) => ctx.fillText(ln, cx, cy + li * 29));
        const nextY = cy + Math.max(1, lines.length) * 29 + 7;
        if (isLeft) pyL = nextY;
        else pyR = nextY;
      });
    }

    // Lower-right section beside seated Ganesh
    const lx = W * 0.47;
    const lw = W - lx - (W * insets.right) / 100;
    let ly = H * 0.575;
    const maxY = H - (H * insets.bottom) / 100;
    const fSize = Math.round(21 * sizeMult);
    const lH = Math.round(30 * sizeMult);

    if (familyRows.length > 0) {
      drawCompactSectionBar(ctx, lx, ly, lw, 40, data.familyHeading || 'कौटुंबिक माहिती', template.primary, template.accent, template.sectionBg, 22, activeFont, false, template.headerStyle);
      ly = drawFittedFieldStack(ctx, familyRows, lx, ly + 50, lw, 0.39, fSize, lH, 6, activeFont, template.labelColor, template.textColor, template.accent, maxY);
      ly += 20;
    }
    if (contactRows.length > 0) {
      drawCompactSectionBar(ctx, lx, ly, lw, 40, data.contactHeading || 'संपर्क व पत्ता', template.primary, template.accent, template.sectionBg, 22, activeFont, false, template.headerStyle);
      drawFittedFieldStack(ctx, contactRows, lx, ly + 50, lw, 0.39, fSize, lH, 6, activeFont, template.labelColor, template.textColor, template.accent, maxY);
    }
    return;
  }

  // Shared 2-column velvet/framed panel renderer for illustrated-scene & tight standard frames
  const renderTwoColumnInside = async (
    bx: number,
    by: number,
    bw: number,
    bh: number,
    includeHeaderInBox: boolean
  ) => {
    if (isDark) {
      drawRoundedRectPath(ctx, bx, by, bw, bh, 22);
      ctx.fillStyle = template.panelBg || 'rgba(40,4,16,0.78)';
      ctx.fill();
      ctx.strokeStyle = template.panelBorder || `${template.accent}77`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    const pad = isDark ? 34 : 0;
    let ix = bx + pad;
    let iy = by + pad;
    const iw = bw - pad * 2;
    const maxY = by + bh - pad;

    if (includeHeaderInBox) {
      const photoOn = data.showPhoto && Boolean(data.photoDataUrl);
      const textW = photoOn ? iw - 190 : iw;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      if (data.deityText.trim()) {
        ctx.fillStyle = template.accent;
        ctx.font = `700 24px ${activeFont}`;
        ctx.fillText(data.deityText.trim(), ix, iy, textW);
      }
      ctx.fillStyle = template.primary;
      ctx.font = `700 42px ${headingFont}`;
      ctx.fillText(data.docTitle.trim() || 'विवाह बायोडाटा', ix, iy + 34, textW);

      if (photoOn) {
        await drawFramedPhoto(ctx, data, ix + iw - 155, iy - 4, 150, data.photoShape === 'circle' ? 150 : 185, template.paperBg, template.primary, template.accent);
        iy += Math.max(108, data.photoShape === 'circle' ? 156 : 190);
      } else {
        iy += 102;
      }
      ctx.strokeStyle = `${template.accent}88`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ix, iy - 12);
      ctx.lineTo(ix + iw, iy - 12);
      ctx.stroke();
    }

    const colGap = 40;
    const colW = (iw - colGap) / 2;
    const fSize = Math.round(20 * sizeMult);
    const lH = Math.round(28 * sizeMult);
    const rGap = 6;

    // Column 1: Personal
    if (personalRows.length > 0) {
      drawCompactSectionBar(ctx, ix, iy, colW, 40, data.personalHeading || 'वैयक्तिक माहिती', template.primary, template.accent, template.sectionBg, 22, activeFont, isDark, template.headerStyle);
      let py = iy + 52;
      if (!includeHeaderInBox && data.showPhoto && data.photoDataUrl) {
        await drawFramedPhoto(ctx, data, ix, py, 165, data.photoShape === 'circle' ? 165 : 200, template.paperBg, template.primary, template.accent);
        py = drawFittedFieldStack(ctx, personalRows.slice(0, 3), ix + 185, py, colW - 185, 0.42, fSize - 1, lH - 1, rGap, activeFont, template.labelColor, template.textColor, template.accent, maxY);
        py = Math.max(py, iy + 52 + (data.photoShape === 'circle' ? 178 : 214));
        drawFittedFieldStack(ctx, personalRows.slice(3), ix, py, colW, 0.4, fSize, lH, rGap, activeFont, template.labelColor, template.textColor, template.accent, maxY);
      } else {
        drawFittedFieldStack(ctx, personalRows, ix, py, colW, 0.4, fSize, lH, rGap, activeFont, template.labelColor, template.textColor, template.accent, maxY);
      }
    }

    // Column 2: Family + Contact
    const rx = ix + colW + colGap;
    let ry = iy;
    if (familyRows.length > 0) {
      drawCompactSectionBar(ctx, rx, ry, colW, 40, data.familyHeading || 'कौटुंबिक माहिती', template.primary, template.accent, template.sectionBg, 22, activeFont, isDark, template.headerStyle);
      ry = drawFittedFieldStack(ctx, familyRows, rx, ry + 52, colW, 0.38, fSize, lH, rGap, activeFont, template.labelColor, template.textColor, template.accent, maxY);
      ry += 22;
    }
    if (contactRows.length > 0) {
      drawCompactSectionBar(ctx, rx, ry, colW, 40, data.contactHeading || 'संपर्क व पत्ता', template.primary, template.accent, template.sectionBg, 22, activeFont, isDark, template.headerStyle);
      drawFittedFieldStack(ctx, contactRows, rx, ry + 52, colW, 0.38, fSize, lH, rGap, activeFont, template.labelColor, template.textColor, template.accent, maxY);
    }

    if (data.showFooterNote && data.footerNote.trim()) {
      ctx.fillStyle = template.labelColor;
      ctx.globalAlpha = 0.85;
      ctx.font = `500 20px ${activeFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(data.footerNote.trim(), bx + bw / 2, by + bh - (isDark ? 16 : 0));
      ctx.globalAlpha = 1;
    }
  };

  if (layoutMode === 'illustrated-scene') {
    const grad = ctx.createLinearGradient(0, H * 0.42, 0, H);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.16, template.paperBg);
    grad.addColorStop(1, template.paperBg);
    ctx.fillStyle = grad;
    ctx.fillRect(0, H * 0.42, W, H * 0.58);

    const bx = (W * insets.left) / 100;
    const by = (H * insets.top) / 100;
    const bw = W - bx - (W * insets.right) / 100;
    const bh = H - by - (H * insets.bottom) / 100;
    await renderTwoColumnInside(bx, by, bw, bh, true);
    return;
  }

  // MODE E: ILLUSTRATED-STANDARD
  const sx = (W * insets.left) / 100;
  const sy = (H * insets.top) / 100;
  const sw = W - sx - (W * insets.right) / 100;
  const sh = H - sy - (H * insets.bottom) / 100;
  const availW = 100 - insets.left - insets.right;
  const availH = 100 - insets.top - insets.bottom;
  const useTwoCol = availW < 68 || availH < 56 || totalRows > 24;

  let cy = sy;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  if (data.deityText.trim()) {
    ctx.fillStyle = isDark ? template.accent : template.primary;
    ctx.font = `700 ${availW < 68 ? 26 : 30}px ${activeFont}`;
    ctx.fillText(data.deityText.trim(), W / 2, cy);
    cy += availW < 68 ? 36 : 42;
  }
  if (data.docTitle.trim()) {
    ctx.fillStyle = template.primary;
    ctx.font = `700 ${availW < 68 ? 38 : 48}px ${headingFont}`;
    ctx.fillText(data.docTitle.trim(), W / 2, cy);
    cy += availW < 68 ? 52 : 68;
  }

  if (useTwoCol) {
    await renderTwoColumnInside(sx, cy, sw, sy + sh - cy, false);
    return;
  }

  // Single-column spacious illustrated-standard layout
  const pad = isDark ? 34 : 0;
  const bx = sx;
  const by = cy;
  const bw = sw;
  const bh = sy + sh - cy;
  if (isDark) {
    drawRoundedRectPath(ctx, bx, by, bw, bh, 22);
    ctx.fillStyle = template.panelBg || 'rgba(0,0,0,0.34)';
    ctx.fill();
    ctx.strokeStyle = template.panelBorder || `${template.accent}66`;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  const ix = bx + pad;
  const iw = bw - pad * 2;
  let iy = by + pad;
  const maxY = by + bh - pad;
  const fSize = Math.round(23 * sizeMult);
  const lH = Math.round(33 * sizeMult);
  const rGap = Math.round(8 * sizeMult);

  if (personalRows.length > 0) {
    const photoOn = data.showPhoto && Boolean(data.photoDataUrl);
    const pw = 285;
    const ph = data.photoShape === 'circle' ? 285 : 350;
    const secW = photoOn ? iw - pw - 36 : iw;
    if (photoOn) {
      await drawFramedPhoto(ctx, data, ix + iw - pw, iy + 8, pw, ph, template.paperBg, template.primary, template.accent);
    }
    drawCompactSectionBar(ctx, ix, iy, secW, 44, data.personalHeading || 'वैयक्तिक माहिती', template.primary, template.accent, template.sectionBg, 25, activeFont, isDark, template.headerStyle);
    iy = drawFittedFieldStack(ctx, personalRows, ix, iy + 56, secW, photoOn ? 0.4 : 0.32, fSize, lH, rGap, activeFont, template.labelColor, template.textColor, template.accent, maxY);
    if (photoOn) iy = Math.max(iy, by + pad + ph + 24);
    iy += 24;
  }
  if (familyRows.length > 0) {
    drawCompactSectionBar(ctx, ix, iy, iw, 44, data.familyHeading || 'कौटुंबिक माहिती', template.primary, template.accent, template.sectionBg, 25, activeFont, isDark, template.headerStyle);
    iy = drawFittedFieldStack(ctx, familyRows, ix, iy + 56, iw, 0.32, fSize, lH, rGap, activeFont, template.labelColor, template.textColor, template.accent, maxY);
    iy += 24;
  }
  if (contactRows.length > 0) {
    drawCompactSectionBar(ctx, ix, iy, iw, 44, data.contactHeading || 'संपर्क व पत्ता', template.primary, template.accent, template.sectionBg, 25, activeFont, isDark, template.headerStyle);
    drawFittedFieldStack(ctx, contactRows, ix, iy + 56, iw, 0.32, fSize, lH, rGap, activeFont, template.labelColor, template.textColor, template.accent, maxY);
  }
  if (data.showFooterNote && data.footerNote.trim()) {
    ctx.fillStyle = template.labelColor;
    ctx.globalAlpha = 0.85;
    ctx.font = `500 22px ${activeFont}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(data.footerNote.trim(), bx + bw / 2, by + bh - (isDark ? 16 : 0));
    ctx.globalAlpha = 1;
  }
}

export async function renderMarathiBiodataCanvas(
  data: MarathiBiodataData,
  template: BiodataTemplate
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = A4_WIDTH_PX;
  canvas.height = A4_HEIGHT_PX;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context');
  }

  const bgUrl = resolveBiodataArtwork(template.artworkKey);
  if (isIllustratedTemplate(template) && bgUrl) {
    await renderIllustratedBiodataCanvas(ctx, data, template, bgUrl);
    return canvas;
  }

  const activeFont = getBiodataFontOption(data.fontFamily).cssFamily;

  drawTemplateBorder(ctx, template);

  // Draw intricate centered Mandala Watermark behind Biodata content
  const activeWatermark = resolveWatermarkId(data, template);
  drawMandalaWatermark(
    ctx,
    A4_WIDTH_PX / 2,
    A4_HEIGHT_PX * 0.53,
    A4_WIDTH_PX * 0.34,
    activeWatermark,
    template,
    data.watermarkOpacity ?? 0.1
  );

  const contentLeft = 148;
  const contentRight = A4_WIDTH_PX - 148;
  const contentWidth = contentRight - contentLeft;
  const bottomLimit = A4_HEIGHT_PX - 140;

  // Header block: Deity icon + Mantra + Document Title
  let cursorY = 145;
  const centerX = A4_WIDTH_PX / 2;

  if (data.deityIcon !== 'none') {
    drawDeityBadge(ctx, centerX, cursorY + 34, 48, data.deityIcon, template);
    cursorY += 104;
  } else {
    cursorY += 18;
  }

  if (data.deityText.trim()) {
    ctx.fillStyle = template.primary;
    ctx.font = `700 38px ${activeFont}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(data.deityText.trim(), centerX, cursorY);
    cursorY += 54;
  }

  if (data.docTitle.trim()) {
    ctx.fillStyle = template.accent;
    ctx.font = `700 48px ${activeFont}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(data.docTitle.trim(), centerX, cursorY);
    cursorY += 66;
  }

  // Ornamental header divider
  ctx.save();
  ctx.strokeStyle = template.accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(contentLeft + 80, cursorY);
  ctx.lineTo(contentRight - 80, cursorY);
  ctx.stroke();

  ctx.fillStyle = template.primary;
  ctx.beginPath();
  ctx.moveTo(centerX, cursorY - 9);
  ctx.lineTo(centerX + 12, cursorY);
  ctx.lineTo(centerX, cursorY + 9);
  ctx.lineTo(centerX - 12, cursorY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  cursorY += 34;

  // Build active sections
  interface RenderSection {
    heading: string;
    fields: BiodataField[];
    isPersonal: boolean;
  }

  const sections: RenderSection[] = [];
  if (data.showPersonalSection) {
    const active = data.personalFields.filter((f) => f.enabled && (f.label.trim() || f.value.trim()));
    if (active.length > 0) {
      sections.push({ heading: data.personalHeading || 'वैयक्तिक माहिती', fields: active, isPersonal: true });
    }
  }
  if (data.showFamilySection) {
    const active = data.familyFields.filter((f) => f.enabled && (f.label.trim() || f.value.trim()));
    if (active.length > 0) {
      sections.push({ heading: data.familyHeading || 'कौटुंबिक माहिती', fields: active, isPersonal: false });
    }
  }
  if (data.showContactSection) {
    const active = data.contactFields.filter((f) => f.enabled && (f.label.trim() || f.value.trim()));
    if (active.length > 0) {
      sections.push({ heading: data.contactHeading || 'संपर्क व पत्ता', fields: active, isPersonal: false });
    }
  }

  // Determine base font scale and auto-fit if many rows
  const baseFontScale = data.fontSize === 'compact' ? 0.88 : data.fontSize === 'large' ? 1.12 : 1.0;
  const photoEnabled = data.showPhoto && Boolean(data.photoDataUrl);
  const photoW = 340;
  const photoH = data.photoShape === 'circle' ? 340 : 425;
  const photoGap = 44;
  const photoX = contentRight - photoW;
  const photoTopY = cursorY + 18;

  const measureTotalHeight = (scale: number): number => {
    const bodyFont = Math.round(31 * scale);
    const lineH = Math.round(44 * scale);
    const rowGap = Math.round(11 * scale);
    const bannerH = Math.round(58 * scale);
    const sectionGap = Math.round(28 * scale);
    ctx.font = `500 ${bodyFont}px ${activeFont}`;

    let y = cursorY;
    for (const sec of sections) {
      const besidePhoto = photoEnabled && sec.isPersonal;
      const availWidth = besidePhoto ? contentWidth - photoW - photoGap : contentWidth;
      const labelW = Math.round(besidePhoto ? availWidth * 0.39 : availWidth * 0.31);
      const valW = availWidth - labelW - 44;

      y += bannerH + Math.round(18 * scale);
      for (const f of sec.fields) {
        const rowBesidePhoto = besidePhoto && y < photoTopY + photoH + 22;
        const rowValW = rowBesidePhoto ? valW : contentWidth - labelW - 44;
        const lines = wrapTextLines(ctx, f.value || '—', rowValW);
        y += Math.max(1, lines.length) * lineH + rowGap;
      }
      y += sectionGap;
    }
    if (data.showFooterNote && data.footerNote.trim()) {
      y += 48;
    }
    return y;
  };

  let finalScale = baseFontScale;
  while (finalScale > 0.62 && measureTotalHeight(finalScale) > bottomLimit) {
    finalScale -= 0.04;
  }

  const bodyFont = Math.round(31 * finalScale);
  const headingFont = Math.round(33 * finalScale);
  const lineH = Math.round(44 * finalScale);
  const rowGap = Math.round(11 * finalScale);
  const bannerH = Math.round(58 * finalScale);
  const sectionGap = Math.round(28 * finalScale);

  // Draw profile photo on top-right beside Personal section
  if (photoEnabled && data.photoDataUrl) {
    try {
      const img = await loadImage(data.photoDataUrl);
      ctx.save();

      const drawPhotoShapePath = (inset = 0) => {
        const px = photoX + inset;
        const py = photoTopY + inset;
        const pw = photoW - inset * 2;
        const ph = photoH - inset * 2;
        if (data.photoShape === 'oval' || data.photoShape === 'circle') {
          ctx.beginPath();
          ctx.ellipse(px + pw / 2, py + ph / 2, pw / 2, ph / 2, 0, 0, Math.PI * 2);
        } else if (data.photoShape === 'rounded') {
          drawRoundedRectPath(ctx, px, py, pw, ph, 26);
        } else {
          ctx.beginPath();
          ctx.rect(px, py, pw, ph);
        }
      };

      drawPhotoShapePath(-8);
      ctx.fillStyle = template.paperBg;
      ctx.fill();
      ctx.strokeStyle = template.accent;
      ctx.lineWidth = 5;
      ctx.stroke();

      ctx.save();
      drawPhotoShapePath(0);
      ctx.clip();

      const zoom = Math.max(1, Math.min(1.8, data.photoZoom ?? 1));
      const offsetYRatio = Math.max(0, Math.min(1, (data.photoOffsetY ?? 20) / 100));
      const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
      const boxRatio = photoW / photoH;
      let baseSw = img.naturalWidth;
      let baseSh = img.naturalHeight;
      if (imgRatio > boxRatio) {
        baseSw = img.naturalHeight * boxRatio;
      } else {
        baseSh = img.naturalWidth / boxRatio;
      }
      const sw = baseSw / zoom;
      const sh = baseSh / zoom;
      const sx = (img.naturalWidth - sw) / 2;
      const sy = Math.max(0, Math.min(img.naturalHeight - sh, (img.naturalHeight - sh) * offsetYRatio));
      ctx.drawImage(img, sx, sy, sw, sh, photoX, photoTopY, photoW, photoH);
      ctx.restore();

      drawPhotoShapePath(0);
      ctx.strokeStyle = template.primary;
      ctx.lineWidth = 3.5;
      ctx.stroke();

      ctx.restore();
    } catch {
      // Skip photo if data URL fails to decode
    }
  }

  // Draw all sections & rows
  let y = cursorY;
  for (const sec of sections) {
    const besidePhoto = photoEnabled && sec.isPersonal;
    const bannerWidth = besidePhoto ? contentWidth - photoW - photoGap : contentWidth;

    drawSectionBanner(ctx, contentLeft, y, bannerWidth, bannerH, sec.heading, template, headingFont, activeFont);
    y += bannerH + Math.round(18 * finalScale);

    const labelW = Math.round(besidePhoto ? bannerWidth * 0.39 : contentWidth * 0.31);
    const colonX = contentLeft + labelW + 8;
    const valueX = colonX + 34;

    for (const field of sec.fields) {
      const rowBesidePhoto = besidePhoto && y < photoTopY + photoH + 22;
      const rowRight = rowBesidePhoto ? contentLeft + bannerWidth : contentRight;
      const valMaxWidth = Math.max(220, rowRight - valueX);

      ctx.fillStyle = template.labelColor;
      ctx.font = `700 ${bodyFont}px ${activeFont}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(field.label.trim() || 'तपशील', contentLeft + 10, y, labelW - 14);

      ctx.fillStyle = template.accent;
      ctx.font = `700 ${bodyFont}px ${activeFont}`;
      ctx.fillText(':', colonX, y);

      ctx.fillStyle = template.textColor;
      ctx.font = `500 ${bodyFont}px ${activeFont}`;
      const lines = wrapTextLines(ctx, field.value.trim() || '—', valMaxWidth);
      lines.forEach((line, idx) => {
        ctx.fillText(line, valueX, y + idx * lineH);
      });

      y += Math.max(1, lines.length) * lineH + rowGap;
    }

    if (besidePhoto && y < photoTopY + photoH + 28) {
      y = photoTopY + photoH + 28;
    }
    y += sectionGap;
  }

  if (data.showFooterNote && data.footerNote.trim()) {
    ctx.fillStyle = template.labelColor;
    ctx.globalAlpha = 0.8;
    ctx.font = `500 ${Math.round(25 * finalScale)}px ${activeFont}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(data.footerNote.trim(), centerX, A4_HEIGHT_PX - 118);
    ctx.globalAlpha = 1;
  }

  return canvas;
}

export async function exportMarathiBiodataJpg(
  data: MarathiBiodataData,
  template: BiodataTemplate
): Promise<string> {
  const canvas = await renderMarathiBiodataCanvas(data, template);
  return canvas.toDataURL('image/jpeg', 0.96);
}

export async function exportMarathiBiodataPng(
  data: MarathiBiodataData,
  template: BiodataTemplate
): Promise<string> {
  const canvas = await renderMarathiBiodataCanvas(data, template);
  return canvas.toDataURL('image/png');
}

export async function exportMarathiBiodataPdfBytes(
  data: MarathiBiodataData,
  template: BiodataTemplate
): Promise<Uint8Array> {
  const canvas = await renderMarathiBiodataCanvas(data, template);
  const jpgDataUrl = canvas.toDataURL('image/jpeg', 0.95);
  const res = await fetch(jpgDataUrl);
  const jpgBytes = new Uint8Array(await res.arrayBuffer());

  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // Exact ISO A4 in points
  const embedded = await pdfDoc.embedJpg(jpgBytes);
  page.drawImage(embedded, {
    x: 0,
    y: 0,
    width: 595.28,
    height: 841.89,
  });

  return pdfDoc.save();
}
