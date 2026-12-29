import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  Check,
  Download,
  Eye,
  EyeOff,
  FileDown,
  FileText,
  Grid2x2,
  Heart,
  Image as ImageIcon,
  Maximize2,
  Move,
  Palette,
  Redo2,
  RotateCcw,
  Search,
  Share2,
  Sliders,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import type { Lang } from '../data/catalog';
import {
  BG_COLOR_SWATCHES,
  DRAGGABLE_BLOCK_LABELS,
  HEADING_PRESETS,
  MANTRA_PRESETS,
  MESSAGE_PRESETS,
  TEXT_COLOR_SWATCHES,
  WEDDING_CATEGORIES,
  WEDDING_FONTS,
  WEDDING_TEMPLATES,
  createDefaultWeddingData,
  createEmptyBlocks,
} from './templates';
import type {
  DraggableBlockId,
  WeddingCategory,
  WeddingFontId,
  WeddingInvitationData,
  WeddingPhotoShape,
  WeddingTemplate,
  WeddingTextAlign,
} from './types';
import { WeddingCardCanvas } from './WeddingCardCanvas';
import {
  exportWeddingCardJpg,
  exportWeddingCardPdf,
  exportWeddingCardPng,
  shareWeddingCardWhatsApp,
} from './exportWeddingCard';
import { useMakerDownloadGate } from '../hooks/useMakerDownloadGate';
import {
  MakerDownloadGateModal,
  MakerOwnerFreeBadge,
} from '../components/MakerDownloadGateModal';

interface MarathiWeddingMakerPageProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
}

type PageView = 'gallery' | 'editor';
type EditorTab = 'details' | 'style' | 'photo';

const DRAFT_KEY = 'randivewadi_wedding_invitation_draft_v1';
const FAVS_KEY = 'randivewadi_wedding_invitation_favs_v1';
const MAX_HISTORY = 35;

function loadDraft(): WeddingInvitationData {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return createDefaultWeddingData();
    const parsed = JSON.parse(raw) as Partial<WeddingInvitationData>;
    const def = createDefaultWeddingData();
    return {
      ...def,
      ...parsed,
      blocks: {
        ...createEmptyBlocks(),
        ...(parsed.blocks || {}),
      },
    };
  } catch {
    return createDefaultWeddingData();
  }
}

function loadFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAVS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const MarathiWeddingMakerPage: React.FC<MarathiWeddingMakerPageProps> = ({
  lang,
  onChangeLang,
}) => {
  const isMr = lang === 'mr';
  const downloadGate = useMakerDownloadGate('wedding-invitation');

  // View & Gallery state
  const [view, setView] = useState<PageView>('gallery');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<WeddingCategory>('all');
  const [favorites, setFavorites] = useState<string[]>(loadFavorites);
  const [previewModalTemplate, setPreviewModalTemplate] = useState<WeddingTemplate | null>(null);
  const [showFullPreview, setShowFullPreview] = useState(false);

  // Active template & Undo/Redo history state
  const [templateId, setTemplateId] = useState<string>(WEDDING_TEMPLATES[0].id);
  const [history, setHistory] = useState<{
    past: WeddingInvitationData[];
    present: WeddingInvitationData;
    future: WeddingInvitationData[];
  }>(() => ({
    past: [],
    present: loadDraft(),
    future: [],
  }));

  const data = history.present;

  // Editor UI state
  const [editorTab, setEditorTab] = useState<EditorTab>('details');
  const [mobilePane, setMobilePane] = useState<'edit' | 'preview'>('edit');
  const [selectedBlock, setSelectedBlock] = useState<DraggableBlockId | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [exportingKind, setExportingKind] = useState<'png' | 'jpg' | 'pdf' | 'wa' | null>(null);
  const [statusNotice, setStatusNotice] = useState('');

  const exportStageRef = useRef<HTMLDivElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const preDragSnapshotRef = useRef<WeddingInvitationData | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [view]);

  // Persist draft safely to localStorage
  useEffect(() => {
    try {
      const safeCopy: WeddingInvitationData = {
        ...data,
        photoDataUrl:
          data.photoDataUrl && data.photoDataUrl.length < 350_000
            ? data.photoDataUrl
            : null,
      };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(safeCopy));
    } catch {
      // Ignore quota errors
    }
  }, [data]);

  // Persist favorites
  useEffect(() => {
    try {
      localStorage.setItem(FAVS_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore storage errors
    }
  }, [favorites]);

  const activeTemplate = useMemo(
    () => WEDDING_TEMPLATES.find((t) => t.id === templateId) || WEDDING_TEMPLATES[0],
    [templateId]
  );

  // Push immutable change to undo/redo history
  const commitChange = useCallback(
    (updater: (prev: WeddingInvitationData) => WeddingInvitationData) => {
      setHistory((h) => {
        const next = updater(h.present);
        if (next === h.present) return h;
        const nextPast = [...h.past, h.present].slice(-MAX_HISTORY);
        return { past: nextPast, present: next, future: [] };
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.past.length === 0) return h;
      const previous = h.past[h.past.length - 1];
      return {
        past: h.past.slice(0, -1),
        present: previous,
        future: [h.present, ...h.future].slice(0, MAX_HISTORY),
      };
    });
  }, []);

  const handleRedo = useCallback(() => {
    setHistory((h) => {
      if (h.future.length === 0) return h;
      const next = h.future[0];
      return {
        past: [...h.past, h.present].slice(-MAX_HISTORY),
        present: next,
        future: h.future.slice(1),
      };
    });
  }, []);

  // Keyboard shortcuts Ctrl+Z / Ctrl+Y inside editor
  useEffect(() => {
    if (view !== 'editor') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const isMod = e.ctrlKey || e.metaKey;
      if (!isMod) return;
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA') return;
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [view, handleUndo, handleRedo]);

  // Smooth live dragging without flooding history stack — commits one undo entry on pointer up
  const handleMoveBlock = useCallback((id: DraggableBlockId, dx: number, dy: number) => {
    setHistory((h) => {
      if (!preDragSnapshotRef.current) {
        preDragSnapshotRef.current = h.present;
      }
      const next: WeddingInvitationData = {
        ...h.present,
        blocks: {
          ...h.present.blocks,
          [id]: {
            ...(h.present.blocks[id] || { dx: 0, dy: 0 }),
            dx,
            dy,
          },
        },
      };
      return { ...h, present: next };
    });
  }, []);

  const handleDragEnd = useCallback(() => {
    if (!preDragSnapshotRef.current) return;
    const snap = preDragSnapshotRef.current;
    preDragSnapshotRef.current = null;
    setHistory((h) => ({
      past: [...h.past, snap].slice(-MAX_HISTORY),
      present: h.present,
      future: [],
    }));
  }, []);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleUseTemplate = (tpl: WeddingTemplate) => {
    const prevLayout = activeTemplate.layoutMode;
    setTemplateId(tpl.id);
    commitChange((prev) => ({
      ...prev,
      fontId: tpl.defaultFontId,
      customBgColor: null,
      customTextColor: null,
      customAccentColor: null,
      showPhoto: tpl.defaultShowPhoto ? true : prev.showPhoto,
      blocks: prevLayout !== tpl.layoutMode ? createEmptyBlocks() : prev.blocks,
    }));
    setPreviewModalTemplate(null);
    setView('editor');
    setStatusNotice('');
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setStatusNotice(
        isMr ? 'कृपया वैध JPG किंवा PNG फोटो निवडा.' : 'Please select a valid JPG or PNG image.'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        commitChange((prev) => ({
          ...prev,
          photoDataUrl: reader.result as string,
          showPhoto: true,
        }));
        setStatusNotice('');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const updateSelectedBlockStyle = (
    id: DraggableBlockId,
    patch: Partial<{ dx: number; dy: number; fontSizeScale: number; color: string | undefined; align: WeddingTextAlign }>
  ) => {
    commitChange((prev) => ({
      ...prev,
      blocks: {
        ...prev.blocks,
        [id]: {
          ...(prev.blocks[id] || { dx: 0, dy: 0 }),
          ...patch,
        },
      },
    }));
  };

  const executeCleanExport = async (kind: 'png' | 'jpg' | 'pdf' | 'wa') => {
    const stage = exportStageRef.current;
    if (!stage) {
      setStatusNotice(
        isMr
          ? 'कृपया आधी एडिटरमध्ये कार्ड उघडा.'
          : 'Please open the card preview first.'
      );
      return;
    }

    setExportingKind(kind);
    setStatusNotice('');
    setIsCapturing(true);

    // Wait 2 animation frames so selection highlights hide completely before capture
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );

    const fileBase = `${data.brideName}_${data.groomName}_Lagnapatrika`;
    const bg = data.customBgColor || activeTemplate.bgColor;

    try {
      if (kind === 'png') {
        await exportWeddingCardPng(stage, fileBase, bg);
        setStatusNotice(
          isMr
            ? 'HD PNG लग्नपत्रिका (वॉटरमार्कशिवाय) यशस्वीरित्या डाउनलोड झाली!'
            : 'HD PNG wedding card downloaded without watermark!'
        );
      } else if (kind === 'jpg') {
        await exportWeddingCardJpg(stage, fileBase, bg);
        setStatusNotice(
          isMr
            ? 'HD JPG लग्नपत्रिका (WhatsApp साठी योग्य) यशस्वीरित्या डाउनलोड झाली!'
            : 'HD JPG wedding card downloaded!'
        );
      } else if (kind === 'pdf') {
        await exportWeddingCardPdf(stage, fileBase, bg);
        setStatusNotice(
          isMr
            ? 'प्रिंट-क्वालिटी PDF लग्नपत्रिका यशस्वीरित्या डाउनलोड झाली!'
            : 'Print-quality PDF wedding card downloaded!'
        );
      } else {
        const mode = await shareWeddingCardWhatsApp(stage, data, bg);
        setStatusNotice(
          mode === 'native-share'
            ? isMr
              ? 'लग्नपत्रिका शेअर मेन्यू उघडला आहे!'
              : 'Share menu opened with HD card!'
            : isMr
            ? 'WhatsApp निमंत्रण तयार झाले आहे व मजकूर कॉपी झाला आहे! HD फोटो पाठवण्यासाठी PNG/JPG डाउनलोड करा.'
            : 'WhatsApp invite opened & message copied! Download HD JPG to attach the card image.'
        );
      }
    } catch {
      setStatusNotice(
        isMr
          ? 'डाउनलोड करताना अडचण आली. कृपया पुन्हा प्रयत्न करा.'
          : 'Export failed. Please try again.'
      );
    } finally {
      setIsCapturing(false);
      setExportingKind(null);
    }
  };

  const runCleanExport = (kind: 'png' | 'jpg' | 'pdf' | 'wa') => {
    const format = kind === 'wa' ? 'whatsapp' : kind;
    void downloadGate.requestDownload(format, () => executeCleanExport(kind));
  };

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return WEDDING_TEMPLATES.filter((tpl) => {
      if (categoryFilter === 'favorites') {
        if (!favorites.includes(tpl.id)) return false;
      } else if (categoryFilter !== 'all' && tpl.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        tpl.nameMr.toLowerCase().includes(q) ||
        tpl.nameEn.toLowerCase().includes(q) ||
        tpl.subtitleMr.toLowerCase().includes(q) ||
        tpl.category.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, favorites, searchQuery]);

  const activeBlockId: DraggableBlockId = selectedBlock || 'couple';
  const activeBlockState = data.blocks[activeBlockId] || { dx: 0, dy: 0 };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Back + Brand Wordmark */}
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold text-slate-700 hover:text-[#8B1222] hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">{isMr ? 'सेवा केंद्र' : 'Home'}</span>
            </Link>
            <div className="h-5 w-px bg-slate-200 hidden sm:block" />
            <span className="font-display text-sm sm:text-base font-extrabold tracking-tight text-slate-900 truncate">
              {isMr ? 'मराठी लग्नपत्रिका मेकर' : 'Marathi Wedding Invitation Maker'}
            </span>
          </div>

          {/* Zone 2: Clean Gallery / Editor Switch */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => setView('gallery')}
              className={`hover:text-[#8B1222] transition-colors whitespace-nowrap cursor-pointer ${
                view === 'gallery' ? 'text-[#8B1222] font-extrabold underline underline-offset-8' : ''
              }`}
            >
              {isMr ? `डिझाईन गॅलरी (${WEDDING_TEMPLATES.length})` : `Design Gallery (${WEDDING_TEMPLATES.length})`}
            </button>
            <button
              type="button"
              onClick={() => setView('editor')}
              className={`hover:text-[#8B1222] transition-colors whitespace-nowrap cursor-pointer ${
                view === 'editor' ? 'text-[#8B1222] font-extrabold underline underline-offset-8' : ''
              }`}
            >
              {isMr ? 'कार्ड एडिटर' : 'Card Editor'}
            </button>
            <button
              type="button"
              onClick={() => {
                setCategoryFilter('favorites');
                setView('gallery');
              }}
              className="hover:text-[#8B1222] transition-colors whitespace-nowrap cursor-pointer"
            >
              {isMr ? `आवडते (${favorites.length})` : `Favorites (${favorites.length})`}
            </button>
          </nav>

          {/* Zone 3: Language + Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              className="hidden sm:inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg"
              role="group"
              aria-label="Language switch"
            >
              <button
                type="button"
                onClick={() => onChangeLang('mr')}
                className={`px-2.5 py-1 text-xs font-bold rounded-md cursor-pointer ${
                  isMr ? 'bg-[#8B1222] text-white' : 'text-slate-600'
                }`}
              >
                मराठी
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`px-2.5 py-1 text-xs font-bold rounded-md cursor-pointer ${
                  !isMr ? 'bg-[#8B1222] text-white' : 'text-slate-600'
                }`}
              >
                EN
              </button>
            </div>

            {view === 'gallery' ? (
              <button
                type="button"
                onClick={() => setView('editor')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#8B1222] hover:bg-[#6E0D1B] text-white text-xs sm:text-sm font-bold shadow-xs transition-colors whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-amber-200" />
                <span>{isMr ? 'एडिटर उघडा' : 'Open Editor'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => runCleanExport('png')}
                disabled={exportingKind !== null}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#8B1222] hover:bg-[#6E0D1B] text-white text-xs sm:text-sm font-bold shadow-xs transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4 text-amber-200" />
                <span>
                  {exportingKind === 'png'
                    ? isMr
                      ? 'तयार होत आहे...'
                      : 'Exporting...'
                    : downloadGate.isAdmin
                    ? isMr
                      ? 'HD PNG डाउनलोड (मोफत)'
                      : 'Download PNG (Free)'
                    : isMr
                    ? 'HD PNG डाउनलोड (₹2)'
                    : 'Download PNG (₹2)'}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ========================= VIEW 1: DESIGN GALLERY ========================= */}
      {view === 'gallery' && (
        <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-6 md:py-9 space-y-7">
          {/* Hero Intro */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-bold tracking-wide text-[#8B1222]">
                  {isMr
                    ? '२२ ओरिजिनल HD मराठी टेम्पलेट्स · डिझाईन मोफत · HD डाउनलोड फक्त ₹2'
                    : `${WEDDING_TEMPLATES.length} Original HD Marathi Templates · Free Editor · ₹2 HD Download`}
                </p>
                <MakerOwnerFreeBadge isAdmin={downloadGate.isAdmin} lang={lang} />
              </div>
              <h1
                className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight"
                style={{ textWrap: 'balance' }}
              >
                {isMr
                  ? 'मराठी लग्नपत्रिका मेकर — सुंदर डिजिटल लग्नपत्रिका ५ मिनिटांत तयार करा'
                  : 'Marathi Wedding Invitation Card Maker — HD Designs'}
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                {isMr
                  ? 'पारंपारिक मराठी, पैठणी, राजेशाही, फ्लोरल, श्री गणेश, मोरपंखी, मंदिर, मॉडर्न, मिनिमल आणि फोटो लग्नपत्रिका डिझाईन्समधून निवडा. मराठीत माहिती एडिट करा, मजकूर व फोटो ड्रॅग-अँड-ड्रॉप करा आणि फक्त ₹2 मध्ये HD PNG, JPG, प्रिंट PDF डाउनलोड किंवा WhatsApp शेअर करा.'
                  : 'Pick from Traditional Marathi, Paithani, Royal, Floral, Ganpati, Peacock, Temple, Modern, Minimal, and Couple Photo wedding designs. Edit Marathi text, drag & drop elements, and export HD PNG, JPG, or Print PDF for ₹2.'}
              </p>
            </div>

            {/* Search Bar */}
            <div className="w-full lg:w-80 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    isMr
                      ? 'डिझाईन शोधा (उदा. पैठणी, गणपती, फोटो)...'
                      : 'Search designs (Paithani, Royal, Photo)...'
                  }
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8B1222]/25 focus:bg-white"
                />
              </div>
            </div>
          </section>

          {/* Category Filter Bar */}
          <div className="flex flex-wrap items-center gap-1.5">
            {WEDDING_CATEGORIES.map((cat) => {
              const active = categoryFilter === cat.id;
              const count =
                cat.id === 'all'
                  ? WEDDING_TEMPLATES.length
                  : cat.id === 'favorites'
                  ? favorites.length
                  : WEDDING_TEMPLATES.filter((t) => t.category === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#8B1222] text-white shadow-xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:border-slate-400'
                  }`}
                >
                  {cat.id === 'favorites' && (
                    <Heart className={`w-3.5 h-3.5 ${active ? 'fill-white' : 'text-rose-600'}`} />
                  )}
                  <span>{isMr ? cat.labelMr : cat.labelEn}</span>
                  <span className="font-mono text-[11px] opacity-75">({count})</span>
                </button>
              );
            })}
          </div>

          {/* Template Gallery Grid */}
          {filteredTemplates.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-600">
                {categoryFilter === 'favorites'
                  ? isMr
                    ? 'अजून कोणतेही आवडते टेम्पलेट सेव्ह केलेले नाही. कार्डवरील ♥ आयकॉनवर क्लिक करा.'
                    : 'No favorite templates saved yet. Click the heart icon on any template.'
                  : isMr
                  ? 'शोधलेल्या नावाचे टेम्पलेट सापडले नाही.'
                  : 'No wedding templates matched your search.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('all');
                }}
                className="px-4 py-2 rounded-xl bg-[#8B1222] text-white text-xs font-bold cursor-pointer"
              >
                {isMr ? 'सर्व २२ डिझाईन्स दाखवा' : `Show All ${WEDDING_TEMPLATES.length} Designs`}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filteredTemplates.map((tpl, idx) => {
                const isFav = favorites.includes(tpl.id);
                const isCurrent = tpl.id === templateId;
                const previewData: WeddingInvitationData = {
                  ...data,
                  fontId: tpl.defaultFontId,
                  customBgColor: null,
                  customTextColor: null,
                  customAccentColor: null,
                  showPhoto: tpl.defaultShowPhoto ? true : false,
                  blocks: createEmptyBlocks(),
                };
                return (
                  <article
                    key={tpl.id}
                    className={`card-cv-auto group rounded-2xl border overflow-hidden flex flex-col transition-shadow ${
                      isCurrent
                        ? 'border-[#8B1222] ring-2 ring-[#8B1222]/25 shadow-md'
                        : 'border-slate-200/90 hover:border-slate-400 hover:shadow-lg'
                    }`}
                    style={{ backgroundColor: tpl.cardFrameTint || '#FFFFFF' }}
                  >
                    {/* Live Miniature HD Card Preview */}
                    <div className="relative p-2.5 pb-2">
                      <div
                        className="cursor-pointer rounded-xl overflow-hidden shadow-sm transition-transform duration-200 group-hover:scale-[1.01]"
                        onClick={() => setPreviewModalTemplate(tpl)}
                      >
                        <WeddingCardCanvas
                          data={previewData}
                          template={tpl}
                          interactive={false}
                          priority={idx < 4}
                        />
                      </div>

                      {/* Favorite Toggle */}
                      <button
                        type="button"
                        onClick={() => toggleFavorite(tpl.id)}
                        aria-label={isMr ? 'आवडत्या यादीत जोडा' : 'Toggle favorite'}
                        className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-white/95 hover:bg-white border border-slate-200 shadow-xs flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
                      >
                        <Heart
                          className={`w-4 h-4 ${
                            isFav ? 'fill-rose-600 text-rose-600' : 'text-slate-500'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Card Details & Actions */}
                    <div className="px-3.5 pt-2 pb-3.5 flex-1 flex flex-col justify-between gap-2.5 bg-white/95">
                      <div>
                        <h3 className="font-display text-sm font-extrabold text-slate-900 leading-snug line-clamp-1">
                          {isMr ? tpl.nameMr : tpl.nameEn}
                        </h3>
                        <p className="text-[11px] font-medium text-slate-600 mt-0.5 line-clamp-1">
                          {isMr ? tpl.subtitleMr : tpl.subtitleEn}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/70">
                        <button
                          type="button"
                          onClick={() => setPreviewModalTemplate(tpl)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-bold transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{isMr ? 'प्रिव्ह्यू' : 'Preview'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUseTemplate(tpl)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#8B1222] hover:bg-[#6E0D1B] text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{isMr ? 'हे वापरा' : 'Use Template'}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </main>
      )}

      {/* ========================= VIEW 2: FULL INTERACTIVE EDITOR ========================= */}
      {view === 'editor' && (
        <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-4 md:py-6 space-y-4">
          {/* Editor Utility Toolbar: Gallery, Undo/Redo, Reset Layout, Fullscreen Preview */}
          <div className="no-print bg-white border border-slate-200 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setView('gallery')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
              >
                <Grid2x2 className="w-3.5 h-3.5" />
                <span>{isMr ? 'सर्व २२ टेम्पलेट्स' : 'All Templates'}</span>
              </button>

              <div className="h-4 w-px bg-slate-200 hidden sm:block" />

              <button
                type="button"
                onClick={handleUndo}
                disabled={history.past.length === 0}
                title="Undo (Ctrl+Z)"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isMr ? 'मागे (Undo)' : 'Undo'}</span>
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={history.future.length === 0}
                title="Redo (Ctrl+Y)"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                <Redo2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isMr ? 'पुढे (Redo)' : 'Redo'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  commitChange((prev) => ({ ...prev, blocks: createEmptyBlocks() }))
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isMr ? 'स्थिती रीसेट' : 'Reset Positions'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden md:inline text-xs font-medium text-slate-500">
                {isMr ? activeTemplate.nameMr : activeTemplate.nameEn}
              </span>
              <button
                type="button"
                onClick={() => setShowFullPreview(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>{isMr ? 'मोठे प्रिव्ह्यू' : 'Live Preview'}</span>
              </button>
            </div>
          </div>

          {/* Mobile Pane Switcher (keeps sticky height <= 15% viewport) */}
          <div className="lg:hidden no-print">
            <div className="grid grid-cols-2 gap-2 p-1 bg-white border border-slate-200 rounded-xl">
              <button
                type="button"
                onClick={() => setMobilePane('edit')}
                className={`py-2 rounded-lg text-xs font-extrabold cursor-pointer ${
                  mobilePane === 'edit' ? 'bg-[#8B1222] text-white' : 'text-slate-600'
                }`}
              >
                {isMr ? 'माहिती व स्टाईल एडिट' : 'Edit Details & Style'}
              </button>
              <button
                type="button"
                onClick={() => setMobilePane('preview')}
                className={`py-2 rounded-lg text-xs font-extrabold cursor-pointer ${
                  mobilePane === 'preview' ? 'bg-[#8B1222] text-white' : 'text-slate-600'
                }`}
              >
                {isMr ? 'लाईव्ह कार्ड व डाउनलोड' : 'Live Card & Export'}
              </button>
            </div>
          </div>

          {/* Main 2-Column Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT PANEL: Editor Controls */}
            <div
              className={`no-print lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-5 ${
                mobilePane === 'preview' ? 'hidden lg:block' : 'block'
              }`}
            >
              {/* 3 Editor Section Tabs */}
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
                {(
                  [
                    {
                      id: 'details',
                      labelMr: 'लग्नाची माहिती',
                      labelEn: 'Wedding Details',
                      icon: <FileText className="w-3.5 h-3.5" />,
                    },
                    {
                      id: 'style',
                      labelMr: 'फॉन्ट व रंग',
                      labelEn: 'Fonts & Colors',
                      icon: <Palette className="w-3.5 h-3.5" />,
                    },
                    {
                      id: 'photo',
                      labelMr: 'फोटो व डिझाईन',
                      labelEn: 'Photo & Themes',
                      icon: <ImageIcon className="w-3.5 h-3.5" />,
                    },
                  ] as { id: EditorTab; labelMr: string; labelEn: string; icon: React.ReactNode }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setEditorTab(t.id)}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      editorTab === t.id
                        ? 'bg-[#8B1222] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.icon}
                    <span>{isMr ? t.labelMr : t.labelEn}</span>
                  </button>
                ))}
              </div>

              {/* TAB 1: ALL 14 REQUIRED WEDDING FIELDS */}
              {editorTab === 'details' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>
                      {isMr
                        ? 'मराठी युनिकोड टायपिंग समर्थित (मोबाईलवर Gboard मराठी वापरा)'
                        : 'Marathi Unicode typing supported across all fields'}
                    </span>
                    <button
                      type="button"
                      onClick={() => commitChange(() => createDefaultWeddingData())}
                      className="text-[#8B1222] font-bold hover:underline cursor-pointer shrink-0 ml-2"
                    >
                      {isMr ? 'नमुना माहिती भरा' : 'Reset Sample'}
                    </button>
                  </div>

                  {/* Header Mantra & Card Title */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3 border-b border-slate-100">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">
                        {isMr ? 'शुभ वचन (Header Mantra)' : 'Auspicious Mantra'}
                      </label>
                      <input
                        type="text"
                        value={data.headerMantra}
                        onChange={(e) =>
                          commitChange((p) => ({ ...p, headerMantra: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-sm font-semibold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8B1222]/25"
                      />
                      <div className="flex flex-wrap gap-1">
                        {MANTRA_PRESETS.slice(0, 3).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => commitChange((p) => ({ ...p, headerMantra: m }))}
                            className="px-2 py-0.5 rounded bg-slate-100 hover:bg-rose-50 text-[10.5px] font-semibold text-slate-700 cursor-pointer"
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">
                        {isMr ? 'मुख्य शीर्षक (Heading)' : 'Card Heading'}
                      </label>
                      <input
                        type="text"
                        value={data.cardHeading}
                        onChange={(e) =>
                          commitChange((p) => ({ ...p, cardHeading: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-sm font-semibold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8B1222]/25"
                      />
                      <div className="flex flex-wrap gap-1">
                        {HEADING_PRESETS.slice(0, 3).map((h) => (
                          <button
                            key={h}
                            type="button"
                            onClick={() => commitChange((p) => ({ ...p, cardHeading: h }))}
                            className="px-2 py-0.5 rounded bg-slate-100 hover:bg-rose-50 text-[10.5px] font-semibold text-slate-700 cursor-pointer"
                          >
                            {h}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Bride & Groom Names */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#8B1222] mb-1">
                        {isMr ? '१. वधूचे नाव (Bride Name)' : '1. Bride Name'}
                      </label>
                      <input
                        type="text"
                        value={data.brideName}
                        onChange={(e) =>
                          commitChange((p) => ({ ...p, brideName: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8B1222]/25"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#8B1222] mb-1">
                        {isMr ? '२. वराचे नाव (Groom Name)' : '2. Groom Name'}
                      </label>
                      <input
                        type="text"
                        value={data.groomName}
                        onChange={(e) =>
                          commitChange((p) => ({ ...p, groomName: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8B1222]/25"
                      />
                    </div>
                  </div>

                  {/* Parents Details (4 Fields) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isMr ? '३. वधूच्या वडिलांचे नाव' : '3. Bride’s Father Name'}
                      </label>
                      <input
                        type="text"
                        value={data.brideFather}
                        onChange={(e) =>
                          commitChange((p) => ({ ...p, brideFather: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isMr ? '४. वधूच्या आईचे नाव' : '4. Bride’s Mother Name'}
                      </label>
                      <input
                        type="text"
                        value={data.brideMother}
                        onChange={(e) =>
                          commitChange((p) => ({ ...p, brideMother: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isMr ? '५. वराच्या वडिलांचे नाव' : '5. Groom’s Father Name'}
                      </label>
                      <input
                        type="text"
                        value={data.groomFather}
                        onChange={(e) =>
                          commitChange((p) => ({ ...p, groomFather: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isMr ? '६. वराच्या आईचे नाव' : '6. Groom’s Mother Name'}
                      </label>
                      <input
                        type="text"
                        value={data.groomMother}
                        onChange={(e) =>
                          commitChange((p) => ({ ...p, groomMother: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>
                  </div>

                  {/* Date, Muhurat, Venue & Full Address (4 Fields) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isMr ? '७. लग्नाची तारीख' : '7. Wedding Date'}
                      </label>
                      <input
                        type="text"
                        value={data.weddingDate}
                        onChange={(e) =>
                          commitChange((p) => ({ ...p, weddingDate: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isMr ? '८. लग्नाची वेळ व मुहूर्त' : '8. Wedding Time & Muhurat'}
                      </label>
                      <input
                        type="text"
                        value={data.weddingTime}
                        onChange={(e) =>
                          commitChange((p) => ({ ...p, weddingTime: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isMr ? '९. विवाहस्थळ (Venue)' : '9. Wedding Venue'}
                      </label>
                      <input
                        type="text"
                        value={data.venueName}
                        onChange={(e) =>
                          commitChange((p) => ({ ...p, venueName: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isMr ? '१०. संपूर्ण पत्ता' : '10. Complete Address'}
                      </label>
                      <input
                        type="text"
                        value={data.venueAddress}
                        onChange={(e) =>
                          commitChange((p) => ({ ...p, venueAddress: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>
                  </div>

                  {/* Hosts, Haldi, Reception & Special Message (4 Fields) */}
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isMr ? '११. निमंत्रकांची नावे (Hosts)' : '11. Hosts / Inviters Name'}
                      </label>
                      <input
                        type="text"
                        value={data.hostsName}
                        onChange={(e) =>
                          commitChange((p) => ({ ...p, hostsName: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-bold text-slate-700">
                          {isMr ? '१२. हळदीचा कार्यक्रम' : '12. Haldi Ceremony'}
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            commitChange((p) => ({ ...p, showHaldi: !p.showHaldi }))
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          {data.showHaldi ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          <span>{data.showHaldi ? (isMr ? 'दाखवा' : 'Show') : isMr ? 'लपवले' : 'Hidden'}</span>
                        </button>
                      </div>
                      <input
                        type="text"
                        value={data.haldiEvent}
                        onChange={(e) =>
                          commitChange((p) => ({ ...p, haldiEvent: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-bold text-slate-700">
                          {isMr ? '१३. स्वागत समारंभ (Reception)' : '13. Reception Event'}
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            commitChange((p) => ({ ...p, showReception: !p.showReception }))
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          {data.showReception ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          <span>{data.showReception ? (isMr ? 'दाखवा' : 'Show') : isMr ? 'लपवले' : 'Hidden'}</span>
                        </button>
                      </div>
                      <input
                        type="text"
                        value={data.receptionEvent}
                        onChange={(e) =>
                          commitChange((p) => ({ ...p, receptionEvent: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-700">
                          {isMr ? '१४. खास संदेश (Special Message)' : '14. Special Invitation Message'}
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            commitChange((p) => ({ ...p, showMessage: !p.showMessage }))
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          {data.showMessage ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          <span>{data.showMessage ? (isMr ? 'दाखवा' : 'Show') : isMr ? 'लपवले' : 'Hidden'}</span>
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={data.specialMessage}
                        onChange={(e) =>
                          commitChange((p) => ({ ...p, specialMessage: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {MESSAGE_PRESETS.map((msg, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() =>
                              commitChange((p) => ({ ...p, specialMessage: msg, showMessage: true }))
                            }
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                          >
                            {isMr ? `संदेश नमुना ${i + 1}` : `Message ${i + 1}`}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: FONTS, COLORS, ALIGNMENT & DRAG BLOCK INSPECTOR */}
              {editorTab === 'style' && (
                <div className="space-y-5">
                  {/* Marathi Font Family Picker */}
                  <div className="space-y-2">
                    <label className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                      <Type className="w-4 h-4 text-[#8B1222]" />
                      <span>{isMr ? 'मराठी फॉन्ट निवडा (६ स्टाईल्स)' : 'Choose Marathi Font (6 Styles)'}</span>
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {WEDDING_FONTS.map((f) => {
                        const active = data.fontId === f.id;
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() =>
                              commitChange((p) => ({ ...p, fontId: f.id as WeddingFontId }))
                            }
                            className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                              active
                                ? 'bg-rose-50 border-[#8B1222] ring-1 ring-[#8B1222]/30'
                                : 'bg-white border-slate-200 hover:border-slate-400'
                            }`}
                          >
                            <p
                              className="text-sm font-bold text-slate-900 truncate"
                              style={{ fontFamily: f.headingFamily }}
                            >
                              {f.previewText}
                            </p>
                            <p className="text-[10.5px] text-slate-500 mt-0.5 truncate">
                              {isMr ? f.nameMr : f.nameEn}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Global Font Size & Text Alignment */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                    <label className="block space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                        <span>{isMr ? 'अक्षरांचा आकार (Font Size)' : 'Global Font Size'}</span>
                        <span className="font-mono text-[#8B1222]">
                          {Math.round(data.globalFontScale * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.85}
                        max={1.25}
                        step={0.05}
                        value={data.globalFontScale}
                        onChange={(e) =>
                          commitChange((p) => ({
                            ...p,
                            globalFontScale: parseFloat(e.target.value),
                          }))
                        }
                        className="w-full accent-[#8B1222]"
                      />
                    </label>

                    <div className="space-y-1.5">
                      <span className="block text-xs font-bold text-slate-700">
                        {isMr ? 'मजकूर संरेखन (Alignment)' : 'Text Alignment'}
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'left', icon: <AlignLeft className="w-4 h-4" />, label: isMr ? 'डावे' : 'Left' },
                            { id: 'center', icon: <AlignCenter className="w-4 h-4" />, label: isMr ? 'मध्य' : 'Center' },
                            { id: 'right', icon: <AlignRight className="w-4 h-4" />, label: isMr ? 'उजवे' : 'Right' },
                          ] as { id: WeddingTextAlign; icon: React.ReactNode; label: string }[]
                        ).map((al) => (
                          <button
                            key={al.id}
                            type="button"
                            onClick={() => commitChange((p) => ({ ...p, globalAlign: al.id }))}
                            className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                              data.globalAlign === al.id
                                ? 'bg-[#8B1222] text-white border-[#8B1222]'
                                : 'bg-white text-slate-700 border-slate-200'
                            }`}
                          >
                            {al.icon}
                            <span>{al.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Text Color & Background Color */}
                  <div className="space-y-4 pt-3 border-t border-slate-100">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700">
                          {isMr ? 'मजकुराचा रंग (Text Color)' : 'Text Color'}
                        </span>
                        {data.customTextColor && (
                          <button
                            type="button"
                            onClick={() => commitChange((p) => ({ ...p, customTextColor: null }))}
                            className="text-[11px] font-bold text-[#8B1222] hover:underline cursor-pointer"
                          >
                            {isMr ? 'मूळ रंग' : 'Reset'}
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="color"
                          value={data.customTextColor || activeTemplate.textColor}
                          onChange={(e) =>
                            commitChange((p) => ({ ...p, customTextColor: e.target.value }))
                          }
                          aria-label="Custom text color"
                          className="w-8 h-8 rounded-lg border border-slate-300 cursor-pointer p-0.5"
                        />
                        {TEXT_COLOR_SWATCHES.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => commitChange((p) => ({ ...p, customTextColor: hex }))}
                            className={`w-7 h-7 rounded-full border cursor-pointer ${
                              data.customTextColor === hex
                                ? 'ring-2 ring-[#8B1222] border-white'
                                : 'border-slate-300'
                            }`}
                            style={{ backgroundColor: hex }}
                            aria-label={`Color ${hex}`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700">
                          {isMr ? 'पार्श्वभूमी रंग (Background Color)' : 'Card Background Color'}
                        </span>
                        {data.customBgColor && (
                          <button
                            type="button"
                            onClick={() => commitChange((p) => ({ ...p, customBgColor: null }))}
                            className="text-[11px] font-bold text-[#8B1222] hover:underline cursor-pointer"
                          >
                            {isMr ? 'मूळ पार्श्वभूमी' : 'Reset'}
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="color"
                          value={data.customBgColor || activeTemplate.bgColor}
                          onChange={(e) =>
                            commitChange((p) => ({ ...p, customBgColor: e.target.value }))
                          }
                          aria-label="Custom background color"
                          className="w-8 h-8 rounded-lg border border-slate-300 cursor-pointer p-0.5"
                        />
                        {BG_COLOR_SWATCHES.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => commitChange((p) => ({ ...p, customBgColor: hex }))}
                            className={`w-7 h-7 rounded-full border cursor-pointer ${
                              data.customBgColor === hex
                                ? 'ring-2 ring-[#8B1222] border-white'
                                : 'border-slate-300'
                            }`}
                            style={{ backgroundColor: hex }}
                            aria-label={`Background ${hex}`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Per-Block Drag & Style Inspector */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                        <Sliders className="w-3.5 h-3.5 text-[#8B1222]" />
                        <span>
                          {isMr ? 'निवडलेला विभाग बदला (Block Inspector)' : 'Selected Block Style & Position'}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedBlockStyle(activeBlockId, {
                            dx: 0,
                            dy: 0,
                            fontSizeScale: 1,
                            color: undefined,
                            align: data.globalAlign,
                          })
                        }
                        className="text-[11px] font-bold text-[#8B1222] hover:underline cursor-pointer"
                      >
                        {isMr ? 'हा भाग रीसेट' : 'Reset Block'}
                      </button>
                    </div>

                    <select
                      value={activeBlockId}
                      onChange={(e) => setSelectedBlock(e.target.value as DraggableBlockId)}
                      className="w-full px-3 py-1.5 text-xs font-bold bg-white border border-slate-300 rounded-lg"
                    >
                      {(Object.keys(DRAGGABLE_BLOCK_LABELS) as DraggableBlockId[]).map((bid) => (
                        <option key={bid} value={bid}>
                          {isMr ? DRAGGABLE_BLOCK_LABELS[bid].mr : DRAGGABLE_BLOCK_LABELS[bid].en}
                        </option>
                      ))}
                    </select>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="block space-y-1">
                        <div className="flex justify-between text-[11px] font-bold text-slate-600">
                          <span>{isMr ? 'या भागाचा फॉन्ट आकार' : 'Block Font Size'}</span>
                          <span className="font-mono">
                            {Math.round((activeBlockState.fontSizeScale ?? 1) * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.75}
                          max={1.45}
                          step={0.05}
                          value={activeBlockState.fontSizeScale ?? 1}
                          onChange={(e) =>
                            updateSelectedBlockStyle(activeBlockId, {
                              fontSizeScale: parseFloat(e.target.value),
                            })
                          }
                          className="w-full accent-[#8B1222]"
                        />
                      </label>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-600">
                          {isMr ? 'या भागाचा रंग:' : 'Block Color:'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={activeBlockState.color || activeTemplate.primaryColor}
                            onChange={(e) =>
                              updateSelectedBlockStyle(activeBlockId, { color: e.target.value })
                            }
                            className="w-7 h-7 rounded border border-slate-300 cursor-pointer"
                          />
                          {activeBlockState.color && (
                            <button
                              type="button"
                              onClick={() =>
                                updateSelectedBlockStyle(activeBlockId, { color: undefined })
                              }
                              className="text-[10.5px] font-bold text-slate-600 underline cursor-pointer"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                      <Move className="w-3.5 h-3.5 text-[#8B1222] shrink-0" />
                      <span>
                        {isMr
                          ? `टीप: कार्डवरील कोणताही मजकूर किंवा फोटो थेट माउसने किंवा बोटाने ड्रॅग करून हलवा. (X: ${activeBlockState.dx}px, Y: ${activeBlockState.dy}px)`
                          : `Tip: Drag any text block or photo directly on the card preview. (X: ${activeBlockState.dx}px, Y: ${activeBlockState.dy}px)`}
                      </span>
                    </p>
                  </div>
                </div>
              )}

              {/* TAB 3: PHOTO UPLOAD, RESIZE, POSITION & QUICK TEMPLATE SWITCHER */}
              {editorTab === 'photo' && (
                <div className="space-y-5">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-slate-900">
                        {isMr ? 'वधू-वर किंवा श्री गणेश फोटो' : 'Couple or Emblem Photo'}
                      </h3>
                      <button
                        type="button"
                        onClick={() => commitChange((p) => ({ ...p, showPhoto: !p.showPhoto }))}
                        className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                          data.showPhoto
                            ? 'bg-[#8B1222] text-white'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {data.showPhoto
                          ? isMr
                            ? 'फोटो चालू'
                            : 'Photo On'
                          : isMr
                          ? 'फोटो बंद'
                          : 'Photo Off'}
                      </button>
                    </div>

                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#8B1222] hover:bg-[#6E0D1B] text-white text-xs font-bold cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {data.photoDataUrl
                            ? isMr
                              ? 'फोटो बदला'
                              : 'Change Photo'
                            : isMr
                            ? 'फोटो अपलोड करा'
                            : 'Upload Photo'}
                        </span>
                      </button>
                      {data.photoDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            commitChange((p) => ({ ...p, photoDataUrl: null }))
                          }
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold border border-rose-200 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{isMr ? 'फोटो काढा' : 'Remove'}</span>
                        </button>
                      )}
                    </div>

                    {/* Photo Shape */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-bold text-slate-500 mr-1">
                        {isMr ? 'फ्रेम आकार:' : 'Shape:'}
                      </span>
                      {(
                        [
                          { id: 'arch', label: isMr ? 'कमान (Arch)' : 'Arch' },
                          { id: 'circle', label: isMr ? 'वर्तुळ' : 'Circle' },
                          { id: 'rounded', label: isMr ? 'गोल कडा' : 'Rounded' },
                          { id: 'square', label: isMr ? 'चौकोनी' : 'Square' },
                        ] as { id: WeddingPhotoShape; label: string }[]
                      ).map((sh) => (
                        <button
                          key={sh.id}
                          type="button"
                          onClick={() =>
                            commitChange((p) => ({ ...p, photoShape: sh.id, showPhoto: true }))
                          }
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                            data.photoShape === sh.id
                              ? 'bg-[#8B1222] text-white border-[#8B1222]'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {sh.label}
                        </button>
                      ))}
                    </div>

                    {/* Photo Resize & Zoom Sliders */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                      <label className="block space-y-1">
                        <div className="flex justify-between text-[11px] font-bold text-slate-600">
                          <span>{isMr ? 'फोटो साईझ (Resize)' : 'Photo Size'}</span>
                          <span className="font-mono">{data.photoSize}px</span>
                        </div>
                        <input
                          type="range"
                          min={72}
                          max={176}
                          step={4}
                          value={data.photoSize}
                          onChange={(e) =>
                            commitChange((p) => ({
                              ...p,
                              photoSize: parseInt(e.target.value, 10),
                              showPhoto: true,
                            }))
                          }
                          className="w-full accent-[#8B1222]"
                        />
                      </label>

                      <label className="block space-y-1">
                        <div className="flex justify-between text-[11px] font-bold text-slate-600">
                          <span>{isMr ? 'फोटो झूम (Zoom)' : 'Photo Zoom'}</span>
                          <span className="font-mono">{data.photoZoom.toFixed(2)}x</span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={1.8}
                          step={0.05}
                          value={data.photoZoom}
                          onChange={(e) =>
                            commitChange((p) => ({
                              ...p,
                              photoZoom: parseFloat(e.target.value),
                            }))
                          }
                          className="w-full accent-[#8B1222]"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Quick Switch Across All 12 Templates */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-extrabold text-slate-800">
                      {isMr ? 'टेम्पलेट तात्काळ बदला (२२ डिझाईन्स)' : `Switch Template Instantly (${WEDDING_TEMPLATES.length})`}
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {WEDDING_TEMPLATES.map((tpl) => {
                        const selected = tpl.id === templateId;
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => handleUseTemplate(tpl)}
                            className={`p-2 rounded-xl border text-left flex items-center gap-2 cursor-pointer transition-colors ${
                              selected
                                ? 'bg-rose-50 border-[#8B1222] ring-1 ring-[#8B1222]/30'
                                : 'bg-white border-slate-200 hover:border-slate-400'
                            }`}
                          >
                            {tpl.bgImage ? (
                              <img
                                src={tpl.bgImage}
                                alt=""
                                className="w-8 h-11 rounded object-cover border border-slate-200 shrink-0"
                              />
                            ) : (
                              <span
                                className="w-8 h-11 rounded border shrink-0"
                                style={{
                                  backgroundColor: tpl.bgColor,
                                  borderColor: tpl.primaryColor,
                                }}
                              />
                            )}
                            <span className="text-[11px] font-bold text-slate-800 leading-tight line-clamp-2">
                              {isMr ? tpl.nameMr : tpl.nameEn}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT PANEL: Sticky Interactive Live Card + Free HD Downloads */}
            <div
              className={`lg:col-span-6 lg:sticky lg:top-20 space-y-4 ${
                mobilePane === 'edit' ? 'hidden lg:block' : 'block'
              }`}
            >
              {/* Download & Share Action Bar */}
              <div className="no-print bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 w-full">
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">
                        {isMr
                          ? downloadGate.isAdmin
                            ? 'HD डाउनलोड व WhatsApp शेअर (Owner मोफत)'
                            : 'HD डाउनलोड व WhatsApp शेअर (₹2)'
                          : downloadGate.isAdmin
                          ? 'HD Download & Share (Owner Free)'
                          : 'HD Download & Share (₹2)'}
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        {isMr
                          ? `कोणत्याही मजकुरावर किंवा फोटोवर क्लिक करून ड्रॅग करा · ${downloadGate.isAdmin ? 'Owner मोफत' : 'डाउनलोड ₹2'}, वॉटरमार्क नाही`
                          : `Click & drag any text or photo on the card · ${downloadGate.isAdmin ? 'Owner free' : '₹2 per download'}, zero watermarks`}
                      </p>
                    </div>
                    <MakerOwnerFreeBadge isAdmin={downloadGate.isAdmin} lang={lang} />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => runCleanExport('png')}
                    disabled={exportingKind !== null}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#8B1222] hover:bg-[#6E0D1B] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    <Download className="w-4 h-4 text-amber-200 shrink-0" />
                    <span>{exportingKind === 'png' ? '...' : 'PNG HD'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => runCleanExport('jpg')}
                    disabled={exportingKind !== null}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    <ImageIcon className="w-4 h-4 text-amber-200 shrink-0" />
                    <span>{exportingKind === 'jpg' ? '...' : 'JPG HD'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => runCleanExport('pdf')}
                    disabled={exportingKind !== null}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    <FileDown className="w-4 h-4 shrink-0" />
                    <span>{exportingKind === 'pdf' ? '...' : 'PDF Print'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => runCleanExport('wa')}
                    disabled={exportingKind !== null}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    <Share2 className="w-4 h-4 shrink-0" />
                    <span>{exportingKind === 'wa' ? '...' : 'WhatsApp'}</span>
                  </button>
                </div>

                {statusNotice && (
                  <p className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                    {statusNotice}
                  </p>
                )}
              </div>

              {/* Interactive Card Canvas Container */}
              <div className="max-w-[540px] mx-auto">
                <WeddingCardCanvas
                  data={data}
                  template={activeTemplate}
                  interactive={!isCapturing}
                  selectedBlock={isCapturing ? null : selectedBlock}
                  onSelectBlock={setSelectedBlock}
                  onMoveBlock={handleMoveBlock}
                  onDragEnd={handleDragEnd}
                  exportStageRef={exportStageRef}
                />
              </div>
            </div>
          </div>
        </main>
      )}

      {/* Gallery Template Preview Modal */}
      {previewModalTemplate && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-4 no-print"
          onClick={() => setPreviewModalTemplate(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                  {isMr ? previewModalTemplate.nameMr : previewModalTemplate.nameEn}
                </h3>
                <p className="text-xs text-slate-500">
                  {isMr ? previewModalTemplate.subtitleMr : previewModalTemplate.subtitleEn}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewModalTemplate(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto bg-slate-100 flex-1">
              <div className="max-w-[420px] mx-auto">
                <WeddingCardCanvas
                  data={{
                    ...data,
                    fontId: previewModalTemplate.defaultFontId,
                    customBgColor: null,
                    customTextColor: null,
                    customAccentColor: null,
                    showPhoto: previewModalTemplate.defaultShowPhoto ? true : data.showPhoto,
                  }}
                  template={previewModalTemplate}
                  interactive={false}
                />
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-between gap-2 bg-white">
              <button
                type="button"
                onClick={() => toggleFavorite(previewModalTemplate.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 hover:bg-slate-50 cursor-pointer"
              >
                <Heart
                  className={`w-4 h-4 ${
                    favorites.includes(previewModalTemplate.id)
                      ? 'fill-rose-600 text-rose-600'
                      : 'text-slate-500'
                  }`}
                />
                <span>{isMr ? 'आवडते' : 'Favorite'}</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewModalTemplate(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer"
                >
                  {isMr ? 'बंद करा' : 'Close'}
                </button>
                <button
                  type="button"
                  onClick={() => handleUseTemplate(previewModalTemplate)}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-[#8B1222] hover:bg-[#6E0D1B] text-white cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{isMr ? 'हे टेम्पलेट एडिट करा' : 'Use Template'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Editor Fullscreen Clean Preview Modal */}
      {showFullPreview && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4 no-print"
          onClick={() => setShowFullPreview(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">
                {isMr ? 'अंतिम HD लग्नपत्रिका प्रिव्ह्यू' : 'Final HD Card Preview'}
              </h3>
              <button
                type="button"
                onClick={() => setShowFullPreview(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto bg-slate-100">
              <div className="max-w-[440px] mx-auto">
                <WeddingCardCanvas data={data} template={activeTemplate} interactive={false} />
              </div>
            </div>
          </div>
        </div>
      )}

      <MakerDownloadGateModal toolId="wedding-invitation" lang={lang} gate={downloadGate} />
    </div>
  );
};
