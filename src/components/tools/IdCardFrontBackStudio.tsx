import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Camera,
  CheckCircle2,
  Columns2,
  CreditCard,
  Crop,
  Download,
  FileDown,
  FolderOpen,
  ImageDown,
  Loader2,
  Move,
  Printer,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Rows2,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type { Lang } from '../../data/catalog';
import {
  computeIdCardA4Slots,
  decodeUploadedDocument,
  DEFAULT_ENHANCE,
  DEFAULT_ID_A4_OPTIONS,
  detectDocumentCV,
  exportCanvasAsFormat,
  exportIdCardA4Jpg,
  exportIdCardA4Pdf,
  loadImageFromDataUrl,
  renderIdCardA4Canvas,
  SHADOW_LEVEL_STRENGTH,
  warpAndEnhanceDocument,
  type CvDetectionResult,
  type EdgeSensitivity,
  type EnhanceOptions,
  type IdCardA4LayoutOptions,
  type QuadCorners,
  type ShadowLevel,
} from '../../utils/documentScannerCV';
import { downloadBytes, downloadDataUrl } from '../../utils/mediaTools';
import {
  CameraCaptureModal,
  InteractiveBoundaryPreview,
  QuadCropModal,
} from './QuadCropEditor';

interface IdSideState {
  originalDataUrl: string;
  origWidth: number;
  origHeight: number;
  beforeShadowDataUrl: string;
  croppedDataUrl: string;
  outWidth: number;
  outHeight: number;
  corners: QuadCorners;
  autoCorners: QuadCorners;
  rotation: 0 | 90 | 180 | 270;
  cv: CvDetectionResult;
  sensitivity: EdgeSensitivity;
  needsConfirmation: boolean;
  confirmed: boolean;
  fileName: string;
}

interface IdCardFrontBackStudioProps {
  lang: Lang;
  onSendToPvcPrint?: (frontUrl?: string, backUrl?: string) => void;
}

const SENSITIVITY_CYCLE: EdgeSensitivity[] = ['standard', 'high', 'strict'];

const SHADOW_STEPS: { level: ShadowLevel; index: number; mr: string; en: string }[] = [
  { level: 'low', index: 0, mr: 'कमी (Low)', en: 'Low' },
  { level: 'medium', index: 1, mr: 'मध्यम (Medium)', en: 'Medium' },
  { level: 'high', index: 2, mr: 'जास्त (High)', en: 'High' },
];

export const IdCardFrontBackStudio: React.FC<IdCardFrontBackStudioProps> = ({
  lang,
  onSendToPvcPrint,
}) => {
  const [front, setFront] = useState<IdSideState | null>(null);
  const [back, setBack] = useState<IdSideState | null>(null);

  // Shared Smart Shadow Removal settings (applied to both Front & Back immediately)
  const [enhance, setEnhance] = useState<EnhanceOptions>({ ...DEFAULT_ENHANCE });

  // Live A4 Layout Settings + Interactive Drag State
  const [a4Options, setA4Options] = useState<IdCardA4LayoutOptions>({ ...DEFAULT_ID_A4_OPTIONS });
  const [a4PreviewUrl, setA4PreviewUrl] = useState<string>('');
  const [a4PrintUrl, setA4PrintUrl] = useState<string>('');
  const a4StageRef = useRef<HTMLDivElement | null>(null);
  const [draggingCard, setDraggingCard] = useState<{
    side: 'front' | 'back';
    startX: number;
    startY: number;
    initXMm: number;
    initYMm: number;
  } | null>(null);

  // UI & Modal state
  const [busySide, setBusySide] = useState<'front' | 'back' | 'export' | null>(null);
  const [dragTarget, setDragTarget] = useState<'front' | 'back' | null>(null);
  const [cropModalSide, setCropModalSide] = useState<'front' | 'back' | null>(null);
  const [cameraSide, setCameraSide] = useState<'front' | 'back' | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'warn' | 'error'; text: string } | null>(
    null
  );

  // Keep print fallback image synced when not actively dragging
  useEffect(() => {
    let cancelled = false;
    if (!front && !back) {
      setA4PreviewUrl('');
      setA4PrintUrl('');
      return;
    }
    if (draggingCard) return;

    (async () => {
      try {
        const previewCanvas = await renderIdCardA4Canvas(
          front?.croppedDataUrl ?? null,
          back?.croppedDataUrl ?? null,
          { ...a4Options, dpi: 115 }
        );
        if (!cancelled) {
          setA4PreviewUrl(previewCanvas.toDataURL('image/jpeg', 0.92));
        }
      } catch {
        // Ignore transient render failure
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [front?.croppedDataUrl, back?.croppedDataUrl, a4Options, draggingCard]);

  const setSideState = (side: 'front' | 'back', value: IdSideState | null) => {
    if (side === 'front') setFront(value);
    else setBack(value);
  };

  const getSideState = (side: 'front' | 'back'): IdSideState | null =>
    side === 'front' ? front : back;

  const processFileForSide = async (
    side: 'front' | 'back',
    file: File,
    sensitivity: EdgeSensitivity = 'standard'
  ) => {
    setToast(null);
    setBusySide(side);
    try {
      const pages = await decodeUploadedDocument(file, 2);
      if (pages.length === 0) {
        throw new Error(lang === 'mr' ? 'फाईल वाचता आली नाही.' : 'Could not decode uploaded file.');
      }

      const buildSide = async (
        page: { dataUrl: string; width: number; height: number },
        fName: string
      ): Promise<IdSideState> => {
        const img = await loadImageFromDataUrl(page.dataUrl);
        const cv = detectDocumentCV(img, sensitivity);
        const warped = warpAndEnhanceDocument(img, cv.corners, 0, enhance);
        const lowConf = cv.confidence < 66 || cv.hasMultipleLocal;
        return {
          originalDataUrl: page.dataUrl,
          origWidth: page.width,
          origHeight: page.height,
          beforeShadowDataUrl: warped.beforeShadowDataUrl,
          croppedDataUrl: warped.dataUrl,
          outWidth: warped.width,
          outHeight: warped.height,
          corners: cv.corners,
          autoCorners: cv.corners,
          rotation: 0,
          cv,
          sensitivity,
          needsConfirmation: lowConf,
          confirmed: !lowConf,
          fileName: fName,
        };
      };

      const firstSide = await buildSide(pages[0], file.name);
      setSideState(side, firstSide);

      // If a 2-page PDF is dropped into Front and Back is empty, auto-populate Back with Page 2
      if (side === 'front' && pages.length >= 2 && !back) {
        const secondSide = await buildSide(pages[1], `${file.name} (Page 2)`);
        setBack(secondSide);
      }

      if (firstSide.needsConfirmation) {
        setToast({
          type: 'warn',
          text:
            lang === 'mr'
              ? `कडेची अचूकता ${firstSide.cv.confidence}% आहे — कृपया खालील 4 कोपरे (TL, TR, BR, BL) ओढून तपासा.`
              : `Edge confidence is ${firstSide.cv.confidence}% — please adjust the 4 corners before exporting.`,
        });
      } else {
        setToast({
          type: 'success',
          text:
            lang === 'mr'
              ? `${side === 'front' ? 'पुढील (Front)' : 'मागील (Back)'} ओळखपत्राच्या ४ कडा अचूक ओळखून सरळ क्रॉप झाले (${firstSide.cv.confidence}%).`
              : `${side === 'front' ? 'Front' : 'Back'} ID card edges detected & perspective-corrected (${firstSide.cv.confidence}%).`,
        });
      }
    } catch (err) {
      setToast({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : lang === 'mr'
              ? 'ओळखपत्र अपलोड करताना त्रुटी आली.'
              : 'Failed to process ID card image.',
      });
    } finally {
      setBusySide(null);
    }
  };

  const rewarpSide = async (
    side: 'front' | 'back',
    nextCorners: QuadCorners,
    nextRotation: 0 | 90 | 180 | 270,
    nextEnhance: EnhanceOptions,
    markConfirmed = true
  ) => {
    const current = getSideState(side);
    if (!current) return;
    try {
      const img = await loadImageFromDataUrl(current.originalDataUrl);
      const warped = warpAndEnhanceDocument(img, nextCorners, nextRotation, nextEnhance);
      const updated: IdSideState = {
        ...current,
        corners: nextCorners,
        rotation: nextRotation,
        beforeShadowDataUrl: warped.beforeShadowDataUrl,
        croppedDataUrl: warped.dataUrl,
        outWidth: warped.width,
        outHeight: warped.height,
        confirmed: markConfirmed ? true : current.confirmed,
        needsConfirmation: markConfirmed ? false : current.needsConfirmation,
      };
      setSideState(side, updated);
    } catch {
      // Ignore transient error
    }
  };

  const handleAutoOrRedetect = async (side: 'front' | 'back', cycleNextSensitivity: boolean) => {
    const current = getSideState(side);
    if (!current) return;
    setBusySide(side);
    try {
      const nextSens: EdgeSensitivity = cycleNextSensitivity
        ? SENSITIVITY_CYCLE[
            (SENSITIVITY_CYCLE.indexOf(current.sensitivity) + 1) % SENSITIVITY_CYCLE.length
          ]
        : 'standard';

      const img = await loadImageFromDataUrl(current.originalDataUrl);
      const cv = detectDocumentCV(img, nextSens);
      const warped = warpAndEnhanceDocument(img, cv.corners, current.rotation, enhance);
      const lowConf = cv.confidence < 66 || cv.hasMultipleLocal;

      setSideState(side, {
        ...current,
        corners: cv.corners,
        autoCorners: cv.corners,
        cv,
        sensitivity: nextSens,
        beforeShadowDataUrl: warped.beforeShadowDataUrl,
        croppedDataUrl: warped.dataUrl,
        outWidth: warped.width,
        outHeight: warped.height,
        needsConfirmation: lowConf,
        confirmed: !lowConf,
      });

      setToast({
        type: lowConf ? 'warn' : 'success',
        text:
          lang === 'mr'
            ? `${cycleNextSensitivity ? 'पुन्हा शोध (Re-detect)' : 'ऑटो डिटेक्ट'} पूर्ण (${nextSens.toUpperCase()} · ${cv.confidence}%).`
            : `${cycleNextSensitivity ? 'Re-detect' : 'Auto Detect'} completed (${nextSens.toUpperCase()} · ${cv.confidence}% confidence).`,
      });
    } finally {
      setBusySide(null);
    }
  };

  const applySharedEnhance = async (nextEnhance: EnhanceOptions) => {
    setEnhance(nextEnhance);
    const tasks: Promise<void>[] = [];
    if (front) {
      tasks.push(
        loadImageFromDataUrl(front.originalDataUrl).then((img) => {
          const warped = warpAndEnhanceDocument(img, front.corners, front.rotation, nextEnhance);
          setFront((prev) =>
            prev
              ? {
                  ...prev,
                  beforeShadowDataUrl: warped.beforeShadowDataUrl,
                  croppedDataUrl: warped.dataUrl,
                  outWidth: warped.width,
                  outHeight: warped.height,
                }
              : null
          );
        })
      );
    }
    if (back) {
      tasks.push(
        loadImageFromDataUrl(back.originalDataUrl).then((img) => {
          const warped = warpAndEnhanceDocument(img, back.corners, back.rotation, nextEnhance);
          setBack((prev) =>
            prev
              ? {
                  ...prev,
                  beforeShadowDataUrl: warped.beforeShadowDataUrl,
                  croppedDataUrl: warped.dataUrl,
                  outWidth: warped.width,
                  outHeight: warped.height,
                }
              : null
          );
        })
      );
    }
    await Promise.all(tasks);
  };

  const handleResetShadow = () => {
    applySharedEnhance({ ...DEFAULT_ENHANCE });
    setToast({
      type: 'success',
      text:
        lang === 'mr'
          ? 'सावली काढण्याची सेटिंग्ज मूळ स्थितीवर (Reset) आली.'
          : 'Shadow Removal settings reset to defaults.',
    });
  };

  const handleSwapSides = () => {
    const f = front;
    const b = back;
    setFront(b);
    setBack(f);
    setToast({
      type: 'success',
      text:
        lang === 'mr'
          ? 'Front आणि Back बाजूंची अदलाबदल झाली.'
          : 'Swapped Front and Back ID card sides.',
    });
  };

  const ensureConfirmedBeforeExport = (): boolean => {
    if (front && front.needsConfirmation && !front.confirmed) {
      setCropModalSide('front');
      setToast({
        type: 'warn',
        text:
          lang === 'mr'
            ? 'पुढील बाजूची (Front) अचूकता कमी आहे — कृपया आधी ४ कोपरे तपासून लागू करा.'
            : 'Front card has low edge confidence — please confirm the 4 corners first.',
      });
      return false;
    }
    if (back && back.needsConfirmation && !back.confirmed) {
      setCropModalSide('back');
      setToast({
        type: 'warn',
        text:
          lang === 'mr'
            ? 'मागील बाजूची (Back) अचूकता कमी आहे — कृपया आधी ४ कोपरे तपासून लागू करा.'
            : 'Back card has low edge confidence — please confirm the 4 corners first.',
      });
      return false;
    }
    return true;
  };

  const handleDownloadA4Pdf = async () => {
    if (!front && !back) return;
    if (!ensureConfirmedBeforeExport()) return;
    setBusySide('export');
    try {
      const pdfBytes = await exportIdCardA4Pdf(
        front?.croppedDataUrl ?? null,
        back?.croppedDataUrl ?? null,
        a4Options
      );
      downloadBytes(pdfBytes, `id-card-front-back-a4-${Date.now()}.pdf`);
      setToast({
        type: 'success',
        text:
          lang === 'mr'
            ? 'हाय-क्वालिटी A4 PDF (300 DPI) यशस्वीरित्या डाउनलोड झाली!'
            : 'Downloaded print-ready 300 DPI A4 PDF!',
      });
    } finally {
      setBusySide(null);
    }
  };

  const handleDownloadA4Jpg = async () => {
    if (!front && !back) return;
    if (!ensureConfirmedBeforeExport()) return;
    setBusySide('export');
    try {
      const jpgUrl = await exportIdCardA4Jpg(
        front?.croppedDataUrl ?? null,
        back?.croppedDataUrl ?? null,
        a4Options
      );
      downloadDataUrl(jpgUrl, `id-card-front-back-a4-${Date.now()}.jpg`);
      setToast({
        type: 'success',
        text:
          lang === 'mr'
            ? 'हाय-क्वालिटी A4 JPG (300 DPI) यशस्वीरित्या डाउनलोड झाली!'
            : 'Downloaded print-ready 300 DPI A4 JPG!',
      });
    } finally {
      setBusySide(null);
    }
  };

  const handlePrintDirectly = async () => {
    if (!front && !back) return;
    if (!ensureConfirmedBeforeExport()) return;
    setBusySide('export');
    try {
      const highResJpg = await exportIdCardA4Jpg(
        front?.croppedDataUrl ?? null,
        back?.croppedDataUrl ?? null,
        a4Options
      );
      setA4PrintUrl(highResJpg);
      // Wait two animation frames so the hidden print-only image finishes painting before printing
      requestAnimationFrame(() => {
        setTimeout(() => {
          window.print();
        }, 120);
      });
    } finally {
      setBusySide(null);
    }
  };

  const handleDownloadSingleCard = async (side: 'front' | 'back', format: 'jpg' | 'png') => {
    const item = getSideState(side);
    if (!item) return;
    const url = await exportCanvasAsFormat(item.croppedDataUrl, format);
    downloadDataUrl(url, `id-card-${side}-cropped.${format}`);
  };

  const renderCardUploadPanel = (side: 'front' | 'back') => {
    const state = getSideState(side);
    const isFront = side === 'front';
    const isBusy = busySide === side;
    const labelMr = isFront ? 'ID CARD FRONT · पुढील बाजू' : 'ID CARD BACK · मागील बाजू';
    const labelEn = isFront ? 'ID CARD FRONT SIDE' : 'ID CARD BACK SIDE';

    return (
      <div className="bg-white/95 border border-[#C7DBFF] rounded-2xl p-4 sm:p-5 flex flex-col gap-4 shadow-xs">
        {/* Card Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EEF4FF]">
          <div>
            <p className="text-xs font-mono font-bold tracking-wide text-[#0A3282]">
              {lang === 'mr' ? labelMr : labelEn}
            </p>
            {state && (
              <p className="text-[11px] text-[#334563] mt-0.5 flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono font-bold ${
                    state.cv.confidence >= 66
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}
                >
                  {state.cv.confidence}%
                </span>
                <span>·</span>
                <span className="font-mono">
                  {state.outWidth}×{state.outHeight}px
                </span>
                {Math.abs(state.cv.tiltAngleDeg) >= 2 && (
                  <>
                    <span>·</span>
                    <span>
                      {lang === 'mr'
                        ? `तिरकेपणा ${state.cv.tiltAngleDeg}° सरळ`
                        : `Tilt ${state.cv.tiltAngleDeg}° corrected`}
                    </span>
                  </>
                )}
              </p>
            )}
          </div>
          {state && (
            <button
              type="button"
              onClick={() => setSideState(side, null)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {lang === 'mr' ? 'हटवा' : 'Remove'}
            </button>
          )}
        </div>

        {/* Upload Dropzone when empty */}
        {!state ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragTarget(side);
            }}
            onDragLeave={() => setDragTarget(null)}
            onDrop={(e) => {
              e.preventDefault();
              setDragTarget(null);
              const f = e.dataTransfer.files?.[0];
              if (f) processFileForSide(side, f);
            }}
            className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors space-y-4 ${
              dragTarget === side
                ? 'border-[#0A3282] bg-[#EEF4FF]/80'
                : 'border-[#E0A314]/60 bg-[#EEF4FF]/25 hover:border-[#0A3282]/60'
            }`}
          >
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#0A3282] text-[#EEF4FF] flex items-center justify-center shadow-sm">
              {isBusy ? <Loader2 className="w-6 h-6 animate-spin" /> : <CreditCard className="w-6 h-6" />}
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#061A40]">
                {isFront
                  ? lang === 'mr'
                    ? 'ओळखपत्राची पुढील बाजू (Front) अपलोड करा'
                    : 'Upload or Capture ID Card Front'
                  : lang === 'mr'
                    ? 'ओळखपत्राची मागील बाजू (Back) अपलोड करा'
                    : 'Upload or Capture ID Card Back'}
              </p>
              <p className="text-xs text-[#334563]">
                {lang === 'mr'
                  ? 'आधार, पॅन, मतदार ओळखपत्र किंवा ड्रायव्हिंग लायसन्स (JPG, PNG, WEBP, PDF)'
                  : 'Aadhaar, PAN, Voter ID or Driving Licence (JPG, PNG, WEBP, PDF)'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <label className="glass-spotlight glass-spotlight-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer">
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                  className="hidden"
                  disabled={isBusy}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) processFileForSide(side, f);
                  }}
                />
                <FolderOpen className="w-3.5 h-3.5" />
                <span>{lang === 'mr' ? 'फाईल निवडा' : 'Upload Image'}</span>
              </label>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => setCameraSide(side)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E0A314]/70 bg-white text-[#061A40] text-xs font-bold hover:bg-[#EEF4FF]/60 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-[#0A3282]" />
                <span>{lang === 'mr' ? 'कॅमेरा कॅप्चर' : 'Camera Capture'}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            {/* Low-Confidence Guard Banner */}
            {state.needsConfirmation && !state.confirmed && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 space-y-2">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    {lang === 'mr'
                      ? 'कमी कॉन्ट्रास्टमुळे कडांची अचूकता कमी आहे — कृपया चुकीचा क्रॉप टाळण्यासाठी खालील ४ कोपरे (TL, TR, BR, BL) ओढून बसवा किंवा झूम एडिटर वापरा.'
                      : 'Low edge detection confidence — please drag the 4 corners below or open the Zoom Editor before finalizing.'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setCropModalSide(side)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-700 text-white font-semibold hover:bg-amber-800 cursor-pointer"
                  >
                    <Crop className="w-3.5 h-3.5" />
                    {lang === 'mr' ? 'झूम करून ४ कोपरे सुधारा' : 'Zoom & Adjust 4 Corners'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSideState(side, { ...state, confirmed: true, needsConfirmation: false })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-amber-400 bg-white text-amber-900 font-semibold hover:bg-amber-100 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {lang === 'mr' ? 'कोपरे अचूक आहेत' : 'Confirm Boundaries'}
                  </button>
                </div>
              </div>
            )}

            {/* Live Dual Preview: Original + Interactive 4-Corner Boundary AND Corrected Crop */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-[#0A1931]/95 rounded-xl p-2.5 flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#DCE8FF]">
                  <span>
                    {lang === 'mr' ? 'मूळ फोटो + ४ कोपरे (ओढा)' : 'Original + 4-Corner Boundary'}
                  </span>
                  <span className="font-mono text-[10px] text-[#E0A314]">
                    {state.cv.methodUsed}
                  </span>
                </div>
                <div className="flex-1 flex items-center justify-center min-h-[155px]">
                  <InteractiveBoundaryPreview
                    imageUrl={state.originalDataUrl}
                    corners={state.corners}
                    confidence={state.cv.confidence}
                    maxHeightClass="max-h-44"
                    onChangeCorners={(nextC) =>
                      setSideState(side, { ...state, corners: nextC })
                    }
                    onCommitCorners={(nextC) =>
                      rewarpSide(side, nextC, state.rotation, enhance, true)
                    }
                  />
                </div>
              </div>

              <div className="bg-[#EEF4FF]/45 border border-[#C7DBFF] rounded-xl p-2.5 flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#0A3282]">
                  <span>
                    {lang === 'mr' ? 'सरळ केलेले क्रॉप (Corrected)' : 'Corrected Perspective Crop'}
                  </span>
                  <span className="font-mono text-[10px] text-[#334563]">
                    {enhance.shadowRemovalEnabled
                      ? lang === 'mr'
                        ? 'सावली काढली'
                        : `Shadow: ${enhance.shadowLevel}`
                      : lang === 'mr'
                        ? 'मूळ प्रकाश'
                        : 'Raw light'}
                  </span>
                </div>
                <div className="flex-1 flex items-center justify-center min-h-[155px] bg-white rounded-lg border border-[#CBD8EE]/70 p-2">
                  <img
                    src={state.croppedDataUrl}
                    alt={`${labelEn} corrected`}
                    className="max-h-44 w-auto max-w-full object-contain rounded shadow-xs"
                  />
                </div>
              </div>
            </div>

            {/* Smart Edge Detection & Card Actions Toolbar */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleAutoOrRedetect(side, false)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0A3282] text-[#EEF4FF] text-xs font-semibold hover:bg-[#061A40] cursor-pointer"
              >
                <ScanLine className="w-3.5 h-3.5" />
                {lang === 'mr' ? 'Auto Detect' : 'Auto Detect'}
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleAutoOrRedetect(side, true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E0A314] bg-[#EEF4FF]/60 text-[#061A40] text-xs font-semibold hover:bg-[#DCE8FF] cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                {lang === 'mr' ? 'Re-detect' : 'Re-detect'}
              </button>

              <button
                type="button"
                onClick={() => setCropModalSide(side)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD8EE] bg-white text-[#0A1931] text-xs font-semibold hover:border-[#0A3282] cursor-pointer"
              >
                <Crop className="w-3.5 h-3.5 text-[#0A3282]" />
                {lang === 'mr' ? 'झूम क्रॉप' : 'Zoom 4-Corner'}
              </button>

              <button
                type="button"
                onClick={() =>
                  rewarpSide(
                    side,
                    state.corners,
                    (((state.rotation + 90) % 360) as 0 | 90 | 180 | 270),
                    enhance,
                    false
                  )
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD8EE] bg-white text-[#0A1931] text-xs font-semibold hover:bg-[#EEF4FF]/50 cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5 text-[#0A3282]" />
                {lang === 'mr' ? 'फिरवा 90°' : 'Rotate 90°'}
              </button>

              <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD8EE] bg-white text-[#0A1931] text-xs font-semibold hover:bg-[#EEF4FF]/50 cursor-pointer">
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) processFileForSide(side, f);
                  }}
                />
                <Upload className="w-3.5 h-3.5 text-[#0A3282]" />
                {lang === 'mr' ? 'बदला' : 'Replace'}
              </label>

              <button
                type="button"
                onClick={() => handleDownloadSingleCard(side, 'jpg')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD8EE] bg-white text-[#0A1931] text-xs font-semibold hover:bg-[#EEF4FF]/50 ml-auto cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#0A3282]" />
                JPG
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  const shadowLevelIndex =
    SHADOW_STEPS.find((s) => s.level === enhance.shadowLevel)?.index ?? 1;

  return (
    <div className="space-y-6">
      {/* Top Privacy & Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#EEF4FF]/65 border border-[#C7DBFF]">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[#0A3282] shrink-0 mt-0.5" />
          <div>
            <p className="text-xs sm:text-sm font-bold text-[#061A40]">
              {lang === 'mr'
                ? 'ID Card Front & Back — १००% लोकल ब्राउझर प्रोसेसिंग (पूर्णपणे सुरक्षित)'
                : 'ID Card Front & Back — 100% Local Browser Processing (Zero Server Upload)'}
            </p>
            <p className="text-[11px] sm:text-xs text-[#334563]">
              {lang === 'mr'
                ? 'पुढील व मागील ओळखपत्र अपलोड करा — ऑटो-क्रॉप, सावली काढणे आणि एकाच पांढऱ्या A4 पानावर प्रिंट-रेडी लेआउट मिळवा.'
                : 'Upload Front & Back of Aadhaar, PAN, Voter ID or DL for auto corner detection, shadow removal, and print-ready A4 layout.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(front || back) && (
            <>
              <button
                type="button"
                onClick={handleSwapSides}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E0A314] bg-white text-xs font-bold text-[#061A40] hover:bg-[#EEF4FF] cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-[#0A3282]" />
                {lang === 'mr' ? 'Front ↔ Back बदला' : 'Swap Front ↔ Back'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setFront(null);
                  setBack(null);
                  setToast(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-red-200 bg-red-50 text-xs font-bold text-red-700 hover:bg-red-100 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {lang === 'mr' ? 'सर्व हटवा' : 'Clear All'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Status Toast */}
      {toast && (
        <div
          className={`no-print px-4 py-3 rounded-xl border text-xs sm:text-sm font-medium flex items-center justify-between gap-3 ${
            toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : toast.type === 'warn'
                ? 'bg-amber-50 border-amber-300 text-amber-950'
                : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-xs underline opacity-75 hover:opacity-100 shrink-0 cursor-pointer"
          >
            {lang === 'mr' ? 'बंद करा' : 'Dismiss'}
          </button>
        </div>
      )}

      {/* STEP 1: Separate Front & Back Upload + Smart Edge Detection Panels */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-2 gap-5">
        {renderCardUploadPanel('front')}
        {renderCardUploadPanel('back')}
      </div>

      {/* STEP 2: SMART SHADOW REMOVAL PANEL (ON/OFF + Low/Medium/High + Reset + Before/After Preview) */}
      {(front || back) && (
        <section className="no-print bg-white/95 border border-[#C7DBFF] rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EEF4FF]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#EEF4FF] text-[#0A3282] flex items-center justify-center">
                <Sun className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-[#061A40]">
                  {lang === 'mr'
                    ? 'स्मार्ट सावली काढणे (Smart Shadow Removal)'
                    : 'Smart Shadow Removal & Lighting Cleanup'}
                </h3>
                <p className="text-[11px] sm:text-xs text-[#334563]">
                  {lang === 'mr'
                    ? 'फोटो, सही, शिक्का व फिकट मजकूर सुरक्षित ठेवून असमान सावली दूर करते.'
                    : 'Removes uneven shadows and brightens card background while preserving photo, signature, stamps and light text.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  applySharedEnhance({
                    ...enhance,
                    shadowRemovalEnabled: !enhance.shadowRemovalEnabled,
                  })
                }
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  enhance.shadowRemovalEnabled
                    ? 'bg-[#0A3282] text-[#EEF4FF] border-[#0A3282]'
                    : 'bg-white text-[#334563] border-[#CBD8EE]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {enhance.shadowRemovalEnabled
                  ? lang === 'mr'
                    ? 'Shadow Removal: ON'
                    : 'Shadow Removal: ON'
                  : lang === 'mr'
                    ? 'Shadow Removal: OFF'
                    : 'Shadow Removal: OFF'}
              </button>

              <button
                type="button"
                onClick={handleResetShadow}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#CBD8EE] bg-white text-xs font-semibold text-[#0A1931] hover:bg-[#EEF4FF]/60 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#0A3282]" />
                {lang === 'mr' ? 'रीसेट' : 'Reset'}
              </button>
            </div>
          </div>

          {/* Low / Medium / High Slider + Buttons */}
          {enhance.shadowRemovalEnabled && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center bg-[#EEF4FF]/35 rounded-xl p-3.5 border border-[#C7DBFF]/80">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-[#061A40]">
                  <span>{lang === 'mr' ? 'सावली तीव्रता (Level)' : 'Shadow Removal Strength'}</span>
                  <span className="font-mono text-[#0A3282] uppercase">{enhance.shadowLevel}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={1}
                  value={shadowLevelIndex}
                  onChange={(e) => {
                    const step = SHADOW_STEPS[Number(e.target.value)] || SHADOW_STEPS[1];
                    applySharedEnhance({
                      ...enhance,
                      shadowRemovalEnabled: true,
                      shadowLevel: step.level,
                      shadowReduction: SHADOW_LEVEL_STRENGTH[step.level],
                    });
                  }}
                  className="w-full"
                />
                <div className="grid grid-cols-3 gap-1.5">
                  {SHADOW_STEPS.map((s) => (
                    <button
                      key={s.level}
                      type="button"
                      onClick={() =>
                        applySharedEnhance({
                          ...enhance,
                          shadowRemovalEnabled: true,
                          shadowLevel: s.level,
                          shadowReduction: SHADOW_LEVEL_STRENGTH[s.level],
                        })
                      }
                      className={`py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        enhance.shadowLevel === s.level
                          ? 'bg-[#0A3282] text-[#EEF4FF] border-[#0A3282]'
                          : 'bg-white text-[#061A40] border-[#C7DBFF] hover:bg-[#EEF4FF]'
                      }`}
                    >
                      {lang === 'mr' ? s.mr : s.en}
                    </button>
                  ))}
                </div>
              </div>

              {/* Before vs After Shadow Removal Preview Strip */}
              <div className="grid grid-cols-2 gap-2.5">
                {(() => {
                  const sample = front || back;
                  if (!sample) return null;
                  return (
                    <>
                      <div className="space-y-1 text-center">
                        <span className="text-[11px] font-bold text-[#334563]">
                          {lang === 'mr' ? 'आधी (Before Shadow Fix)' : 'Before Shadow Removal'}
                        </span>
                        <div className="bg-white border border-[#CBD8EE] rounded-lg p-1.5 flex items-center justify-center h-28">
                          <img
                            src={sample.beforeShadowDataUrl}
                            alt="Before shadow removal"
                            className="max-h-full w-auto max-w-full object-contain rounded"
                          />
                        </div>
                      </div>
                      <div className="space-y-1 text-center">
                        <span className="text-[11px] font-bold text-emerald-700">
                          {lang === 'mr' ? 'नंतर (After Shadow Fix)' : 'After Shadow Removal'}
                        </span>
                        <div className="bg-white border border-emerald-300 rounded-lg p-1.5 flex items-center justify-center h-28">
                          <img
                            src={sample.croppedDataUrl}
                            alt="After shadow removal"
                            className="max-h-full w-auto max-w-full object-contain rounded"
                          />
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          )}
        </section>
      )}

      {/* STEP 3: SIDE-BY-SIDE FRONT & BACK + LIVE A4 LAYOUT STUDIO */}
      {(front || back) && (
        <section className="no-print bg-white/95 border border-[#C7DBFF] rounded-2xl p-4 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EEF4FF]">
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#061A40]">
                {lang === 'mr'
                  ? 'A4 पेज लेआउट प्रिव्ह्यू व डाउनलोड (White Background)'
                  : 'Final A4 Page Layout Studio & Print Export'}
              </h3>
              <p className="text-xs text-[#334563]">
                {lang === 'mr'
                  ? 'पुढील व मागील दोन्ही ओळखपत्रे एकाच पांढऱ्या A4 पानावर अचूक आकारात बसवा — प्रत्येक बदल तात्काळ प्रिव्ह्यूमध्ये दिसेल.'
                  : 'Place Front & Back cleanly on a single pure-white A4 sheet with live spacing, margin and size controls.'}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#EEF4FF] text-[#0A3282] text-xs font-mono font-bold">
              A4 · 210 × 297 mm · 300 DPI
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Controls Column */}
            <div className="lg:col-span-5 space-y-4">
              {/* Front & Back Orientation */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#061A40]">
                  {lang === 'mr' ? 'लेआउट दिशा (Orientation)' : 'Card Arrangement Layout'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setA4Options((o) => ({
                        ...o,
                        orientation: 'vertical',
                        frontOffset: { xMm: 0, yMm: 0 },
                        backOffset: { xMm: 0, yMm: 0 },
                      }))
                    }
                    className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      a4Options.orientation === 'vertical'
                        ? 'bg-[#0A3282] text-[#EEF4FF] border-[#0A3282]'
                        : 'bg-white text-[#061A40] border-[#C7DBFF] hover:bg-[#EEF4FF]/60'
                    }`}
                  >
                    <Rows2 className="w-4 h-4" />
                    {lang === 'mr' ? 'उभा (Vertical)' : 'Vertical Stack'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setA4Options((o) => ({
                        ...o,
                        orientation: 'horizontal',
                        frontOffset: { xMm: 0, yMm: 0 },
                        backOffset: { xMm: 0, yMm: 0 },
                      }))
                    }
                    className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      a4Options.orientation === 'horizontal'
                        ? 'bg-[#0A3282] text-[#EEF4FF] border-[#0A3282]'
                        : 'bg-white text-[#061A40] border-[#C7DBFF] hover:bg-[#EEF4FF]/60'
                    }`}
                  >
                    <Columns2 className="w-4 h-4" />
                    {lang === 'mr' ? 'आडवा (Horizontal)' : 'Horizontal Side-by-Side'}
                  </button>
                </div>
              </div>

              {/* Card Output Size */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#061A40]">
                  {lang === 'mr' ? 'कार्ड आउटपुट आकार (Card Size)' : 'Output Card Size'}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      {
                        id: 'iso-id',
                        mr: 'ID Card (85.6×54)',
                        en: 'ID Size (85.6×54mm)',
                      },
                      {
                        id: 'large-id',
                        mr: 'मोठा (110×69)',
                        en: 'Large (110×69mm)',
                      },
                      {
                        id: 'auto-fit',
                        mr: 'A4 Auto Fit',
                        en: 'A4 Auto Fit',
                      },
                    ] as const
                  ).map((sz) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => setA4Options((o) => ({ ...o, sizeMode: sz.id }))}
                      className={`px-2 py-2 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                        a4Options.sizeMode === sz.id
                          ? 'bg-[#0A3282] text-[#EEF4FF] border-[#0A3282]'
                          : 'bg-white text-[#061A40] border-[#C7DBFF] hover:bg-[#EEF4FF]/60'
                      }`}
                    >
                      {lang === 'mr' ? sz.mr : sz.en}
                    </button>
                  ))}
                </div>
              </div>

              {/* Spacing & Margins Sliders */}
              <div className="p-3.5 rounded-xl bg-[#EEF4FF]/40 border border-[#C7DBFF] space-y-3">
                <label className="block space-y-1">
                  <span className="flex justify-between text-xs font-semibold text-[#061A40]">
                    <span>{lang === 'mr' ? 'दोन कार्डमधील अंतर (Spacing)' : 'Card Spacing'}</span>
                    <span className="font-mono font-bold text-[#0A3282]">
                      {a4Options.spacingMm} mm
                    </span>
                  </span>
                  <input
                    type="range"
                    min={4}
                    max={40}
                    value={a4Options.spacingMm}
                    onChange={(e) =>
                      setA4Options((o) => ({ ...o, spacingMm: Number(e.target.value) }))
                    }
                    className="w-full"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="flex justify-between text-xs font-semibold text-[#061A40]">
                    <span>{lang === 'mr' ? 'पानाची मार्जिन (Page Margins)' : 'Page Margins'}</span>
                    <span className="font-mono font-bold text-[#0A3282]">
                      {a4Options.marginMm} mm
                    </span>
                  </span>
                  <input
                    type="range"
                    min={8}
                    max={30}
                    value={a4Options.marginMm}
                    onChange={(e) =>
                      setA4Options((o) => ({ ...o, marginMm: Number(e.target.value) }))
                    }
                    className="w-full"
                  />
                </label>

                <label className="flex items-center justify-between gap-2 pt-1 cursor-pointer">
                  <span className="text-xs font-semibold text-[#061A40]">
                    {lang === 'mr' ? 'कापण्यासाठी मार्गदर्शक रेषा (Cut Guides)' : 'Show Subtle Cut Guides'}
                  </span>
                  <input
                    type="checkbox"
                    checked={a4Options.showCutGuides}
                    onChange={(e) =>
                      setA4Options((o) => ({ ...o, showCutGuides: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#0A3282]"
                  />
                </label>
              </div>

              {/* Primary Export & Print Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={busySide === 'export'}
                  onClick={handleDownloadA4Pdf}
                  className="glass-spotlight glass-spotlight-primary flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs sm:text-sm font-bold cursor-pointer"
                >
                  {busySide === 'export' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FileDown className="w-4 h-4" />
                  )}
                  <span>{lang === 'mr' ? 'A4 PDF डाउनलोड' : 'Download A4 PDF'}</span>
                </button>

                <button
                  type="button"
                  disabled={busySide === 'export'}
                  onClick={handleDownloadA4Jpg}
                  className="glass-spotlight glass-spotlight-amber flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs sm:text-sm font-bold cursor-pointer"
                >
                  <ImageDown className="w-4 h-4" />
                  <span>{lang === 'mr' ? 'A4 JPG डाउनलोड' : 'Download A4 JPG'}</span>
                </button>

                <button
                  type="button"
                  disabled={busySide === 'export'}
                  onClick={handlePrintDirectly}
                  className="sm:col-span-2 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-[#0A3282] bg-white text-[#0A3282] hover:bg-[#EEF4FF] text-xs sm:text-sm font-extrabold cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>{lang === 'mr' ? 'थेट A4 प्रिंट काढा (Print Directly)' : 'Print A4 Sheet Directly'}</span>
                </button>

                {onSendToPvcPrint && (
                  <button
                    type="button"
                    onClick={() =>
                      onSendToPvcPrint(front?.croppedDataUrl, back?.croppedDataUrl)
                    }
                    className="sm:col-span-2 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#E0A314] bg-[#EEF4FF]/60 text-[#061A40] hover:bg-[#DCE8FF] text-xs font-bold cursor-pointer"
                  >
                    <CreditCard className="w-4 h-4 text-[#0A3282]" />
                    <span>
                      {lang === 'mr'
                        ? 'PVC स्मार्ट कार्ड प्रिंट स्टुडिओत पाठवा'
                        : 'Send to PVC Smart Card Print Studio'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Interactive Live Pure-White A4 Page Preview (Drag Cards Anywhere on A4!) */}
            {(() => {
              const slots = computeIdCardA4Slots(a4Options);
              const hasCustomOffset =
                Math.abs(a4Options.frontOffset?.xMm ?? 0) > 0.5 ||
                Math.abs(a4Options.frontOffset?.yMm ?? 0) > 0.5 ||
                Math.abs(a4Options.backOffset?.xMm ?? 0) > 0.5 ||
                Math.abs(a4Options.backOffset?.yMm ?? 0) > 0.5;

              const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
                if (!draggingCard || !a4StageRef.current) return;
                e.preventDefault();
                const rect = a4StageRef.current.getBoundingClientRect();
                if (rect.width <= 0 || rect.height <= 0) return;
                const dxMm = ((e.clientX - draggingCard.startX) / rect.width) * slots.a4Wmm;
                const dyMm = ((e.clientY - draggingCard.startY) / rect.height) * slots.a4Hmm;
                const nextOff = {
                  xMm: Math.round((draggingCard.initXMm + dxMm) * 2) / 2,
                  yMm: Math.round((draggingCard.initYMm + dyMm) * 2) / 2,
                };
                setA4Options((prev) =>
                  draggingCard.side === 'front'
                    ? { ...prev, frontOffset: nextOff }
                    : { ...prev, backOffset: nextOff }
                );
              };

              const stopDrag = () => setDraggingCard(null);

              const renderDraggableSlot = (
                sideKey: 'front' | 'back',
                slot: typeof slots.front,
                url: string | null,
                placeholderLabel: string
              ) => {
                const isDraggingThis = draggingCard?.side === sideKey;
                const currentOffset =
                  sideKey === 'front'
                    ? a4Options.frontOffset ?? { xMm: 0, yMm: 0 }
                    : a4Options.backOffset ?? { xMm: 0, yMm: 0 };

                return (
                  <div
                    key={sideKey}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      setDraggingCard({
                        side: sideKey,
                        startX: e.clientX,
                        startY: e.clientY,
                        initXMm: currentOffset.xMm,
                        initYMm: currentOffset.yMm,
                      });
                    }}
                    className={`absolute select-none touch-none flex items-center justify-center transition-shadow group ${
                      isDraggingThis
                        ? 'cursor-grabbing z-20 ring-2 ring-[#0A3282] shadow-lg'
                        : 'cursor-grab z-10 hover:ring-2 hover:ring-[#E0A314]'
                    }`}
                    style={{
                      left: `${(slot.xMm / slots.a4Wmm) * 100}%`,
                      top: `${(slot.yMm / slots.a4Hmm) * 100}%`,
                      width: `${(slot.wMm / slots.a4Wmm) * 100}%`,
                      height: `${(slot.hMm / slots.a4Hmm) * 100}%`,
                    }}
                    title={
                      lang === 'mr'
                        ? 'ओढून A4 पानावर कुठेही हलवा'
                        : 'Drag to move anywhere on the A4 page'
                    }
                  >
                    {url ? (
                      <img
                        src={url}
                        alt={placeholderLabel}
                        draggable={false}
                        className={`w-full h-full object-contain pointer-events-none select-none ${
                          a4Options.showCutGuides ? 'outline-1 outline-dashed outline-slate-400' : ''
                        }`}
                      />
                    ) : (
                      <div className="w-full h-full border border-dashed border-slate-300 flex items-center justify-center text-[10px] font-bold text-slate-400 pointer-events-none">
                        {placeholderLabel}
                      </div>
                    )}

                    {/* Floating Drag Indicator Tag */}
                    <span
                      className={`pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#0A3282] text-[#EEF4FF] text-[9px] font-mono font-bold whitespace-nowrap flex items-center gap-1 transition-opacity ${
                        isDraggingThis ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      <Move className="w-2.5 h-2.5" />
                      {sideKey === 'front' ? 'FRONT' : 'BACK'} · {Math.round(slot.xMm)},
                      {Math.round(slot.yMm)}mm
                    </span>
                  </div>
                );
              };

              return (
                <div className="lg:col-span-7 bg-[#0E2552]/10 border border-[#C7DBFF] rounded-2xl p-4 sm:p-5 flex flex-col items-center gap-3">
                  <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#061A40]">
                    <span className="inline-flex items-center gap-1.5">
                      <Move className="w-3.5 h-3.5 text-[#0A3282]" />
                      {lang === 'mr'
                        ? 'लाईव्ह A4 पेज प्रिव्ह्यू (पांढरी पार्श्वभूमी) — कार्ड ओढून हलवा'
                        : 'Live A4 Sheet Preview (Pure White) — Drag Cards to Move'}
                    </span>
                    <div className="flex items-center gap-2">
                      {hasCustomOffset && (
                        <button
                          type="button"
                          onClick={() =>
                            setA4Options((o) => ({
                              ...o,
                              frontOffset: { xMm: 0, yMm: 0 },
                              backOffset: { xMm: 0, yMm: 0 },
                            }))
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#E0A314] text-[11px] font-bold text-[#0A3282] hover:bg-[#EEF4FF] cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          {lang === 'mr' ? 'जागा रीसेट' : 'Reset Position'}
                        </button>
                      )}
                      <span className="text-[11px] font-mono text-[#5B6E8C]">
                        {a4Options.orientation === 'vertical' ? 'Vertical' : 'Horizontal'} ·{' '}
                        {a4Options.sizeMode}
                      </span>
                    </div>
                  </div>

                  {/* Pure White Interactive A4 Sheet */}
                  <div
                    ref={a4StageRef}
                    onPointerMove={handleStagePointerMove}
                    onPointerUp={stopDrag}
                    onPointerCancel={stopDrag}
                    className="relative w-full max-w-[420px] aspect-[210/297] bg-white rounded-lg shadow-xl border border-[#CBD8EE] overflow-hidden select-none touch-none"
                  >
                    {/* Subtle center alignment guides visible only while dragging */}
                    {draggingCard && (
                      <>
                        <div className="pointer-events-none absolute inset-y-0 left-1/2 border-l border-dashed border-[#E0A314]/60" />
                        <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-[#E0A314]/60" />
                      </>
                    )}

                    {renderDraggableSlot(
                      'front',
                      slots.front,
                      front?.croppedDataUrl ?? null,
                      'FRONT SIDE'
                    )}
                    {renderDraggableSlot(
                      'back',
                      slots.back,
                      back?.croppedDataUrl ?? null,
                      'BACK SIDE'
                    )}
                  </div>

                  <p className="text-[11px] text-[#334563] text-center">
                    {lang === 'mr'
                      ? 'टीप: A4 पानावर कोणतेही कार्ड बोटाने किंवा माऊसने धरून कुठेही हलवा — त्याच जागेवर PDF, JPG व प्रिंट मिळेल.'
                      : 'Tip: Drag either card with mouse or touch anywhere on the A4 sheet — PDF, JPG & Print export the exact position.'}
                  </p>
                </div>
              );
            })()}
          </div>
        </section>
      )}

      {/* Print-Only Pure White A4 Sheet (hidden on screen, printed cleanly when Print Directly is clicked) */}
      {(a4PrintUrl || a4PreviewUrl) && (
        <div className="hidden print:block print-sheet w-full bg-white">
          <img
            src={a4PrintUrl || a4PreviewUrl}
            alt="Printable A4 ID Card Layout"
            className="w-full h-auto block mx-auto"
          />
        </div>
      )}

      {/* Full-Screen Zoom 4-Corner Editor Modal */}
      {cropModalSide && getSideState(cropModalSide) && (
        <QuadCropModal
          lang={lang}
          imageUrl={getSideState(cropModalSide)!.originalDataUrl}
          initialCorners={getSideState(cropModalSide)!.corners}
          autoCorners={getSideState(cropModalSide)!.autoCorners}
          initialRotation={getSideState(cropModalSide)!.rotation}
          sideLabel={
            cropModalSide === 'front'
              ? lang === 'mr'
                ? 'ID पुढील बाजू (Front)'
                : 'ID Card Front'
              : lang === 'mr'
                ? 'ID मागील बाजू (Back)'
                : 'ID Card Back'
          }
          onCancel={() => setCropModalSide(null)}
          onApply={(nextCorners, nextRotation) => {
            const target = cropModalSide;
            setCropModalSide(null);
            rewarpSide(target, nextCorners, nextRotation, enhance, true);
          }}
        />
      )}

      {/* Live Camera Capture Modal */}
      {cameraSide && (
        <CameraCaptureModal
          lang={lang}
          sideLabel={
            cameraSide === 'front'
              ? lang === 'mr'
                ? 'ID पुढील बाजू (Front)'
                : 'ID Card Front'
              : lang === 'mr'
                ? 'ID मागील बाजू (Back)'
                : 'ID Card Back'
          }
          onClose={() => setCameraSide(null)}
          onCaptureFile={(file) => {
            const target = cameraSide;
            setCameraSide(null);
            processFileForSide(target, file);
          }}
        />
      )}
    </div>
  );
};
