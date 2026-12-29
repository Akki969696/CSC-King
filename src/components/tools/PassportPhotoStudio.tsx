import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Crop,
  Download,
  Eraser,
  Frame,
  Loader2,
  Printer,
  RotateCcw,
  RotateCw,
  Upload,
} from 'lucide-react';
import type { Lang } from '../../data/catalog';
import { downloadDataUrl } from '../../utils/mediaTools';
import {
  compositeCutoutToCanvas,
  runAiPortraitSegmentation,
  type CutoutResult,
} from '../../utils/bgRemover';

interface CropRect {
  /** Normalized [0..1] relative to source image width & height */
  x: number;
  y: number;
  w: number;
  h: number;
}

type CropRatioMode = 'passport' | 'square' | 'free';

const BG_SWATCHES = [
  { hex: '#ffffff', labelMr: 'पांढरा', labelEn: 'White' },
  { hex: '#bae6fd', labelMr: 'आकाशी', labelEn: 'Sky Blue' },
  { hex: '#2563eb', labelMr: 'निळा', labelEn: 'Studio Blue' },
  { hex: '#1e3a8a', labelMr: 'गडद निळा', labelEn: 'Navy' },
  { hex: '#e2e8f0', labelMr: 'करडा', labelEn: 'Light Grey' },
  { hex: '#dc2626', labelMr: 'लाल', labelEn: 'Red' },
];

const BORDER_SWATCHES = [
  { hex: '#000000', labelMr: 'काळा', labelEn: 'Black' },
  { hex: '#1e293b', labelMr: 'गडद राखाडी', labelEn: 'Slate' },
  { hex: '#1d4ed8', labelMr: 'निळा', labelEn: 'Blue' },
  { hex: '#64748b', labelMr: 'फिका करडा', labelEn: 'Grey' },
  { hex: '#ffffff', labelMr: 'पांढरा', labelEn: 'White' },
];

function computeDefaultCrop(imgW: number, imgH: number, ratioMode: CropRatioMode): CropRect {
  if (ratioMode === 'free') {
    return { x: 0.08, y: 0.06, w: 0.84, h: 0.88 };
  }
  const targetRatio = ratioMode === 'passport' ? 35 / 45 : 1;
  const imgRatio = imgW / imgH;

  let w: number;
  let h: number;
  if (imgRatio > targetRatio) {
    h = 0.88;
    w = (h * imgH * targetRatio) / imgW;
  } else {
    w = 0.88;
    h = (w * imgW) / (targetRatio * imgH);
  }
  return {
    x: (1 - w) / 2,
    y: Math.max(0.02, (1 - h) / 2.4),
    w: Math.min(1, w),
    h: Math.min(1, h),
  };
}

function createRotatedImage(img: HTMLImageElement): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const c = document.createElement('canvas');
    c.width = img.naturalHeight;
    c.height = img.naturalWidth;
    const ctx = c.getContext('2d');
    if (!ctx) return reject(new Error('Canvas unavailable'));
    ctx.translate(c.width / 2, c.height / 2);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    const out = new Image();
    out.onload = () => resolve(out);
    out.onerror = () => reject(new Error('Rotation failed'));
    out.src = c.toDataURL('image/png');
  });
}

function cropImageToElement(img: HTMLImageElement, rect: CropRect): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const sx = Math.max(0, Math.round(rect.x * img.naturalWidth));
    const sy = Math.max(0, Math.round(rect.y * img.naturalHeight));
    const sw = Math.max(20, Math.round(rect.w * img.naturalWidth));
    const sh = Math.max(20, Math.round(rect.h * img.naturalHeight));

    const c = document.createElement('canvas');
    c.width = sw;
    c.height = sh;
    const ctx = c.getContext('2d');
    if (!ctx) return reject(new Error('Canvas unavailable'));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, sw, sh);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

    const out = new Image();
    out.onload = () => resolve(out);
    out.onerror = () => reject(new Error('Crop render failed'));
    out.src = c.toDataURL('image/png');
  });
}

export const PassportPhotoStudio: React.FC<{ lang: Lang }> = ({ lang }) => {
  // Original uploaded image & cropped working image
  const [rawImg, setRawImg] = useState<HTMLImageElement | null>(null);
  const [rawPreviewUrl, setRawPreviewUrl] = useState<string>('');
  const [croppedImg, setCroppedImg] = useState<HTMLImageElement | null>(null);

  // Interactive crop state (automatically opens when a photo is uploaded)
  const [isCropping, setIsCropping] = useState(false);
  const [cropRatioMode, setCropRatioMode] = useState<CropRatioMode>('passport');
  const [cropRect, setCropRect] = useState<CropRect>({ x: 0.1, y: 0.05, w: 0.8, h: 0.9 });
  const cropStageRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    mode: 'move' | 'nw' | 'ne' | 'sw' | 'se';
    startClientX: number;
    startClientY: number;
    startRect: CropRect;
    stageW: number;
    stageH: number;
  } | null>(null);

  // 100% Free Browser AI Background Removal state
  const [cutout, setCutout] = useState<CutoutResult | null>(null);
  const [bgRemoved, setBgRemoved] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState('');
  const [bgColor, setBgColor] = useState('#bae6fd');
  const [edgeThreshold, setEdgeThreshold] = useState(0.5);

  // Sheet & photo appearance controls
  const [sheetType, setSheetType] = useState<'4x6' | 'A4'>('4x6');
  const [copies, setCopies] = useState<number>(8);
  const [brightness, setBrightness] = useState(103);
  const [contrast, setContrast] = useState(104);
  const [photoGap, setPhotoGap] = useState(28);

  // Photo Border & Cutting Lines controls
  const [enableBorder, setEnableBorder] = useState(true);
  const [borderWidth, setBorderWidth] = useState(4);
  const [borderColor, setBorderColor] = useState('#000000');
  const [cutLines, setCutLines] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Active photo (cropped if user applied crop, else raw uploaded image)
  const workingImg = croppedImg || rawImg;

  // Composited canvas when AI background removal is active
  const processedSource = useMemo<HTMLCanvasElement | HTMLImageElement | null>(() => {
    if (!workingImg) return null;
    if (bgRemoved && cutout) {
      return compositeCutoutToCanvas(cutout, bgColor, edgeThreshold, 0.22);
    }
    return workingImg;
  }, [workingImg, bgRemoved, cutout, bgColor, edgeThreshold]);

  const handleFile = async (file?: File) => {
    if (!file) return;
    setAiError('');
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read file'));
        reader.readAsDataURL(file);
      });
      const loaded = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Could not decode image'));
        img.src = dataUrl;
      });
      setRawImg(loaded);
      setRawPreviewUrl(dataUrl);
      setCroppedImg(null);
      setCutout(null);
      setBgRemoved(false);
      setCropRatioMode('passport');
      setCropRect(computeDefaultCrop(loaded.naturalWidth, loaded.naturalHeight, 'passport'));
      setIsCropping(true);
    } catch {
      setAiError(lang === 'mr' ? 'योग्य फोटो फाईल निवडा (JPG/PNG).' : 'Please upload a valid JPG or PNG photo.');
    }
  };

  const handleRotateRaw = async () => {
    if (!rawImg) return;
    try {
      const rotated = await createRotatedImage(rawImg);
      setRawImg(rotated);
      setRawPreviewUrl(rotated.src);
      setCroppedImg(null);
      setCutout(null);
      setBgRemoved(false);
      setCropRect(computeDefaultCrop(rotated.naturalWidth, rotated.naturalHeight, cropRatioMode));
    } catch {
      // ignore
    }
  };

  const handleChangeRatio = (mode: CropRatioMode) => {
    setCropRatioMode(mode);
    if (rawImg) {
      setCropRect(computeDefaultCrop(rawImg.naturalWidth, rawImg.naturalHeight, mode));
    }
  };

  const handleApplyCrop = async () => {
    if (!rawImg) return;
    try {
      const cropped = await cropImageToElement(rawImg, cropRect);
      setCroppedImg(cropped);
      // Clear old segmentation since framing changed
      setCutout(null);
      setBgRemoved(false);
      setAiError('');
      setIsCropping(false);
    } catch {
      setAiError(lang === 'mr' ? 'क्रॉप करताना त्रुटी आली.' : 'Could not crop image.');
    }
  };

  const handleResetCrop = () => {
    if (!rawImg) return;
    setCroppedImg(null);
    setCutout(null);
    setBgRemoved(false);
    setCropRect(computeDefaultCrop(rawImg.naturalWidth, rawImg.naturalHeight, cropRatioMode));
  };

  // Interactive Pointer Drag / Resize for Crop Box
  const beginDrag = (e: React.PointerEvent, mode: 'move' | 'nw' | 'ne' | 'sw' | 'se') => {
    e.preventDefault();
    e.stopPropagation();
    const stage = cropStageRef.current;
    if (!stage) return;
    const bounds = stage.getBoundingClientRect();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStateRef.current = {
      mode,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startRect: { ...cropRect },
      stageW: bounds.width,
      stageH: bounds.height,
    };
  };

  const onDragMove = (e: React.PointerEvent) => {
    const drag = dragStateRef.current;
    if (!drag || !rawImg) return;
    const dx = (e.clientX - drag.startClientX) / drag.stageW;
    const dy = (e.clientY - drag.startClientY) / drag.stageH;
    const r = drag.startRect;
    const imgRatio = rawImg.naturalWidth / rawImg.naturalHeight;
    const lockedRatio = cropRatioMode === 'passport' ? 35 / 45 : cropRatioMode === 'square' ? 1 : null;
    const minW = 0.15;
    const minH = 0.15;

    if (drag.mode === 'move') {
      const nx = Math.max(0, Math.min(1 - r.w, r.x + dx));
      const ny = Math.max(0, Math.min(1 - r.h, r.y + dy));
      setCropRect({ ...r, x: nx, y: ny });
      return;
    }

    // Resize from corners
    let nx = r.x;
    let ny = r.y;
    let nw = r.w;
    let nh = r.h;

    if (drag.mode === 'se') {
      nw = Math.max(minW, Math.min(1 - r.x, r.w + dx));
      if (lockedRatio) {
        nh = (nw * imgRatio) / lockedRatio;
        if (r.y + nh > 1) {
          nh = 1 - r.y;
          nw = (nh * lockedRatio) / imgRatio;
        }
      } else {
        nh = Math.max(minH, Math.min(1 - r.y, r.h + dy));
      }
    } else if (drag.mode === 'sw') {
      const maxDx = r.w - minW;
      const clampedDx = Math.max(-r.x, Math.min(maxDx, dx));
      nx = r.x + clampedDx;
      nw = r.w - clampedDx;
      if (lockedRatio) {
        nh = (nw * imgRatio) / lockedRatio;
        if (r.y + nh > 1) {
          nh = 1 - r.y;
          nw = (nh * lockedRatio) / imgRatio;
          nx = r.x + r.w - nw;
        }
      } else {
        nh = Math.max(minH, Math.min(1 - r.y, r.h + dy));
      }
    } else if (drag.mode === 'ne') {
      nw = Math.max(minW, Math.min(1 - r.x, r.w + dx));
      if (lockedRatio) {
        nh = (nw * imgRatio) / lockedRatio;
        ny = r.y + r.h - nh;
        if (ny < 0) {
          ny = 0;
          nh = r.y + r.h;
          nw = (nh * lockedRatio) / imgRatio;
        }
      } else {
        const clampedDy = Math.max(-r.y, Math.min(r.h - minH, dy));
        ny = r.y + clampedDy;
        nh = r.h - clampedDy;
      }
    } else if (drag.mode === 'nw') {
      const clampedDx = Math.max(-r.x, Math.min(r.w - minW, dx));
      nx = r.x + clampedDx;
      nw = r.w - clampedDx;
      if (lockedRatio) {
        nh = (nw * imgRatio) / lockedRatio;
        ny = r.y + r.h - nh;
        if (ny < 0) {
          ny = 0;
          nh = r.y + r.h;
          nw = (nh * lockedRatio) / imgRatio;
          nx = r.x + r.w - nw;
        }
      } else {
        const clampedDy = Math.max(-r.y, Math.min(r.h - minH, dy));
        ny = r.y + clampedDy;
        nh = r.h - clampedDy;
      }
    }

    setCropRect({
      x: Math.max(0, Math.min(1 - minW, nx)),
      y: Math.max(0, Math.min(1 - minH, ny)),
      w: Math.max(minW, Math.min(1, nw)),
      h: Math.max(minH, Math.min(1, nh)),
    });
  };

  const endDrag = () => {
    dragStateRef.current = null;
  };

  // Scale crop size via slider (keeps center)
  const handleCropScaleSlider = (newScalePct: number) => {
    if (!rawImg) return;
    const base = computeDefaultCrop(rawImg.naturalWidth, rawImg.naturalHeight, cropRatioMode);
    const factor = newScalePct / 100;
    const nw = Math.max(0.18, Math.min(1, base.w * factor));
    const nh = Math.max(0.18, Math.min(1, base.h * factor));
    const cx = cropRect.x + cropRect.w / 2;
    const cy = cropRect.y + cropRect.h / 2;
    setCropRect({
      x: Math.max(0, Math.min(1 - nw, cx - nw / 2)),
      y: Math.max(0, Math.min(1 - nh, cy - nh / 2)),
      w: nw,
      h: nh,
    });
  };

  // Run 100% Free Client-Side AI Background Removal
  const handleAiRemoveBackground = async () => {
    if (!workingImg) return;
    setAiError('');
    setAiBusy(true);
    try {
      // If user is currently in crop mode, apply crop first so AI runs on the cropped face
      let targetImg = workingImg;
      if (isCropping && rawImg) {
        targetImg = await cropImageToElement(rawImg, cropRect);
        setCroppedImg(targetImg);
        setIsCropping(false);
      }
      const result = await runAiPortraitSegmentation(targetImg);
      setCutout(result);
      setBgRemoved(true);
    } catch (err) {
      console.error(err);
      setAiError(
        lang === 'mr'
          ? 'AI बॅकग्राउंड काढताना त्रुटी आली. कृपया पुन्हा प्रयत्न करा.'
          : 'AI background removal failed in this browser. Please try again.'
      );
    } finally {
      setAiBusy(false);
    }
  };

  // Render full 300-DPI Print Sheet Canvas (4×6 or A4)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 300 DPI dimensions: 4x6 inch = 1800x1200 (landscape), A4 = 2480x3508 (portrait)
    const W = sheetType === '4x6' ? 1800 : 2480;
    const H = sheetType === '4x6' ? 1200 : 3508;
    canvas.width = W;
    canvas.height = H;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // Standard Indian Passport photo: 35mm x 45mm => at 300 DPI = 413 x 531 px
    const photoW = 413;
    const photoH = 531;
    const gap = photoGap;

    const cols = sheetType === '4x6' ? 4 : 5;
    const startX = Math.max(36, (W - (cols * photoW + (cols - 1) * gap)) / 2);
    const startY = sheetType === '4x6' ? Math.max(36, (H - (2 * photoH + gap)) / 2) : 64;

    for (let i = 0; i < copies; i++) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const x = startX + c * (photoW + gap);
      const y = startY + r * (photoH + gap);
      if (y + photoH > H - 20) break;

      if (processedSource) {
        const srcW = processedSource instanceof HTMLImageElement ? processedSource.naturalWidth : processedSource.width;
        const srcH = processedSource instanceof HTMLImageElement ? processedSource.naturalHeight : processedSource.height;

        ctx.save();
        ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
        const scale = Math.max(photoW / srcW, photoH / srcH);
        const sw = photoW / scale;
        const sh = photoH / scale;
        const sx = (srcW - sw) / 2;
        const sy = (srcH - sh) / 2;
        ctx.drawImage(processedSource, sx, sy, sw, sh, x, y, photoW, photoH);
        ctx.restore();
      } else {
        ctx.fillStyle = '#f1f5f9';
        ctx.fillRect(x, y, photoW, photoH);
      }

      // Inner Photo Border (Solid customizable color & width)
      if (enableBorder && borderWidth > 0) {
        const scaledBorder = borderWidth * 2; // Scale nicely for 300 DPI print sheet
        ctx.save();
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = scaledBorder;
        const inset = scaledBorder / 2;
        ctx.strokeRect(x + inset, y + inset, photoW - scaledBorder, photoH - scaledBorder);
        ctx.restore();
      }

      // Outer Cutting Border Lines (Dashed scissor guide)
      if (cutLines) {
        ctx.save();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 8]);
        ctx.strokeRect(x - 1, y - 1, photoW + 2, photoH + 2);
        ctx.restore();
      }
    }
  }, [
    processedSource,
    sheetType,
    copies,
    brightness,
    contrast,
    photoGap,
    enableBorder,
    borderWidth,
    borderColor,
    cutLines,
  ]);

  const handleDownloadSinglePhoto = () => {
    if (!processedSource) return;
    const c = document.createElement('canvas');
    c.width = 413;
    c.height = 531;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const srcW = processedSource instanceof HTMLImageElement ? processedSource.naturalWidth : processedSource.width;
    const srcH = processedSource instanceof HTMLImageElement ? processedSource.naturalHeight : processedSource.height;
    ctx.fillStyle = bgRemoved ? bgColor : '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
    const scale = Math.max(c.width / srcW, c.height / srcH);
    const sw = c.width / scale;
    const sh = c.height / scale;
    ctx.drawImage(processedSource, (srcW - sw) / 2, (srcH - sh) / 2, sw, sh, 0, 0, c.width, c.height);
    ctx.filter = 'none';

    if (enableBorder && borderWidth > 0) {
      const bw = borderWidth * 2;
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = bw;
      ctx.strokeRect(bw / 2, bw / 2, c.width - bw, c.height - bw);
    }

    downloadDataUrl(c.toDataURL('image/png'), 'passport-photo-35x45mm.png');
  };

  const cropSizePercent = useMemo(() => {
    if (!rawImg) return 100;
    const base = computeDefaultCrop(rawImg.naturalWidth, rawImg.naturalHeight, cropRatioMode);
    return Math.round(Math.min(115, Math.max(25, (cropRect.w / Math.max(0.01, base.w)) * 100)));
  }, [rawImg, cropRect.w, cropRatioMode]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Controls Panel */}
      <div className="lg:col-span-5 space-y-5 no-print">
        {/* 1. Upload & Quick Crop Trigger */}
        <div className="space-y-2.5">
          <label className="block border border-dashed border-slate-300 rounded-xl p-4 text-center cursor-pointer hover:border-blue-600 hover:bg-blue-50/40 transition-colors">
            <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
            <Upload className="w-5 h-5 mx-auto text-blue-700 mb-1.5" />
            <p className="text-sm font-semibold text-slate-900">
              {rawImg
                ? lang === 'mr'
                  ? 'दुसरा फोटो अपलोड करा'
                  : 'Upload Different Photo'
                : lang === 'mr'
                  ? 'पासपोर्ट फोटो अपलोड करा'
                  : 'Upload Portrait Photo'}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {lang === 'mr' ? 'अपलोड केल्यावर लगेच क्रॉप (Crop) पर्याय उघडेल' : 'Crop tool opens automatically after upload'}
            </p>
          </label>

          {rawImg && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setIsCropping((v) => !v)}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                  isCropping
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-800 border-slate-300 hover:border-blue-600'
                }`}
              >
                <Crop className="w-3.5 h-3.5" />
                {isCropping
                  ? lang === 'mr'
                    ? 'शीट प्रीव्ह्यू पहा'
                    : 'View Sheet Preview'
                  : lang === 'mr'
                    ? 'फोटो क्रॉप करा (Crop)'
                    : 'Crop Photo'}
              </button>
              <button
                type="button"
                onClick={handleRotateRaw}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 whitespace-nowrap"
              >
                <RotateCw className="w-3.5 h-3.5" />
                {lang === 'mr' ? '90° फिरवा' : 'Rotate 90°'}
              </button>
            </div>
          )}
        </div>

        {/* 2. 100% Free Browser AI Background Remover */}
        <div className="border-t border-slate-200 pt-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <Eraser className="w-4 h-4 text-blue-700" />
              {lang === 'mr' ? 'AI बॅकग्राउंड रिमूव्हर (१००% मोफत)' : 'AI Background Remover (Free On-Device)'}
            </h4>
            {bgRemoved && (
              <button
                type="button"
                onClick={() => setBgRemoved(false)}
                className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                {lang === 'mr' ? 'मूळ फोटो' : 'Original'}
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={!workingImg || aiBusy}
            onClick={handleAiRemoveBackground}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-600 text-white text-xs sm:text-sm font-bold hover:bg-amber-700 disabled:opacity-50 transition-colors"
          >
            {aiBusy ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {lang === 'mr' ? 'AI बॅकग्राउंड काढत आहे...' : 'Removing Background with AI...'}
              </>
            ) : (
              <>
                <Eraser className="w-4 h-4" />
                {bgRemoved
                  ? lang === 'mr'
                    ? 'AI बॅकग्राउंड पुन्हा काढा'
                    : 'Re-run AI Background Remove'
                  : lang === 'mr'
                    ? 'AI ने बॅकग्राउंड काढा व रंग बदला'
                    : 'Remove Background with AI'}
              </>
            )}
          </button>

          {aiError && <p className="text-xs text-red-600 font-medium">{aiError}</p>}

          {bgRemoved && cutout && (
            <div className="space-y-3 pt-1">
              <div>
                <span className="block text-xs text-slate-600 mb-1.5">
                  {lang === 'mr' ? 'स्टुडिओ बॅकग्राउंड रंग निवडा' : 'Choose Studio Background Color'}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {BG_SWATCHES.map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      title={lang === 'mr' ? sw.labelMr : sw.labelEn}
                      onClick={() => setBgColor(sw.hex)}
                      className={`w-8 h-8 rounded-lg border transition-transform ${
                        bgColor.toLowerCase() === sw.hex
                          ? 'ring-2 ring-blue-700 ring-offset-1 scale-105 border-slate-400'
                          : 'border-slate-300 hover:scale-105'
                      }`}
                      style={{ backgroundColor: sw.hex }}
                      aria-label={lang === 'mr' ? sw.labelMr : sw.labelEn}
                    />
                  ))}
                  <label
                    className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 cursor-pointer"
                    title={lang === 'mr' ? 'इतर रंग निवडा' : 'Custom color'}
                  >
                    <input
                      type="color"
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                      className="w-4 h-4 border-0 p-0 bg-transparent cursor-pointer"
                    />
                    <span>{lang === 'mr' ? 'कस्टम' : 'Custom'}</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="flex justify-between text-xs text-slate-600 mb-1">
                  <span>{lang === 'mr' ? 'कड अचूकता (Edge Refine)' : 'Edge Precision'}</span>
                  <span className="font-mono">{Math.round(edgeThreshold * 100)}%</span>
                </label>
                <input
                  type="range"
                  min={25}
                  max={75}
                  value={Math.round(edgeThreshold * 100)}
                  onChange={(e) => setEdgeThreshold(Number(e.target.value) / 100)}
                  className="w-full"
                />
              </div>
            </div>
          )}
        </div>

        {/* 3. Photo Border & Cut Marks Controls */}
        <div className="border-t border-slate-200 pt-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <Frame className="w-4 h-4 text-slate-700" />
              {lang === 'mr' ? 'फोटो बॉर्डर सेटिंग्ज (Border)' : 'Photo Border Settings'}
            </h4>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={enableBorder}
                onChange={(e) => setEnableBorder(e.target.checked)}
                className="rounded"
              />
              <span>{lang === 'mr' ? 'बॉर्डर चालू' : 'Enable Border'}</span>
            </label>
          </div>

          {enableBorder && (
            <div className="space-y-3">
              <div>
                <label className="flex justify-between text-xs text-slate-600 mb-1">
                  <span>{lang === 'mr' ? 'बॉर्डर जाडी (Thickness)' : 'Border Thickness'}</span>
                  <span className="font-mono">{borderWidth} px</span>
                </label>
                <input
                  type="range"
                  min={1}
                  max={12}
                  value={borderWidth}
                  onChange={(e) => setBorderWidth(Number(e.target.value))}
                  className="w-full"
                />
              </div>

              <div>
                <span className="block text-xs text-slate-600 mb-1.5">
                  {lang === 'mr' ? 'बॉर्डर रंग (Border Color)' : 'Border Color'}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {BORDER_SWATCHES.map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      title={lang === 'mr' ? sw.labelMr : sw.labelEn}
                      onClick={() => setBorderColor(sw.hex)}
                      className={`w-7 h-7 rounded-md border transition-transform ${
                        borderColor.toLowerCase() === sw.hex
                          ? 'ring-2 ring-blue-700 ring-offset-1 scale-105 border-slate-400'
                          : 'border-slate-300 hover:scale-105'
                      }`}
                      style={{ backgroundColor: sw.hex }}
                      aria-label={lang === 'mr' ? sw.labelMr : sw.labelEn}
                    />
                  ))}
                  <label className="inline-flex items-center gap-1 px-2 h-7 rounded-md border border-slate-300 bg-white text-xs text-slate-700 cursor-pointer">
                    <input
                      type="color"
                      value={borderColor}
                      onChange={(e) => setBorderColor(e.target.value)}
                      className="w-4 h-4 border-0 p-0 bg-transparent cursor-pointer"
                    />
                    <span>{lang === 'mr' ? 'रंग' : 'Pick'}</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input type="checkbox" checked={cutLines} onChange={(e) => setCutLines(e.target.checked)} className="rounded" />
            <span>{lang === 'mr' ? 'बाहेरील कात्री कटिंग लाईन्स दाखवा' : 'Show dashed outer cutting guides'}</span>
          </label>
        </div>

        {/* 4. Paper Size, Count & Tone Controls */}
        <div className="border-t border-slate-200 pt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {lang === 'mr' ? 'पेपर साईझ' : 'Paper Size'}
              </label>
              <select
                value={sheetType}
                onChange={(e) => {
                  const v = e.target.value as '4x6' | 'A4';
                  setSheetType(v);
                  setCopies(v === '4x6' ? 8 : 30);
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="4x6">4 × 6 Photo Paper</option>
                <option value="A4">A4 Sheet</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {lang === 'mr' ? 'फोटो संख्या' : 'Photo Count'}
              </label>
              <select
                value={copies}
                onChange={(e) => setCopies(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white"
              >
                <option value={4}>4 Photos</option>
                <option value={6}>6 Photos</option>
                <option value={8}>8 Photos</option>
                <option value={12}>12 Photos</option>
                <option value={15}>15 Photos</option>
                <option value={20}>20 Photos</option>
                <option value={30}>30 Photos</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="flex justify-between text-[11px] text-slate-600 mb-1">
                <span>{lang === 'mr' ? 'प्रकाश' : 'Bright'}</span>
                <span className="font-mono">{brightness}%</span>
              </label>
              <input
                type="range"
                min={80}
                max={130}
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label className="flex justify-between text-[11px] text-slate-600 mb-1">
                <span>{lang === 'mr' ? 'तीव्रता' : 'Contrast'}</span>
                <span className="font-mono">{contrast}%</span>
              </label>
              <input
                type="range"
                min={80}
                max={130}
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label className="flex justify-between text-[11px] text-slate-600 mb-1">
                <span>{lang === 'mr' ? 'अंतर' : 'Gap'}</span>
                <span className="font-mono">{photoGap}px</span>
              </label>
              <input
                type="range"
                min={8}
                max={56}
                value={photoGap}
                onChange={(e) => setPhotoGap(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>
        </div>

        {/* 5. Download & Print Actions */}
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            disabled={!workingImg}
            onClick={() => {
              if (!canvasRef.current) return;
              downloadDataUrl(canvasRef.current.toDataURL('image/jpeg', 0.96), `passport-sheet-${sheetType}.jpg`);
            }}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            {lang === 'mr' ? 'शीट डाउनलोड' : 'Download Sheet'}
          </button>
          <button
            type="button"
            disabled={!workingImg}
            onClick={handleDownloadSinglePhoto}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            {lang === 'mr' ? '१ फोटो' : '1 Photo'}
          </button>
          <button
            type="button"
            disabled={!workingImg}
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            {lang === 'mr' ? 'प्रिंट' : 'Print'}
          </button>
        </div>
      </div>

      {/* Right Stage: Interactive Crop Editor OR Live Print Sheet Canvas */}
      <div className="lg:col-span-7 bg-slate-100 border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-4">
        {isCropping && rawImg ? (
          <div className="space-y-4 no-print">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <h4 className="text-sm font-bold text-slate-950">
                  {lang === 'mr' ? 'फोटो क्रॉप करा (चेहरा मध्यभागी सेट करा)' : 'Crop Portrait (Align Face Inside Frame)'}
                </h4>
                <p className="text-xs text-slate-600">
                  {lang === 'mr' ? 'बॉक्स ओढून हलवा किंवा कोपऱ्यावरून आकार बदला' : 'Drag frame to reposition or pull corners to resize'}
                </p>
              </div>

              <div className="inline-flex p-1 bg-slate-200/80 rounded-lg" role="group" aria-label="Crop ratio">
                {(
                  [
                    { id: 'passport', mr: '35×45 पासपोर्ट', en: '35×45 Passport' },
                    { id: 'square', mr: '35×35 चौकोनी', en: '1:1 Square' },
                    { id: 'free', mr: 'फ्री क्रॉप', en: 'Free' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleChangeRatio(m.id)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      cropRatioMode === m.id ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    {lang === 'mr' ? m.mr : m.en}
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Crop Canvas Area */}
            <div className="flex items-center justify-center bg-slate-900/90 rounded-xl p-4 min-h-[340px] select-none overflow-hidden">
              <div
                ref={cropStageRef}
                onPointerMove={onDragMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                className="relative inline-block max-w-full max-h-[420px] touch-none"
              >
                <img
                  src={rawPreviewUrl}
                  alt="Crop source"
                  draggable={false}
                  className="block max-w-full max-h-[420px] w-auto h-auto pointer-events-none select-none"
                />

                {/* Dimmed outside mask via large box-shadow on the crop frame */}
                <div
                  onPointerDown={(e) => beginDrag(e, 'move')}
                  style={{
                    left: `${cropRect.x * 100}%`,
                    top: `${cropRect.y * 100}%`,
                    width: `${cropRect.w * 100}%`,
                    height: `${cropRect.h * 100}%`,
                    boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.58)',
                  }}
                  className="absolute border-2 border-white cursor-move"
                >
                  {/* Subtle Passport Head/Shoulder Guide */}
                  <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
                    <div className="w-[54%] h-[54%] rounded-full border border-dashed border-white/75 -mt-[8%]" />
                    <div className="w-full border-t border-dashed border-white/40 absolute top-[45%]" />
                  </div>

                  {/* 4 Corner Drag Handles */}
                  <button
                    type="button"
                    aria-label="Resize top left"
                    onPointerDown={(e) => beginDrag(e, 'nw')}
                    className="absolute -top-2 -left-2 w-4 h-4 bg-white border-2 border-blue-700 rounded-sm cursor-nwse-resize"
                  />
                  <button
                    type="button"
                    aria-label="Resize top right"
                    onPointerDown={(e) => beginDrag(e, 'ne')}
                    className="absolute -top-2 -right-2 w-4 h-4 bg-white border-2 border-blue-700 rounded-sm cursor-nesw-resize"
                  />
                  <button
                    type="button"
                    aria-label="Resize bottom left"
                    onPointerDown={(e) => beginDrag(e, 'sw')}
                    className="absolute -bottom-2 -left-2 w-4 h-4 bg-white border-2 border-blue-700 rounded-sm cursor-nesw-resize"
                  />
                  <button
                    type="button"
                    aria-label="Resize bottom right"
                    onPointerDown={(e) => beginDrag(e, 'se')}
                    className="absolute -bottom-2 -right-2 w-4 h-4 bg-white border-2 border-blue-700 rounded-sm cursor-nwse-resize"
                  />
                </div>
              </div>
            </div>

            {/* Crop Zoom Slider + Apply/Cancel */}
            <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-3.5">
              <div className="flex-1 min-w-[160px]">
                <label className="flex justify-between text-xs text-slate-600 mb-1">
                  <span>{lang === 'mr' ? 'क्रॉप फ्रेम आकार' : 'Crop Frame Size'}</span>
                  <span className="font-mono">{cropSizePercent}%</span>
                </label>
                <input
                  type="range"
                  min={30}
                  max={110}
                  value={cropSizePercent}
                  onChange={(e) => handleCropScaleSlider(Number(e.target.value))}
                  className="w-full"
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleResetCrop}
                  className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  {lang === 'mr' ? 'रीसेट' : 'Reset'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsCropping(false)}
                  className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  {lang === 'mr' ? 'रद्द करा' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={handleApplyCrop}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 whitespace-nowrap"
                >
                  <Check className="w-4 h-4" />
                  {lang === 'mr' ? 'क्रॉप लागू करा' : 'Apply Crop'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center flex-1 gap-3">
            <div className="w-full flex items-center justify-between text-xs text-slate-500 no-print">
              <span>
                {lang === 'mr'
                  ? `लाईव्ह प्रिंट शीट प्रीव्ह्यू · ${sheetType} (${copies} फोटो)`
                  : `Live Print Sheet Preview · ${sheetType} (${copies} photos)`}
              </span>
              <span className="font-mono">35 × 45 mm · 300 DPI</span>
            </div>
            <div className="flex-1 w-full flex items-center justify-center overflow-auto py-2">
              <canvas
                ref={canvasRef}
                className="print-sheet max-w-full max-h-[540px] w-auto h-auto bg-white shadow-sm border border-slate-300"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
