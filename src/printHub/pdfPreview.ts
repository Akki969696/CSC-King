import { PDFDocument } from 'pdf-lib';

/**
 * Counts pages in a PDF file locally in the browser using pdf-lib
 * (the backend independently re-verifies the exact count before pricing/order creation).
 */
export async function countPdfPagesClient(file: File): Promise<number> {
  const buffer = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  return Math.max(1, pdfDoc.getPageCount());
}

/**
 * Validates file type and size before upload.
 */
export function validateUploadFile(
  file: File,
  maxSizeMb: number
): { ok: true; mimeType: 'application/pdf' | 'image/jpeg' | 'image/png' } | { ok: false; errorMr: string; errorEn: string } {
  const nameLower = file.name.toLowerCase();
  let mimeType: 'application/pdf' | 'image/jpeg' | 'image/png' | null = null;

  if (file.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
    mimeType = 'application/pdf';
  } else if (
    file.type === 'image/jpeg' ||
    file.type === 'image/jpg' ||
    nameLower.endsWith('.jpg') ||
    nameLower.endsWith('.jpeg')
  ) {
    mimeType = 'image/jpeg';
  } else if (file.type === 'image/png' || nameLower.endsWith('.png')) {
    mimeType = 'image/png';
  }

  if (!mimeType) {
    return {
      ok: false,
      errorMr: `"${file.name}" समर्थित नाही. फक्त PDF, JPG, JPEG आणि PNG फाईल्स अपलोड करा.`,
      errorEn: `"${file.name}" is unsupported. Only PDF, JPG, JPEG, and PNG files are allowed.`,
    };
  }

  if (file.size <= 0) {
    return {
      ok: false,
      errorMr: `"${file.name}" ही फाईल रिकामी आहे.`,
      errorEn: `"${file.name}" is empty.`,
    };
  }

  const maxBytes = maxSizeMb * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      ok: false,
      errorMr: `"${file.name}" फाईल ${maxSizeMb} MB पेक्षा मोठी आहे.`,
      errorEn: `"${file.name}" exceeds the ${maxSizeMb} MB limit.`,
    };
  }

  return { ok: true, mimeType };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
