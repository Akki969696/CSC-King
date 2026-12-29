import React from 'react';
import type { WeddingTemplate } from './types';

interface TemplateArtworkProps {
  template: WeddingTemplate;
  bgOverride?: string | null;
  accentOverride?: string | null;
  priority?: boolean;
}

/**
 * Renders either a high-definition bespoke illustrated Marathi Lagna Patrika background
 * or one of the 2 kept classic vector Maharashtrian card frames (540x756 logical stage).
 */
export const TemplateArtwork: React.FC<TemplateArtworkProps> = ({
  template,
  bgOverride,
  accentOverride,
  priority = false,
}) => {
  const bg = bgOverride || template.bgColor;
  const accent = accentOverride || template.accentColor;
  const primary = template.primaryColor;

  // Illustrated HD Background Artwork Templates (10 studio-grade Marathi designs)
  if (template.bgImage) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full select-none overflow-hidden"
        style={{ backgroundColor: bg }}
      >
        <img
          src={template.bgImage}
          alt=""
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          className="w-full h-full object-cover object-center block"
          draggable={false}
        />
        {/* Optional subtle user color tint only when custom background color is explicitly picked */}
        {bgOverride && (
          <div
            className="absolute inset-0"
            style={{
              backgroundColor: bgOverride,
              opacity: 0.32,
              mixBlendMode: template.isDark ? 'multiply' : 'color',
            }}
          />
        )}
      </div>
    );
  }

  // Kept Classic Vector Templates (Traditional Kumkum Arch & Paithani Zari Silk)
  return (
    <svg
      viewBox="0 0 540 756"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full select-none"
    >
      <defs>
        <linearGradient id={`bg-${template.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={bg} />
          <stop offset="100%" stopColor={bgOverride ? bg : template.bgSecondary} />
        </linearGradient>
        <linearGradient id={`gold-${template.id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F5D782" />
          <stop offset="50%" stopColor={accent} />
          <stop offset="100%" stopColor="#A66D14" />
        </linearGradient>
      </defs>

      <rect width="540" height="756" fill={`url(#bg-${template.id})`} />

      {template.artworkStyle === 'traditional' && (
        <g>
          <rect x="14" y="14" width="512" height="728" rx="14" fill="none" stroke={primary} strokeWidth="3.5" />
          <rect x="22" y="22" width="496" height="712" rx="10" fill="none" stroke={`url(#gold-${template.id})`} strokeWidth="1.8" />
          <path
            d="M 46 88 Q 270 18 494 88 L 494 704 Q 270 726 46 704 Z"
            fill="none"
            stroke={accent}
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
          <path
            d="M 28 34 Q 95 72 162 34 Q 216 68 270 34 Q 324 68 378 34 Q 445 72 512 34"
            fill="none"
            stroke="#2B7A3B"
            strokeWidth="2.2"
            strokeOpacity="0.7"
          />
          {[68, 120, 188, 242, 298, 352, 420, 472].map((cx, i) => (
            <g key={i} transform={`translate(${cx}, ${i % 2 === 0 ? 52 : 46})`}>
              <circle r="7" fill="#EA7B16" opacity="0.88" />
              <circle r="3.5" fill="#F9C74F" />
            </g>
          ))}
          {[
            [36, 36, 0],
            [504, 36, 90],
            [504, 720, 180],
            [36, 720, 270],
          ].map(([x, y, rot], idx) => (
            <g key={idx} transform={`translate(${x},${y}) rotate(${rot})`}>
              <path d="M 0 0 L 28 0 M 0 0 L 0 28" stroke={primary} strokeWidth="2.5" />
              <circle cx="10" cy="10" r="4" fill={accent} />
            </g>
          ))}
        </g>
      )}

      {template.artworkStyle === 'paithani' && (
        <g>
          <rect x="0" y="0" width="540" height="24" fill={primary} />
          <rect x="0" y="732" width="540" height="24" fill={primary} />
          <rect x="0" y="24" width="540" height="6" fill={`url(#gold-${template.id})`} />
          <rect x="0" y="726" width="540" height="6" fill={`url(#gold-${template.id})`} />
          {Array.from({ length: 18 }).map((_, i) => (
            <g key={i}>
              <polygon
                points={`${15 + i * 30},6 ${22 + i * 30},12 ${15 + i * 30},18 ${8 + i * 30},12`}
                fill="#F5D782"
              />
              <polygon
                points={`${15 + i * 30},738 ${22 + i * 30},744 ${15 + i * 30},750 ${8 + i * 30},744`}
                fill="#F5D782"
              />
            </g>
          ))}
          <rect x="18" y="40" width="504" height="676" rx="8" fill="none" stroke={accent} strokeWidth="2" />
          <rect x="25" y="47" width="490" height="662" rx="6" fill="none" stroke={primary} strokeOpacity="0.4" strokeWidth="1" />
          {[
            [42, 64],
            [498, 64],
            [42, 692],
            [498, 692],
          ].map(([cx, cy], idx) => (
            <g key={idx} transform={`translate(${cx},${cy})`}>
              <circle r="13" fill={primary} fillOpacity="0.1" stroke={accent} strokeWidth="1.2" />
              <circle r="4.5" fill={accent} />
            </g>
          ))}
        </g>
      )}
    </svg>
  );
};
