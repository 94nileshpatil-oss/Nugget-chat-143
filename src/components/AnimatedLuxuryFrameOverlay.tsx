import React from 'react';
import { motion } from 'framer-motion';

interface AnimatedLuxuryFrameOverlayProps {
  frameId: string;
  fitBox?: boolean;
}

/**
 * Renders latest animated luxury SVG + Framer Motion avatar frames (`anim_*`).
 * Designed to fit cleanly around any circular avatar size using percentage positioning.
 */
export const AnimatedLuxuryFrameOverlay: React.FC<AnimatedLuxuryFrameOverlayProps> = ({
  frameId,
  fitBox = false,
}) => {
  const uidSuffix = React.useId().replace(/:/g, '');
  const fitBoxCls = 'absolute inset-0 w-full h-full pointer-events-none z-[2] flex items-center justify-center overflow-hidden';

  switch (frameId) {
    // 1. CELESTIAL FIRE PHOENIX — Flapping Golden-Crimson Wings + Rotating Solar Halo
    case 'anim_celestial_phoenix':
      return (
        <div className={fitBox ? fitBoxCls : 'absolute -inset-[26%] w-[152%] h-[152%] pointer-events-none z-20 flex items-center justify-center'}>
          {/* Rotating Solar Ember Orbit */}
          <motion.svg
            viewBox="0 0 120 120"
            animate={{ rotate: 360 }}
            transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 w-full h-full drop-shadow-[0_0_8px_rgba(249,115,22,0.8)]"
          >
            <defs>
              <linearGradient id={`phxRing-${uidSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FDE047" />
                <stop offset="50%" stopColor="#F97316" />
                <stop offset="100%" stopColor="#E11D48" />
              </linearGradient>
            </defs>
            <circle
              cx="60"
              cy="60"
              r="39.5"
              fill="none"
              stroke={`url(#phxRing-${uidSuffix})`}
              strokeWidth="4.5"
              strokeDasharray="18 6 8 6"
            />
            <circle cx="60" cy="18" r="2.6" fill="#FEF08A" />
            <circle cx="102" cy="60" r="2.2" fill="#FB923C" />
            <circle cx="60" cy="102" r="2.6" fill="#F43F5E" />
            <circle cx="18" cy="60" r="2.2" fill="#FDE047" />
          </motion.svg>

          {/* Breathing Phoenix Wings & Crown Crest */}
          <motion.svg
            viewBox="0 0 120 120"
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 w-full h-full drop-shadow-[0_2px_10px_rgba(225,29,72,0.75)]"
          >
            <defs>
              <linearGradient id={`phxWing-${uidSuffix}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="55%" stopColor="#FB923C" />
                <stop offset="100%" stopColor="#BE123C" />
              </linearGradient>
            </defs>
            <circle
              cx="60"
              cy="60"
              r="37"
              fill="none"
              stroke={`url(#phxWing-${uidSuffix})`}
              strokeWidth="2.4"
            />
            {/* Left Flaming Wing */}
            <path
              d="M23 64 C9 52, 8 30, 22 18 C19 30, 25 36, 32 38 C20 38, 15 48, 25 56 Z"
              fill={`url(#phxWing-${uidSuffix})`}
              stroke="#FEF9C3"
              strokeWidth="0.9"
            />
            {/* Right Flaming Wing */}
            <path
              d="M97 64 C111 52, 112 30, 98 18 C101 30, 95 36, 88 38 C100 38, 105 48, 95 56 Z"
              fill={`url(#phxWing-${uidSuffix})`}
              stroke="#FEF9C3"
              strokeWidth="0.9"
            />
            {/* Top Flame Plume */}
            <path
              d="M52 22 Q60 6 68 22 Q60 17 52 22 Z"
              fill="#FDE047"
              stroke="#FB7185"
              strokeWidth="1"
            />
            {/* Bottom Ruby Tail Gem */}
            <polygon
              points="60,92 66,101 60,111 54,101"
              fill="#F43F5E"
              stroke="#FEF08A"
              strokeWidth="1.3"
            />
          </motion.svg>
        </div>
      );

    // 2. ROYAL GALAXY CROWN — Orbiting Nebula Constellation + Floating Sapphire Crown
    case 'anim_royal_galaxy_crown':
      return (
        <div className={fitBox ? fitBoxCls : 'absolute -inset-[26%] w-[152%] h-[152%] pointer-events-none z-20 flex items-center justify-center'}>
          {/* Rotating Stardust Ring */}
          <motion.svg
            viewBox="0 0 120 120"
            animate={{ rotate: -360 }}
            transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 w-full h-full drop-shadow-[0_0_10px_rgba(99,102,241,0.85)]"
          >
            <defs>
              <linearGradient id={`galRing-${uidSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="50%" stopColor="#A855F7" />
                <stop offset="100%" stopColor="#F472B6" />
              </linearGradient>
            </defs>
            <circle
              cx="60"
              cy="62"
              r="39"
              fill="none"
              stroke={`url(#galRing-${uidSuffix})`}
              strokeWidth="4.2"
            />
            <circle
              cx="60"
              cy="62"
              r="43"
              fill="none"
              stroke="#BAE6FD"
              strokeOpacity="0.65"
              strokeWidth="1.2"
              strokeDasharray="4 8"
            />
            <circle cx="20" cy="46" r="2.4" fill="#E0F2FE" />
            <circle cx="100" cy="76" r="2.4" fill="#FBCFE8" />
            <circle cx="38" cy="99" r="2" fill="#FDE047" />
          </motion.svg>

          {/* Floating Imperial Crown at Top */}
          <motion.svg
            viewBox="0 0 120 120"
            animate={{ y: [0, -2.5, 0] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 w-full h-full drop-shadow-[0_2px_8px_rgba(250,204,21,0.8)]"
          >
            <path
              d="M39 27 L44 12 L53 21 L60 8 L67 21 L76 12 L81 27 Z"
              fill="#FACC15"
              stroke="#FEF9C3"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <circle cx="60" cy="8" r="2.5" fill="#38BDF8" stroke="#FFF" strokeWidth="0.8" />
            <circle cx="44" cy="12" r="1.8" fill="#F472B6" />
            <circle cx="76" cy="12" r="1.8" fill="#F472B6" />
            {/* Bottom Star Crest */}
            <polygon
              points="60,95 62.5,101 69,101.5 64,105.5 65.5,112 60,108.5 54.5,112 56,105.5 51,101.5 57.5,101"
              fill="#38BDF8"
              stroke="#FEF08A"
              strokeWidth="1"
            />
          </motion.svg>
        </div>
      );

    // 3. CYBER HOLOGRAM PULSE — Counter-Rotating Neon Cyan/Magenta HUD Tech Arcs
    case 'anim_cyber_hologram':
      return (
        <div className={fitBox ? fitBoxCls : 'absolute -inset-[24%] w-[148%] h-[148%] pointer-events-none z-20 flex items-center justify-center'}>
          {/* Outer Clockwise Cyan HUD Arc */}
          <motion.svg
            viewBox="0 0 120 120"
            animate={{ rotate: 360 }}
            transition={{ duration: 6.5, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 w-full h-full drop-shadow-[0_0_9px_rgba(34,211,238,0.9)]"
          >
            <circle
              cx="60"
              cy="60"
              r="42"
              fill="none"
              stroke="#22D3EE"
              strokeWidth="3"
              strokeDasharray="34 14 12 14"
              strokeLinecap="round"
            />
            <circle cx="60" cy="18" r="3" fill="#67E8F9" />
            <circle cx="60" cy="102" r="3" fill="#67E8F9" />
          </motion.svg>

          {/* Inner Counter-Clockwise Magenta HUD Arc */}
          <motion.svg
            viewBox="0 0 120 120"
            animate={{ rotate: -360 }}
            transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 w-full h-full drop-shadow-[0_0_9px_rgba(232,121,249,0.85)]"
          >
            <circle
              cx="60"
              cy="60"
              r="37.5"
              fill="none"
              stroke="#E879F9"
              strokeWidth="3.2"
              strokeDasharray="24 10 6 10"
              strokeLinecap="round"
            />
            <polygon points="102,60 96,56 96,64" fill="#F472B6" />
            <polygon points="18,60 24,56 24,64" fill="#22D3EE" />
          </motion.svg>
        </div>
      );

    // 4. SAKURA CRYSTAL BUTTERFLY — Fluttering Rose-Gold Butterflies & Pearl Ring
    case 'anim_sakura_butterfly':
      return (
        <div className={fitBox ? fitBoxCls : 'absolute -inset-[25%] w-[150%] h-[150%] pointer-events-none z-20 flex items-center justify-center'}>
          {/* Shimmering Rose-Pearl Ring */}
          <motion.svg
            viewBox="0 0 120 120"
            animate={{ rotate: 360 }}
            transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 w-full h-full drop-shadow-[0_0_8px_rgba(244,114,182,0.75)]"
          >
            <defs>
              <linearGradient id={`sakRing-${uidSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FBCFE8" />
                <stop offset="50%" stopColor="#F472B6" />
                <stop offset="100%" stopColor="#FDE68A" />
              </linearGradient>
            </defs>
            <circle
              cx="60"
              cy="60"
              r="38.5"
              fill="none"
              stroke={`url(#sakRing-${uidSuffix})`}
              strokeWidth="4.2"
            />
            <circle cx="24" cy="46" r="2.2" fill="#FFF1F2" />
            <circle cx="96" cy="74" r="2.2" fill="#FFF1F2" />
            <circle cx="60" cy="99" r="2.5" fill="#FBCFE8" />
          </motion.svg>

          {/* Fluttering Top-Right & Bottom-Left Butterflies */}
          <motion.svg
            viewBox="0 0 120 120"
            animate={{ scale: [1, 1.06, 1], rotate: [-1.5, 1.5, -1.5] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 w-full h-full drop-shadow-[0_2px_7px_rgba(236,72,153,0.8)]"
          >
            {/* Top-Right Crystal Butterfly */}
            <g transform="translate(88, 26) rotate(22)">
              <path
                d="M0 0 C-10 -12, -16 -2, -4 3 C-14 8, -8 15, 0 5 C8 15, 14 8, 4 3 C16 -2, 10 -12, 0 0 Z"
                fill="#F472B6"
                stroke="#FFF1F2"
                strokeWidth="1"
              />
            </g>
            {/* Bottom-Left Crystal Butterfly */}
            <g transform="translate(30, 90) rotate(-20) scale(0.85)">
              <path
                d="M0 0 C-10 -12, -16 -2, -4 3 C-14 8, -8 15, 0 5 C8 15, 14 8, 4 3 C16 -2, 10 -12, 0 0 Z"
                fill="#F9A8D4"
                stroke="#FEF3C7"
                strokeWidth="1"
              />
            </g>
            {/* Top Blossom Gem */}
            <circle cx="48" cy="22" r="4" fill="#FBCFE8" stroke="#FFF" strokeWidth="1" />
            <circle cx="48" cy="22" r="1.5" fill="#F59E0B" />
          </motion.svg>
        </div>
      );

    // 5. GOLDEN DRAGON EMPEROR — Jade-Gold Imperial Ring + Floating Dragon Pearl
    case 'anim_dragon_emperor':
      return (
        <div className={fitBox ? fitBoxCls : 'absolute -inset-[26%] w-[152%] h-[152%] pointer-events-none z-20 flex items-center justify-center'}>
          <motion.svg
            viewBox="0 0 120 120"
            animate={{ rotate: 360 }}
            transition={{ duration: 11, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 w-full h-full drop-shadow-[0_0_9px_rgba(16,185,129,0.85)]"
          >
            <defs>
              <linearGradient id={`drgRing-${uidSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#34D399" />
                <stop offset="50%" stopColor="#FACC15" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
            </defs>
            <circle
              cx="60"
              cy="61"
              r="39"
              fill="none"
              stroke={`url(#drgRing-${uidSuffix})`}
              strokeWidth="5"
              strokeDasharray="22 5 9 5"
            />
          </motion.svg>

          <motion.svg
            viewBox="0 0 120 120"
            animate={{ scale: [1, 1.045, 1] }}
            transition={{ duration: 2.3, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 w-full h-full drop-shadow-[0_2px_8px_rgba(250,204,21,0.75)]"
          >
            {/* Golden Dragon Horns */}
            <path
              d="M41 26 C31 15, 25 14, 29 26 C31 31, 36 33, 42 32 Z"
              fill="#FACC15"
              stroke="#FEF08A"
              strokeWidth="1"
            />
            <path
              d="M79 26 C89 15, 95 14, 91 26 C89 31, 84 33, 78 32 Z"
              fill="#FACC15"
              stroke="#FEF08A"
              strokeWidth="1"
            />
            {/* Levitating Emerald Dragon Pearl at Top */}
            <circle cx="60" cy="17" r="6" fill="#10B981" stroke="#FEF08A" strokeWidth="1.6" />
            <circle cx="58" cy="15" r="2" fill="#A7F3D0" />
            {/* Bottom Imperial Jade Scale Crest */}
            <path
              d="M42 96 Q60 110 78 96 Q60 102 42 96 Z"
              fill="#FACC15"
              stroke="#34D399"
              strokeWidth="1.2"
            />
          </motion.svg>
        </div>
      );

    // 6. DIAMOND LUXE TIARA — Prismatic Platinum Ring + Sparkling Princess Tiara
    case 'anim_diamond_tiara':
      return (
        <div className={fitBox ? fitBoxCls : 'absolute -inset-[26%] w-[152%] h-[152%] pointer-events-none z-20 flex items-center justify-center'}>
          <motion.svg
            viewBox="0 0 120 120"
            animate={{ rotate: -360 }}
            transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 w-full h-full drop-shadow-[0_0_10px_rgba(224,242,254,0.9)]"
          >
            <defs>
              <linearGradient id={`diaRing-${uidSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="35%" stopColor="#BAE6FD" />
                <stop offset="70%" stopColor="#F5D0FE" />
                <stop offset="100%" stopColor="#FFFFFF" />
              </linearGradient>
            </defs>
            <circle
              cx="60"
              cy="62"
              r="38.5"
              fill="none"
              stroke={`url(#diaRing-${uidSuffix})`}
              strokeWidth="4.5"
            />
            <circle cx="21" cy="62" r="2.5" fill="#FFFFFF" />
            <circle cx="99" cy="62" r="2.5" fill="#FFFFFF" />
          </motion.svg>

          <motion.svg
            viewBox="0 0 120 120"
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 w-full h-full drop-shadow-[0_2px_9px_rgba(186,230,253,0.95)]"
          >
            {/* Diamond Tiara Arch */}
            <path
              d="M36 29 Q48 16 60 10 Q72 16 84 29 Q60 22 36 29 Z"
              fill="#F8FAFC"
              stroke="#7DD3FC"
              strokeWidth="1.2"
            />
            <polygon points="60,6 64,14 60,21 56,14" fill="#E0F2FE" stroke="#FFFFFF" strokeWidth="1" />
            {/* Bottom Heart-Cut Crystal */}
            <path
              d="M60 109 L53 101 A4 4 0 0 1 60 96 A4 4 0 0 1 67 101 Z"
              fill="#F472B6"
              stroke="#FFFFFF"
              strokeWidth="1.2"
            />
          </motion.svg>
        </div>
      );

    // 7. THUNDER GOD LIGHTNING — Crackling Electric Storm Ring + Flashing Twin Bolts
    case 'anim_thunder_zeus':
      return (
        <div className={fitBox ? fitBoxCls : 'absolute -inset-[25%] w-[150%] h-[150%] pointer-events-none z-20 flex items-center justify-center'}>
          <motion.svg
            viewBox="0 0 120 120"
            animate={{ rotate: 360 }}
            transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 w-full h-full drop-shadow-[0_0_10px_rgba(56,189,248,0.9)]"
          >
            <defs>
              <linearGradient id={`zeusRing-${uidSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="50%" stopColor="#FACC15" />
                <stop offset="100%" stopColor="#2563EB" />
              </linearGradient>
            </defs>
            <circle
              cx="60"
              cy="60"
              r="39"
              fill="none"
              stroke={`url(#zeusRing-${uidSuffix})`}
              strokeWidth="4.4"
              strokeDasharray="15 5 6 5"
            />
          </motion.svg>

          <motion.svg
            viewBox="0 0 120 120"
            animate={{ opacity: [0.85, 1, 0.85], scale: [0.99, 1.04, 0.99] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 w-full h-full drop-shadow-[0_0_8px_rgba(250,204,21,0.95)]"
          >
            {/* Left Lightning Bolt */}
            <polygon
              points="24,34 15,54 23,54 17,74 31,50 23,50"
              fill="#FDE047"
              stroke="#FFFFFF"
              strokeWidth="0.9"
            />
            {/* Right Lightning Bolt */}
            <polygon
              points="96,34 105,54 97,54 103,74 89,50 97,50"
              fill="#FDE047"
              stroke="#FFFFFF"
              strokeWidth="0.9"
            />
            {/* Top Storm Crown Spark */}
            <polygon points="60,9 64,20 56,20" fill="#38BDF8" stroke="#FEF08A" strokeWidth="1" />
          </motion.svg>
        </div>
      );

    // 8. AURORA SERAPHIM WINGS — Breathing Iridescent Aurora Wings + Starlight Halo
    case 'anim_aurora_seraph':
    default:
      return (
        <div className={fitBox ? fitBoxCls : 'absolute -inset-[26%] w-[152%] h-[152%] pointer-events-none z-20 flex items-center justify-center'}>
          <motion.svg
            viewBox="0 0 120 120"
            animate={{ rotate: 360 }}
            transition={{ duration: 13, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 w-full h-full drop-shadow-[0_0_10px_rgba(45,212,191,0.85)]"
          >
            <defs>
              <linearGradient id={`aurRing-${uidSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#5EEAD4" />
                <stop offset="50%" stopColor="#C084FC" />
                <stop offset="100%" stopColor="#38BDF8" />
              </linearGradient>
            </defs>
            <circle
              cx="60"
              cy="61"
              r="38.5"
              fill="none"
              stroke={`url(#aurRing-${uidSuffix})`}
              strokeWidth="4.2"
            />
          </motion.svg>

          <motion.svg
            viewBox="0 0 120 120"
            animate={{ scale: [1, 1.05, 1], y: [0, -1.5, 0] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 w-full h-full drop-shadow-[0_2px_9px_rgba(192,132,252,0.8)]"
          >
            {/* Top Seraph Halo */}
            <ellipse
              cx="60"
              cy="15"
              rx="16"
              ry="4"
              fill="none"
              stroke="#FEF08A"
              strokeWidth="2.2"
            />
            {/* Left Seraph Wing */}
            <path
              d="M22 68 C8 58, 9 36, 24 26 C21 38, 26 45, 31 48 C19 48, 16 58, 25 64 Z"
              fill="#A5F3FC"
              fillOpacity="0.9"
              stroke="#F5D0FE"
              strokeWidth="1"
            />
            {/* Right Seraph Wing */}
            <path
              d="M98 68 C112 58, 111 36, 96 26 C99 38, 94 45, 89 48 C101 48, 104 58, 95 64 Z"
              fill="#A5F3FC"
              fillOpacity="0.9"
              stroke="#F5D0FE"
              strokeWidth="1"
            />
            {/* Bottom Aurora Prism */}
            <polygon
              points="60,94 65,102 60,110 55,102"
              fill="#5EEAD4"
              stroke="#FFFFFF"
              strokeWidth="1.1"
            />
          </motion.svg>
        </div>
      );
  }
};
