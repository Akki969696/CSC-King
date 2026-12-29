import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  Check,
  CreditCard,
  Download,
  Eraser,
  EyeOff,
  FileDown,
  Grid,
  Image as ImageIcon,
  Move,
  Palette,
  Phone,
  Printer,
  RotateCcw,
  Scissors,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { Lang } from '../data/catalog';
import type { MandalaWatermarkId } from '../data/biodataTemplates';
import {
  CARD_WATERMARK_CHOICES,
  VISITING_CARD_TEMPLATES,
  calculateVisitingCardCompleteness,
  createBlankVisitingCardData,
  createSampleVisitingCardData,
  resolveCardWatermarkId,
  type CardFontScale,
  type CardLogoShape,
  type VisitingCardData,
  type VisitingCardTemplate,
} from '../data/visitingCardTemplates';
import { VisitingCardPreview } from '../components/tools/VisitingCardPreview';
import { MandalaWatermarkSvg } from '../components/tools/MandalaWatermarkSvg';
import {
  exportVisitingCardA4SheetJpg,
  exportVisitingCardA4SheetPdfBytes,
  exportVisitingCardPng,
} from '../utils/visitingCardCanvas';
import { useMakerDownloadGate } from '../hooks/useMakerDownloadGate';
import {
  MakerDownloadGateModal,
  MakerOwnerFreeBadge,
} from '../components/MakerDownloadGateModal';

interface VisitingCardMakerPageProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
}

type CardEditorTab = 'business' | 'contact' | 'design';
type PreviewViewMode = 'single' | 'a4-sheet';

const DRAFT_KEY = 'randivewadi_visiting_card_draft_v1';

function loadDraft(): VisitingCardData {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return createSampleVisitingCardData();
    const parsed = JSON.parse(raw) as Partial<VisitingCardData>;
    return { ...createSampleVisitingCardData(), ...parsed };
  } catch {
    return createSampleVisitingCardData();
  }
}

export const VisitingCardMakerPage: React.FC<VisitingCardMakerPageProps> = ({
  lang,
  onChangeLang,
}) => {
  const downloadGate = useMakerDownloadGate('visiting-card-maker');
  const [data, setData] = useState<VisitingCardData>(loadDraft);
  const [templateId, setTemplateId] = useState<string>(VISITING_CARD_TEMPLATES[0].id);
  const [customPrimary, setCustomPrimary] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<CardEditorTab>('business');
  const [previewMode, setPreviewMode] = useState<PreviewViewMode>('single');
  const [isExporting, setIsExporting] = useState<'png' | 'pdf' | 'a4jpg' | null>(null);
  const [notice, setNotice] = useState('');
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  useEffect(() => {
    try {
      const safe: VisitingCardData = {
        ...data,
        logoDataUrl:
          data.logoDataUrl && data.logoDataUrl.length < 300_000 ? data.logoDataUrl : null,
      };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(safe));
    } catch {
      // ignore storage quota
    }
  }, [data]);

  const baseTemplate = useMemo(
    () => VISITING_CARD_TEMPLATES.find((t) => t.id === templateId) || VISITING_CARD_TEMPLATES[0],
    [templateId]
  );

  const activeTemplate: VisitingCardTemplate = useMemo(() => {
    if (!customPrimary) return baseTemplate;
    return {
      ...baseTemplate,
      primary: baseTemplate.isDark ? baseTemplate.primary : customPrimary,
      surfaceAlt: baseTemplate.isDark ? customPrimary : customPrimary,
    };
  }, [baseTemplate, customPrimary]);

  const completeness = useMemo(() => calculateVisitingCardCompleteness(data), [data]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setNotice('कृपया वैध JPG किंवा PNG लोगो इमेज निवडा.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setData((prev) => ({
          ...prev,
          logoDataUrl: reader.result as string,
          showLogo: true,
        }));
        setNotice('');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const getFileBase = () => {
    const clean = (data.businessName || data.ownerName || 'Visiting_Card')
      .replace(/[^\u0900-\u097Fa-zA-Z0-9\s_-]/g, '')
      .trim()
      .replace(/\s+/g, '_')
      .slice(0, 38);
    return clean || 'Visiting_Card';
  };

  const runSinglePngExport = async () => {
    setIsExporting('png');
    setNotice('');
    try {
      const pngUrl = await exportVisitingCardPng(data, activeTemplate);
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `${getFileBase()}_HD_Card.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setNotice('HD डिजीटल व्हिजिटिंग कार्ड (PNG) यशस्वीरित्या डाउनलोड झाले!');
    } catch {
      setNotice('कार्ड डाउनलोड करताना अडचण आली. कृपया पुन्हा प्रयत्न करा.');
    } finally {
      setIsExporting(null);
    }
  };

  const handleDownloadSinglePng = () => {
    void downloadGate.requestDownload('png', runSinglePngExport);
  };

  const runA4PdfExport = async () => {
    setIsExporting('pdf');
    setNotice('');
    try {
      const pdfBytes = await exportVisitingCardA4SheetPdfBytes(data, activeTemplate);
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${getFileBase()}_10Cards_A4.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      setNotice('१० कार्ड्सची HD A4 प्रिंट PDF यशस्वीरित्या डाउनलोड झाली!');
    } catch {
      setNotice('A4 PDF तयार करताना अडचण आली. कृपया पुन्हा प्रयत्न करा.');
    } finally {
      setIsExporting(null);
    }
  };

  const handleDownloadA4Pdf = () => {
    void downloadGate.requestDownload('pdf', runA4PdfExport);
  };

  const runA4JpgExport = async () => {
    setIsExporting('a4jpg');
    setNotice('');
    try {
      const jpgUrl = await exportVisitingCardA4SheetJpg(data, activeTemplate);
      const a = document.createElement('a');
      a.href = jpgUrl;
      a.download = `${getFileBase()}_10Cards_A4.jpg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setNotice('१० कार्ड्सची A4 JPG शीट यशस्वीरित्या डाउनलोड झाली!');
    } catch {
      setNotice('A4 JPG तयार करताना अडचण आली.');
    } finally {
      setIsExporting(null);
    }
  };

  const handleDownloadA4Jpg = () => {
    void downloadGate.requestDownload('jpg', runA4JpgExport);
  };

  const handleDirectPrint = () => {
    void downloadGate.requestDownload('print', () => {
      setPreviewMode('a4-sheet');
      setTimeout(() => window.print(), 120);
    });
  };

  const colorSwatches = [
    { label: 'मूळ रंग', color: null as string | null },
    { label: 'बरगंडी', color: '#0A3282' },
    { label: 'नेव्ही', color: '#13294B' },
    { label: 'भगवा', color: '#B44108' },
    { label: 'हिरवा', color: '#0F5132' },
    { label: 'रॉयल निळा', color: '#1D4ED8' },
    { label: 'जांभळा', color: '#4A1857' },
    { label: 'तांबूस', color: '#6D3418' },
  ];

  const editorTabs: { id: CardEditorTab; labelMr: string; icon: React.ReactNode }[] = [
    { id: 'business', labelMr: 'व्यवसाय व नाव', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'contact', labelMr: 'संपर्क व सेवा', icon: <Phone className="w-4 h-4" /> },
    { id: 'design', labelMr: 'लोगो व डिझाईन', icon: <Sparkles className="w-4 h-4" /> },
  ];

  return (
    <div className="aurora-canvas text-[#0A1931] min-h-screen flex flex-col">
      {/* GPU-Light Ambient Aurora Mesh */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden no-print">
        <div
          className="aurora-orb-a absolute -top-36 -left-24 w-[48rem] h-[48rem] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(13,71,161,0.16) 0%, rgba(56,132,255,0.14) 42%, transparent 70%)',
          }}
        />
        <div
          className="aurora-orb-b absolute top-16 -right-32 w-[44rem] h-[44rem] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(224,163,20,0.16) 0%, rgba(13,71,161,0.12) 44%, transparent 70%)',
          }}
        />
        <div
          className="aurora-orb-c absolute -bottom-44 left-1/3 w-[50rem] h-[46rem] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(158,192,250,0.36) 0%, rgba(224,163,20,0.10) 46%, transparent 72%)',
          }}
        />
      </div>

      {/* Top Navigation Header */}
      <header className="sticky top-0 z-40 aurora-header no-print">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="glass-spotlight glass-spotlight-surface inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold text-[#0A3282] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{lang === 'mr' ? 'डॅशबोर्डकडे परत' : 'Back to Dashboard'}</span>
            </Link>

            <div className="hidden sm:flex items-center gap-2.5 min-w-0 pl-2 border-l border-[#CBD8EE]/80">
              <div className="w-8 h-8 rounded-lg bg-[#0A3282] text-[#EEF4FF] flex items-center justify-center shrink-0">
                <CreditCard className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-extrabold tracking-tight text-[#061A40] truncate">
                  व्हिजिटिंग कार्ड मेकर (Visiting Card Maker)
                </p>
                <p className="text-[11px] text-[#5B6E8C] truncate">
                  CSC King, रणदिवेवाडी · १० व्यावसायिक टेम्पलेट्स
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadA4Pdf}
              disabled={isExporting !== null}
              className="glass-spotlight glass-spotlight-primary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <FileDown className="w-4 h-4 text-[#9EC0FA]" />
              <span>
                {isExporting === 'pdf'
                  ? 'PDF तयार होत आहे...'
                  : downloadGate.isAdmin
                  ? 'A4 PDF डाउनलोड (मोफत)'
                  : 'A4 PDF डाउनलोड (₹2)'}
              </span>
            </button>

            <div
              className="hidden md:inline-flex items-center p-1 aurora-segmented rounded-xl shrink-0"
              role="group"
              aria-label="Language switch"
            >
              <button
                type="button"
                onClick={() => onChangeLang('mr')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
                  lang === 'mr' ? 'bg-[#0A3282] text-[#EEF4FF]' : 'text-[#334563]'
                }`}
              >
                मराठी
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
                  lang === 'en' ? 'bg-[#0A3282] text-[#EEF4FF]' : 'text-[#334563]'
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 py-6 md:py-8 space-y-6">
        {/* Hero Header + Live Completeness Tracker */}
        <section className="no-print aurora-glass rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0A3282]">
              <CreditCard className="w-4 h-4" />
              <span>व्हिजिटिंग कार्ड डिझाईन स्टुडिओ · 90 × 54 mm मानक आकार</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#061A40]">
              व्हिजिटिंग कार्ड मेकर (Visiting Card Maker)
            </h1>
            <p className="text-xs sm:text-sm text-[#334563] leading-relaxed">
              १० आकर्षक व्यावसायिक मराठी टेम्पलेट्समधून निवडा, दुकानाचा लोगो, नाव, सेवा व संपर्क भरा आणि WhatsApp साठी HD डिजीटल कार्ड किंवा थेट १० कार्ड्सची A4 प्रिंट शीट (PDF/JPG) तयार करा.
            </p>
          </div>

          <div className="w-full lg:w-72 shrink-0 bg-white/80 border border-[#DCE8FF] rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[#061A40]">कार्ड माहिती पूर्णता</span>
              <span className="font-mono text-[#0A3282]">
                {completeness.percent}% ({completeness.filled}/{completeness.total})
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#EEF4FF] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${completeness.percent}%`,
                  background: 'linear-gradient(90deg, #0A3282 0%, #E0A314 100%)',
                }}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#334563]">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0A3282] shrink-0" />
                <span>
                  {downloadGate.isAdmin
                    ? 'Owner मोफत डाउनलोड सक्रिय'
                    : 'डिझाईन मोफत · HD डाउनलोड ₹2'}
                </span>
              </div>
              <MakerOwnerFreeBadge isAdmin={downloadGate.isAdmin} lang={lang} />
            </div>
          </div>
        </section>

        {/* 10 Visiting Card Templates Visual Gallery + Watermark Controls */}
        <section
          aria-label="१० व्हिजिटिंग कार्ड टेम्पलेट्स"
          className="no-print aurora-glass-strong rounded-3xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base sm:text-lg font-extrabold text-[#061A40]">
                १. व्यावसायिक टेम्पलेट निवडा ({VISITING_CARD_TEMPLATES.length} प्रकार)
              </h2>
              <p className="text-xs text-[#334563]">
                कोणत्याही डिझाईनवर क्लिक करताच उजवीकडील लाईव्ह प्रिव्ह्यू लगेच बदलेल.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#163C7A] mr-1">
                <Palette className="w-3.5 h-3.5" />
                <span>रंग:</span>
              </span>
              {colorSwatches.map((sw) => {
                const isSelected = customPrimary === sw.color;
                return (
                  <button
                    key={sw.label}
                    type="button"
                    onClick={() => setCustomPrimary(sw.color)}
                    title={sw.label}
                    className={`h-6 px-2 rounded-lg text-[11px] font-bold flex items-center gap-1 border transition-transform cursor-pointer ${
                      isSelected
                        ? 'border-[#061A40] ring-2 ring-[#0A3282]/35 scale-105 bg-white text-[#061A40]'
                        : 'border-[#CBD8EE] bg-white/80 text-[#334563] hover:scale-105'
                    }`}
                  >
                    {sw.color ? (
                      <span
                        className="w-3 h-3 rounded-full inline-block border border-black/15"
                        style={{ backgroundColor: sw.color }}
                      />
                    ) : null}
                    <span>{sw.color ? '' : sw.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {VISITING_CARD_TEMPLATES.map((tpl, idx) => {
              const isSelected = tpl.id === templateId;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setTemplateId(tpl.id);
                    setCustomPrimary(null);
                  }}
                  className={`group text-left rounded-2xl p-2 border transition-all cursor-pointer flex flex-col gap-2 ${
                    isSelected
                      ? 'bg-white border-[#0A3282] ring-2 ring-[#0A3282]/40 shadow-md'
                      : 'bg-white/75 border-[#DCE8FF] hover:border-[#E0A314] hover:bg-white'
                  }`}
                >
                  <div className="relative w-full rounded-lg overflow-hidden border border-black/10">
                    <VisitingCardPreview data={data} template={tpl} compact />
                    {isSelected && (
                      <span className="absolute top-1.5 right-1.5 z-20 w-5 h-5 rounded-full bg-[#0A3282] text-white flex items-center justify-center shadow">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 px-0.5">
                    <p className="text-xs font-extrabold text-[#0A1931] truncate">
                      {idx + 1}. {tpl.nameMr}
                    </p>
                    <p className="text-[10px] text-[#5B6E8C] truncate">{tpl.subtitleMr}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Subtle Mandala Watermark Picker */}
          <div className="pt-4 border-t border-[#DCE8FF] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#061A40]">
                <Sparkles className="w-3.5 h-3.5 text-[#0A3282]" />
                <span>वॉटरमार्क:</span>
              </span>

              <button
                type="button"
                onClick={() => setData((p) => ({ ...p, watermarkStyle: 'auto' }))}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                  data.watermarkStyle === 'auto'
                    ? 'bg-[#0A3282] text-white border-[#0A3282]'
                    : 'bg-white/80 text-[#061A40] border-[#DCE8FF]'
                }`}
              >
                टेम्पलेटनुसार
              </button>

              {CARD_WATERMARK_CHOICES.map((wm) => {
                const active = data.watermarkStyle === wm.id;
                const autoMatch =
                  data.watermarkStyle === 'auto' &&
                  resolveCardWatermarkId(data, activeTemplate) === wm.id;
                return (
                  <button
                    key={wm.id}
                    type="button"
                    onClick={() =>
                      setData((p) => ({
                        ...p,
                        watermarkStyle: wm.id as MandalaWatermarkId,
                      }))
                    }
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      active
                        ? 'bg-[#0A3282] text-white border-[#0A3282]'
                        : autoMatch
                        ? 'bg-[#FFF0F7] text-[#0A3282] border-[#E0A314]'
                        : 'bg-white/80 text-[#061A40] border-[#DCE8FF] hover:border-[#E0A314]'
                    }`}
                  >
                    {wm.id === 'none' ? (
                      <EyeOff className="w-3 h-3" />
                    ) : (
                      <MandalaWatermarkSvg
                        styleId={wm.id}
                        primary={active ? '#EEF4FF' : activeTemplate.primary}
                        accent={active ? '#9EC0FA' : activeTemplate.accent}
                        opacity={0.9}
                        className="w-4 h-4"
                      />
                    )}
                    <span>{wm.labelMr}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold text-[#5B6E8C]">पारदर्शकता:</span>
                {[
                  { label: 'हलका', value: 0.05 },
                  { label: 'मध्यम', value: 0.09 },
                  { label: 'ठळक', value: 0.15 },
                ].map((op) => {
                  const active = Math.abs((data.watermarkOpacity ?? 0.09) - op.value) < 0.015;
                  return (
                    <button
                      key={op.label}
                      type="button"
                      onClick={() => setData((p) => ({ ...p, watermarkOpacity: op.value }))}
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                        active
                          ? 'bg-[#0A3282] text-white border-[#0A3282]'
                          : 'bg-white/85 text-[#334563] border-[#DCE8FF]'
                      }`}
                    >
                      {op.label}
                    </button>
                  );
                })}
              </div>

              {resolveCardWatermarkId(data, activeTemplate) !== 'none' && (
                <div className="flex flex-wrap items-center gap-2 pl-2 border-l border-[#DCE8FF]">
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#061A40]">
                    <span>आकार:</span>
                    <input
                      type="range"
                      min={0.5}
                      max={1.7}
                      step={0.05}
                      value={data.watermarkScale ?? 1}
                      onChange={(e) =>
                        setData((p) => ({
                          ...p,
                          watermarkScale: parseFloat(e.target.value),
                        }))
                      }
                      className="w-20 accent-[#0A3282] cursor-pointer"
                    />
                    <span className="font-mono text-[#0A3282] w-8">
                      {Math.round((data.watermarkScale ?? 1) * 100)}%
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={() =>
                      setData((p) => ({ ...p, watermarkX: 50, watermarkY: 50 }))
                    }
                    className="px-2 py-1 rounded-lg text-[11px] font-bold border border-[#DCE8FF] bg-white/85 text-[#061A40] hover:border-[#E0A314] cursor-pointer"
                  >
                    मध्यभागी
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setData((p) => ({
                        ...p,
                        watermarkX: null,
                        watermarkY: null,
                        watermarkScale: 1,
                      }))
                    }
                    className="px-2 py-1 rounded-lg text-[11px] font-bold border border-[#DCE8FF] bg-white/85 text-[#0A3282] hover:border-[#E0A314] cursor-pointer"
                  >
                    मूळ जागी
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Main 2-Column Workspace: Left Form + Right Sticky Live Preview */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Form Editor */}
          <div className="no-print lg:col-span-5 aurora-glass-strong rounded-3xl p-4 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#DCE8FF]">
              <h2 className="font-display text-base sm:text-lg font-extrabold text-[#061A40]">
                २. कार्ड माहिती भरा
              </h2>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setData(createSampleVisitingCardData())}
                  className="glass-spotlight glass-spotlight-surface inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-[#0A3282] cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>नमुना भरा</span>
                </button>
                <button
                  type="button"
                  onClick={() => setData(createBlankVisitingCardData())}
                  className="glass-spotlight glass-spotlight-surface inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-[#334563] cursor-pointer whitespace-nowrap"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>रिकामे करा</span>
                </button>
              </div>
            </div>

            {/* Editor Tabs */}
            <div className="grid grid-cols-3 gap-2 p-1.5 aurora-segmented rounded-2xl">
              {editorTabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`glass-spotlight flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
                      active ? 'glass-spotlight-primary text-white shadow' : 'text-[#334563]'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.labelMr}</span>
                  </button>
                );
              })}
            </div>

            {activeTab === 'business' && (
              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#0A3282] mb-1">
                    दुकानाचे / व्यवसायाचे नाव
                  </label>
                  <input
                    type="text"
                    value={data.businessName}
                    onChange={(e) => setData((p) => ({ ...p, businessName: e.target.value }))}
                    placeholder="उदा. CSC King"
                    className="w-full px-3.5 py-2.5 text-sm font-bold text-[#0A1931] bg-white border border-[#9EC0FA] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A3282]/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0A3282] mb-1">
                    उपशीर्षक / टॅगलाईन (Tagline)
                  </label>
                  <input
                    type="text"
                    value={data.tagline}
                    onChange={(e) => setData((p) => ({ ...p, tagline: e.target.value }))}
                    placeholder="उदा. अधिकृत CSC व सर्व शासकीय ऑनलाईन सेवा"
                    className="w-full px-3.5 py-2.5 text-sm font-medium text-[#0A1931] bg-white border border-[#CBD8EE] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A3282]/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0A3282] mb-1">
                    मालकाचे / संचालकाचे नाव
                  </label>
                  <input
                    type="text"
                    value={data.ownerName}
                    onChange={(e) => setData((p) => ({ ...p, ownerName: e.target.value }))}
                    placeholder="उदा. अक्षय अशोक सावंत"
                    className="w-full px-3.5 py-2.5 text-sm font-bold text-[#0A1931] bg-white border border-[#9EC0FA] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A3282]/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0A3282] mb-1">
                    पदनाम (Designation)
                  </label>
                  <input
                    type="text"
                    value={data.designation}
                    onChange={(e) => setData((p) => ({ ...p, designation: e.target.value }))}
                    placeholder="उदा. अधिकृत केंद्र संचालक / प्रोप्रा."
                    className="w-full px-3.5 py-2.5 text-sm font-medium text-[#0A1931] bg-white border border-[#CBD8EE] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A3282]/30"
                  />
                </div>
              </div>
            )}

            {activeTab === 'contact' && (
              <div className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#0A3282] mb-1">
                      मोबाईल क्रमांक १
                    </label>
                    <input
                      type="text"
                      value={data.phone1}
                      onChange={(e) => setData((p) => ({ ...p, phone1: e.target.value }))}
                      placeholder="+91 8530838781"
                      className="w-full px-3.5 py-2 text-sm font-medium text-[#0A1931] bg-white border border-[#CBD8EE] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A3282]/30"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#0A3282] mb-1">
                      मोबाईल २ / कामाची वेळ
                    </label>
                    <input
                      type="text"
                      value={data.phone2}
                      onChange={(e) => setData((p) => ({ ...p, phone2: e.target.value }))}
                      placeholder="सकाळी ९ ते रात्री ८"
                      className="w-full px-3.5 py-2 text-sm font-medium text-[#0A1931] bg-white border border-[#CBD8EE] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A3282]/30"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0A3282] mb-1">
                    ईमेल किंवा वेबसाईट (ऐच्छिक)
                  </label>
                  <input
                    type="text"
                    value={data.emailOrWeb}
                    onChange={(e) => setData((p) => ({ ...p, emailOrWeb: e.target.value }))}
                    placeholder="example@gmail.com"
                    className="w-full px-3.5 py-2 text-sm font-medium text-[#0A1931] bg-white border border-[#CBD8EE] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A3282]/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0A3282] mb-1">
                    दुकानाचा / ऑफिसचा पत्ता
                  </label>
                  <textarea
                    rows={2}
                    value={data.address}
                    onChange={(e) => setData((p) => ({ ...p, address: e.target.value }))}
                    placeholder="मु. पो. रणदिवेवाडी, महाराष्ट्र"
                    className="w-full px-3.5 py-2 text-sm font-medium text-[#0A1931] bg-white border border-[#CBD8EE] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A3282]/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0A3282] mb-1">
                    प्रमुख सेवांची ओळ (Services Strip)
                  </label>
                  <textarea
                    rows={2}
                    value={data.servicesLine}
                    onChange={(e) => setData((p) => ({ ...p, servicesLine: e.target.value }))}
                    placeholder="७/१२ उतारा · आधार व पॅन · दाखले · झेरॉक्स व प्रिंट"
                    className="w-full px-3.5 py-2 text-sm font-medium text-[#0A1931] bg-white border border-[#CBD8EE] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A3282]/30"
                  />
                </div>
              </div>
            )}

            {activeTab === 'design' && (
              <div className="space-y-4">
                {/* Logo Upload */}
                <div className="bg-white/85 border border-[#DCE8FF] rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#061A40]">
                      व्यवसाय लोगो / फोटो
                    </span>
                    <button
                      type="button"
                      onClick={() => setData((p) => ({ ...p, showLogo: !p.showLogo }))}
                      className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                        data.showLogo ? 'bg-[#0A3282] text-white' : 'bg-[#EEF4FF] text-[#334563]'
                      }`}
                    >
                      {data.showLogo ? 'लोगो चालू' : 'लोगो बंद'}
                    </button>
                  </div>

                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="glass-spotlight glass-spotlight-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{data.logoDataUrl ? 'लोगो बदला' : 'लोगो अपलोड करा'}</span>
                    </button>
                    {data.logoDataUrl && (
                      <button
                        type="button"
                        onClick={() => setData((p) => ({ ...p, logoDataUrl: null }))}
                        className="px-3 py-2 rounded-xl text-xs font-bold text-[#A31621] bg-[#FCEBE9] cursor-pointer"
                      >
                        लोगो काढा
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-[11px] font-bold text-[#5B6E8C]">लोगो आकार:</span>
                    {(
                      [
                        { id: 'circle', label: 'गोल' },
                        { id: 'rounded', label: 'गोल कडा' },
                        { id: 'square', label: 'चौकोनी' },
                      ] as { id: CardLogoShape; label: string }[]
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setData((p) => ({ ...p, logoShape: s.id }))}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                          data.logoShape === s.id
                            ? 'bg-[#0A3282] text-white border-[#0A3282]'
                            : 'bg-white text-[#334563] border-[#DCE8FF]'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Font Size + Cut Guides */}
                <div className="bg-white/85 border border-[#DCE8FF] rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#061A40]">अक्षरांचा आकार</span>
                    <div className="inline-flex gap-1.5">
                      {(
                        [
                          { id: 'compact', label: 'लहान' },
                          { id: 'standard', label: 'मध्यम' },
                          { id: 'large', label: 'मोठा' },
                        ] as { id: CardFontScale; label: string }[]
                      ).map((fs) => (
                        <button
                          key={fs.id}
                          type="button"
                          onClick={() => setData((p) => ({ ...p, fontSize: fs.id }))}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                            data.fontSize === fs.id
                              ? 'bg-[#0A3282] text-white border-[#0A3282]'
                              : 'bg-white text-[#334563] border-[#DCE8FF]'
                          }`}
                        >
                          {fs.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#EEF4FF] flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#061A40]">
                      <Scissors className="w-3.5 h-3.5 text-[#0A3282]" />
                      <span>A4 शीटवर कटिंग मार्गदर्शक रेषा</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setData((p) => ({ ...p, showCutGuides: !p.showCutGuides }))}
                      className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                        data.showCutGuides
                          ? 'bg-[#0A3282] text-white'
                          : 'bg-[#EEF4FF] text-[#334563]'
                      }`}
                    >
                      {data.showCutGuides ? 'चालू' : 'बंद'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Sticky Live Preview (Single Card & 10-Up A4 Sheet) + Downloads */}
          <div className="lg:col-span-7 lg:sticky lg:top-20 space-y-4">
            <div className="no-print aurora-glass-strong rounded-3xl p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-extrabold text-[#061A40]">
                    ३. लाईव्ह व्हिजिटिंग कार्ड प्रिव्ह्यू
                  </h2>
                  <p className="text-xs text-[#5B6E8C]">
                    टेम्पलेट: <span className="font-bold text-[#0A3282]">{activeTemplate.nameMr}</span> · मानक 90 × 54 mm
                  </p>
                </div>

                {/* View Mode Toggle: Single Digital Card vs 10-Up A4 Print Sheet */}
                <div className="inline-flex items-center p-1 aurora-segmented rounded-xl">
                  <button
                    type="button"
                    onClick={() => setPreviewMode('single')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                      previewMode === 'single'
                        ? 'bg-[#0A3282] text-white shadow-sm'
                        : 'text-[#334563]'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>सिंगल कार्ड</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('a4-sheet')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                      previewMode === 'a4-sheet'
                        ? 'bg-[#0A3282] text-white shadow-sm'
                        : 'text-[#334563]'
                    }`}
                  >
                    <Grid className="w-3.5 h-3.5" />
                    <span>A4 शीट (10 कार्ड्स)</span>
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={handleDownloadSinglePng}
                  disabled={isExporting !== null}
                  className="glass-spotlight glass-spotlight-primary inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-4 h-4 text-[#9EC0FA]" />
                  <span>{isExporting === 'png' ? 'तयार होत आहे...' : 'HD कार्ड PNG'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadA4Pdf}
                  disabled={isExporting !== null}
                  className="glass-spotlight glass-spotlight-amber inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  <FileDown className="w-4 h-4 text-[#DCE8FF]" />
                  <span>{isExporting === 'pdf' ? 'तयार होत आहे...' : '10 कार्ड A4 PDF'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadA4Jpg}
                  disabled={isExporting !== null}
                  className="glass-spotlight glass-spotlight-surface inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-extrabold text-[#061A40] whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  <ImageIcon className="w-4 h-4 text-[#0A3282]" />
                  <span>{isExporting === 'a4jpg' ? 'तयार होत आहे...' : 'A4 JPG शीट'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDirectPrint}
                  className="glass-spotlight glass-spotlight-surface inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-extrabold text-[#061A40] whitespace-nowrap cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-[#0A3282]" />
                  <span>थेट A4 प्रिंट</span>
                </button>
              </div>

              {notice && (
                <p className="text-xs font-bold text-[#0F5132] bg-[#E8F5EC] border border-[#0F5132]/25 rounded-xl px-3 py-2">
                  {notice}
                </p>
              )}
            </div>

            {/* Live Preview Container */}
            <div className="aurora-glass rounded-3xl p-4 sm:p-6 print:p-0 print:bg-white print:border-0 print:shadow-none">
              {previewMode === 'single' ? (
                <div className="max-w-[580px] mx-auto space-y-3">
                  <div className="rounded-xl overflow-hidden shadow-2xl ring-1 ring-black/10">
                    <VisitingCardPreview
                      data={data}
                      template={activeTemplate}
                      interactiveWatermark
                      onMoveWatermark={(xPct, yPct) =>
                        setData((prev) => ({ ...prev, watermarkX: xPct, watermarkY: yPct }))
                      }
                    />
                  </div>
                  <p className="text-center text-xs text-[#163C7A] font-medium no-print flex items-center justify-center gap-1.5">
                    <Move className="w-3.5 h-3.5 text-[#0A3282] shrink-0" />
                    <span>
                      प्रिव्ह्यूमधील मंडला वॉटरमार्क माऊस किंवा बोटाने ओढून कार्डवर कुठेही हलवा (PNG व A4 PDF मध्ये अचूक त्याच जागी सेव्ह होईल).
                    </span>
                  </p>
                </div>
              ) : (
                <div className="print-sheet bg-white w-full aspect-[210/297] mx-auto p-[5.5%] shadow-xl border border-[#CBD8EE] grid grid-cols-2 grid-rows-5 gap-[2.2%] items-center justify-items-center">
                  {Array.from({ length: 10 }).map((_, idx) => (
                    <div
                      key={idx}
                      className={`w-full overflow-hidden ${
                        data.showCutGuides ? 'border border-dashed border-neutral-400' : ''
                      }`}
                    >
                      <VisitingCardPreview data={data} template={activeTemplate} compact />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Bottom Back Navigation */}
        <div className="flex justify-center pt-2 no-print">
          <Link
            to="/"
            className="glass-spotlight glass-spotlight-surface inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-[#061A40] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#0A3282]" />
            <span>{lang === 'mr' ? 'मुख्य डॅशबोर्डवर परत जा' : 'Back to Dashboard'}</span>
          </Link>
        </div>
      </main>

      <MakerDownloadGateModal toolId="visiting-card-maker" lang={lang} gate={downloadGate} />
    </div>
  );
};
