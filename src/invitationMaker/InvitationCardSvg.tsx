import React, { useId, useMemo } from 'react';
import { getFontOption } from './categories';
import {
  BackgroundPatternLayer,
  CulturalMotifSvg,
  OrnamentalFrameLayer,
} from './InvitationArtwork';
import type {
  DraggableBlockKey,
  EditorOverrides,
  InvitationContentData,
  InvitationPalette,
  InvitationTemplate,
} from './types';

interface InvitationCardSvgProps {
  template: InvitationTemplate;
  content: InvitationContentData;
  overrides?: EditorOverrides;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  interactive?: boolean;
  selectedBlock?: DraggableBlockKey | null;
  onSelectBlock?: (key: DraggableBlockKey) => void;
  onStartDrag?: (key: DraggableBlockKey, e: React.PointerEvent<SVGGElement>) => void;
  className?: string;
}

/**
 * Simple, deterministic word-wrapping helper for Devanagari & Latin text inside fixed SVG width.
 */
function wrapText(text: string, maxCharsPerLine: number, maxLines = 4): string[] {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

export const InvitationCardSvg: React.FC<InvitationCardSvgProps> = ({
  template,
  content,
  overrides,
  svgRef,
  interactive = false,
  selectedBlock = null,
  onSelectBlock,
  onStartDrag,
  className = 'w-full h-auto block',
}) => {
  const rawUid = useId().replace(/:/g, '');

  const palette: InvitationPalette = useMemo(() => {
    const base = template.palette;
    return {
      ...base,
      primary: overrides?.primaryColor || base.primary,
      accent: overrides?.accentColor || base.accent,
      bgStart: overrides?.bgColor || base.bgStart,
      bgEnd: overrides?.bgColor ? overrides.bgColor : base.bgEnd,
      text: overrides?.textColor || base.text,
    };
  }, [template.palette, overrides]);

  const font = useMemo(
    () => getFontOption(overrides?.fontId || template.fontId),
    [overrides?.fontId, template.fontId]
  );

  const scale = overrides?.fontScale ?? 1;
  const offsets = overrides?.offsets;
  const getOff = (k: DraggableBlockKey) => offsets?.[k] || { x: 0, y: 0 };

  const isLeftAligned = template.headerAlignment === 'left' || template.layout === 'editorial-asymmetric';
  const anchorX = isLeftAligned ? 76 : 300;
  const textAnchor: 'start' | 'middle' = isLeftAligned ? 'start' : 'middle';

  // Layout-specific vertical rhythm so all 10 architectures have genuinely varied compositions
  const isSplitRibbon = template.layout === 'split-ribbon';
  const hasPhoto = Boolean(content.showPhoto && content.photoDataUrl);
  const photoShape = content.photoShape || template.photoShape;

  const yInvocation = isSplitRibbon ? 64 : template.layout === 'editorial-asymmetric' ? 112 : 108;
  const yMotif = isSplitRibbon ? 118 : template.layout === 'editorial-asymmetric' ? 112 : 162;
  const yTitle = isSplitRibbon ? 236 : template.layout === 'editorial-asymmetric' ? 176 : 228;
  const yPhoto = hasPhoto ? (isSplitRibbon ? 314 : 306) : 0;
  const photoShift = hasPhoto ? 106 : 0;
  const yHonoree = (isSplitRibbon ? 312 : template.layout === 'editorial-asymmetric' ? 268 : 312) + photoShift;
  const yDetails = yHonoree + 84;
  const ySchedule = Math.min(646, yDetails + 124);
  const yVenue = Math.min(716, ySchedule + 76);
  const yHost = 772;

  const titleLines = wrapText(content.title, isLeftAligned ? 24 : 26, 2);
  const honoreeLines = wrapText(content.honoreePrimary, isLeftAligned ? 26 : 28, 2);
  const secondaryLines = wrapText(content.honoreeSecondary, isLeftAligned ? 42 : 44, 2);
  const bodyLines = wrapText(content.bodyMessage, isLeftAligned ? 44 : 46, 4);
  const venueLines = wrapText(content.venue, isLeftAligned ? 42 : 44, 2);

  const blockProps = (key: DraggableBlockKey) => {
    if (!interactive) return {};
    return {
      style: { cursor: 'grab' } as React.CSSProperties,
      onPointerDown: (e: React.PointerEvent<SVGGElement>) => {
        onSelectBlock?.(key);
        onStartDrag?.(key, e);
      },
    };
  };

  const renderSelectionBox = (key: DraggableBlockKey, x: number, y: number, w: number, h: number) => {
    if (!interactive || selectedBlock !== key) return null;
    return (
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="8"
        fill="none"
        stroke="#2563EB"
        strokeWidth="1.8"
        strokeDasharray="5 4"
      />
    );
  };

  const photoClipId = `photo-clip-${rawUid}`;
  const bgGradId = `bg-grad-${rawUid}`;
  const headerTextColor = isSplitRibbon ? '#FFFFFF' : palette.primary;
  const invocationColor = isSplitRibbon ? '#FDE68A' : palette.accent;

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 600 848"
      className={className}
      role="img"
      aria-label={`${template.nameEn} - ${content.title}`}
    >
      <defs>
        <linearGradient id={bgGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={palette.bgStart} />
          <stop offset="100%" stopColor={palette.bgEnd} />
        </linearGradient>

        {hasPhoto && (
          <clipPath id={photoClipId}>
            {photoShape === 'circle' && <circle cx="300" cy={yPhoto} r="50" />}
            {photoShape === 'oval' && <ellipse cx="300" cy={yPhoto} rx="44" ry="54" />}
            {photoShape === 'rounded' && <rect x="252" y={yPhoto - 50} width="96" height="100" rx="16" />}
            {photoShape === 'arch' && (
              <path d={`M254 ${yPhoto + 50} L254 ${yPhoto - 6} A46 46 0 0 1 346 ${yPhoto - 6} L346 ${yPhoto + 50} Z`} />
            )}
          </clipPath>
        )}
      </defs>

      {/* Layer 1: Base Gradient Background */}
      <rect x="0" y="0" width="600" height="848" fill={`url(#${bgGradId})`} />

      {/* Layer 2: Distinct Background Texture / Pattern */}
      <BackgroundPatternLayer pattern={template.pattern} palette={palette} uid={rawUid} />

      {/* Layer 3: Optional Mandala Halo Behind Center */}
      {template.hasMandalaBackdrop && (
        <g opacity={palette.isDark ? 0.14 : 0.08}>
          <circle cx="300" cy="430" r="175" fill="none" stroke={palette.accent} strokeWidth="1.2" strokeDasharray="4 6" />
          <circle cx="300" cy="430" r="140" fill="none" stroke={palette.primary} strokeWidth="0.9" />
        </g>
      )}

      {/* Layer 4: Architectural Border & Ornamental Frame */}
      <OrnamentalFrameLayer
        borderStyle={template.borderStyle}
        palette={palette}
        hasToran={template.hasToran}
      />

      {/* Layer 5: Invocation + Cultural Motif */}
      <g
        transform={`translate(${getOff('invocation').x}, ${getOff('invocation').y})`}
        {...blockProps('invocation')}
      >
        {renderSelectionBox('invocation', 120, yInvocation - 22, 360, 96)}
        <text
          x={anchorX}
          y={yInvocation}
          textAnchor={textAnchor}
          fill={invocationColor}
          fontFamily={font.cssFamily}
          fontSize={16 * scale}
          fontWeight={700}
          letterSpacing="0.5"
        >
          {content.invocation}
        </text>
        <CulturalMotifSvg
          motif={template.motif}
          x={isLeftAligned ? 500 : 300}
          y={yMotif}
          scale={isSplitRibbon ? 0.92 : 1}
          primary={isSplitRibbon ? '#FEF08A' : palette.primary}
          accent={isSplitRibbon ? '#FFFFFF' : palette.accent}
          isDark={palette.isDark}
        />
      </g>

      {/* Layer 6: Event Title & Subtitle */}
      <g
        transform={`translate(${getOff('title').x}, ${getOff('title').y})`}
        {...blockProps('title')}
      >
        {renderSelectionBox('title', 64, yTitle - 34, 472, 86)}
        {titleLines.map((line, i) => (
          <text
            key={i}
            x={anchorX}
            y={yTitle + i * 34 * scale}
            textAnchor={textAnchor}
            fill={isSplitRibbon ? palette.primary : headerTextColor}
            fontFamily={font.cssFamily}
            fontSize={31 * scale}
            fontWeight={font.headingWeight}
          >
            {line}
          </text>
        ))}

        {/* Ornamental divider */}
        {isLeftAligned ? (
          <line
            x1="76"
            y1={yTitle + titleLines.length * 26 + 6}
            x2="210"
            y2={yTitle + titleLines.length * 26 + 6}
            stroke={palette.accent}
            strokeWidth="2.4"
          />
        ) : (
          <g transform={`translate(300, ${yTitle + titleLines.length * 26 + 4})`}>
            <line x1="-110" y1="0" x2="-16" y2="0" stroke={palette.accent} strokeWidth="1.4" />
            <polygon points="0,-5 6,0 0,5 -6,0" fill={palette.accent} />
            <line x1="16" y1="0" x2="110" y2="0" stroke={palette.accent} strokeWidth="1.4" />
          </g>
        )}

        <text
          x={anchorX}
          y={yTitle + titleLines.length * 26 + 28}
          textAnchor={textAnchor}
          fill={palette.mutedText}
          fontFamily='"Noto Sans Devanagari", "DM Sans", sans-serif'
          fontSize={13.5 * scale}
          fontWeight={600}
        >
          {content.subtitle}
        </text>
      </g>

      {/* Layer 7: Optional Uploaded Photo with Custom Frame Shape */}
      {hasPhoto && content.photoDataUrl && (
        <g
          transform={`translate(${getOff('photo').x}, ${getOff('photo').y})`}
          {...blockProps('photo')}
        >
          {renderSelectionBox('photo', 240, yPhoto - 58, 120, 116)}
          <image
            href={content.photoDataUrl}
            x={300 - 54 * (content.photoScale || 1)}
            y={yPhoto - 54 * (content.photoScale || 1)}
            width={108 * (content.photoScale || 1)}
            height={108 * (content.photoScale || 1)}
            preserveAspectRatio="xMidYMid slice"
            clipPath={`url(#${photoClipId})`}
          />
          {photoShape === 'circle' && (
            <circle cx="300" cy={yPhoto} r="51" fill="none" stroke={palette.accent} strokeWidth="3" />
          )}
          {photoShape === 'oval' && (
            <ellipse cx="300" cy={yPhoto} rx="45" ry="55" fill="none" stroke={palette.accent} strokeWidth="3" />
          )}
          {photoShape === 'rounded' && (
            <rect x="251" y={yPhoto - 51} width="98" height="102" rx="16" fill="none" stroke={palette.accent} strokeWidth="3" />
          )}
          {photoShape === 'arch' && (
            <path
              d={`M253 ${yPhoto + 51} L253 ${yPhoto - 6} A47 47 0 0 1 347 ${yPhoto - 6} L347 ${yPhoto + 51} Z`}
              fill="none"
              stroke={palette.accent}
              strokeWidth="3"
            />
          )}
        </g>
      )}

      {/* Layer 8: Honoree Names */}
      <g
        transform={`translate(${getOff('honoree').x}, ${getOff('honoree').y})`}
        {...blockProps('honoree')}
      >
        {renderSelectionBox('honoree', 60, yHonoree - 28, 480, 96)}
        {honoreeLines.map((line, i) => (
          <text
            key={i}
            x={anchorX}
            y={yHonoree + i * 32 * scale}
            textAnchor={textAnchor}
            fill={palette.primary}
            fontFamily={font.cssFamily}
            fontSize={25 * scale}
            fontWeight={700}
          >
            {line}
          </text>
        ))}
        {secondaryLines.map((line, i) => (
          <text
            key={i}
            x={anchorX}
            y={yHonoree + honoreeLines.length * 30 + 8 + i * 18 * scale}
            textAnchor={textAnchor}
            fill={palette.mutedText}
            fontFamily='"Noto Sans Devanagari", "DM Sans", sans-serif'
            fontSize={12.5 * scale}
            fontWeight={500}
          >
            {line}
          </text>
        ))}
      </g>

      {/* Layer 9: Body Invitation Message */}
      <g
        transform={`translate(${getOff('details').x}, ${getOff('details').y})`}
        {...blockProps('details')}
      >
        {renderSelectionBox('details', 64, yDetails - 18, 472, 92)}
        {bodyLines.map((line, i) => (
          <text
            key={i}
            x={anchorX}
            y={yDetails + i * 21 * scale}
            textAnchor={textAnchor}
            fill={palette.text}
            fontFamily='"Noto Sans Devanagari", "DM Sans", sans-serif'
            fontSize={13.5 * scale}
            fontWeight={500}
          >
            {line}
          </text>
        ))}
      </g>

      {/* Layer 10: Date & Time Callout Band */}
      <g
        transform={`translate(${getOff('schedule').x}, ${getOff('schedule').y})`}
        {...blockProps('schedule')}
      >
        {renderSelectionBox('schedule', 66, ySchedule - 26, 468, 66)}
        <rect
          x="74"
          y={ySchedule - 22}
          width="452"
          height="58"
          rx={template.layout === 'editorial-asymmetric' ? '4' : '12'}
          fill={palette.isDark ? 'rgba(255,255,255,0.08)' : palette.primary}
          fillOpacity={palette.isDark ? 1 : 0.08}
          stroke={palette.accent}
          strokeWidth="1.2"
          strokeOpacity="0.65"
        />
        <text
          x={anchorX}
          y={ySchedule + 2}
          textAnchor={textAnchor}
          fill={palette.primary}
          fontFamily={font.cssFamily}
          fontSize={16 * scale}
          fontWeight={700}
        >
          {content.eventDate}
        </text>
        <text
          x={anchorX}
          y={ySchedule + 23}
          textAnchor={textAnchor}
          fill={palette.text}
          fontFamily='"Noto Sans Devanagari", "DM Sans", sans-serif'
          fontSize={13 * scale}
          fontWeight={600}
        >
          {content.eventTime}
        </text>
      </g>

      {/* Layer 11: Venue */}
      <g
        transform={`translate(${getOff('venue').x}, ${getOff('venue').y})`}
        {...blockProps('venue')}
      >
        {renderSelectionBox('venue', 68, yVenue - 20, 464, 52)}
        {venueLines.map((line, i) => (
          <text
            key={i}
            x={anchorX}
            y={yVenue + i * 19 * scale}
            textAnchor={textAnchor}
            fill={palette.text}
            fontFamily='"Noto Sans Devanagari", "DM Sans", sans-serif'
            fontSize={13 * scale}
            fontWeight={600}
          >
            {i === 0 ? `स्थळ: ${line}` : line}
          </text>
        ))}
      </g>

      {/* Layer 12: Host, RSVP & Footer Blessing */}
      <g
        transform={`translate(${getOff('host').x}, ${getOff('host').y})`}
        {...blockProps('host')}
      >
        {renderSelectionBox('host', 68, yHost - 24, 464, 58)}
        <line
          x1={isLeftAligned ? 76 : 160}
          y1={yHost - 18}
          x2={isLeftAligned ? 524 : 440}
          y2={yHost - 18}
          stroke={palette.accent}
          strokeWidth="1"
          strokeOpacity="0.55"
        />
        <text
          x={anchorX}
          y={yHost}
          textAnchor={textAnchor}
          fill={palette.primary}
          fontFamily='"Noto Sans Devanagari", "DM Sans", sans-serif'
          fontSize={13 * scale}
          fontWeight={700}
        >
          {content.hostLine} {content.rsvpPhone ? `· ${content.rsvpPhone}` : ''}
        </text>
        <text
          x={anchorX}
          y={yHost + 20}
          textAnchor={textAnchor}
          fill={palette.mutedText}
          fontFamily={font.cssFamily}
          fontSize={11.5 * scale}
          fontWeight={600}
        >
          {content.footerBlessing}
        </text>
      </g>
    </svg>
  );
};
