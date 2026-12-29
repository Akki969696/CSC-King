import React from 'react';
import type { MandalaWatermarkId } from '../../data/biodataTemplates';

interface MandalaWatermarkSvgProps {
  styleId: MandalaWatermarkId;
  primary: string;
  accent: string;
  opacity?: number;
  className?: string;
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

export const MandalaWatermarkSvg: React.FC<MandalaWatermarkSvgProps> = ({
  styleId,
  primary,
  accent,
  opacity = 0.1,
  className = '',
}) => {
  if (styleId === 'none') return null;

  return (
    <svg
      viewBox="-200 -200 400 400"
      aria-hidden="true"
      className={className}
      style={{ opacity }}
    >
      {/* 1. कमळ मंडला (Lotus Mandala) */}
      {styleId === 'lotus-mandala' && (
        <g fill="none">
          <circle r="184" stroke={accent} strokeWidth="2" strokeDasharray="6 6" />
          <circle r="172" stroke={primary} strokeWidth="2.4" />
          <circle r="118" stroke={accent} strokeWidth="1.8" />
          <circle r="68" stroke={primary} strokeWidth="2" />
          <circle r="24" fill={accent} fillOpacity="0.25" stroke={primary} strokeWidth="2" />

          {/* Outer 16 lotus petals */}
          {range(16).map((i) => (
            <g key={`o-${i}`} transform={`rotate(${i * 22.5})`}>
              <path
                d="M 0,-118 C 22,-136 22,-158 0,-178 C -22,-158 -22,-136 0,-118 Z"
                stroke={primary}
                strokeWidth="2.1"
                fill={accent}
                fillOpacity="0.12"
              />
              <path d="M 0,-126 L 0,-166" stroke={accent} strokeWidth="1.3" />
              <circle cx="0" cy="-184" r="3.4" fill={primary} />
            </g>
          ))}

          {/* Mid 12 layered petals */}
          {range(12).map((i) => (
            <g key={`m-${i}`} transform={`rotate(${i * 30 + 15})`}>
              <path
                d="M 0,-68 C 18,-86 16,-106 0,-118 C -16,-106 -18,-86 0,-68 Z"
                stroke={accent}
                strokeWidth="2"
                fill={primary}
                fillOpacity="0.1"
              />
            </g>
          ))}

          {/* Inner 8 lotus heart petals */}
          {range(8).map((i) => (
            <g key={`i-${i}`} transform={`rotate(${i * 45})`}>
              <path
                d="M 0,-24 C 12,-38 11,-54 0,-66 C -11,-54 -12,-38 0,-24 Z"
                stroke={primary}
                strokeWidth="2"
                fill={primary}
                fillOpacity="0.18"
              />
            </g>
          ))}
          <circle r="8" fill={primary} />
        </g>
      )}

      {/* 2. सूर्यचक्र मंडला (Sunburst Chakra) */}
      {styleId === 'sunburst-chakra' && (
        <g fill="none">
          <circle r="186" stroke={primary} strokeWidth="2" />
          <circle r="174" stroke={accent} strokeWidth="2.5" strokeDasharray="3 7" />
          <circle r="134" stroke={primary} strokeWidth="2.4" />
          <circle r="88" stroke={accent} strokeWidth="2" />
          <circle r="44" stroke={primary} strokeWidth="2.2" />

          {/* 24 sharp sun rays */}
          {range(24).map((i) => (
            <g key={`ray-${i}`} transform={`rotate(${i * 15})`}>
              <polygon
                points="0,-184 7,-136 -7,-136"
                stroke={primary}
                strokeWidth="1.8"
                fill={i % 2 === 0 ? primary : accent}
                fillOpacity="0.2"
              />
              <line x1="0" y1="-88" x2="0" y2="-134" stroke={accent} strokeWidth="1.6" />
              <circle cx="0" cy="-112" r="3" fill={primary} />
            </g>
          ))}

          {/* 12 inner star spikes */}
          {range(12).map((i) => (
            <g key={`in-${i}`} transform={`rotate(${i * 30})`}>
              <polygon
                points="0,-88 12,-46 0,-36 -12,-46"
                stroke={primary}
                strokeWidth="1.8"
                fill={accent}
                fillOpacity="0.18"
              />
            </g>
          ))}

          <circle r="18" fill={primary} fillOpacity="0.22" stroke={primary} strokeWidth="2.2" />
          <circle r="7" fill={primary} />
        </g>
      )}

      {/* 3. मोरपंख फुलांची मंडला (Peacock Floral) */}
      {styleId === 'peacock-floral' && (
        <g fill="none">
          <circle r="182" stroke={accent} strokeWidth="1.8" />
          <circle r="110" stroke={primary} strokeWidth="1.8" strokeDasharray="5 5" />
          <circle r="54" stroke={accent} strokeWidth="2" />

          {/* 12 peacock feather arches */}
          {range(12).map((i) => (
            <g key={`pf-${i}`} transform={`rotate(${i * 30})`}>
              <path
                d="M 0,-54 C 36,-88 32,-154 0,-184 C -32,-154 -36,-88 0,-54 Z"
                stroke={primary}
                strokeWidth="2.2"
                fill={accent}
                fillOpacity="0.1"
              />
              <ellipse
                cx="0"
                cy="-142"
                rx="13"
                ry="21"
                stroke={accent}
                strokeWidth="2"
                fill={primary}
                fillOpacity="0.16"
              />
              <ellipse cx="0" cy="-145" rx="6" ry="10" fill={primary} fillOpacity="0.35" />
              <circle cx="0" cy="-94" r="4" fill={accent} />
            </g>
          ))}

          {/* Inner 12 delicate petals */}
          {range(12).map((i) => (
            <g key={`pfi-${i}`} transform={`rotate(${i * 30 + 15})`}>
              <ellipse
                cx="0"
                cy="-34"
                rx="6"
                ry="16"
                stroke={primary}
                strokeWidth="1.6"
                fill={accent}
                fillOpacity="0.2"
              />
            </g>
          ))}
          <circle r="14" fill={primary} fillOpacity="0.28" stroke={primary} strokeWidth="2" />
        </g>
      )}

      {/* 4. पैठणी अष्टकोन मंडला (Paithani Octagon Star) */}
      {styleId === 'paithani-star' && (
        <g fill="none">
          <circle r="186" stroke={primary} strokeWidth="2.4" />
          <circle r="172" stroke={accent} strokeWidth="2" />
          {/* Dotted Paithani woven ring */}
          {range(32).map((i) => (
            <circle
              key={`dot-${i}`}
              cx={Math.cos((i * Math.PI) / 16) * 179}
              cy={Math.sin((i * Math.PI) / 16) * 179}
              r="3.2"
              fill={accent}
            />
          ))}

          {/* Interlocking rotated squares (8-point star) */}
          {[0, 45].map((rot) => (
            <rect
              key={`sq1-${rot}`}
              x="-118"
              y="-118"
              width="236"
              height="236"
              transform={`rotate(${rot})`}
              stroke={primary}
              strokeWidth="2.6"
              fill={accent}
              fillOpacity="0.07"
            />
          ))}
          {[22.5, 67.5].map((rot) => (
            <rect
              key={`sq2-${rot}`}
              x="-86"
              y="-86"
              width="172"
              height="172"
              transform={`rotate(${rot})`}
              stroke={accent}
              strokeWidth="2.2"
              fill={primary}
              fillOpacity="0.06"
            />
          ))}

          {/* 8 woven diamonds */}
          {range(8).map((i) => (
            <g key={`pd-${i}`} transform={`rotate(${i * 45})`}>
              <polygon
                points="0,-162 12,-142 0,-122 -12,-142"
                stroke={primary}
                strokeWidth="1.8"
                fill={accent}
                fillOpacity="0.22"
              />
              <circle cx="0" cy="-64" r="4.5" fill={primary} />
            </g>
          ))}

          <circle r="48" stroke={primary} strokeWidth="2.2" fill={accent} fillOpacity="0.14" />
          <circle r="22" stroke={accent} strokeWidth="2" />
          <circle r="8" fill={primary} />
        </g>
      )}

      {/* 5. मंगल तोरण मंडला (Mangal Toran Scallop Wreath) */}
      {styleId === 'kalash-ring' && (
        <g fill="none">
          <circle r="184" stroke={accent} strokeWidth="2" />
          <circle r="144" stroke={primary} strokeWidth="2.4" />
          <circle r="96" stroke={accent} strokeWidth="1.8" />
          <circle r="48" stroke={primary} strokeWidth="2" />

          {/* 16 scalloped toran arches */}
          {range(16).map((i) => (
            <g key={`tr-${i}`} transform={`rotate(${i * 22.5})`}>
              <path
                d="M -26,-144 A 26,34 0 0 1 26,-144"
                stroke={primary}
                strokeWidth="2.4"
                fill={accent}
                fillOpacity="0.12"
              />
              <path
                d="M -16,-144 A 16,22 0 0 1 16,-144"
                stroke={accent}
                strokeWidth="1.6"
              />
              <circle cx="0" cy="-164" r="3.6" fill={primary} />
              <polygon
                points="0,-138 11,-116 0,-98 -11,-116"
                stroke={primary}
                strokeWidth="1.6"
                fill={primary}
                fillOpacity="0.14"
              />
            </g>
          ))}

          {/* Inner 8 floral arches */}
          {range(8).map((i) => (
            <g key={`tri-${i}`} transform={`rotate(${i * 45})`}>
              <path
                d="M 0,-48 Q 22,-72 0,-94 Q -22,-72 0,-48 Z"
                stroke={accent}
                strokeWidth="2"
                fill={accent}
                fillOpacity="0.18"
              />
            </g>
          ))}
          <circle r="16" stroke={primary} strokeWidth="2" fill={primary} fillOpacity="0.22" />
        </g>
      )}

      {/* 6. राजवाडी जाळी मंडला (Royal Jaali Filigree) */}
      {styleId === 'royal-jaali' && (
        <g fill="none">
          <circle r="186" stroke={primary} strokeWidth="2.5" />
          <circle r="176" stroke={accent} strokeWidth="1.6" />
          <circle r="130" stroke={accent} strokeWidth="1.8" />
          <circle r="76" stroke={primary} strokeWidth="2" />

          {/* 12 overlapping palace filigree circles */}
          {range(12).map((i) => (
            <g key={`rj-${i}`} transform={`rotate(${i * 30})`}>
              <circle
                cx="0"
                cy="-104"
                r="52"
                stroke={primary}
                strokeWidth="1.8"
                fill={accent}
                fillOpacity="0.05"
              />
              <path
                d="M 0,-132 Q 16,-156 0,-176 Q -16,-156 0,-132 Z"
                stroke={accent}
                strokeWidth="2"
                fill={primary}
                fillOpacity="0.16"
              />
              <circle cx="0" cy="-154" r="3.2" fill={accent} />
            </g>
          ))}

          {/* Inner 12-petal rosette */}
          {range(12).map((i) => (
            <g key={`rji-${i}`} transform={`rotate(${i * 30 + 15})`}>
              <path
                d="M 0,-22 Q 14,-48 0,-74 Q -14,-48 0,-22 Z"
                stroke={primary}
                strokeWidth="1.8"
                fill={accent}
                fillOpacity="0.16"
              />
            </g>
          ))}

          <circle r="22" stroke={primary} strokeWidth="2.2" fill={primary} fillOpacity="0.18" />
          <circle r="9" fill={accent} />
        </g>
      )}

      {/* 7. शुभ रांगोळी मंडला (Shubh Rangoli Bloom) */}
      {styleId === 'rangoli-bloom' && (
        <g fill="none">
          <circle r="178" stroke={accent} strokeWidth="2" strokeDasharray="4 6" />
          <circle r="122" stroke={primary} strokeWidth="2" />
          <circle r="64" stroke={accent} strokeWidth="2" />

          {/* 12 Festive Rangoli pointed star-petals */}
          {range(12).map((i) => (
            <g key={`rb-${i}`} transform={`rotate(${i * 30})`}>
              <path
                d="M 0,-64 C 24,-96 28,-132 0,-178 C -28,-132 -24,-96 0,-64 Z"
                stroke={primary}
                strokeWidth="2.2"
                fill={primary}
                fillOpacity="0.09"
              />
              <path
                d="M 0,-84 C 12,-106 14,-130 0,-156 C -14,-130 -12,-106 0,-84 Z"
                stroke={accent}
                strokeWidth="1.6"
                fill={accent}
                fillOpacity="0.16"
              />
              <circle cx="0" cy="-186" r="4.5" fill={primary} />
            </g>
          ))}

          {/* 24 outer pearl dots */}
          {range(24).map((i) => (
            <circle
              key={`rbp-${i}`}
              cx={Math.cos((i * Math.PI) / 12 + Math.PI / 24) * 168}
              cy={Math.sin((i * Math.PI) / 12 + Math.PI / 24) * 168}
              r="3"
              fill={accent}
            />
          ))}

          {/* Inner 6-petal flower */}
          {range(6).map((i) => (
            <g key={`rbi-${i}`} transform={`rotate(${i * 60})`}>
              <ellipse
                cx="0"
                cy="-34"
                rx="13"
                ry="26"
                stroke={primary}
                strokeWidth="2"
                fill={accent}
                fillOpacity="0.18"
              />
            </g>
          ))}
          <circle r="12" fill={primary} />
        </g>
      )}

      {/* 8. श्री यंत्र मंडला (Shree Yantra Sacred Geometry) */}
      {styleId === 'shree-yantra' && (
        <g fill="none">
          <circle r="186" stroke={primary} strokeWidth="2.4" />
          <circle r="174" stroke={accent} strokeWidth="2" />
          <circle r="134" stroke={primary} strokeWidth="2.2" />
          <circle r="102" stroke={accent} strokeWidth="1.8" />

          {/* Outer 16 lotus petals */}
          {range(16).map((i) => (
            <g key={`syo-${i}`} transform={`rotate(${i * 22.5})`}>
              <path
                d="M -18,-134 Q 0,-174 18,-134"
                stroke={primary}
                strokeWidth="2"
                fill={accent}
                fillOpacity="0.14"
              />
            </g>
          ))}

          {/* Inner 8 lotus petals */}
          {range(8).map((i) => (
            <g key={`syi-${i}`} transform={`rotate(${i * 45})`}>
              <path
                d="M -22,-102 Q 0,-136 22,-102"
                stroke={accent}
                strokeWidth="2"
                fill={primary}
                fillOpacity="0.12"
              />
            </g>
          ))}

          {/* Sacred interlocking triangles */}
          <polygon
            points="0,-96 84,50 -84,50"
            stroke={primary}
            strokeWidth="2.4"
            fill={accent}
            fillOpacity="0.08"
          />
          <polygon
            points="0,96 84,-50 -84,-50"
            stroke={primary}
            strokeWidth="2.4"
            fill={primary}
            fillOpacity="0.06"
          />
          <polygon
            points="0,-68 60,36 -60,36"
            stroke={accent}
            strokeWidth="2"
          />
          <polygon
            points="0,68 60,-36 -60,-36"
            stroke={accent}
            strokeWidth="2"
          />
          <polygon
            points="0,-40 35,21 -35,21"
            stroke={primary}
            strokeWidth="1.8"
          />
          <polygon
            points="0,40 35,-21 -35,-21"
            stroke={primary}
            strokeWidth="1.8"
          />
          <circle r="6" fill={primary} />
        </g>
      )}
    </svg>
  );
};
