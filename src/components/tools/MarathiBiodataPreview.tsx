import React, { useState } from 'react';
import { User } from 'lucide-react';
import {
  getBiodataFontOption,
  getBiodataLayoutMode,
  isIllustratedTemplate,
  resolveWatermarkId,
  type BiodataField,
  type BiodataTemplate,
  type DeityIconId,
  type MarathiBiodataData,
} from '../../data/biodataTemplates';
import { resolveBiodataArtwork } from '../../data/biodataWeddingAssets';
import { MandalaWatermarkSvg } from './MandalaWatermarkSvg';

interface MarathiBiodataPreviewProps {
  data: MarathiBiodataData;
  template: BiodataTemplate;
}

const CornerSvg: React.FC<{
  template: BiodataTemplate;
  position: 'tl' | 'tr' | 'bl' | 'br';
}> = ({ template, position }) => {
  const posClass =
    position === 'tl'
      ? 'top-[3.1%] left-[4.3%]'
      : position === 'tr'
      ? 'top-[3.1%] right-[4.3%] -scale-x-100'
      : position === 'bl'
      ? 'bottom-[3.1%] left-[4.3%] -scale-y-100'
      : 'bottom-[3.1%] right-[4.3%] -scale-x-100 -scale-y-100';

  const { primary, accent, borderStyle } = template;

  return (
    <svg
      viewBox="0 0 60 60"
      aria-hidden="true"
      className={`pointer-events-none absolute w-[7.5%] h-auto ${posClass}`}
    >
      {borderStyle === 'floral-corners' ? (
        <>
          <path d="M2 2 Q32 6 54 9" fill="none" stroke={accent} strokeWidth="2.4" />
          <path d="M2 2 Q6 32 9 54" fill="none" stroke={accent} strokeWidth="2.4" />
          <ellipse
            cx="16"
            cy="16"
            rx="11"
            ry="4.5"
            transform="rotate(45 16 16)"
            fill={accent}
            fillOpacity="0.28"
            stroke={primary}
            strokeWidth="1.6"
          />
          <ellipse
            cx="28"
            cy="9"
            rx="8.5"
            ry="3.5"
            transform="rotate(10 28 9)"
            fill={accent}
            fillOpacity="0.24"
            stroke={primary}
            strokeWidth="1.4"
          />
          <ellipse
            cx="9"
            cy="28"
            rx="8.5"
            ry="3.5"
            transform="rotate(80 9 28)"
            fill={accent}
            fillOpacity="0.24"
            stroke={primary}
            strokeWidth="1.4"
          />
          <circle cx="9" cy="9" r="3.8" fill={primary} />
        </>
      ) : borderStyle === 'diamond-frame' ? (
        <>
          <path d="M2 26 L26 2 L50 26" fill="none" stroke={accent} strokeWidth="2.2" />
          <polygon points="15,5 25,15 15,25 5,15" fill={primary} stroke={accent} strokeWidth="1.6" />
        </>
      ) : borderStyle === 'scallop-corner' ? (
        <>
          <path d="M2 35 A33 33 0 0 0 35 2" fill="none" stroke={primary} strokeWidth="2.4" />
          <path d="M2 26 A24 24 0 0 0 26 2" fill="none" stroke={accent} strokeWidth="1.8" />
          <circle cx="13" cy="13" r="4" fill={primary} />
        </>
      ) : borderStyle === 'minimal-gold' ? (
        <>
          <path d="M2 44 L2 2 L44 2" fill="none" stroke={accent} strokeWidth="3" />
          <rect x="8" y="8" width="8" height="8" fill={primary} />
        </>
      ) : (
        <>
          <path d="M2 52 L2 2 L52 2" fill="none" stroke={primary} strokeWidth="2.8" />
          <path d="M9 40 L9 9 L40 9" fill="none" stroke={accent} strokeWidth="2" />
          <rect x="15" y="15" width="15" height="15" fill="none" stroke={primary} strokeWidth="1.8" />
          <circle cx="22.5" cy="22.5" r="3.5" fill={accent} />
        </>
      )}
    </svg>
  );
};

const DeityEmblemSvg: React.FC<{
  deity: DeityIconId;
  template: BiodataTemplate;
}> = ({ deity, template }) => {
  if (deity === 'none') return null;

  return (
    <div
      className="mx-auto w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center shrink-0"
      style={{
        backgroundColor: template.sectionBg,
        border: `2px solid ${template.accent}`,
        boxShadow: `inset 0 0 0 2px ${template.primary}33`,
      }}
    >
      {deity === 'om' ? (
        <span className="font-bold text-lg sm:text-xl leading-none" style={{ color: template.primary }}>
          ॐ
        </span>
      ) : deity === 'swastik' ? (
        <svg viewBox="0 0 40 40" className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true">
          <g
            stroke={template.primary}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          >
            <path d="M20 8 V32 M8 20 H32" />
            <path d="M20 8 H29 M32 20 V29 M20 32 H11 M8 20 V11" />
          </g>
          <g fill={template.primary}>
            <circle cx="14" cy="14" r="1.8" />
            <circle cx="26" cy="14" r="1.8" />
            <circle cx="26" cy="26" r="1.8" />
            <circle cx="14" cy="26" r="1.8" />
          </g>
        </svg>
      ) : deity === 'kalash' ? (
        <svg viewBox="0 0 40 40" className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true">
          <ellipse cx="20" cy="25" rx="9" ry="8" fill={template.primary} />
          <rect x="15" y="15" width="10" height="4" fill={template.primary} />
          <ellipse cx="20" cy="12" rx="5" ry="6" fill={template.accent} />
          <path d="M15 16 Q8 10 11 19 M25 16 Q32 10 29 19" fill="none" stroke="#197542" strokeWidth="2.2" />
        </svg>
      ) : deity === 'dhamma' ? (
        <svg viewBox="0 0 40 40" className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true">
          <circle cx="20" cy="20" r="12" fill="none" stroke={template.primary} strokeWidth="2.4" />
          <circle cx="20" cy="20" r="3.4" fill={template.primary} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="20"
              y1="20"
              x2="20"
              y2="8"
              stroke={template.primary}
              strokeWidth="2"
              transform={`rotate(${deg} 20 20)`}
            />
          ))}
        </svg>
      ) : deity === 'cross' ? (
        <svg viewBox="0 0 40 40" className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true">
          <path d="M20 7 V33 M11 16 H29" stroke={template.primary} strokeWidth="3.6" strokeLinecap="round" />
        </svg>
      ) : deity === 'crescent' ? (
        <svg viewBox="0 0 40 40" className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true">
          <path d="M23 9 A11 11 0 1 0 23 31 A8.5 8.5 0 1 1 23 9 Z" fill={template.primary} />
          <polygon points="27,15 28.4,18.2 31.8,18.5 29.2,20.7 30,24 27,22.2 24,24 24.8,20.7 22.2,18.5 25.6,18.2" fill={template.accent} />
        </svg>
      ) : (
        <span className="font-bold text-base sm:text-lg leading-none" style={{ color: template.primary }}>
          श्री
        </span>
      )}
    </div>
  );
};

const SectionHeading: React.FC<{
  title: string;
  template: BiodataTemplate;
  compact?: boolean;
  darkSurface?: boolean;
  overridePrimary?: string;
  overrideAccent?: string;
  overrideBg?: string;
}> = ({ title, template, compact = false, darkSurface, overridePrimary, overrideAccent, overrideBg }) => {
  const isDark = darkSurface ?? Boolean(template.isDark);
  const primary = overridePrimary || template.primary;
  const accent = overrideAccent || template.accent;
  const sectionBg = overrideBg || template.sectionBg;
  const sizeCls = compact ? 'text-[8px] sm:text-[9.5px] py-0.5 px-1.5' : 'text-[10.5px] sm:text-xs py-1 px-2.5';

  if (template.headerStyle === 'filled-band' && !isDark) {
    return (
      <div
        className={`rounded font-bold tracking-wide text-white ${sizeCls}`}
        style={{
          backgroundColor: primary,
          border: `1px solid ${accent}`,
        }}
      >
        {title}
      </div>
    );
  }
  if (template.headerStyle === 'filled-band' && isDark) {
    return (
      <div
        className={`rounded font-bold tracking-wide ${sizeCls}`}
        style={{
          backgroundColor: sectionBg,
          color: primary,
          border: `1px solid ${accent}`,
        }}
      >
        {title}
      </div>
    );
  }
  if (template.headerStyle === 'tinted-bar') {
    return (
      <div
        className={`rounded font-bold tracking-wide flex items-center gap-1.5 ${sizeCls}`}
        style={{
          backgroundColor: sectionBg,
          color: primary,
          border: `1px solid ${isDark ? `${accent}88` : accent}`,
        }}
      >
        <span
          className={`inline-block rotate-45 shrink-0 ${compact ? 'w-1 h-1' : 'w-1.5 h-1.5'}`}
          style={{ backgroundColor: accent }}
        />
        <span className="truncate">{title}</span>
      </div>
    );
  }
  if (template.headerStyle === 'centered-crest') {
    return (
      <div className="relative flex items-center justify-center py-0.5">
        <div
          className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[1.5px]"
          style={{ backgroundColor: accent }}
        />
        <span
          className={`relative z-10 rounded-full font-bold ${compact ? 'px-2 py-0.5 text-[8px] sm:text-[9.5px]' : 'px-3.5 py-0.5 text-[11px] sm:text-xs'}`}
          style={{
            backgroundColor: sectionBg,
            color: primary,
            border: `1.5px solid ${primary}`,
          }}
        >
          {title}
        </span>
      </div>
    );
  }
  return (
    <div
      className={`font-bold tracking-wide relative ${compact ? 'pb-0.5 text-[8px] sm:text-[9.5px]' : 'pb-1 text-[11px] sm:text-xs'}`}
      style={{
        color: primary,
        borderBottom: `1.5px solid ${accent}`,
      }}
    >
      <span>{title}</span>
      <span
        className="absolute left-0 -bottom-[1.5px] h-[2px] w-12"
        style={{ backgroundColor: primary }}
      />
    </div>
  );
};

export const MarathiBiodataPreview: React.FC<MarathiBiodataPreviewProps> = ({
  data,
  template,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const personalRows = data.showPersonalSection
    ? data.personalFields.filter((f) => f.enabled && (f.label.trim() || f.value.trim()))
    : [];
  const familyRows = data.showFamilySection
    ? data.familyFields.filter((f) => f.enabled && (f.label.trim() || f.value.trim()))
    : [];
  const contactRows = data.showContactSection
    ? data.contactFields.filter((f) => f.enabled && (f.label.trim() || f.value.trim()))
    : [];

  const totalRows = personalRows.length + familyRows.length + contactRows.length;
  const layoutMode = getBiodataLayoutMode(template);
  const bgUrl = resolveBiodataArtwork(template.artworkKey);
  const isIllustrated = isIllustratedTemplate(template) && Boolean(bgUrl);

  const fontOption = getBiodataFontOption(data.fontFamily || template.defaultFontId);
  const activeFontFamily = fontOption.cssFamily;
  const activeHeadingFamily = fontOption.headingFamily;

  const activeWatermark = resolveWatermarkId(data, template);
  const watermarkOpacity = data.watermarkOpacity ?? 0.1;

  const textSizeCls =
    data.fontSize === 'compact'
      ? 'text-[9px] sm:text-[10.5px] leading-[1.32]'
      : data.fontSize === 'large'
      ? 'text-[10.5px] sm:text-[12px] leading-[1.42]'
      : 'text-[9.5px] sm:text-[11px] leading-[1.36]';

  const photoShapeCls =
    data.photoShape === 'oval' || data.photoShape === 'circle'
      ? 'rounded-full'
      : data.photoShape === 'rounded'
      ? 'rounded-xl'
      : 'rounded-none';

  const photoAspectCls = data.photoShape === 'circle' ? 'aspect-square' : 'aspect-[4/5]';
  const photoZoom = data.photoZoom ?? 1;
  const photoOffsetY = data.photoOffsetY ?? 20;

  const renderPhotoFrame = (
    widthClass: string,
    overrideBg?: string,
    overridePrimary?: string,
    overrideAccent?: string
  ) => {
    const frameBg = overrideBg || template.paperBg;
    const framePrimary = overridePrimary || template.primary;
    const frameAccent = overrideAccent || template.accent;
    return (
      <div className={`${widthClass} shrink-0`}>
        <div
          className={`${photoAspectCls} w-full overflow-hidden flex items-center justify-center p-[2px] shadow-sm ${photoShapeCls}`}
          style={{
            backgroundColor: frameBg,
            border: `2px solid ${frameAccent}`,
          }}
        >
          {data.photoDataUrl ? (
            <div
              className={`w-full h-full overflow-hidden ${photoShapeCls}`}
              style={{ border: `1.5px solid ${framePrimary}` }}
            >
              <img
                src={data.photoDataUrl}
                alt="उमेदवाराचा फोटो"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                style={{
                  objectPosition: `50% ${photoOffsetY}%`,
                  transform: `scale(${photoZoom})`,
                  transformOrigin: `50% ${photoOffsetY}%`,
                }}
              />
            </div>
          ) : (
            <div
              className={`w-full h-full flex flex-col items-center justify-center text-center p-1 ${photoShapeCls}`}
              style={{
                backgroundColor: template.isDark ? 'rgba(255,255,255,0.08)' : template.sectionBg,
                border: `1px dashed ${framePrimary}70`,
                color: framePrimary,
              }}
            >
              <User className="w-4 h-4 sm:w-5 sm:h-5 opacity-70" />
              <span className="text-[7px] sm:text-[8.5px] font-semibold mt-0.5 leading-tight opacity-85">
                फोटो जोडा
              </span>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderFieldList = (
    fields: BiodataField[],
    opts?: {
      compactLabel?: boolean;
      sizeCls?: string;
      spacingCls?: string;
      labelColor?: string;
      textColor?: string;
      accentColor?: string;
    }
  ) => {
    const labelColor = opts?.labelColor || template.labelColor;
    const textColor = opts?.textColor || template.textColor;
    const accentColor = opts?.accentColor || template.accent;
    const cls = opts?.sizeCls || textSizeCls;
    const spacing = opts?.spacingCls || 'space-y-1 pt-1';

    return (
      <div className={spacing}>
        {fields.map((field) => (
          <div
            key={field.id}
            className={`grid items-start gap-x-1 ${cls} ${
              opts?.compactLabel ? 'grid-cols-[40%_auto_1fr]' : 'grid-cols-[33%_auto_1fr]'
            }`}
          >
            <span className="font-bold break-words" style={{ color: labelColor }}>
              {field.label.trim() || 'तपशील'}
            </span>
            <span className="font-bold select-none" style={{ color: accentColor }}>
              :
            </span>
            <span className="font-medium break-words" style={{ color: textColor }}>
              {field.value.trim() || '—'}
            </span>
          </div>
        ))}
      </div>
    );
  };

  // =========================================================================
  // ILLUSTRATED WEDDING-STYLE TEMPLATES (20 HD Maharashtrian Designs)
  // =========================================================================
  if (isIllustrated && bgUrl) {
    const insets = template.safeInsets || { top: 30, right: 8, bottom: 8, left: 8 };
    const isDark = Boolean(template.isDark);
    const darkShadow = isDark ? '0 1px 3px rgba(0,0,0,0.45)' : 'none';
    const userRequestedWatermark = data.watermarkStyle !== 'auto' && data.watermarkStyle !== 'none';

    const bgLayer = (
      <>
        {!imgFailed && (
          <img
            src={bgUrl}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center select-none"
            draggable={false}
          />
        )}
        {userRequestedWatermark && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center pt-[18%]"
          >
            <MandalaWatermarkSvg
              styleId={activeWatermark}
              primary={template.primary}
              accent={template.accent}
              opacity={watermarkOpacity}
              className="w-[56%] max-w-[360px] h-auto"
            />
          </div>
        )}
      </>
    );

    // -----------------------------------------------------------------------
    // MODE A: ILLUSTRATED-SPLIT (Left velvet column + Right ivory parchment)
    // -----------------------------------------------------------------------
    if (layoutMode === 'illustrated-split') {
      const leftText = template.splitLeftText || '#FFF8EC';
      const leftAccent = template.splitLeftAccent || '#F6D478';
      const compactRightCls =
        data.fontSize === 'compact' || totalRows > 22
          ? 'text-[7px] sm:text-[8px] leading-[1.24]'
          : data.fontSize === 'large'
          ? 'text-[8px] sm:text-[9px] leading-[1.3]'
          : 'text-[7.5px] sm:text-[8.5px] leading-[1.26]';

      return (
        <div
          data-testid="biodata-preview-sheet"
          data-layout={layoutMode}
          className="print-sheet relative w-full aspect-[210/297] mx-auto overflow-hidden select-text shadow-xl"
          style={{ backgroundColor: template.paperBg, fontFamily: activeFontFamily }}
        >
          {bgLayer}

          {/* LEFT VELVET COLUMN (below golden Ganesh arch) */}
          <div
            className="absolute z-10 flex flex-col justify-between px-[3.5%] text-center"
            style={{
              left: '4.5%',
              width: '41.5%',
              top: '37.5%',
              bottom: '6.5%',
              color: leftText,
              textShadow: '0 1px 3px rgba(0,0,0,0.45)',
            }}
          >
            <div className="space-y-1.5">
              <div className="space-y-0.5">
                {data.deityText.trim() && (
                  <p className="text-[7.5px] sm:text-[9px] font-bold" style={{ color: leftAccent }}>
                    {data.deityText}
                  </p>
                )}
                {data.docTitle.trim() && (
                  <h2
                    className="text-xs sm:text-[15px] font-extrabold leading-tight"
                    style={{ fontFamily: activeHeadingFamily, color: leftText }}
                  >
                    {data.docTitle}
                  </h2>
                )}
                <div className="h-[1px] w-14 mx-auto opacity-75" style={{ backgroundColor: leftAccent }} />
              </div>

              {data.showPhoto && (
                <div className="flex justify-center pt-1">
                  {renderPhotoFrame('w-[58%]', '#1C0910', leftAccent, leftAccent)}
                </div>
              )}

              {/* Candidate primary name highlight */}
              {personalRows[0]?.value?.trim() && (
                <p
                  className="text-[8.5px] sm:text-[10.5px] font-extrabold pt-0.5 leading-snug"
                  style={{ color: leftAccent }}
                >
                  {personalRows[0].value}
                </p>
              )}
            </div>

            {/* Contact Details tucked cleanly on the velvet column */}
            {contactRows.length > 0 && (
              <div
                className="rounded-lg p-2 text-left space-y-1"
                style={{
                  backgroundColor: template.splitLeftBg || 'rgba(40,5,16,0.58)',
                  border: `1px solid ${leftAccent}66`,
                }}
              >
                <p
                  className="text-[7.5px] sm:text-[9px] font-bold pb-0.5"
                  style={{ color: leftAccent, borderBottom: `1px solid ${leftAccent}44` }}
                >
                  {data.contactHeading || 'संपर्क व पत्ता'}
                </p>
                <div className="space-y-0.5">
                  {contactRows.map((f) => (
                    <div key={f.id} className="text-[6.8px] sm:text-[7.8px] leading-[1.25]">
                      <span className="font-bold opacity-90" style={{ color: leftAccent }}>
                        {f.label}:{' '}
                      </span>
                      <span style={{ color: leftText }}>{f.value || '—'}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT WARM IVORY PARCHMENT COLUMN */}
          <div
            className="absolute z-10 flex flex-col justify-between overflow-hidden"
            style={{
              left: '53%',
              right: '4.8%',
              top: '10.5%',
              bottom: '6.5%',
            }}
          >
            <div className="space-y-2 sm:space-y-2.5">
              {personalRows.length > 0 && (
                <div>
                  <SectionHeading
                    title={data.personalHeading || 'वैयक्तिक माहिती'}
                    template={template}
                    compact
                    darkSurface={false}
                  />
                  {renderFieldList(personalRows, {
                    compactLabel: true,
                    sizeCls: compactRightCls,
                    spacingCls: 'space-y-[2.5px] pt-1',
                  })}
                </div>
              )}

              {familyRows.length > 0 && (
                <div>
                  <SectionHeading
                    title={data.familyHeading || 'कौटुंबिक माहिती'}
                    template={template}
                    compact
                    darkSurface={false}
                  />
                  {renderFieldList(familyRows, {
                    compactLabel: true,
                    sizeCls: compactRightCls,
                    spacingCls: 'space-y-[2.5px] pt-1',
                  })}
                </div>
              )}
            </div>

            {data.showFooterNote && data.footerNote.trim() && (
              <p
                className="text-center text-[6.8px] sm:text-[8px] font-medium opacity-80 pt-1"
                style={{ color: template.labelColor }}
              >
                {data.footerNote}
              </p>
            )}
          </div>
        </div>
      );
    }

    // -----------------------------------------------------------------------
    // MODE B: ILLUSTRATED-WAVE (Paisley Ganesh wave left + clean right stack)
    // -----------------------------------------------------------------------
    if (layoutMode === 'illustrated-wave') {
      const waveCls =
        data.fontSize === 'compact' || totalRows > 22
          ? 'text-[6.4px] sm:text-[7.4px] leading-[1.22]'
          : data.fontSize === 'large'
          ? 'text-[7.2px] sm:text-[8.2px] leading-[1.26]'
          : 'text-[6.8px] sm:text-[7.8px] leading-[1.23]';

      return (
        <div
          data-testid="biodata-preview-sheet"
          data-layout={layoutMode}
          className="print-sheet relative w-full aspect-[210/297] mx-auto overflow-hidden select-text shadow-xl"
          style={{ backgroundColor: template.paperBg, fontFamily: activeFontFamily }}
        >
          {bgLayer}

          <div
            className="absolute z-10 flex flex-col justify-between overflow-hidden"
            style={{
              top: `${insets.top}%`,
              right: `${insets.right}%`,
              bottom: `${insets.bottom}%`,
              left: `${insets.left}%`,
            }}
          >
            <div className="space-y-1.5 sm:space-y-2">
              {/* Compact Header with optional small inline photo */}
              <div className="flex items-center justify-between gap-2 pb-1" style={{ borderBottom: `1.5px solid ${template.accent}` }}>
                <div className="min-w-0 flex-1 space-y-0.5">
                  {data.deityText.trim() && (
                    <p className="text-[7px] sm:text-[8.5px] font-bold truncate" style={{ color: template.accent }}>
                      {data.deityText}
                    </p>
                  )}
                  {data.docTitle.trim() && (
                    <h2
                      className="text-[11px] sm:text-sm font-extrabold leading-tight truncate"
                      style={{ fontFamily: activeHeadingFamily, color: template.primary }}
                    >
                      {data.docTitle}
                    </h2>
                  )}
                </div>
                {data.showPhoto && renderPhotoFrame('w-[19%]')}
              </div>

              {personalRows.length > 0 && (
                <div>
                  <SectionHeading
                    title={data.personalHeading || 'वैयक्तिक माहिती'}
                    template={template}
                    compact
                  />
                  {renderFieldList(personalRows, {
                    compactLabel: true,
                    sizeCls: waveCls,
                    spacingCls: 'space-y-[2px] pt-0.5',
                  })}
                </div>
              )}

              {familyRows.length > 0 && (
                <div>
                  <SectionHeading
                    title={data.familyHeading || 'कौटुंबिक माहिती'}
                    template={template}
                    compact
                  />
                  {renderFieldList(familyRows, {
                    compactLabel: true,
                    sizeCls: waveCls,
                    spacingCls: 'space-y-[2px] pt-0.5',
                  })}
                </div>
              )}

              {contactRows.length > 0 && (
                <div>
                  <SectionHeading
                    title={data.contactHeading || 'संपर्क व पत्ता'}
                    template={template}
                    compact
                  />
                  {renderFieldList(contactRows, {
                    compactLabel: true,
                    sizeCls: waveCls,
                    spacingCls: 'space-y-[2px] pt-0.5',
                  })}
                </div>
              )}
            </div>

            {data.showFooterNote && data.footerNote.trim() && (
              <p
                className="text-center text-[6.5px] sm:text-[7.5px] font-medium opacity-80"
                style={{ color: template.labelColor }}
              >
                {data.footerNote}
              </p>
            )}
          </div>
        </div>
      );
    }

    // -----------------------------------------------------------------------
    // MODE C: ILLUSTRATED-RIGHT-FOCUS (Toran top + Ganesh bottom-left)
    // -----------------------------------------------------------------------
    if (layoutMode === 'illustrated-right-focus') {
      const upperCls =
        data.fontSize === 'compact'
          ? 'text-[7.4px] sm:text-[8.6px] leading-[1.24]'
          : data.fontSize === 'large'
          ? 'text-[8.2px] sm:text-[9.4px] leading-[1.3]'
          : 'text-[7.8px] sm:text-[9px] leading-[1.26]';
      const lowerCls =
        data.fontSize === 'compact'
          ? 'text-[6.8px] sm:text-[7.8px] leading-[1.22]'
          : 'text-[7.2px] sm:text-[8.2px] leading-[1.25]';

      return (
        <div
          data-testid="biodata-preview-sheet"
          data-layout={layoutMode}
          className="print-sheet relative w-full aspect-[210/297] mx-auto overflow-hidden select-text shadow-xl"
          style={{ backgroundColor: template.paperBg, fontFamily: activeFontFamily }}
        >
          {bgLayer}

          {/* Upper full-width band below marigold/lotus toran */}
          <div
            className="absolute z-10 overflow-hidden space-y-1.5"
            style={{
              top: `${insets.top}%`,
              left: `${insets.left}%`,
              right: `${insets.right}%`,
              maxHeight: '33%',
            }}
          >
            <div className="text-center space-y-0.5">
              {data.deityText.trim() && (
                <p className="text-[8px] sm:text-[10px] font-bold" style={{ color: template.accent }}>
                  {data.deityText}
                </p>
              )}
              {data.docTitle.trim() && (
                <h2
                  className="text-xs sm:text-[15px] font-extrabold leading-tight"
                  style={{ fontFamily: activeHeadingFamily, color: template.primary }}
                >
                  {data.docTitle}
                </h2>
              )}
            </div>

            {personalRows.length > 0 && (
              <div className="flex items-start gap-2.5">
                <div className="flex-1 min-w-0">
                  <SectionHeading
                    title={data.personalHeading || 'वैयक्तिक माहिती'}
                    template={template}
                    compact
                  />
                  <div className="grid grid-cols-2 gap-x-2 gap-y-[2px] pt-1">
                    {personalRows.map((f) => (
                      <div key={f.id} className={`${upperCls} leading-tight`}>
                        <span className="font-bold" style={{ color: template.labelColor }}>
                          {f.label}:{' '}
                        </span>
                        <span style={{ color: template.textColor }}>{f.value || '—'}</span>
                      </div>
                    ))}
                  </div>
                </div>
                {data.showPhoto && renderPhotoFrame('w-[19%]')}
              </div>
            )}
          </div>

          {/* Lower-right band cleanly beside seated Shree Ganesh on bottom-left */}
          <div
            className="absolute z-10 flex flex-col justify-between overflow-hidden"
            style={{
              top: '57.5%',
              left: '47%',
              right: `${insets.right}%`,
              bottom: `${insets.bottom}%`,
            }}
          >
            <div className="space-y-2">
              {familyRows.length > 0 && (
                <div>
                  <SectionHeading
                    title={data.familyHeading || 'कौटुंबिक माहिती'}
                    template={template}
                    compact
                  />
                  {renderFieldList(familyRows, {
                    compactLabel: true,
                    sizeCls: lowerCls,
                    spacingCls: 'space-y-[2px] pt-0.5',
                  })}
                </div>
              )}

              {contactRows.length > 0 && (
                <div>
                  <SectionHeading
                    title={data.contactHeading || 'संपर्क व पत्ता'}
                    template={template}
                    compact
                  />
                  {renderFieldList(contactRows, {
                    compactLabel: true,
                    sizeCls: lowerCls,
                    spacingCls: 'space-y-[2px] pt-0.5',
                  })}
                </div>
              )}
            </div>

            {data.showFooterNote && data.footerNote.trim() && (
              <p
                className="text-right text-[6.5px] sm:text-[7.5px] font-medium opacity-80"
                style={{ color: template.labelColor }}
              >
                {data.footerNote}
              </p>
            )}
          </div>
        </div>
      );
    }

    // -----------------------------------------------------------------------
    // MODE D: ILLUSTRATED-SCENE (Royal Couple/Mandap/Palkhi top + 2-col velvet panel below)
    // -----------------------------------------------------------------------
    if (layoutMode === 'illustrated-scene') {
      const sceneRowCls =
        data.fontSize === 'compact'
          ? 'text-[6.2px] sm:text-[7.2px] leading-[1.22]'
          : data.fontSize === 'large'
          ? 'text-[7px] sm:text-[8px] leading-[1.28]'
          : 'text-[6.6px] sm:text-[7.6px] leading-[1.24]';

      return (
        <div
          data-testid="biodata-preview-sheet"
          data-layout={layoutMode}
          className="print-sheet relative w-full aspect-[210/297] mx-auto overflow-hidden select-text shadow-xl"
          style={{ backgroundColor: template.paperBg, fontFamily: activeFontFamily }}
        >
          {bgLayer}

          {/* Subtle gradient scrim blending couple illustration smoothly into dark velvet panel */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 z-[2]"
            style={{
              top: '42%',
              bottom: 0,
              background: `linear-gradient(180deg, transparent 0%, ${template.paperBg}EE 14%, ${template.paperBg} 100%)`,
            }}
          />

          <div
            className="absolute z-10 flex flex-col justify-between rounded-xl px-3 py-2.5 sm:px-3.5 sm:py-3 overflow-hidden"
            style={{
              top: `${insets.top}%`,
              left: `${insets.left}%`,
              right: `${insets.right}%`,
              bottom: `${insets.bottom}%`,
              backgroundColor: template.panelBg || 'rgba(40,4,16,0.78)',
              border: `1px solid ${template.panelBorder || `${template.accent}66`}`,
              textShadow: darkShadow,
            }}
          >
            {/* Header Strip */}
            <div
              className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 shrink-0"
              style={{ borderBottom: `1px solid ${template.accent}55` }}
            >
              <div className="min-w-0 flex-1 text-center sm:text-left">
                {data.deityText.trim() && (
                  <p className="text-[7px] sm:text-[8.5px] font-bold tracking-wide" style={{ color: template.accent }}>
                    {data.deityText}
                  </p>
                )}
                <h2
                  className="text-xs sm:text-[15px] font-extrabold leading-tight truncate"
                  style={{ fontFamily: activeHeadingFamily, color: template.primary }}
                >
                  {data.docTitle || 'विवाह बायोडाटा'}
                </h2>
              </div>
              {data.showPhoto && renderPhotoFrame('w-[11%] sm:w-[11.5%]', template.paperBg, template.primary, template.accent)}
            </div>

            {/* Compact 2-Column Structured Biodata */}
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 flex-1 min-h-0 overflow-hidden">
              {/* Column 1: Personal */}
              <div className="space-y-1 min-w-0">
                {personalRows.length > 0 && (
                  <>
                    <SectionHeading
                      title={data.personalHeading || 'वैयक्तिक माहिती'}
                      template={template}
                      compact
                      darkSurface
                    />
                    <div className="space-y-[2px] pt-0.5">
                      {personalRows.map((f) => (
                        <div key={f.id} className={`${sceneRowCls} grid grid-cols-[40%_auto_1fr] gap-x-1`}>
                          <span className="font-bold break-words" style={{ color: template.labelColor }}>
                            {f.label}
                          </span>
                          <span style={{ color: template.accent }}>:</span>
                          <span className="break-words" style={{ color: template.textColor }}>
                            {f.value || '—'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Column 2: Family + Contact */}
              <div className="space-y-1.5 min-w-0">
                {familyRows.length > 0 && (
                  <div>
                    <SectionHeading
                      title={data.familyHeading || 'कौटुंबिक माहिती'}
                      template={template}
                      compact
                      darkSurface
                    />
                    <div className="space-y-[2px] pt-0.5">
                      {familyRows.map((f) => (
                        <div key={f.id} className={`${sceneRowCls} grid grid-cols-[38%_auto_1fr] gap-x-1`}>
                          <span className="font-bold break-words" style={{ color: template.labelColor }}>
                            {f.label}
                          </span>
                          <span style={{ color: template.accent }}>:</span>
                          <span className="break-words" style={{ color: template.textColor }}>
                            {f.value || '—'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {contactRows.length > 0 && (
                  <div>
                    <SectionHeading
                      title={data.contactHeading || 'संपर्क व पत्ता'}
                      template={template}
                      compact
                      darkSurface
                    />
                    <div className="space-y-[2px] pt-0.5">
                      {contactRows.map((f) => (
                        <div key={f.id} className={`${sceneRowCls} grid grid-cols-[38%_auto_1fr] gap-x-1`}>
                          <span className="font-bold break-words" style={{ color: template.labelColor }}>
                            {f.label}
                          </span>
                          <span style={{ color: template.accent }}>:</span>
                          <span className="break-words" style={{ color: template.textColor }}>
                            {f.value || '—'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {data.showFooterNote && data.footerNote.trim() && (
              <p
                className="text-center text-[6.5px] sm:text-[7.5px] opacity-80 pt-1 shrink-0"
                style={{ color: template.labelColor }}
              >
                {data.footerNote}
              </p>
            )}
          </div>
        </div>
      );
    }

    // -----------------------------------------------------------------------
    // MODE E: ILLUSTRATED-STANDARD (Top Ganesh/Floral/Paithani + Full Safe Frame)
    // Used by Maroon Velvet, Black-Gold, Royal Navy, Ivory Floral, Yeola Paithani,
    // Rose-Gold Floral, Haldi Banana, Temple Bells, Purple Temple, Emerald Peacock.
    // -----------------------------------------------------------------------
    const availW = 100 - insets.left - insets.right;
    const availH = 100 - insets.top - insets.bottom;
    const isTightFrame = availW < 68 || availH < 56;
    const stdRowCls = isTightFrame
      ? 'text-[6.2px] sm:text-[7.2px] leading-[1.2]'
      : data.fontSize === 'compact'
      ? 'text-[6.8px] sm:text-[8px] leading-[1.22]'
      : data.fontSize === 'large'
      ? 'text-[7.8px] sm:text-[9px] leading-[1.28]'
      : 'text-[7.2px] sm:text-[8.4px] leading-[1.24]';

    const useTwoColCompact = isTightFrame || availH < 56 || totalRows > 24;

    return (
      <div
        data-testid="biodata-preview-sheet"
        data-layout={layoutMode}
        className="print-sheet relative w-full aspect-[210/297] mx-auto overflow-hidden select-text shadow-xl"
        style={{ backgroundColor: template.paperBg, fontFamily: activeFontFamily }}
      >
        {bgLayer}

        <div
          className="absolute z-10 flex flex-col justify-between overflow-hidden"
          style={{
            top: `${insets.top}%`,
            right: `${insets.right}%`,
            bottom: `${insets.bottom}%`,
            left: `${insets.left}%`,
            textShadow: darkShadow,
          }}
        >
          <div className="flex flex-col flex-1 min-h-0 gap-1.5 sm:gap-2">
            {/* Header Mantra & Document Title */}
            <div className="text-center space-y-0.5 shrink-0">
              {data.deityText.trim() && (
                <p
                  className={`${isTightFrame ? 'text-[7.5px] sm:text-[9px]' : 'text-[8.5px] sm:text-[10.5px]'} font-bold tracking-wide leading-tight`}
                  style={{ color: isDark ? template.accent : template.primary }}
                >
                  {data.deityText}
                </p>
              )}
              {data.docTitle.trim() && (
                <div className="flex items-center justify-center gap-2">
                  <span
                    className="h-[1px] w-7 sm:w-10 rounded-full opacity-80"
                    style={{ backgroundColor: template.accent }}
                  />
                  <h2
                    className={`${isTightFrame ? 'text-[11px] sm:text-[13px]' : 'text-xs sm:text-[16px]'} font-extrabold tracking-wide leading-tight`}
                    style={{ fontFamily: activeHeadingFamily, color: template.primary }}
                  >
                    {data.docTitle}
                  </h2>
                  <span
                    className="h-[1px] w-7 sm:w-10 rounded-full opacity-80"
                    style={{ backgroundColor: template.accent }}
                  />
                </div>
              )}
            </div>

            {useTwoColCompact ? (
              <div
                className={`flex-1 min-h-0 overflow-hidden grid grid-cols-2 gap-x-2.5 gap-y-1.5 ${
                  isDark ? 'rounded-xl p-2 sm:p-2.5' : ''
                }`}
                style={
                  isDark
                    ? {
                        backgroundColor: template.panelBg || 'rgba(0,0,0,0.36)',
                        border: `1px solid ${template.panelBorder || `${template.accent}55`}`,
                      }
                    : undefined
                }
              >
                {/* Left col: Personal (+ Photo at top if enabled) */}
                <div className="space-y-1 min-w-0">
                  {personalRows.length > 0 && (
                    <>
                      <SectionHeading
                        title={data.personalHeading || 'वैयक्तिक माहिती'}
                        template={template}
                        compact
                        darkSurface={isDark}
                      />
                      {data.showPhoto && (
                        <div className="flex items-center gap-2 pt-0.5 pb-0.5">
                          {renderPhotoFrame('w-[28%]', template.paperBg, template.primary, template.accent)}
                          <div className="min-w-0 flex-1 space-y-0.5">
                            {personalRows.slice(0, 3).map((f) => (
                              <div key={f.id} className={`${stdRowCls} leading-tight`}>
                                <span className="font-bold" style={{ color: template.labelColor }}>
                                  {f.label}:{' '}
                                </span>
                                <span style={{ color: template.textColor }}>{f.value || '—'}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      <div className="space-y-[2px]">
                        {(data.showPhoto ? personalRows.slice(3) : personalRows).map((f) => (
                          <div key={f.id} className={`${stdRowCls} grid grid-cols-[40%_auto_1fr] gap-x-1`}>
                            <span className="font-bold break-words" style={{ color: template.labelColor }}>
                              {f.label}
                            </span>
                            <span style={{ color: template.accent }}>:</span>
                            <span className="break-words" style={{ color: template.textColor }}>
                              {f.value || '—'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                {/* Right col: Family + Contact */}
                <div className="space-y-1.5 min-w-0">
                  {familyRows.length > 0 && (
                    <div>
                      <SectionHeading
                        title={data.familyHeading || 'कौटुंबिक माहिती'}
                        template={template}
                        compact
                        darkSurface={isDark}
                      />
                      <div className="space-y-[2px] pt-0.5">
                        {familyRows.map((f) => (
                          <div key={f.id} className={`${stdRowCls} grid grid-cols-[38%_auto_1fr] gap-x-1`}>
                            <span className="font-bold break-words" style={{ color: template.labelColor }}>
                              {f.label}
                            </span>
                            <span style={{ color: template.accent }}>:</span>
                            <span className="break-words" style={{ color: template.textColor }}>
                              {f.value || '—'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {contactRows.length > 0 && (
                    <div>
                      <SectionHeading
                        title={data.contactHeading || 'संपर्क व पत्ता'}
                        template={template}
                        compact
                        darkSurface={isDark}
                      />
                      <div className="space-y-[2px] pt-0.5">
                        {contactRows.map((f) => (
                          <div key={f.id} className={`${stdRowCls} grid grid-cols-[38%_auto_1fr] gap-x-1`}>
                            <span className="font-bold break-words" style={{ color: template.labelColor }}>
                              {f.label}
                            </span>
                            <span style={{ color: template.accent }}>:</span>
                            <span className="break-words" style={{ color: template.textColor }}>
                              {f.value || '—'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div
                className={`flex-1 min-h-0 overflow-hidden space-y-2 ${
                  isDark ? 'rounded-xl p-2.5 sm:p-3' : ''
                }`}
                style={
                  isDark
                    ? {
                        backgroundColor: template.panelBg || 'rgba(0,0,0,0.34)',
                        border: `1px solid ${template.panelBorder || `${template.accent}55`}`,
                      }
                    : undefined
                }
              >
                {personalRows.length > 0 && (
                  <div className="flex items-start gap-2.5">
                    <div className="flex-1 min-w-0">
                      <SectionHeading
                        title={data.personalHeading || 'वैयक्तिक माहिती'}
                        template={template}
                        compact
                        darkSurface={isDark}
                      />
                      {renderFieldList(personalRows, {
                        compactLabel: data.showPhoto,
                        sizeCls: stdRowCls,
                        spacingCls: 'space-y-[2.5px] pt-1',
                      })}
                    </div>
                    {data.showPhoto && renderPhotoFrame('w-[20%] pt-0.5')}
                  </div>
                )}

                {familyRows.length > 0 && (
                  <div>
                    <SectionHeading
                      title={data.familyHeading || 'कौटुंबिक माहिती'}
                      template={template}
                      compact
                      darkSurface={isDark}
                    />
                    {renderFieldList(familyRows, {
                      sizeCls: stdRowCls,
                      spacingCls: 'space-y-[2.5px] pt-1',
                    })}
                  </div>
                )}

                {contactRows.length > 0 && (
                  <div>
                    <SectionHeading
                      title={data.contactHeading || 'संपर्क व पत्ता'}
                      template={template}
                      compact
                      darkSurface={isDark}
                    />
                    {renderFieldList(contactRows, {
                      sizeCls: stdRowCls,
                      spacingCls: 'space-y-[2.5px] pt-1',
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {data.showFooterNote && data.footerNote.trim() && (
            <p
              className="text-center text-[7px] sm:text-[8.5px] font-medium opacity-85 pt-1 shrink-0"
              style={{ color: template.labelColor }}
            >
              {data.footerNote}
            </p>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // CLASSIC VECTOR FRAME + MANDALA BIODATA DESIGNS (16 Classic Designs)
  // =========================================================================
  return (
    <div
      data-testid="biodata-preview-sheet"
      data-layout="classic-frame"
      className="print-sheet relative w-full aspect-[210/297] mx-auto overflow-hidden select-text shadow-xl transition-colors duration-200"
      style={{
        backgroundColor: template.paperBg,
        fontFamily: activeFontFamily,
      }}
    >
      {/* Subtle Top Band for Royal Band template */}
      {template.borderStyle === 'royal-band' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[2.1%] inset-x-[2.9%] h-[13.5%]"
          style={{ backgroundColor: template.sectionBg }}
        />
      )}

      {/* Outer & Inner Frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[2.1%]"
        style={{
          border: `${template.borderStyle === 'minimal-gold' ? '2px' : '4px'} solid ${template.primary}`,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[3.1%]"
        style={{
          border: `1.5px solid ${template.accent}`,
          outline:
            template.borderStyle === 'paithani-dots'
              ? `2px dotted ${template.accent}`
              : undefined,
          outlineOffset: template.borderStyle === 'paithani-dots' ? '2px' : undefined,
        }}
      />
      {(template.borderStyle === 'ornate-double' ||
        template.borderStyle === 'palace-crest' ||
        template.borderStyle === 'royal-band') && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[3.7%]"
          style={{ border: `1px solid ${template.primary}55` }}
        />
      )}

      {/* Temple Arch / Palace Crest Top Ornament */}
      {(template.borderStyle === 'temple-arch' || template.borderStyle === 'palace-crest') && (
        <svg
          viewBox="0 0 300 26"
          aria-hidden="true"
          className="pointer-events-none absolute top-[2.6%] left-1/2 -translate-x-1/2 w-[54%] h-auto"
        >
          <path
            d="M8 20 Q92 18 150 3 Q208 18 292 20"
            fill="none"
            stroke={template.accent}
            strokeWidth="2.4"
          />
          <path
            d="M34 24 Q105 21 150 10 Q195 21 266 24"
            fill="none"
            stroke={template.primary}
            strokeWidth="1.5"
          />
        </svg>
      )}

      {/* 4 Ornate Corners */}
      <CornerSvg template={template} position="tl" />
      <CornerSvg template={template} position="tr" />
      <CornerSvg template={template} position="bl" />
      <CornerSvg template={template} position="br" />

      {/* Centered Intricate Mandala Watermark behind Biodata Content */}
      {activeWatermark !== 'none' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center pt-[6%]"
        >
          <MandalaWatermarkSvg
            styleId={activeWatermark}
            primary={template.primary}
            accent={template.accent}
            opacity={watermarkOpacity}
            className="w-[68%] max-w-[440px] h-auto"
          />
        </div>
      )}

      {/* Main Content Area inside Safe Margins */}
      <div className="relative z-10 h-full w-full px-[7.6%] py-[5.4%] flex flex-col justify-between">
        <div className="space-y-2.5 sm:space-y-3">
          {/* Header: Deity + Mantra + Title */}
          <div className="text-center space-y-0.5 sm:space-y-1">
            <DeityEmblemSvg deity={data.deityIcon} template={template} />
            {data.deityText.trim() && (
              <p
                className="text-xs sm:text-sm font-bold tracking-wide pt-0.5"
                style={{ color: template.primary }}
              >
                {data.deityText}
              </p>
            )}
            {data.docTitle.trim() && (
              <h2
                className="text-sm sm:text-lg font-extrabold tracking-wide"
                style={{ fontFamily: activeHeadingFamily, color: template.accent }}
              >
                {data.docTitle}
              </h2>
            )}
            <div className="flex items-center justify-center gap-2 pt-0.5">
              <span className="h-[1px] flex-1 max-w-[34%]" style={{ backgroundColor: template.accent }} />
              <span
                className="w-2 h-2 rotate-45 inline-block"
                style={{ backgroundColor: template.primary }}
              />
              <span className="h-[1px] flex-1 max-w-[34%]" style={{ backgroundColor: template.accent }} />
            </div>
          </div>

          {/* Personal Info + Optional Profile Photo */}
          {personalRows.length > 0 && (
            <div className="flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <SectionHeading
                  title={data.personalHeading || 'वैयक्तिक माहिती'}
                  template={template}
                />
                {renderFieldList(personalRows, { compactLabel: data.showPhoto })}
              </div>

              {data.showPhoto && renderPhotoFrame('w-[22%] pt-1')}
            </div>
          )}

          {/* Family Info */}
          {familyRows.length > 0 && (
            <div>
              <SectionHeading
                title={data.familyHeading || 'कौटुंबिक माहिती'}
                template={template}
              />
              {renderFieldList(familyRows)}
            </div>
          )}

          {/* Contact Info */}
          {contactRows.length > 0 && (
            <div>
              <SectionHeading
                title={data.contactHeading || 'संपर्क व पत्ता'}
                template={template}
              />
              {renderFieldList(contactRows)}
            </div>
          )}
        </div>

        {/* Optional Footer Note */}
        {data.showFooterNote && data.footerNote.trim() && (
          <p
            className="text-center text-[9px] sm:text-[10px] font-medium opacity-80 pt-1"
            style={{ color: template.labelColor }}
          >
            {data.footerNote}
          </p>
        )}
      </div>
    </div>
  );
};
