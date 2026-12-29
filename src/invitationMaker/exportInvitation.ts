import { PDFDocument } from 'pdf-lib';

const EXPORT_WIDTH = 1200;
const EXPORT_HEIGHT = 1696;

/**
 * Serializes the live InvitationCardSvg element into a high-resolution Canvas (1200x1696)
 * so PNG, JPG, and PDF downloads match the live editor preview cleanly on desktop and Android.
 */
async function renderSvgToCanvas(svgEl: SVGSVGElement): Promise<HTMLCanvasElement> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }

  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  clone.setAttribute('width', String(EXPORT_WIDTH));
  clone.setAttribute('height', String(EXPORT_HEIGHT));

  // Remove interactive dashed selection frames before export
  clone.querySelectorAll('rect[stroke="#2563EB"]').forEach((el) => el.remove());

  const serialized = new XMLSerializer().serializeToString(clone);
  const svgBlob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to rasterize invitation SVG.'));
      img.src = svgUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = EXPORT_WIDTH;
    canvas.height = EXPORT_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);
    ctx.drawImage(img, 0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);
    return canvas;
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function safeSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'marathi-invitation'
  );
}

export async function exportInvitationPng(svgEl: SVGSVGElement, baseName: string): Promise<void> {
  const canvas = await renderSvgToCanvas(svgEl);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PNG generation failed.');
  triggerDownload(blob, `${safeSlug(baseName)}.png`);
}

export async function exportInvitationJpg(svgEl: SVGSVGElement, baseName: string): Promise<void> {
  const canvas = await renderSvgToCanvas(svgEl);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.94)
  );
  if (!blob) throw new Error('JPG generation failed.');
  triggerDownload(blob, `${safeSlug(baseName)}.jpg`);
}

export async function exportInvitationPdf(svgEl: SVGSVGElement, baseName: string): Promise<void> {
  const canvas = await renderSvgToCanvas(svgEl);
  const jpgDataUrl = canvas.toDataURL('image/jpeg', 0.95);
  const base64 = jpgDataUrl.split(',')[1];
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

  const pdfDoc = await PDFDocument.create();
  const embedded = await pdfDoc.embedJpg(bytes);
  // Crisp A4 portrait page (595.28 x 841.89 pt)
  const page = pdfDoc.addPage([595.28, 841.89]);
  page.drawImage(embedded, {
    x: 0,
    y: 0,
    width: 595.28,
    height: 841.89,
  });

  const pdfBytes = await pdfDoc.save();
  const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
  triggerDownload(blob, `${safeSlug(baseName)}.pdf`);
}
