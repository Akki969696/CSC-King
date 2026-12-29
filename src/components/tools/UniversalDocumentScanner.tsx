import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Camera,
  CheckCircle2,
  CreditCard,
  Crop,
  Download,
  FileDown,
  FilePlus2,
  FileText,
  FolderOpen,
  ImageDown,
  Layers,
  Loader2,
  Move,
  Printer,
  RefreshCw,
  RotateCcw,
  RotateCw,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type { Lang } from '../../data/catalog';
import {
  analyzeDocumentWithGemini,
  computeSingleDocA4Rect,
  decodeUploadedDocument,
  DEFAULT_ENHANCE,
  DEFAULT_SINGLE_A4_PLACEMENT,
  detectDocumentCV,
  exportCanvasAsFormat,
  exportPlacedPagesToPdf,
  fuseCornersWithAi,
  loadImageFromDataUrl,
  renderSingleDocA4Canvas,
  SHADOW_LEVEL_STRENGTH,
  warpAndEnhanceDocument,
  type AiDocumentAnalysis,
  type CvDetectionResult,
  type EdgeSensitivity,
  type EnhancementMode,
  type EnhanceOptions,
  type QuadCorners,
  type ShadowLevel,
  type SingleDocA4Placement,
} from '../../utils/documentScannerCV';
import { downloadBytes, downloadDataUrl } from '../../utils/mediaTools';
import {
  CameraCaptureModal,
  InteractiveBoundaryPreview,
  QuadCropModal,
} from './QuadCropEditor';

export interface ScannedDocItem {
  id: string;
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
  enhance: EnhanceOptions;
  a4Placement: SingleDocA4Placement;
  cv: CvDetectionResult;
  sensitivity: EdgeSensitivity;
  ai: AiDocumentAnalysis | null;
  confidence: number;
  needsConfirmation: boolean;
  confirmed: boolean;
  fileName: string;
}

interface UniversalDocumentScannerProps {
  lang: Lang;
  workspaceMode?: 'single' | 'multiple';
  onSendToPvcPrint?: (frontUrl?: string, backUrl?: string) => void;
}

const SENSITIVITY_CYCLE: EdgeSensitivity[] = ['standard', 'high', 'strict'];

const SHADOW_STEPS: { level: ShadowLevel; index: number; mr: string; en: string }[] = [
  { level: 'low', index: 0, mr: 'कमी (Low)', en: 'Low' },
  { level: 'medium', index: 1, mr: 'मध्यम (Medium)', en: 'Medium' },
  { level: 'high', index: 2, mr: 'जास्त (High)', en: 'High' },
];

const DOC_TYPE_MARATHI: Record<string, string> = {
  'Aadhaar Card': 'आधार कार्ड',
  'Aadhaar Card (Front)': 'आधार कार्ड (पुढील बाजू)',
  'Aadhaar Card (Back)': 'आधार कार्ड (मागील बाजू)',
  'PAN Card': 'पॅन कार्ड (PAN)',
  'Voter ID Card': 'मतदार ओळखपत्र (EPIC)',
  'Driving Licence': 'ड्रायव्हिंग लायसन्स',
  Passport: 'पासपोर्ट',
  'Ration Card': 'रेशन कार्ड',
  'Bank Passbook': 'बँक पासबुक',
  'Caste Certificate': 'जात प्रमाणपत्र',
  'Income Certificate': 'उत्पन्न दाखला',
  'Domicile Certificate': 'रहिवासी दाखला',
  'Birth Certificate': 'जन्म प्रमाणपत्र',
  'Death Certificate': 'मृत्यू प्रमाणपत्र',
  'School / College Document': 'शाळा / कॉलेज कागदपत्र',
  Marksheet: 'गुणपत्रक (Marksheet)',
  'Leaving Certificate': 'शाळा सोडल्याचा दाखला (LC)',
  'Other Government Document': 'इतर शासकीय कागदपत्र',
  'Custom Document': 'इतर कागदपत्र',
};

const FORM_FACTOR_LABELS: Record<
  CvDetectionResult['estimatedFormFactor'],
  { mr: string; en: string }
> = {
  'id-card': { mr: 'ID कार्ड आकार (आधार/पॅन/DL)', en: 'ID Card Format (Aadhaar/PAN/DL)' },
  'a4-portrait': { mr: 'A4 उभे पान (Portrait)', en: 'A4 Portrait Document' },
  'a4-landscape': { mr: 'A4 आडवे पान (Landscape)', en: 'A4 Landscape Document' },
  document: { mr: 'कागदपत्र (Auto-Detected)', en: 'Document (Auto-Detected)' },
};

export const UniversalDocumentScanner: React.FC<UniversalDocumentScannerProps> = ({
  lang,
  workspaceMode = 'single',
  onSendToPvcPrint,
}) => {
  const isMultiple = workspaceMode === 'multiple';

  const [docs, setDocs] = useState<ScannedDocItem[]>([]);
  const [activeDocId, setActiveDocId] = useState<string>('');

  // Optional Gemini Vision AI consent (OFF by default -> 100% private local processing)
  const [aiConsent, setAiConsent] = useState<boolean>(false);

  // Print Image & Interactive A4 Drag State
  const [printSheetUrl, setPrintSheetUrl] = useState<string>('');
  const a4StageRef = useRef<HTMLDivElement | null>(null);
  const [draggingA4Doc, setDraggingA4Doc] = useState<{
    startX: number;
    startY: number;
    initXMm: number;
    initYMm: number;
  } | null>(null);

  // UI states
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [progressPct, setProgressPct] = useState<number>(0);
  const [progressText, setProgressText] = useState<string>('');
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [showCropModal, setShowCropModal] = useState<boolean>(false);
  const [showCameraModal, setShowCameraModal] = useState<boolean>(false);
  const [toast, setToast] = useState<{ type: 'success' | 'warn' | 'error'; text: string } | null>(
    null
  );

  const activeDoc = docs.find((d) => d.id === activeDocId) || docs[0] || null;

  // Keep activeDocId valid
  useEffect(() => {
    if (docs.length > 0 && !docs.some((d) => d.id === activeDocId)) {
      setActiveDocId(docs[0].id);
    }
  }, [docs, activeDocId]);

  useEffect(() => {
    if (!activeDoc) setPrintSheetUrl('');
  }, [activeDoc?.id]);

  const updateDocById = (id: string, updater: (doc: ScannedDocItem) => ScannedDocItem) => {
    setDocs((prev) => prev.map((d) => (d.id === id ? updater(d) : d)));
  };

  const processPageIntoItem = async (
    page: { dataUrl: string; width: number; height: number },
    fileName: string,
    useAi: boolean,
    sensitivity: EdgeSensitivity = 'standard'
  ): Promise<{ item: ScannedDocItem; aiError?: string }> => {
    const img = await loadImageFromDataUrl(page.dataUrl);
    const cv = detectDocumentCV(img, sensitivity);

    let ai: AiDocumentAnalysis | null = null;
    let aiError: string | undefined;

    if (useAi) {
      const aiRes = await analyzeDocumentWithGemini(img, 'auto', true);
      ai = aiRes.analysis;
      aiError = aiRes.error;
    }

    const fused = fuseCornersWithAi(cv, ai);
    const rotation: 0 | 90 | 180 | 270 = ai?.rotationDegrees ?? 0;

    // Auto-select smart shadow level based on measured uneven illumination / dark photo
    const autoShadowLevel: ShadowLevel =
      cv.shadowScore >= 52 || cv.isDarkLocal
        ? 'high'
        : cv.shadowScore >= 24
          ? 'medium'
          : 'low';

    const enhance: EnhanceOptions = {
      ...DEFAULT_ENHANCE,
      shadowRemovalEnabled: true,
      shadowLevel: autoShadowLevel,
      shadowReduction: SHADOW_LEVEL_STRENGTH[autoShadowLevel],
      brightness: cv.isDarkLocal ? 110 : DEFAULT_ENHANCE.brightness,
    };

    const warped = warpAndEnhanceDocument(img, fused.corners, rotation, enhance);

    return {
      item: {
        id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        originalDataUrl: page.dataUrl,
        origWidth: page.width,
        origHeight: page.height,
        beforeShadowDataUrl: warped.beforeShadowDataUrl,
        croppedDataUrl: warped.dataUrl,
        outWidth: warped.width,
        outHeight: warped.height,
        corners: fused.corners,
        autoCorners: fused.corners,
        rotation,
        enhance,
        a4Placement: { ...DEFAULT_SINGLE_A4_PLACEMENT },
        cv,
        sensitivity,
        ai,
        confidence: fused.confidence,
        needsConfirmation: fused.needsConfirmation,
        confirmed: !fused.needsConfirmation,
        fileName,
      },
      aiError,
    };
  };

  const handleFilesSelected = async (filesInput: FileList | File[] | null, replaceSingle = false) => {
    if (!filesInput) return;
    const files = Array.isArray(filesInput) ? filesInput : Array.from(filesInput);
    if (files.length === 0) return;

    setToast(null);
    setIsBusy(true);
    setProgressPct(12);
    setProgressText(
      lang === 'mr'
        ? 'फाईल उघडत आहे आणि ४ कोपरे शोधत आहे...'
        : 'Decoding document & running Smart Edge Detection...'
    );

    try {
      const targetFiles = isMultiple ? files : [files[0]];
      const maxPdfPages = isMultiple ? 8 : 1;
      const decoded: { dataUrl: string; width: number; height: number; name: string }[] = [];

      for (const f of targetFiles) {
        const pages = await decodeUploadedDocument(f, maxPdfPages);
        pages.forEach((p, idx) => {
          decoded.push({
            dataUrl: p.dataUrl,
            width: p.width,
            height: p.height,
            name: pages.length > 1 ? `${f.name} (Page ${idx + 1})` : f.name,
          });
        });
      }

      if (decoded.length === 0) {
        throw new Error(lang === 'mr' ? 'फाईल वाचता आली नाही.' : 'Could not decode file.');
      }

      const newItems: ScannedDocItem[] = [];
      let lowConfCount = 0;

      for (let i = 0; i < decoded.length; i++) {
        setProgressPct(Math.round(20 + ((i + 1) / decoded.length) * 75));
        setProgressText(
          lang === 'mr'
            ? `कागदपत्र ${i + 1} / ${decoded.length}: कडा ओळखून सावली काढत आहे...`
            : `Processing document ${i + 1} of ${decoded.length}: Smart Edge Detection & Shadow Removal...`
        );
        const { item } = await processPageIntoItem(decoded[i], decoded[i].name, aiConsent, 'standard');
        if (item.needsConfirmation) lowConfCount++;
        newItems.push(item);
      }

      if (isMultiple && !replaceSingle) {
        setDocs((prev) => [...prev, ...newItems]);
        setActiveDocId(newItems[0].id);
      } else {
        setDocs(newItems);
        setActiveDocId(newItems[0].id);
      }

      if (lowConfCount > 0) {
        setToast({
          type: 'warn',
          text:
            lang === 'mr'
              ? `${lowConfCount} कागदपत्रांची कडांची अचूकता कमी आहे — कृपया सेव्ह करण्यापूर्वी ४ कोपरे तपासून सुधारा.`
              : `${lowConfCount} document(s) had low edge confidence — please review and adjust the 4 corners before exporting.`,
        });
      } else {
        setToast({
          type: 'success',
          text:
            lang === 'mr'
              ? `${newItems.length} कागदपत्रांच्या ४ कडा अचूक ओळखून ऑटो-क्रॉप व सावली सुधारणा पूर्ण झाली!`
              : `Auto-detected edges, corrected perspective & cleaned shadows for ${newItems.length} document(s)!`,
        });
      }
    } catch (err) {
      setToast({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : lang === 'mr'
              ? 'फाईल प्रक्रिया करताना त्रुटी आली. कृपया वैध JPG, PNG, WEBP किंवा PDF निवडा.'
              : 'Could not process uploaded file. Please select a valid JPG, PNG, WEBP or PDF.',
      });
    } finally {
      setIsBusy(false);
      setProgressPct(0);
      setProgressText('');
    }
  };

  const rewarpActiveDoc = async (
    nextCorners: QuadCorners,
    nextRotation: 0 | 90 | 180 | 270,
    nextEnhance: EnhanceOptions,
    markConfirmed = true
  ) => {
    if (!activeDoc) return;
    const targetId = activeDoc.id;
    try {
      const img = await loadImageFromDataUrl(activeDoc.originalDataUrl);
      const warped = warpAndEnhanceDocument(img, nextCorners, nextRotation, nextEnhance);
      updateDocById(targetId, (prev) => ({
        ...prev,
        corners: nextCorners,
        rotation: nextRotation,
        enhance: nextEnhance,
        beforeShadowDataUrl: warped.beforeShadowDataUrl,
        croppedDataUrl: warped.dataUrl,
        outWidth: warped.width,
        outHeight: warped.height,
        confirmed: markConfirmed ? true : prev.confirmed,
        needsConfirmation: markConfirmed ? false : prev.needsConfirmation,
      }));
    } catch {
      // Ignore transient error
    }
  };

  const handleAutoOrRedetect = async (cycleSensitivity: boolean) => {
    if (!activeDoc) return;
    const targetId = activeDoc.id;
    setIsBusy(true);
    try {
      const nextSens: EdgeSensitivity = cycleSensitivity
        ? SENSITIVITY_CYCLE[
            (SENSITIVITY_CYCLE.indexOf(activeDoc.sensitivity) + 1) % SENSITIVITY_CYCLE.length
          ]
        : 'standard';

      const img = await loadImageFromDataUrl(activeDoc.originalDataUrl);
      const cv = detectDocumentCV(img, nextSens);
      const warped = warpAndEnhanceDocument(img, cv.corners, activeDoc.rotation, activeDoc.enhance);
      const lowConf = cv.confidence < 66 || cv.hasMultipleLocal;

      updateDocById(targetId, (prev) => ({
        ...prev,
        corners: cv.corners,
        autoCorners: cv.corners,
        cv,
        sensitivity: nextSens,
        confidence: cv.confidence,
        beforeShadowDataUrl: warped.beforeShadowDataUrl,
        croppedDataUrl: warped.dataUrl,
        outWidth: warped.width,
        outHeight: warped.height,
        needsConfirmation: lowConf,
        confirmed: !lowConf,
      }));

      setToast({
        type: lowConf ? 'warn' : 'success',
        text:
          lang === 'mr'
            ? `${cycleSensitivity ? 'पुन्हा शोध (Re-detect)' : 'ऑटो डिटेक्ट'} पूर्ण — संवेदनशीलता: ${nextSens.toUpperCase()} (${cv.confidence}%).`
            : `${cycleSensitivity ? 'Re-detect' : 'Auto Detect'} finished (${nextSens.toUpperCase()} mode · ${cv.confidence}% confidence).`,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleResetShadow = () => {
    if (!activeDoc) return;
    rewarpActiveDoc(activeDoc.corners, activeDoc.rotation, { ...DEFAULT_ENHANCE }, false);
    setToast({
      type: 'success',
      text:
        lang === 'mr'
          ? 'सावली आणि प्रकाश सुधारणा मूळ स्थितीवर (Reset) आली.'
          : 'Shadow Removal & enhancement reset to default.',
    });
  };

  const handleDownloadActive = async (format: 'jpg' | 'png') => {
    if (!activeDoc) return;
    if (activeDoc.needsConfirmation && !activeDoc.confirmed) {
      setShowCropModal(true);
      setToast({
        type: 'warn',
        text:
          lang === 'mr'
            ? 'कमी अचूकतेमुळे डाउनलोडपूर्वी कृपया ४ कोपरे तपासून लागू करा.'
            : 'Please review and confirm the 4 corners before downloading this low-confidence scan.',
      });
      return;
    }
    const url = await exportCanvasAsFormat(activeDoc.croppedDataUrl, format);
    const base = activeDoc.fileName.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '-');
    downloadDataUrl(url, `${base || 'document'}-auto-cropped.${format}`);
  };

  const handleDownloadA4Jpg = async () => {
    if (!activeDoc) return;
    if (activeDoc.needsConfirmation && !activeDoc.confirmed) {
      setShowCropModal(true);
      return;
    }
    setIsBusy(true);
    try {
      const { canvas } = await renderSingleDocA4Canvas(
        activeDoc.croppedDataUrl,
        activeDoc.a4Placement,
        300
      );
      downloadDataUrl(canvas.toDataURL('image/jpeg', 0.96), `document-a4-${Date.now()}.jpg`);
      setToast({
        type: 'success',
        text: lang === 'mr' ? 'A4 JPG (300 DPI) डाउनलोड झाले!' : 'Downloaded 300 DPI A4 JPG!',
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleDownloadPdf = async (allPages: boolean) => {
    const targets = allPages ? docs : activeDoc ? [activeDoc] : [];
    if (targets.length === 0) return;

    const unconfirmed = targets.find((d) => d.needsConfirmation && !d.confirmed);
    if (unconfirmed) {
      setActiveDocId(unconfirmed.id);
      setShowCropModal(true);
      setToast({
        type: 'warn',
        text:
          lang === 'mr'
            ? `"${unconfirmed.fileName}" चे ४ कोपरे तपासून निश्चित करा.`
            : `Please confirm the 4 corners for "${unconfirmed.fileName}" before exporting PDF.`,
      });
      return;
    }

    setIsBusy(true);
    try {
      const pdfBytes = await exportPlacedPagesToPdf(
        targets.map((d) => ({ dataUrl: d.croppedDataUrl, placement: d.a4Placement }))
      );
      downloadBytes(
        pdfBytes,
        targets.length > 1
          ? `scanned-documents-${targets.length}-pages-${Date.now()}.pdf`
          : `scanned-document-a4-${Date.now()}.pdf`
      );
      setToast({
        type: 'success',
        text:
          targets.length > 1
            ? lang === 'mr'
              ? `${targets.length} पानांची एकत्रित A4 PDF डाउनलोड झाली!`
              : `Downloaded combined ${targets.length}-page A4 PDF!`
            : lang === 'mr'
              ? 'प्रिंट-रेडी A4 PDF डाउनलोड झाली!'
              : 'Downloaded print-ready A4 PDF!',
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handlePrintDirectly = async () => {
    if (!activeDoc) return;
    if (activeDoc.needsConfirmation && !activeDoc.confirmed) {
      setShowCropModal(true);
      return;
    }
    setIsBusy(true);
    try {
      const { canvas } = await renderSingleDocA4Canvas(
        activeDoc.croppedDataUrl,
        activeDoc.a4Placement,
        260
      );
      setPrintSheetUrl(canvas.toDataURL('image/jpeg', 0.96));
      requestAnimationFrame(() => {
        setTimeout(() => {
          window.print();
        }, 120);
      });
    } finally {
      setIsBusy(false);
    }
  };

  const moveDoc = (index: number, delta: -1 | 1) => {
    setDocs((prev) => {
      const nextIdx = index + delta;
      if (nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const tmp = copy[index];
      copy[index] = copy[nextIdx];
      copy[nextIdx] = tmp;
      return copy;
    });
  };

  const removeDoc = (id: string) => {
    setDocs((prev) => prev.filter((d) => d.id !== id));
  };

  const activeShadowIndex = activeDoc
    ? SHADOW_STEPS.find((s) => s.level === activeDoc.enhance.shadowLevel)?.index ?? 1
    : 1;

  return (
    <div className="space-y-6">
      {/* Top Privacy Banner & Optional Gemini Classification Toggle */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[#EEF4FF]/65 border border-[#C7DBFF]">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[#0A3282] shrink-0 mt-0.5" />
          <div>
            <p className="text-xs sm:text-sm font-bold text-[#061A40]">
              {isMultiple
                ? lang === 'mr'
                  ? 'Multiple Document Auto Crop — अनेक कागदपत्रे एकाच वेळी ऑटो-क्रॉप व एकत्रित A4 PDF'
                  : 'Multiple Document Auto Crop — Batch Scan, Smart Edge Detection & Combined A4 PDF'
                : lang === 'mr'
                  ? 'Single Document Auto Crop — १००% लोकल स्मार्ट कडा ओळख व सावली काढणे'
                  : 'Single Document Auto Crop — 100% Local Smart Edge Detection & Shadow Removal'}
            </p>
            <p className="text-[11px] sm:text-xs text-[#334563]">
              {lang === 'mr'
                ? 'सर्व कागदपत्रे थेट तुमच्या ब्राउझरमध्ये प्रोसेस होतात — आधार, पॅन, मतदान कार्ड व A4 कागदपत्रे सर्व्हरवर पाठवली जात नाहीत.'
                : 'Documents are processed locally in your browser at original resolution — private IDs never leave your device.'}
            </p>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/90 border border-[#C7DBFF] text-[11px] font-semibold text-[#061A40] cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={aiConsent}
            onChange={(e) => setAiConsent(e.target.checked)}
            className="w-3.5 h-3.5 accent-[#0A3282]"
          />
          <span>{lang === 'mr' ? 'ऐच्छिक AI कागदपत्र ओळख' : 'Optional AI Doc Label'}</span>
        </label>
      </div>

      {/* Live Progress Bar */}
      {isBusy && progressText && (
        <div className="no-print p-3.5 rounded-xl bg-[#EEF4FF] border border-[#E0A314] space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-[#0A3282]">
            <span className="inline-flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              {progressText}
            </span>
            <span className="font-mono">{progressPct}%</span>
          </div>
          <div className="h-2 rounded-full bg-white overflow-hidden">
            <div
              className="h-full bg-[#0A3282] transition-all duration-200"
              style={{ width: `${Math.max(12, progressPct)}%` }}
            />
          </div>
        </div>
      )}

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

      {/* Upload Dropzone (Always shown when empty, or compact add-more bar in Multiple mode) */}
      {(!activeDoc || isMultiple) && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            handleFilesSelected(e.dataTransfer.files);
          }}
          className={`no-print border-2 border-dashed rounded-2xl transition-colors text-center ${
            activeDoc ? 'p-4' : 'p-7 sm:p-10'
          } ${
            dragActive
              ? 'border-[#0A3282] bg-[#EEF4FF]/85'
              : 'border-[#E0A314]/70 bg-white/80 hover:border-[#0A3282]/70'
          }`}
        >
          <div className="max-w-xl mx-auto space-y-3">
            {!activeDoc && (
              <div className="w-14 h-14 mx-auto rounded-2xl bg-[#0A3282] text-[#EEF4FF] flex items-center justify-center shadow-md">
                {isMultiple ? <Layers className="w-7 h-7" /> : <ScanLine className="w-7 h-7" />}
              </div>
            )}
            <div className="space-y-1">
              <p className="text-sm sm:text-base font-extrabold text-[#061A40]">
                {isMultiple
                  ? activeDoc
                    ? lang === 'mr'
                      ? 'अधिक कागदपत्रे जोडा (Batch Add)'
                      : 'Add More Documents to Batch'
                    : lang === 'mr'
                      ? 'अनेक कागदपत्रे किंवा मल्टी-पेज PDF अपलोड करा'
                      : 'Upload Multiple Documents or Multi-Page PDF'
                  : lang === 'mr'
                    ? 'कागदपत्राचा फोटो किंवा PDF अपलोड करा'
                    : 'Upload or Capture Document for Smart Auto-Crop'}
              </p>
              <p className="text-xs text-[#334563]">
                {lang === 'mr'
                  ? 'आधार, पॅन, मतदार कार्ड, ड्रायव्हिंग लायसन्स, दाखले किंवा A4 कागदपत्र (JPG, PNG, WEBP, PDF) — तिरके फोटो व सावली आपोआप दुरुस्त होते.'
                  : 'Supports Aadhaar, PAN, Voter ID, Driving Licence & A4 sheets (JPG, PNG, WEBP, PDF) — handles tilt, dark backgrounds & shadows.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <label className="glass-spotlight glass-spotlight-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer">
                <input
                  type="file"
                  multiple={isMultiple}
                  accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                  className="hidden"
                  disabled={isBusy}
                  onChange={(e) => {
                    handleFilesSelected(e.target.files);
                    e.target.value = '';
                  }}
                />
                {isMultiple ? (
                  <FilePlus2 className="w-4 h-4" />
                ) : (
                  <FolderOpen className="w-4 h-4" />
                )}
                <span>
                  {isMultiple
                    ? lang === 'mr'
                      ? 'अनेक फाईल्स निवडा'
                      : 'Select Multiple Files'
                    : lang === 'mr'
                      ? 'गॅलरी / फाईल निवडा'
                      : 'Upload Document'}
                </span>
              </label>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => setShowCameraModal(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#E0A314] bg-white text-[#061A40] text-xs sm:text-sm font-bold hover:bg-[#EEF4FF]/70 cursor-pointer"
              >
                <Camera className="w-4 h-4 text-[#0A3282]" />
                <span>{lang === 'mr' ? 'कॅमेरा कॅप्चर' : 'Camera Capture'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Multiple Documents Batch Strip */}
      {isMultiple && docs.length > 0 && (
        <section className="no-print bg-white/95 border border-[#C7DBFF] rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs sm:text-sm font-extrabold text-[#061A40] inline-flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#0A3282]" />
              {lang === 'mr'
                ? `स्कॅन केलेली कागदपत्रे (${docs.length} पाने)`
                : `Scanned Document Batch (${docs.length} page${docs.length > 1 ? 's' : ''})`}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleDownloadPdf(true)}
                className="glass-spotlight glass-spotlight-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>
                  {lang === 'mr'
                    ? `एकत्रित A4 PDF डाउनलोड (${docs.length} पाने)`
                    : `Download Combined PDF (${docs.length} pages)`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDocs([]);
                  setActiveDocId('');
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-bold hover:bg-red-100 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {lang === 'mr' ? 'सर्व हटवा' : 'Clear Batch'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
            {docs.map((doc, idx) => {
              const selected = doc.id === activeDoc?.id;
              return (
                <div
                  key={doc.id}
                  onClick={() => setActiveDocId(doc.id)}
                  className={`rounded-xl p-2 border transition-all cursor-pointer flex flex-col gap-1.5 ${
                    selected
                      ? 'border-[#0A3282] bg-[#EEF4FF]/75 ring-2 ring-[#E0A314]/50'
                      : 'border-[#CBD8EE] bg-white hover:border-[#E0A314]'
                  }`}
                >
                  <div className="relative h-24 bg-slate-100 rounded-lg overflow-hidden flex items-center justify-center p-1">
                    <img
                      src={doc.croppedDataUrl}
                      alt={doc.fileName}
                      className="max-h-full max-w-full object-contain"
                    />
                    <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#0A3282] text-[#EEF4FF] text-[10px] font-mono font-bold">
                      #{idx + 1}
                    </span>
                    {doc.needsConfirmation && !doc.confirmed && (
                      <span
                        className="absolute top-1 right-1 p-0.5 rounded bg-amber-500 text-white"
                        title="Low edge confidence — review corners"
                      >
                        <AlertTriangle className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-semibold text-[#061A40] truncate">
                    {doc.fileName}
                  </p>
                  <div
                    className="flex items-center justify-between gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveDoc(idx, -1)}
                        className="p-1 rounded border border-[#CBD8EE] bg-white disabled:opacity-30 cursor-pointer"
                        title="Move Up"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === docs.length - 1}
                        onClick={() => moveDoc(idx, 1)}
                        className="p-1 rounded border border-[#CBD8EE] bg-white disabled:opacity-30 cursor-pointer"
                        title="Move Down"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeDoc(doc.id)}
                      className="p-1 rounded text-red-700 hover:bg-red-50 cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ACTIVE DOCUMENT FULL WORKSPACE (ALL PREVIEWS LIVE ON THE SAME PAGE) */}
      {activeDoc && (
        <div className="no-print space-y-5">
          {/* Low-Confidence Guard Alert */}
          {activeDoc.needsConfirmation && !activeDoc.confirmed && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-xs sm:text-sm text-amber-950 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 max-w-2xl">
                <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">
                    {lang === 'mr'
                      ? `कडांची अचूकता कमी आहे (${activeDoc.confidence}%) — चुकीचा क्रॉप टाळण्यासाठी ४ कोपरे तपासा`
                      : `Low Edge Detection Confidence (${activeDoc.confidence}%) — Please Adjust Corners`}
                  </p>
                  <p className="text-xs text-amber-900 mt-0.5">
                    {lang === 'mr'
                      ? 'खालील "मूळ फोटो + ४ कोपरे" बॉक्समधील TL, TR, BR, BL बिंदू ओढून बरोबर कोपऱ्यावर ठेवा किंवा Re-detect दाबा.'
                      : 'Drag the TL, TR, BR, BL handles directly on the Original Boundary preview below, try Re-detect, or open Zoom Editor.'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowCropModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-700 text-white text-xs font-bold hover:bg-amber-800 cursor-pointer"
                >
                  <Crop className="w-3.5 h-3.5" />
                  {lang === 'mr' ? 'झूम करून ४ कोपरे सुधारा' : 'Zoom & Adjust Corners'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateDocById(activeDoc.id, (prev) => ({
                      ...prev,
                      confirmed: true,
                      needsConfirmation: false,
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-400 bg-white text-amber-950 text-xs font-bold hover:bg-amber-100 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {lang === 'mr' ? 'कोपरे अचूक आहेत' : 'Confirm Boundaries'}
                </button>
              </div>
            </div>
          )}

          {/* FEATURE 1: SMART EDGE DETECTION TOOLBAR + ORIGINAL BOUNDARY & CORRECTED CROP */}
          <section className="bg-white/95 border border-[#C7DBFF] rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EEF4FF]">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm sm:text-base font-extrabold text-[#061A40]">
                    {lang === 'mr'
                      ? '१. स्मार्ट एज डिटेक्शन व पर्सपेक्टिव्ह क्रॉप'
                      : '1. Smart Edge Detection & Perspective Correction'}
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-bold ${
                      activeDoc.confidence >= 66
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {activeDoc.confidence}% · {activeDoc.cv.methodUsed}
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-[#334563] mt-0.5">
                  {activeDoc.ai
                    ? lang === 'mr'
                      ? DOC_TYPE_MARATHI[activeDoc.ai.documentType] || activeDoc.ai.documentType
                      : activeDoc.ai.documentType
                    : lang === 'mr'
                      ? FORM_FACTOR_LABELS[activeDoc.cv.estimatedFormFactor].mr
                      : FORM_FACTOR_LABELS[activeDoc.cv.estimatedFormFactor].en}
                  {' · '}
                  <span className="font-mono">
                    {activeDoc.outWidth}×{activeDoc.outHeight}px
                  </span>
                  {Math.abs(activeDoc.cv.tiltAngleDeg) >= 2 && (
                    <>
                      {' · '}
                      {lang === 'mr'
                        ? `तिरकेपणा ${activeDoc.cv.tiltAngleDeg}° सरळ`
                        : `Tilt ${activeDoc.cv.tiltAngleDeg}° rectified`}
                    </>
                  )}
                </p>
              </div>

              {/* Smart Edge Detection Controls: Auto Detect, Re-detect, Zoom 4-Corner, Rotate, Replace */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleAutoOrRedetect(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0A3282] text-[#EEF4FF] text-xs font-bold hover:bg-[#061A40] cursor-pointer"
                >
                  <ScanLine className="w-3.5 h-3.5" />
                  {lang === 'mr' ? 'Auto Detect' : 'Auto Detect'}
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleAutoOrRedetect(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E0A314] bg-[#EEF4FF]/70 text-[#061A40] text-xs font-bold hover:bg-[#DCE8FF] cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                  {lang === 'mr' ? 'Re-detect' : 'Re-detect'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowCropModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#CBD8EE] bg-white text-[#0A1931] text-xs font-bold hover:border-[#0A3282] cursor-pointer"
                >
                  <Crop className="w-3.5 h-3.5 text-[#0A3282]" />
                  {lang === 'mr' ? 'झूम ४ कोपरे' : 'Zoom 4-Corner'}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    rewarpActiveDoc(
                      activeDoc.corners,
                      (((activeDoc.rotation + 90) % 360) as 0 | 90 | 180 | 270),
                      activeDoc.enhance,
                      false
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#CBD8EE] bg-white text-[#0A1931] text-xs font-bold hover:bg-[#EEF4FF]/50 cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5 text-[#0A3282]" />
                  {lang === 'mr' ? 'फिरवा 90°' : 'Rotate 90°'}
                </button>

                {!isMultiple && (
                  <>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#CBD8EE] bg-white text-[#0A1931] text-xs font-bold hover:bg-[#EEF4FF]/50 cursor-pointer">
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                        className="hidden"
                        onChange={(e) => {
                          handleFilesSelected(e.target.files, true);
                          e.target.value = '';
                        }}
                      />
                      <Upload className="w-3.5 h-3.5 text-[#0A3282]" />
                      {lang === 'mr' ? 'नवीन फाईल' : 'Replace'}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setDocs([]);
                        setActiveDocId('');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-red-50 text-red-700 text-xs font-bold hover:bg-red-100 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {lang === 'mr' ? 'हटवा' : 'Clear'}
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Same-Page Preview Row 1: Original + Detected 4-Corner Boundary AND Corrected Crop */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Original Image + Interactive Detected Boundary */}
              <div className="bg-[#0A1931]/95 rounded-2xl p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-bold text-[#DCE8FF]">
                  <span>
                    {lang === 'mr'
                      ? 'मूळ फोटो + ओळखलेली ४-कोपरे सीमा (कोपरे ओढा)'
                      : 'Original Image + Detected Document Boundary (Drag Corners)'}
                  </span>
                  <span className="font-mono text-[11px] text-[#E0A314]">
                    {activeDoc.origWidth}×{activeDoc.origHeight}px
                  </span>
                </div>
                <div className="flex-1 flex items-center justify-center min-h-[240px]">
                  <InteractiveBoundaryPreview
                    imageUrl={activeDoc.originalDataUrl}
                    corners={activeDoc.corners}
                    confidence={activeDoc.confidence}
                    maxHeightClass="max-h-72"
                    onChangeCorners={(nextC) =>
                      updateDocById(activeDoc.id, (prev) => ({ ...prev, corners: nextC }))
                    }
                    onCommitCorners={(nextC) =>
                      rewarpActiveDoc(nextC, activeDoc.rotation, activeDoc.enhance, true)
                    }
                  />
                </div>
              </div>

              {/* Corrected Perspective Crop */}
              <div className="bg-[#EEF4FF]/45 border border-[#C7DBFF] rounded-2xl p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-bold text-[#0A3282]">
                  <span>
                    {lang === 'mr'
                      ? 'सरळ केलेले अंतिम क्रॉप (Corrected Crop)'
                      : 'Corrected Perspective Crop (Live)'}
                  </span>
                  <span className="font-mono text-[11px] text-[#334563]">
                    {activeDoc.outWidth}×{activeDoc.outHeight}px
                  </span>
                </div>
                <div className="flex-1 flex items-center justify-center min-h-[240px] bg-white rounded-xl border border-[#CBD8EE]/80 p-3">
                  <img
                    src={activeDoc.croppedDataUrl}
                    alt="Corrected cropped document"
                    className="max-h-72 w-auto max-w-full object-contain rounded shadow-sm"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* FEATURE 2: SMART SHADOW REMOVAL (ON/OFF + Low/Medium/High + Reset + Before/After Preview) */}
          <section className="bg-white/95 border border-[#C7DBFF] rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EEF4FF]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#EEF4FF] text-[#0A3282] flex items-center justify-center">
                  <Sun className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-[#061A40]">
                    {lang === 'mr'
                      ? '२. स्मार्ट सावली काढणे (Smart Shadow Removal)'
                      : '2. Smart Shadow Removal & Background Brightening'}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-[#334563]">
                    {lang === 'mr'
                      ? 'मजकूर, सह्या, शिक्के, फोटो आणि फिकट अक्षरे जतन करून काळी सावली व असमान प्रकाश दूर करते.'
                      : 'Neutralizes cast shadows & dark patches at original resolution while preserving text, stamps, signatures, logos & photos.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    rewarpActiveDoc(
                      activeDoc.corners,
                      activeDoc.rotation,
                      {
                        ...activeDoc.enhance,
                        shadowRemovalEnabled: !activeDoc.enhance.shadowRemovalEnabled,
                      },
                      false
                    )
                  }
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    activeDoc.enhance.shadowRemovalEnabled
                      ? 'bg-[#0A3282] text-[#EEF4FF] border-[#0A3282]'
                      : 'bg-white text-[#334563] border-[#CBD8EE]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {activeDoc.enhance.shadowRemovalEnabled
                    ? 'Shadow Removal: ON'
                    : 'Shadow Removal: OFF'}
                </button>

                <button
                  type="button"
                  onClick={handleResetShadow}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#CBD8EE] bg-white text-xs font-bold text-[#0A1931] hover:bg-[#EEF4FF]/60 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#0A3282]" />
                  {lang === 'mr' ? 'रीसेट (Reset)' : 'Reset'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Controls: Low / Medium / High + Scan Mode + Fine-Tune */}
              <div className="lg:col-span-5 space-y-4">
                <div className="p-3.5 rounded-xl bg-[#EEF4FF]/40 border border-[#C7DBFF] space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-[#061A40]">
                    <span>
                      {lang === 'mr' ? 'सावली काढण्याची पातळी' : 'Shadow Removal Intensity'}
                    </span>
                    <span className="font-mono uppercase text-[#0A3282]">
                      {activeDoc.enhance.shadowRemovalEnabled
                        ? activeDoc.enhance.shadowLevel
                        : 'OFF'}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={2}
                    step={1}
                    disabled={!activeDoc.enhance.shadowRemovalEnabled}
                    value={activeShadowIndex}
                    onChange={(e) => {
                      const step = SHADOW_STEPS[Number(e.target.value)] || SHADOW_STEPS[1];
                      rewarpActiveDoc(
                        activeDoc.corners,
                        activeDoc.rotation,
                        {
                          ...activeDoc.enhance,
                          shadowRemovalEnabled: true,
                          shadowLevel: step.level,
                          shadowReduction: SHADOW_LEVEL_STRENGTH[step.level],
                        },
                        false
                      );
                    }}
                    className="w-full disabled:opacity-40"
                  />
                  <div className="grid grid-cols-3 gap-1.5">
                    {SHADOW_STEPS.map((s) => (
                      <button
                        key={s.level}
                        type="button"
                        onClick={() =>
                          rewarpActiveDoc(
                            activeDoc.corners,
                            activeDoc.rotation,
                            {
                              ...activeDoc.enhance,
                              shadowRemovalEnabled: true,
                              shadowLevel: s.level,
                              shadowReduction: SHADOW_LEVEL_STRENGTH[s.level],
                            },
                            false
                          )
                        }
                        className={`py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                          activeDoc.enhance.shadowRemovalEnabled &&
                          activeDoc.enhance.shadowLevel === s.level
                            ? 'bg-[#0A3282] text-[#EEF4FF] border-[#0A3282]'
                            : 'bg-white text-[#061A40] border-[#C7DBFF] hover:bg-[#EEF4FF]'
                        }`}
                      >
                        {lang === 'mr' ? s.mr : s.en}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Color Enhancement Modes + Fine Sliders (Preserves all existing controls!) */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#061A40]">
                      {lang === 'mr' ? 'रंग व स्पष्टता मोड' : 'Document Clarity Mode'}
                    </span>
                    <div className="inline-flex gap-1">
                      {(
                        [
                          { id: 'auto', mr: 'ऑटो स्कॅन', en: 'Auto' },
                          { id: 'original', mr: 'मूळ रंग', en: 'Original' },
                          { id: 'crisp', mr: 'स्पष्ट प्रिंट', en: 'Crisp' },
                        ] as { id: EnhancementMode; mr: string; en: string }[]
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() =>
                            rewarpActiveDoc(
                              activeDoc.corners,
                              activeDoc.rotation,
                              { ...activeDoc.enhance, mode: m.id },
                              false
                            )
                          }
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                            activeDoc.enhance.mode === m.id
                              ? 'bg-[#0A3282] text-[#EEF4FF] border-[#0A3282]'
                              : 'bg-white text-[#061A40] border-[#CBD8EE]'
                          }`}
                        >
                          {lang === 'mr' ? m.mr : m.en}
                        </button>
                      ))}
                    </div>
                  </div>

                  {activeDoc.enhance.mode !== 'original' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px] text-[#334563]">
                      <label className="space-y-0.5">
                        <span className="flex justify-between font-semibold">
                          <span>{lang === 'mr' ? 'प्रकाश' : 'Bright'}</span>
                          <span className="font-mono">{activeDoc.enhance.brightness}%</span>
                        </span>
                        <input
                          type="range"
                          min={80}
                          max={135}
                          value={activeDoc.enhance.brightness}
                          onChange={(e) =>
                            rewarpActiveDoc(
                              activeDoc.corners,
                              activeDoc.rotation,
                              { ...activeDoc.enhance, brightness: Number(e.target.value) },
                              false
                            )
                          }
                          className="w-full"
                        />
                      </label>
                      <label className="space-y-0.5">
                        <span className="flex justify-between font-semibold">
                          <span>{lang === 'mr' ? 'कॉन्ट्रास्ट' : 'Contrast'}</span>
                          <span className="font-mono">{activeDoc.enhance.contrast}%</span>
                        </span>
                        <input
                          type="range"
                          min={85}
                          max={145}
                          value={activeDoc.enhance.contrast}
                          onChange={(e) =>
                            rewarpActiveDoc(
                              activeDoc.corners,
                              activeDoc.rotation,
                              { ...activeDoc.enhance, contrast: Number(e.target.value) },
                              false
                            )
                          }
                          className="w-full"
                        />
                      </label>
                      <label className="space-y-0.5">
                        <span className="flex justify-between font-semibold">
                          <span>{lang === 'mr' ? 'स्पष्टता' : 'Sharp'}</span>
                          <span className="font-mono">{activeDoc.enhance.sharpness}%</span>
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={activeDoc.enhance.sharpness}
                          onChange={(e) =>
                            rewarpActiveDoc(
                              activeDoc.corners,
                              activeDoc.rotation,
                              { ...activeDoc.enhance, sharpness: Number(e.target.value) },
                              false
                            )
                          }
                          className="w-full"
                        />
                      </label>
                    </div>
                  )}
                </div>
              </div>

              {/* Before vs After Shadow Removal Side-by-Side Live Preview */}
              <div className="lg:col-span-7 grid grid-cols-2 gap-3">
                <div className="bg-slate-50 border border-[#CBD8EE] rounded-xl p-2.5 flex flex-col gap-1.5">
                  <span className="text-[11px] font-bold text-[#334563] text-center">
                    {lang === 'mr'
                      ? 'आधी — सावली काढण्यापूर्वी (Before)'
                      : 'Before Shadow Removal'}
                  </span>
                  <div className="bg-white rounded-lg border border-slate-200 p-2 flex items-center justify-center h-48">
                    <img
                      src={activeDoc.beforeShadowDataUrl}
                      alt="Before shadow removal"
                      className="max-h-full w-auto max-w-full object-contain rounded"
                    />
                  </div>
                </div>
                <div className="bg-emerald-50/40 border border-emerald-300 rounded-xl p-2.5 flex flex-col gap-1.5">
                  <span className="text-[11px] font-bold text-emerald-800 text-center">
                    {lang === 'mr'
                      ? 'नंतर — सावली काढल्यानंतर (After)'
                      : 'After Shadow Removal'}
                  </span>
                  <div className="bg-white rounded-lg border border-emerald-200 p-2 flex items-center justify-center h-48">
                    <img
                      src={activeDoc.croppedDataUrl}
                      alt="After shadow removal"
                      className="max-h-full w-auto max-w-full object-contain rounded"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* FINAL A4 LAYOUT PREVIEW + DOWNLOAD & DIRECT PRINT */}
          <section className="bg-white/95 border border-[#C7DBFF] rounded-2xl p-4 sm:p-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 space-y-4">
                <div>
                  <h3 className="text-base sm:text-lg font-extrabold text-[#061A40]">
                    {lang === 'mr'
                      ? '३. अंतिम A4 पेज प्रिव्ह्यू व डाउनलोड'
                      : '3. Final A4 Layout Preview & High-Res Export'}
                  </h3>
                  <p className="text-xs text-[#334563] mt-1 leading-relaxed">
                    {lang === 'mr'
                      ? 'शुद्ध पांढऱ्या A4 पानावर अचूक आकारात डाउनलोड करा किंवा थेट प्रिंटरवरून प्रिंट काढा.'
                      : 'Export at original resolution as JPG, PNG, A4 JPG or print-ready A4 PDF — or print directly.'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDownloadPdf(isMultiple && docs.length > 1)}
                    className="glass-spotlight glass-spotlight-primary flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    <FileDown className="w-4 h-4" />
                    <span>
                      {isMultiple && docs.length > 1
                        ? lang === 'mr'
                          ? `A4 PDF (${docs.length} पाने)`
                          : `A4 PDF (${docs.length} Pages)`
                        : lang === 'mr'
                          ? 'A4 PDF डाउनलोड'
                          : 'Download A4 PDF'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleDownloadA4Jpg}
                    className="glass-spotlight glass-spotlight-amber flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    <ImageDown className="w-4 h-4" />
                    <span>{lang === 'mr' ? 'A4 JPG डाउनलोड' : 'Download A4 JPG'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownloadActive('jpg')}
                    className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-[#CBD8EE] bg-white text-[#0A1931] hover:bg-[#EEF4FF]/60 text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#0A3282]" />
                    <span>{lang === 'mr' ? 'क्रॉप JPG' : 'Cropped JPG'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownloadActive('png')}
                    className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-[#CBD8EE] bg-white text-[#0A1931] hover:bg-[#EEF4FF]/60 text-xs font-bold cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#0A3282]" />
                    <span>{lang === 'mr' ? 'क्रॉप PNG' : 'Cropped PNG'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handlePrintDirectly}
                    className="col-span-2 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-[#0A3282] bg-white text-[#0A3282] hover:bg-[#EEF4FF] text-xs sm:text-sm font-extrabold cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>
                      {lang === 'mr' ? 'थेट A4 प्रिंट काढा (Print Directly)' : 'Print A4 Directly'}
                    </span>
                  </button>

                  {onSendToPvcPrint && (
                    <button
                      type="button"
                      onClick={() =>
                        onSendToPvcPrint(
                          docs[0]?.croppedDataUrl,
                          docs[1]?.croppedDataUrl
                        )
                      }
                      className="col-span-2 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#E0A314] bg-[#EEF4FF]/60 text-[#061A40] hover:bg-[#DCE8FF] text-xs font-bold cursor-pointer"
                    >
                      <CreditCard className="w-4 h-4 text-[#0A3282]" />
                      <span>
                        {lang === 'mr'
                          ? 'PVC स्मार्ट कार्ड प्रिंट स्टुडिओत पाठवा'
                          : 'Send to PVC Card Print Studio'}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Interactive Live A4 Sheet Preview (Drag & Scale Document Anywhere on A4!) */}
              {(() => {
                const layout = computeSingleDocA4Rect(
                  activeDoc.outWidth,
                  activeDoc.outHeight,
                  activeDoc.a4Placement
                );
                const hasMovedOrScaled =
                  Math.abs(activeDoc.a4Placement.xMm) > 0.5 ||
                  Math.abs(activeDoc.a4Placement.yMm) > 0.5 ||
                  activeDoc.a4Placement.scalePct !== DEFAULT_SINGLE_A4_PLACEMENT.scalePct;

                const handleStageMove = (e: React.PointerEvent<HTMLDivElement>) => {
                  if (!draggingA4Doc || !a4StageRef.current) return;
                  e.preventDefault();
                  const stageRect = a4StageRef.current.getBoundingClientRect();
                  if (stageRect.width <= 0 || stageRect.height <= 0) return;
                  const dxMm =
                    ((e.clientX - draggingA4Doc.startX) / stageRect.width) * layout.pageWmm;
                  const dyMm =
                    ((e.clientY - draggingA4Doc.startY) / stageRect.height) * layout.pageHmm;
                  updateDocById(activeDoc.id, (prev) => ({
                    ...prev,
                    a4Placement: {
                      ...prev.a4Placement,
                      xMm: Math.round((draggingA4Doc.initXMm + dxMm) * 2) / 2,
                      yMm: Math.round((draggingA4Doc.initYMm + dyMm) * 2) / 2,
                    },
                  }));
                };

                const stopDrag = () => setDraggingA4Doc(null);

                return (
                  <div className="lg:col-span-7 bg-[#0E2552]/10 border border-[#C7DBFF] rounded-2xl p-4 flex flex-col items-center gap-3">
                    <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#061A40]">
                      <span className="inline-flex items-center gap-1.5">
                        <Move className="w-3.5 h-3.5 text-[#0A3282]" />
                        {lang === 'mr'
                          ? 'लाईव्ह A4 पेज प्रिव्ह्यू (पांढरी पार्श्वभूमी) — डॉक्युमेंट ओढून हलवा'
                          : 'Live A4 Sheet Preview (Pure White) — Drag Document to Move'}
                      </span>
                      <div className="flex items-center gap-2">
                        {hasMovedOrScaled && (
                          <button
                            type="button"
                            onClick={() =>
                              updateDocById(activeDoc.id, (prev) => ({
                                ...prev,
                                a4Placement: { ...DEFAULT_SINGLE_A4_PLACEMENT },
                              }))
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#E0A314] text-[11px] font-bold text-[#0A3282] hover:bg-[#EEF4FF] cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            {lang === 'mr' ? 'जागा रीसेट' : 'Reset Position'}
                          </button>
                        )}
                        <span className="font-mono text-[11px] text-[#5B6E8C]">
                          {layout.isLandscape ? 'A4 Landscape' : 'A4 Portrait'}
                        </span>
                      </div>
                    </div>

                    {/* Document Size on A4 Slider (makes dragging around the A4 sheet super practical!) */}
                    <div className="w-full flex items-center gap-3 px-3 py-2 rounded-xl bg-white/85 border border-[#C7DBFF]">
                      <span className="text-[11px] font-bold text-[#061A40] whitespace-nowrap">
                        {lang === 'mr' ? 'A4 वरील आकार:' : 'Size on A4:'}
                      </span>
                      <input
                        type="range"
                        min={30}
                        max={100}
                        value={activeDoc.a4Placement.scalePct}
                        onChange={(e) =>
                          updateDocById(activeDoc.id, (prev) => ({
                            ...prev,
                            a4Placement: {
                              ...prev.a4Placement,
                              scalePct: Number(e.target.value),
                            },
                          }))
                        }
                        className="flex-1"
                      />
                      <span className="font-mono text-xs font-bold text-[#0A3282] w-10 text-right">
                        {activeDoc.a4Placement.scalePct}%
                      </span>
                    </div>

                    {/* Pure White Interactive A4 Sheet */}
                    <div
                      ref={a4StageRef}
                      onPointerMove={handleStageMove}
                      onPointerUp={stopDrag}
                      onPointerCancel={stopDrag}
                      className={`relative bg-white rounded-lg shadow-lg border border-[#CBD8EE] overflow-hidden select-none touch-none ${
                        layout.isLandscape
                          ? 'w-full max-w-[440px] aspect-[297/210]'
                          : 'w-full max-w-[330px] aspect-[210/297]'
                      }`}
                    >
                      {draggingA4Doc && (
                        <>
                          <div className="pointer-events-none absolute inset-y-0 left-1/2 border-l border-dashed border-[#E0A314]/60" />
                          <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-[#E0A314]/60" />
                        </>
                      )}

                      <div
                        onPointerDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          e.currentTarget.setPointerCapture(e.pointerId);
                          setDraggingA4Doc({
                            startX: e.clientX,
                            startY: e.clientY,
                            initXMm: activeDoc.a4Placement.xMm,
                            initYMm: activeDoc.a4Placement.yMm,
                          });
                        }}
                        className={`absolute select-none touch-none group transition-shadow ${
                          draggingA4Doc
                            ? 'cursor-grabbing z-20 ring-2 ring-[#0A3282] shadow-lg'
                            : 'cursor-grab z-10 hover:ring-2 hover:ring-[#E0A314]'
                        }`}
                        style={{
                          left: `${(layout.rect.xMm / layout.pageWmm) * 100}%`,
                          top: `${(layout.rect.yMm / layout.pageHmm) * 100}%`,
                          width: `${(layout.rect.wMm / layout.pageWmm) * 100}%`,
                          height: `${(layout.rect.hMm / layout.pageHmm) * 100}%`,
                        }}
                        title={
                          lang === 'mr'
                            ? 'ओढून A4 पानावर कुठेही हलवा'
                            : 'Drag to move anywhere on the A4 sheet'
                        }
                      >
                        <img
                          src={activeDoc.croppedDataUrl}
                          alt="Draggable document on A4 sheet"
                          draggable={false}
                          className="w-full h-full object-contain pointer-events-none select-none"
                        />
                        <span
                          className={`pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#0A3282]/90 text-[#EEF4FF] text-[9px] font-mono font-bold whitespace-nowrap flex items-center gap-1 transition-opacity ${
                            draggingA4Doc ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                          }`}
                        >
                          <Move className="w-2.5 h-2.5" />
                          {Math.round(layout.rect.xMm)},{Math.round(layout.rect.yMm)}mm
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] text-[#334563] text-center">
                      {lang === 'mr'
                        ? 'टीप: आकार स्लायडरने लहान-मोठे करा आणि डॉक्युमेंट ओढून A4 पानावर कुठेही ठेवा — त्याच जागेवर PDF, JPG व प्रिंट येईल.'
                        : 'Tip: Resize with the slider and drag the document anywhere on the A4 sheet — PDF, JPG & Print export the exact placement.'}
                    </p>
                  </div>
                );
              })()}
            </div>
          </section>
        </div>
      )}

      {/* Print-Only Pure White A4 Sheet */}
      {printSheetUrl && (
        <div className="hidden print:block print-sheet w-full bg-white">
          <img
            src={printSheetUrl}
            alt="Printable A4 Document"
            className="w-full h-auto block mx-auto"
          />
        </div>
      )}

      {/* Full-Screen Zoom 4-Corner Editor Modal */}
      {showCropModal && activeDoc && (
        <QuadCropModal
          lang={lang}
          imageUrl={activeDoc.originalDataUrl}
          initialCorners={activeDoc.corners}
          autoCorners={activeDoc.autoCorners}
          initialRotation={activeDoc.rotation}
          sideLabel={activeDoc.fileName}
          onCancel={() => setShowCropModal(false)}
          onApply={(nextCorners, nextRotation) => {
            setShowCropModal(false);
            rewarpActiveDoc(nextCorners, nextRotation, activeDoc.enhance, true);
          }}
        />
      )}

      {/* Live Camera Capture Modal */}
      {showCameraModal && (
        <CameraCaptureModal
          lang={lang}
          sideLabel={
            isMultiple
              ? lang === 'mr'
                ? 'नवीन कागदपत्र जोडा'
                : 'Add Document Page'
              : lang === 'mr'
                ? 'डॉक्युमेंट स्कॅन'
                : 'Document Scan'
          }
          onClose={() => setShowCameraModal(false)}
          onCaptureFile={(file) => {
            setShowCameraModal(false);
            handleFilesSelected([file]);
          }}
        />
      )}
    </div>
  );
};
