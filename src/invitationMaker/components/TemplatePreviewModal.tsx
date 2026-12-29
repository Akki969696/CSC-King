import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Edit3, X } from 'lucide-react';
import { createContentForCategory, getCategoryById, getFontOption } from '../categories';
import { InvitationCardSvg } from '../InvitationCardSvg';
import type { InvitationTemplate } from '../types';

interface TemplatePreviewModalProps {
  template: InvitationTemplate | null;
  lang: 'mr' | 'en';
  onClose: () => void;
  onSelect: (template: InvitationTemplate) => void;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
}

export const TemplatePreviewModal: React.FC<TemplatePreviewModalProps> = ({
  template,
  lang,
  onClose,
  onSelect,
  onPrev,
  onNext,
  hasPrev = false,
  hasNext = false,
}) => {
  const [previewLang, setPreviewLang] = useState<'mr' | 'en'>(lang);

  useEffect(() => {
    setPreviewLang(lang);
  }, [lang, template?.id]);

  useEffect(() => {
    if (!template) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && hasPrev && onPrev) onPrev();
      if (e.key === 'ArrowRight' && hasNext && onNext) onNext();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [template, onClose, hasPrev, hasNext, onPrev, onNext]);

  const category = useMemo(
    () => (template ? getCategoryById(template.categoryId) : null),
    [template]
  );

  const font = useMemo(
    () => (template ? getFontOption(template.fontId) : null),
    [template]
  );

  const sampleContent = useMemo(() => {
    if (!template) return null;
    return createContentForCategory(template.categoryId, previewLang, template.photoShape);
  }, [template, previewLang]);

  if (!template || !category || !font || !sampleContent) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'mr' ? template.nameMr : template.nameEn}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-slate-200 bg-slate-50">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 truncate">
              {lang === 'mr' ? category.nameMr : category.nameEn}
              {' · '}
              {lang === 'mr' ? template.styleLabelMr : template.styleLabelEn}
            </p>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate">
              {lang === 'mr' ? template.nameMr : template.nameEn}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasPrev && onPrev && (
              <button
                type="button"
                onClick={onPrev}
                className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
                aria-label={lang === 'mr' ? 'मागील टेम्पलेट' : 'Previous template'}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
            {hasNext && onNext && (
              <button
                type="button"
                onClick={onNext}
                className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
                aria-label={lang === 'mr' ? 'पुढील टेम्पलेट' : 'Next template'}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
              aria-label={lang === 'mr' ? 'बंद करा' : 'Close preview'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 p-4 sm:p-6 max-h-[82vh] overflow-y-auto">
          <div className="md:col-span-7 flex items-center justify-center bg-slate-100 rounded-xl p-3 sm:p-5 border border-slate-200">
            <div className="w-full max-w-[380px] shadow-xl rounded-lg overflow-hidden bg-white">
              <InvitationCardSvg template={template} content={sampleContent} />
            </div>
          </div>

          <div className="md:col-span-5 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{template.nameMr}</h3>
                <p className="text-sm text-slate-500 mt-0.5">{template.nameEn}</p>
              </div>

              {/* Preview language switcher */}
              <div>
                <p className="text-xs font-semibold text-slate-600 mb-1.5">
                  {lang === 'mr' ? 'नमुना भाषा पहा' : 'Preview Sample Text'}
                </p>
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
                  <button
                    type="button"
                    onClick={() => setPreviewLang('mr')}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      previewLang === 'mr'
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    मराठी
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewLang('en')}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      previewLang === 'en'
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              {/* Template specifications */}
              <dl className="divide-y divide-slate-100 border-y border-slate-200 text-sm">
                <div className="py-2.5 flex justify-between gap-3">
                  <dt className="text-slate-500">{lang === 'mr' ? 'प्रकार' : 'Category'}</dt>
                  <dd className="font-semibold text-slate-900 text-right">
                    {lang === 'mr' ? category.nameMr : category.nameEn}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-3">
                  <dt className="text-slate-500">{lang === 'mr' ? 'डिझाईन स्टाईल' : 'Visual Style'}</dt>
                  <dd className="font-semibold text-slate-900 text-right">
                    {lang === 'mr' ? template.styleLabelMr : template.styleLabelEn}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-3">
                  <dt className="text-slate-500">{lang === 'mr' ? 'फॉन्ट' : 'Typography'}</dt>
                  <dd className="font-semibold text-slate-900 text-right">
                    {lang === 'mr' ? font.labelMr : font.labelEn}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-3 items-center">
                  <dt className="text-slate-500">{lang === 'mr' ? 'रंगसंगती' : 'Color Palette'}</dt>
                  <dd className="flex items-center gap-1.5">
                    {[
                      template.palette.bgStart,
                      template.palette.primary,
                      template.palette.accent,
                      template.palette.border,
                    ].map((hex, i) => (
                      <span
                        key={i}
                        className="w-5 h-5 rounded-full border border-slate-300"
                        style={{ backgroundColor: hex }}
                        title={hex}
                      />
                    ))}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-3">
                  <dt className="text-slate-500">{lang === 'mr' ? 'डाउनलोड' : 'Free Export'}</dt>
                  <dd className="font-semibold text-emerald-700 text-right">
                    PNG · JPG · A4 PDF
                  </dd>
                </div>
              </dl>

              <p className="text-xs text-slate-600 leading-relaxed">
                {lang === 'mr'
                  ? 'एडिटरमध्ये तुम्ही मराठी/इंग्रजी मजकूर बदलू शकता, फोटो अपलोड करू शकता, रंग व फॉन्ट बदलू शकता आणि मजकूर ड्रॅग करून पोझिशन अ‍ॅडजस्ट करू शकता.'
                  : 'In the editor, you can freely edit Marathi or English text, upload a photo, customize colors and fonts, drag text blocks to reposition, and download PNG, JPG, or A4 PDF for free.'}
              </p>
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={() => onSelect(template)}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm shadow-sm transition-colors cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
                <span>
                  {lang === 'mr'
                    ? 'हे टेम्पलेट निवडा व एडिट करा'
                    : 'Select Template & Open Editor'}
                </span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors cursor-pointer"
              >
                {lang === 'mr' ? 'गॅलरीकडे परत जा' : 'Back to Gallery'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
