import React from 'react';
import type {
  InvitationBorderStyle,
  InvitationMotifId,
  InvitationPalette,
  InvitationPatternId,
} from './types';

interface MotifProps {
  motif: InvitationMotifId;
  x: number;
  y: number;
  scale?: number;
  primary: string;
  accent: string;
  isDark?: boolean;
}

/**
 * 15 crisp, lightweight vector cultural motifs optimized for fast Android rendering and crisp PDF/PNG export.
 */
export const CulturalMotifSvg: React.FC<MotifProps> = ({
  motif,
  x,
  y,
  scale = 1,
  primary,
  accent,
}) => {
  const s = scale;
  return (
    <g transform={`translate(${x}, ${y}) scale(${s})`}>
      {motif === 'ganpati' && (
        <g>
          {/* Radiant halo */}
          <circle cx="0" cy="0" r="34" fill={accent} fillOpacity="0.14" stroke={accent} strokeWidth="1.4" />
          <circle cx="0" cy="0" r="28" fill="none" stroke={primary} strokeWidth="0.9" strokeDasharray="3 3" />
          {/* Crown */}
          <path d="M-12 -14 L0 -26 L12 -14 Z" fill={accent} />
          <circle cx="0" cy="-27" r="2.6" fill={primary} />
          {/* Tilak */}
          <path d="M-5 -11 Q0 -14 5 -11" fill="none" stroke={primary} strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="0" cy="-10" r="1.5" fill={primary} />
          {/* Stylized Ganesha ears */}
          <path d="M-12 -8 C-24 -12 -25 8 -12 10" fill={primary} fillOpacity="0.22" stroke={primary} strokeWidth="1.6" />
          <path d="M12 -8 C24 -12 25 8 12 10" fill={primary} fillOpacity="0.22" stroke={primary} strokeWidth="1.6" />
          {/* Head & graceful curved trunk */}
          <path
            d="M-10 -8 C-10 -15 10 -15 10 -8 C10 -2 6 2 3 6 C1 10 3 16 10 15 C14 14 14 9 10 9"
            fill="none"
            stroke={primary}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="-4.5" cy="-4" r="1.4" fill={primary} />
          <circle cx="4.5" cy="-4" r="1.4" fill={primary} />
          {/* Auspicious base lotus */}
          <path d="M-16 20 Q0 27 16 20 Q0 16 -16 20 Z" fill={accent} fillOpacity="0.85" />
        </g>
      )}

      {motif === 'kalash' && (
        <g>
          <circle cx="0" cy="0" r="32" fill={accent} fillOpacity="0.12" />
          {/* Mango leaves */}
          <path d="M0 -8 C-16 -24 -22 -12 -8 -4 Z" fill="#15803D" fillOpacity="0.85" />
          <path d="M0 -8 C16 -24 22 -12 8 -4 Z" fill="#15803D" fillOpacity="0.85" />
          <path d="M0 -10 C-6 -28 6 -28 0 -10 Z" fill="#16A34A" />
          {/* Coconut */}
          <ellipse cx="0" cy="-12" rx="9" ry="11" fill={primary} />
          {/* Kalash pot */}
          <path d="M-11 -4 L11 -4 L8 3 C18 9 16 24 0 26 C-16 24 -18 9 -8 3 Z" fill={accent} stroke={primary} strokeWidth="1.5" />
          {/* Swastik dot emblem */}
          <path d="M-4 12 L4 12 M0 8 L0 16" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}

      {motif === 'peacock' && (
        <g>
          {/* Radiant feather fan */}
          {[-48, -28, -10, 10, 28, 48].map((deg, idx) => (
            <g key={idx} transform={`rotate(${deg})`}>
              <ellipse cx="0" cy="-22" rx="6.5" ry="14" fill="#0F766E" fillOpacity="0.85" stroke={accent} strokeWidth="1" />
              <ellipse cx="0" cy="-24" rx="3.4" ry="6" fill={accent} />
              <circle cx="0" cy="-24" r="2" fill="#1D4ED8" />
            </g>
          ))}
          {/* Graceful peacock body & neck */}
          <path d="M0 16 C-8 14 -10 2 -4 -6 C-1 -11 5 -11 7 -6 C8 -2 3 0 2 6 C1 11 8 15 12 18 C4 22 -4 22 0 16 Z" fill={primary} />
          <circle cx="2" cy="-8" r="1.4" fill="#FFFFFF" />
          <path d="M7 -8 L12 -6 L7 -5 Z" fill={accent} />
        </g>
      )}

      {motif === 'lotus' && (
        <g>
          <path d="M0 -24 C9 -10 9 6 0 16 C-9 6 -9 -10 0 -24 Z" fill={primary} />
          <path d="M-4 14 C-18 6 -24 -8 -16 -18 C-7 -10 -4 2 -4 14 Z" fill={primary} fillOpacity="0.82" />
          <path d="M4 14 C18 6 24 -8 16 -18 C7 -10 4 2 4 14 Z" fill={primary} fillOpacity="0.82" />
          <path d="M-6 16 C-24 14 -32 2 -26 -6 C-16 -2 -10 8 -6 16 Z" fill={accent} fillOpacity="0.85" />
          <path d="M6 16 C24 14 32 2 26 -6 C16 -2 10 8 6 16 Z" fill={accent} fillOpacity="0.85" />
          <path d="M-20 20 Q0 26 20 20" fill="none" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {motif === 'rings' && (
        <g>
          <circle cx="-11" cy="2" r="16" fill="none" stroke={accent} strokeWidth="3.6" />
          <circle cx="11" cy="2" r="16" fill="none" stroke={primary} strokeWidth="3.6" />
          {/* Diamond sparkle */}
          <polygon points="-11,-22 -4,-14 -11,-8 -18,-14" fill={primary} stroke="#FFFFFF" strokeWidth="1" />
          <path d="M0 -24 L2 -19 L7 -17 L2 -15 L0 -10 L-2 -15 L-7 -17 L-2 -19 Z" fill={accent} />
        </g>
      )}

      {motif === 'marigold' && (
        <g>
          {Array.from({ length: 12 }).map((_, i) => (
            <ellipse
              key={i}
              cx="0"
              cy="-14"
              rx="6.5"
              ry="13"
              fill={i % 2 === 0 ? accent : primary}
              fillOpacity="0.88"
              transform={`rotate(${i * 30})`}
            />
          ))}
          <circle cx="0" cy="0" r="9" fill="#FEF08A" stroke={primary} strokeWidth="1.6" />
          <circle cx="0" cy="0" r="4" fill={primary} />
        </g>
      )}

      {motif === 'paisley' && (
        <g>
          <path
            d="M-2 -24 C18 -24 26 -4 16 14 C8 26 -14 26 -20 12 C-24 2 -14 -10 -4 -10 C4 -10 6 -2 0 2 C-6 5 -10 -2 -4 -5"
            fill={primary}
            fillOpacity="0.18"
            stroke={primary}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="0" cy="4" r="5" fill={accent} />
          <circle cx="11" cy="-6" r="2.2" fill={primary} />
          <circle cx="12" cy="4" r="2" fill={primary} />
          <circle cx="6" cy="14" r="2.2" fill={primary} />
        </g>
      )}

      {motif === 'cradle' && (
        <g>
          {/* Hanging ropes */}
          <line x1="-18" y1="-26" x2="-18" y2="-2" stroke={accent} strokeWidth="2" />
          <line x1="18" y1="-26" x2="18" y2="-2" stroke={accent} strokeWidth="2" />
          <line x1="-26" y1="-26" x2="26" y2="-26" stroke={primary} strokeWidth="2.8" strokeLinecap="round" />
          {/* Decorative cradle basket */}
          <path d="M-24 -2 Q0 28 24 -2 Z" fill={primary} fillOpacity="0.2" stroke={primary} strokeWidth="2.4" />
          <path d="M-24 -2 Q0 6 24 -2" fill="none" stroke={accent} strokeWidth="2.2" />
          {/* Little moon & stars */}
          <path d="M-3 -18 A7 7 0 1 0 6 -10 A5.5 5.5 0 1 1 -3 -18 Z" fill={accent} />
          <circle cx="10" cy="-16" r="2" fill={primary} />
          <circle cx="-11" cy="-14" r="1.6" fill={primary} />
        </g>
      )}

      {motif === 'cake' && (
        <g>
          {/* Candle flame */}
          <path d="M0 -28 C4 -22 4 -18 0 -16 C-4 -18 -4 -22 0 -28 Z" fill={accent} />
          <rect x="-2" y="-16" width="4" height="10" rx="1" fill={primary} />
          {/* Top tier */}
          <rect x="-15" y="-6" width="30" height="12" rx="4" fill={accent} fillOpacity="0.3" stroke={primary} strokeWidth="2" />
          {/* Bottom tier */}
          <rect x="-24" y="6" width="48" height="16" rx="5" fill={primary} fillOpacity="0.2" stroke={primary} strokeWidth="2.2" />
          {/* Frosting scallops */}
          <path d="M-22 10 Q-14 16 -7 10 Q0 16 7 10 Q14 16 22 10" fill="none" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {motif === 'home' && (
        <g>
          {/* Roof */}
          <path d="M-28 0 L0 -24 L28 0" fill="none" stroke={primary} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          {/* House walls */}
          <rect x="-20" y="0" width="40" height="24" rx="2" fill={accent} fillOpacity="0.18" stroke={primary} strokeWidth="2" />
          {/* Arched door */}
          <path d="M-7 24 L-7 10 A7 7 0 0 1 7 10 L7 24 Z" fill={primary} />
          {/* Auspicious kalash/sun on roof */}
          <circle cx="0" cy="-8" r="4.5" fill={accent} />
        </g>
      )}

      {motif === 'om-diya' && (
        <g>
          {/* Glowing flame */}
          <path d="M0 -26 C9 -14 8 -3 0 0 C-8 -3 -9 -14 0 -26 Z" fill={accent} />
          <path d="M0 -18 C4 -11 4 -5 0 -3 C-4 -5 -4 -11 0 -18 Z" fill="#FEF08A" />
          {/* Brass diya bowl */}
          <path d="M-26 4 Q0 26 26 4 Q0 11 -26 4 Z" fill={primary} stroke={accent} strokeWidth="1.5" />
          <ellipse cx="0" cy="22" rx="14" ry="3" fill={accent} fillOpacity="0.65" />
        </g>
      )}

      {motif === 'laurel' && (
        <g>
          <path d="M-6 20 C-24 14 -28 -8 -12 -22" fill="none" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M6 20 C24 14 28 -8 12 -22" fill="none" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
          {[-14, -4, 6].map((ly, i) => (
            <React.Fragment key={i}>
              <ellipse cx={-20 + i * 2} cy={ly} rx="5" ry="2.6" fill={primary} transform={`rotate(-35 ${-20 + i * 2} ${ly})`} />
              <ellipse cx={20 - i * 2} cy={ly} rx="5" ry="2.6" fill={primary} transform={`rotate(35 ${20 - i * 2} ${ly})`} />
            </React.Fragment>
          ))}
          <path d="M0 -12 C-6 -20 -14 -12 -10 -4 C-6 2 0 7 0 7 C0 7 6 2 10 -4 C14 -12 6 -20 0 -12 Z" fill={primary} />
        </g>
      )}

      {motif === 'vedic-sun' && (
        <g>
          {Array.from({ length: 12 }).map((_, i) => (
            <line
              key={i}
              x1="0"
              y1="-18"
              x2="0"
              y2="-28"
              stroke={accent}
              strokeWidth="2.4"
              strokeLinecap="round"
              transform={`rotate(${i * 30})`}
            />
          ))}
          <circle cx="0" cy="0" r="14" fill={primary} fillOpacity="0.2" stroke={primary} strokeWidth="2.2" />
          <circle cx="0" cy="0" r="7" fill={accent} />
        </g>
      )}

      {motif === 'lantern' && (
        <g>
          <line x1="0" y1="-28" x2="0" y2="-18" stroke={accent} strokeWidth="2" />
          <path d="M-12 -18 L12 -18 L18 0 L10 18 L-10 18 L-18 0 Z" fill={accent} fillOpacity="0.22" stroke={primary} strokeWidth="2.2" />
          <line x1="0" y1="-18" x2="0" y2="18" stroke={accent} strokeWidth="1.4" />
          <circle cx="0" cy="0" r="5" fill={accent} />
          <line x1="0" y1="18" x2="0" y2="27" stroke={primary} strokeWidth="2" />
          <circle cx="0" cy="27" r="2.2" fill={accent} />
        </g>
      )}

      {motif === 'toran' && (
        <g>
          <path d="M-34 -12 Q0 4 34 -12" fill="none" stroke={primary} strokeWidth="2.4" />
          {[-24, -12, 0, 12, 24].map((tx, idx) => (
            <g key={idx} transform={`translate(${tx}, ${idx === 2 ? -2 : idx === 1 || idx === 3 ? -4 : -8})`}>
              <path d="M0 0 C-5 8 -4 18 0 22 C4 18 5 8 0 0 Z" fill="#15803D" fillOpacity="0.88" />
              <circle cx="0" cy="2" r="4" fill={idx % 2 === 0 ? accent : primary} />
            </g>
          ))}
        </g>
      )}
    </g>
  );
};

interface BackdropProps {
  pattern: InvitationPatternId;
  palette: InvitationPalette;
  uid: string;
}

export const BackgroundPatternLayer: React.FC<BackdropProps> = ({ pattern, palette, uid }) => {
  const stroke = palette.isDark ? palette.accent : palette.primary;
  const opacity = palette.isDark ? 0.14 : 0.085;

  switch (pattern) {
    case 'paithani-dots':
      return (
        <g>
          <defs>
            <pattern id={`pat-${uid}`} width="36" height="36" patternUnits="userSpaceOnUse">
              <circle cx="18" cy="18" r="2.2" fill={stroke} fillOpacity={opacity * 1.4} />
              <path d="M18 6 L22 10 L18 14 L14 10 Z" fill="none" stroke={palette.accent} strokeWidth="0.8" strokeOpacity={opacity * 1.4} />
            </pattern>
          </defs>
          <rect x="0" y="0" width="600" height="848" fill={`url(#pat-${uid})`} />
        </g>
      );
    case 'jali-lattice':
      return (
        <g>
          <defs>
            <pattern id={`pat-${uid}`} width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M24 0 L48 24 L24 48 L0 24 Z" fill="none" stroke={stroke} strokeWidth="0.9" strokeOpacity={opacity} />
              <circle cx="24" cy="24" r="5" fill="none" stroke={palette.accent} strokeWidth="0.8" strokeOpacity={opacity} />
            </pattern>
          </defs>
          <rect x="0" y="0" width="600" height="848" fill={`url(#pat-${uid})`} />
        </g>
      );
    case 'mandala-halo':
      return (
        <g opacity={palette.isDark ? 0.16 : 0.11}>
          {[90, 145, 200, 250].map((r, i) => (
            <circle
              key={i}
              cx="300"
              cy="420"
              r={r}
              fill="none"
              stroke={i % 2 === 0 ? palette.accent : stroke}
              strokeWidth={i % 2 === 0 ? '1.3' : '0.9'}
              strokeDasharray={i === 1 ? '6 6' : undefined}
            />
          ))}
          {Array.from({ length: 16 }).map((_, i) => (
            <ellipse
              key={i}
              cx="300"
              cy="240"
              rx="18"
              ry="65"
              fill="none"
              stroke={palette.accent}
              strokeWidth="0.9"
              transform={`rotate(${i * 22.5} 300 420)`}
            />
          ))}
        </g>
      );
    case 'peacock-feathers':
      return (
        <g opacity={0.18}>
          {[
            [70, 95, -35],
            [530, 95, 35],
            [68, 750, -145],
            [532, 750, 145],
          ].map(([cx, cy, rot], idx) => (
            <g key={idx} transform={`translate(${cx}, ${cy}) rotate(${rot})`}>
              <ellipse cx="0" cy="0" rx="28" ry="54" fill="#0F766E" stroke={palette.accent} strokeWidth="1.5" />
              <ellipse cx="0" cy="-8" rx="14" ry="24" fill={palette.accent} />
              <circle cx="0" cy="-10" r="8" fill="#1D4ED8" />
            </g>
          ))}
        </g>
      );
    case 'marigold-petals':
      return (
        <g opacity={0.16}>
          {[
            [64, 72, 1],
            [536, 72, 1],
            [92, 128, 0.72],
            [508, 128, 0.72],
            [64, 774, 0.95],
            [536, 774, 0.95],
            [114, 738, 0.68],
            [486, 738, 0.68],
          ].map(([cx, cy, sc], idx) => (
            <g key={idx} transform={`translate(${cx}, ${cy}) scale(${sc})`}>
              {Array.from({ length: 10 }).map((_, j) => (
                <ellipse
                  key={j}
                  cx="0"
                  cy="-16"
                  rx="7"
                  ry="14"
                  fill={j % 2 === 0 ? palette.accent : palette.primary}
                  transform={`rotate(${j * 36})`}
                />
              ))}
              <circle cx="0" cy="0" r="7" fill="#FEF08A" />
            </g>
          ))}
        </g>
      );
    case 'sacred-rays':
      return (
        <g opacity={palette.isDark ? 0.14 : 0.1}>
          {Array.from({ length: 24 }).map((_, i) => (
            <line
              key={i}
              x1="300"
              y1="145"
              x2="300"
              y2="-60"
              stroke={palette.accent}
              strokeWidth="1.4"
              transform={`rotate(${i * 15} 300 145)`}
            />
          ))}
          <circle cx="300" cy="145" r="95" fill={palette.accent} fillOpacity="0.16" />
        </g>
      );
    case 'swiss-grid':
      return (
        <g opacity={0.07}>
          {[120, 240, 360, 480].map((x) => (
            <line key={`vx-${x}`} x1={x} y1="24" x2={x} y2="824" stroke={stroke} strokeWidth="0.7" />
          ))}
          {[160, 320, 480, 640].map((y) => (
            <line key={`hy-${y}`} x1="24" y1={y} x2="576" y2={y} stroke={stroke} strokeWidth="0.7" />
          ))}
        </g>
      );
    case 'watercolor-wash':
      return (
        <g opacity={0.35}>
          <circle cx="95" cy="110" r="140" fill={palette.secondary} fillOpacity="0.28" />
          <circle cx="520" cy="730" r="155" fill={palette.primary} fillOpacity="0.14" />
          <circle cx="515" cy="140" r="95" fill={palette.accent} fillOpacity="0.12" />
        </g>
      );
    case 'botanical-leaves':
      return (
        <g opacity={0.14}>
          {[
            [52, 160, -25],
            [548, 160, 25],
            [48, 420, -15],
            [552, 420, 15],
            [56, 680, -35],
            [544, 680, 35],
          ].map(([x, y, rot], idx) => (
            <g key={idx} transform={`translate(${x}, ${y}) rotate(${rot})`}>
              <path d="M0 -48 C22 -24 22 24 0 48 C-22 24 -22 -24 0 -48 Z" fill={palette.primary} />
              <line x1="0" y1="-44" x2="0" y2="44" stroke="#FFFFFF" strokeWidth="1.2" />
            </g>
          ))}
        </g>
      );
    case 'royal-damask':
    default:
      return (
        <g>
          <defs>
            <pattern id={`pat-${uid}`} width="64" height="64" patternUnits="userSpaceOnUse">
              <path
                d="M32 6 C40 16 40 24 32 32 C24 24 24 16 32 6 Z M32 58 C40 48 40 40 32 32 C24 40 24 48 32 58 Z M6 32 C16 24 24 24 32 32 C24 40 16 40 6 32 Z M58 32 C48 24 40 24 32 32 C40 40 48 40 58 32 Z"
                fill="none"
                stroke={palette.accent}
                strokeWidth="0.9"
                strokeOpacity={opacity * 1.2}
              />
            </pattern>
          </defs>
          <rect x="0" y="0" width="600" height="848" fill={`url(#pat-${uid})`} />
        </g>
      );
  }
};

interface BorderProps {
  borderStyle: InvitationBorderStyle;
  palette: InvitationPalette;
  hasToran?: boolean;
}

/**
 * 10 structurally distinct ornamental border & frame compositions.
 */
export const OrnamentalFrameLayer: React.FC<BorderProps> = ({
  borderStyle,
  palette,
  hasToran,
}) => {
  const b = palette.border;
  const p = palette.primary;
  const a = palette.accent;

  const renderToran = () =>
    hasToran ? (
      <g>
        <path d="M36 32 Q165 62 300 38 Q435 62 564 32" fill="none" stroke={a} strokeWidth="2.4" />
        {[68, 126, 184, 242, 300, 358, 416, 474, 532].map((tx, idx) => (
          <g key={tx} transform={`translate(${tx}, ${idx === 4 ? 38 : idx % 2 === 0 ? 44 : 49})`}>
            <path d="M0 0 C-7 12 -5 24 0 28 C5 24 7 12 0 0 Z" fill="#15803D" fillOpacity="0.88" />
            <circle cx="0" cy="3" r="5" fill={idx % 2 === 0 ? a : p} />
          </g>
        ))}
      </g>
    ) : null;

  switch (borderStyle) {
    case 'paithani-double':
      return (
        <g>
          <rect x="18" y="18" width="564" height="812" rx="8" fill="none" stroke={p} strokeWidth="4" />
          <rect x="29" y="29" width="542" height="790" rx="4" fill="none" stroke={a} strokeWidth="2" strokeDasharray="8 4" />
          {/* Temple arch inner top frame */}
          <path d="M48 118 Q48 56 112 56 L220 56 Q300 28 380 56 L488 56 Q552 56 552 118 L552 792 L48 792 Z" fill="none" stroke={p} strokeWidth="1.4" strokeOpacity="0.55" />
          {/* Corner Paithani diamonds */}
          {[
            [36, 36],
            [564, 36],
            [36, 812],
            [564, 812],
          ].map(([cx, cy], idx) => (
            <g key={idx} transform={`translate(${cx}, ${cy})`}>
              <polygon points="0,-10 10,0 0,10 -10,0" fill={a} stroke={p} strokeWidth="1.5" />
              <circle cx="0" cy="0" r="3" fill="#FFFFFF" />
            </g>
          ))}
          {renderToran()}
        </g>
      );

    case 'jharokha-gold':
      return (
        <g>
          <rect x="20" y="20" width="560" height="808" fill="none" stroke={a} strokeWidth="3.2" />
          <path
            d="M42 798 L42 155 C42 105 90 95 145 78 C210 58 260 36 300 28 C340 36 390 58 455 78 C510 95 558 105 558 155 L558 798 Z"
            fill={palette.surface}
            stroke={a}
            strokeWidth="2.2"
          />
          <path
            d="M54 786 L54 162 C54 118 98 108 150 92 C212 73 262 52 300 44 C338 52 388 73 450 92 C502 108 546 118 546 162 L546 786 Z"
            fill="none"
            stroke={a}
            strokeWidth="1"
            strokeOpacity="0.65"
          />
          {/* Filigree dots along arch */}
          {[100, 175, 240, 300, 360, 425, 500].map((x, idx) => (
            <circle key={x} cx={x} cy={idx === 3 ? 36 : idx === 2 || idx === 4 ? 54 : idx === 1 || idx === 5 ? 76 : 102} r="3.2" fill={a} />
          ))}
        </g>
      );

    case 'lotus-frame':
      return (
        <g>
          {/* Rich top crimson-gold banner band */}
          <rect x="0" y="0" width="600" height="162" fill={p} />
          <path d="M0 162 Q150 188 300 162 Q450 188 600 162 L600 172 Q450 198 300 172 Q150 198 0 172 Z" fill={a} />
          {/* Inset parchment card */}
          <rect x="28" y="186" width="544" height="632" rx="14" fill={palette.surface} stroke={a} strokeWidth="2.2" />
          <rect x="38" y="196" width="524" height="612" rx="10" fill="none" stroke={p} strokeWidth="1" strokeOpacity="0.4" />
          {renderToran()}
        </g>
      );

    case 'peacock-arch':
      return (
        <g>
          <rect x="22" y="22" width="556" height="804" rx="22" fill="none" stroke={a} strokeWidth="2.6" />
          <path
            d="M46 798 L46 210 C46 100 160 44 300 44 C440 44 554 100 554 210 L554 798 Z"
            fill={palette.surface}
            stroke={a}
            strokeWidth="1.8"
          />
          {/* Stylized jeweled corner plumes */}
          <path d="M46 120 Q110 56 196 52" fill="none" stroke={palette.secondary} strokeWidth="2.4" strokeDasharray="4 4" />
          <path d="M554 120 Q490 56 404 52" fill="none" stroke={palette.secondary} strokeWidth="2.4" strokeDasharray="4 4" />
        </g>
      );

    case 'floral-garland':
      return (
        <g>
          <rect x="24" y="24" width="552" height="800" rx="26" fill={palette.surface} stroke={b} strokeWidth="1.8" strokeOpacity="0.55" />
          <rect x="34" y="34" width="532" height="780" rx="20" fill="none" stroke={a} strokeWidth="1.4" strokeDasharray="3 5" />
          {/* Corner floral bouquets */}
          {[
            [44, 44, 0],
            [556, 44, 90],
            [556, 804, 180],
            [44, 804, 270],
          ].map(([x, y, rot], idx) => (
            <g key={idx} transform={`translate(${x}, ${y}) rotate(${rot})`}>
              <circle cx="14" cy="14" r="14" fill={p} fillOpacity="0.22" />
              <circle cx="14" cy="14" r="8" fill={p} />
              <circle cx="14" cy="14" r="3" fill="#FEF08A" />
              <circle cx="34" cy="6" r="6" fill={a} />
              <circle cx="6" cy="34" r="6" fill={a} />
              <ellipse cx="48" cy="8" rx="9" ry="4" fill="#15803D" fillOpacity="0.7" />
              <ellipse cx="8" cy="48" rx="4" ry="9" fill="#15803D" fillOpacity="0.7" />
            </g>
          ))}
        </g>
      );

    case 'temple-pillars':
      return (
        <g>
          <rect x="18" y="18" width="564" height="812" fill="none" stroke={a} strokeWidth="2.4" />
          {/* Left & Right Carved Sanctum Pillars */}
          <rect x="30" y="130" width="20" height="660" fill={p} fillOpacity="0.14" stroke={p} strokeWidth="1.4" />
          <rect x="550" y="130" width="20" height="660" fill={p} fillOpacity="0.14" stroke={p} strokeWidth="1.4" />
          {/* Pillar capitals & bases */}
          <rect x="24" y="114" width="32" height="16" rx="3" fill={p} />
          <rect x="544" y="114" width="32" height="16" rx="3" fill={p} />
          <rect x="24" y="790" width="32" height="16" rx="3" fill={p} />
          <rect x="544" y="790" width="32" height="16" rx="3" fill={p} />
          {/* Sanctum arch beam */}
          <path d="M24 114 Q300 44 576 114" fill="none" stroke={p} strokeWidth="3.2" />
          <path d="M52 126 Q300 66 548 126" fill="none" stroke={a} strokeWidth="1.6" />
          {renderToran()}
        </g>
      );

    case 'geometric-hairline':
      return (
        <g>
          {/* Crisp editorial frame + left vertical color accent bar */}
          <rect x="26" y="26" width="548" height="796" fill={palette.surface} stroke={b} strokeWidth="1.2" />
          <rect x="26" y="26" width="12" height="796" fill={a} />
          <line x1="62" y1="74" x2="544" y2="74" stroke={b} strokeWidth="1" />
          <line x1="62" y1="774" x2="544" y2="774" stroke={b} strokeWidth="1" />
          <rect x="518" y="42" width="26" height="18" fill={p} fillOpacity="0.12" stroke={a} strokeWidth="1.2" />
        </g>
      );

    case 'pearl-arch':
      return (
        <g>
          {/* Tall minimalist cathedral arch window */}
          <path
            d="M44 804 L44 260 A256 220 0 0 1 556 260 L556 804 Z"
            fill={palette.surface}
            stroke={p}
            strokeWidth="2"
            strokeOpacity="0.55"
          />
          <path
            d="M58 790 L58 265 A242 206 0 0 1 542 265 L542 790 Z"
            fill="none"
            stroke={a}
            strokeWidth="1.2"
            strokeDasharray="2 7"
            strokeLinecap="round"
          />
        </g>
      );

    case 'vine-frame':
      return (
        <g>
          <rect x="26" y="26" width="548" height="796" rx="18" fill={palette.surface} stroke={p} strokeWidth="2.2" />
          {/* Organic side vine strokes */}
          <path d="M38 110 C22 240 52 380 38 520 C24 640 46 730 38 780" fill="none" stroke={p} strokeWidth="1.6" strokeOpacity="0.55" />
          <path d="M562 110 C578 240 548 380 562 520 C576 640 554 730 562 780" fill="none" stroke={p} strokeWidth="1.6" strokeOpacity="0.55" />
          {/* Top leaf crown */}
          <path d="M210 38 Q300 12 390 38" fill="none" stroke={a} strokeWidth="2.2" />
          <ellipse cx="265" cy="26" rx="12" ry="5" fill={p} transform="rotate(-18 265 26)" />
          <ellipse cx="335" cy="26" rx="12" ry="5" fill={p} transform="rotate(18 335 26)" />
        </g>
      );

    case 'peshwai-durbar':
    default:
      return (
        <g>
          <rect x="16" y="16" width="568" height="816" fill="none" stroke={a} strokeWidth="3.5" />
          <rect x="26" y="26" width="548" height="796" fill="none" stroke={a} strokeWidth="1.1" strokeOpacity="0.6" />
          {/* Grand Peshwai cusped dome arch */}
          <path
            d="M46 798 L46 196 C46 150 76 135 110 120 C145 104 166 78 212 68 C252 58 278 44 300 30 C322 44 348 58 388 68 C434 78 455 104 490 120 C524 135 554 150 554 196 L554 798 Z"
            fill={palette.surface}
            stroke={a}
            strokeWidth="2.4"
          />
          {/* Bottom royal seal ornament */}
          <path d="M200 798 Q300 766 400 798" fill="none" stroke={a} strokeWidth="1.8" />
          <circle cx="300" cy="788" r="7" fill={a} />
          {renderToran()}
        </g>
      );
  }
};
