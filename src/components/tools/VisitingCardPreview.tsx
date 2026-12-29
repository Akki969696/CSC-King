import React, { useRef, useState } from 'react';
import { Move } from 'lucide-react';
import {
  resolveCardWatermarkId,
  resolveCardWatermarkPos,
  type VisitingCardData,
  type VisitingCardTemplate,
} from '../../data/visitingCardTemplates';
import { MandalaWatermarkSvg } from './MandalaWatermarkSvg';

interface VisitingCardPreviewProps {
  data: VisitingCardData;
  template: VisitingCardTemplate;
  compact?: boolean;
  interactiveWatermark?: boolean;
  onMoveWatermark?: (xPct: number, yPct: number) => void;
}

export const VisitingCardPreview: React.FC<VisitingCardPreviewProps> = ({
  data,
  template,
  compact = false,
  interactiveWatermark = false,
  onMoveWatermark,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const dragOffsetRef = useRef<{ dx: number; dy: number } | null>(null);
  const [isDraggingWm, setIsDraggingWm] = useState(false);

  const watermarkId = resolveCardWatermarkId(data, template);
  const wmOpacity = data.watermarkOpacity ?? 0.09;
  const wmScale = data.watermarkScale ?? 1;
  const { xPct: wmX, yPct: wmY } = resolveCardWatermarkPos(data, template);

  const handleWmPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactiveWatermark || !onMoveWatermark || !cardRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = cardRef.current.getBoundingClientRect();
    const pointerX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const pointerY = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
    dragOffsetRef.current = { dx: pointerX - wmX, dy: pointerY - wmY };
    setIsDraggingWm(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleWmPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingWm || !onMoveWatermark || !cardRef.current || !dragOffsetRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const pointerX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const pointerY = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
    const nextX = Math.max(0, Math.min(100, pointerX - dragOffsetRef.current.dx));
    const nextY = Math.max(0, Math.min(100, pointerY - dragOffsetRef.current.dy));
    onMoveWatermark(Math.round(nextX * 10) / 10, Math.round(nextY * 10) / 10);
  };

  const handleWmPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingWm) return;
    setIsDraggingWm(false);
    dragOffsetRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const hasDarkTopBanner =
    template.layout === 'diagonal-split' ||
    template.layout === 'heritage-wave' ||
    template.layout === 'emerald-frame' ||
    template.layout === 'boutique-blush' ||
    template.layout === 'royal-corners';

  const isLeftSplit = template.layout === 'left-accent-bar';
  const isRightRibbon = template.layout === 'modern-ribbon';
  const isCraftBar = template.layout === 'craft-border';

  const logoShapeCls =
    data.logoShape === 'circle'
      ? 'rounded-full'
      : data.logoShape === 'rounded'
      ? 'rounded-lg'
      : 'rounded-none';

  const scaleTitle = compact
    ? 'text-[6px] leading-tight'
    : data.fontSize === 'compact'
    ? 'text-sm sm:text-base'
    : data.fontSize === 'large'
    ? 'text-lg sm:text-2xl'
    : 'text-base sm:text-xl';

  const scaleOwner = compact
    ? 'text-[5.5px] leading-tight'
    : data.fontSize === 'compact'
    ? 'text-xs sm:text-sm'
    : data.fontSize === 'large'
    ? 'text-base sm:text-lg'
    : 'text-sm sm:text-base';

  const scaleBody = compact
    ? 'text-[4.2px] leading-tight'
    : data.fontSize === 'compact'
    ? 'text-[10px] sm:text-xs'
    : data.fontSize === 'large'
    ? 'text-xs sm:text-sm'
    : 'text-[11px] sm:text-[13px]';

  const renderLogo = (lightBorder: boolean) => {
    if (!data.showLogo) return null;
    const sizeCls = compact ? 'w-4 h-4' : 'w-12 h-12 sm:w-14 sm:h-14';
    const firstChars = (data.businessName.trim() || 'सेवा').slice(0, 2);

    return (
      <div
        className={`${sizeCls} ${logoShapeCls} overflow-hidden shrink-0 flex items-center justify-center p-[2px]`}
        style={{
          backgroundColor: lightBorder ? '#FFFFFF' : template.bg,
          border: `${compact ? '1px' : '2px'} solid ${template.accent}`,
        }}
      >
        {data.logoDataUrl ? (
          <img
            src={data.logoDataUrl}
            alt="व्यवसाय लोगो"
            className={`w-full h-full object-cover ${logoShapeCls}`}
          />
        ) : (
          <div
            className={`w-full h-full flex items-center justify-center font-extrabold ${logoShapeCls} ${
              compact ? 'text-[5px]' : 'text-sm sm:text-base'
            }`}
            style={{
              backgroundColor: lightBorder ? template.surfaceAlt : template.primary,
              color: template.isDark && !lightBorder ? '#151519' : '#FFFFFF',
            }}
          >
            {firstChars}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      ref={cardRef}
      className="relative w-full aspect-[90/54] overflow-hidden select-none shadow-lg"
      style={{
        backgroundColor: template.bg,
        fontFamily: "'Noto Sans Devanagari', 'DM Sans', sans-serif",
      }}
    >
      {/* Template Graphic Chrome */}
      {template.layout === 'diagonal-split' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[35%]"
            style={{
              backgroundColor: template.surfaceAlt,
              clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 76%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[3.8%]"
            style={{
              backgroundColor: template.surfaceAlt,
              borderTop: `2px solid ${template.accent}`,
            }}
          />
        </>
      )}

      {template.layout === 'left-accent-bar' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-[28%]"
          style={{
            backgroundColor: template.surfaceAlt,
            borderRight: `${compact ? '1.5px' : '3px'} solid ${template.accent}`,
          }}
        />
      )}

      {template.layout === 'heritage-wave' && (
        <>
          <svg
            viewBox="0 0 100 36"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 w-full h-[36%]"
          >
            <path d="M0,0 L100,0 L100,28 C70,38 32,20 0,32 Z" fill={template.surfaceAlt} />
            <path
              d="M0,32.8 C32,20.8 70,38.8 100,28.8"
              fill="none"
              stroke={template.accent}
              strokeWidth="1.2"
            />
          </svg>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[2.6%]"
            style={{ border: `${compact ? '1px' : '1.5px'} solid ${template.accent}` }}
          />
        </>
      )}

      {template.layout === 'dark-luxury' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[3.2%]"
            style={{ border: `${compact ? '1px' : '2px'} solid ${template.primary}` }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[5%]"
            style={{ border: `1px solid ${template.accent}70` }}
          />
        </>
      )}

      {template.layout === 'emerald-frame' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[2.8%]"
            style={{ border: `${compact ? '1.5px' : '3px'} solid ${template.primary}` }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[4.8%]"
            style={{ border: `1px solid ${template.accent}` }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[2.8%] inset-x-[2.8%] h-[27%]"
            style={{
              backgroundColor: template.primary,
              borderBottom: `2px solid ${template.accent}`,
            }}
          />
        </>
      )}

      {template.layout === 'boutique-blush' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[28%]"
            style={{
              backgroundColor: template.surfaceAlt,
              borderBottom: `2.5px solid ${template.accent}`,
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[3.2%]"
            style={{ border: `1px solid ${template.accent}` }}
          />
        </>
      )}

      {template.layout === 'modern-ribbon' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[3%]"
            style={{ backgroundColor: template.primary }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-[24%]"
            style={{
              backgroundColor: template.surfaceAlt,
              clipPath: 'polygon(0 0, 100% 0, 100% 100%, 42% 100%)',
              borderLeft: `3px solid ${template.accent}`,
            }}
          />
        </>
      )}

      {template.layout === 'minimal-top-line' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[3.6%]"
            style={{
              backgroundColor: template.primary,
              borderBottom: `2px solid ${template.accent}`,
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.4%]"
            style={{ backgroundColor: template.primary }}
          />
        </>
      )}

      {template.layout === 'craft-border' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[3%]"
            style={{ border: `${compact ? '1.5px' : '2.5px'} solid ${template.primary}` }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[5%]"
            style={{ border: `1px solid ${template.accent}` }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[5%] inset-x-[5%] h-[11%]"
            style={{ backgroundColor: template.primary }}
          />
        </>
      )}

      {template.layout === 'royal-corners' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[2.8%]"
            style={{ border: `${compact ? '1.5px' : '2.5px'} solid ${template.primary}` }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[4.8%]"
            style={{ border: `1px solid ${template.accent}` }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[4.8%] inset-x-[4.8%] h-[25%]"
            style={{
              backgroundColor: template.surfaceAlt,
              borderBottom: `2px solid ${template.accent}`,
            }}
          />
        </>
      )}

      {/* Subtle Mandala Watermark positioned at exact % coordinates */}
      {watermarkId !== 'none' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-0 flex items-center justify-center"
          style={{
            left: `${wmX}%`,
            top: `${wmY}%`,
            width: `${38.5 * wmScale}%`,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <MandalaWatermarkSvg
            styleId={watermarkId}
            primary={template.primary}
            accent={template.accent}
            opacity={wmOpacity}
            className="w-full h-auto"
          />
        </div>
      )}

      {/* Interactive Drag Handle over the Watermark (Single Preview only, hidden on print) */}
      {interactiveWatermark && watermarkId !== 'none' && onMoveWatermark && (
        <div
          role="slider"
          aria-label="वॉटरमार्क हलवा"
          aria-valuetext={`X ${Math.round(wmX)}%, Y ${Math.round(wmY)}%`}
          title="वॉटरमार्क ओढून कुठेही हलवा"
          onPointerDown={handleWmPointerDown}
          onPointerMove={handleWmPointerMove}
          onPointerUp={handleWmPointerUp}
          onPointerCancel={handleWmPointerUp}
          className={`no-print group absolute z-20 rounded-full touch-none flex items-center justify-center transition-colors ${
            isDraggingWm
              ? 'cursor-grabbing ring-2 ring-dashed ring-[#0A3282]/75 bg-[#0A3282]/5'
              : 'cursor-grab hover:ring-2 hover:ring-dashed hover:ring-[#0A3282]/55 hover:bg-[#0A3282]/[0.03]'
          }`}
          style={{
            left: `${wmX}%`,
            top: `${wmY}%`,
            width: `${Math.max(20, Math.min(62, 36 * wmScale))}%`,
            aspectRatio: '1 / 1',
            transform: 'translate(-50%, -50%)',
          }}
        >
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#0A3282] text-white shadow transition-opacity ${
              isDraggingWm ? 'opacity-95' : 'opacity-0 group-hover:opacity-90'
            }`}
          >
            <Move className="w-3 h-3" />
            <span>हलवा</span>
          </span>
        </div>
      )}

      {/* Card Content */}
      {isLeftSplit ? (
        <div className="relative z-10 h-full w-full flex">
          {/* Left Navy Panel */}
          <div
            className={`w-[28%] h-full flex flex-col items-center justify-center text-center ${
              compact ? 'p-1 gap-0.5' : 'p-3 sm:p-4 gap-2'
            }`}
          >
            {renderLogo(true)}
            <p className={`font-extrabold text-white break-words ${scaleOwner}`}>
              {data.businessName.trim() || 'व्यवसायाचे नाव'}
            </p>
            {data.tagline.trim() && (
              <p
                className={`font-medium break-words ${compact ? 'text-[3.6px]' : 'text-[9px] sm:text-[10px]'}`}
                style={{ color: '#E5D3A3' }}
              >
                {data.tagline}
              </p>
            )}
          </div>

          {/* Right White Details Panel */}
          <div
            className={`flex-1 h-full flex flex-col justify-between min-w-0 ${
              compact ? 'p-1.5' : 'p-4 sm:p-6'
            }`}
          >
            <div className={compact ? 'space-y-0.5' : 'space-y-1'}>
              <p className={`font-extrabold truncate ${scaleTitle}`} style={{ color: template.primary }}>
                {data.ownerName.trim() || 'मालकाचे नाव'}
              </p>
              {data.designation.trim() && (
                <p className={`font-bold truncate ${scaleBody}`} style={{ color: template.accent }}>
                  {data.designation}
                </p>
              )}
              <div
                className={compact ? 'h-[1px] w-6 my-0.5' : 'h-[2px] w-16 my-1.5'}
                style={{ backgroundColor: template.accent }}
              />
              {data.servicesLine.trim() && (
                <p
                  className={`font-semibold leading-snug line-clamp-2 ${
                    compact ? 'text-[3.8px]' : 'text-[10px] sm:text-xs'
                  }`}
                  style={{ color: template.mutedColor }}
                >
                  {data.servicesLine}
                </p>
              )}
            </div>

            <div className={compact ? 'space-y-0.5' : 'space-y-1'} style={{ color: template.textColor }}>
              {data.phone1.trim() && (
                <p className={`font-semibold truncate ${scaleBody}`}>मोबाईल : {data.phone1}</p>
              )}
              {data.phone2.trim() && (
                <p className={`font-medium truncate ${scaleBody}`}>वेळ / संपर्क : {data.phone2}</p>
              )}
              {data.emailOrWeb.trim() && (
                <p className={`font-medium truncate ${scaleBody}`}>ईमेल : {data.emailOrWeb}</p>
              )}
              {data.address.trim() && (
                <p className={`font-medium line-clamp-2 ${scaleBody}`}>पत्ता : {data.address}</p>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div
          className={`relative z-10 h-full w-full flex flex-col justify-between ${
            compact ? 'px-2 py-1.5' : 'px-5 sm:px-7 py-3.5 sm:py-5'
          }`}
        >
          {/* Top Header */}
          <div className="flex items-start justify-between gap-2">
            <div className={`min-w-0 ${isRightRibbon ? 'max-w-[74%]' : 'flex-1'}`}>
              <h3
                className={`font-extrabold truncate ${scaleTitle}`}
                style={{ color: hasDarkTopBanner ? '#FFFFFF' : template.primary }}
              >
                {data.businessName.trim() || 'तुमच्या व्यवसायाचे नाव'}
              </h3>
              {data.tagline.trim() && (
                <p
                  className={`font-semibold truncate ${
                    compact ? 'text-[3.8px]' : 'text-[10px] sm:text-xs mt-0.5'
                  }`}
                  style={{ color: hasDarkTopBanner ? '#FFEBD2' : template.accent }}
                >
                  {data.tagline}
                </p>
              )}
            </div>
            {renderLogo(hasDarkTopBanner || isRightRibbon)}
          </div>

          {/* Middle Owner + Contact */}
          <div
            className={`${compact ? 'space-y-0.5' : 'space-y-1.5'} ${
              isRightRibbon ? 'max-w-[76%]' : ''
            }`}
          >
            <div>
              <p
                className={`font-extrabold truncate ${scaleOwner}`}
                style={{ color: template.isDark ? '#FFFFFF' : template.primary }}
              >
                {data.ownerName.trim() || 'मालकाचे नाव'}
              </p>
              {data.designation.trim() && (
                <p
                  className={`font-bold truncate ${
                    compact ? 'text-[3.8px]' : 'text-[10px] sm:text-xs'
                  }`}
                  style={{ color: template.accent }}
                >
                  {data.designation}
                </p>
              )}
            </div>

            <div className={compact ? 'space-y-0.5' : 'space-y-0.5'} style={{ color: template.textColor }}>
              {(data.phone1.trim() || data.phone2.trim()) && (
                <p className={`font-semibold truncate ${scaleBody}`}>
                  मोबाईल : {data.phone1}
                  {data.phone2.trim() ? `  |  ${data.phone2}` : ''}
                </p>
              )}
              {data.emailOrWeb.trim() && (
                <p className={`font-medium truncate ${scaleBody}`}>ईमेल : {data.emailOrWeb}</p>
              )}
              {data.address.trim() && (
                <p className={`font-medium truncate ${scaleBody}`}>पत्ता : {data.address}</p>
              )}
            </div>
          </div>

          {/* Bottom Services Strip */}
          {data.servicesLine.trim() && (
            <div
              className={`truncate font-semibold ${
                compact ? 'text-[3.6px]' : 'text-[10px] sm:text-[11px]'
              } ${isCraftBar ? 'px-1' : 'pt-1'}`}
              style={{
                color: isCraftBar ? '#FFFFFF' : template.mutedColor,
                borderTop: isCraftBar ? undefined : `1px solid ${template.accent}66`,
                maxWidth: isRightRibbon ? '78%' : '100%',
              }}
            >
              {data.servicesLine}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
