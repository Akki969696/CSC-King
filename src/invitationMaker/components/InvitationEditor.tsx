import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  FileDown,
  Image as ImageIcon,
  Layers,
  Move,
  Palette,
  Printer,
  RotateCcw,
  Search,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import {
  createContentForCategory,
  createDefaultOffsets,
  createDefaultOverrides,
  getCategoryById,
  INVITATION_CATEGORIES,
  INVITATION_FONTS,
} from '../categories';
import {
  exportInvitationJpg,
  exportInvitationPdf,
  exportInvitationPng,
} from '../exportInvitation';
import { InvitationCardSvg } from '../InvitationCardSvg';
import type {
  DraggableBlockKey,
  EditorOverrides,
  InvitationCategoryId,
  InvitationContentData,
  InvitationFontId,
  InvitationTemplate,
  PhotoFrameShape,
} from '../types';

type EditorTab = 'text' | 'photo' | 'style' | 'position' | 'templates';

interface InvitationEditorProps {
  template: InvitationTemplate;
  allTemplates: InvitationTemplate[];
  lang: 'mr' | 'en';
  onBackToGallery: () => void;
  onChangeTemplate: (nextTemplate: InvitationTemplate) => void;
}

const BLOCK_LABELS: { key: DraggableBlockKey; mr: string; en: string }[] = [
  { key: 'invocation', mr: 'मंगल श्लोक व चिन्ह', en: 'Invocation & Motif' },
  { key: 'title', mr: 'मुख्य शीर्षक व उपशीर्षक', en: 'Title & Subtitle' },
  { key: 'photo', mr: 'अपलोड केलेला फोटो', en: 'Uploaded Photo' },
  { key: 'honoree', mr: 'मुख्य नावे (वधू-वर / सन्माननीय)', en: 'Honoree Names' },
  { key: 'details', mr: 'निमंत्रण मजकूर', en: 'Invitation Message' },
  { key: 'schedule', mr: 'दिनांक व वेळ पट्टी', en: 'Date & Time Band' },
  { key: 'venue', mr: 'कार्यक्रम स्थळ', en: 'Venue / Address' },
  { key: 'host', mr: 'निमंत्रक, फोन व शुभेच्छा', en: 'Host, Phone & Footer' },
];

const CURATED_SWATCHES: {
  nameMr: string;
  nameEn: string;
  primary: string;
  accent: string;
  bg: string;
  text: string;
}[] = [
  { nameMr: 'शाही कुंकू', nameEn: 'Royal Kumkum', primary: '#8B0000', accent: '#C59B27', bg: '#FFF9F0', text: '#2B1111' },
  { nameMr: 'पेशवाई सोनेरी', nameEn: 'Peshwai Gold', primary: '#B45309', accent: '#D97706', bg: '#FFFBEB', text: '#291708' },
  { nameMr: 'मोरपंखी निळा', nameEn: 'Peacock Navy', primary: '#0F4C5C', accent: '#D4AF37', bg: '#F0FDFA', text: '#0B2530' },
  { nameMr: 'हळद पिवळा', nameEn: 'Haldi Marigold', primary: '#9A3412', accent: '#EA580C', bg: '#FEFCE8', text: '#3B1A08' },
  { nameMr: 'मेहंदी हिरवा', nameEn: 'Mehendi Forest', primary: '#166534', accent: '#CA8A04', bg: '#F0FDF4', text: '#112A1B' },
  { nameMr: 'पेस्टल गुलाबी', nameEn: 'Pastel Rose', primary: '#9D174D', accent: '#DB2777', bg: '#FFF1F2', text: '#381224' },
  { nameMr: 'रॉयल डार्क', nameEn: 'Royal Velvet', primary: '#FDE68A', accent: '#F59E0B', bg: '#1E1B4B', text: '#F8FAFC' },
  { nameMr: 'आधुनिक स्लेट', nameEn: 'Modern Slate', primary: '#0F172A', accent: '#B45309', bg: '#FFFFFF', text: '#1E293B' },
];

export const InvitationEditor: React.FC<InvitationEditorProps> = ({
  template,
  allTemplates,
  lang,
  onBackToGallery,
  onChangeTemplate,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState<EditorTab>('text');
  const [content, setContent] = useState<InvitationContentData>(() =>
    createContentForCategory(template.categoryId, lang, template.photoShape)
  );
  const [overrides, setOverrides] = useState<EditorOverrides>(() => createDefaultOverrides());
  const [selectedBlock, setSelectedBlock] = useState<DraggableBlockKey | null>('title');
  const [exportingType, setExportingType] = useState<'png' | 'jpg' | 'pdf' | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [photoError, setPhotoError] = useState<string>('');

  // In-editor template switcher filters
  const [switchCategory, setSwitchCategory] = useState<InvitationCategoryId | 'all'>(template.categoryId);
  const [switchSearch, setSwitchSearch] = useState('');

  // Keep track of drag operation
  const dragStateRef = useRef<{
    key: DraggableBlockKey;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  // Sync photo shape default when switching templates if user hasn't customized photo shape manually
  const prevTemplateCategoryRef = useRef<InvitationCategoryId>(template.categoryId);
  useEffect(() => {
    setSwitchCategory(template.categoryId);
    prevTemplateCategoryRef.current = template.categoryId;
  }, [template.categoryId]);

  const categoryMeta = useMemo(() => getCategoryById(template.categoryId), [template.categoryId]);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setStatusMessage({ type, text });
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const updateField = <K extends keyof InvitationContentData>(
    key: K,
    value: InvitationContentData[K]
  ) => {
    setContent((prev) => ({ ...prev, [key]: value }));
  };

  const loadSampleText = (sampleLang: 'mr' | 'en', catId: InvitationCategoryId = template.categoryId) => {
    const fresh = createContentForCategory(catId, sampleLang, content.photoShape);
    setContent((prev) => ({
      ...fresh,
      photoDataUrl: prev.photoDataUrl,
      showPhoto: prev.showPhoto,
      photoShape: prev.photoShape,
      photoScale: prev.photoScale,
    }));
    showToast(
      'ok',
      sampleLang === 'mr'
        ? 'मराठी नमुना मजकूर लोड झाला.'
        : 'English sample invitation text loaded.'
    );
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhotoError(
        lang === 'mr'
          ? 'कृपया फक्त JPG, PNG किंवा WEBP फोटो निवडा.'
          : 'Please upload a valid JPG, PNG, or WEBP image.'
      );
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setPhotoError(
        lang === 'mr'
          ? 'फोटो साईझ ८ MB पेक्षा कमी असावी.'
          : 'Photo size must be under 8 MB.'
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      if (result) {
        setContent((prev) => ({
          ...prev,
          photoDataUrl: result,
          showPhoto: true,
        }));
        setSelectedBlock('photo');
        showToast('ok', lang === 'mr' ? 'फोटो पत्रिकेवर जोडला गेला!' : 'Photo added to invitation!');
      }
    };
    reader.onerror = () => {
      setPhotoError(lang === 'mr' ? 'फोटो वाचताना त्रुटी आली.' : 'Failed to read the photo file.');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Interactive SVG drag handler (mouse + touch via Pointer Events)
  const handleStartDrag = (key: DraggableBlockKey, e: React.PointerEvent<SVGGElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const currentOff = overrides.offsets[key] || { x: 0, y: 0 };
    dragStateRef.current = {
      key,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: currentOff.x,
      origY: currentOff.y,
    };

    const handleMove = (ev: PointerEvent) => {
      const state = dragStateRef.current;
      const svgEl = svgRef.current;
      if (!state || !svgEl) return;
      const rect = svgEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const scaleX = 600 / rect.width;
      const scaleY = 848 / rect.height;
      const dx = Math.round((ev.clientX - state.startClientX) * scaleX);
      const dy = Math.round((ev.clientY - state.startClientY) * scaleY);

      const clampedX = Math.max(-180, Math.min(180, state.origX + dx));
      const clampedY = Math.max(-220, Math.min(220, state.origY + dy));

      setOverrides((prev) => ({
        ...prev,
        offsets: {
          ...prev.offsets,
          [state.key]: { x: clampedX, y: clampedY },
        },
      }));
    };

    const handleUp = () => {
      dragStateRef.current = null;
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
  };

  const setBlockOffsetAxis = (key: DraggableBlockKey, axis: 'x' | 'y', val: number) => {
    setOverrides((prev) => ({
      ...prev,
      offsets: {
        ...prev.offsets,
        [key]: {
          ...prev.offsets[key],
          [axis]: val,
        },
      },
    }));
  };

  const handleExport = async (format: 'png' | 'jpg' | 'pdf') => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    setExportingType(format);
    const prevSelected = selectedBlock;
    setSelectedBlock(null);

    // Wait a frame so selection outline is cleared from DOM before rasterizing
    await new Promise((r) => requestAnimationFrame(() => r(undefined)));

    try {
      const fileName = `${template.categoryId}-${template.nameEn}`;
      if (format === 'png') {
        await exportInvitationPng(svgEl, fileName);
      } else if (format === 'jpg') {
        await exportInvitationJpg(svgEl, fileName);
      } else {
        await exportInvitationPdf(svgEl, fileName);
      }
      showToast(
        'ok',
        lang === 'mr'
          ? `${format.toUpperCase()} फाईल मोफत डाउनलोड झाली!`
          : `${format.toUpperCase()} downloaded for free!`
      );
    } catch (err) {
      console.error(err);
      showToast(
        'err',
        lang === 'mr'
          ? 'डाउनलोड करताना त्रुटी आली. कृपया पुन्हा प्रयत्न करा.'
          : 'Export failed. Please try again.'
      );
    } finally {
      setSelectedBlock(prevSelected);
      setExportingType(null);
    }
  };

  const handlePrint = () => {
    setSelectedBlock(null);
    window.setTimeout(() => {
      window.print();
    }, 60);
  };

  const switcherTemplates = useMemo(() => {
    const q = switchSearch.trim().toLowerCase();
    return allTemplates.filter((t) => {
      if (switchCategory !== 'all' && t.categoryId !== switchCategory) return false;
      if (!q) return true;
      return (
        t.nameMr.toLowerCase().includes(q) ||
        t.nameEn.toLowerCase().includes(q) ||
        t.styleLabelMr.toLowerCase().includes(q) ||
        t.styleLabelEn.toLowerCase().includes(q)
      );
    });
  }, [allTemplates, switchCategory, switchSearch]);

  const activeBlockKey: DraggableBlockKey = selectedBlock || 'title';
  const activeBlockOffset = overrides.offsets[activeBlockKey] || { x: 0, y: 0 };

  const tabs: { id: EditorTab; mr: string; en: string; icon: React.ReactNode }[] = [
    { id: 'text', mr: 'मजकूर', en: 'Text', icon: <Type className="w-4 h-4" /> },
    { id: 'photo', mr: 'फोटो', en: 'Photo', icon: <ImageIcon className="w-4 h-4" /> },
    { id: 'style', mr: 'रंग व फॉन्ट', en: 'Colors & Font', icon: <Palette className="w-4 h-4" /> },
    { id: 'position', mr: 'पोझिशन', en: 'Position', icon: <Move className="w-4 h-4" /> },
    { id: 'templates', mr: 'टेम्पलेट बदला', en: 'Templates', icon: <Layers className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-5">
      {/* Editor Top Sub-bar */}
      <div className="no-print bg-white border border-slate-200 rounded-2xl p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToGallery}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{lang === 'mr' ? 'सर्व १५० टेम्पलेट्स' : 'All 150 Templates'}</span>
          </button>

          <div className="min-w-0">
            <p className="text-[11px] font-medium text-slate-500 truncate">
              {lang === 'mr' ? categoryMeta.nameMr : categoryMeta.nameEn}
              {' · '}
              {lang === 'mr' ? template.styleLabelMr : template.styleLabelEn}
            </p>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
              {lang === 'mr' ? template.nameMr : template.nameEn}
            </h2>
          </div>
        </div>

        {/* Free Download Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={exportingType !== null}
            onClick={() => handleExport('png')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exportingType === 'png' ? '...' : 'PNG'}</span>
          </button>
          <button
            type="button"
            disabled={exportingType !== null}
            onClick={() => handleExport('jpg')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exportingType === 'jpg' ? '...' : 'JPG'}</span>
          </button>
          <button
            type="button"
            disabled={exportingType !== null}
            onClick={() => handleExport('pdf')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>{exportingType === 'pdf' ? '...' : 'PDF (A4)'}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{lang === 'mr' ? 'प्रिंट' : 'Print'}</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          className={`no-print px-4 py-2.5 rounded-xl text-xs font-semibold border flex items-center gap-2 ${
            statusMessage.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <Check className="w-4 h-4 shrink-0" />
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Main Two-Column Editor Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Controls Panel */}
        <div className="no-print lg:col-span-6 xl:col-span-5 bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          {/* Control Tabs */}
          <div className="grid grid-cols-5 border-b border-slate-200 bg-slate-50">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-col items-center justify-center gap-1 py-3 px-1 text-[11px] font-bold border-b-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'border-orange-600 text-orange-700 bg-white'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.icon}
                  <span className="truncate max-w-full">{lang === 'mr' ? tab.mr : tab.en}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          <div className="p-4 sm:p-5 max-h-[72vh] overflow-y-auto space-y-4">
            {/* TAB 1: MARATHI & ENGLISH TEXT EDITING */}
            {activeTab === 'text' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <p className="text-xs font-semibold text-slate-600">
                    {lang === 'mr' ? 'तयार नमुना भरा:' : 'Load sample text:'}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => loadSampleText('mr')}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-orange-50 hover:border-orange-200 text-xs font-semibold text-slate-800 cursor-pointer"
                    >
                      मराठी नमुना
                    </button>
                    <button
                      type="button"
                      onClick={() => loadSampleText('en')}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-orange-50 hover:border-orange-200 text-xs font-semibold text-slate-800 cursor-pointer"
                    >
                      English Sample
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {lang === 'mr' ? 'मंगल श्लोक / आरंभ ओळ' : 'Invocation / Top Line'}
                    </label>
                    <input
                      type="text"
                      value={content.invocation}
                      onFocus={() => setSelectedBlock('invocation')}
                      onChange={(e) => updateField('invocation', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {lang === 'mr' ? 'निमंत्रण मुख्य शीर्षक' : 'Event Title'}
                      </label>
                      <input
                        type="text"
                        value={content.title}
                        onFocus={() => setSelectedBlock('title')}
                        onChange={(e) => updateField('title', e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {lang === 'mr' ? 'उपशीर्षक (Subtitle)' : 'Subtitle'}
                      </label>
                      <input
                        type="text"
                        value={content.subtitle}
                        onFocus={() => setSelectedBlock('title')}
                        onChange={(e) => updateField('subtitle', e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {lang === 'mr'
                        ? 'मुख्य नाव (वधू-वर / बाळ / वाढदिवस / वास्तू)'
                        : 'Primary Name(s) / Honoree'}
                    </label>
                    <input
                      type="text"
                      value={content.honoreePrimary}
                      onFocus={() => setSelectedBlock('honoree')}
                      onChange={(e) => updateField('honoreePrimary', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {lang === 'mr' ? 'पालक / अतिरिक्त ओळ' : 'Parents / Secondary Details'}
                    </label>
                    <input
                      type="text"
                      value={content.honoreeSecondary}
                      onFocus={() => setSelectedBlock('honoree')}
                      onChange={(e) => updateField('honoreeSecondary', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {lang === 'mr' ? 'निमंत्रण संदेश' : 'Invitation Message'}
                    </label>
                    <textarea
                      rows={3}
                      value={content.bodyMessage}
                      onFocus={() => setSelectedBlock('details')}
                      onChange={(e) => updateField('bodyMessage', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {lang === 'mr' ? 'दिनांक (Date)' : 'Event Date'}
                      </label>
                      <input
                        type="text"
                        value={content.eventDate}
                        onFocus={() => setSelectedBlock('schedule')}
                        onChange={(e) => updateField('eventDate', e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {lang === 'mr' ? 'वेळ / मुहूर्त (Time)' : 'Time / Muhurat'}
                      </label>
                      <input
                        type="text"
                        value={content.eventTime}
                        onFocus={() => setSelectedBlock('schedule')}
                        onChange={(e) => updateField('eventTime', e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {lang === 'mr' ? 'कार्यक्रम स्थळ (Venue)' : 'Venue / Address'}
                    </label>
                    <input
                      type="text"
                      value={content.venue}
                      onFocus={() => setSelectedBlock('venue')}
                      onChange={(e) => updateField('venue', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {lang === 'mr' ? 'निमंत्रक (Host)' : 'Host / Family Name'}
                      </label>
                      <input
                        type="text"
                        value={content.hostLine}
                        onFocus={() => setSelectedBlock('host')}
                        onChange={(e) => updateField('hostLine', e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {lang === 'mr' ? 'संपर्क नंबर (Phone)' : 'Contact Phone'}
                      </label>
                      <input
                        type="text"
                        value={content.rsvpPhone}
                        onFocus={() => setSelectedBlock('host')}
                        onChange={(e) => updateField('rsvpPhone', e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {lang === 'mr' ? 'तळटीप / शुभेच्छा ओळ' : 'Footer Blessing Line'}
                    </label>
                    <input
                      type="text"
                      value={content.footerBlessing}
                      onFocus={() => setSelectedBlock('host')}
                      onChange={(e) => updateField('footerBlessing', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                    />
                  </div>
                </div>
              </>
            )}

            {/* TAB 2: PHOTO UPLOAD & FRAME */}
            {activeTab === 'photo' && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center space-y-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  {content.photoDataUrl ? (
                    <div className="flex flex-col items-center gap-3">
                      <img
                        src={content.photoDataUrl}
                        alt={lang === 'mr' ? 'अपलोड केलेला फोटो' : 'Uploaded photo'}
                        className="w-24 h-24 rounded-full object-cover border-2 border-orange-500 shadow-xs"
                      />
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>{lang === 'mr' ? 'फोटो बदला' : 'Replace Photo'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setContent((prev) => ({
                              ...prev,
                              photoDataUrl: null,
                              showPhoto: false,
                            }))
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{lang === 'mr' ? 'काढा' : 'Remove'}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="w-12 h-12 rounded-full bg-white border border-slate-200 flex items-center justify-center mx-auto text-slate-500">
                        <Upload className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-800">
                          {lang === 'mr'
                            ? 'वधू-वर, बाळ किंवा देवतेचा फोटो अपलोड करा'
                            : 'Upload Couple, Baby, Birthday, or Deity Photo'}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          JPG, PNG, WEBP (Max 8 MB)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <Upload className="w-4 h-4" />
                        <span>{lang === 'mr' ? 'गॅलरीतून फोटो निवडा' : 'Choose Photo'}</span>
                      </button>
                    </>
                  )}
                  {photoError && <p className="text-xs font-semibold text-rose-600">{photoError}</p>}
                </div>

                {content.photoDataUrl && (
                  <div className="space-y-4">
                    <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-white cursor-pointer">
                      <span className="text-xs font-bold text-slate-800">
                        {lang === 'mr' ? 'पत्रिकेवर फोटो दाखवा' : 'Show Photo on Invitation'}
                      </span>
                      <input
                        type="checkbox"
                        checked={content.showPhoto}
                        onChange={(e) => updateField('showPhoto', e.target.checked)}
                        className="w-4 h-4 accent-orange-600"
                      />
                    </label>

                    <div>
                      <p className="text-xs font-semibold text-slate-700 mb-2">
                        {lang === 'mr' ? 'फोटो फ्रेम आकार निवडा' : 'Photo Frame Shape'}
                      </p>
                      <div className="grid grid-cols-4 gap-2">
                        {(
                          [
                            { id: 'circle', mr: 'गोल', en: 'Circle' },
                            { id: 'arch', mr: 'कमान', en: 'Arch' },
                            { id: 'oval', mr: 'अंडाकृती', en: 'Oval' },
                            { id: 'rounded', mr: 'चौकोनी', en: 'Rounded' },
                          ] as { id: PhotoFrameShape; mr: string; en: string }[]
                        ).map((shape) => (
                          <button
                            key={shape.id}
                            type="button"
                            onClick={() => updateField('photoShape', shape.id)}
                            className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                              content.photoShape === shape.id
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {lang === 'mr' ? shape.mr : shape.en}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1">
                        <span>{lang === 'mr' ? 'फोटो झूम (Zoom)' : 'Photo Zoom'}</span>
                        <span className="font-mono">{Math.round(content.photoScale * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0.85}
                        max={1.7}
                        step={0.05}
                        value={content.photoScale}
                        onChange={(e) => updateField('photoScale', Number(e.target.value))}
                        className="w-full accent-orange-600"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: COLORS & FONTS */}
            {activeTab === 'style' && (
              <div className="space-y-5">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-bold text-slate-800">
                      {lang === 'mr' ? 'मराठी / इंग्रजी फॉन्ट निवडा' : 'Select Typography Font'}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setOverrides((prev) => ({
                          ...prev,
                          primaryColor: null,
                          accentColor: null,
                          bgColor: null,
                          textColor: null,
                          fontId: null,
                          fontScale: 1,
                        }))
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-700 hover:underline cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{lang === 'mr' ? 'मूळ रंग व फॉन्ट' : 'Reset Style'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {INVITATION_FONTS.map((f) => {
                      const activeFontId: InvitationFontId = overrides.fontId || template.fontId;
                      const isSelected = activeFontId === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setOverrides((prev) => ({ ...prev, fontId: f.id }))}
                          className={`text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                            isSelected
                              ? 'border-orange-600 bg-orange-50/70 text-slate-900'
                              : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                          }`}
                        >
                          <span
                            className="block text-sm font-bold leading-snug"
                            style={{ fontFamily: f.cssFamily }}
                          >
                            {lang === 'mr' ? 'शुभविवाह निमंत्रण' : 'Shubh Invitation'}
                          </span>
                          <span className="block text-[11px] text-slate-500 mt-0.5 truncate">
                            {lang === 'mr' ? f.labelMr : f.labelEn}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Font Size Scale */}
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1">
                    <span>{lang === 'mr' ? 'अक्षर आकार (Text Size)' : 'Text Size Scale'}</span>
                    <span className="font-mono">{Math.round(overrides.fontScale * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.85}
                    max={1.18}
                    step={0.02}
                    value={overrides.fontScale}
                    onChange={(e) =>
                      setOverrides((prev) => ({ ...prev, fontScale: Number(e.target.value) }))
                    }
                    className="w-full accent-orange-600"
                  />
                </div>

                {/* Custom Color Pickers */}
                <div>
                  <p className="text-xs font-bold text-slate-800 mb-2">
                    {lang === 'mr' ? 'कस्टम रंग निवडा' : 'Custom Colors'}
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      {
                        labelMr: 'मुख्य रंग (शीर्षक)',
                        labelEn: 'Primary Color',
                        val: overrides.primaryColor || template.palette.primary,
                        key: 'primaryColor' as const,
                      },
                      {
                        labelMr: 'अ‍ॅक्सेंट / सोनेरी रंग',
                        labelEn: 'Accent / Gold',
                        val: overrides.accentColor || template.palette.accent,
                        key: 'accentColor' as const,
                      },
                      {
                        labelMr: 'बॅकग्राउंड रंग',
                        labelEn: 'Background',
                        val: overrides.bgColor || template.palette.bgStart,
                        key: 'bgColor' as const,
                      },
                      {
                        labelMr: 'मजकूर रंग',
                        labelEn: 'Body Text',
                        val: overrides.textColor || template.palette.text,
                        key: 'textColor' as const,
                      },
                    ].map((c) => (
                      <label
                        key={c.key}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer"
                      >
                        <span className="text-xs font-semibold text-slate-700 truncate">
                          {lang === 'mr' ? c.labelMr : c.labelEn}
                        </span>
                        <input
                          type="color"
                          value={c.val}
                          onChange={(e) =>
                            setOverrides((prev) => ({ ...prev, [c.key]: e.target.value }))
                          }
                          className="w-8 h-7 rounded cursor-pointer border border-slate-300 bg-white"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Quick Color Theme Swatches */}
                <div>
                  <p className="text-xs font-bold text-slate-800 mb-2">
                    {lang === 'mr' ? 'झटपट रंग थीम' : 'Quick Color Presets'}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {CURATED_SWATCHES.map((sw) => (
                      <button
                        key={sw.nameEn}
                        type="button"
                        onClick={() =>
                          setOverrides((prev) => ({
                            ...prev,
                            primaryColor: sw.primary,
                            accentColor: sw.accent,
                            bgColor: sw.bg,
                            textColor: sw.text,
                          }))
                        }
                        className="p-2 rounded-xl border border-slate-200 hover:border-slate-400 bg-white text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-1 mb-1">
                          <span className="w-4 h-4 rounded-full border border-slate-200" style={{ backgroundColor: sw.bg }} />
                          <span className="w-4 h-4 rounded-full" style={{ backgroundColor: sw.primary }} />
                          <span className="w-4 h-4 rounded-full" style={{ backgroundColor: sw.accent }} />
                        </div>
                        <span className="block text-[11px] font-semibold text-slate-700 truncate">
                          {lang === 'mr' ? sw.nameMr : sw.nameEn}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: REPOSITION BLOCKS (DRAG + SLIDERS) */}
            {activeTab === 'position' && (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                  {lang === 'mr'
                    ? 'प्रिव्ह्यू कार्डवरील कोणताही मजकूर किंवा फोटो बोटाने / माऊसने थेट ओढून (Drag) हलवा किंवा खालील स्लायडरने अचूक पोझिशन सेट करा.'
                    : 'Drag any text block or photo directly on the invitation preview card, or select a block below to fine-tune its X/Y position.'}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {BLOCK_LABELS.map((blk) => {
                    const isActive = activeBlockKey === blk.key;
                    const off = overrides.offsets[blk.key];
                    const isMoved = off.x !== 0 || off.y !== 0;
                    return (
                      <button
                        key={blk.key}
                        type="button"
                        onClick={() => setSelectedBlock(blk.key)}
                        className={`text-left px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span className="block truncate">{lang === 'mr' ? blk.mr : blk.en}</span>
                        {isMoved && (
                          <span className={`block text-[10px] font-mono mt-0.5 ${isActive ? 'text-orange-300' : 'text-orange-600'}`}>
                            x:{off.x}, y:{off.y}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">
                      {lang === 'mr'
                        ? BLOCK_LABELS.find((b) => b.key === activeBlockKey)?.mr
                        : BLOCK_LABELS.find((b) => b.key === activeBlockKey)?.en}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setOverrides((prev) => ({
                          ...prev,
                          offsets: { ...prev.offsets, [activeBlockKey]: { x: 0, y: 0 } },
                        }))
                      }
                      className="text-[11px] font-semibold text-orange-700 hover:underline cursor-pointer"
                    >
                      {lang === 'mr' ? 'मध्यभागी आणा' : 'Center Block'}
                    </button>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-slate-600 mb-1">
                      <span>{lang === 'mr' ? 'डावीकडे / उजवीकडे (X)' : 'Horizontal (X)'}</span>
                      <span className="font-mono">{activeBlockOffset.x}px</span>
                    </div>
                    <input
                      type="range"
                      min={-160}
                      max={160}
                      step={2}
                      value={activeBlockOffset.x}
                      onChange={(e) => setBlockOffsetAxis(activeBlockKey, 'x', Number(e.target.value))}
                      className="w-full accent-orange-600"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-slate-600 mb-1">
                      <span>{lang === 'mr' ? 'वर / खाली (Y)' : 'Vertical (Y)'}</span>
                      <span className="font-mono">{activeBlockOffset.y}px</span>
                    </div>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      step={2}
                      value={activeBlockOffset.y}
                      onChange={(e) => setBlockOffsetAxis(activeBlockKey, 'y', Number(e.target.value))}
                      className="w-full accent-orange-600"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setOverrides((prev) => ({ ...prev, offsets: createDefaultOffsets() }))
                  }
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{lang === 'mr' ? 'सर्व पोझिशन रिसेट करा' : 'Reset All Positions'}</span>
                </button>
              </div>
            )}

            {/* TAB 5: SWITCH TEMPLATE WITHOUT LOSING EDITS */}
            {activeTab === 'templates' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-600">
                  {lang === 'mr'
                    ? 'तुमचा लिहिलेला मजकूर व फोटो कायम ठेवून कोणतेही दुसरे टेम्पलेट लगेच वापरून पहा.'
                    : 'Try any of the 150+ templates instantly without losing your edited text or uploaded photo.'}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={switchCategory}
                    onChange={(e) => setSwitchCategory(e.target.value as InvitationCategoryId | 'all')}
                    className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 bg-white"
                  >
                    <option value="all">
                      {lang === 'mr' ? `सर्व प्रकार (${allTemplates.length})` : `All Categories (${allTemplates.length})`}
                    </option>
                    {INVITATION_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.order}. {lang === 'mr' ? c.nameMr : c.nameEn}
                      </option>
                    ))}
                  </select>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={switchSearch}
                      onChange={(e) => setSwitchSearch(e.target.value)}
                      placeholder={lang === 'mr' ? 'टेम्पलेट शोधा...' : 'Search template...'}
                      className="w-full pl-8 pr-2.5 py-2 rounded-lg border border-slate-300 text-xs text-slate-800"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  {switcherTemplates.slice(0, 30).map((t) => {
                    const isCurrent = t.id === template.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          onChangeTemplate(t);
                          setOverrides((prev) => ({
                            ...prev,
                            primaryColor: null,
                            accentColor: null,
                            bgColor: null,
                            textColor: null,
                            fontId: null,
                          }));
                        }}
                        className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                          isCurrent
                            ? 'border-orange-600 ring-2 ring-orange-500/20 bg-orange-50/50'
                            : 'border-slate-200 hover:border-slate-400 bg-white'
                        }`}
                      >
                        <div
                          className="h-10 rounded-lg border border-black/10 mb-2 flex items-center justify-between px-2.5"
                          style={{
                            background: `linear-gradient(135deg, ${t.palette.bgStart}, ${t.palette.bgEnd})`,
                          }}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-white/60"
                            style={{ backgroundColor: t.palette.primary }}
                          />
                          <span
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: t.palette.accent }}
                          />
                        </div>
                        <p className="text-xs font-bold text-slate-900 line-clamp-1">
                          {lang === 'mr' ? t.nameMr : t.nameEn}
                        </p>
                        <p className="text-[10px] text-slate-500 truncate">
                          {lang === 'mr' ? t.styleLabelMr : t.styleLabelEn}
                        </p>
                      </button>
                    );
                  })}
                </div>
                {switcherTemplates.length > 30 && (
                  <p className="text-[11px] text-slate-500 text-center">
                    {lang === 'mr'
                      ? `आणखी ${switcherTemplates.length - 30} टेम्पलेट्ससाठी प्रकार किंवा शोध वापरा.`
                      : `Filter by category or search to browse the remaining ${switcherTemplates.length - 30} templates.`}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Sticky Live Interactive Invitation Canvas */}
        <div className="lg:col-span-6 xl:col-span-7 lg:sticky lg:top-20 flex flex-col items-center">
          <div className="w-full max-w-[520px] bg-slate-100 border border-slate-200 rounded-2xl p-3 sm:p-5 shadow-inner print:bg-white print:border-0 print:p-0 print:shadow-none">
            <div className="no-print flex items-center justify-between gap-2 mb-3 text-xs text-slate-600">
              <span className="font-semibold">
                {lang === 'mr'
                  ? 'लाईव्ह प्रिव्ह्यू (मजकूर ओढून हलवा)'
                  : 'Live Canvas (Drag blocks to reposition)'}
              </span>
              {selectedBlock && (
                <button
                  type="button"
                  onClick={() => setSelectedBlock(null)}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  {lang === 'mr' ? 'सिलेक्शन लपवा' : 'Hide Selection'}
                </button>
              )}
            </div>

            <div className="w-full rounded-xl overflow-hidden shadow-xl bg-white touch-none select-none print:shadow-none print:rounded-none">
              <InvitationCardSvg
                svgRef={svgRef}
                template={template}
                content={content}
                overrides={overrides}
                interactive
                selectedBlock={selectedBlock}
                onSelectBlock={(key) => setSelectedBlock(key)}
                onStartDrag={handleStartDrag}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
