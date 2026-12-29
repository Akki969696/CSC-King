import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Sparkles } from 'lucide-react';
import { createContentForCategory, getCategoryById } from '../categories';
import { InvitationCardSvg } from '../InvitationCardSvg';
import type { InvitationTemplate } from '../types';

interface LazyTemplateCardProps {
  template: InvitationTemplate;
  lang: 'mr' | 'en';
  onPreview: (template: InvitationTemplate) => void;
  onSelect: (template: InvitationTemplate) => void;
}

export const LazyTemplateCard: React.FC<LazyTemplateCardProps> = React.memo(
  ({ template, lang, onPreview, onSelect }) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
      const node = containerRef.current;
      if (!node || isVisible) return;

      if (typeof IntersectionObserver === 'undefined') {
        setIsVisible(true);
        return;
      }

      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              setIsVisible(true);
              observer.disconnect();
              break;
            }
          }
        },
        { rootMargin: '260px 0px' }
      );

      observer.observe(node);
      return () => observer.disconnect();
    }, [isVisible]);

    const category = useMemo(() => getCategoryById(template.categoryId), [template.categoryId]);

    const sampleContent = useMemo(
      () => createContentForCategory(template.categoryId, lang, template.photoShape),
      [template.categoryId, lang, template.photoShape]
    );

    return (
      <article
        ref={containerRef}
        className="group flex flex-col bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-200"
      >
        <button
          type="button"
          onClick={() => onPreview(template)}
          className="relative w-full aspect-[600/848] overflow-hidden bg-slate-100 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
          aria-label={
            lang === 'mr'
              ? `${template.nameMr} मोठे प्रिव्ह्यू पहा`
              : `Preview ${template.nameEn}`
          }
        >
          {isVisible ? (
            <div className="w-full h-full transition-transform duration-300 group-hover:scale-[1.02]">
              <InvitationCardSvg
                template={template}
                content={sampleContent}
                className="w-full h-full block"
              />
            </div>
          ) : (
            <div
              className="w-full h-full flex flex-col items-center justify-center p-6 text-center"
              style={{
                background: `linear-gradient(135deg, ${template.palette.bgStart}, ${template.palette.bgEnd})`,
              }}
            >
              <div
                className="w-12 h-12 rounded-full border-2 opacity-60 mb-3"
                style={{ borderColor: template.palette.accent }}
              />
              <span
                className="text-xs font-semibold opacity-75"
                style={{ color: template.palette.primary }}
              >
                {lang === 'mr' ? template.nameMr : template.nameEn}
              </span>
            </div>
          )}

          {/* Subtle hover preview affordance */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-slate-950/65 via-slate-950/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
              <Eye className="w-3.5 h-3.5" />
              {lang === 'mr' ? 'मोठे प्रिव्ह्यू पहा' : 'Quick Preview'}
            </span>
          </div>
        </button>

        <div className="p-3.5 flex flex-col flex-1 justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-slate-500 truncate">
              {lang === 'mr' ? template.styleLabelMr : template.styleLabelEn}
              {' · '}
              {lang === 'mr' ? category.nameMr : category.nameEn}
              {template.isCustom ? (lang === 'mr' ? ' · अ‍ॅडमिन' : ' · Admin') : ''}
            </p>
            <h3 className="mt-1 text-sm font-bold text-slate-900 leading-snug line-clamp-1">
              {lang === 'mr' ? template.nameMr : template.nameEn}
            </h3>
            <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
              {lang === 'mr' ? template.nameEn : template.nameMr}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => onPreview(template)}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'mr' ? 'प्रिव्ह्यू' : 'Preview'}</span>
            </button>
            <button
              type="button"
              onClick={() => onSelect(template)}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-slate-900 hover:bg-orange-700 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'mr' ? 'निवडा' : 'Select'}</span>
            </button>
          </div>
        </div>
      </article>
    );
  }
);

LazyTemplateCard.displayName = 'LazyTemplateCard';
