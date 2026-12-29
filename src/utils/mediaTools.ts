import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';

export function loadImageFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode image file.'));
    };
    img.src = url;
  });
}

export async function resizeImageToTargetKB(
  img: HTMLImageElement,
  width: number,
  height: number,
  targetKB: number,
  format: 'image/jpeg' | 'image/png' = 'image/jpeg',
  bgColor = '#ffffff'
): Promise<{ dataUrl: string; blob: Blob; sizeKB: number; quality: number }> {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(10, Math.round(width));
  canvas.height = Math.max(10, Math.round(height));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Draw cover-fit or stretch cleanly
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  if (format === 'image/png') {
    const blob = await new Promise<Blob>((res, rej) =>
      canvas.toBlob((b) => (b ? res(b) : rej(new Error('Export failed'))), 'image/png')
    );
    const dataUrl = canvas.toDataURL('image/png');
    return { dataUrl, blob, sizeKB: +(blob.size / 1024).toFixed(1), quality: 1 };
  }

  let lo = 0.08;
  let hi = 0.98;
  let bestBlob: Blob | null = null;
  let bestQ = 0.85;

  for (let i = 0; i < 10; i++) {
    const mid = (lo + hi) / 2;
    const blob = await new Promise<Blob>((res, rej) =>
      canvas.toBlob((b) => (b ? res(b) : rej(new Error('JPEG export failed'))), 'image/jpeg', mid)
    );
    const kb = blob.size / 1024;
    if (kb <= targetKB) {
      bestBlob = blob;
      bestQ = mid;
      lo = mid;
    } else {
      hi = mid;
    }
  }

  if (!bestBlob) {
    bestBlob = await new Promise<Blob>((res, rej) =>
      canvas.toBlob((b) => (b ? res(b) : rej(new Error('JPEG export failed'))), 'image/jpeg', 0.08)
    );
    bestQ = 0.08;
  }

  const dataUrl = await blobToDataUrl(bestBlob);
  return {
    dataUrl,
    blob: bestBlob,
    sizeKB: +(bestBlob.size / 1024).toFixed(1),
    quality: Math.round(bestQ * 100),
  };
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read blob'));
    reader.readAsDataURL(blob);
  });
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function downloadBytes(bytes: Uint8Array, filename: string, mime = 'application/pdf') {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function mergePdfs(files: File[]): Promise<Uint8Array> {
  const merged = await PDFDocument.create();
  for (const file of files) {
    const buf = await file.arrayBuffer();
    const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
    const pages = await merged.copyPages(doc, doc.getPageIndices());
    pages.forEach((p) => merged.addPage(p));
  }
  return merged.save();
}

export function parsePageRanges(rangeStr: string, totalPages: number): number[] {
  const indices = new Set<number>();
  const parts = rangeStr
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  for (const part of parts) {
    if (part.includes('-')) {
      const [aStr, bStr] = part.split('-');
      const a = Math.max(1, parseInt(aStr, 10) || 1);
      const b = Math.min(totalPages, parseInt(bStr, 10) || totalPages);
      for (let p = Math.min(a, b); p <= Math.max(a, b); p++) {
        indices.add(p - 1);
      }
    } else {
      const p = parseInt(part, 10);
      if (!Number.isNaN(p) && p >= 1 && p <= totalPages) {
        indices.add(p - 1);
      }
    }
  }
  return Array.from(indices).sort((a, b) => a - b);
}

export async function splitPdf(file: File, rangeStr: string): Promise<{ bytes: Uint8Array; count: number; total: number }> {
  const buf = await file.arrayBuffer();
  const src = await PDFDocument.load(buf, { ignoreEncryption: true });
  const total = src.getPageCount();
  const indices = parsePageRanges(rangeStr, total);
  if (indices.length === 0) {
    throw new Error(`Invalid page range. Document has ${total} pages.`);
  }
  const out = await PDFDocument.create();
  const pages = await out.copyPages(src, indices);
  pages.forEach((p) => out.addPage(p));
  return { bytes: await out.save(), count: indices.length, total };
}

export async function imagesToPdf(files: File[]): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  // A4 in points: 595.28 x 841.89
  const a4W = 595.28;
  const a4H = 841.89;
  const margin = 28;

  for (const file of files) {
    const imgEl = await loadImageFile(file);
    // Normalize through canvas to clean JPEG bytes so any format (WebP/PNG/JPG) works seamlessly
    const canvas = document.createElement('canvas');
    canvas.width = imgEl.naturalWidth;
    canvas.height = imgEl.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(imgEl, 0, 0);
    const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.9);
    const base64 = jpegDataUrl.split(',')[1];
    const bin = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const embedded = await pdf.embedJpg(bin);

    const page = pdf.addPage([a4W, a4H]);
    const maxW = a4W - margin * 2;
    const maxH = a4H - margin * 2;
    const scale = Math.min(maxW / embedded.width, maxH / embedded.height);
    const drawW = embedded.width * scale;
    const drawH = embedded.height * scale;
    page.drawImage(embedded, {
      x: (a4W - drawW) / 2,
      y: (a4H - drawH) / 2,
      width: drawW,
      height: drawH,
    });
  }

  return pdf.save();
}

export async function watermarkPdf(file: File, text: string, opacity = 0.22): Promise<Uint8Array> {
  const buf = await file.arrayBuffer();
  const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const pages = doc.getPages();

  pages.forEach((page) => {
    const { width, height } = page.getSize();
    const fontSize = Math.max(24, Math.min(48, width / 14));
    const textWidth = font.widthOfTextAtSize(text, fontSize);
    page.drawText(text, {
      x: Math.max(20, (width - textWidth * 0.7) / 2),
      y: height / 2 - fontSize / 2,
      size: fontSize,
      font,
      color: rgb(0.55, 0.12, 0.12),
      opacity,
      rotate: degrees(35),
    });
  });

  return doc.save();
}
