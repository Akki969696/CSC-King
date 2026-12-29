import { PDFDocument } from 'pdf-lib';
import {
  resolveCardWatermarkId,
  resolveCardWatermarkPos,
  type VisitingCardData,
  type VisitingCardTemplate,
} from '../data/visitingCardTemplates';
import { drawMandalaWatermark } from './marathiBiodataCanvas';

const CARD_W = 1063; // 90 mm at 300 DPI
const CARD_H = 638;  // 54 mm at 300 DPI
const A4_W = 2480;   // 210 mm at 300 DPI
const A4_H = 3508;   // 297 mm at 300 DPI
const FONT_FAMILY = "'Noto Sans Devanagari', 'Plus Jakarta Sans', 'DM Sans', sans-serif";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines = 2): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxW) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

function drawTemplateChrome(ctx: CanvasRenderingContext2D, tpl: VisitingCardTemplate) {
  // Base background
  ctx.fillStyle = tpl.bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  const { layout, primary, accent, surfaceAlt } = tpl;

  if (layout === 'diagonal-split') {
    // Rich diagonal banner on top-right
    ctx.save();
    ctx.fillStyle = surfaceAlt;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(CARD_W, 0);
    ctx.lineTo(CARD_W, 215);
    ctx.lineTo(0, 165);
    ctx.closePath();
    ctx.fill();

    // Metallic gold trim along diagonal
    ctx.strokeStyle = accent;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, 168);
    ctx.lineTo(CARD_W, 218);
    ctx.stroke();

    // Bottom royal accent strip
    ctx.fillStyle = surfaceAlt;
    ctx.fillRect(0, CARD_H - 22, CARD_W, 22);
    ctx.fillStyle = accent;
    ctx.fillRect(0, CARD_H - 27, CARD_W, 5);
    ctx.restore();
  } else if (layout === 'left-accent-bar') {
    ctx.fillStyle = surfaceAlt;
    ctx.fillRect(0, 0, 295, CARD_H);
    ctx.fillStyle = accent;
    ctx.fillRect(295, 0, 10, CARD_H);

    // Subtle geometric inner frame on right
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 3;
    ctx.strokeRect(330, 26, CARD_W - 356, CARD_H - 52);
    ctx.globalAlpha = 1;
  } else if (layout === 'heritage-wave') {
    // Top saffron wave
    ctx.save();
    ctx.fillStyle = surfaceAlt;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(CARD_W, 0);
    ctx.lineTo(CARD_W, 178);
    ctx.bezierCurveTo(CARD_W * 0.7, 232, CARD_W * 0.32, 138, 0, 198);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 203);
    ctx.bezierCurveTo(CARD_W * 0.32, 143, CARD_W * 0.7, 237, CARD_W, 183);
    ctx.stroke();

    // Outer subtle gold border
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, CARD_W - 36, CARD_H - 36);
    ctx.restore();
  } else if (layout === 'dark-luxury') {
    // Luxury double gold border on charcoal black
    ctx.strokeStyle = primary;
    ctx.lineWidth = 6;
    ctx.strokeRect(22, 22, CARD_W - 44, CARD_H - 44);

    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 2;
    ctx.strokeRect(34, 34, CARD_W - 68, CARD_H - 68);
    ctx.globalAlpha = 1;

    // Gold corner triangles
    ctx.fillStyle = primary;
    const cs = 38;
    for (const [cx, cy, dx, dy] of [
      [22, 22, 1, 1],
      [CARD_W - 22, 22, -1, 1],
      [22, CARD_H - 22, 1, -1],
      [CARD_W - 22, CARD_H - 22, -1, -1],
    ]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + dx * cs, cy);
      ctx.lineTo(cx, cy + dy * cs);
      ctx.closePath();
      ctx.fill();
    }
  } else if (layout === 'emerald-frame') {
    ctx.strokeStyle = primary;
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, CARD_W - 40, CARD_H - 40);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(34, 34, CARD_W - 68, CARD_H - 68);

    // Top-left & bottom-right emerald accent blocks
    ctx.fillStyle = primary;
    ctx.fillRect(20, 20, CARD_W - 40, 165);
    ctx.fillStyle = accent;
    ctx.fillRect(20, 185, CARD_W - 40, 6);
  } else if (layout === 'boutique-blush') {
    ctx.fillStyle = surfaceAlt;
    ctx.fillRect(0, 0, CARD_W, 176);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 176, CARD_W, 8);

    // Delicate inner border
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 22, CARD_W - 44, CARD_H - 44);
  } else if (layout === 'modern-ribbon') {
    // Sleek geometric modern blue ribbon on right & top
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, CARD_W, 18);

    ctx.fillStyle = surfaceAlt;
    ctx.beginPath();
    ctx.moveTo(CARD_W - 250, 0);
    ctx.lineTo(CARD_W, 0);
    ctx.lineTo(CARD_W, CARD_H);
    ctx.lineTo(CARD_W - 140, CARD_H);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(CARD_W - 266, 0);
    ctx.lineTo(CARD_W - 250, 0);
    ctx.lineTo(CARD_W - 140, CARD_H);
    ctx.lineTo(CARD_W - 156, CARD_H);
    ctx.closePath();
    ctx.fill();
  } else if (layout === 'minimal-top-line') {
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, CARD_W, 20);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 20, CARD_W, 6);
    ctx.fillStyle = primary;
    ctx.fillRect(0, CARD_H - 14, CARD_W, 14);
    ctx.strokeStyle = '#E5E7EB';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, CARD_W - 4, CARD_H - 4);
  } else if (layout === 'craft-border') {
    ctx.strokeStyle = primary;
    ctx.lineWidth = 8;
    ctx.strokeRect(22, 22, CARD_W - 44, CARD_H - 44);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, CARD_W - 72, CARD_H - 72);

    ctx.fillStyle = primary;
    ctx.fillRect(36, CARD_H - 96, CARD_W - 72, 60);
  } else {
    // royal-corners
    ctx.strokeStyle = primary;
    ctx.lineWidth = 8;
    ctx.strokeRect(20, 20, CARD_W - 40, CARD_H - 40);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(32, 32, CARD_W - 64, CARD_H - 64);

    // Top plum banner
    ctx.fillStyle = surfaceAlt;
    ctx.fillRect(32, 32, CARD_W - 64, 152);
    ctx.fillStyle = accent;
    ctx.fillRect(32, 184, CARD_W - 64, 5);
  }
}

export async function renderVisitingCardCanvas(
  data: VisitingCardData,
  template: VisitingCardTemplate
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize 2D context');

  drawTemplateChrome(ctx, template);

  // Draw optional subtle Mandala watermark behind text at exact user-moved position & scale
  const activeWatermark = resolveCardWatermarkId(data, template);
  const { xPct, yPct } = resolveCardWatermarkPos(data, template);
  const wmCenterX = (xPct / 100) * CARD_W;
  const wmCenterY = (yPct / 100) * CARD_H;
  const wmRadius = 205 * (data.watermarkScale ?? 1);
  drawMandalaWatermark(
    ctx,
    wmCenterX,
    wmCenterY,
    wmRadius,
    activeWatermark,
    {
      primary: template.primary,
      accent: template.accent,
    },
    data.watermarkOpacity ?? 0.09
  );

  const fScale = data.fontSize === 'compact' ? 0.9 : data.fontSize === 'large' ? 1.09 : 1.0;
  const hasDarkTopBanner =
    template.layout === 'diagonal-split' ||
    template.layout === 'heritage-wave' ||
    template.layout === 'emerald-frame' ||
    template.layout === 'boutique-blush' ||
    template.layout === 'royal-corners';

  const isLeftSplit = template.layout === 'left-accent-bar';
  const isRightRibbon = template.layout === 'modern-ribbon';

  // Helper to draw uploaded logo or monogram emblem
  const drawLogoAt = async (x: number, y: number, size: number, lightBorder: boolean) => {
    if (!data.showLogo) return;
    ctx.save();

    const clipShape = (inset = 0) => {
      const px = x + inset;
      const py = y + inset;
      const ps = size - inset * 2;
      if (data.logoShape === 'circle') {
        ctx.beginPath();
        ctx.arc(px + ps / 2, py + ps / 2, ps / 2, 0, Math.PI * 2);
      } else if (data.logoShape === 'rounded') {
        drawRoundedRect(ctx, px, py, ps, ps, 20);
      } else {
        ctx.beginPath();
        ctx.rect(px, py, ps, ps);
      }
    };

    clipShape(-4);
    ctx.fillStyle = lightBorder ? '#FFFFFF' : template.bg;
    ctx.fill();
    ctx.strokeStyle = template.accent;
    ctx.lineWidth = 4;
    ctx.stroke();

    if (data.logoDataUrl) {
      try {
        const img = await loadImage(data.logoDataUrl);
        ctx.save();
        clipShape(2);
        ctx.clip();
        const ir = img.naturalWidth / Math.max(1, img.naturalHeight);
        let sx = 0;
        let sy = 0;
        let sw = img.naturalWidth;
        let sh = img.naturalHeight;
        if (ir > 1) {
          sw = img.naturalHeight;
          sx = (img.naturalWidth - sw) / 2;
        } else {
          sh = img.naturalWidth;
          sy = (img.naturalHeight - sh) * 0.2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, x + 2, y + 2, size - 4, size - 4);
        ctx.restore();
      } catch {
        // Fallback below
      }
    } else {
      // Clean monogram emblem
      ctx.save();
      clipShape(2);
      ctx.fillStyle = lightBorder ? 'rgba(255,255,255,0.16)' : template.primary;
      ctx.fill();
      ctx.restore();
      const firstChar = (data.businessName.trim() || 'सेवा').slice(0, 2);
      ctx.fillStyle = lightBorder ? '#FFFFFF' : template.isDark ? '#151519' : '#FFFFFF';
      ctx.font = `800 ${Math.round(size * 0.34)}px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(firstChar, x + size / 2, y + size / 2 + 2);
    }

    ctx.restore();
  };

  if (isLeftSplit) {
    // LEFT PANEL: Logo + Business Name + Tagline on Navy/Primary Panel
    await drawLogoAt(82, 76, 130, true);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${Math.round(33 * fScale)}px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const bLines = wrapLines(ctx, data.businessName || 'व्यवसायाचे नाव', 250, 3);
    let ly = data.showLogo ? 236 : 120;
    for (const line of bLines) {
      ctx.fillText(line, 147, ly);
      ly += Math.round(44 * fScale);
    }

    if (data.tagline.trim()) {
      ctx.fillStyle = '#E5D3A3';
      ctx.font = `500 ${Math.round(21 * fScale)}px ${FONT_FAMILY}`;
      const tLines = wrapLines(ctx, data.tagline, 250, 3);
      ly += 8;
      for (const line of tLines) {
        ctx.fillText(line, 147, ly);
        ly += Math.round(30 * fScale);
      }
    }

    // RIGHT PANEL: Owner + Designation + Services + Contact
    const rx = 358;
    const rMaxW = CARD_W - rx - 52;
    let ry = 68;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    if (data.ownerName.trim()) {
      ctx.fillStyle = template.primary;
      ctx.font = `800 ${Math.round(40 * fScale)}px ${FONT_FAMILY}`;
      ctx.fillText(data.ownerName.trim(), rx, ry, rMaxW);
      ry += Math.round(52 * fScale);
    }
    if (data.designation.trim()) {
      ctx.fillStyle = template.accent;
      ctx.font = `700 ${Math.round(25 * fScale)}px ${FONT_FAMILY}`;
      ctx.fillText(data.designation.trim(), rx, ry, rMaxW);
      ry += Math.round(40 * fScale);
    }

    // Divider
    ctx.fillStyle = template.accent;
    ctx.fillRect(rx, ry + 4, 150, 4);
    ry += 28;

    if (data.servicesLine.trim()) {
      ctx.fillStyle = template.mutedColor;
      ctx.font = `600 ${Math.round(22 * fScale)}px ${FONT_FAMILY}`;
      const sLines = wrapLines(ctx, data.servicesLine, rMaxW, 2);
      for (const line of sLines) {
        ctx.fillText(line, rx, ry);
        ry += Math.round(32 * fScale);
      }
      ry += 16;
    }

    const contactRows = [
      data.phone1.trim() ? `मोबाईल :  ${data.phone1.trim()}` : '',
      data.phone2.trim() ? `वेळ / संपर्क :  ${data.phone2.trim()}` : '',
      data.emailOrWeb.trim() ? `ईमेल :  ${data.emailOrWeb.trim()}` : '',
      data.address.trim() ? `पत्ता :  ${data.address.trim()}` : '',
    ].filter(Boolean);

    ctx.fillStyle = template.textColor;
    ctx.font = `600 ${Math.round(24 * fScale)}px ${FONT_FAMILY}`;
    for (const row of contactRows) {
      const lines = wrapLines(ctx, row, rMaxW, 2);
      for (const line of lines) {
        ctx.fillText(line, rx, ry);
        ry += Math.round(36 * fScale);
      }
      ry += 6;
    }
  } else {
    // STANDARD HORIZONTAL LAYOUT (All other 9 templates)
    const padX = 60;
    const topY = template.layout === 'dark-luxury' || template.layout === 'craft-border' ? 62 : 44;

    // Header: Business Name + Tagline + Logo
    const logoSize = 112;
    const logoX = isRightRibbon ? CARD_W - 178 : CARD_W - padX - logoSize;
    const logoY = isRightRibbon ? 86 : topY + 6;
    if (data.showLogo) {
      await drawLogoAt(logoX, logoY, logoSize, hasDarkTopBanner || isRightRibbon);
    }

    const headerMaxW =
      (isRightRibbon ? CARD_W - 280 : CARD_W - padX * 2) - (data.showLogo ? logoSize + 28 : 0);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = hasDarkTopBanner ? '#FFFFFF' : template.primary;
    ctx.font = `800 ${Math.round(42 * fScale)}px ${FONT_FAMILY}`;
    ctx.fillText(data.businessName.trim() || 'तुमच्या व्यवसायाचे नाव', padX, topY + 8, headerMaxW);

    if (data.tagline.trim()) {
      ctx.fillStyle = hasDarkTopBanner ? '#FFEBD2' : template.accent;
      ctx.font = `600 ${Math.round(24 * fScale)}px ${FONT_FAMILY}`;
      ctx.fillText(data.tagline.trim(), padX, topY + Math.round(64 * fScale), headerMaxW);
    }

    // Body area below header
    let y = hasDarkTopBanner ? 228 : 186;
    const bodyMaxW = isRightRibbon ? CARD_W - 295 : CARD_W - padX * 2;

    if (!hasDarkTopBanner) {
      ctx.fillStyle = template.accent;
      ctx.fillRect(padX, y - 24, 180, 4);
    }

    // Owner Name & Designation
    if (data.ownerName.trim()) {
      ctx.fillStyle = template.isDark ? '#FFFFFF' : template.primary;
      ctx.font = `800 ${Math.round(36 * fScale)}px ${FONT_FAMILY}`;
      ctx.fillText(data.ownerName.trim(), padX, y, bodyMaxW);
      y += Math.round(48 * fScale);
    }
    if (data.designation.trim()) {
      ctx.fillStyle = template.accent;
      ctx.font = `700 ${Math.round(24 * fScale)}px ${FONT_FAMILY}`;
      ctx.fillText(data.designation.trim(), padX, y, bodyMaxW);
      y += Math.round(38 * fScale);
    }

    // Contact Details
    y += 10;
    const infoLines = [
      data.phone1.trim() ? `मोबाईल :  ${data.phone1.trim()}${data.phone2.trim() ? `  |  ${data.phone2.trim()}` : ''}` : '',
      data.emailOrWeb.trim() ? `ईमेल / वेब :  ${data.emailOrWeb.trim()}` : '',
      data.address.trim() ? `पत्ता :  ${data.address.trim()}` : '',
    ].filter(Boolean);

    ctx.fillStyle = template.textColor;
    ctx.font = `600 ${Math.round(24 * fScale)}px ${FONT_FAMILY}`;
    for (const row of infoLines) {
      const wrapped = wrapLines(ctx, row, bodyMaxW, 2);
      for (const l of wrapped) {
        ctx.fillText(l, padX, y);
        y += Math.round(36 * fScale);
      }
      y += 4;
    }

    // Services Footer Bar
    if (data.servicesLine.trim()) {
      const isCraftBar = template.layout === 'craft-border';
      const barY = isCraftBar ? CARD_H - 80 : CARD_H - 82;
      if (!isCraftBar) {
        ctx.strokeStyle = template.accent;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padX, barY - 14);
        ctx.lineTo(isRightRibbon ? CARD_W - 220 : CARD_W - padX, barY - 14);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = isCraftBar ? '#FFFFFF' : template.mutedColor;
      ctx.font = `600 ${Math.round(21 * fScale)}px ${FONT_FAMILY}`;
      ctx.fillText(
        data.servicesLine.trim(),
        padX,
        barY,
        isRightRibbon ? CARD_W - 250 : CARD_W - padX * 2
      );
    }
  }

  return canvas;
}

export async function renderVisitingCardA4SheetCanvas(
  data: VisitingCardData,
  template: VisitingCardTemplate
): Promise<HTMLCanvasElement> {
  const cardCanvas = await renderVisitingCardCanvas(data, template);
  const sheet = document.createElement('canvas');
  sheet.width = A4_W;
  sheet.height = A4_H;
  const ctx = sheet.getContext('2d');
  if (!ctx) throw new Error('Could not create A4 sheet canvas');

  // Crisp pure white A4 background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, A4_W, A4_H);

  // 2 columns x 5 rows of exact 90 x 54 mm cards (1063 x 638 px at 300 DPI)
  const cols = 2;
  const rows = 5;
  const gapX = 54;
  const gapY = 38;
  const totalW = cols * CARD_W + (cols - 1) * gapX;
  const totalH = rows * CARD_H + (rows - 1) * gapY;
  const startX = Math.round((A4_W - totalW) / 2);
  const startY = Math.round((A4_H - totalH) / 2);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = startX + c * (CARD_W + gapX);
      const y = startY + r * (CARD_H + gapY);
      ctx.drawImage(cardCanvas, x, y, CARD_W, CARD_H);

      if (data.showCutGuides) {
        ctx.save();
        ctx.strokeStyle = '#9CA3AF';
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 8]);
        ctx.strokeRect(x, y, CARD_W, CARD_H);
        ctx.restore();
      }
    }
  }

  return sheet;
}

export async function exportVisitingCardPng(
  data: VisitingCardData,
  template: VisitingCardTemplate
): Promise<string> {
  const canvas = await renderVisitingCardCanvas(data, template);
  return canvas.toDataURL('image/png');
}

export async function exportVisitingCardA4SheetJpg(
  data: VisitingCardData,
  template: VisitingCardTemplate
): Promise<string> {
  const sheet = await renderVisitingCardA4SheetCanvas(data, template);
  return sheet.toDataURL('image/jpeg', 0.96);
}

export async function exportVisitingCardA4SheetPdfBytes(
  data: VisitingCardData,
  template: VisitingCardTemplate
): Promise<Uint8Array> {
  const sheet = await renderVisitingCardA4SheetCanvas(data, template);
  const jpgUrl = sheet.toDataURL('image/jpeg', 0.95);
  const res = await fetch(jpgUrl);
  const bytes = new Uint8Array(await res.arrayBuffer());

  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // ISO A4 points
  const jpg = await pdfDoc.embedJpg(bytes);
  page.drawImage(jpg, { x: 0, y: 0, width: 595.28, height: 841.89 });
  return pdfDoc.save();
}
