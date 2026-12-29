import { toJpeg, toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { CARD_STAGE_H, CARD_STAGE_W } from './WeddingCardCanvas';
import type { WeddingInvitationData } from './types';

function sanitizeFileName(raw: string): string {
  const cleaned = raw
    .replace(/[^\u0900-\u097Fa-zA-Z0-9\s_-]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 42);
  return cleaned || 'Marathi_Lagnapatrika';
}

function buildCaptureOptions(bgColor?: string) {
  return {
    width: CARD_STAGE_W,
    height: CARD_STAGE_H,
    pixelRatio: 3, // 1620 x 2268 HD print resolution
    cacheBust: true,
    backgroundColor: bgColor || '#FFF9EE',
    style: {
      transform: 'scale(1)',
      transformOrigin: 'top left',
      width: `${CARD_STAGE_W}px`,
      height: `${CARD_STAGE_H}px`,
    },
    filter: (node: HTMLElement) => {
      if (node && node.getAttribute && node.getAttribute('data-export-ignore') === 'true') {
        return false;
      }
      return true;
    },
  };
}

async function waitForFonts() {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed gracefully if offline
    }
  }
}

export async function exportWeddingCardPng(
  stageEl: HTMLElement,
  fileBase: string,
  bgColor?: string
): Promise<string> {
  await waitForFonts();
  const dataUrl = await toPng(stageEl, buildCaptureOptions(bgColor));
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `${sanitizeFileName(fileBase)}_HD.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  return dataUrl;
}

export async function exportWeddingCardJpg(
  stageEl: HTMLElement,
  fileBase: string,
  bgColor?: string
): Promise<string> {
  await waitForFonts();
  const dataUrl = await toJpeg(stageEl, {
    ...buildCaptureOptions(bgColor),
    quality: 0.96,
  });
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `${sanitizeFileName(fileBase)}_HD.jpg`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  return dataUrl;
}

export async function exportWeddingCardPdf(
  stageEl: HTMLElement,
  fileBase: string,
  bgColor?: string
): Promise<void> {
  await waitForFonts();
  const jpgUrl = await toJpeg(stageEl, {
    ...buildCaptureOptions(bgColor),
    quality: 0.96,
  });
  // Exact 5 x 7 inch (127 x 177.8 mm) print-quality wedding invitation PDF
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [127, 177.8],
    compress: true,
  });
  pdf.addImage(jpgUrl, 'JPEG', 0, 0, 127, 177.8, undefined, 'FAST');
  pdf.save(`${sanitizeFileName(fileBase)}_Print.pdf`);
}

export async function shareWeddingCardWhatsApp(
  stageEl: HTMLElement,
  data: WeddingInvitationData,
  bgColor?: string
): Promise<'native-share' | 'whatsapp-link'> {
  const inviteText = [
    data.headerMantra,
    `*${data.cardHeading}*`,
    '',
    `💍 *${data.brideName}* व *${data.groomName}*`,
    `📅 तारीख: ${data.weddingDate}`,
    `⏰ मुहूर्त: ${data.weddingTime}`,
    `📍 स्थळ: ${data.venueName}, ${data.venueAddress}`,
    data.showHaldi && data.haldiEvent ? `🌼 हळद: ${data.haldiEvent}` : '',
    data.showReception && data.receptionEvent ? `🎉 स्वागत समारंभ: ${data.receptionEvent}` : '',
    data.hostsName ? `\nनिमंत्रक: ${data.hostsName}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  // Prefer native mobile Web Share API with HD PNG file attached when available
  try {
    await waitForFonts();
    const pngDataUrl = await toPng(stageEl, buildCaptureOptions(bgColor));
    const res = await fetch(pngDataUrl);
    const blob = await res.blob();
    const file = new File([blob], `${sanitizeFileName(data.brideName)}_Lagnapatrika.png`, {
      type: 'image/png',
    });

    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    ) {
      await navigator.share({
        title: data.cardHeading || 'मराठी लग्नपत्रिका',
        text: inviteText,
        files: [file],
      });
      return 'native-share';
    }
  } catch {
    // Fall back cleanly to WhatsApp text + copy / download
  }

  // Fallback: copy Marathi invitation message to clipboard & open WhatsApp share link in anchor
  try {
    await navigator.clipboard.writeText(inviteText);
  } catch {
    // Ignore clipboard error
  }
  const waUrl = `https://wa.me/?text=${encodeURIComponent(inviteText)}`;
  const a = document.createElement('a');
  a.href = waUrl;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();
  return 'whatsapp-link';
}
