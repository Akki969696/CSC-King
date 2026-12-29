import React, { useEffect, useRef, useState } from 'react';
import { Camera, Crop, Download, Loader2, Printer, RefreshCw, RotateCw, Trash2, Upload } from 'lucide-react';
import type { Lang, ToolId } from '../../data/catalog';
import { downloadDataUrl, loadImageFile, resizeImageToTargetKB } from '../../utils/mediaTools';
import {
  decodeUploadedDocument,
  DEFAULT_ENHANCE,
  detectDocumentCV,
  loadImageFromDataUrl,
  warpAndEnhanceDocument,
  type QuadCorners,
} from '../../utils/documentScannerCV';
import { PassportPhotoStudio } from './PassportPhotoStudio';
import { CameraCaptureModal, InteractiveBoundaryPreview, QuadCropModal } from './QuadCropEditor';

export type PvcCardPreset = 'general' | 'aadhaar' | 'pan' | 'ayushman' | 'voter' | 'eshram';

export interface TransferredCardImages {
  frontUrl?: string;
  backUrl?: string;
  timestamp: number;
}

interface Props {
  toolId: ToolId;
  lang: Lang;
  cardPreset?: PvcCardPreset;
  transferredCard?: TransferredCardImages | null;
}

export const PhotoPrintTools: React.FC<Props> = ({
  toolId,
  lang,
  cardPreset = 'general',
  transferredCard = null,
}) => {
  if (toolId === 'photo-resizer') return <PhotoResizer lang={lang} />;
  if (toolId === 'passport-studio') return <PassportPhotoStudio lang={lang} />;
  if (toolId === 'name-date-photo') return <NameDatePhoto lang={lang} />;
  if (toolId === 'photo-sign-joiner') return <PhotoSignJoiner lang={lang} />;
  if (toolId === 'pvc-card-print')
    return <PvcCardPrint lang={lang} initialPreset={cardPreset} transferredCard={transferredCard} />;
  if (toolId === 'visiting-card') return <VisitingCardSheet lang={lang} />;
  return null;
};

/* ---------------- 1. Photo & Signature KB Resizer ---------------- */
const PRESETS = [
  { labelMr: 'MahaDBT / पासपोर्ट फोटो (200×230 · 50KB)', labelEn: 'MahaDBT / Passport Photo (200×230 · 50KB)', w: 200, h: 230, kb: 50 },
  { labelMr: 'सही / अंगठा (140×60 · 20KB)', labelEn: 'Signature / Thumb (140×60 · 20KB)', w: 140, h: 60, kb: 20 },
  { labelMr: 'PAN कार्ड फोटो (213×213 · 30KB)', labelEn: 'PAN Photo (213×213 · 30KB)', w: 213, h: 213, kb: 30 },
  { labelMr: 'पोलीस भरती / MPSC फोटो (276×354 · 45KB)', labelEn: 'Police / MPSC Photo (276×354 · 45KB)', w: 276, h: 354, kb: 45 },
];

interface ResizerSideData {
  img: HTMLImageElement;
  originalUrl: string;
  corners: QuadCorners;
  autoCorners: QuadCorners;
  rotation: 0 | 90 | 180 | 270;
  origInfo: { w: number; h: number; kb: number };
}

const PhotoResizer: React.FC<{ lang: Lang }> = ({ lang }) => {
  const [activeSide, setActiveSide] = useState<'front' | 'back'>('front');
  const [sides, setSides] = useState<{ front: ResizerSideData | null; back: ResizerSideData | null }>({
    front: null,
    back: null,
  });
  const [autoCropOnUpload, setAutoCropOnUpload] = useState(true);
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [width, setWidth] = useState(200);
  const [height, setHeight] = useState(230);
  const [targetKB, setTargetKB] = useState(50);
  const [result, setResult] = useState<{ dataUrl: string; sizeKB: number; quality: number } | null>(null);
  const [error, setError] = useState('');

  const currentSide = sides[activeSide];

  const handleFile = async (file?: File, targetSide: 'front' | 'back' = activeSide) => {
    if (!file) return;
    setError('');
    try {
      const pages = await decodeUploadedDocument(file, 2);
      if (pages.length === 0) throw new Error('Invalid');
      const loadSide = async (page: { dataUrl: string; width: number; height: number }): Promise<ResizerSideData> => {
        const origImg = await loadImageFromDataUrl(page.dataUrl);
        const cv = detectDocumentCV(origImg);
        let finalImg = origImg;
        if (autoCropOnUpload && cv.confidence >= 60) {
          const warped = warpAndEnhanceDocument(origImg, cv.corners, 0, DEFAULT_ENHANCE);
          finalImg = await loadImageFromDataUrl(warped.dataUrl);
        }
        return {
          img: finalImg,
          originalUrl: page.dataUrl,
          corners: cv.corners,
          autoCorners: cv.corners,
          rotation: 0,
          origInfo: { w: page.width, h: page.height, kb: +(file.size / 1024).toFixed(1) },
        };
      };

      const first = await loadSide(pages[0]);
      let second: ResizerSideData | null = null;
      if (pages.length >= 2 && targetSide === 'front' && !sides.back) {
        second = await loadSide(pages[1]);
      }

      setSides((prev) => ({
        ...prev,
        [targetSide]: first,
        ...(second ? { back: second } : {}),
      }));
    } catch {
      setError(
        lang === 'mr'
          ? 'योग्य फोटो किंवा PDF फाईल निवडा (JPG/PNG/WEBP/PDF).'
          : 'Please choose a valid JPG, PNG, WEBP or PDF document.'
      );
    }
  };

  useEffect(() => {
    if (!currentSide?.img) {
      setResult(null);
      return;
    }
    let active = true;
    resizeImageToTargetKB(currentSide.img, width, height, targetKB)
      .then((res) => {
        if (active) setResult({ dataUrl: res.dataUrl, sizeKB: res.sizeKB, quality: res.quality });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [currentSide, width, height, targetKB]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5 space-y-4">
        {/* Front & Back Side Switcher */}
        <div className="flex gap-1.5 p-1 bg-slate-100 rounded-xl">
          {(['front', 'back'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setActiveSide(s)}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                activeSide === s ? 'bg-white text-blue-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {s === 'front'
                ? lang === 'mr'
                  ? `पुढील बाजू (Front)${sides.front ? ' ✓' : ''}`
                  : `Front Side${sides.front ? ' ✓' : ''}`
                : lang === 'mr'
                  ? `मागील बाजू (Back)${sides.back ? ' ✓' : ''}`
                  : `Back Side${sides.back ? ' ✓' : ''}`}
            </button>
          ))}
        </div>

        <div className="border border-dashed border-slate-300 rounded-xl p-5 text-center space-y-3 hover:border-blue-600 transition-colors">
          <Upload className="w-6 h-6 mx-auto text-blue-700" />
          <div>
            <p className="text-sm font-semibold text-slate-900">
              {activeSide === 'front'
                ? lang === 'mr'
                  ? 'फोटो / सही / कागदपत्र (Front) अपलोड करा'
                  : 'Upload Photo / Signature / Document (Front)'
                : lang === 'mr'
                  ? 'कागदपत्राची मागील बाजू (Back) अपलोड करा'
                  : 'Upload Document Back Side'}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">JPG, PNG, WEBP, PDF</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 cursor-pointer">
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf,image/*,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) handleFile(f, activeSide);
                }}
              />
              <Upload className="w-3.5 h-3.5" />
              {lang === 'mr' ? 'फाईल निवडा' : 'Choose File'}
            </label>
            <button
              type="button"
              onClick={() => setCameraOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Camera className="w-3.5 h-3.5 text-blue-700" />
              {lang === 'mr' ? 'कॅमेरा' : 'Camera'}
            </button>
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={autoCropOnUpload}
            onChange={(e) => setAutoCropOnUpload(e.target.checked)}
          />
          <span>
            {lang === 'mr'
              ? 'कागदपत्र अपलोड होताच स्वयंचलित ऑटो-क्रॉप (CV Auto-Crop) लागू करा'
              : 'Auto-crop document boundaries immediately on upload'}
          </span>
        </label>

        {error && <p className="text-xs text-red-600">{error}</p>}

        <div>
          <p className="text-xs font-semibold text-slate-700 mb-2">
            {lang === 'mr' ? 'तयार शासकीय आकार (Presets)' : 'Standard Exam & Portal Presets'}
          </p>
          <div className="grid grid-cols-1 gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.labelEn}
                type="button"
                onClick={() => {
                  setWidth(p.w);
                  setHeight(p.h);
                  setTargetKB(p.kb);
                }}
                className="text-left px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 hover:border-blue-600 hover:bg-blue-50/50 transition-colors text-slate-800"
              >
                {lang === 'mr' ? p.labelMr : p.labelEn}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs text-slate-600 mb-1">{lang === 'mr' ? 'रुंदी (px)' : 'Width (px)'}</label>
            <input
              type="number"
              value={width}
              min={40}
              max={2000}
              onChange={(e) => setWidth(Number(e.target.value) || 100)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-600 mb-1">{lang === 'mr' ? 'उंची (px)' : 'Height (px)'}</label>
            <input
              type="number"
              value={height}
              min={40}
              max={2000}
              onChange={(e) => setHeight(Number(e.target.value) || 100)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-600 mb-1">{lang === 'mr' ? 'कमाल KB' : 'Max KB'}</label>
            <input
              type="number"
              value={targetKB}
              min={5}
              max={1000}
              onChange={(e) => setTargetKB(Number(e.target.value) || 20)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white"
            />
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
        {result && currentSide ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 text-xs text-slate-600">
              <span>
                {lang === 'mr' ? 'मूळ आकार:' : 'Original:'}{' '}
                <strong className="font-mono text-slate-900">
                  {currentSide.origInfo.w}×{currentSide.origInfo.h}px · {currentSide.origInfo.kb} KB
                </strong>
              </span>
              <span>
                {lang === 'mr' ? 'नवीन आकार:' : 'Output:'}{' '}
                <strong className="font-mono text-emerald-700">
                  {width}×{height}px · {result.sizeKB} KB ({result.quality}%)
                </strong>
              </span>
            </div>
            <div className="py-8 flex items-center justify-center">
              <img
                src={result.dataUrl}
                alt="Resized preview"
                className="max-h-72 border border-slate-300 bg-white shadow-sm"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCropModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:border-blue-600"
                >
                  <Crop className="w-3.5 h-3.5" />
                  {lang === 'mr' ? '४ कोपरे क्रॉप करा' : 'Edit 4 Corners'}
                </button>
                <button
                  type="button"
                  onClick={() => setSides((prev) => ({ ...prev, [activeSide]: null }))}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-red-200 bg-red-50 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {lang === 'mr' ? 'हटवा' : 'Delete'}
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  downloadDataUrl(
                    result.dataUrl,
                    `seva-kendra-${activeSide}-${width}x${height}-${result.sizeKB}kb.jpg`
                  )
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition-colors"
              >
                <Download className="w-4 h-4" />
                {lang === 'mr' ? 'फोटो डाउनलोड करा' : 'Download Resized JPG'}
              </button>
            </div>
          </>
        ) : (
          <div className="h-64 flex items-center justify-center text-sm text-slate-500">
            {lang === 'mr'
              ? 'फोटो किंवा कागदपत्र अपलोड केल्यानंतर येथे लाईव्ह आकार व KB प्रीव्ह्यू दिसेल.'
              : 'Upload a Front or Back image on the left to preview live dimensions and KB size.'}
          </div>
        )}
      </div>

      {cropModalOpen && currentSide && (
        <QuadCropModal
          lang={lang}
          imageUrl={currentSide.originalUrl}
          initialCorners={currentSide.corners}
          autoCorners={currentSide.autoCorners}
          initialRotation={currentSide.rotation}
          sideLabel={activeSide === 'front' ? 'FRONT' : 'BACK'}
          onCancel={() => setCropModalOpen(false)}
          onApply={async (corners, rot) => {
            setCropModalOpen(false);
            const origImg = await loadImageFromDataUrl(currentSide.originalUrl);
            const warped = warpAndEnhanceDocument(origImg, corners, rot, DEFAULT_ENHANCE);
            const croppedImg = await loadImageFromDataUrl(warped.dataUrl);
            setSides((prev) => ({
              ...prev,
              [activeSide]: prev[activeSide]
                ? { ...prev[activeSide]!, img: croppedImg, corners, rotation: rot }
                : null,
            }));
          }}
        />
      )}

      {cameraOpen && (
        <CameraCaptureModal
          lang={lang}
          sideLabel={activeSide === 'front' ? 'FRONT' : 'BACK'}
          onClose={() => setCameraOpen(false)}
          onCaptureFile={(file) => {
            setCameraOpen(false);
            handleFile(file, activeSide);
          }}
        />
      )}
    </div>
  );
};

/* ---------------- 2. Passport Photo Studio (imported from ./PassportPhotoStudio) ---------------- */

/* ---------------- 3. Name & Date on Photo ---------------- */
const NameDatePhoto: React.FC<{ lang: Lang }> = ({ lang }) => {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [candName, setCandName] = useState('RAHUL RAMESH PATIL');
  const [photoDate, setPhotoDate] = useState('14/11/2026');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 400;
    const H = 500;
    canvas.width = W;
    canvas.height = H;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    const bandH = 88;
    if (img) {
      const drawH = H - bandH;
      const scale = Math.max(W / img.naturalWidth, drawH / img.naturalHeight);
      const sw = W / scale;
      const sh = drawH / scale;
      ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, W, drawH);
    } else {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 0, W, H - bandH);
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, H - bandH, W, bandH);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, H - bandH);
    ctx.lineTo(W, H - bandH);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.font = 'bold 21px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(candName.toUpperCase(), W / 2, H - 50, W - 24);
    ctx.font = 'bold 19px "JetBrains Mono", monospace';
    ctx.fillText(`DOP: ${photoDate}`, W / 2, H - 18, W - 24);
  }, [img, candName, photoDate]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
      <div className="md:col-span-6 space-y-4">
        <label className="block border border-dashed border-slate-300 rounded-xl p-5 text-center cursor-pointer hover:border-blue-600">
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) setImg(await loadImageFile(f));
            }}
          />
          <Upload className="w-6 h-6 mx-auto text-blue-700 mb-2" />
          <p className="text-sm font-semibold text-slate-900">
            {lang === 'mr' ? 'उमेदवाराचा फोटो निवडा' : 'Select Candidate Photo'}
          </p>
        </label>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            {lang === 'mr' ? 'उमेदवाराचे पूर्ण नाव' : 'Candidate Full Name'}
          </label>
          <input
            type="text"
            value={candName}
            onChange={(e) => setCandName(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            {lang === 'mr' ? 'फोटो काढल्याची तारीख (DOP)' : 'Date of Photo (DOP)'}
          </label>
          <input
            type="text"
            value={photoDate}
            onChange={(e) => setPhotoDate(e.target.value)}
            className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white"
          />
        </div>
        <button
          type="button"
          onClick={() => canvasRef.current && downloadDataUrl(canvasRef.current.toDataURL('image/jpeg', 0.92), 'photo-name-date.jpg')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800"
        >
          <Download className="w-4 h-4" />
          {lang === 'mr' ? 'फोटो डाउनलोड करा' : 'Download Photo'}
        </button>
      </div>
      <div className="md:col-span-6 flex items-center justify-center bg-slate-50 border border-slate-200 rounded-xl p-6">
        <canvas ref={canvasRef} className="max-h-80 w-auto border border-slate-300 shadow-sm bg-white" />
      </div>
    </div>
  );
};

/* ---------------- 4. Photo & Signature Joiner ---------------- */
const PhotoSignJoiner: React.FC<{ lang: Lang }> = ({ lang }) => {
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  const [sign, setSign] = useState<HTMLImageElement | null>(null);
  const [layout, setLayout] = useState<'vertical' | 'horizontal'>('vertical');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (layout === 'vertical') {
      canvas.width = 420;
      canvas.height = 560;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 420, 560);
      if (photo) ctx.drawImage(photo, 20, 20, 380, 380);
      else {
        ctx.fillStyle = '#f1f5f9';
        ctx.fillRect(20, 20, 380, 380);
      }
      ctx.strokeStyle = '#cbd5e1';
      ctx.strokeRect(20, 20, 380, 380);
      if (sign) ctx.drawImage(sign, 20, 415, 380, 125);
      else {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(20, 415, 380, 125);
      }
      ctx.strokeRect(20, 415, 380, 125);
    } else {
      canvas.width = 680;
      canvas.height = 360;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 680, 360);
      if (photo) ctx.drawImage(photo, 20, 20, 280, 320);
      else {
        ctx.fillStyle = '#f1f5f9';
        ctx.fillRect(20, 20, 280, 320);
      }
      ctx.strokeStyle = '#cbd5e1';
      ctx.strokeRect(20, 20, 280, 320);
      if (sign) ctx.drawImage(sign, 320, 100, 340, 160);
      else {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(320, 100, 340, 160);
      }
      ctx.strokeRect(320, 100, 340, 160);
    }
  }, [photo, sign, layout]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
      <div className="md:col-span-5 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="border border-dashed border-slate-300 rounded-xl p-4 text-center cursor-pointer hover:border-blue-600">
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => e.target.files?.[0] && setPhoto(await loadImageFile(e.target.files[0]))}
            />
            <Upload className="w-5 h-5 mx-auto text-blue-700 mb-1" />
            <span className="text-xs font-semibold text-slate-800">{lang === 'mr' ? 'फोटो निवडा' : 'Upload Photo'}</span>
          </label>
          <label className="border border-dashed border-slate-300 rounded-xl p-4 text-center cursor-pointer hover:border-blue-600">
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => e.target.files?.[0] && setSign(await loadImageFile(e.target.files[0]))}
            />
            <Upload className="w-5 h-5 mx-auto text-blue-700 mb-1" />
            <span className="text-xs font-semibold text-slate-800">{lang === 'mr' ? 'सही निवडा' : 'Upload Sign'}</span>
          </label>
        </div>

        <div className="flex gap-2 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setLayout('vertical')}
            className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors ${
              layout === 'vertical' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            {lang === 'mr' ? 'उभे (वर फोटो, खाली सही)' : 'Vertical Stack'}
          </button>
          <button
            type="button"
            onClick={() => setLayout('horizontal')}
            className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors ${
              layout === 'horizontal' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            {lang === 'mr' ? 'आडवे (शेजारी शेजारी)' : 'Side by Side'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => canvasRef.current && downloadDataUrl(canvasRef.current.toDataURL('image/jpeg', 0.9), 'photo-signature-joined.jpg')}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800"
        >
          <Download className="w-4 h-4" />
          {lang === 'mr' ? 'एकत्र इमेज डाउनलोड करा' : 'Download Joined Image'}
        </button>
      </div>
      <div className="md:col-span-7 bg-slate-50 border border-slate-200 rounded-xl p-6 flex items-center justify-center">
        <canvas ref={canvasRef} className="max-h-80 w-auto border border-slate-300 bg-white shadow-sm" />
      </div>
    </div>
  );
};

/* ---------------- 5. PAN, Aadhaar & PVC Card Print (Actual 85.6x54mm on A4) ---------------- */
const CARD_PRESETS: { id: PvcCardPreset; labelMr: string; labelEn: string; frontLabel: string; backLabel: string }[] = [
  { id: 'aadhaar', labelMr: 'आधार कार्ड', labelEn: 'Aadhaar Card', frontLabel: 'AADHAAR FRONT (85.6 × 54 mm)', backLabel: 'AADHAAR BACK (85.6 × 54 mm)' },
  { id: 'pan', labelMr: 'पॅन कार्ड (PAN)', labelEn: 'PAN Card', frontLabel: 'PAN CARD FRONT (85.6 × 54 mm)', backLabel: 'PAN CARD BACK (85.6 × 54 mm)' },
  { id: 'ayushman', labelMr: 'आयुष्मान कार्ड', labelEn: 'Ayushman Card', frontLabel: 'AYUSHMAN FRONT (85.6 × 54 mm)', backLabel: 'AYUSHMAN BACK (85.6 × 54 mm)' },
  { id: 'voter', labelMr: 'मतदार ओळखपत्र', labelEn: 'Voter ID', frontLabel: 'VOTER ID FRONT (85.6 × 54 mm)', backLabel: 'VOTER ID BACK (85.6 × 54 mm)' },
  { id: 'eshram', labelMr: 'ई-श्रम / लायसन्स', labelEn: 'e-Shram / DL', frontLabel: 'CARD FRONT (85.6 × 54 mm)', backLabel: 'CARD BACK (85.6 × 54 mm)' },
  { id: 'general', labelMr: 'इतर PVC कार्ड', labelEn: 'General PVC', frontLabel: 'FRONT SIDE (85.6 × 54 mm)', backLabel: 'BACK SIDE (85.6 × 54 mm)' },
];

interface PvcSideMeta {
  originalUrl: string;
  corners: QuadCorners;
  autoCorners: QuadCorners;
  confidence: number;
}

const PvcCardPrint: React.FC<{
  lang: Lang;
  initialPreset?: PvcCardPreset;
  transferredCard?: TransferredCardImages | null;
}> = ({ lang, initialPreset = 'general', transferredCard = null }) => {
  const [preset, setPreset] = useState<PvcCardPreset>(initialPreset);
  const [front, setFront] = useState<HTMLImageElement | null>(null);
  const [back, setBack] = useState<HTMLImageElement | null>(null);
  const [frontMeta, setFrontMeta] = useState<PvcSideMeta | null>(null);
  const [backMeta, setBackMeta] = useState<PvcSideMeta | null>(null);
  const [frontRot, setFrontRot] = useState<0 | 90 | 180 | 270>(0);
  const [backRot, setBackRot] = useState<0 | 90 | 180 | 270>(0);
  const [autoCropCard, setAutoCropCard] = useState(true);
  const [busySide, setBusySide] = useState<'front' | 'back' | null>(null);
  const [cropSide, setCropSide] = useState<'front' | 'back' | null>(null);
  const [cameraSide, setCameraSide] = useState<'front' | 'back' | null>(null);
  const [statusNote, setStatusNote] = useState<{
    type: 'success' | 'warn' | 'error';
    text: string;
  } | null>(null);
  const [brightness, setBrightness] = useState(102);
  const [contrast, setContrast] = useState(106);
  const [cardLayout, setCardLayout] = useState<'horizontal' | 'vertical'>('horizontal');
  const [cutMarks, setCutMarks] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const origImgRef = useRef<{ front?: HTMLImageElement; back?: HTMLImageElement }>({});

  useEffect(() => {
    setPreset(initialPreset);
  }, [initialPreset]);

  const rewarpSide = async (
    side: 'front' | 'back',
    meta: PvcSideMeta,
    corners: QuadCorners,
    rot: 0 | 90 | 180 | 270,
    shouldCrop: boolean
  ) => {
    let origImg = origImgRef.current[side];
    if (!origImg) {
      origImg = await loadImageFromDataUrl(meta.originalUrl);
      origImgRef.current[side] = origImg;
    }
    let finalImg = origImg;
    if (shouldCrop) {
      const warped = warpAndEnhanceDocument(origImg, corners, rot, DEFAULT_ENHANCE);
      finalImg = await loadImageFromDataUrl(warped.dataUrl);
    }
    const nextMeta: PvcSideMeta = { ...meta, corners };
    if (side === 'front') {
      setFront(finalImg);
      setFrontMeta(nextMeta);
      if (shouldCrop) setFrontRot(0);
    } else {
      setBack(finalImg);
      setBackMeta(nextMeta);
      if (shouldCrop) setBackRot(0);
    }
  };

  // Load Front & Back transferred directly from Universal Document Scanner
  useEffect(() => {
    if (!transferredCard) return;
    let active = true;
    const fullQuad: QuadCorners = {
      topLeft: { x: 0.01, y: 0.01 },
      topRight: { x: 0.99, y: 0.01 },
      bottomRight: { x: 0.99, y: 0.99 },
      bottomLeft: { x: 0.01, y: 0.99 },
    };
    if (transferredCard.frontUrl) {
      loadImageFromDataUrl(transferredCard.frontUrl)
        .then((img) => {
          if (!active) return;
          origImgRef.current.front = img;
          setFront(img);
          setFrontMeta({
            originalUrl: transferredCard.frontUrl!,
            corners: fullQuad,
            autoCorners: fullQuad,
            confidence: 99,
          });
          setFrontRot(0);
        })
        .catch(() => {});
    }
    if (transferredCard.backUrl) {
      loadImageFromDataUrl(transferredCard.backUrl)
        .then((img) => {
          if (!active) return;
          origImgRef.current.back = img;
          setBack(img);
          setBackMeta({
            originalUrl: transferredCard.backUrl!,
            corners: fullQuad,
            autoCorners: fullQuad,
            confidence: 99,
          });
          setBackRot(0);
        })
        .catch(() => {});
    }
    setStatusNote({
      type: 'success',
      text:
        lang === 'mr'
          ? 'AI स्कॅनरमधून क्रॉप केलेली पुढील व मागील बाजू थेट PVC प्रिंटवर लोड झाली!'
          : 'Auto-cropped Front & Back loaded from Universal Document Scanner!',
    });
    return () => {
      active = false;
    };
  }, [transferredCard, lang]);

  const handleCardUpload = async (side: 'front' | 'back', file?: File) => {
    if (!file) return;
    setStatusNote(null);
    setBusySide(side);
    try {
      const pages = await decodeUploadedDocument(file, 2);
      if (pages.length === 0) return;

      const processPage = async (page: { dataUrl: string }, targetSide: 'front' | 'back') => {
        const origImg = await loadImageFromDataUrl(page.dataUrl);
        origImgRef.current[targetSide] = origImg;
        const cv = detectDocumentCV(origImg);
        let finalImg = origImg;
        if (autoCropCard) {
          const warped = warpAndEnhanceDocument(origImg, cv.corners, 0, DEFAULT_ENHANCE);
          finalImg = await loadImageFromDataUrl(warped.dataUrl);
        }
        return {
          img: finalImg,
          meta: {
            originalUrl: page.dataUrl,
            corners: cv.corners,
            autoCorners: cv.corners,
            confidence: cv.confidence,
          },
          lowConf: cv.confidence < 66,
        };
      };

      const first = await processPage(pages[0], side);
      if (side === 'front') {
        setFront(first.img);
        setFrontMeta(first.meta);
        setFrontRot(0);
      } else {
        setBack(first.img);
        setBackMeta(first.meta);
        setBackRot(0);
      }

      // If a 2-page PDF is uploaded to Front and Back is empty, auto-populate Back too!
      let loadedBoth = false;
      if (pages.length >= 2 && side === 'front' && !back) {
        const second = await processPage(pages[1], 'back');
        setBack(second.img);
        setBackMeta(second.meta);
        setBackRot(0);
        loadedBoth = true;
      }

      const sideName =
        side === 'front'
          ? lang === 'mr'
            ? 'पुढील बाजू (Front)'
            : 'Front side'
          : lang === 'mr'
            ? 'मागील बाजू (Back)'
            : 'Back side';

      if (first.lowConf && autoCropCard) {
        setStatusNote({
          type: 'warn',
          text:
            lang === 'mr'
              ? `${sideName} अपलोड झाले (अचूकता ${first.meta.confidence}%). कोपऱ्यावर माउस नेताच ऑटो-झूम दिसेल — ४ कोपरे तपासून सुधारा.`
              : `${sideName} uploaded (${first.meta.confidence}% confidence). Hover any corner for auto-zoom and fine-tune edges.`,
        });
      } else if (autoCropCard) {
        setStatusNote({
          type: 'success',
          text:
            lang === 'mr'
              ? `${loadedBoth ? 'पुढील व मागील दोन्ही बाजू' : sideName} अपलोड होऊन ऑटो-क्रॉप पूर्ण झाले (${first.meta.confidence}%) — कोपऱ्यावर माउस नेताच ३× ऑटो-झूम दिसेल.`
              : `${loadedBoth ? 'Front & Back' : sideName} uploaded and auto-cropped (${first.meta.confidence}%). Hover any corner for 3× auto-zoom.`,
        });
      } else {
        setStatusNote({
          type: 'success',
          text:
            lang === 'mr'
              ? `${sideName} अपलोड झाले — प्रिव्ह्यूमधील ४ कोपऱ्यांवर माउस नेताच ३× ऑटो-झूम दिसेल.`
              : `${sideName} uploaded — hover the 4 corners in preview for 3× auto-zoom.`,
        });
      }
    } catch {
      setStatusNote({
        type: 'error',
        text:
          lang === 'mr'
            ? 'फाईल उघडता आली नाही. कृपया JPG, PNG, WEBP किंवा PDF निवडा.'
            : 'Could not decode file. Please select JPG, PNG, WEBP or PDF.',
      });
    } finally {
      setBusySide(null);
    }
  };

  const handleRedetectSide = async (side: 'front' | 'back') => {
    const meta = side === 'front' ? frontMeta : backMeta;
    if (!meta) return;
    setBusySide(side);
    try {
      let origImg = origImgRef.current[side];
      if (!origImg) {
        origImg = await loadImageFromDataUrl(meta.originalUrl);
        origImgRef.current[side] = origImg;
      }
      const cv = detectDocumentCV(origImg);
      const warped = warpAndEnhanceDocument(origImg, cv.corners, 0, DEFAULT_ENHANCE);
      const finalImg = await loadImageFromDataUrl(warped.dataUrl);
      const nextMeta: PvcSideMeta = {
        ...meta,
        corners: cv.corners,
        autoCorners: cv.corners,
        confidence: cv.confidence,
      };
      if (side === 'front') {
        setFront(finalImg);
        setFrontMeta(nextMeta);
        setFrontRot(0);
      } else {
        setBack(finalImg);
        setBackMeta(nextMeta);
        setBackRot(0);
      }
      setStatusNote({
        type: cv.confidence < 66 ? 'warn' : 'success',
        text:
          lang === 'mr'
            ? `${side === 'front' ? 'पुढील बाजूचे' : 'मागील बाजूचे'} ४ कोपरे पुन्हा ऑटो-क्रॉप झाले (${cv.confidence}%).`
            : `${side === 'front' ? 'Front' : 'Back'} card corners re-detected & auto-cropped (${cv.confidence}%).`,
      });
    } catch {
      // ignore transient error
    } finally {
      setBusySide(null);
    }
  };

  const handleToggleAutoCrop = (checked: boolean) => {
    setAutoCropCard(checked);
    if (frontMeta) {
      rewarpSide('front', frontMeta, frontMeta.corners, 0, checked).catch(() => {});
    }
    if (backMeta) {
      rewarpSide('back', backMeta, backMeta.corners, 0, checked).catch(() => {});
    }
  };

  const activePresetInfo = CARD_PRESETS.find((p) => p.id === preset) || CARD_PRESETS[5];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // A4 at 300 DPI: 2480 x 3508 px. ISO ID-1 Card (85.6 x 54 mm) = 1011 x 638 px
    const A4W = 2480;
    const A4H = 3508;
    const cardW = 1011;
    const cardH = 638;
    canvas.width = A4W;
    canvas.height = A4H;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, A4W, A4H);

    const drawCard = (img: HTMLImageElement | null, x: number, y: number, rot: number, placeholderLabel: string) => {
      ctx.save();
      if (img) {
        ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
        ctx.translate(x + cardW / 2, y + cardH / 2);
        ctx.rotate((rot * Math.PI) / 180);
        const w = rot % 180 === 0 ? cardW : cardH;
        const h = rot % 180 === 0 ? cardH : cardW;
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
      } else {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(x, y, cardW, cardH);
        ctx.fillStyle = '#64748b';
        ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(placeholderLabel, x + cardW / 2, y + cardH / 2);
      }
      ctx.restore();

      if (cutMarks) {
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 3;
        ctx.setLineDash([14, 10]);
        ctx.strokeRect(x, y, cardW, cardH);
        ctx.setLineDash([]);
      }
    };

    const startY = 180;

    if (cardLayout === 'horizontal') {
      const gapX = 138;
      const marginX = Math.round((A4W - (cardW * 2 + gapX)) / 2);
      drawCard(front, marginX, startY, frontRot, activePresetInfo.frontLabel);
      drawCard(back, marginX + cardW + gapX, startY, backRot, activePresetInfo.backLabel);
    } else {
      const gapY = 120;
      const centerX = Math.round((A4W - cardW) / 2);
      drawCard(front, centerX, startY, frontRot, activePresetInfo.frontLabel);
      drawCard(back, centerX, startY + cardH + gapY, backRot, activePresetInfo.backLabel);
    }
  }, [front, back, frontRot, backRot, brightness, contrast, cardLayout, cutMarks, activePresetInfo]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap gap-1.5 p-1.5 bg-slate-100 rounded-xl w-fit">
          {CARD_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPreset(p.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                preset === p.id ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lang === 'mr' ? p.labelMr : p.labelEn}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={autoCropCard}
            onChange={(e) => handleToggleAutoCrop(e.target.checked)}
          />
          <span>{lang === 'mr' ? 'अपलोड होताच ऑटो-क्रॉप (CV)' : 'Auto-Crop Card on Upload'}</span>
        </label>
      </div>

      {statusNote && (
        <p
          className={`text-xs font-medium rounded-lg px-3 py-2 border no-print ${
            statusNote.type === 'success'
              ? 'text-emerald-900 bg-emerald-50 border-emerald-200'
              : statusNote.type === 'warn'
                ? 'text-amber-900 bg-amber-50 border-amber-200'
                : 'text-red-900 bg-red-50 border-red-200'
          }`}
        >
          {statusNote.text}
        </p>
      )}

      {busySide && (
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0A3282] bg-[#EEF4FF] border border-[#C7DBFF] rounded-lg px-3 py-1.5 no-print">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span>
            {lang === 'mr'
              ? `${busySide === 'front' ? 'पुढील' : 'मागील'} बाजूचे ४ कोपरे ओळखून ऑटो-क्रॉप होत आहे...`
              : `Detecting edges & auto-cropping ${busySide} side...`}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-4 no-print">
          <div className="grid grid-cols-2 gap-3">
            {/* Front Card Slot */}
            <div className="space-y-2">
              <label className="block border border-dashed border-slate-300 rounded-xl p-3.5 text-center cursor-pointer hover:border-blue-600">
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.pdf,image/*,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) handleCardUpload('front', f);
                  }}
                />
                <Upload className="w-5 h-5 mx-auto text-blue-700 mb-1" />
                <span className="block text-xs font-semibold text-slate-900">
                  {lang === 'mr' ? 'पुढील बाजू (Front)' : 'Card Front'}
                </span>
                <span className="block text-[10px] text-slate-500 mt-0.5">JPG/PNG/PDF</span>
              </label>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => setCameraSide('front')}
                  className="inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  <Camera className="w-3 h-3" />
                  {lang === 'mr' ? 'कॅमेरा' : 'Cam'}
                </button>
                <button
                  type="button"
                  onClick={() => setFrontRot((r) => (((r + 90) % 360) as 0 | 90 | 180 | 270))}
                  className="inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  <RotateCw className="w-3 h-3" />
                  {lang === 'mr' ? 'फिरवा' : 'Rot'}
                </button>
              </div>
              {frontMeta && (
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setCropSide('front')}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-semibold border border-blue-200 bg-blue-50 text-blue-800 rounded-lg hover:bg-blue-100"
                  >
                    <Crop className="w-3 h-3" />
                    {lang === 'mr' ? 'कोपरे' : 'Crop'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      delete origImgRef.current.front;
                      setFront(null);
                      setFrontMeta(null);
                    }}
                    className="px-2 py-1.5 text-red-700 border border-red-200 bg-red-50 rounded-lg hover:bg-red-100"
                    aria-label="Delete front"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>

            {/* Back Card Slot */}
            <div className="space-y-2">
              <label className="block border border-dashed border-slate-300 rounded-xl p-3.5 text-center cursor-pointer hover:border-blue-600">
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.pdf,image/*,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) handleCardUpload('back', f);
                  }}
                />
                <Upload className="w-5 h-5 mx-auto text-blue-700 mb-1" />
                <span className="block text-xs font-semibold text-slate-900">
                  {lang === 'mr' ? 'मागील बाजू (Back)' : 'Card Back'}
                </span>
                <span className="block text-[10px] text-slate-500 mt-0.5">JPG/PNG/PDF</span>
              </label>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => setCameraSide('back')}
                  className="inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  <Camera className="w-3 h-3" />
                  {lang === 'mr' ? 'कॅमेरा' : 'Cam'}
                </button>
                <button
                  type="button"
                  onClick={() => setBackRot((r) => (((r + 90) % 360) as 0 | 90 | 180 | 270))}
                  className="inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  <RotateCw className="w-3 h-3" />
                  {lang === 'mr' ? 'फिरवा' : 'Rot'}
                </button>
              </div>
              {backMeta && (
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setCropSide('back')}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-semibold border border-blue-200 bg-blue-50 text-blue-800 rounded-lg hover:bg-blue-100"
                  >
                    <Crop className="w-3 h-3" />
                    {lang === 'mr' ? 'कोपरे' : 'Crop'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      delete origImgRef.current.back;
                      setBack(null);
                      setBackMeta(null);
                    }}
                    className="px-2 py-1.5 text-red-700 border border-red-200 bg-red-50 rounded-lg hover:bg-red-100"
                    aria-label="Delete back"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-600 mb-1.5">
              {lang === 'mr' ? 'A4 शीटवर कार्ड मांडणी (उभे / आडवे)' : 'Card Layout on A4 Sheet'}
            </span>
            <div className="flex gap-2 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setCardLayout('vertical')}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  cardLayout === 'vertical'
                    ? 'bg-white text-blue-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lang === 'mr' ? 'उभे (वर-खाली)' : 'Vertical (Top-Bottom)'}
              </button>
              <button
                type="button"
                onClick={() => setCardLayout('horizontal')}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  cardLayout === 'horizontal'
                    ? 'bg-white text-blue-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lang === 'mr' ? 'आडवे (शेजारी-शेजारी)' : 'Horizontal (Side-by-Side)'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="flex justify-between text-xs text-slate-600 mb-1">
                <span>{lang === 'mr' ? 'प्रकाश' : 'Brightness'}</span>
                <span className="font-mono">{brightness}%</span>
              </label>
              <input type="range" min={80} max={130} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-full" />
            </div>
            <div>
              <label className="flex justify-between text-xs text-slate-600 mb-1">
                <span>{lang === 'mr' ? 'स्पष्टता' : 'Contrast'}</span>
                <span className="font-mono">{contrast}%</span>
              </label>
              <input type="range" min={80} max={140} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-full" />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input type="checkbox" checked={cutMarks} onChange={(e) => setCutMarks(e.target.checked)} />
            <span>{lang === 'mr' ? 'डॅश कटिंग लाईन्स दाखवा' : 'Show dashed cut borders'}</span>
          </label>

          <p className="text-xs text-slate-500 leading-relaxed">
            {lang === 'mr'
              ? 'अचूक 85.6 × 54 mm (ISO ID-1) आकार. प्रिंट करताना Scale: 100% किंवा Fit to Page बंद ठेवा.'
              : 'Exact 85.6 × 54 mm ISO card proportions at 300 DPI. Print A4 at 100% actual scale.'}
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => canvasRef.current && downloadDataUrl(canvasRef.current.toDataURL('image/png'), `${preset}-card-a4-sheet.png`)}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800"
            >
              <Download className="w-4 h-4" />
              {lang === 'mr' ? 'A4 PNG सेव्ह' : 'Download A4 PNG'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50"
            >
              <Printer className="w-4 h-4" />
              {lang === 'mr' ? 'प्रिंट' : 'Print'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-4">
          {/* Live Uploaded Card Preview + Interactive 4-Corner Boundary & Auto-Zoom */}
          {(frontMeta || backMeta) && (
            <div className="bg-[#0A1931]/95 border border-[#1E3A8A]/60 rounded-2xl p-3.5 sm:p-4 space-y-3 no-print">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#DCE8FF]">
                <span>
                  {lang === 'mr'
                    ? 'अपलोड केलेले कार्ड प्रिव्ह्यू + ४ कोपरे (कोपऱ्यावर माउस नेताच ३× ऑटो-झूम)'
                    : 'Uploaded Card Preview + 4-Corner Boundary (Hover corners for 3× Auto-Zoom)'}
                </span>
                <span className="text-[11px] font-medium text-[#E0A314]">
                  {lang === 'mr'
                    ? 'TL, TR, BR, BL ओढून कडा अचूक बसवा'
                    : 'Drag TL, TR, BR, BL to refine crop'}
                </span>
              </div>

              <div
                className={`grid gap-3 ${
                  frontMeta && backMeta ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
                }`}
              >
                {(['front', 'back'] as const).map((side) => {
                  const meta = side === 'front' ? frontMeta : backMeta;
                  if (!meta) return null;
                  const sideLabel =
                    side === 'front'
                      ? lang === 'mr'
                        ? 'पुढील बाजू (Front)'
                        : 'Front Side'
                      : lang === 'mr'
                        ? 'मागील बाजू (Back)'
                        : 'Back Side';
                  const lowConf = meta.confidence < 66;
                  return (
                    <div
                      key={side}
                      data-testid={`pvc-boundary-${side}`}
                      className="bg-[#06152B]/80 border border-white/10 rounded-xl p-3 flex flex-col gap-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[11px] font-bold text-white truncate">
                            {sideLabel}
                          </span>
                          <span
                            className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full ${
                              lowConf
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                            }`}
                          >
                            {meta.confidence}%
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleRedetectSide(side)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold bg-white/10 text-[#DCE8FF] hover:bg-white/20 cursor-pointer"
                            title={lang === 'mr' ? 'पुन्हा ऑटो-क्रॉप करा' : 'Re-detect corners'}
                          >
                            <RefreshCw className="w-3 h-3" />
                            {lang === 'mr' ? 'ऑटो' : 'Auto'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setCropSide(side)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold bg-[#E0A314]/90 text-[#061A40] hover:bg-[#E0A314] cursor-pointer"
                          >
                            <Crop className="w-3 h-3" />
                            {lang === 'mr' ? 'झूम ४ कोपरे' : 'Zoom'}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-center min-h-[160px] py-1">
                        <InteractiveBoundaryPreview
                          imageUrl={meta.originalUrl}
                          corners={meta.corners}
                          confidence={meta.confidence}
                          maxHeightClass={frontMeta && backMeta ? 'max-h-48' : 'max-h-60'}
                          onChangeCorners={(nextC) => {
                            if (side === 'front') {
                              setFrontMeta((prev) => (prev ? { ...prev, corners: nextC } : prev));
                            } else {
                              setBackMeta((prev) => (prev ? { ...prev, corners: nextC } : prev));
                            }
                          }}
                          onCommitCorners={(nextC) => {
                            if (!autoCropCard) setAutoCropCard(true);
                            rewarpSide(side, meta, nextC, 0, true).catch(() => {});
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Live 300-DPI A4 Print Sheet Preview */}
          <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 flex flex-col items-center justify-center gap-2">
            {(front || back) && (
              <div className="w-full flex items-center justify-between text-[11px] font-semibold text-slate-600 no-print">
                <span>
                  {lang === 'mr'
                    ? 'अंतिम A4 प्रिंट शीट प्रिव्ह्यू (ऑटो-क्रॉप केलेले कार्ड · 85.6 × 54 mm)'
                    : 'Final A4 Print Sheet Preview (Auto-Cropped · 85.6 × 54 mm)'}
                </span>
                <span className="font-mono text-slate-500">300 DPI · A4</span>
              </div>
            )}
            <canvas
              ref={canvasRef}
              className="print-sheet max-h-[540px] w-auto bg-white border border-slate-300 shadow-sm"
            />
          </div>
        </div>
      </div>

      {cropSide && (cropSide === 'front' ? frontMeta : backMeta) && (
        <QuadCropModal
          lang={lang}
          imageUrl={(cropSide === 'front' ? frontMeta! : backMeta!).originalUrl}
          initialCorners={(cropSide === 'front' ? frontMeta! : backMeta!).corners}
          autoCorners={(cropSide === 'front' ? frontMeta! : backMeta!).autoCorners}
          initialRotation={cropSide === 'front' ? frontRot : backRot}
          sideLabel={cropSide === 'front' ? 'FRONT SIDE' : 'BACK SIDE'}
          onCancel={() => setCropSide(null)}
          onApply={async (corners, rot) => {
            const side = cropSide;
            const meta = side === 'front' ? frontMeta : backMeta;
            setCropSide(null);
            if (!meta) return;
            if (!autoCropCard) setAutoCropCard(true);
            await rewarpSide(side, meta, corners, rot, true);
          }}
        />
      )}

      {cameraSide && (
        <CameraCaptureModal
          lang={lang}
          sideLabel={cameraSide === 'front' ? 'FRONT SIDE' : 'BACK SIDE'}
          onClose={() => setCameraSide(null)}
          onCaptureFile={(file) => {
            const side = cameraSide;
            setCameraSide(null);
            handleCardUpload(side, file);
          }}
        />
      )}
    </div>
  );
};

/* ---------------- 6. Visiting Card Maker (10 per A4) ---------------- */
const VisitingCardSheet: React.FC<{ lang: Lang }> = ({ lang }) => {
  const [title, setTitle] = useState('CSC King, रणदिवेवाडी');
  const [subtitle, setSubtitle] = useState('सर्व ऑनलाईन दाखले · ७/१२ · पॅन कार्ड · झेरॉक्स व कलर प्रिंट');
  const [owner, setOwner] = useState('संचालक: अक्षय अशोक सावंत');
  const [phone, setPhone] = useState('8530838781');
  const [address, setAddress] = useState('मु. पो. रणदिवेवाडी, महाराष्ट्र');

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 no-print">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Shop Title" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
        <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Services" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
        <input value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="Owner Name" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" className="px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg" />
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800"
        >
          <Printer className="w-4 h-4" />
          {lang === 'mr' ? '10 कार्ड A4 प्रिंट करा' : 'Print 10-Up A4 Sheet'}
        </button>
      </div>
      <div className="no-print">
        <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Address" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
      </div>

      <div className="print-sheet bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {Array.from({ length: 10 }).map((_, idx) => (
          <div key={idx} className="border border-dashed border-slate-400 rounded-md p-4 bg-white flex flex-col justify-between min-h-[145px]">
            <div className="border-b border-amber-500/40 pb-2">
              <p className="text-sm font-bold text-slate-900">{title}</p>
              <p className="text-[11px] text-slate-600 mt-0.5">{subtitle}</p>
            </div>
            <div className="pt-2 flex items-end justify-between text-xs text-slate-700">
              <div>
                <p className="font-semibold text-slate-900">{owner}</p>
                <p className="text-[11px] text-slate-500">{address}</p>
              </div>
              <span className="font-mono font-bold text-blue-800">{phone}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
