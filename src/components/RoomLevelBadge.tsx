import React, { useId } from 'react';

export interface RoomLevelProgress {
  level: number;
  currentXp: number;
  levelStartXp: number;
  nextLevelXp: number;
  progressRatio: number;
}

const ROOM_LEVEL_THRESHOLDS = [0, 500, 1500, 3500, 7000, 12000] as const;

export function computeRoomLevelProgress(rawXp: number): RoomLevelProgress {
  const safeXp = Math.max(0, Math.floor(Number.isFinite(rawXp) ? rawXp : 0));

  for (let i = ROOM_LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    const startXp = ROOM_LEVEL_THRESHOLDS[i];
    if (safeXp >= startXp) {
      if (i < ROOM_LEVEL_THRESHOLDS.length - 1) {
        const nextXp = ROOM_LEVEL_THRESHOLDS[i + 1];
        const span = Math.max(1, nextXp - startXp);
        return {
          level: i + 1,
          currentXp: safeXp,
          levelStartXp: startXp,
          nextLevelXp: nextXp,
          progressRatio: Math.min(1, Math.max(0, (safeXp - startXp) / span)),
        };
      }
      // Level 6+ scales cleanly every +6,000 XP
      const extraLevels = Math.floor((safeXp - startXp) / 6000);
      const level = ROOM_LEVEL_THRESHOLDS.length + extraLevels;
      const levelStartXp = startXp + extraLevels * 6000;
      const nextLevelXp = levelStartXp + 6000;
      return {
        level,
        currentXp: safeXp,
        levelStartXp,
        nextLevelXp,
        progressRatio: Math.min(1, Math.max(0, (safeXp - levelStartXp) / 6000)),
      };
    }
  }

  return {
    level: 1,
    currentXp: 0,
    levelStartXp: 0,
    nextLevelXp: 500,
    progressRatio: 0,
  };
}

interface RoomLevelBadgeProps {
  level: number;
  size?: 'header' | 'lg';
  className?: string;
}

/**
 * Winged Crown Shield Room Level Badge
 * Vector-crisp emblem featuring icy silver wings, golden crown with purple gems,
 * metallic shield with centered golden level numeral, and curved purple LEVEL UP banner.
 */
export const RoomLevelBadge: React.FC<RoomLevelBadgeProps> = ({
  level,
  size = 'header',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const wingGradId = `rlb-wing-${uid}`;
  const shieldRimId = `rlb-rim-${uid}`;
  const shieldCoreId = `rlb-core-${uid}`;
  const crownGradId = `rlb-crown-${uid}`;
  const numGradId = `rlb-num-${uid}`;
  const ribbonGradId = `rlb-ribbon-${uid}`;

  const safeLevel = Math.max(1, Math.floor(Number.isFinite(level) ? level : 1));
  const numFontSize = safeLevel >= 100 ? 25 : safeLevel >= 10 ? 32 : 40;
  const sizeClass = size === 'lg' ? 'w-20 h-[72px]' : 'w-12 h-11';

  return (
    <svg
      viewBox="4 8 112 100"
      className={`${sizeClass} overflow-visible drop-shadow-[0_3px_8px_rgba(0,0,0,0.7)] select-none ${className}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={wingGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="50%" stopColor="#e0f2fe" />
          <stop offset="100%" stopColor="#60a5fa" />
        </linearGradient>

        <linearGradient id={shieldRimId} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>

        <linearGradient id={shieldCoreId} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="50%" stopColor="#334155" />
          <stop offset="100%" stopColor="#1e1b4b" />
        </linearGradient>

        <linearGradient id={crownGradId} x1="0.5" y1="0" x2="0.5" y2="1">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="45%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>

        <linearGradient id={numGradId} x1="0.5" y1="0" x2="0.5" y2="1">
          <stop offset="0%" stopColor="#fefce8" />
          <stop offset="38%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>

        <linearGradient id={ribbonGradId} x1="0" y1="0.5" x2="1" y2="0.5">
          <stop offset="0%" stopColor="#7e22ce" />
          <stop offset="28%" stopColor="#c026d3" />
          <stop offset="50%" stopColor="#a855f7" />
          <stop offset="72%" stopColor="#c026d3" />
          <stop offset="100%" stopColor="#7e22ce" />
        </linearGradient>
      </defs>

      {/* Left Crystal Wings (3 faceted feathers) */}
      <g>
        <path
          d="M36 44 L7 25 C10 37 18 47 33 52 Z"
          fill={`url(#${wingGradId})`}
          stroke="#64748b"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path d="M34 46 L12 31 C16 39 22 45 33 49 Z" fill="#ffffff" fillOpacity="0.6" />
        <path
          d="M35 54 L12 45 C15 54 22 61 34 63 Z"
          fill={`url(#${wingGradId})`}
          stroke="#64748b"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path
          d="M37 65 L18 62 C21 70 28 76 38 76 Z"
          fill={`url(#${wingGradId})`}
          stroke="#64748b"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </g>

      {/* Right Crystal Wings (3 faceted feathers) */}
      <g>
        <path
          d="M84 44 L113 25 C110 37 102 47 87 52 Z"
          fill={`url(#${wingGradId})`}
          stroke="#64748b"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path d="M86 46 L108 31 C104 39 98 45 87 49 Z" fill="#ffffff" fillOpacity="0.6" />
        <path
          d="M85 54 L108 45 C105 54 98 61 86 63 Z"
          fill={`url(#${wingGradId})`}
          stroke="#64748b"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path
          d="M83 65 L102 62 C99 70 92 76 82 76 Z"
          fill={`url(#${wingGradId})`}
          stroke="#64748b"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </g>

      {/* Royal Golden Crown on Top */}
      <g>
        <path
          d="M42 36 L39 18 L50 26 L60 12 L70 26 L81 18 L78 36 C68 38.5 52 38.5 42 36 Z"
          fill={`url(#${crownGradId})`}
          stroke="#92400e"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <circle cx="39" cy="17.5" r="2.5" fill="#fef08a" stroke="#b45309" strokeWidth="0.9" />
        <circle cx="60" cy="12" r="3" fill="#fef08a" stroke="#b45309" strokeWidth="0.9" />
        <circle cx="81" cy="17.5" r="2.5" fill="#fef08a" stroke="#b45309" strokeWidth="0.9" />
        {/* Purple Crown Jewels */}
        <polygon points="60,23.5 64,29 60,33.5 56,29" fill="#9333ea" stroke="#f3e8ff" strokeWidth="0.8" />
        <circle cx="47.5" cy="30.5" r="2" fill="#a855f7" stroke="#f3e8ff" strokeWidth="0.5" />
        <circle cx="72.5" cy="30.5" r="2" fill="#a855f7" stroke="#f3e8ff" strokeWidth="0.5" />
      </g>

      {/* Metallic Shield Outer Bevel */}
      <path
        d="M33 38 L35.5 31 L41.5 37.5 C48.5 39.5 54.5 38.5 60 34.5 C65.5 38.5 71.5 39.5 78.5 37.5 L84.5 31 L87 38 L87 68 C87 86 74 99.5 60 106 C46 99.5 33 86 33 68 Z"
        fill={`url(#${shieldRimId})`}
        stroke="#334155"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Metallic Shield Inner Plate */}
      <path
        d="M38.5 42.5 C47 44 53.5 43 60 40 C66.5 43 73 44 81.5 42.5 L81.5 67.5 C81.5 82 71 93.5 60 99 C49 93.5 38.5 82 38.5 67.5 Z"
        fill={`url(#${shieldCoreId})`}
        stroke="#e2e8f0"
        strokeWidth="1.15"
      />

      {/* Subtle Diagonal Shield Shine */}
      <path
        d="M40 44.5 C48 45.5 54 44.5 60 42 L60 72 C51 79 44 83 40 73 Z"
        fill="#ffffff"
        fillOpacity="0.14"
      />

      {/* Top Shield Ice Gem */}
      <polygon
        points="60,35 63.8,38.5 60,42 56.2,38.5"
        fill="#bae6fd"
        stroke="#f8fafc"
        strokeWidth="0.8"
      />

      {/* Dynamic Bold Golden Level Number */}
      <text
        x="60"
        y="66.5"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={numFontSize}
        fontWeight="900"
        fontFamily="Poppins, system-ui, sans-serif"
        fill={`url(#${numGradId})`}
        stroke="#713f12"
        strokeWidth="2.8"
        paintOrder="stroke"
      >
        {safeLevel}
      </text>

      {/* Curved Purple Ribbon Banner ("LEVEL UP") */}
      <g>
        {/* Left & Right Ribbon Fold Tails */}
        <path
          d="M25 81 L9 78 L15 89 L10 95.5 L30 93 Z"
          fill="#6b21a8"
          stroke="#3b0764"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path
          d="M95 81 L111 78 L105 89 L110 95.5 L90 93 Z"
          fill="#6b21a8"
          stroke="#3b0764"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        {/* Main Curved Ribbon */}
        <path
          d="M24 81 C45 90.5 75 90.5 96 81 L92.5 95.5 C74.5 104 45.5 104 27.5 95.5 Z"
          fill={`url(#${ribbonGradId})`}
          stroke="#f0abfc"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <text
          x="60"
          y="93.5"
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="8.4"
          fontWeight="900"
          letterSpacing="0.55"
          fontFamily="Poppins, system-ui, sans-serif"
          fill="#fef08a"
          stroke="#4c1d95"
          strokeWidth="1.1"
          paintOrder="stroke"
        >
          LEVEL UP
        </text>
      </g>

      {/* Crisp Sparkles */}
      <path d="M60 6 L61.4 9.6 L65 11 L61.4 12.4 L60 16 L58.6 12.4 L55 11 L58.6 9.6 Z" fill="#ffffff" />
      <path d="M83 11 L84 13.6 L86.6 14.6 L84 15.6 L83 18.2 L82 15.6 L79.4 14.6 L82 13.6 Z" fill="#ffffff" />
      <path d="M86 27 L86.8 29.2 L89 30 L86.8 30.8 L86 33 L85.2 30.8 L83 30 L85.2 29.2 Z" fill="#ffffff" fillOpacity="0.95" />
    </svg>
  );
};
