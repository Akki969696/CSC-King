import React, { useEffect, useRef, useState } from 'react';
import { Move, User } from 'lucide-react';
import { TemplateArtwork } from './TemplateArtwork';
import { getWeddingFont } from './templates';
import type {
  DraggableBlockId,
  WeddingInvitationData,
  WeddingTemplate,
} from './types';

export const CARD_STAGE_W = 540;
export const CARD_STAGE_H = 756;

interface WeddingCardCanvasProps {
  data: WeddingInvitationData;
  template: WeddingTemplate;
  interactive?: boolean;
  selectedBlock?: DraggableBlockId | null;
  onSelectBlock?: (id: DraggableBlockId | null) => void;
  onMoveBlock?: (id: DraggableBlockId, dx: number, dy: number) => void;
  onDragEnd?: () => void;
  exportStageRef?: React.RefObject<HTMLDivElement | null>;
  priority?: boolean;
}

/**
 * Responsive fixed-coordinate (540x756) Marathi Wedding Invitation Canvas.
 * Supports 6 authentic Maharashtrian Lagna Patrika compositions:
 * - scene-bottom (Mandap / Couple scene top + velvet bottom typography)
 * - side-by-side (Traditional Marathi Bride | Swastik | Groom layout)
 * - split-column (Iconic two-column Maroon Velvet + Ivory Parchment layout)
 * - right-focus (Marigold top + Seated Ganesh bottom-left + clean right stack)
 * - left-wave (Royal Navy/Saffron Ganesh wave left + clean ivory right stack)
 * - classic-center (Kept classic Paithani & Kumkum Arch layouts)
 */
export const WeddingCardCanvas: React.FC<WeddingCardCanvasProps> = ({
  data,
  template,
  interactive = false,
  selectedBlock = null,
  onSelectBlock,
  onMoveBlock,
  onDragEnd,
  exportStageRef,
  priority = false,
}) => {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const [snapCenter, setSnapCenter] = useState(false);

  const dragRef = useRef<{
    id: DraggableBlockId;
    startX: number;
    startY: number;
    origDx: number;
    origDy: number;
  } | null>(null);

  useEffect(() => {
    const el = outerRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setScale(w / CARD_STAGE_W);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fontOption = getWeddingFont(data.fontId);
  const accent = data.customAccentColor || template.accentColor;
  const primary = template.primaryColor;
  const baseText = data.customTextColor || template.textColor;
  const mutedText = data.customTextColor ? data.customTextColor : template.mutedTextColor;
  const gScale = data.globalFontScale || 1;
  const isDark = Boolean(template.isDark);
  const textShadow = isDark ? '0 1px 4px rgba(0,0,0,0.45)' : 'none';

  const getBlockStyle = (id: DraggableBlockId) => {
    const tr = data.blocks[id] || { dx: 0, dy: 0 };
    return {
      dx: tr.dx || 0,
      dy: tr.dy || 0,
      fontScale: (tr.fontSizeScale ?? 1) * gScale,
      color: tr.color || undefined,
      align: tr.align || data.globalAlign,
    };
  };

  const handlePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    id: DraggableBlockId
  ) => {
    if (!interactive) return;
    e.stopPropagation();
    onSelectBlock?.(id);
    const tr = data.blocks[id] || { dx: 0, dy: 0 };
    dragRef.current = {
      id,
      startX: e.clientX,
      startY: e.clientY,
      origDx: tr.dx || 0,
      origDy: tr.dy || 0,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || !dragRef.current || !onMoveBlock) return;
    e.stopPropagation();
    const { id, startX, startY, origDx, origDy } = dragRef.current;
    const rawDx = origDx + (e.clientX - startX) / Math.max(0.1, scale);
    const rawDy = origDy + (e.clientY - startY) / Math.max(0.1, scale);
    const snappedX = Math.abs(rawDx) <= 6 ? 0 : Math.round(rawDx);
    setSnapCenter(Math.abs(rawDx) <= 6);
    onMoveBlock(
      id,
      Math.max(-220, Math.min(220, snappedX)),
      Math.max(-280, Math.min(280, Math.round(rawDy)))
    );
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    e.stopPropagation();
    dragRef.current = null;
    setSnapCenter(false);
    onDragEnd?.();
  };

  const renderDraggable = (
    id: DraggableBlockId,
    children: React.ReactNode,
    extraClass = ''
  ) => {
    const st = getBlockStyle(id);
    const isSelected = interactive && selectedBlock === id;
    const textAlignClass =
      st.align === 'left' ? 'text-left' : st.align === 'right' ? 'text-right' : 'text-center';

    return (
      <div
        onPointerDown={(e) => handlePointerDown(e, id)}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative rounded-lg transition-shadow ${textAlignClass} ${
          interactive
            ? 'cursor-grab active:cursor-grabbing touch-none hover:ring-1 hover:ring-amber-400/80'
            : ''
        } ${isSelected ? 'ring-2 ring-amber-400 bg-amber-400/10' : ''} ${extraClass}`}
        style={{
          transform: `translate3d(${st.dx}px, ${st.dy}px, 0)`,
          textShadow,
        }}
      >
        {isSelected && (
          <span
            data-export-ignore="true"
            className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-sans font-bold whitespace-nowrap shadow z-30"
          >
            <Move className="w-2.5 h-2.5" />
            Drag
          </span>
        )}
        {children}
      </div>
    );
  };

  const headerSt = getBlockStyle('header');
  const coupleSt = getBlockStyle('couple');
  const parentsSt = getBlockStyle('parents');
  const datetimeSt = getBlockStyle('datetime');
  const venueSt = getBlockStyle('venue');
  const eventsSt = getBlockStyle('events');
  const hostsSt = getBlockStyle('hosts');

  const photoRadiusClass =
    data.photoShape === 'circle'
      ? 'rounded-full'
      : data.photoShape === 'arch'
      ? 'rounded-t-full rounded-b-xl'
      : data.photoShape === 'rounded'
      ? 'rounded-2xl'
      : 'rounded-sm';

  const renderPhotoBlock = (maxSize = 112) => {
    if (!data.showPhoto) return null;
    const size = Math.min(data.photoSize, maxSize);
    return renderDraggable(
      'photo',
      <div className="flex justify-center">
        <div
          className={`overflow-hidden flex items-center justify-center shadow-md ${photoRadiusClass}`}
          style={{
            width: `${size}px`,
            height: `${data.photoShape === 'circle' ? size : Math.round(size * 1.1)}px`,
            border: `3px solid ${accent}`,
            backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : template.surfaceTint,
          }}
        >
          {data.photoDataUrl ? (
            <img
              src={data.photoDataUrl}
              alt="लग्नपत्रिका फोटो"
              className="w-full h-full object-cover object-top"
              style={{ transform: `scale(${data.photoZoom || 1})` }}
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-0.5 p-1.5 text-center opacity-80">
              <User className="w-6 h-6" style={{ color: primary }} />
              <span className="text-[9.5px] font-bold" style={{ color: mutedText }}>
                फोटो जोडा
              </span>
            </div>
          )}
        </div>
      </div>
    );
  };

  // Decorative calligraphic banner divider for Marathi Shubhvivah heading
  const renderOrnamentalBanner = (label: string, color: string, sizePx: number) => (
    <div className="flex items-center justify-center gap-2 my-0.5">
      <span
        className="h-[1.5px] w-10 inline-block rounded-full"
        style={{ background: `linear-gradient(90deg, transparent, ${accent})` }}
      />
      <span
        className="font-bold leading-tight px-1"
        style={{
          fontFamily: fontOption.headingFamily,
          fontSize: `${sizePx}px`,
          color,
        }}
      >
        {label}
      </span>
      <span
        className="h-[1.5px] w-10 inline-block rounded-full"
        style={{ background: `linear-gradient(90deg, ${accent}, transparent)` }}
      />
    </div>
  );

  // =========================================================================
  // LAYOUT 1: SCENE-BOTTOM (Illustrated Scene Top + Velvet Typography Below)
  // =========================================================================
  const renderSceneBottomLayout = () => (
    <div
      className="relative z-10 w-full h-full flex flex-col justify-between px-9"
      style={{
        paddingTop: `${template.contentTopPx ?? 486}px`,
        paddingBottom: `${template.contentBottomPx ?? 22}px`,
      }}
    >
      {renderDraggable(
        'header',
        <div className="space-y-0">
          {data.headerMantra.trim() && (
            <p
              className="font-bold tracking-wide leading-none mb-0.5"
              style={{
                fontSize: `${Math.round(9.8 * headerSt.fontScale)}px`,
                color: headerSt.color || accent,
              }}
            >
              {data.headerMantra}
            </p>
          )}
          {data.cardHeading.trim() && (
            <h2
              className="font-bold leading-none"
              style={{
                fontFamily: fontOption.headingFamily,
                fontSize: `${Math.round(17 * headerSt.fontScale)}px`,
                color: headerSt.color || primary,
              }}
            >
              {data.cardHeading}
            </h2>
          )}
        </div>
      )}

      {data.showPhoto && (
        <div className="absolute top-3 right-3 z-20">{renderPhotoBlock(86)}</div>
      )}

      {renderDraggable(
        'couple',
        <div className="py-0">
          <p
            className="font-bold leading-none"
            style={{
              fontFamily: fontOption.headingFamily,
              fontSize: `${Math.round(20 * coupleSt.fontScale)}px`,
              color: coupleSt.color || '#FFFFFF',
            }}
          >
            {data.brideName.replace(/^चि\.\s*सौ\.\s*कां\.\s*/, '')}{' '}
            <span style={{ color: coupleSt.color || accent, fontSize: '0.82em' }}>आणि</span>{' '}
            {data.groomName.replace(/^चि\.\s*/, '')}
          </p>
        </div>
      )}

      {renderDraggable(
        'parents',
        <p
          className="leading-[1.28] px-1.5"
          style={{
            fontSize: `${Math.round(9.1 * parentsSt.fontScale)}px`,
            color: parentsSt.color || mutedText,
          }}
        >
          {data.brideFather} व {data.brideMother} यांची कन्या{' '}
          <strong style={{ color: parentsSt.color || primary }}>{data.brideName}</strong> आणि{' '}
          {data.groomFather} व {data.groomMother} यांचे सुपुत्र{' '}
          <strong style={{ color: parentsSt.color || primary }}>{data.groomName}</strong> यांचा
          शुभविवाह सोहळा
        </p>
      )}

      {renderDraggable(
        'datetime',
        <div
          className="mx-auto px-3.5 py-0.5 rounded-lg inline-block"
          style={{
            backgroundColor: template.surfaceTint,
            border: `1px solid ${accent}55`,
          }}
        >
          <p
            className="font-bold leading-snug"
            style={{
              fontSize: `${Math.round(11 * datetimeSt.fontScale)}px`,
              color: datetimeSt.color || primary,
            }}
          >
            {data.weddingDate} · {data.weddingTime}
          </p>
        </div>
      )}

      {renderDraggable(
        'venue',
        <div className="space-y-0 px-2">
          <p
            className="font-bold leading-tight"
            style={{
              fontSize: `${Math.round(10.8 * venueSt.fontScale)}px`,
              color: venueSt.color || primary,
            }}
          >
            विवाहस्थळ: {data.venueName}
          </p>
          <p
            className="leading-tight"
            style={{
              fontSize: `${Math.round(9.4 * venueSt.fontScale)}px`,
              color: venueSt.color || baseText,
            }}
          >
            {data.venueAddress}
          </p>
        </div>
      )}

      {(data.showHaldi || data.showReception) &&
        renderDraggable(
          'events',
          <div
            className="flex flex-wrap items-center justify-center gap-x-3 gap-y-0 px-2 leading-tight"
            style={{
              fontSize: `${Math.round(8.8 * eventsSt.fontScale)}px`,
              color: eventsSt.color || mutedText,
            }}
          >
            {data.showHaldi && data.haldiEvent.trim() && (
              <span>
                <strong style={{ color: eventsSt.color || primary }}>हळद: </strong>
                {data.haldiEvent}
              </span>
            )}
            {data.showReception && data.receptionEvent.trim() && (
              <span>
                <strong style={{ color: eventsSt.color || primary }}>स्वागत: </strong>
                {data.receptionEvent}
              </span>
            )}
          </div>
        )}

      {renderDraggable(
        'hosts',
        <div className="space-y-0">
          {data.showMessage && data.specialMessage.trim() && (
            <p
              className="italic leading-tight px-3"
              style={{
                fontSize: `${Math.round(8.8 * hostsSt.fontScale)}px`,
                color: hostsSt.color || mutedText,
              }}
            >
              {data.specialMessage}
            </p>
          )}
          {data.hostsName.trim() && (
            <p
              className="font-bold leading-tight"
              style={{
                fontSize: `${Math.round(10.4 * hostsSt.fontScale)}px`,
                color: hostsSt.color || primary,
              }}
            >
              निमंत्रक: {data.hostsName}
            </p>
          )}
        </div>
      )}
    </div>
  );

  // =========================================================================
  // LAYOUT 2: SIDE-BY-SIDE (Iconic Maharashtrian Bride | Swastik | Groom Card)
  // =========================================================================
  const renderSideBySideLayout = () => (
    <div
      className="relative z-10 w-full h-full flex flex-col justify-between"
      style={{
        paddingTop: `${template.contentTopPx ?? 240}px`,
        paddingBottom: `${template.contentBottomPx ?? 30}px`,
        paddingLeft: `${template.contentSidePx ?? 40}px`,
        paddingRight: `${template.contentSidePx ?? 40}px`,
      }}
    >
      {/* Header Mantra */}
      {renderDraggable(
        'header',
        <div>
          {data.headerMantra.trim() && (
            <p
              className="font-bold tracking-wide"
              style={{
                fontSize: `${Math.round(12 * headerSt.fontScale)}px`,
                color: headerSt.color || accent,
              }}
            >
              {data.headerMantra}
            </p>
          )}
        </div>
      )}

      {/* Side-by-side Couple Names with Swastik */}
      {renderDraggable(
        'couple',
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-1">
          <p
            className="font-bold leading-tight text-center"
            style={{
              fontFamily: fontOption.headingFamily,
              fontSize: `${Math.round(23 * coupleSt.fontScale)}px`,
              color: coupleSt.color || primary,
            }}
          >
            {data.brideName}
          </p>
          <span
            className="font-bold px-1.5 leading-none"
            style={{
              fontSize: `${Math.round(22 * coupleSt.fontScale)}px`,
              color: coupleSt.color || accent,
            }}
          >
            卐
          </span>
          <p
            className="font-bold leading-tight text-center"
            style={{
              fontFamily: fontOption.headingFamily,
              fontSize: `${Math.round(23 * coupleSt.fontScale)}px`,
              color: coupleSt.color || primary,
            }}
          >
            {data.groomName}
          </p>
        </div>
      )}

      {/* Parents side-by-side right underneath bride & groom */}
      {renderDraggable(
        'parents',
        <div
          className="grid grid-cols-2 gap-4 px-2"
          style={{
            fontSize: `${Math.round(10.5 * parentsSt.fontScale)}px`,
            color: parentsSt.color || baseText,
          }}
        >
          <div className="space-y-0.5 text-center">
            <p className="font-semibold leading-snug">{data.brideFather}</p>
            <p className="leading-snug" style={{ color: parentsSt.color || mutedText }}>
              व {data.brideMother} यांची कन्या
            </p>
          </div>
          <div className="space-y-0.5 text-center">
            <p className="font-semibold leading-snug">{data.groomFather}</p>
            <p className="leading-snug" style={{ color: parentsSt.color || mutedText }}>
              व {data.groomMother} यांचे सुपुत्र
            </p>
          </div>
        </div>
      )}

      {/* Optional Couple Photo (integrates cleanly in center or draggable anywhere) */}
      {data.showPhoto && renderPhotoBlock(92)}

      {/* Calligraphic Shubhvivah Banner + Date & Muhurat */}
      {renderDraggable(
        'datetime',
        <div className="space-y-1">
          {renderOrnamentalBanner(
            data.cardHeading || 'शुभविवाह सोहळा',
            datetimeSt.color || primary,
            Math.round(21 * datetimeSt.fontScale)
          )}
          <div
            className="px-3 py-1.5 rounded-lg inline-block"
            style={{
              backgroundColor: template.surfaceTint,
              border: `1px solid ${accent}4D`,
            }}
          >
            <p
              className="font-bold"
              style={{
                fontSize: `${Math.round(13.2 * datetimeSt.fontScale)}px`,
                color: datetimeSt.color || primary,
              }}
            >
              {data.weddingDate}
            </p>
            <p
              className="font-semibold"
              style={{
                fontSize: `${Math.round(11.4 * datetimeSt.fontScale)}px`,
                color: datetimeSt.color || baseText,
              }}
            >
              शुभमुहूर्त: {data.weddingTime}
            </p>
          </div>
        </div>
      )}

      {/* Venue */}
      {renderDraggable(
        'venue',
        <div className="px-3 space-y-0.5">
          <p
            className="font-bold"
            style={{
              fontSize: `${Math.round(12.6 * venueSt.fontScale)}px`,
              color: venueSt.color || primary,
            }}
          >
            विवाहस्थळ: {data.venueName}
          </p>
          <p
            className="leading-snug"
            style={{
              fontSize: `${Math.round(10.8 * venueSt.fontScale)}px`,
              color: venueSt.color || mutedText,
            }}
          >
            {data.venueAddress}
          </p>
        </div>
      )}

      {/* Haldi & Reception */}
      {(data.showHaldi || data.showReception) &&
        renderDraggable(
          'events',
          <div
            className="px-3 py-1.5 rounded-lg space-y-0.5 mx-auto"
            style={{
              backgroundColor: template.surfaceTint,
              border: `1px solid ${accent}33`,
              fontSize: `${Math.round(10.4 * eventsSt.fontScale)}px`,
              color: eventsSt.color || baseText,
            }}
          >
            {data.showHaldi && data.haldiEvent.trim() && (
              <p>
                <strong style={{ color: eventsSt.color || primary }}>हळदी समारंभ: </strong>
                {data.haldiEvent}
              </p>
            )}
            {data.showReception && data.receptionEvent.trim() && (
              <p>
                <strong style={{ color: eventsSt.color || primary }}>स्वागत समारंभ: </strong>
                {data.receptionEvent}
              </p>
            )}
          </div>
        )}

      {/* Hosts & Special Message */}
      {renderDraggable(
        'hosts',
        <div className="px-3 space-y-0.5">
          {data.showMessage && data.specialMessage.trim() && (
            <p
              className="italic leading-snug"
              style={{
                fontSize: `${Math.round(10 * hostsSt.fontScale)}px`,
                color: hostsSt.color || mutedText,
              }}
            >
              “{data.specialMessage}”
            </p>
          )}
          {data.hostsName.trim() && (
            <p
              className="font-bold"
              style={{
                fontSize: `${Math.round(11.6 * hostsSt.fontScale)}px`,
                color: hostsSt.color || primary,
              }}
            >
              निमंत्रक: {data.hostsName}
            </p>
          )}
        </div>
      )}
    </div>
  );

  // =========================================================================
  // LAYOUT 3: SPLIT-COLUMN (Iconic Left Velvet Panel + Right Ivory Parchment)
  // =========================================================================
  const renderSplitColumnLayout = () => (
    <div className="relative z-10 w-full h-full grid grid-cols-[204px_1fr]">
      {/* LEFT MAROON VELVET COLUMN (below golden Ganesh arch) */}
      <div
        className="flex flex-col justify-between px-4 text-center"
        style={{
          paddingTop: '290px',
          paddingBottom: '42px',
          color: '#FFF7E8',
          textShadow: '0 1px 3px rgba(0,0,0,0.45)',
        }}
      >
        <div className="space-y-1">
          <p
            className="font-bold leading-tight"
            style={{
              fontFamily: fontOption.headingFamily,
              fontSize: `${Math.round(22 * headerSt.fontScale)}px`,
              color: '#F6D478',
            }}
          >
            {data.cardHeading || 'शुभविवाह'}
          </p>
          <div className="h-px w-16 mx-auto bg-amber-300/60" />
        </div>

        {data.showPhoto && renderPhotoBlock(88)}

        {renderDraggable(
          'venue',
          <div
            className="px-2.5 py-2.5 rounded-lg space-y-1"
            style={{
              backgroundColor: 'rgba(246, 212, 120, 0.12)',
              border: '1px solid rgba(246, 212, 120, 0.45)',
            }}
          >
            <p
              className="font-bold"
              style={{
                fontSize: `${Math.round(11.5 * venueSt.fontScale)}px`,
                color: venueSt.color || '#F6D478',
              }}
            >
              विवाहस्थळ
            </p>
            <p
              className="font-bold leading-snug"
              style={{
                fontSize: `${Math.round(11.2 * venueSt.fontScale)}px`,
                color: venueSt.color || '#FFFFFF',
              }}
            >
              {data.venueName}
            </p>
            <p
              className="leading-snug"
              style={{
                fontSize: `${Math.round(9.8 * venueSt.fontScale)}px`,
                color: venueSt.color || '#F3D6C8',
              }}
            >
              {data.venueAddress}
            </p>
          </div>
        )}

        {(data.showHaldi || data.showReception) &&
          renderDraggable(
            'events',
            <div
              className="space-y-1.5 px-1.5"
              style={{
                fontSize: `${Math.round(9.6 * eventsSt.fontScale)}px`,
                color: eventsSt.color || '#F6E6D4',
              }}
            >
              {data.showHaldi && data.haldiEvent.trim() && (
                <div>
                  <p className="font-bold" style={{ color: eventsSt.color || '#F6D478' }}>
                    हळदी समारंभ
                  </p>
                  <p className="leading-snug">{data.haldiEvent}</p>
                </div>
              )}
              {data.showReception && data.receptionEvent.trim() && (
                <div>
                  <p className="font-bold" style={{ color: eventsSt.color || '#F6D478' }}>
                    स्वागत समारंभ
                  </p>
                  <p className="leading-snug">{data.receptionEvent}</p>
                </div>
              )}
            </div>
          )}
      </div>

      {/* RIGHT WARM IVORY PARCHMENT COLUMN */}
      <div
        className="flex flex-col justify-between px-7"
        style={{
          paddingTop: '92px',
          paddingBottom: '44px',
        }}
      >
        {renderDraggable(
          'header',
          <div className="space-y-1">
            {data.headerMantra.trim() && (
              <p
                className="font-bold"
                style={{
                  fontSize: `${Math.round(13.5 * headerSt.fontScale)}px`,
                  color: headerSt.color || primary,
                }}
              >
                {data.headerMantra}
              </p>
            )}
            <p className="text-[10.5px] font-medium" style={{ color: mutedText }}>
              सस्नेह निमंत्रण · मंगल परिणय
            </p>
          </div>
        )}

        {renderDraggable(
          'couple',
          <div className="space-y-2 py-1">
            <div className="space-y-0.5">
              <p
                className="font-bold leading-tight"
                style={{
                  fontFamily: fontOption.headingFamily,
                  fontSize: `${Math.round(25 * coupleSt.fontScale)}px`,
                  color: coupleSt.color || primary,
                }}
              >
                {data.groomName}
              </p>
              <p
                className="leading-snug"
                style={{
                  fontSize: `${Math.round(10.5 * parentsSt.fontScale)}px`,
                  color: parentsSt.color || mutedText,
                }}
              >
                {data.groomFather} व {data.groomMother} यांचे सुपुत्र
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 py-0.5">
              <span className="h-px w-10" style={{ backgroundColor: accent }} />
              <span className="font-bold text-lg" style={{ color: accent }}>
                卐
              </span>
              <span className="h-px w-10" style={{ backgroundColor: accent }} />
            </div>

            <div className="space-y-0.5">
              <p
                className="font-bold leading-tight"
                style={{
                  fontFamily: fontOption.headingFamily,
                  fontSize: `${Math.round(25 * coupleSt.fontScale)}px`,
                  color: coupleSt.color || primary,
                }}
              >
                {data.brideName}
              </p>
              <p
                className="leading-snug"
                style={{
                  fontSize: `${Math.round(10.5 * parentsSt.fontScale)}px`,
                  color: parentsSt.color || mutedText,
                }}
              >
                {data.brideFather} व {data.brideMother} यांची कन्या
              </p>
            </div>
          </div>
        )}

        {renderDraggable(
          'datetime',
          <div
            className="px-3 py-2.5 rounded-xl space-y-1"
            style={{
              backgroundColor: template.surfaceTint,
              borderTop: `1.5px solid ${accent}`,
              borderBottom: `1.5px solid ${accent}`,
            }}
          >
            <p className="text-[10.5px] font-bold" style={{ color: accent }}>
              शुभविवाह मुहूर्त
            </p>
            <p
              className="font-bold"
              style={{
                fontSize: `${Math.round(14 * datetimeSt.fontScale)}px`,
                color: datetimeSt.color || primary,
              }}
            >
              {data.weddingDate}
            </p>
            <p
              className="font-semibold"
              style={{
                fontSize: `${Math.round(11.5 * datetimeSt.fontScale)}px`,
                color: datetimeSt.color || baseText,
              }}
            >
              {data.weddingTime}
            </p>
          </div>
        )}

        {renderDraggable(
          'hosts',
          <div className="space-y-1.5">
            {data.showMessage && data.specialMessage.trim() && (
              <p
                className="italic leading-snug"
                style={{
                  fontSize: `${Math.round(10.2 * hostsSt.fontScale)}px`,
                  color: hostsSt.color || mutedText,
                }}
              >
                “{data.specialMessage}”
              </p>
            )}
            {data.hostsName.trim() && (
              <p
                className="font-bold pt-1"
                style={{
                  fontSize: `${Math.round(11.8 * hostsSt.fontScale)}px`,
                  color: hostsSt.color || primary,
                }}
              >
                निमंत्रक: {data.hostsName}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );

  // =========================================================================
  // LAYOUT 4: RIGHT-FOCUS (Marigold Top + Seated Ganesh Bottom-Left)
  // =========================================================================
  const renderRightFocusLayout = () => (
    <div
      className="relative z-10 w-full h-full flex flex-col justify-between"
      style={{
        paddingTop: `${template.contentTopPx ?? 146}px`,
        paddingBottom: `${template.contentBottomPx ?? 28}px`,
      }}
    >
      {/* Top full-width section below marigold toran */}
      <div className="px-10 space-y-2.5">
        {renderDraggable(
          'header',
          <div className="space-y-0.5">
            {data.headerMantra.trim() && (
              <p
                className="font-bold"
                style={{
                  fontSize: `${Math.round(12.5 * headerSt.fontScale)}px`,
                  color: headerSt.color || accent,
                }}
              >
                {data.headerMantra}
              </p>
            )}
            {renderOrnamentalBanner(
              data.cardHeading || 'शुभविवाह सोहळा',
              headerSt.color || primary,
              Math.round(22 * headerSt.fontScale)
            )}
          </div>
        )}

        {renderDraggable(
          'couple',
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <p
              className="font-bold leading-tight text-center"
              style={{
                fontFamily: fontOption.headingFamily,
                fontSize: `${Math.round(24 * coupleSt.fontScale)}px`,
                color: coupleSt.color || primary,
              }}
            >
              {data.brideName}
            </p>
            <span className="font-bold text-xl" style={{ color: accent }}>
              卐
            </span>
            <p
              className="font-bold leading-tight text-center"
              style={{
                fontFamily: fontOption.headingFamily,
                fontSize: `${Math.round(24 * coupleSt.fontScale)}px`,
                color: coupleSt.color || primary,
              }}
            >
              {data.groomName}
            </p>
          </div>
        )}

        {renderDraggable(
          'parents',
          <div
            className="grid grid-cols-2 gap-4"
            style={{
              fontSize: `${Math.round(10.6 * parentsSt.fontScale)}px`,
              color: parentsSt.color || baseText,
            }}
          >
            <div className="text-center">
              <p className="font-semibold">{data.brideFather}</p>
              <p style={{ color: parentsSt.color || mutedText }}>व {data.brideMother} यांची कन्या</p>
            </div>
            <div className="text-center">
              <p className="font-semibold">{data.groomFather}</p>
              <p style={{ color: parentsSt.color || mutedText }}>व {data.groomMother} यांचे सुपुत्र</p>
            </div>
          </div>
        )}

        {renderDraggable(
          'datetime',
          <div
            className="px-4 py-1.5 rounded-xl inline-block"
            style={{
              backgroundColor: template.surfaceTint,
              border: `1px solid ${accent}55`,
            }}
          >
            <p
              className="font-bold"
              style={{
                fontSize: `${Math.round(13.5 * datetimeSt.fontScale)}px`,
                color: datetimeSt.color || primary,
              }}
            >
              {data.weddingDate} · {data.weddingTime}
            </p>
          </div>
        )}
      </div>

      {/* Lower right panel — keeps seated Shree Ganesh on bottom-left 100% unobstructed */}
      <div className="pl-[248px] pr-8 space-y-2.5 pb-3">
        {data.showPhoto && renderPhotoBlock(86)}

        {renderDraggable(
          'venue',
          <div
            className="p-2.5 rounded-xl space-y-0.5"
            style={{
              backgroundColor: 'rgba(181, 29, 18, 0.06)',
              border: `1px solid ${accent}55`,
            }}
          >
            <p
              className="font-bold"
              style={{
                fontSize: `${Math.round(12.2 * venueSt.fontScale)}px`,
                color: venueSt.color || primary,
              }}
            >
              विवाहस्थळ: {data.venueName}
            </p>
            <p
              className="leading-snug"
              style={{
                fontSize: `${Math.round(10.5 * venueSt.fontScale)}px`,
                color: venueSt.color || mutedText,
              }}
            >
              {data.venueAddress}
            </p>
          </div>
        )}

        {(data.showHaldi || data.showReception) &&
          renderDraggable(
            'events',
            <div
              className="space-y-1 px-1"
              style={{
                fontSize: `${Math.round(10.2 * eventsSt.fontScale)}px`,
                color: eventsSt.color || baseText,
              }}
            >
              {data.showHaldi && data.haldiEvent.trim() && (
                <p>
                  <strong style={{ color: eventsSt.color || primary }}>हळदी समारंभ: </strong>
                  {data.haldiEvent}
                </p>
              )}
              {data.showReception && data.receptionEvent.trim() && (
                <p>
                  <strong style={{ color: eventsSt.color || primary }}>स्वागत समारंभ: </strong>
                  {data.receptionEvent}
                </p>
              )}
            </div>
          )}

        {renderDraggable(
          'hosts',
          <div className="space-y-1 px-1">
            {data.showMessage && data.specialMessage.trim() && (
              <p
                className="italic leading-snug"
                style={{
                  fontSize: `${Math.round(9.8 * hostsSt.fontScale)}px`,
                  color: hostsSt.color || mutedText,
                }}
              >
                “{data.specialMessage}”
              </p>
            )}
            {data.hostsName.trim() && (
              <p
                className="font-bold"
                style={{
                  fontSize: `${Math.round(11.4 * hostsSt.fontScale)}px`,
                  color: hostsSt.color || primary,
                }}
              >
                निमंत्रक: {data.hostsName}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );

  // =========================================================================
  // LAYOUT 5: LEFT-WAVE (Royal Navy & Saffron Paisley Wave Left + Clean Right)
  // =========================================================================
  const renderLeftWaveLayout = () => (
    <div
      className="relative z-10 w-full h-full flex flex-col justify-between pl-[232px] pr-8"
      style={{
        paddingTop: `${template.contentTopPx ?? 48}px`,
        paddingBottom: `${template.contentBottomPx ?? 36}px`,
      }}
    >
      {renderDraggable(
        'header',
        <div className="space-y-0.5">
          {data.headerMantra.trim() && (
            <p
              className="font-bold"
              style={{
                fontSize: `${Math.round(12 * headerSt.fontScale)}px`,
                color: headerSt.color || accent,
              }}
            >
              {data.headerMantra}
            </p>
          )}
          <h2
            className="font-bold leading-snug"
            style={{
              fontFamily: fontOption.headingFamily,
              fontSize: `${Math.round(22 * headerSt.fontScale)}px`,
              color: headerSt.color || primary,
            }}
          >
            {data.cardHeading}
          </h2>
        </div>
      )}

      {data.showPhoto && renderPhotoBlock(86)}

      {renderDraggable(
        'couple',
        <div className="space-y-1.5">
          <div>
            <p
              className="font-bold leading-tight"
              style={{
                fontFamily: fontOption.headingFamily,
                fontSize: `${Math.round(23 * coupleSt.fontScale)}px`,
                color: coupleSt.color || primary,
              }}
            >
              {data.brideName}
            </p>
            <p
              className="leading-snug"
              style={{
                fontSize: `${Math.round(10 * parentsSt.fontScale)}px`,
                color: parentsSt.color || mutedText,
              }}
            >
              {data.brideFather} व {data.brideMother} यांची कन्या
            </p>
          </div>
          <div className="flex items-center justify-center gap-2">
            <span className="h-px w-8" style={{ backgroundColor: accent }} />
            <span className="font-bold text-base" style={{ color: accent }}>
              卐
            </span>
            <span className="h-px w-8" style={{ backgroundColor: accent }} />
          </div>
          <div>
            <p
              className="font-bold leading-tight"
              style={{
                fontFamily: fontOption.headingFamily,
                fontSize: `${Math.round(23 * coupleSt.fontScale)}px`,
                color: coupleSt.color || primary,
              }}
            >
              {data.groomName}
            </p>
            <p
              className="leading-snug"
              style={{
                fontSize: `${Math.round(10 * parentsSt.fontScale)}px`,
                color: parentsSt.color || mutedText,
              }}
            >
              {data.groomFather} व {data.groomMother} यांचे सुपुत्र
            </p>
          </div>
        </div>
      )}

      {renderDraggable(
        'datetime',
        <div
          className="px-3 py-2 rounded-xl space-y-0.5"
          style={{
            backgroundColor: template.surfaceTint,
            borderTop: `1.5px solid ${accent}`,
            borderBottom: `1.5px solid ${accent}`,
          }}
        >
          <p
            className="font-bold"
            style={{
              fontSize: `${Math.round(13.2 * datetimeSt.fontScale)}px`,
              color: datetimeSt.color || primary,
            }}
          >
            {data.weddingDate}
          </p>
          <p
            className="font-semibold"
            style={{
              fontSize: `${Math.round(11 * datetimeSt.fontScale)}px`,
              color: datetimeSt.color || baseText,
            }}
          >
            मुहूर्त: {data.weddingTime}
          </p>
        </div>
      )}

      {renderDraggable(
        'venue',
        <div className="space-y-0.5">
          <p
            className="font-bold"
            style={{
              fontSize: `${Math.round(12.2 * venueSt.fontScale)}px`,
              color: venueSt.color || primary,
            }}
          >
            विवाहस्थळ: {data.venueName}
          </p>
          <p
            className="leading-snug"
            style={{
              fontSize: `${Math.round(10.5 * venueSt.fontScale)}px`,
              color: venueSt.color || mutedText,
            }}
          >
            {data.venueAddress}
          </p>
        </div>
      )}

      {(data.showHaldi || data.showReception) &&
        renderDraggable(
          'events',
          <div
            className="px-2.5 py-1.5 rounded-lg space-y-0.5"
            style={{
              backgroundColor: template.surfaceTint,
              fontSize: `${Math.round(9.8 * eventsSt.fontScale)}px`,
              color: eventsSt.color || baseText,
            }}
          >
            {data.showHaldi && data.haldiEvent.trim() && (
              <p>
                <strong style={{ color: eventsSt.color || primary }}>हळद: </strong>
                {data.haldiEvent}
              </p>
            )}
            {data.showReception && data.receptionEvent.trim() && (
              <p>
                <strong style={{ color: eventsSt.color || primary }}>स्वागत: </strong>
                {data.receptionEvent}
              </p>
            )}
          </div>
        )}

      {renderDraggable(
        'hosts',
        <div className="space-y-0.5">
          {data.showMessage && data.specialMessage.trim() && (
            <p
              className="italic leading-snug"
              style={{
                fontSize: `${Math.round(9.8 * hostsSt.fontScale)}px`,
                color: hostsSt.color || mutedText,
              }}
            >
              “{data.specialMessage}”
            </p>
          )}
          {data.hostsName.trim() && (
            <p
              className="font-bold"
              style={{
                fontSize: `${Math.round(11.4 * hostsSt.fontScale)}px`,
                color: hostsSt.color || primary,
              }}
            >
              निमंत्रक: {data.hostsName}
            </p>
          )}
        </div>
      )}
    </div>
  );

  // =========================================================================
  // LAYOUT 6: CLASSIC-CENTER (Kept Classic Paithani & Kumkum Arch Templates)
  // =========================================================================
  const renderClassicCenterLayout = () => (
    <div
      className="relative z-10 w-full h-full flex flex-col justify-between px-12 pb-11"
      style={{ paddingTop: template.artworkStyle === 'traditional' ? '86px' : '68px' }}
    >
      {renderDraggable(
        'header',
        <div className="space-y-1 px-2 py-0.5">
          {data.headerMantra.trim() && (
            <p
              className="font-bold tracking-wide"
              style={{
                fontSize: `${Math.round(13.5 * headerSt.fontScale)}px`,
                color: headerSt.color || accent,
              }}
            >
              {data.headerMantra}
            </p>
          )}
          {data.cardHeading.trim() && (
            <h2
              className="font-bold leading-snug"
              style={{
                fontFamily: fontOption.headingFamily,
                fontSize: `${Math.round(23 * headerSt.fontScale)}px`,
                color: headerSt.color || primary,
              }}
            >
              {data.cardHeading}
            </h2>
          )}
        </div>
      )}

      {data.showPhoto && renderPhotoBlock(108)}

      {renderDraggable(
        'couple',
        <div className="px-2 py-1 space-y-1">
          <p
            className="font-bold leading-tight"
            style={{
              fontFamily: fontOption.headingFamily,
              fontSize: `${Math.round(27 * coupleSt.fontScale)}px`,
              color: coupleSt.color || primary,
            }}
          >
            {data.brideName || 'वधूचे नाव'}
          </p>
          <div className="flex items-center justify-center gap-2.5 my-0.5">
            <span className="h-px w-10 inline-block" style={{ backgroundColor: accent, opacity: 0.7 }} />
            <span
              className="font-bold italic"
              style={{
                fontSize: `${Math.round(14 * coupleSt.fontScale)}px`,
                color: coupleSt.color || accent,
              }}
            >
              卐 शुभविवाह 卐
            </span>
            <span className="h-px w-10 inline-block" style={{ backgroundColor: accent, opacity: 0.7 }} />
          </div>
          <p
            className="font-bold leading-tight"
            style={{
              fontFamily: fontOption.headingFamily,
              fontSize: `${Math.round(27 * coupleSt.fontScale)}px`,
              color: coupleSt.color || primary,
            }}
          >
            {data.groomName || 'वराचे नाव'}
          </p>
        </div>
      )}

      {renderDraggable(
        'parents',
        <div
          className="grid grid-cols-2 gap-3 px-3 py-2 rounded-lg"
          style={{
            backgroundColor: template.surfaceTint,
            border: `1px solid ${accent}33`,
            fontSize: `${Math.round(11 * parentsSt.fontScale)}px`,
            color: parentsSt.color || baseText,
          }}
        >
          <div className="space-y-0.5">
            <p className="font-bold" style={{ color: parentsSt.color || primary }}>
              वधू पक्ष (कन्या)
            </p>
            <p className="leading-snug">{data.brideFather}</p>
            <p className="leading-snug" style={{ color: parentsSt.color || mutedText }}>
              व {data.brideMother}
            </p>
          </div>
          <div className="space-y-0.5 pl-2" style={{ borderLeft: `1px solid ${accent}44` }}>
            <p className="font-bold" style={{ color: parentsSt.color || primary }}>
              वर पक्ष (सुपुत्र)
            </p>
            <p className="leading-snug">{data.groomFather}</p>
            <p className="leading-snug" style={{ color: parentsSt.color || mutedText }}>
              व {data.groomMother}
            </p>
          </div>
        </div>
      )}

      {renderDraggable(
        'datetime',
        <div
          className="px-3 py-2 rounded-lg space-y-0.5"
          style={{
            borderTop: `1px solid ${accent}66`,
            borderBottom: `1px solid ${accent}66`,
          }}
        >
          <p
            className="font-bold"
            style={{
              fontSize: `${Math.round(14.5 * datetimeSt.fontScale)}px`,
              color: datetimeSt.color || primary,
            }}
          >
            {data.weddingDate}
          </p>
          <p
            className="font-semibold"
            style={{
              fontSize: `${Math.round(12 * datetimeSt.fontScale)}px`,
              color: datetimeSt.color || baseText,
            }}
          >
            मुहूर्त: {data.weddingTime}
          </p>
        </div>
      )}

      {renderDraggable(
        'venue',
        <div className="px-2 space-y-0.5">
          <p
            className="font-bold"
            style={{
              fontSize: `${Math.round(13 * venueSt.fontScale)}px`,
              color: venueSt.color || primary,
            }}
          >
            विवाहस्थळ: {data.venueName}
          </p>
          <p
            className="leading-snug"
            style={{
              fontSize: `${Math.round(11.2 * venueSt.fontScale)}px`,
              color: venueSt.color || mutedText,
            }}
          >
            {data.venueAddress}
          </p>
        </div>
      )}

      {(data.showHaldi || data.showReception) &&
        renderDraggable(
          'events',
          <div
            className="px-3 py-1.5 rounded-lg space-y-0.5"
            style={{
              backgroundColor: template.surfaceTint,
              fontSize: `${Math.round(10.8 * eventsSt.fontScale)}px`,
              color: eventsSt.color || baseText,
            }}
          >
            {data.showHaldi && data.haldiEvent.trim() && (
              <p>
                <strong style={{ color: eventsSt.color || primary }}>हळदी समारंभ: </strong>
                {data.haldiEvent}
              </p>
            )}
            {data.showReception && data.receptionEvent.trim() && (
              <p>
                <strong style={{ color: eventsSt.color || primary }}>स्वागत समारंभ: </strong>
                {data.receptionEvent}
              </p>
            )}
          </div>
        )}

      {renderDraggable(
        'hosts',
        <div className="px-2 space-y-0.5">
          {data.showMessage && data.specialMessage.trim() && (
            <p
              className="leading-snug italic"
              style={{
                fontSize: `${Math.round(10.5 * hostsSt.fontScale)}px`,
                color: hostsSt.color || mutedText,
              }}
            >
              “{data.specialMessage}”
            </p>
          )}
          {data.hostsName.trim() && (
            <p
              className="font-bold pt-0.5"
              style={{
                fontSize: `${Math.round(11.8 * hostsSt.fontScale)}px`,
                color: hostsSt.color || primary,
              }}
            >
              निमंत्रक: {data.hostsName}
            </p>
          )}
        </div>
      )}
    </div>
  );

  const renderActiveLayout = () => {
    switch (template.layoutMode) {
      case 'scene-bottom':
        return renderSceneBottomLayout();
      case 'side-by-side':
        return renderSideBySideLayout();
      case 'split-column':
        return renderSplitColumnLayout();
      case 'right-focus':
        return renderRightFocusLayout();
      case 'left-wave':
        return renderLeftWaveLayout();
      case 'classic-center':
      default:
        return renderClassicCenterLayout();
    }
  };

  return (
    <div
      ref={outerRef}
      className="relative w-full overflow-hidden rounded-xl shadow-md select-none"
      style={{ aspectRatio: `${CARD_STAGE_W} / ${CARD_STAGE_H}` }}
      onClick={() => interactive && onSelectBlock?.(null)}
    >
      {/* Scaled Logical Stage (always 540x756 internally for crisp WYSIWYG + 3x HD export) */}
      <div
        ref={exportStageRef}
        style={{
          width: `${CARD_STAGE_W}px`,
          height: `${CARD_STAGE_H}px`,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          fontFamily: fontOption.cssFamily,
          color: baseText,
        }}
        className="relative overflow-hidden"
      >
        <TemplateArtwork
          template={template}
          bgOverride={data.customBgColor}
          accentOverride={data.customAccentColor}
          priority={priority || interactive}
        />

        {/* Center alignment guide while dragging */}
        {interactive && snapCenter && (
          <div
            data-export-ignore="true"
            className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-px bg-amber-400/90 z-30"
          />
        )}

        {renderActiveLayout()}
      </div>
    </div>
  );
};
