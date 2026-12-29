import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  Check,
  Maximize2,
  RefreshCw,
  RotateCw,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { Lang } from '../../data/catalog';
import type { QuadCorners } from '../../utils/documentScannerCV';
import {
  computeLoupeImageMetrics,
  computeLoupePlacement,
  CORNER_LABELS,
  findNearestCorner,
  type QuadCornerKey,
  type StageRect,
} from '../../utils/quadLoupe';

type CornerKey = QuadCornerKey;

const CORNER_META: { key: CornerKey; label: string }[] = [
  { key: 'topLeft', label: 'TL' },
  { key: 'topRight', label: 'TR' },
  { key: 'bottomRight', label: 'BR' },
  { key: 'bottomLeft', label: 'BL' },
];

interface CornerMagnifierLoupeProps {
  imageUrl: string;
  corners: QuadCorners;
  activeCorner: CornerKey;
  stageRect: StageRect;
  zoomFactor?: number;
  loupeSize?: number;
  isDragging?: boolean;
  strokeColor?: string;
}

/**
 * Floating viewport-portal magnifier loupe rendered whenever the pointer hovers
 * over or drags one of the four crop corners.
 */
const CornerMagnifierLoupe: React.FC<CornerMagnifierLoupeProps> = ({
  imageUrl,
  corners,
  activeCorner,
  stageRect,
  zoomFactor = 3,
  loupeSize = 136,
  isDragging = false,
  strokeColor = '#38bdf8',
}) => {
  if (typeof document === 'undefined' || stageRect.width <= 0 || stageRect.height <= 0) {
    return null;
  }

  const pt = corners[activeCorner];
  const anchorX = stageRect.left + pt.x * stageRect.width;
  const anchorY = stageRect.top + pt.y * stageRect.height;

  const placement = computeLoupePlacement(
    anchorX,
    anchorY,
    loupeSize,
    { width: window.innerWidth, height: window.innerHeight },
    { gap: 26, margin: 12, preferOppositeOf: activeCorner }
  );

  const metrics = computeLoupeImageMetrics(
    pt.x,
    pt.y,
    stageRect.width,
    stageRect.height,
    loupeSize,
    zoomFactor
  );

  const pTL = `${(corners.topLeft.x * 100).toFixed(2)},${(corners.topLeft.y * 100).toFixed(2)}`;
  const pTR = `${(corners.topRight.x * 100).toFixed(2)},${(corners.topRight.y * 100).toFixed(2)}`;
  const pBR = `${(corners.bottomRight.x * 100).toFixed(2)},${(corners.bottomRight.y * 100).toFixed(2)}`;
  const pBL = `${(corners.bottomLeft.x * 100).toFixed(2)},${(corners.bottomLeft.y * 100).toFixed(2)}`;
  const maskPath = `M 0 0 H 100 V 100 H 0 Z M ${pTL} L ${pTR} L ${pBR} L ${pBL} Z`;

  const ringClass = isDragging
    ? 'border-[#E0A314] shadow-[0_12px_32px_rgba(6,26,64,0.52),0_0_0_2px_rgba(255,255,255,0.95)]'
    : 'border-[#0A3282] shadow-[0_12px_32px_rgba(6,26,64,0.45),0_0_0_2px_rgba(255,255,255,0.95)]';

  const badgeClass = isDragging
    ? 'bg-[#E0A314] text-[#061A40]'
    : 'bg-[#0A3282] text-[#EEF4FF]';

  const crosshairColor = isDragging ? '#FBBF24' : '#38BDF8';

  return createPortal(
    <div
      data-testid="corner-magnifier-loupe"
      data-corner={activeCorner}
      data-mode={isDragging ? 'drag' : 'hover'}
      aria-hidden="true"
      className="fixed z-[70] pointer-events-none select-none flex flex-col items-center gap-1.5"
      style={{ left: `${placement.left}px`, top: `${placement.top}px` }}
    >
      <div
        className={`relative rounded-full border-[3px] overflow-hidden bg-slate-950 ${ringClass}`}
        style={{ width: `${loupeSize}px`, height: `${loupeSize}px` }}
      >
        <img
          src={imageUrl}
          alt=""
          draggable={false}
          className="absolute max-w-none max-h-none pointer-events-none select-none"
          style={{
            width: `${metrics.width}px`,
            height: `${metrics.height}px`,
            left: `${metrics.left}px`,
            top: `${metrics.top}px`,
          }}
        />

        {/* Zoomed quad boundary overlay aligned pixel-for-pixel with the image */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute pointer-events-none"
          style={{
            width: `${metrics.width}px`,
            height: `${metrics.height}px`,
            left: `${metrics.left}px`,
            top: `${metrics.top}px`,
          }}
        >
          <path d={maskPath} fill="rgba(10, 25, 49, 0.42)" fillRule="evenodd" />
          <polygon
            points={`${pTL} ${pTR} ${pBR} ${pBL}`}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* Precision center crosshair with open inner aperture */}
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <line x1="50" y1="0" x2="50" y2="42" stroke="rgba(15,23,42,0.75)" strokeWidth="2.4" />
          <line x1="50" y1="58" x2="50" y2="100" stroke="rgba(15,23,42,0.75)" strokeWidth="2.4" />
          <line x1="0" y1="50" x2="42" y2="50" stroke="rgba(15,23,42,0.75)" strokeWidth="2.4" />
          <line x1="58" y1="50" x2="100" y2="50" stroke="rgba(15,23,42,0.75)" strokeWidth="2.4" />

          <line x1="50" y1="0" x2="50" y2="42" stroke={crosshairColor} strokeWidth="1.2" />
          <line x1="50" y1="58" x2="50" y2="100" stroke={crosshairColor} strokeWidth="1.2" />
          <line x1="0" y1="50" x2="42" y2="50" stroke={crosshairColor} strokeWidth="1.2" />
          <line x1="58" y1="50" x2="100" y2="50" stroke={crosshairColor} strokeWidth="1.2" />

          <circle
            cx="50"
            cy="50"
            r="6.5"
            fill="none"
            stroke="rgba(255,255,255,0.9)"
            strokeWidth="1.2"
          />
          <circle cx="50" cy="50" r="1.4" fill={crosshairColor} />
        </svg>
      </div>

      <span
        className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold shadow-md border border-white/80 leading-tight ${badgeClass}`}
      >
        {CORNER_LABELS[activeCorner]} · {zoomFactor.toFixed(1).replace(/\.0$/, '')}×
      </span>
    </div>,
    document.body
  );
};

export interface InteractiveBoundaryPreviewProps {
  imageUrl: string;
  corners: QuadCorners;
  confidence?: number;
  onChangeCorners: (corners: QuadCorners) => void;
  onCommitCorners?: (corners: QuadCorners) => void;
  maxHeightClass?: string;
}

/**
 * Inline live 4-corner boundary visualizer & direct drag editor.
 * Shows the original document image with the detected quad polygon and draggable TL/TR/BR/BL handles.
 */
export const InteractiveBoundaryPreview: React.FC<InteractiveBoundaryPreviewProps> = ({
  imageUrl,
  corners,
  confidence,
  onChangeCorners,
  onCommitCorners,
  maxHeightClass = 'max-h-64',
}) => {
  const [dragging, setDragging] = useState<CornerKey | null>(null);
  const [hoveredCorner, setHoveredCorner] = useState<CornerKey | null>(null);
  const [stageRect, setStageRect] = useState<StageRect | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const latestCornersRef = useRef<QuadCorners>(corners);
  latestCornersRef.current = corners;

  const activeCorner = dragging ?? hoveredCorner;

  const syncStageRect = useCallback(() => {
    const el = stageRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return null;
    const next: StageRect = { left: r.left, top: r.top, width: r.width, height: r.height };
    setStageRect(next);
    return next;
  }, []);

  useEffect(() => {
    if (!activeCorner) return;
    const refresh = () => {
      syncStageRect();
    };
    window.addEventListener('scroll', refresh, true);
    window.addEventListener('resize', refresh);
    return () => {
      window.removeEventListener('scroll', refresh, true);
      window.removeEventListener('resize', refresh);
    };
  }, [activeCorner, syncStageRect]);

  const clamp = (v: number) => Math.max(0.005, Math.min(0.995, v));

  const updateCorner = (clientX: number, clientY: number, key: CornerKey) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    setStageRect({ left: rect.left, top: rect.top, width: rect.width, height: rect.height });
    const nx = clamp((clientX - rect.left) / rect.width);
    const ny = clamp((clientY - rect.top) / rect.height);
    const next: QuadCorners = {
      ...latestCornersRef.current,
      [key]: { x: nx, y: ny },
    };
    latestCornersRef.current = next;
    onChangeCorners(next);
  };

  const handleStageHoverMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragging || e.pointerType === 'touch') return;
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nearest = findNearestCorner(e.clientX, e.clientY, latestCornersRef.current, rect, 44);
    if (nearest) {
      setHoveredCorner(nearest);
      setStageRect({ left: rect.left, top: rect.top, width: rect.width, height: rect.height });
    } else if (hoveredCorner) {
      setHoveredCorner(null);
    }
  };

  const pTL = `${(corners.topLeft.x * 100).toFixed(2)},${(corners.topLeft.y * 100).toFixed(2)}`;
  const pTR = `${(corners.topRight.x * 100).toFixed(2)},${(corners.topRight.y * 100).toFixed(2)}`;
  const pBR = `${(corners.bottomRight.x * 100).toFixed(2)},${(corners.bottomRight.y * 100).toFixed(2)}`;
  const pBL = `${(corners.bottomLeft.x * 100).toFixed(2)},${(corners.bottomLeft.y * 100).toFixed(2)}`;
  const maskPath = `M 0 0 H 100 V 100 H 0 Z M ${(corners.topLeft.x * 100).toFixed(2)} ${(corners.topLeft.y * 100).toFixed(2)} L ${(corners.topRight.x * 100).toFixed(2)} ${(corners.topRight.y * 100).toFixed(2)} L ${(corners.bottomRight.x * 100).toFixed(2)} ${(corners.bottomRight.y * 100).toFixed(2)} L ${(corners.bottomLeft.x * 100).toFixed(2)} ${(corners.bottomLeft.y * 100).toFixed(2)} Z`;

  const strokeColor =
    confidence !== undefined && confidence < 66 ? '#f59e0b' : '#E0A314';

  return (
    <div
      className="relative flex items-center justify-center w-full"
      onPointerMove={(e) => {
        if (!dragging) return;
        e.preventDefault();
        updateCorner(e.clientX, e.clientY, dragging);
      }}
      onPointerUp={(e) => {
        if (!dragging) return;
        setDragging(null);
        if (e.pointerType === 'touch') setHoveredCorner(null);
        onCommitCorners?.(latestCornersRef.current);
      }}
      onPointerCancel={() => {
        if (!dragging) return;
        setDragging(null);
        setHoveredCorner(null);
        onCommitCorners?.(latestCornersRef.current);
      }}
    >
      <div
        ref={stageRef}
        className="relative inline-block select-none touch-none"
        onPointerMove={handleStageHoverMove}
        onPointerLeave={() => {
          if (!dragging) setHoveredCorner(null);
        }}
      >
        <img
          src={imageUrl}
          alt="Original document with detected 4-corner boundary"
          draggable={false}
          className={`block ${maxHeightClass} w-auto max-w-full rounded-lg pointer-events-none select-none`}
        />

        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none rounded-lg"
        >
          <path d={maskPath} fill="rgba(28, 28, 28, 0.45)" fillRule="evenodd" />
          <polygon
            points={`${pTL} ${pTR} ${pBR} ${pBL}`}
            fill="rgba(235, 127, 175, 0.12)"
            stroke={strokeColor}
            strokeWidth="2.2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {CORNER_META.map(({ key, label }) => {
          const pt = corners[key];
          const isDragging = dragging === key;
          const isActive = activeCorner === key;
          return (
            <div
              key={key}
              data-corner-handle={key}
              onPointerEnter={(e) => {
                if (dragging || e.pointerType === 'touch') return;
                syncStageRect();
                setHoveredCorner(key);
              }}
                  onPointerLeave={(e) => {
                    if (dragging) return;
                    const nextTarget = e.relatedTarget as Node | null;
                    if (nextTarget && stageRef.current?.contains(nextTarget)) return;
                    setHoveredCorner((prev) => (prev === key ? null : prev));
                  }}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                syncStageRect();
                setHoveredCorner(key);
                setDragging(key);
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full border-2 border-white flex items-center justify-center text-[9px] font-mono font-bold cursor-grab active:cursor-grabbing shadow-md transition-transform ${
                isDragging
                  ? 'bg-[#E0A314] text-[#061A40] scale-125 z-20'
                  : isActive
                    ? 'bg-[#0D47A1] text-[#EEF4FF] scale-115 ring-2 ring-[#E0A314]/80 z-20'
                    : 'bg-[#0A3282] text-[#EEF4FF] hover:scale-110 z-10'
              }`}
              style={{ left: `${pt.x * 100}%`, top: `${pt.y * 100}%` }}
              title={label}
            >
              {label}
            </div>
          );
        })}
      </div>

      {activeCorner && stageRect && (
        <CornerMagnifierLoupe
          imageUrl={imageUrl}
          corners={corners}
          activeCorner={activeCorner}
          stageRect={stageRect}
          zoomFactor={3}
          loupeSize={132}
          isDragging={dragging === activeCorner}
          strokeColor={strokeColor}
        />
      )}
    </div>
  );
};

interface QuadCropModalProps {
  lang: Lang;
  imageUrl: string;
  initialCorners: QuadCorners;
  autoCorners: QuadCorners;
  initialRotation: 0 | 90 | 180 | 270;
  sideLabel: string;
  onCancel: () => void;
  onApply: (corners: QuadCorners, rotation: 0 | 90 | 180 | 270) => void;
}

export const QuadCropModal: React.FC<QuadCropModalProps> = ({
  lang,
  imageUrl,
  initialCorners,
  autoCorners,
  initialRotation,
  sideLabel,
  onCancel,
  onApply,
}) => {
  const [corners, setCorners] = useState<QuadCorners>(initialCorners);
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(initialRotation);
  const [zoom, setZoom] = useState<number>(1);
  const [dragging, setDragging] = useState<CornerKey | null>(null);
  const [hoveredCorner, setHoveredCorner] = useState<CornerKey | null>(null);
  const [stageRect, setStageRect] = useState<StageRect | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const activeCorner = dragging ?? hoveredCorner;

  const syncStageRect = useCallback(() => {
    const el = stageRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return null;
    const next: StageRect = { left: r.left, top: r.top, width: r.width, height: r.height };
    setStageRect(next);
    return next;
  }, []);

  useEffect(() => {
    if (!activeCorner) return;
    const refresh = () => {
      syncStageRect();
    };
    window.addEventListener('scroll', refresh, true);
    window.addEventListener('resize', refresh);
    return () => {
      window.removeEventListener('scroll', refresh, true);
      window.removeEventListener('resize', refresh);
    };
  }, [activeCorner, syncStageRect]);

  useEffect(() => {
    if (activeCorner) syncStageRect();
  }, [zoom, activeCorner, syncStageRect]);

  const clamp = (v: number) => Math.max(0.005, Math.min(0.995, v));

  const updateCornerFromPointer = (clientX: number, clientY: number, key: CornerKey) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    setStageRect({ left: rect.left, top: rect.top, width: rect.width, height: rect.height });
    const nx = clamp((clientX - rect.left) / rect.width);
    const ny = clamp((clientY - rect.top) / rect.height);
    setCorners((prev) => ({
      ...prev,
      [key]: { x: nx, y: ny },
    }));
  };

  const handleStageHoverMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragging || e.pointerType === 'touch') return;
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nearest = findNearestCorner(e.clientX, e.clientY, corners, rect, 48);
    if (nearest) {
      setHoveredCorner(nearest);
      setStageRect({ left: rect.left, top: rect.top, width: rect.width, height: rect.height });
    } else if (hoveredCorner) {
      setHoveredCorner(null);
    }
  };

  const handlePointerDown = (key: CornerKey) => (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    syncStageRect();
    setHoveredCorner(key);
    setDragging(key);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    e.preventDefault();
    updateCornerFromPointer(e.clientX, e.clientY, dragging);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    setDragging(null);
    if (e.pointerType === 'touch') setHoveredCorner(null);
  };

  const resetFullFrame = () => {
    setCorners({
      topLeft: { x: 0.02, y: 0.02 },
      topRight: { x: 0.98, y: 0.02 },
      bottomRight: { x: 0.98, y: 0.98 },
      bottomLeft: { x: 0.02, y: 0.98 },
    });
  };

  const rotateNext = () => {
    setRotation((prev) => (((prev + 90) % 360) as 0 | 90 | 180 | 270));
  };

  const pTL = `${(corners.topLeft.x * 100).toFixed(2)},${(corners.topLeft.y * 100).toFixed(2)}`;
  const pTR = `${(corners.topRight.x * 100).toFixed(2)},${(corners.topRight.y * 100).toFixed(2)}`;
  const pBR = `${(corners.bottomRight.x * 100).toFixed(2)},${(corners.bottomRight.y * 100).toFixed(2)}`;
  const pBL = `${(corners.bottomLeft.x * 100).toFixed(2)},${(corners.bottomLeft.y * 100).toFixed(2)}`;

  const maskPath = `M 0 0 H 100 V 100 H 0 Z M ${(corners.topLeft.x * 100).toFixed(2)} ${(corners.topLeft.y * 100).toFixed(2)} L ${(corners.topRight.x * 100).toFixed(2)} ${(corners.topRight.y * 100).toFixed(2)} L ${(corners.bottomRight.x * 100).toFixed(2)} ${(corners.bottomRight.y * 100).toFixed(2)} L ${(corners.bottomLeft.x * 100).toFixed(2)} ${(corners.bottomLeft.y * 100).toFixed(2)} Z`;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'mr' ? 'मॅन्युअल ४-कोपरे क्रॉप संपादक' : 'Manual 4-Corner Crop Editor'}
    >
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-950">
              {lang === 'mr' ? '४ कोपरे जोडून अचूक क्रॉप करा' : 'Manual 4-Corner Perspective Crop'} — {sideLabel}
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              {lang === 'mr'
                ? 'कोणत्याही कोपऱ्यावर (TL, TR, BR, BL) माउस नेताच ऑटो-झूम दिसेल — ओढून कडा अचूक बसवा.'
                : 'Hover any corner (TL, TR, BR, BL) for automatic zoom, then drag to align document edges.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="px-4 sm:px-6 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, +(z - 0.25).toFixed(2)))}
              disabled={zoom <= 1}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 disabled:opacity-40 whitespace-nowrap"
            >
              <ZoomOut className="w-3.5 h-3.5" />
              {lang === 'mr' ? 'झूम -' : 'Zoom -'}
            </button>
            <span className="text-xs font-mono font-semibold text-slate-700 px-1.5">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))}
              disabled={zoom >= 2.5}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 disabled:opacity-40 whitespace-nowrap"
            >
              <ZoomIn className="w-3.5 h-3.5" />
              {lang === 'mr' ? 'झूम +' : 'Zoom +'}
            </button>
            <button
              type="button"
              onClick={rotateNext}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 whitespace-nowrap"
            >
              <RotateCw className="w-3.5 h-3.5" />
              {lang === 'mr' ? `आउटपुट फिरवा (${rotation}°)` : `Output Rotate (${rotation}°)`}
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCorners(autoCorners)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {lang === 'mr' ? 'ऑटो कोपरे' : 'Auto Reset'}
            </button>
            <button
              type="button"
              onClick={resetFullFrame}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 whitespace-nowrap"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              {lang === 'mr' ? 'पूर्ण फोटो' : 'Full Frame'}
            </button>
          </div>
        </div>

        {/* Interactive Image + Quad Stage */}
        <div
          className="flex-1 overflow-auto bg-slate-900 p-4 sm:p-6 flex items-center justify-center min-h-[300px]"
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            setDragging(null);
            setHoveredCorner(null);
          }}
          onScroll={() => {
            if (activeCorner) syncStageRect();
          }}
        >
          <div
            ref={stageRef}
            className="relative inline-block select-none touch-none shadow-lg"
            onPointerMove={handleStageHoverMove}
            onPointerLeave={() => {
              if (!dragging) setHoveredCorner(null);
            }}
            style={{
              width: zoom === 1 ? 'auto' : `${Math.round(zoom * 100)}%`,
              maxWidth: zoom === 1 ? '100%' : 'none',
            }}
          >
            <img
              src={imageUrl}
              alt="Document for corner adjustment"
              draggable={false}
              className="block max-h-[56vh] w-auto max-w-full pointer-events-none select-none"
              style={zoom > 1 ? { maxHeight: 'none', width: '100%' } : undefined}
            />

            {/* SVG Dimmed Outside Mask + Quad Edges */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              <path d={maskPath} fill="rgba(15, 23, 42, 0.55)" fillRule="evenodd" />
              <polygon
                points={`${pTL} ${pTR} ${pBR} ${pBL}`}
                fill="rgba(37, 99, 235, 0.08)"
                stroke="#38bdf8"
                strokeWidth="0.65"
                vectorEffect="non-scaling-stroke"
              />
              {/* Alignment cross-guides inside the quad */}
              <line
                x1={((corners.topLeft.x + corners.bottomLeft.x) * 50).toFixed(2)}
                y1={((corners.topLeft.y + corners.bottomLeft.y) * 50).toFixed(2)}
                x2={((corners.topRight.x + corners.bottomRight.x) * 50).toFixed(2)}
                y2={((corners.topRight.y + corners.bottomRight.y) * 50).toFixed(2)}
                stroke="rgba(56, 189, 248, 0.45)"
                strokeWidth="0.35"
                strokeDasharray="1.5 1.5"
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1={((corners.topLeft.x + corners.topRight.x) * 50).toFixed(2)}
                y1={((corners.topLeft.y + corners.topRight.y) * 50).toFixed(2)}
                x2={((corners.bottomLeft.x + corners.bottomRight.x) * 50).toFixed(2)}
                y2={((corners.bottomLeft.y + corners.bottomRight.y) * 50).toFixed(2)}
                stroke="rgba(56, 189, 248, 0.45)"
                strokeWidth="0.35"
                strokeDasharray="1.5 1.5"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            {/* 4 Draggable Touch-Friendly Corner Handles */}
            {CORNER_META.map(({ key, label }) => {
              const pt = corners[key];
              const isDragging = dragging === key;
              const isActive = activeCorner === key;
              return (
                <div
                  key={key}
                  data-corner-handle={key}
                  onPointerEnter={(e) => {
                    if (dragging || e.pointerType === 'touch') return;
                    syncStageRect();
                    setHoveredCorner(key);
                  }}
                  onPointerLeave={(e) => {
                    if (dragging) return;
                    const nextTarget = e.relatedTarget as Node | null;
                    if (nextTarget && stageRef.current?.contains(nextTarget)) return;
                    setHoveredCorner((prev) => (prev === key ? null : prev));
                  }}
                  onPointerDown={handlePointerDown(key)}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 sm:w-7 sm:h-7 rounded-full border-2 flex items-center justify-center text-[10px] font-mono font-bold cursor-grab active:cursor-grabbing shadow-md transition-transform ${
                    isDragging
                      ? 'bg-amber-500 border-white text-white scale-125 z-20'
                      : isActive
                        ? 'bg-blue-500 border-white text-white scale-115 ring-2 ring-amber-400/80 z-20'
                        : 'bg-blue-600 border-white text-white hover:scale-110 z-10'
                  }`}
                  style={{
                    left: `${pt.x * 100}%`,
                    top: `${pt.y * 100}%`,
                  }}
                  title={label}
                >
                  {label}
                </div>
              );
            })}
          </div>

          {activeCorner && stageRect && (
            <CornerMagnifierLoupe
              imageUrl={imageUrl}
              corners={corners}
              activeCorner={activeCorner}
              stageRect={stageRect}
              zoomFactor={zoom > 1 ? 2.6 : 3}
              loupeSize={148}
              isDragging={dragging === activeCorner}
              strokeColor="#38bdf8"
            />
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            {lang === 'mr'
              ? 'मूळ कागदपत्रातील मजकूर, सही व शिक्के सुरक्षित ठेवून केवळ कडा व तिरकेपणा सरळ केला जातो.'
              : 'Perspective is rectified onto a clean white background while preserving all original text, stamps and signatures.'}
          </p>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            >
              {lang === 'mr' ? 'रद्द करा' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={() => onApply(corners, rotation)}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800"
            >
              <Check className="w-4 h-4" />
              {lang === 'mr' ? 'क्रॉप लागू करा' : 'Apply Crop'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * LIVE CAMERA CAPTURE MODAL (with mobile rear-camera + native input fallback)
 * ============================================================================ */

interface CameraCaptureModalProps {
  lang: Lang;
  sideLabel: string;
  onClose: () => void;
  onCaptureFile: (file: File) => void;
}

export const CameraCaptureModal: React.FC<CameraCaptureModalProps> = ({
  lang,
  sideLabel,
  onClose,
  onCaptureFile,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState('');
  const [ready, setReady] = useState(false);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    let mounted = true;
    setReady(false);
    setCameraError('');
    stopStream();

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        lang === 'mr'
          ? 'थेट ब्राउझर कॅमेरा उपलब्ध नाही. खालील बटणावरून मोबाईल कॅमेरा उघडा.'
          : 'Live browser camera is unavailable here. Use the Device Camera button below.'
      );
      return;
    }

    navigator.mediaDevices
      .getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      })
      .then((stream) => {
        if (!mounted) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
        setReady(true);
      })
      .catch(() => {
        if (!mounted) return;
        setCameraError(
          lang === 'mr'
            ? 'कॅमेरा परवानगी मिळाली नाही किंवा कॅमेरा उपलब्ध नाही. खालील "डिव्हाइस कॅमेरा" पर्याय वापरा.'
            : 'Camera access was blocked or unavailable. Use the "Device Camera" option below.'
        );
      });

    return () => {
      mounted = false;
      stopStream();
    };
  }, [facingMode, lang]);

  const handleSnap = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `camera-scan-${Date.now()}.jpg`, { type: 'image/jpeg' });
        stopStream();
        onCaptureFile(file);
      },
      'image/jpeg',
      0.95
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-950">
              {lang === 'mr' ? 'कॅमेरा स्कॅन' : 'Camera Capture'} — {sideLabel}
            </h3>
            <p className="text-xs text-slate-500">
              {lang === 'mr'
                ? 'कागदपत्र चौकटीत ठेवून स्पष्ट प्रकाशात फोटो काढा'
                : 'Align document inside the frame under even lighting'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopStream();
              onClose();
            }}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close camera"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative bg-slate-950 aspect-4/3 w-full flex items-center justify-center overflow-hidden">
          {!cameraError ? (
            <>
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              {/* Framing Guide */}
              <div className="pointer-events-none absolute inset-6 border-2 border-dashed border-sky-400/80 rounded-xl" />
            </>
          ) : (
            <div className="p-6 text-center space-y-3 max-w-md">
              <Camera className="w-10 h-10 text-slate-400 mx-auto" />
              <p className="text-sm text-slate-200 leading-relaxed">{cameraError}</p>
            </div>
          )}
        </div>

        <div className="p-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer">
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  stopStream();
                  onCaptureFile(f);
                }
              }}
            />
            <Upload className="w-4 h-4 text-blue-700" />
            {lang === 'mr' ? 'डिव्हाइस कॅमेरा / गॅलरी' : 'Device Camera / File'}
          </label>

          <div className="flex items-center gap-2 ml-auto">
            {!cameraError && (
              <button
                type="button"
                onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {lang === 'mr' ? 'कॅमेरा बदला' : 'Flip'}
              </button>
            )}
            <button
              type="button"
              disabled={!ready || Boolean(cameraError)}
              onClick={handleSnap}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-blue-700 text-white text-xs sm:text-sm font-semibold hover:bg-blue-800 disabled:opacity-40"
            >
              <Camera className="w-4 h-4" />
              {lang === 'mr' ? 'फोटो काढा व ऑटो-क्रॉप करा' : 'Capture & Auto-Crop'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
