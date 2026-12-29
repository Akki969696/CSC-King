import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import type { Lang } from '../data/catalog';
import {
  getCategoryById,
  INVITATION_CATEGORIES,
  INVITATION_STYLES,
} from '../invitationMaker/categories';
import { AdminTemplateManagerModal } from '../invitationMaker/components/AdminTemplateManagerModal';
import { InvitationEditor } from '../invitationMaker/components/InvitationEditor';
import { LazyTemplateCard } from '../invitationMaker/components/LazyTemplateCard';
import { TemplatePreviewModal } from '../invitationMaker/components/TemplatePreviewModal';
import { BUILT_IN_INVITATION_TEMPLATES } from '../invitationMaker/templates';
import { loadAllInvitationTemplates } from '../invitationMaker/templateStore';
import type {
  InvitationCategoryId,
  InvitationStyleId,
  InvitationTemplate,
} from '../invitationMaker/types';

interface InvitationMakerPageProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
}

const INITIAL_ALL_LIMIT = 30;

export const InvitationMakerPage: React.FC<InvitationMakerPageProps> = ({
  lang,
  onChangeLang,
}) => {
  const [templates, setTemplates] = useState<InvitationTemplate[]>(BUILT_IN_INVITATION_TEMPLATES);
  const [selectedCategory, setSelectedCategory] = useState<InvitationCategoryId | 'all'>('all');
  const [selectedStyle, setSelectedStyle] = useState<InvitationStyleId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState<number>(INITIAL_ALL_LIMIT);

  const [previewTemplate, setPreviewTemplate] = useState<InvitationTemplate | null>(null);
  const [editingTemplate, setEditingTemplate] = useState<InvitationTemplate | null>(null);
  const [adminModalOpen, setAdminModalOpen] = useState(false);

  const refreshTemplates = useCallback(async () => {
    const loaded = await loadAllInvitationTemplates();
    setTemplates(loaded);
  }, []);

  useEffect(() => {
    refreshTemplates();
  }, [refreshTemplates]);

  // Reset pagination when filters change
  useEffect(() => {
    setVisibleLimit(INITIAL_ALL_LIMIT);
  }, [selectedCategory, selectedStyle, searchQuery]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: templates.length };
    for (const c of INVITATION_CATEGORIES) counts[c.id] = 0;
    for (const t of templates) {
      counts[t.categoryId] = (counts[t.categoryId] || 0) + 1;
    }
    return counts;
  }, [templates]);

  const customTemplates = useMemo(
    () => templates.filter((t) => Boolean(t.isCustom)),
    [templates]
  );

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return templates.filter((t) => {
      if (selectedCategory !== 'all' && t.categoryId !== selectedCategory) return false;
      if (selectedStyle !== 'all' && t.styleId !== selectedStyle) return false;
      if (!q) return true;
      const cat = getCategoryById(t.categoryId);
      return (
        t.nameMr.toLowerCase().includes(q) ||
        t.nameEn.toLowerCase().includes(q) ||
        t.styleLabelMr.toLowerCase().includes(q) ||
        t.styleLabelEn.toLowerCase().includes(q) ||
        cat.nameMr.toLowerCase().includes(q) ||
        cat.nameEn.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q)
      );
    });
  }, [templates, selectedCategory, selectedStyle, searchQuery]);

  const displayedTemplates = useMemo(() => {
    if (selectedCategory !== 'all' || searchQuery.trim() || selectedStyle !== 'all') {
      return filteredTemplates;
    }
    return filteredTemplates.slice(0, visibleLimit);
  }, [filteredTemplates, selectedCategory, searchQuery, selectedStyle, visibleLimit]);

  const previewIndex = useMemo(() => {
    if (!previewTemplate) return -1;
    return filteredTemplates.findIndex((t) => t.id === previewTemplate.id);
  }, [previewTemplate, filteredTemplates]);

  const handleSelectTemplate = useCallback((template: InvitationTemplate) => {
    setPreviewTemplate(null);
    setEditingTemplate(template);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const activeCategoryMeta =
    selectedCategory === 'all' ? null : getCategoryById(selectedCategory);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Strict 3-Zone Top Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 no-print">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">
                {lang === 'mr' ? 'सेवा केंद्र' : 'Seva Kendra'}
              </span>
            </Link>
            <span className="text-slate-300 hidden sm:inline">/</span>
            <h1 className="font-display text-sm sm:text-base font-extrabold text-slate-900 truncate">
              {lang === 'mr'
                ? 'मराठी निमंत्रण पत्रिका मेकर'
                : 'Marathi Invitation Card Maker'}
            </h1>
          </div>

          <nav className="hidden md:flex items-center gap-5 text-xs font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => setEditingTemplate(null)}
              className={`cursor-pointer transition-colors ${
                !editingTemplate ? 'text-orange-700 font-bold' : 'hover:text-slate-900'
              }`}
            >
              {lang === 'mr'
                ? `टेम्पलेट गॅलरी (${templates.length})`
                : `Template Gallery (${templates.length})`}
            </button>
            <button
              type="button"
              onClick={() => setAdminModalOpen(true)}
              className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'mr' ? 'अ‍ॅडमिन: टेम्पलेट जोडा' : 'Admin: Add Template'}</span>
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAdminModalOpen(true)}
              className="md:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold cursor-pointer"
              aria-label={lang === 'mr' ? 'अ‍ॅडमिन टेम्पलेट जोडा' : 'Add template'}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'mr' ? 'जोडा' : 'Add'}</span>
            </button>

            <div
              className="inline-flex items-center p-0.5 rounded-lg border border-slate-200 bg-slate-100"
              role="group"
              aria-label="Language switch"
            >
              <button
                type="button"
                onClick={() => onChangeLang('mr')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  lang === 'mr' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                मराठी
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  lang === 'en' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                English
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-[1320px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {editingTemplate ? (
          <InvitationEditor
            template={editingTemplate}
            allTemplates={templates}
            lang={lang}
            onBackToGallery={() => setEditingTemplate(null)}
            onChangeTemplate={(next) => setEditingTemplate(next)}
          />
        ) : (
          <div className="space-y-6">
            {/* Compact Hero & Search Header */}
            <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 shadow-xs">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
                <div className="space-y-2 max-w-2xl">
                  <p className="text-xs font-semibold text-orange-700">
                    {lang === 'mr'
                      ? `१५ समारंभ प्रकार · ${templates.length} मूळ डिझाईन टेम्पलेट्स · १००% मोफत PNG, JPG व A4 PDF`
                      : `15 Event Categories · ${templates.length} Original Templates · 100% Free PNG, JPG & A4 PDF`}
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
                    {lang === 'mr'
                      ? 'तुमच्या समारंभासाठी सुंदर मराठी निमंत्रण पत्रिका निवडा'
                      : 'Choose from 150 Original Marathi & English Invitation Templates'}
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {lang === 'mr'
                      ? 'लग्नपत्रिका, साखरपुडा, हळद, मेहंदी, डोहाळे जेवण, बारसे, वाढदिवस, वास्तुशांती, गृहप्रवेश, सत्यनारायण पूजा, गणेशोत्सव, धार्मिक कार्यक्रम, लग्न वाढदिवस व मुंजीसाठी प्रत्येकी १० स्वतंत्र डिझाईन्स.'
                      : '10 genuinely distinct layouts and styles in every single category — edit Marathi or English text, upload a photo, reposition blocks, and download print-ready files for free.'}
                  </p>
                </div>

                {/* Search Input */}
                <div className="w-full lg:w-96 space-y-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={
                        lang === 'mr'
                          ? 'शोधा (उदा. लग्न, गणेश, मोरपंख, वास्तुशांती, पैठणी)...'
                          : 'Search templates (e.g. Wedding, Peacock, Ganpati, Haldi)...'
                      }
                      className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                        aria-label="Clear search"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* 15 Category Filter Tabs */}
            <section aria-label="Invitation Categories" className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {lang === 'mr' ? '१५ निमंत्रण प्रकार (प्रत्येकी १० टेम्पलेट्स)' : '15 Categories (10 Templates Each)'}
                </h3>
                {(selectedCategory !== 'all' || selectedStyle !== 'all' || searchQuery) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('all');
                      setSelectedStyle('all');
                      setSearchQuery('');
                    }}
                    className="text-xs font-semibold text-orange-700 hover:underline cursor-pointer"
                  >
                    {lang === 'mr' ? 'सर्व फिल्टर काढा' : 'Clear all filters'}
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  {lang === 'mr' ? 'सर्व प्रकार' : 'All Categories'}{' '}
                  <span className="font-mono opacity-80">({categoryCounts.all})</span>
                </button>

                {INVITATION_CATEGORIES.map((cat) => {
                  const isActive = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-orange-300 hover:text-slate-900'
                      }`}
                    >
                      <span>
                        {cat.order}. {lang === 'mr' ? cat.nameMr : cat.nameEn}{' '}
                        <span className="font-mono opacity-80">({categoryCounts[cat.id] || 0})</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* 10 Visual Style Filter Row */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 shrink-0 mr-1">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{lang === 'mr' ? 'स्टाईल:' : 'Style:'}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedStyle('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                    selectedStyle === 'all'
                      ? 'bg-slate-800 text-white border-slate-800'
                      : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
                  }`}
                >
                  {lang === 'mr' ? 'सर्व १० स्टाईल्स' : 'All 10 Styles'}
                </button>
                {INVITATION_STYLES.map((st) => {
                  const isActive = selectedStyle === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setSelectedStyle(st.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400 hover:text-slate-900'
                      }`}
                    >
                      {lang === 'mr' ? st.labelMr : st.labelEn}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Active Category Banner & Results Count */}
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {activeCategoryMeta
                    ? `${activeCategoryMeta.order}. ${
                        lang === 'mr' ? activeCategoryMeta.nameMr : activeCategoryMeta.nameEn
                      }`
                    : lang === 'mr'
                    ? 'सर्व निमंत्रण टेम्पलेट्स'
                    : 'All Invitation Templates'}
                </h3>
                {activeCategoryMeta && (
                  <p className="text-xs text-slate-500 mt-0.5">
                    {lang === 'mr' ? activeCategoryMeta.shortDescMr : activeCategoryMeta.shortDescEn}
                  </p>
                )}
              </div>
              <p className="text-xs font-mono text-slate-500">
                {lang === 'mr'
                  ? `दाखवत आहे ${displayedTemplates.length} / ${filteredTemplates.length} टेम्पलेट्स`
                  : `Showing ${displayedTemplates.length} of ${filteredTemplates.length} templates`}
              </p>
            </div>

            {/* Responsive Template Grid */}
            {displayedTemplates.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
                <p className="text-sm font-semibold text-slate-700">
                  {lang === 'mr'
                    ? 'तुमच्या शोधाशी जुळणारे टेम्पलेट सापडले नाही.'
                    : 'No templates matched your current filter or search.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSelectedStyle('all');
                    setSearchQuery('');
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                >
                  {lang === 'mr' ? 'सर्व १५० टेम्पलेट्स दाखवा' : 'Show All 150 Templates'}
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
                  {displayedTemplates.map((template) => (
                    <LazyTemplateCard
                      key={template.id}
                      template={template}
                      lang={lang}
                      onPreview={(t) => setPreviewTemplate(t)}
                      onSelect={handleSelectTemplate}
                    />
                  ))}
                </div>

                {/* Load More / Show All 150 Controls (keeps initial Android DOM light) */}
                {displayedTemplates.length < filteredTemplates.length && (
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setVisibleLimit((prev) => prev + 30)}
                      className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-orange-700 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      {lang === 'mr'
                        ? `आणखी ३० टेम्पलेट्स लोड करा (${filteredTemplates.length - displayedTemplates.length} बाकी)`
                        : `Load 30 More (${filteredTemplates.length - displayedTemplates.length} remaining)`}
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisibleLimit(filteredTemplates.length)}
                      className="px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
                    >
                      {lang === 'mr'
                        ? `सर्व ${filteredTemplates.length} एकाच वेळी पहा`
                        : `Show All ${filteredTemplates.length}`}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </main>

      {/* Full-Size Template Preview Lightbox */}
      <TemplatePreviewModal
        template={previewTemplate}
        lang={lang}
        onClose={() => setPreviewTemplate(null)}
        onSelect={handleSelectTemplate}
        hasPrev={previewIndex > 0}
        hasNext={previewIndex >= 0 && previewIndex < filteredTemplates.length - 1}
        onPrev={() => {
          if (previewIndex > 0) setPreviewTemplate(filteredTemplates[previewIndex - 1]);
        }}
        onNext={() => {
          if (previewIndex >= 0 && previewIndex < filteredTemplates.length - 1) {
            setPreviewTemplate(filteredTemplates[previewIndex + 1]);
          }
        }}
      />

      {/* Admin Data-Driven Template Manager */}
      <AdminTemplateManagerModal
        isOpen={adminModalOpen}
        lang={lang}
        customTemplates={customTemplates}
        onClose={() => setAdminModalOpen(false)}
        onTemplatesChanged={refreshTemplates}
      />
    </div>
  );
};
