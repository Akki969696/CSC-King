import React, { useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import {
  createContentForCategory,
  INVITATION_CATEGORIES,
  INVITATION_FONTS,
  INVITATION_STYLES,
} from '../categories';
import { InvitationCardSvg } from '../InvitationCardSvg';
import { deleteAdminCustomTemplate, saveAdminCustomTemplate } from '../templateStore';
import type {
  InvitationBorderStyle,
  InvitationCategoryId,
  InvitationFontId,
  InvitationLayoutId,
  InvitationMotifId,
  InvitationPatternId,
  InvitationStyleId,
  InvitationTemplate,
  PhotoFrameShape,
} from '../types';

interface AdminTemplateManagerModalProps {
  isOpen: boolean;
  lang: 'mr' | 'en';
  customTemplates: InvitationTemplate[];
  onClose: () => void;
  onTemplatesChanged: () => Promise<void> | void;
}

const LAYOUT_OPTIONS: { id: InvitationLayoutId; label: string }[] = [
  { id: 'temple-arch', label: 'Temple Arch (Traditional)' },
  { id: 'royal-crest', label: 'Royal Crest' },
  { id: 'split-ribbon', label: 'Split Top Ribbon' },
  { id: 'peacock-canopy', label: 'Peacock Canopy' },
  { id: 'botanical-wreath', label: 'Botanical Wreath' },
  { id: 'sacred-sanctum', label: 'Sacred Sanctum' },
  { id: 'editorial-asymmetric', label: 'Editorial Left-Aligned' },
  { id: 'arch-window', label: 'Arch Window' },
  { id: 'canopy-botanical', label: 'Nature Canopy' },
  { id: 'palace-durbar', label: 'Palace Durbar' },
];

const BORDER_OPTIONS: { id: InvitationBorderStyle; label: string }[] = [
  { id: 'paithani-double', label: 'Paithani Double' },
  { id: 'jharokha-gold', label: 'Jharokha Gold' },
  { id: 'lotus-frame', label: 'Lotus Frame' },
  { id: 'peacock-arch', label: 'Peacock Arch' },
  { id: 'floral-garland', label: 'Floral Garland' },
  { id: 'temple-pillars', label: 'Temple Pillars' },
  { id: 'geometric-hairline', label: 'Geometric Hairline' },
  { id: 'pearl-arch', label: 'Pearl Arch' },
  { id: 'vine-frame', label: 'Vine Frame' },
  { id: 'peshwai-durbar', label: 'Peshwai Durbar' },
];

const PATTERN_OPTIONS: { id: InvitationPatternId; label: string }[] = [
  { id: 'paithani-dots', label: 'Paithani Dots' },
  { id: 'jali-lattice', label: 'Jali Lattice' },
  { id: 'mandala-halo', label: 'Mandala Halo' },
  { id: 'peacock-feathers', label: 'Peacock Feathers' },
  { id: 'marigold-petals', label: 'Marigold Petals' },
  { id: 'sacred-rays', label: 'Sacred Rays' },
  { id: 'swiss-grid', label: 'Minimal Grid' },
  { id: 'watercolor-wash', label: 'Watercolor Wash' },
  { id: 'botanical-leaves', label: 'Botanical Leaves' },
  { id: 'royal-damask', label: 'Royal Damask' },
];

const MOTIF_OPTIONS: { id: InvitationMotifId; label: string }[] = [
  { id: 'ganpati', label: 'Shri Ganpati' },
  { id: 'kalash', label: 'Mangal Kalash' },
  { id: 'peacock', label: 'Peacock Feather' },
  { id: 'lotus', label: 'Sacred Lotus' },
  { id: 'rings', label: 'Engagement Rings' },
  { id: 'marigold', label: 'Marigold Flower' },
  { id: 'paisley', label: 'Mehendi Paisley' },
  { id: 'cradle', label: 'Baby Cradle' },
  { id: 'cake', label: 'Birthday Cake' },
  { id: 'home', label: 'Vastu Home' },
  { id: 'om-diya', label: 'Om & Diya' },
  { id: 'laurel', label: 'Anniversary Laurel' },
  { id: 'vedic-sun', label: 'Vedic Sun' },
  { id: 'lantern', label: 'Festive Lantern' },
  { id: 'toran', label: 'Mango Toran' },
];

export const AdminTemplateManagerModal: React.FC<AdminTemplateManagerModalProps> = ({
  isOpen,
  lang,
  customTemplates,
  onClose,
  onTemplatesChanged,
}) => {
  const [categoryId, setCategoryId] = useState<InvitationCategoryId>('lagna-patrika');
  const [nameMr, setNameMr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [styleId, setStyleId] = useState<InvitationStyleId>('traditional-maharashtrian');
  const [layout, setLayout] = useState<InvitationLayoutId>('temple-arch');
  const [borderStyle, setBorderStyle] = useState<InvitationBorderStyle>('paithani-double');
  const [pattern, setPattern] = useState<InvitationPatternId>('paithani-dots');
  const [motif, setMotif] = useState<InvitationMotifId>('ganpati');
  const [fontId, setFontId] = useState<InvitationFontId>('tiro-marathi');
  const [photoShape, setPhotoShape] = useState<PhotoFrameShape>('arch');
  const [bgStart, setBgStart] = useState('#FFF8F0');
  const [bgEnd, setBgEnd] = useState('#FCE7D2');
  const [primary, setPrimary] = useState('#8B0000');
  const [accent, setAccent] = useState('#C59B27');
  const [textColor, setTextColor] = useState('#2B1111');
  const [isDark, setIsDark] = useState(false);
  const [hasToran, setHasToran] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string>('');

  const previewTemplate: InvitationTemplate = useMemo(() => {
    const styleObj = INVITATION_STYLES.find((s) => s.id === styleId) || INVITATION_STYLES[0];
    return {
      id: `custom-preview`,
      categoryId,
      nameMr: nameMr.trim() || 'नवीन अ‍ॅडमिन टेम्पलेट',
      nameEn: nameEn.trim() || 'New Admin Template',
      styleId,
      styleLabelMr: styleObj.labelMr,
      styleLabelEn: styleObj.labelEn,
      layout,
      borderStyle,
      pattern,
      motif,
      secondaryMotif: motif,
      fontId,
      photoShape,
      hasToran,
      hasCornerOrnaments: true,
      hasMandalaBackdrop: true,
      headerAlignment: layout === 'editorial-asymmetric' ? 'left' : 'center',
      palette: {
        bgStart,
        bgEnd,
        surface: isDark ? '#1E293B' : '#FFFFFF',
        primary,
        secondary: accent,
        accent,
        text: textColor,
        mutedText: isDark ? '#CBD5E1' : '#57534E',
        border: accent,
        isDark,
      },
      isCustom: true,
    };
  }, [
    categoryId,
    nameMr,
    nameEn,
    styleId,
    layout,
    borderStyle,
    pattern,
    motif,
    fontId,
    photoShape,
    bgStart,
    bgEnd,
    primary,
    accent,
    textColor,
    isDark,
    hasToran,
  ]);

  const sampleContent = useMemo(
    () => createContentForCategory(categoryId, lang, photoShape),
    [categoryId, lang, photoShape]
  );

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameMr.trim() || !nameEn.trim()) {
      setFeedback(
        lang === 'mr'
          ? 'कृपया मराठी आणि इंग्रजी दोन्ही नावे लिहा.'
          : 'Please provide both Marathi and English template names.'
      );
      return;
    }

    setSaving(true);
    setFeedback('');
    try {
      const uniqueId = `custom-${categoryId}-${Date.now().toString(36)}`;
      const { syncedToCloud } = await saveAdminCustomTemplate({
        ...previewTemplate,
        id: uniqueId,
        nameMr: nameMr.trim(),
        nameEn: nameEn.trim(),
      });
      await onTemplatesChanged();
      setNameMr('');
      setNameEn('');
      setFeedback(
        syncedToCloud
          ? lang === 'mr'
            ? 'नवीन टेम्पलेट सेव्ह व क्लाउडवर सिंक झाले!'
            : 'New template saved and synced to Firestore!'
          : lang === 'mr'
          ? 'नवीन टेम्पलेट या डिव्हाइसवर सेव्ह झाले (क्लाउड सिंकसाठी अ‍ॅडमिन लॉगिन करा).'
          : 'New template saved locally (sign in as Print Hub Admin to sync across devices).'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteAdminCustomTemplate(id);
    await onTemplatesChanged();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'mr' ? 'अ‍ॅडमिन टेम्पलेट व्यवस्थापन' : 'Admin Template Manager'}
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {lang === 'mr' ? 'डेटा-ड्रिव्हन टेम्पलेट आर्किटेक्चर' : 'Data-Driven Template Architecture'}
            </p>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {lang === 'mr' ? 'अ‍ॅडमिन: नवीन निमंत्रण टेम्पलेट जोडा' : 'Admin: Add New Invitation Template'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-5 max-h-[82vh] overflow-y-auto">
          {/* Form */}
          <form onSubmit={handleSave} className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {lang === 'mr' ? 'प्रकार निवडा (15 Categories)' : 'Target Category'}
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value as InvitationCategoryId)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                >
                  {INVITATION_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.order}. {c.nameMr} ({c.nameEn})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {lang === 'mr' ? 'स्टाईल थीम' : 'Style Theme'}
                </label>
                <select
                  value={styleId}
                  onChange={(e) => setStyleId(e.target.value as InvitationStyleId)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                >
                  {INVITATION_STYLES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.labelMr} ({s.labelEn})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {lang === 'mr' ? 'टेम्पलेटचे मराठी नाव *' : 'Template Marathi Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={nameMr}
                  onChange={(e) => setNameMr(e.target.value)}
                  placeholder="उदा. शाही पैठणी सुवर्ण पत्रिका"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {lang === 'mr' ? 'टेम्पलेटचे इंग्रजी नाव *' : 'Template English Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder="e.g. Royal Paithani Gold Card"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Layout</label>
                <select
                  value={layout}
                  onChange={(e) => setLayout(e.target.value as InvitationLayoutId)}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  {LAYOUT_OPTIONS.map((o) => (
                    <option key={o.id} value={o.id}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Border</label>
                <select
                  value={borderStyle}
                  onChange={(e) => setBorderStyle(e.target.value as InvitationBorderStyle)}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  {BORDER_OPTIONS.map((o) => (
                    <option key={o.id} value={o.id}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Pattern</label>
                <select
                  value={pattern}
                  onChange={(e) => setPattern(e.target.value as InvitationPatternId)}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  {PATTERN_OPTIONS.map((o) => (
                    <option key={o.id} value={o.id}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Motif</label>
                <select
                  value={motif}
                  onChange={(e) => setMotif(e.target.value as InvitationMotifId)}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  {MOTIF_OPTIONS.map((o) => (
                    <option key={o.id} value={o.id}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Font</label>
                <select
                  value={fontId}
                  onChange={(e) => setFontId(e.target.value as InvitationFontId)}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  {INVITATION_FONTS.map((f) => (
                    <option key={f.id} value={f.id}>{f.labelEn}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Photo Frame</label>
                <select
                  value={photoShape}
                  onChange={(e) => setPhotoShape(e.target.value as PhotoFrameShape)}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value="circle">Circle</option>
                  <option value="arch">Arch</option>
                  <option value="oval">Oval</option>
                  <option value="rounded">Rounded</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {[
                { label: 'BG Top', val: bgStart, set: setBgStart },
                { label: 'BG End', val: bgEnd, set: setBgEnd },
                { label: 'Primary', val: primary, set: setPrimary },
                { label: 'Accent', val: accent, set: setAccent },
                { label: 'Text', val: textColor, set: setTextColor },
              ].map((c) => (
                <label
                  key={c.label}
                  className="flex flex-col items-center gap-1 p-2 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer"
                >
                  <span className="text-[11px] font-semibold text-slate-600">{c.label}</span>
                  <input
                    type="color"
                    value={c.val}
                    onChange={(e) => c.set(e.target.value)}
                    className="w-full h-7 rounded cursor-pointer border border-slate-300"
                  />
                </label>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasToran}
                  onChange={(e) => setHasToran(e.target.checked)}
                  className="accent-orange-600"
                />
                <span>{lang === 'mr' ? 'वरील तोरण दाखवा' : 'Show Top Toran'}</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isDark}
                  onChange={(e) => setIsDark(e.target.checked)}
                  className="accent-orange-600"
                />
                <span>{lang === 'mr' ? 'डार्क थीम कार्ड' : 'Dark Theme Surface'}</span>
              </label>
            </div>

            {feedback && (
              <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                {feedback}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>
                {saving
                  ? lang === 'mr'
                    ? 'सेव्ह करत आहे...'
                    : 'Saving...'
                  : lang === 'mr'
                  ? 'टेम्पलेट लायब्ररीमध्ये जोडा'
                  : 'Add Template to Library'}
              </span>
            </button>

            {/* Existing Admin Custom Templates */}
            {customTemplates.length > 0 && (
              <div className="pt-4 border-t border-slate-200 space-y-2">
                <p className="text-xs font-bold text-slate-800">
                  {lang === 'mr'
                    ? `अ‍ॅडमिनने जोडलेले टेम्पलेट्स (${customTemplates.length})`
                    : `Admin Custom Templates (${customTemplates.length})`}
                </p>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {customTemplates.map((ct) => (
                    <div
                      key={ct.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-slate-900">{ct.nameMr}</span>
                        <span className="text-slate-500"> · {ct.nameEn}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDelete(ct.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer shrink-0"
                        aria-label="Delete template"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </form>

          {/* Live Preview */}
          <div className="lg:col-span-5 flex flex-col items-center justify-start bg-slate-100 rounded-xl p-4 border border-slate-200">
            <p className="text-xs font-semibold text-slate-600 mb-2">
              {lang === 'mr' ? 'लाईव्ह टेम्पलेट प्रिव्ह्यू' : 'Live Template Preview'}
            </p>
            <div className="w-full max-w-[300px] rounded-lg overflow-hidden shadow-lg bg-white">
              <InvitationCardSvg template={previewTemplate} content={sampleContent} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
