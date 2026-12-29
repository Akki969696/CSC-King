import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import { Download, ExternalLink, Printer, QrCode } from 'lucide-react';
import type { Lang } from '../../data/catalog';
import { t } from '../i18n';

interface QrPosterCardProps {
  targetUrl: string;
  shopNameMr: string;
  shopNameEn: string;
  phone: string;
  lang: Lang;
  compact?: boolean;
}

const PROCESS_STEPS_MR = [
  { num: '१', title: 'QR कोड स्कॅन करा', desc: 'मोबाईल कॅमेरा किंवा गुगल लेन्सने काउंटरवरील QR कोड स्कॅन करा.' },
  { num: '२', title: 'PDF / फोटो अपलोड करा', desc: 'प्रिंट करायच्या फाईल्स निवडा — पाने आपोआप मोजली जातील.' },
  { num: '३', title: 'साईझ व प्रती निवडा', desc: 'A4 किंवा Legal, B&W / Color, सिंगल किंवा डबल साईड निवडा व नाव-मोबाईल भरा.' },
  { num: '४', title: 'ऑर्डर द्या व प्रिंट घ्या', desc: 'ऑर्डर क्रमांक मिळवा, Cash किंवा UPI ने पैसे भरा आणि काउंटरवरून तयार प्रिंट घ्या.' },
];

const PROCESS_STEPS_EN = [
  { num: '1', title: 'Scan the QR Code', desc: 'Point your phone camera or Google Lens at the counter QR poster.' },
  { num: '2', title: 'Upload PDF or Photos', desc: 'Pick one or more files from your phone — pages are counted automatically.' },
  { num: '3', title: 'Choose Print Options', desc: 'Select A4 or Legal, B&W or Color, Single or Double side, copies & enter your details.' },
  { num: '4', title: 'Submit & Collect Prints', desc: 'Get your unique order number, pay via Cash or UPI, and pick up at the counter.' },
];

function ensurePrintHubRoute(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim();
  const fallback = 'https://aaple-sarkar-seva-kendra-randivewadi.ai.studio/print-hub';
  if (!trimmed) return fallback;
  try {
    const parsed = new URL(trimmed);
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    if (!cleanPath || cleanPath === '/print-hub' || cleanPath === '/print-hub/upload') {
      parsed.pathname = '/print-hub';
    }
    return parsed.toString();
  } catch {
    return fallback;
  }
}

const DEFAULT_PUBLISHED_URL = 'https://aaple-sarkar-seva-kendra-randivewadi.ai.studio/print-hub';

function isEditorPreviewHost(): boolean {
  if (typeof window === 'undefined' || !window.location?.hostname) return false;
  return window.location.hostname.startsWith('ais-dev-');
}

function getPhoneScannableCurrentOrigin(): string {
  if (typeof window === 'undefined' || !window.location?.origin) return '';
  const origin = window.location.origin;
  if (origin.includes('localhost') || origin.includes('127.0.0.1')) return '';
  // AI Studio dev URLs require editor auth on phones; ais-pre- is the public shared URL
  return origin.replace('://ais-dev-', '://ais-pre-');
}

export function QrPosterCard({
  targetUrl,
  shopNameMr,
  shopNameEn,
  phone,
  lang,
  compact = false,
}: QrPosterCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [posterOpen, setPosterOpen] = useState(false);

  const isEditorPreview = useMemo(() => isEditorPreviewHost(), []);

  const publishedPrintHubUrl = useMemo(
    () => ensurePrintHubRoute(targetUrl || DEFAULT_PUBLISHED_URL),
    [targetUrl]
  );

  const currentLivePrintHubUrl = useMemo(() => {
    const scannableOrigin = getPhoneScannableCurrentOrigin();
    if (!scannableOrigin) return publishedPrintHubUrl;
    return `${scannableOrigin}/print-hub`;
  }, [publishedPrintHubUrl]);

  // Only show the temporary preview switcher inside the AI Studio dev editor;
  // once published (live domain or shared app URL), it disappears completely.
  const showPreviewToggle =
    isEditorPreview && currentLivePrintHubUrl !== publishedPrintHubUrl;

  const [urlMode, setUrlMode] = useState<'live' | 'published'>(() =>
    showPreviewToggle ? 'live' : 'published'
  );

  const safeUrl = useMemo(() => {
    if (showPreviewToggle) {
      return urlMode === 'live' ? currentLivePrintHubUrl : publishedPrintHubUrl;
    }
    // On a published site: if admin kept default URL, bind cleanly to the active published origin
    const hasCustomUrl = Boolean(
      targetUrl?.trim() && ensurePrintHubRoute(targetUrl) !== DEFAULT_PUBLISHED_URL
    );
    return hasCustomUrl ? publishedPrintHubUrl : currentLivePrintHubUrl;
  }, [showPreviewToggle, urlMode, currentLivePrintHubUrl, publishedPrintHubUrl, targetUrl]);

  const steps = lang === 'mr' ? PROCESS_STEPS_MR : PROCESS_STEPS_EN;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(safeUrl, {
      width: 560,
      margin: 2,
      color: {
        dark: '#0B1F3A',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'H',
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [safeUrl]);

  const handleDownloadPng = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = 'PRINT-HUB-Customer-QR.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadPosterPng = async () => {
    if (!qrDataUrl) return;
    const canvas = document.createElement('canvas');
    canvas.width = 1240;
    canvas.height = 1754; // Crisp A4 150 DPI
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // White base
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Top Navy Banner
    ctx.fillStyle = '#0B1F3A';
    ctx.fillRect(0, 0, canvas.width, 300);

    // Orange accent stripe
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(0, 300, canvas.width, 16);

    // Brand Title
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = '800 84px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('PRINT HUB', canvas.width / 2, 130);

    ctx.fillStyle = '#BFDBFE';
    ctx.font =
      lang === 'mr'
        ? '600 32px "Noto Sans Devanagari", sans-serif'
        : '600 32px "DM Sans", sans-serif';
    ctx.fillText(
      lang === 'mr' ? 'ऑनलाईन डॉक्युमेंट प्रिंटिंग सेवा' : 'Online Document Printing Service',
      canvas.width / 2,
      195
    );

    ctx.fillStyle = '#FDBA74';
    ctx.font =
      lang === 'mr'
        ? '600 28px "Noto Sans Devanagari", sans-serif'
        : '600 28px "DM Sans", sans-serif';
    ctx.fillText(lang === 'mr' ? shopNameMr : shopNameEn, canvas.width / 2, 255);

    // Headline based on selected language
    ctx.fillStyle = '#0B1F3A';
    ctx.font =
      lang === 'mr'
        ? '800 50px "Noto Sans Devanagari", sans-serif'
        : '800 52px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      lang === 'mr' ? 'तुमची कागदपत्रे येथे अपलोड करा' : 'Upload Your Documents Here',
      canvas.width / 2,
      415
    );

    ctx.fillStyle = '#1D4ED8';
    ctx.font =
      lang === 'mr'
        ? '700 34px "Noto Sans Devanagari", sans-serif'
        : '700 36px "DM Sans", sans-serif';
    ctx.fillText(
      lang === 'mr' ? 'प्रिंट ऑर्डरसाठी खालील QR कोड स्कॅन करा' : 'Scan QR Code to Order Prints',
      canvas.width / 2,
      480
    );

    // Framed QR code box
    const qrBoxSize = 570;
    const qrX = (canvas.width - qrBoxSize) / 2;
    const qrY = 535;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#0B1F3A';
    ctx.lineWidth = 10;
    ctx.strokeRect(qrX, qrY, qrBoxSize, qrBoxSize);

    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('QR decode error'));
      img.src = qrDataUrl;
    });
    ctx.drawImage(img, qrX + 32, qrY + 32, qrBoxSize - 64, qrBoxSize - 64);

    // Step-by-Step Process Box in selected language
    const boxX = 85;
    const boxY = 1155;
    const boxW = canvas.width - 170;
    const boxH = 415;
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 3;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    ctx.fillStyle = '#EA580C';
    ctx.textAlign = 'center';
    ctx.font =
      lang === 'mr'
        ? '800 32px "Noto Sans Devanagari", sans-serif'
        : '800 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      lang === 'mr' ? 'प्रिंट ऑर्डर कशी द्यायची? (सोपी प्रोसेस)' : 'How to Order Prints (4 Easy Steps)',
      canvas.width / 2,
      boxY + 54
    );

    ctx.textAlign = 'left';
    const posterLines =
      lang === 'mr'
        ? [
            '१. मोबाईल कॅमेराने वरील QR कोड स्कॅन करून PRINT HUB उघडा.',
            '२. प्रिंट करायचे PDF किंवा फोटो अपलोड करा (पाने आपोआप मोजली जातात).',
            '३. A4 / Legal साईझ, B&W किंवा Color, सिंगल/डबल साईड व प्रती निवडा.',
            '४. नाव व मोबाईल नंबर भरून ऑर्डर द्या — Cash / UPI पेमेंट करून प्रिंट घ्या.',
          ]
        : [
            '1. Scan the QR code above with your phone camera to open PRINT HUB.',
            '2. Upload your PDF or photo files (pages are counted automatically).',
            '3. Pick A4 or Legal size, B&W or Color, Single/Double side & copies.',
            '4. Submit with your name & mobile — pay via Cash or UPI & collect prints.',
          ];
    ctx.fillStyle = '#0B1F3A';
    ctx.font =
      lang === 'mr'
        ? '600 26px "Noto Sans Devanagari", sans-serif'
        : '600 25px "DM Sans", sans-serif';
    posterLines.forEach((line, idx) => {
      ctx.fillText(line, boxX + 42, boxY + 118 + idx * 58);
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#1D4ED8';
    ctx.font = '600 22px "DM Sans", monospace';
    ctx.fillText(safeUrl, canvas.width / 2, boxY + 378);

    // Footer bar
    ctx.fillStyle = '#0B1F3A';
    ctx.fillRect(0, 1615, canvas.width, 139);
    ctx.fillStyle = '#FFFFFF';
    ctx.font =
      lang === 'mr'
        ? '700 30px "Noto Sans Devanagari", sans-serif'
        : '700 28px "DM Sans", sans-serif';
    ctx.fillText(
      lang === 'mr' ? `${shopNameMr}  ·  संपर्क: +91 ${phone}` : `${shopNameEn}  ·  Phone: +91 ${phone}`,
      canvas.width / 2,
      1696
    );

    const outUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = outUrl;
    a.download =
      lang === 'mr'
        ? 'PRINT-HUB-Counter-Poster-Marathi-A4.png'
        : 'PRINT-HUB-Counter-Poster-English-A4.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
      <div className={`flex flex-col ${compact ? '' : 'sm:flex-row'} items-start sm:items-center gap-6`}>
        <div className="w-40 h-40 sm:w-44 sm:h-44 rounded-xl border-2 border-[#0B1F3A] bg-white p-2.5 flex items-center justify-center shrink-0">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt="PRINT HUB Customer QR Code"
              className="w-full h-full object-contain"
            />
          ) : (
            <QrCode className="w-10 h-10 text-slate-400" />
          )}
        </div>

        <div className="space-y-3 flex-1 min-w-0">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#1D4ED8]">
              {t(lang, 'ग्राहक QR कोड व काउंटर पोस्टर', 'Customer QR Code & Counter Poster')}
            </p>
            <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
              {t(
                lang,
                'PRINT HUB — तुमची कागदपत्रे येथे अपलोड करा',
                'PRINT HUB — Upload Your Documents Here'
              )}
            </h3>
            <p className="text-sm text-slate-600">
              {t(
                lang,
                'दुकानाच्या काउंटरवर हे पोस्टर लावा. ग्राहक मोबाईलवरून QR स्कॅन करून थेट PDF किंवा फोटो प्रिंटसाठी पाठवू शकतात.',
                'Display this poster at your shop counter. Customers scan to upload PDFs or images straight to your print queue.'
              )}
            </p>
          </div>

          {showPreviewToggle && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setUrlMode('live')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  urlMode === 'live'
                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {t(lang, 'तत्काळ स्कॅन लिंक (सध्याचे अ‍ॅप)', 'Instant Scan Link (Current App)')}
              </button>
              <button
                type="button"
                onClick={() => setUrlMode('published')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  urlMode === 'published'
                    ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {t(lang, 'मुख्य वेबसाईट लिंक (पब्लिश नंतर)', 'Main Website Link (After Publish)')}
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
            <p className="text-xs font-mono text-slate-600 break-all">{safeUrl}</p>
            <Link
              to="/print-hub"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0"
            >
              <span>{t(lang, 'ऑनलाईन प्रिंटिंग सेवा पहा', 'Open Printing Service')}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={!qrDataUrl}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>{t(lang, 'QR PNG डाउनलोड', 'Download QR PNG')}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadPosterPng()}
              disabled={!qrDataUrl}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>{t(lang, 'मराठी A4 पोस्टर PNG डाउनलोड', 'Download A4 Poster')}</span>
            </button>
            <button
              type="button"
              onClick={() => setPosterOpen((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>
                {posterOpen
                  ? t(lang, 'पोस्टर प्रिव्ह्यू बंद करा', 'Hide Print Poster')
                  : t(lang, 'प्रिंटेबल पोस्टर पहा', 'Printable QR Poster')}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Clear Step-by-Step Process in Marathi / English */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 no-print">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-display text-sm font-bold text-[#0B1F3A]">
            {t(
              lang,
              'QR कोडने प्रिंट ऑर्डर कशी द्यायची? (४ सोप्या पायऱ्या)',
              'How to Order Prints Using the QR Code (4 Easy Steps)'
            )}
          </h4>
          <span className="text-[11px] font-semibold text-[#EA580C]">
            {t(lang, 'A4 व Legal · कॅश आणि UPI उपलब्ध', 'A4 & Legal · Cash & UPI Accepted')}
          </span>
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {steps.map((step) => (
            <li
              key={step.num}
              className="bg-white border border-slate-200 rounded-lg p-3 space-y-1"
            >
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#0B1F3A] text-white text-xs font-bold inline-flex items-center justify-center shrink-0">
                  {step.num}
                </span>
                <p className="text-xs font-bold text-[#0B1F3A]">{step.title}</p>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{step.desc}</p>
            </li>
          ))}
        </ol>
      </div>

      {/* Printable A4 Counter Poster Preview */}
      {posterOpen && (
        <div className="border-t border-slate-200 pt-5 space-y-4">
          <div className="flex items-center justify-between gap-3 no-print">
            <p className="text-xs font-semibold text-slate-600">
              {t(lang, 'प्रिंटसाठी तयार मराठी A4 काउंटर पोस्टर', 'Ready-to-Print A4 Counter Poster')}
            </p>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{t(lang, 'आता प्रिंट करा', 'Print Poster Now')}</span>
            </button>
          </div>

          <div
            id="print-hub-qr-poster"
            className="max-w-[560px] mx-auto bg-white border-2 border-[#0B1F3A] rounded-2xl overflow-hidden shadow-sm print:shadow-none print:max-w-none print:border-2"
          >
            <div className="bg-[#0B1F3A] text-white px-6 py-6 text-center border-b-4 border-[#EA580C]">
              <h2 className="font-display text-3xl font-extrabold tracking-tight">PRINT HUB</h2>
              <p className="text-sm text-blue-200 font-medium mt-1">
                {t(lang, 'ऑनलाईन डॉक्युमेंट प्रिंटिंग सेवा', 'Online Document Printing Service')}
              </p>
              <p className="text-xs text-orange-200 mt-1.5">{lang === 'mr' ? shopNameMr : shopNameEn}</p>
            </div>
            <div className="p-6 sm:p-7 text-center space-y-5">
              <div className="space-y-1">
                <h3 className="font-display text-2xl font-extrabold text-[#0B1F3A]">
                  {t(lang, 'तुमची कागदपत्रे येथे अपलोड करा', 'Upload Your Documents Here')}
                </h3>
                <p className="text-base font-bold text-[#1D4ED8]">
                  {t(lang, 'प्रिंट ऑर्डरसाठी खालील QR कोड स्कॅन करा', 'Scan QR Code to Order Prints')}
                </p>
              </div>

              <div className="w-52 h-52 mx-auto p-3 border-2 border-[#0B1F3A] rounded-xl bg-white flex items-center justify-center">
                {qrDataUrl && (
                  <img src={qrDataUrl} alt="Scan QR Code to Order Prints" className="w-full h-full object-contain" />
                )}
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left space-y-2">
                <p className="text-xs font-extrabold text-[#EA580C] text-center">
                  {t(lang, 'प्रिंट ऑर्डर कशी द्यायची? (सोपी प्रोसेस)', 'How to Order Prints (4 Easy Steps)')}
                </p>
                <ol className="space-y-1.5 text-xs text-[#0B1F3A] font-medium">
                  {steps.map((s) => (
                    <li key={s.num}>
                      {s.num}. <strong>{s.title}</strong> — {s.desc}
                    </li>
                  ))}
                </ol>
                <p className="font-mono text-[11px] text-[#1D4ED8] text-center break-all pt-1 border-t border-slate-200">
                  {safeUrl}
                </p>
              </div>
            </div>
            <div className="bg-[#0B1F3A] text-white text-center py-3 px-4 text-xs font-medium">
              {lang === 'mr'
                ? `${shopNameMr} · संपर्क: +91 ${phone}`
                : `${shopNameEn} · Phone: +91 ${phone}`}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
