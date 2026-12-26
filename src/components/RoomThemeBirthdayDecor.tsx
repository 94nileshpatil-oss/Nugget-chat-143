import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { RoomThemeDefinition } from '../lib/roomThemeAssets';

interface RoomThemeBirthdayDecorProps {
  theme: RoomThemeDefinition;
  variant?: 'stage' | 'card';
}

interface GarlandBulb {
  id: string;
  cx: number;
  cy: number;
  color: string;
  radius: number;
}

interface FoilStreamer {
  id: string;
  leftPct: number;
  topPct: number;
  widthPx: number;
  heightPx: number;
  color: string;
  rotateDeg: number;
  delaySec: number;
  durationSec: number;
}

const GARLAND_BULBS: GarlandBulb[] = [
  { id: 'gb-1', cx: 38, cy: 18, color: '#fbbf24', radius: 3.1 },
  { id: 'gb-2', cx: 82, cy: 27, color: '#f472b6', radius: 2.8 },
  { id: 'gb-3', cx: 128, cy: 33, color: '#fde68a', radius: 3.2 },
  { id: 'gb-4', cx: 174, cy: 36, color: '#38bdf8', radius: 2.7 },
  { id: 'gb-5', cx: 200, cy: 37, color: '#fbbf24', radius: 3.6 },
  { id: 'gb-6', cx: 226, cy: 36, color: '#f472b6', radius: 2.7 },
  { id: 'gb-7', cx: 272, cy: 33, color: '#fde68a', radius: 3.2 },
  { id: 'gb-8', cx: 318, cy: 27, color: '#a78bfa', radius: 2.8 },
  { id: 'gb-9', cx: 362, cy: 18, color: '#fbbf24', radius: 3.1 },
];

const FOIL_STREAMERS: FoilStreamer[] = [
  { id: 'fs-1', leftPct: 9, topPct: 16, widthPx: 4, heightPx: 11, color: 'rgba(251, 191, 36, 0.55)', rotateDeg: 24, delaySec: 0.1, durationSec: 5.4 },
  { id: 'fs-2', leftPct: 19, topPct: 28, widthPx: 5, heightPx: 5, color: 'rgba(244, 114, 182, 0.55)', rotateDeg: 45, delaySec: 1.2, durationSec: 6.1 },
  { id: 'fs-3', leftPct: 31, topPct: 12, widthPx: 3, heightPx: 10, color: 'rgba(253, 224, 71, 0.5)', rotateDeg: -22, delaySec: 0.6, durationSec: 5.8 },
  { id: 'fs-4', leftPct: 68, topPct: 14, widthPx: 4, heightPx: 10, color: 'rgba(192, 132, 252, 0.52)', rotateDeg: 32, delaySec: 1.7, durationSec: 5.6 },
  { id: 'fs-5', leftPct: 81, topPct: 26, widthPx: 5, heightPx: 5, color: 'rgba(56, 189, 248, 0.5)', rotateDeg: 45, delaySec: 0.4, durationSec: 6.4 },
  { id: 'fs-6', leftPct: 90, topPct: 17, widthPx: 4, heightPx: 11, color: 'rgba(251, 191, 36, 0.55)', rotateDeg: -28, delaySec: 1.9, durationSec: 5.2 },
  { id: 'fs-7', leftPct: 14, topPct: 68, widthPx: 4, heightPx: 9, color: 'rgba(249, 168, 212, 0.42)', rotateDeg: 18, delaySec: 2.3, durationSec: 6.5 },
  { id: 'fs-8', leftPct: 86, topPct: 64, widthPx: 4, heightPx: 9, color: 'rgba(253, 224, 71, 0.42)', rotateDeg: -19, delaySec: 1.1, durationSec: 6.2 },
];

type BirthdayMotifKind =
  | 'royal_gala'
  | 'crown'
  | 'butterfly'
  | 'fireworks'
  | 'gift'
  | 'cake_party';

function resolveBirthdayMotifKind(theme: RoomThemeDefinition): BirthdayMotifKind {
  if (theme.id === 'bday_royal_gold_gala') return 'royal_gala';
  if (theme.id === 'bday_kawaii_neon_crown' || theme.id === 'bday_vip_champagne_crown') {
    return 'crown';
  }
  if (theme.id === 'bday_midnight_fireworks') return 'fireworks';
  if (theme.id === 'bday_starlight_gift_box' || theme.id === 'bday_cosmic_gift_box') {
    return 'gift';
  }
  if (theme.particlePreset === 'butterfly_crystal') return 'butterfly';
  return 'cake_party';
}

function getMotifStrokeColor(theme: RoomThemeDefinition): string {
  if (theme.id === 'bday_vip_champagne_crown') return '#6ee7b7';
  if (theme.id === 'bday_starlight_gift_box' || theme.id === 'bday_royal_gold_gala') {
    return '#fbbf24';
  }
  if (theme.id === 'bday_rainbow_arcade_party') return '#38bdf8';
  return '#f472b6';
}

export const RoomThemeBirthdayDecor: React.FC<RoomThemeBirthdayDecorProps> = ({
  theme,
  variant = 'stage',
}) => {
  const shouldReduceMotion = useReducedMotion();
  if (!theme.isBirthdaySpecial) return null;

  const isStage = variant === 'stage';
  const motif = resolveBirthdayMotifKind(theme);
  const accentStroke = getMotifStrokeColor(theme);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Top Celebration Spotlight Beams */}
      <div
        className="absolute -top-10 left-1/2 -translate-x-1/2 w-[130%] h-[58%] opacity-45"
        style={{
          background:
            'conic-gradient(from 180deg at 50% 0%, transparent 132deg, rgba(251, 191, 36, 0.16) 158deg, rgba(244, 114, 182, 0.18) 180deg, rgba(168, 85, 247, 0.16) 202deg, transparent 228deg)',
        }}
      />

      {/* Side Velvet Drape Shadows on Gala / Crown Stages */}
      {(motif === 'royal_gala' || motif === 'crown') && (
        <>
          <div
            className="absolute inset-y-0 left-0 w-1/4 opacity-55"
            style={{
              background:
                'radial-gradient(ellipse at 0% 25%, rgba(190, 24, 93, 0.24), transparent 72%)',
            }}
          />
          <div
            className="absolute inset-y-0 right-0 w-1/4 opacity-55"
            style={{
              background:
                'radial-gradient(ellipse at 100% 25%, rgba(245, 158, 11, 0.2), transparent 72%)',
            }}
          />
        </>
      )}

      {/* Curved Gold Fairy-Light Festoon & Pennant Garland along Top */}
      <svg
        viewBox="0 0 400 54"
        preserveAspectRatio="none"
        className={`absolute top-0 inset-x-0 w-full ${
          isStage ? 'h-16 sm:h-20 opacity-80' : 'h-7 opacity-90'
        }`}
      >
        <defs>
          <linearGradient id={`bday-wire-${variant}-${theme.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(251, 191, 36, 0.2)" />
            <stop offset="50%" stopColor="rgba(253, 224, 71, 0.78)" />
            <stop offset="100%" stopColor="rgba(244, 114, 182, 0.25)" />
          </linearGradient>
        </defs>

        {/* Draped golden wire */}
        <path
          d="M 0 6 Q 200 48 400 6"
          fill="none"
          stroke={`url(#bday-wire-${variant}-${theme.id})`}
          strokeWidth={isStage ? '1.35' : '1.8'}
        />
        {/* Delicate pennant flags */}
        <path
          d="M 55 21 L 63 31 L 71 23 Z M 145 33 L 152 43 L 160 35 Z M 240 35 L 248 43 L 255 33 Z M 329 23 L 337 31 L 345 21 Z"
          fill="rgba(244, 114, 182, 0.34)"
          stroke="rgba(253, 224, 71, 0.45)"
          strokeWidth="0.7"
        />
        {/* Glowing fairy bulbs */}
        {GARLAND_BULBS.map((bulb) => (
          <g key={bulb.id}>
            <circle
              cx={bulb.cx}
              cy={bulb.cy}
              r={bulb.radius * (isStage ? 2.4 : 2.8)}
              fill={bulb.color}
              opacity="0.24"
            />
            <circle
              cx={bulb.cx}
              cy={bulb.cy}
              r={bulb.radius * (isStage ? 0.9 : 1.1)}
              fill={bulb.color}
              opacity="0.95"
            />
          </g>
        ))}
      </svg>

      {/* Center Stage Theme-Specific Birthday Vector Artwork */}
      <div
        className={`absolute inset-x-0 flex items-center justify-center ${
          isStage ? 'top-[13%] h-[36%] opacity-[0.22]' : 'inset-0 opacity-[0.38]'
        }`}
      >
        {motif === 'royal_gala' && (
          <svg viewBox="0 0 240 160" className="w-60 h-40 max-w-[75%] drop-shadow-[0_0_24px_rgba(251,191,36,0.45)]" fill="none">
            {/* Chandelier silhouette */}
            <line x1="120" y1="0" x2="120" y2="26" stroke="#fde68a" strokeWidth="2.2" />
            <path d="M72 48 Q120 72 168 48" stroke="#fbbf24" strokeWidth="2" />
            <path d="M52 72 Q120 102 188 72" stroke="#fbbf24" strokeWidth="2.2" />
            <path d="M88 30 L120 18 L152 30" stroke="#fde68a" strokeWidth="1.6" />
            {[56, 86, 120, 154, 184].map((xPos, idx) => (
              <g key={`chand-${xPos}`}>
                <ellipse cx={xPos} cy={idx === 2 ? 44 : 62} rx="4" ry="7" fill="#fde68a" opacity="0.85" />
                <circle cx={xPos} cy={idx === 2 ? 36 : 54} r="5.5" fill="#fbbf24" opacity="0.35" />
              </g>
            ))}
            {/* Tiered cake silhouette */}
            <rect x="88" y="122" width="64" height="22" rx="6" fill="rgba(251,191,36,0.22)" stroke="#fbbf24" strokeWidth="1.8" />
            <rect x="100" y="102" width="40" height="20" rx="5" fill="rgba(244,114,182,0.22)" stroke="#fde68a" strokeWidth="1.6" />
            <line x1="112" y1="90" x2="112" y2="102" stroke="#fde68a" strokeWidth="2" />
            <line x1="120" y1="86" x2="120" y2="102" stroke="#fde68a" strokeWidth="2" />
            <line x1="128" y1="90" x2="128" y2="102" stroke="#fde68a" strokeWidth="2" />
            <circle cx="112" cy="87" r="2.6" fill="#fde047" />
            <circle cx="120" cy="83" r="3" fill="#fde047" />
            <circle cx="128" cy="87" r="2.6" fill="#fde047" />
          </svg>
        )}

        {motif === 'crown' && (
          <svg viewBox="0 0 220 140" className="w-56 h-36 max-w-[70%]" fill="none">
            <circle cx="110" cy="72" r="56" stroke={accentStroke} strokeWidth="1.2" strokeDasharray="4 6" opacity="0.55" />
            <path
              d="M46 98 L36 44 L76 68 L110 26 L144 68 L184 44 L174 98 Z"
              fill="rgba(251, 191, 36, 0.16)"
              stroke="#fde68a"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <rect x="46" y="102" width="128" height="12" rx="6" fill="rgba(244,114,182,0.28)" stroke={accentStroke} strokeWidth="2" />
            <circle cx="36" cy="40" r="4.5" fill="#fde047" />
            <circle cx="110" cy="21" r="5.5" fill={accentStroke} />
            <circle cx="184" cy="40" r="4.5" fill="#fde047" />
          </svg>
        )}

        {motif === 'butterfly' && (
          <svg viewBox="0 0 240 150" className="w-60 h-38 max-w-[75%]" fill="none">
            {/* Left butterfly */}
            <g transform="translate(46, 36) rotate(-14)">
              <path d="M22 22 C6 4, -4 14, 6 28 C-2 36, 8 46, 22 32 Z" fill="rgba(244,114,182,0.24)" stroke="#f9a8d4" strokeWidth="1.8" />
              <path d="M22 22 C38 4, 48 14, 38 28 C46 36, 36 46, 22 32 Z" fill="rgba(56,189,248,0.24)" stroke="#93c5fd" strokeWidth="1.8" />
              <line x1="22" y1="16" x2="22" y2="38" stroke="#fde68a" strokeWidth="2" strokeLinecap="round" />
            </g>
            {/* Right butterfly */}
            <g transform="translate(152, 32) rotate(14)">
              <path d="M22 22 C6 4, -4 14, 6 28 C-2 36, 8 46, 22 32 Z" fill="rgba(192,132,252,0.24)" stroke="#d8b4fe" strokeWidth="1.8" />
              <path d="M22 22 C38 4, 48 14, 38 28 C46 36, 36 46, 22 32 Z" fill="rgba(244,114,182,0.24)" stroke="#f9a8d4" strokeWidth="1.8" />
              <line x1="22" y1="16" x2="22" y2="38" stroke="#fde68a" strokeWidth="2" strokeLinecap="round" />
            </g>
            {/* Center frosted cake outline */}
            <rect x="92" y="106" width="56" height="24" rx="7" fill="rgba(244,114,182,0.2)" stroke="#f9a8d4" strokeWidth="1.8" />
            <path d="M92 114 Q102 121 111 114 Q120 121 129 114 Q138 121 148 114" stroke="#fde68a" strokeWidth="1.6" />
            <line x1="120" y1="90" x2="120" y2="106" stroke="#fde68a" strokeWidth="2.2" />
            <circle cx="120" cy="86" r="3.5" fill="#fde047" />
          </svg>
        )}

        {motif === 'fireworks' && (
          <svg viewBox="0 0 240 150" className="w-60 h-38 max-w-[75%]" fill="none">
            {/* Left firework burst */}
            <g transform="translate(68, 52)">
              {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
                <line
                  key={`fw-l-${deg}`}
                  x1="0"
                  y1="0"
                  x2={Math.cos((deg * Math.PI) / 180) * 34}
                  y2={Math.sin((deg * Math.PI) / 180) * 34}
                  stroke={deg % 60 === 0 ? '#fbbf24' : '#f472b6'}
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeDasharray="16 6"
                />
              ))}
              <circle cx="0" cy="0" r="4" fill="#fde047" />
            </g>
            {/* Right firework burst */}
            <g transform="translate(174, 44)">
              {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((deg) => (
                <line
                  key={`fw-r-${deg}`}
                  x1="0"
                  y1="0"
                  x2={Math.cos((deg * Math.PI) / 180) * 28}
                  y2={Math.sin((deg * Math.PI) / 180) * 28}
                  stroke={deg % 72 === 0 ? '#38bdf8' : '#fbbf24'}
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeDasharray="12 5"
                />
              ))}
              <circle cx="0" cy="0" r="3.5" fill="#f472b6" />
            </g>
          </svg>
        )}

        {motif === 'gift' && (
          <svg viewBox="0 0 220 140" className="w-56 h-36 max-w-[70%]" fill="none">
            <circle cx="110" cy="70" r="52" fill="rgba(251,191,36,0.08)" stroke="rgba(251,191,36,0.35)" strokeWidth="1.2" />
            <rect x="74" y="64" width="72" height="54" rx="8" fill="rgba(244,114,182,0.18)" stroke="#fbbf24" strokeWidth="2.1" />
            <rect x="68" y="50" width="84" height="16" rx="5" fill="rgba(251,191,36,0.2)" stroke="#fde68a" strokeWidth="2" />
            <line x1="110" y1="50" x2="110" y2="118" stroke="#fde68a" strokeWidth="3.5" />
            <path d="M110 50 C96 30, 76 34, 86 50 Z M110 50 C124 30, 144 34, 134 50 Z" fill="rgba(251,191,36,0.28)" stroke="#fde68a" strokeWidth="2" />
          </svg>
        )}

        {motif === 'cake_party' && (
          <svg viewBox="0 0 220 140" className="w-56 h-36 max-w-[70%]" fill="none">
            <rect x="68" y="96" width="84" height="26" rx="7" fill="rgba(244,114,182,0.2)" stroke="#f472b6" strokeWidth="2" />
            <rect x="82" y="72" width="56" height="24" rx="6" fill="rgba(251,191,36,0.18)" stroke="#fde68a" strokeWidth="1.9" />
            <path d="M68 106 Q80 113 92 106 Q104 113 116 106 Q128 113 140 106 L152 106" stroke="#fde68a" strokeWidth="1.6" />
            <line x1="96" y1="56" x2="96" y2="72" stroke="#fde68a" strokeWidth="2.2" />
            <line x1="110" y1="50" x2="110" y2="72" stroke="#fde68a" strokeWidth="2.2" />
            <line x1="124" y1="56" x2="124" y2="72" stroke="#fde68a" strokeWidth="2.2" />
            <circle cx="96" cy="52" r="3" fill="#fde047" />
            <circle cx="110" cy="46" r="3.4" fill="#fb7185" />
            <circle cx="124" cy="52" r="3" fill="#fde047" />
          </svg>
        )}
      </div>

      {/* Gentle Floating Foil Confetti Streamers (Stage only, respects reduced-motion) */}
      {isStage &&
        !shouldReduceMotion &&
        FOIL_STREAMERS.map((st) => (
          <motion.span
            key={st.id}
            initial={{ opacity: 0.35, y: 0 }}
            animate={{
              opacity: [0.35, 0.85, 0.35],
              y: [0, 14, 0],
            }}
            transition={{
              duration: st.durationSec,
              delay: st.delaySec,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="absolute rounded-xs"
            style={{
              left: `${st.leftPct}%`,
              top: `${st.topPct}%`,
              width: `${st.widthPx}px`,
              height: `${st.heightPx}px`,
              backgroundColor: st.color,
              transform: `rotate(${st.rotateDeg}deg)`,
              boxShadow: `0 0 8px ${st.color}`,
            }}
          />
        ))}
    </div>
  );
};
