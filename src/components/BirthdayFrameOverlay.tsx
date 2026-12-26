import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface BirthdayFrameOverlayProps {
  frameId: string;
  fitBox?: boolean;
}

/**
 * Birthday & Festive Celebration SVG + Framer Motion Avatar Frames.
 * Concentrically calibrated for audio seats (48x48px), chat avatars, and store cards:
 * - Outer frame wrapper is w-[160%] h-[160%] centered via top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2
 *   so in viewBox="0 0 120 120", the circular DP edge sits cleanly at r=37.5 and the frame ring sits at r=41.5..42,
 *   leaving the face and mute indicator 100% clear while framing the seat with dynamic layered motion.
 * - Includes:
 *   bday_royal_baroque_crown, bday_ribbon_cake_wreath, bday_kawaii_unicorn_arch,
 *   bday_hbd_gift, bday_cake_delight, bday_party_hat, bday_fireworks_2022
 */
export const BirthdayFrameOverlay: React.FC<BirthdayFrameOverlayProps> = ({
  frameId,
  fitBox = false,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const prefersReducedMotion = useReducedMotion();
  const fitBoxCls = 'absolute inset-0 w-full h-full pointer-events-none z-[2] flex items-center justify-center overflow-hidden';

  switch (frameId) {
    // =========================================================================
    // FLAGSHIP 1. ROYAL CROWN & DIAMOND STARS — 2,480 coins / 24h
    // 24K Baroque gold filigree torus, crimson-gold marquee plaque, floating
    // burgundy-velvet crown, 5 diamond stars, metallic balloons & gift box.
    // =========================================================================
    case 'bday_royal_baroque_crown': {
      const diamondStars = [
        { id: 'left-top', angleDeg: 186, scale: 0.98, rot: -10, delay: 0 },
        { id: 'left-mid', angleDeg: 155, scale: 0.96, rot: 8, delay: 0.35 },
        { id: 'left-bot', angleDeg: 125, scale: 0.94, rot: -6, delay: 0.7 },
        { id: 'right-bot', angleDeg: 55, scale: 0.94, rot: 12, delay: 0.2 },
        { id: 'right-mid', angleDeg: 25, scale: 0.98, rot: -8, delay: 0.55 },
      ];

      return (
        <div className={fitBox ? fitBoxCls : 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[160%] h-[160%] pointer-events-none z-20 flex items-center justify-center'}>
          {/* Layer 1: Ambient Pulsing 24K Gold & Ruby Halo */}
          <motion.div
            aria-hidden="true"
            animate={
              prefersReducedMotion
                ? undefined
                : { scale: [0.96, 1.07, 0.96], opacity: [0.45, 0.85, 0.45] }
            }
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-[15%] rounded-full bg-[radial-gradient(circle,transparent_54%,rgba(250,204,21,0.42)_74%,rgba(225,29,72,0.22)_90%,transparent_100%)] shadow-[0_0_22px_rgba(250,204,21,0.5)]"
          />

          {/* Layer 2: Rotating Gold Specular Sweep & Orbiting Royal Stardust */}
          <motion.svg
            viewBox="0 0 120 120"
            animate={prefersReducedMotion ? undefined : { rotate: 360 }}
            transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
            className={`absolute inset-0 w-full h-full ${fitBox ? 'overflow-hidden' : 'overflow-visible'} select-none`}
          >
            <circle
              cx="60"
              cy="60"
              r="42"
              fill="none"
              stroke="#FEF9C3"
              strokeWidth="1.7"
              strokeDasharray="24 68 12 160"
              strokeLinecap="round"
              opacity="0.9"
            />
            <circle
              cx="60"
              cy="60"
              r="49.5"
              fill="none"
              stroke="#FDE047"
              strokeWidth="0.9"
              strokeDasharray="2 11 4 14"
              strokeLinecap="round"
              opacity="0.7"
            />
            <polygon points="60,6 61.2,9.2 64.4,10.4 61.2,11.6 60,14.8 58.8,11.6 55.6,10.4 58.8,9.2" fill="#FFFBEB" />
            <polygon points="109,60 110,62.4 112.4,63.4 110,64.4 109,66.8 108,64.4 105.6,63.4 108,62.4" fill="#FDE047" />
            <circle cx="11" cy="60" r="1.7" fill="#FECDD3" />
            <circle cx="60" cy="111" r="1.5" fill="#A7F3D0" />
          </motion.svg>

          {/* Layer 3: Sculpted 24K Baroque Crown Frame */}
          <svg
            viewBox="0 0 120 120"
            className={`relative w-full h-full drop-shadow-[0_3px_14px_rgba(245,158,11,0.6)] select-none ${fitBox ? 'overflow-hidden' : 'overflow-visible'}`}
          >
            <defs>
              <linearGradient id={`rbGoldOuter-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFF7CC" />
                <stop offset="22%" stopColor="#FACC15" />
                <stop offset="50%" stopColor="#B45309" />
                <stop offset="78%" stopColor="#FDE047" />
                <stop offset="100%" stopColor="#92400E" />
              </linearGradient>
              <linearGradient id={`rbGoldInner-${uid}`} x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="45%" stopColor="#D97706" />
                <stop offset="100%" stopColor="#FEF9C3" />
              </linearGradient>
              <linearGradient id={`rbRubyVelvet-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FB7185" />
                <stop offset="45%" stopColor="#BE123C" />
                <stop offset="100%" stopColor="#4C0519" />
              </linearGradient>
              <radialGradient id={`rbBalEmerald-${uid}`} cx="32%" cy="30%" r="68%">
                <stop offset="0%" stopColor="#A7F3D0" />
                <stop offset="28%" stopColor="#10B981" />
                <stop offset="75%" stopColor="#047857" />
                <stop offset="100%" stopColor="#022C22" />
              </radialGradient>
              <radialGradient id={`rbBalGold-${uid}`} cx="32%" cy="30%" r="68%">
                <stop offset="0%" stopColor="#FEF9C3" />
                <stop offset="32%" stopColor="#FBBF24" />
                <stop offset="78%" stopColor="#B45309" />
                <stop offset="100%" stopColor="#451A03" />
              </radialGradient>
              <radialGradient id={`rbBalRuby-${uid}`} cx="32%" cy="30%" r="68%">
                <stop offset="0%" stopColor="#FECDD3" />
                <stop offset="30%" stopColor="#E11D48" />
                <stop offset="78%" stopColor="#881337" />
                <stop offset="100%" stopColor="#3B0718" />
              </radialGradient>
              <linearGradient id={`rbGiftCream-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFBEB" />
                <stop offset="50%" stopColor="#FDE68A" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
              <linearGradient id={`rbDiamond-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="50%" stopColor="#E0F2FE" />
                <stop offset="100%" stopColor="#BAE6FD" />
              </linearGradient>
              <filter id={`rbGoldGlow-${uid}`} x="-35%" y="-35%" width="170%" height="170%">
                <feDropShadow dx="0" dy="0" stdDeviation="1.6" floodColor="#FDE047" floodOpacity="0.95" />
              </filter>
            </defs>

            {/* 24K BAROQUE FILIGREE TORUS RING (center 60,60, r=41.8 -> inner edge cleanly outside r=37.5 DP) */}
            <circle cx="60" cy="60" r="41.8" fill="none" stroke="#451A03" strokeWidth="6.8" opacity="0.58" />
            <circle cx="60" cy="60" r="41.8" fill="none" stroke={`url(#rbGoldOuter-${uid})`} strokeWidth="5.8" />
            <circle cx="60" cy="60" r="39.1" fill="none" stroke={`url(#rbGoldInner-${uid})`} strokeWidth="1.2" />
            <circle cx="60" cy="60" r="44.3" fill="none" stroke="#FEF9C3" strokeWidth="0.75" strokeOpacity="0.88" />
            <circle
              cx="60"
              cy="60"
              r="41.8"
              fill="none"
              stroke="#78350F"
              strokeWidth="2.4"
              strokeDasharray="1.8 3.6 4.2 3.6"
              strokeLinecap="round"
              opacity="0.52"
            />
            <circle
              cx="60"
              cy="60"
              r="41.8"
              fill="none"
              stroke="#FFFBEB"
              strokeWidth="0.9"
              strokeDasharray="3.5 5.5"
              strokeLinecap="round"
              opacity="0.88"
            />

            {/* TOP ARCHED "HAPPY BIRTHDAY" JEWELED MARQUEE (cleanly along outer top arch) */}
            <g>
              <path
                d="M40 17.5 C50 7 76 7.5 90 20 L86 25 C74 16 52 15.5 42.5 23 Z"
                fill="#451A03"
                opacity="0.58"
              />
              <path
                d="M40 16.5 C50 6 76 6.5 90 19 L86 23.5 C74 14.5 52 14 42.5 21.5 Z"
                fill={`url(#rbGoldOuter-${uid})`}
                stroke="#FFFBEB"
                strokeWidth="0.7"
              />
              <defs>
                <path id={`rbTopTextArc1-${uid}`} d="M43 13.8 Q64 6 86 15.8" />
                <path id={`rbTopTextArc2-${uid}`} d="M39 20.6 Q64 11.8 91 23.4" />
              </defs>
              <text
                fontSize="8.2"
                fontWeight="900"
                letterSpacing="0.8"
                fontFamily="Georgia, serif"
                fill={`url(#rbRubyVelvet-${uid})`}
                stroke="#FEF08A"
                strokeWidth="0.45"
                paintOrder="stroke"
              >
                <textPath href={`#rbTopTextArc1-${uid}`} startOffset="50%" textAnchor="middle">
                  HAPPY
                </textPath>
              </text>
              <text
                fontSize="7.8"
                fontWeight="900"
                letterSpacing="0.7"
                fontFamily="Georgia, serif"
                fill="#FFFBEB"
                stroke="#78350F"
                strokeWidth="1.1"
                paintOrder="stroke"
              >
                <textPath href={`#rbTopTextArc2-${uid}`} startOffset="50%" textAnchor="middle">
                  BIRTHDAY
                </textPath>
              </text>
            </g>

            {/* TILTED ROYAL BURGUNDY VELVET & GOLD JEWELED CROWN (Top-Left, floating dynamically) */}
            <motion.g
              animate={prefersReducedMotion ? undefined : { y: [0, -1.6, 0], rotate: [-1.5, 1.5, -1.5] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
            >
              <g transform="translate(24 22) rotate(-26)">
                <path
                  d="M-11.5 5 C-13.5 -5.5 -5.8 -12.5 0 -12.5 C5.8 -12.5 13.5 -5.5 11.5 5 Z"
                  fill={`url(#rbRubyVelvet-${uid})`}
                  stroke="#FEF08A"
                  strokeWidth="0.9"
                />
                <ellipse
                  cx="0"
                  cy="6.2"
                  rx="15.5"
                  ry="4"
                  fill={`url(#rbRubyVelvet-${uid})`}
                  stroke={`url(#rbGoldOuter-${uid})`}
                  strokeWidth="1.4"
                />
                <path
                  d="M-10.5 4 C-7.5 -5 -3 -11.5 0 -12.5 C3 -11.5 7.5 -5 10.5 4"
                  fill="none"
                  stroke={`url(#rbGoldOuter-${uid})`}
                  strokeWidth="1.5"
                />
                <path
                  d="M-4.8 4 C-2.8 -5 -1 -10.5 0 -12.5 C1 -10.5 2.8 -5 4.8 4"
                  fill="none"
                  stroke="#FEF08A"
                  strokeWidth="1.15"
                />
                <polygon points="-2.8,-12.5 0,-17.5 2.8,-12.5" fill="#FEF08A" stroke="#B45309" strokeWidth="0.5" />
                <circle cx="0" cy="-18" r="1.5" fill="#FECDD3" stroke="#FFF" strokeWidth="0.5" />
                <circle cx="-5.8" cy="-9.5" r="0.9" fill="#FFFBEB" />
                <circle cx="5.8" cy="-9.5" r="0.9" fill="#FFFBEB" />
                <circle cx="0" cy="-4.8" r="1.4" fill="#E11D48" stroke="#FEF08A" strokeWidth="0.6" />
                <path d="M0 4.8 C-5.8 1 -9.5 4.8 -2 6.8 Z" fill={`url(#rbGoldOuter-${uid})`} stroke="#FFFBEB" strokeWidth="0.5" />
                <path d="M0 4.8 C5.8 1 9.5 4.8 2 6.8 Z" fill={`url(#rbGoldOuter-${uid})`} stroke="#FFFBEB" strokeWidth="0.5" />
                <circle cx="0" cy="5.2" r="1.7" fill="#FEF08A" stroke="#92400E" strokeWidth="0.5" />
              </g>
            </motion.g>

            {/* METALLIC EMERALD, CHAMPAGNE GOLD & RUBY BALLOONS (Top-Right Rim, buoyant sway) */}
            <motion.g
              animate={prefersReducedMotion ? undefined : { y: [0, -1.8, 0] }}
              transition={{ duration: 2.9, repeat: Infinity, ease: 'easeInOut' }}
            >
              <path
                d="M96 50 Q99 58 95 64 Q92 69 97 74"
                fill="none"
                stroke={`url(#rbGoldOuter-${uid})`}
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <path
                d="M104 47 Q107 55 102 61"
                fill="none"
                stroke="#FDE047"
                strokeWidth="1.0"
                strokeLinecap="round"
              />
              <ellipse
                cx="101"
                cy="32"
                rx="6.4"
                ry="7.8"
                transform="rotate(10 101 32)"
                fill={`url(#rbBalGold-${uid})`}
                stroke="#FEF9C3"
                strokeWidth="0.6"
              />
              <ellipse cx="98.8" cy="28.6" rx="1.5" ry="2.4" fill="#FFF" opacity="0.72" />
              <ellipse
                cx="107.5"
                cy="40"
                rx="6.2"
                ry="8"
                transform="rotate(14 107.5 40)"
                fill={`url(#rbBalRuby-${uid})`}
                stroke="#FECDD3"
                strokeWidth="0.6"
              />
              <ellipse cx="105.2" cy="36.6" rx="1.5" ry="2.5" fill="#FFF" opacity="0.75" />
              <ellipse
                cx="96"
                cy="41.5"
                rx="6.4"
                ry="8.2"
                transform="rotate(-8 96 41.5)"
                fill={`url(#rbBalEmerald-${uid})`}
                stroke="#A7F3D0"
                strokeWidth="0.6"
              />
              <ellipse cx="93.6" cy="38" rx="1.5" ry="2.6" fill="#FFF" opacity="0.78" />
            </motion.g>

            {/* 5 DIAMOND-INLAID 5-POINT GOLD STARS AROUND OUTER TORUS (r = 43.2) */}
            {diamondStars.map((star) => {
              const rad = (star.angleDeg * Math.PI) / 180;
              const sx = 60 + 43.2 * Math.cos(rad);
              const sy = 60 + 43.2 * Math.sin(rad);
              return (
                <g key={star.id} transform={`translate(${sx.toFixed(1)} ${sy.toFixed(1)}) rotate(${star.rot})`}>
                  <motion.g
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : { scale: [star.scale * 0.9, star.scale * 1.12, star.scale * 0.9], opacity: [0.85, 1, 0.85] }
                    }
                    transition={{ duration: 2.0, repeat: Infinity, delay: star.delay, ease: 'easeInOut' }}
                  >
                    <polygon
                      points="0,-8.4 2.3,-2.7 8.2,-2.5 3.5,1.1 5.1,6.9 0,3.5 -5.1,6.9 -3.5,1.1 -8.2,-2.5 -2.3,-2.7"
                      fill={`url(#rbGoldOuter-${uid})`}
                      stroke="#FFFBEB"
                      strokeWidth="0.65"
                    />
                    <polygon
                      points="0,-6 1.5,-1.8 5.7,-1.6 2.5,0.8 3.5,4.8 0,2.4 -3.5,4.8 -2.5,0.8 -5.7,-1.6 -1.5,-1.8"
                      fill={`url(#rbDiamond-${uid})`}
                      stroke="#D97706"
                      strokeWidth="0.45"
                    />
                    <circle cx="0" cy="0" r="1.7" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="0.4" />
                  </motion.g>
                </g>
              );
            })}

            {/* BOTTOM DAMASK GIFT BOX WITH CRIMSON SATIN BOW (cleanly outside r=37.5 DP) */}
            <g transform="translate(60, 103.5)">
              <motion.g
                animate={prefersReducedMotion ? undefined : { scale: [1, 1.04, 1] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              >
                <ellipse cx="0" cy="10.5" rx="13" ry="2.8" fill="#1C050C" opacity="0.55" />
                <rect x="-10" y="-5" width="20" height="15" rx="2" fill={`url(#rbGiftCream-${uid})`} stroke="#FDE68A" strokeWidth="0.8" />
                <rect x="-11.5" y="-7.8" width="23" height="4" rx="1.4" fill="#FFFBEB" stroke={`url(#rbGoldOuter-${uid})`} strokeWidth="0.8" />
                <rect x="-2.2" y="-7.8" width="4.4" height="17.8" fill={`url(#rbRubyVelvet-${uid})`} stroke="#FECDD3" strokeWidth="0.35" />
                <rect x="-10" y="0.8" width="20" height="2.8" fill={`url(#rbRubyVelvet-${uid})`} stroke="#FECDD3" strokeWidth="0.3" />
                <path d="M-0.8 -7.8 C-8 -14.5 -13.5 -9 -3.5 -6.8 Z" fill={`url(#rbRubyVelvet-${uid})`} stroke="#FFE4E6" strokeWidth="0.65" />
                <path d="M0.8 -7.8 C8 -14.5 13.5 -9 3.5 -6.8 Z" fill={`url(#rbRubyVelvet-${uid})`} stroke="#FFE4E6" strokeWidth="0.65" />
                <circle cx="0" cy="-7.4" r="2" fill="#E11D48" stroke="#FFF" strokeWidth="0.55" />
              </motion.g>
            </g>

            {/* VISIBLE DYNAMIC SPARKLE FLARES */}
            <motion.polygon
              points="45,5 46.2,8.2 49.4,9.4 46.2,10.6 45,13.8 43.8,10.6 40.6,9.4 43.8,8.2"
              fill="#FFFBEB"
              filter={`url(#rbGoldGlow-${uid})`}
              animate={prefersReducedMotion ? undefined : { scale: [0.75, 1.35, 0.75], opacity: [0.45, 1, 0.45] }}
              transition={{ duration: 1.6, repeat: Infinity }}
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            />
            <motion.polygon
              points="107,62 108.2,64.8 111,66 108.2,67.2 107,70 105.8,67.2 103,66 105.8,64.8"
              fill="#FEF08A"
              filter={`url(#rbGoldGlow-${uid})`}
              animate={prefersReducedMotion ? undefined : { scale: [1.25, 0.75, 1.25], opacity: [1, 0.4, 1] }}
              transition={{ duration: 1.9, repeat: Infinity }}
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            />
          </svg>
        </div>
      );
    }

    // =========================================================================
    // FLAGSHIP 2. SILK RIBBON & CAKE WREATH — 2,180 coins / 24h
    // Pearl-lavender torus wrapped in spiraled crimson satin ribbons, buoyant
    // iridescent heart & round balloons, glowing 2-tier cake & heart envelope.
    // =========================================================================
    case 'bday_ribbon_cake_wreath': {
      return (
        <div className={fitBox ? fitBoxCls : 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[160%] h-[160%] pointer-events-none z-20 flex items-center justify-center'}>
          {/* Layer 1: Ambient Pulsing Rose-Violet Celebration Aura */}
          <motion.div
            aria-hidden="true"
            animate={
              prefersReducedMotion
                ? undefined
                : { scale: [0.96, 1.07, 0.96], opacity: [0.45, 0.88, 0.45] }
            }
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-[15%] rounded-full bg-[radial-gradient(circle,transparent_54%,rgba(244,114,182,0.45)_74%,rgba(168,85,247,0.28)_90%,transparent_100%)] shadow-[0_0_22px_rgba(244,114,182,0.52)]"
          />

          {/* Layer 2: Rotating Pearl Specular Sweep + Orbiting Pastel Confetti & Stars */}
          <motion.svg
            viewBox="0 0 120 120"
            animate={prefersReducedMotion ? undefined : { rotate: 360 }}
            transition={{ duration: 9, repeat: Infinity, ease: 'linear' }}
            className={`absolute inset-0 w-full h-full ${fitBox ? 'overflow-hidden' : 'overflow-visible'} select-none`}
          >
            <circle
              cx="60"
              cy="60"
              r="41.5"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.9"
              strokeDasharray="26 70 12 150"
              strokeLinecap="round"
              opacity="0.92"
            />
            <circle
              cx="60"
              cy="60"
              r="48.5"
              fill="none"
              stroke="#F9A8D4"
              strokeWidth="0.9"
              strokeDasharray="2 10 3 14"
              strokeLinecap="round"
              opacity="0.72"
            />
            {/* Orbiting Sparkles & Party Confetti outside the ring */}
            <polygon points="60,5 61.3,8.5 64.8,9.8 61.3,11.1 60,14.6 58.7,11.1 55.2,9.8 58.7,8.5" fill="#FEF08A" />
            <polygon points="109,59 110.1,61.6 112.7,62.7 110.1,63.8 109,66.4 107.9,63.8 105.3,62.7 107.9,61.6" fill="#A5F3FC" />
            <rect x="11" y="55" width="3.2" height="1.6" rx="0.8" fill="#FB7185" transform="rotate(-24 12.6 55.8)" />
            <rect x="64" y="109" width="3.2" height="1.6" rx="0.8" fill="#FDE047" transform="rotate(28 65.6 109.8)" />
            <circle cx="24" cy="24" r="1.6" fill="#FDE047" />
            <circle cx="96" cy="96" r="1.6" fill="#A5F3FC" />
          </motion.svg>

          {/* Layer 3: Sculpted Pearl-Lavender Ribbon Wreath & Hero Ornaments */}
          <svg
            viewBox="0 0 120 120"
            className={`relative w-full h-full drop-shadow-[0_3px_14px_rgba(244,114,182,0.58)] select-none ${fitBox ? 'overflow-hidden' : 'overflow-visible'}`}
          >
            <defs>
              <linearGradient id={`srPearlRing-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="32%" stopColor="#F5D0FE" />
                <stop offset="68%" stopColor="#DDD6FE" />
                <stop offset="100%" stopColor="#FBCFE8" />
              </linearGradient>
              <linearGradient id={`srSatin-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FF75A8" />
                <stop offset="48%" stopColor="#E11D48" />
                <stop offset="100%" stopColor="#881337" />
              </linearGradient>
              <radialGradient id={`srBalAqua-${uid}`} cx="32%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="36%" stopColor="#A5F3FC" />
                <stop offset="76%" stopColor="#E879F9" />
                <stop offset="100%" stopColor="#A855F7" />
              </radialGradient>
              <radialGradient id={`srBalPeach-${uid}`} cx="32%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FEF9C3" />
                <stop offset="40%" stopColor="#FDBA74" />
                <stop offset="84%" stopColor="#FB7185" />
                <stop offset="100%" stopColor="#E11D48" />
              </radialGradient>
              <linearGradient id={`srCakeTier-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFF1F2" />
                <stop offset="40%" stopColor="#F9A8D4" />
                <stop offset="78%" stopColor="#C084FC" />
                <stop offset="100%" stopColor="#3B82F6" />
              </linearGradient>
              <radialGradient id={`srCandleAura-${uid}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.95" />
                <stop offset="45%" stopColor="#FB923C" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#F43F5E" stopOpacity="0" />
              </radialGradient>
              <filter id={`srFlameGlow-${uid}`} x="-70%" y="-70%" width="240%" height="240%">
                <feDropShadow dx="0" dy="0" stdDeviation="2.6" floodColor="#FDE047" floodOpacity="0.95" />
              </filter>
            </defs>

            {/* BACK SPIRAL RIBBON FOLDS */}
            <path d="M15 65 Q10 72 15 77 L20 73 Z" fill="#881337" stroke="#FDA4AF" strokeWidth="0.4" />
            <path d="M73 97 Q65 105 56 105 L60 101 Z" fill="#881337" />

            {/* PEARL-LAVENDER 3D TUBULAR RING (center 60,60, r=41.5 -> inner edge at 38.8, clear of r=37.5 DP!) */}
            <circle cx="60" cy="60" r="41.5" fill="none" stroke={`url(#srPearlRing-${uid})`} strokeWidth="5.4" />
            <circle cx="60" cy="60" r="39.2" fill="none" stroke="#FFFFFF" strokeWidth="1.2" strokeOpacity="0.82" />
            <circle cx="60" cy="60" r="44.1" fill="none" stroke="#C084FC" strokeWidth="0.8" strokeOpacity="0.45" />

            {/* SPIRALED CRIMSON-MAGENTA SATIN RIBBONS WRAPPING AROUND THE TORUS */}
            <path
              d="M25 31 Q32 24 41 25.5 Q34 32.5 27 34 Z"
              fill={`url(#srSatin-${uid})`}
              stroke="#FECDD3"
              strokeWidth="0.5"
            />
            <path
              d="M17 45 Q23 36 33 34.5 Q26 43.5 19.5 48 Z"
              fill={`url(#srSatin-${uid})`}
              stroke="#FECDD3"
              strokeWidth="0.5"
            />
            <path
              d="M14.5 61 Q18.5 50 26.5 47.5 Q22.5 57.5 18 64 Z"
              fill={`url(#srSatin-${uid})`}
              stroke="#FECDD3"
              strokeWidth="0.5"
            />
            {/* Swaying Left Ribbon Tail */}
            <motion.path
              d="M15.5 64 Q11 73.5 17.5 81 L20.5 75.5 L23.5 78.5 Q21 70 21 63 Z"
              fill={`url(#srSatin-${uid})`}
              stroke="#FECDD3"
              strokeWidth="0.55"
              animate={prefersReducedMotion ? undefined : { rotate: [-2.5, 2.5, -2.5] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformBox: 'fill-box', transformOrigin: 'top center' }}
            />
            {/* Lower-Right & Bottom Satin Wrap + Swaying Bottom Ribbon Tail */}
            <path
              d="M80 90 Q88 83 96 76.5 Q94 86 84 93 Z"
              fill={`url(#srSatin-${uid})`}
              stroke="#FECDD3"
              strokeWidth="0.5"
            />
            <path
              d="M66 98.5 Q77.5 94 86 87 Q82 97 69 101.5 Z"
              fill={`url(#srSatin-${uid})`}
              stroke="#FECDD3"
              strokeWidth="0.5"
            />
            <motion.path
              d="M68 100.5 Q61 108 52.5 109 L57.5 103.5 L55.5 100.5 Q63 100.5 66 97.5 Z"
              fill={`url(#srSatin-${uid})`}
              stroke="#FECDD3"
              strokeWidth="0.55"
              animate={prefersReducedMotion ? undefined : { rotate: [2, -2.5, 2] }}
              transition={{ duration: 3.1, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformBox: 'fill-box', transformOrigin: 'top right' }}
            />
            {/* Right Mid Wrap */}
            <path
              d="M98 52 Q105 58.5 103 68.5 Q97.5 61.5 96.5 54 Z"
              fill={`url(#srSatin-${uid})`}
              stroke="#FECDD3"
              strokeWidth="0.5"
            />

            {/* BUOYANT IRIDESCENT TOP BALLOON CLUSTER (elevated cleanly onto upper rim!) */}
            <motion.g
              animate={prefersReducedMotion ? undefined : { y: [0, -1.8, 0], rotate: [-1.2, 1.2, -1.2] }}
              transition={{ duration: 2.7, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            >
              {/* Back Peach-Gold Sphere */}
              <circle cx="57" cy="12.5" r="7.2" fill={`url(#srBalPeach-${uid})`} stroke="#FEF9C3" strokeWidth="0.6" />
              <ellipse cx="54.2" cy="9.5" rx="1.8" ry="1.15" fill="#FFF" opacity="0.8" />
              {/* Lower Warm Heart Balloon */}
              <path
                d="M64.5 21 C60 16.5 54.5 21 59 26.5 L64.5 31.8 L70 26.5 C74.5 21 69 16.5 64.5 21 Z"
                fill={`url(#srBalPeach-${uid})`}
                stroke="#FEF9C3"
                strokeWidth="0.55"
              />
              {/* Front Aqua Pearl Sphere */}
              <circle cx="46.5" cy="18" r="7.8" fill={`url(#srBalAqua-${uid})`} stroke="#FFFFFF" strokeWidth="0.65" />
              <ellipse cx="43.6" cy="14.5" rx="2.1" ry="1.35" fill="#FFF" opacity="0.88" />
              {/* Iridescent Aqua Heart Balloon */}
              <path
                d="M68 10.5 C63.5 5 57 10.5 61.8 17 L68 22.4 L74.2 17 C79 10.5 72.5 5 68 10.5 Z"
                fill={`url(#srBalAqua-${uid})`}
                stroke="#FFFFFF"
                strokeWidth="0.6"
              />
              <ellipse cx="64.5" cy="10" rx="1.5" ry="1.0" fill="#FFF" opacity="0.88" />
            </motion.g>

            {/* LOWER-RIGHT TWIN PASTEL BALLOONS (positioned cleanly outside DP rim!) */}
            <motion.g
              animate={prefersReducedMotion ? undefined : { y: [0, -1.5, 0] }}
              transition={{ duration: 3.0, repeat: Infinity, delay: 0.4, ease: 'easeInOut' }}
            >
              <circle cx="92.5" cy="83.5" r="6.0" fill={`url(#srBalAqua-${uid})`} stroke="#FFFFFF" strokeWidth="0.6" />
              <ellipse cx="90.5" cy="81.2" rx="1.5" ry="1.0" fill="#FFF" opacity="0.88" />
              <circle cx="97" cy="91.5" r="5.3" fill={`url(#srBalPeach-${uid})`} stroke="#FEF9C3" strokeWidth="0.6" />
              <ellipse cx="95.2" cy="89.6" rx="1.25" ry="0.85" fill="#FFF" opacity="0.85" />
            </motion.g>

            {/* GLOWING 2-TIER STRAWBERRY BIRTHDAY CAKE WITH CANDLE HALO (Top-Right Crest) */}
            <g transform="translate(88.5, 22.5)">
              {/* Warm Pulsing Radial Candle Glow */}
              <motion.circle
                cx="0"
                cy="-21"
                r="10.5"
                fill={`url(#srCandleAura-${uid})`}
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { scale: [0.85, 1.28, 0.9, 1.22, 0.85], opacity: [0.55, 0.95, 0.6, 0.9, 0.55] }
                }
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              />
              {/* Plate Glow */}
              <ellipse cx="0" cy="9.8" rx="12.5" ry="2.8" fill="#6366F1" opacity="0.45" />
              <ellipse cx="0" cy="9.0" rx="12" ry="2.4" fill="#E0E7FF" stroke="#F9A8D4" strokeWidth="0.6" />
              {/* Bottom Cake Tier */}
              <rect
                x="-10.2"
                y="0.5"
                width="20.4"
                height="8.4"
                rx="2.8"
                fill={`url(#srCakeTier-${uid})`}
                stroke="#FFFFFF"
                strokeWidth="0.55"
              />
              <path d="M-10.2 1.5 Q-6.5 6.2 -3.5 2.5 Q0 6.2 3.5 2.5 Q7.2 6.2 10.2 1.5 L10.2 0.2 L-10.2 0.2 Z" fill="#FFF1F2" />
              <rect x="-8" y="-0.8" width="16" height="1.9" rx="0.8" fill="#FBBF24" />
              {/* Top Cake Tier */}
              <rect
                x="-7.5"
                y="-8.2"
                width="15"
                height="7.6"
                rx="2.3"
                fill={`url(#srCakeTier-${uid})`}
                stroke="#FFFFFF"
                strokeWidth="0.55"
              />
              <path d="M-7.5 -7.2 Q-4.5 -3.4 -1.8 -6.2 Q1 -3.4 3.8 -6.2 Q5.8 -3.8 7.5 -7.2 L7.5 -8.5 L-7.5 -8.5 Z" fill="#FFFFFF" />
              <circle cx="-4.2" cy="-8.8" r="1.35" fill="#E11D48" />
              <circle cx="4.2" cy="-8.8" r="1.35" fill="#E11D48" />
              <circle cx="-1.8" cy="-8.8" r="1.05" fill="#FFF" />
              <circle cx="1.8" cy="-8.8" r="1.05" fill="#FFF" />
              {/* Striped Candle */}
              <rect x="-1.15" y="-17" width="2.3" height="8.2" rx="0.8" fill="#FEF08A" stroke="#F43F5E" strokeWidth="0.45" />
              <line x1="-1.15" y1="-14.6" x2="1.15" y2="-15.6" stroke="#FB7185" strokeWidth="0.7" />
              <line x1="-1.15" y1="-11.6" x2="1.15" y2="-12.6" stroke="#FB7185" strokeWidth="0.7" />
              {/* Warm Animated Flame */}
              <motion.path
                d="M0 -17.4 C-2.2 -20.5 -1 -24.2 0 -25.6 C1 -24.2 2.2 -20.5 0 -17.4 Z"
                fill="#F97316"
                filter={`url(#srFlameGlow-${uid})`}
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { scale: [1, 1.26, 0.94, 1.18, 1], y: [0, -0.6, 0.3, -0.35, 0] }
                }
                transition={{ duration: 1.0, repeat: Infinity, ease: 'easeInOut' }}
              />
              <circle cx="0" cy="-20.8" r="1.1" fill="#FEF9C3" />
            </g>

            {/* WHITE ENVELOPE SEALED WITH CRIMSON HEART (Right Outer Rim) */}
            <g transform="translate(101 43) rotate(24)">
              <motion.g
                animate={prefersReducedMotion ? undefined : { rotate: [-2.5, 2.5, -2.5] }}
                transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
              >
                <rect x="-7.2" y="-4.8" width="14.4" height="10" rx="1.5" fill="#FFF1F2" stroke="#FBCFE8" strokeWidth="0.7" />
                <polyline points="-7.2,-4.8 0,0.8 7.2,-4.8" fill="none" stroke="#F472B6" strokeWidth="0.7" />
                <path
                  d="M0 -2.4 C-1.9 -4.6 -4.8 -2.4 -2.5 0 L0 2.7 L2.5 0 C4.8 -2.4 1.9 -4.6 0 -2.4 Z"
                  fill="#E11D48"
                  stroke="#FFF"
                  strokeWidth="0.4"
                />
              </motion.g>
            </g>

            {/* CRISP TWINKLE FLARES VISIBLE ON AUDIO SEATS */}
            <motion.polygon
              points="72,2.5 73.2,5.3 76,6.5 73.2,7.7 72,10.5 70.8,7.7 68,6.5 70.8,5.3"
              fill="#FEF08A"
              animate={prefersReducedMotion ? undefined : { scale: [0.75, 1.3, 0.75], opacity: [0.45, 1, 0.45] }}
              transition={{ duration: 1.7, repeat: Infinity }}
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            />
            <motion.polygon
              points="28,15 29.1,17.5 31.6,18.6 29.1,19.7 28,22.2 26.9,19.7 24.4,18.6 26.9,17.5"
              fill="#A5F3FC"
              animate={prefersReducedMotion ? undefined : { scale: [1.2, 0.75, 1.2], opacity: [1, 0.45, 1] }}
              transition={{ duration: 2.0, repeat: Infinity }}
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            />
          </svg>
        </div>
      );
    }

    // =========================================================================
    // FLAGSHIP 3. KAWAII ARCH & UNICORN CAKE — 1,880 coins / 24h
    // Glossy pink-gold birthday arch, golden lanterns, 6 bow-kitties along rim,
    // buoyant rainbow balloons & 2-tier unicorn cake.
    // =========================================================================
    case 'bday_kawaii_unicorn_arch': {
      const kitties = [
        { id: 'left-1', cx: 17.5, cy: 46, tilt: -8, delay: 0 },
        { id: 'left-2', cx: 15.5, cy: 61, tilt: -3, delay: 0.35 },
        { id: 'left-3', cx: 19, cy: 76, tilt: 6, delay: 0.7 },
        { id: 'right-1', cx: 102.5, cy: 46, tilt: 8, delay: 0.2 },
        { id: 'right-2', cx: 104.5, cy: 61, tilt: 3, delay: 0.55 },
        { id: 'right-3', cx: 101, cy: 76, tilt: -6, delay: 0.9 },
      ];

      return (
        <div className={fitBox ? fitBoxCls : 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[160%] h-[160%] pointer-events-none z-20 flex items-center justify-center'}>
          {/* Layer 1: Ambient Kawaii Pink-Cyan Glow Aura */}
          <motion.div
            aria-hidden="true"
            animate={
              prefersReducedMotion
                ? undefined
                : { scale: [0.96, 1.07, 0.96], opacity: [0.45, 0.85, 0.45] }
            }
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-[15%] rounded-full bg-[radial-gradient(circle,transparent_54%,rgba(236,72,153,0.45)_74%,rgba(56,189,248,0.28)_90%,transparent_100%)] shadow-[0_0_22px_rgba(236,72,153,0.52)]"
          />

          {/* Layer 2: Rotating Glossy Rim Sheen + Orbiting Kawaii Stars */}
          <motion.svg
            viewBox="0 0 120 120"
            animate={prefersReducedMotion ? undefined : { rotate: 360 }}
            transition={{ duration: 9.5, repeat: Infinity, ease: 'linear' }}
            className={`absolute inset-0 w-full h-full ${fitBox ? 'overflow-hidden' : 'overflow-visible'} select-none`}
          >
            <circle
              cx="60"
              cy="60"
              r="42"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.8"
              strokeDasharray="24 66 12 160"
              strokeLinecap="round"
              opacity="0.9"
            />
            <polygon points="60,5 61.2,8.4 64.6,9.6 61.2,10.8 60,14.2 58.8,10.8 55.4,9.6 58.8,8.4" fill="#FEF08A" />
            <polygon points="109,60 110,62.4 112.4,63.4 110,64.4 109,66.8 108,64.4 105.6,63.4 108,62.4" fill="#FFFFFF" />
            <circle cx="11" cy="60" r="1.7" fill="#38BDF8" />
            <circle cx="60" cy="111" r="1.6" fill="#F9A8D4" />
          </motion.svg>

          {/* Layer 3: Sculpted Kawaii Arch & Unicorn Cake */}
          <svg
            viewBox="0 0 120 120"
            className={`relative w-full h-full drop-shadow-[0_3px_14px_rgba(236,72,153,0.58)] select-none ${fitBox ? 'overflow-hidden' : 'overflow-visible'}`}
          >
            <defs>
              <linearGradient id={`kwPinkRing-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F9A8D4" />
                <stop offset="35%" stopColor="#EC4899" />
                <stop offset="70%" stopColor="#F472B6" />
                <stop offset="100%" stopColor="#DB2777" />
              </linearGradient>
              <linearGradient id={`kwGoldRim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="50%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#FDE047" />
              </linearGradient>
              <linearGradient id={`kwBubbleText-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFF1F2" />
                <stop offset="45%" stopColor="#F472B6" />
                <stop offset="100%" stopColor="#A855F7" />
              </linearGradient>
              <linearGradient id={`kwBalPinkGold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="48%" stopColor="#FB7185" />
                <stop offset="100%" stopColor="#EC4899" />
              </linearGradient>
              <linearGradient id={`kwBalSky-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#A5F3FC" />
                <stop offset="55%" stopColor="#60A5FA" />
                <stop offset="100%" stopColor="#A855F7" />
              </linearGradient>
              <linearGradient id={`kwCakeBlue-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#BAE6FD" />
                <stop offset="55%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#0284C7" />
              </linearGradient>
            </defs>

            {/* SUBTLE GOLDEN WIRE LANTERN ACCENT ALONG UPPER-LEFT OUTER CURVE */}
            <motion.g
              opacity="0.88"
              animate={prefersReducedMotion ? undefined : { rotate: [-2, 2, -2] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformBox: 'fill-box', transformOrigin: 'top center' }}
            >
              <line x1="25" y1="20" x2="25" y2="25" stroke="#FBBF24" strokeWidth="0.9" />
              <rect x="23.2" y="25" width="3.6" height="2" rx="0.7" fill={`url(#kwGoldRim-${uid})`} />
              <ellipse cx="25" cy="35" rx="6.2" ry="8" fill="none" stroke="#FCD34D" strokeWidth="0.7" />
              <ellipse cx="25" cy="35" rx="3.4" ry="8" fill="none" stroke="#FBBF24" strokeWidth="0.6" />
            </motion.g>

            {/* GLOSSY PINK & GOLD DOUBLE TUBULAR ARCH RING (center 60,60, r=42 -> inner edge outside r=37.5 DP) */}
            <circle cx="60" cy="60" r="42" fill="none" stroke={`url(#kwPinkRing-${uid})`} strokeWidth="5.8" />
            <circle cx="60" cy="60" r="39.1" fill="none" stroke={`url(#kwGoldRim-${uid})`} strokeWidth="1.7" />
            <circle cx="60" cy="60" r="44.2" fill="none" stroke="#FFFFFF" strokeWidth="0.9" strokeOpacity="0.85" />

            {/* TOP ARCHED PUFFY "HAPPY BIRTHDAY" LETTERING + PASTEL STARS (elevated cleanly on upper arch) */}
            <g>
              <defs>
                <path id={`kwHappyArc-${uid}`} d="M35 19.5 Q60 6.5 85 19.5" />
                <path id={`kwBdayArc-${uid}`} d="M29 28.5 Q60 12.5 91 28.5" />
              </defs>
              <polygon
                points="32,15 33.4,17.5 36.2,18 34.1,20 34.6,22.8 32,21.4 29.4,22.8 29.9,20 27.8,18 30.6,17.5"
                fill="#F472B6"
                stroke="#FFF"
                strokeWidth="0.6"
              />
              <polygon
                points="88,15 89.4,17.5 92.2,18 90.1,20 90.6,22.8 88,21.4 85.4,22.8 85.9,20 83.8,18 86.6,17.5"
                fill="#F472B6"
                stroke="#FFF"
                strokeWidth="0.6"
              />
              <text
                fontSize="8.4"
                fontWeight="900"
                letterSpacing="0.9"
                fontFamily="Arial Rounded MT Bold, sans-serif"
                fill={`url(#kwBubbleText-${uid})`}
                stroke="#701A75"
                strokeWidth="1.1"
                paintOrder="stroke"
              >
                <textPath href={`#kwHappyArc-${uid}`} startOffset="50%" textAnchor="middle">
                  HAPPY
                </textPath>
              </text>
              <text
                fontSize="7.4"
                fontWeight="900"
                letterSpacing="0.8"
                fontFamily="Arial Rounded MT Bold, sans-serif"
                fill={`url(#kwBubbleText-${uid})`}
                stroke="#581C87"
                strokeWidth="1.1"
                paintOrder="stroke"
              >
                <textPath href={`#kwBdayArc-${uid}`} startOffset="50%" textAnchor="middle">
                  BIRTHDAY
                </textPath>
              </text>
            </g>

            {/* 6 KAWAII WHITE BOW-KITTIES PERCHED ON OUTER RIM WITH PLAYFUL SWAY */}
            {kitties.map((k) => (
              <g key={k.id} transform={`translate(${k.cx} ${k.cy}) rotate(${k.tilt})`}>
                <motion.g
                  animate={prefersReducedMotion ? undefined : { y: [0, -1.2, 0] }}
                  transition={{ duration: 2.0, repeat: Infinity, delay: k.delay, ease: 'easeInOut' }}
                >
                  <rect x="-2.6" y="2.6" width="5.2" height="3.8" rx="1.5" fill="#38BDF8" stroke="#0284C7" strokeWidth="0.4" />
                  <circle cx="-1.1" cy="3.9" r="0.45" fill="#FDE047" />
                  <circle cx="1.1" cy="3.9" r="0.45" fill="#FDE047" />
                  <polygon points="-3.8,-1 -3.6,-4.6 -1,-2.4" fill="#FFFFFF" stroke="#FBCFE8" strokeWidth="0.4" />
                  <polygon points="3.8,-1 3.6,-4.6 1,-2.4" fill="#FFFFFF" stroke="#FBCFE8" strokeWidth="0.4" />
                  <ellipse cx="0" cy="0" rx="4.3" ry="3.4" fill="#FFFFFF" stroke="#FBCFE8" strokeWidth="0.45" />
                  <circle cx="2.2" cy="-3.2" r="1.05" fill="#F43F5E" stroke="#FFE4E6" strokeWidth="0.35" />
                  <circle cx="-1.6" cy="0" r="0.52" fill="#1E293B" />
                  <circle cx="1.6" cy="0" r="0.52" fill="#1E293B" />
                  <ellipse cx="0" cy="0.8" rx="0.6" ry="0.42" fill="#FACC15" />
                </motion.g>
              </g>
            ))}

            {/* LOWER-LEFT & LOWER-RIGHT BALLOONS & STAR GIFT BOXES (buoyant rim float) */}
            <motion.g
              animate={prefersReducedMotion ? undefined : { y: [0, -1.5, 0] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            >
              <circle cx="23" cy="84" r="4.8" fill={`url(#kwBalPinkGold-${uid})`} stroke="#FFF" strokeWidth="0.5" />
              <circle cx="31" cy="88.5" r="4.6" fill={`url(#kwBalSky-${uid})`} stroke="#FFF" strokeWidth="0.5" />
              <circle cx="24" cy="94" r="5" fill={`url(#kwBalPinkGold-${uid})`} stroke="#FFF" strokeWidth="0.5" />
              <rect x="27" y="97" width="10.5" height="8.5" rx="1.6" fill="#F43F5E" stroke="#FDE047" strokeWidth="0.6" />
              <rect x="31.2" y="97" width="2.1" height="8.5" fill="#FBBF24" />
              <polygon
                points="40.5,94 41.8,97.2 45,97.6 42.5,99.8 43.2,103 40.5,101.4 37.8,103 38.5,99.8 36,97.6 39.2,97.2"
                fill="#FDE047"
                stroke="#F59E0B"
                strokeWidth="0.45"
              />
            </motion.g>
            <motion.g
              animate={prefersReducedMotion ? undefined : { y: [0, -1.5, 0] }}
              transition={{ duration: 2.8, repeat: Infinity, delay: 0.45, ease: 'easeInOut' }}
            >
              <circle cx="97" cy="84" r="4.8" fill={`url(#kwBalPinkGold-${uid})`} stroke="#FFF" strokeWidth="0.5" />
              <circle cx="89" cy="88.5" r="4.6" fill={`url(#kwBalSky-${uid})`} stroke="#FFF" strokeWidth="0.5" />
              <circle cx="96" cy="94" r="5" fill={`url(#kwBalPinkGold-${uid})`} stroke="#FFF" strokeWidth="0.5" />
              <rect x="82.5" y="97" width="10.5" height="8.5" rx="1.6" fill="#F43F5E" stroke="#FDE047" strokeWidth="0.6" />
              <rect x="86.7" y="97" width="2.1" height="8.5" fill="#FBBF24" />
              <polygon
                points="79.5,94 80.8,97.2 84,97.6 81.5,99.8 82.2,103 79.5,101.4 76.8,103 77.5,99.8 75,97.6 78.2,97.2"
                fill="#FDE047"
                stroke="#F59E0B"
                strokeWidth="0.45"
              />
            </motion.g>

            {/* CENTERED 2-TIER SKY-BLUE UNICORN BIRTHDAY CAKE (nestled cleanly on bottom rim) */}
            <g transform="translate(60, 104) scale(0.88)">
              <path d="M-8 -11 A8 8 0 0 1 8 -11" fill="none" stroke="#FB7185" strokeWidth="1.9" strokeLinecap="round" />
              <path d="M-6.2 -11 A6.2 6.2 0 0 1 6.2 -11" fill="none" stroke="#FDE047" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M-4.5 -11 A4.5 4.5 0 0 1 4.5 -11" fill="none" stroke="#38BDF8" strokeWidth="1.4" strokeLinecap="round" />
              <ellipse cx="0" cy="10" rx="12.5" ry="3" fill="#FDA4AF" stroke="#FFF1F2" strokeWidth="0.6" />
              <rect x="-10" y="0.5" width="20" height="9" rx="2.8" fill={`url(#kwCakeBlue-${uid})`} stroke="#E0F2FE" strokeWidth="0.6" />
              <path d="M-10 6.5 Q-6 9 -2 6.5 Q2 9 6 6.5 Q8 8 10 6.5 L10 9.5 L-10 9.5 Z" fill="#FFFFFF" opacity="0.92" />
              <rect x="-7.2" y="-7.5" width="14.4" height="8" rx="2.5" fill={`url(#kwCakeBlue-${uid})`} stroke="#E0F2FE" strokeWidth="0.6" />
              <path
                d="M-5.5 -1.5 C-7 -3 -8.5 -1.5 -7 0 L-5.5 1.8 L-4 0 C-2.5 -1.5 -4 -3 -5.5 -1.5 Z"
                fill="#F43F5E"
                stroke="#FFF"
                strokeWidth="0.35"
              />
              <polygon points="4.5,2 5.2,3.6 7,3.8 5.6,5 6,6.8 4.5,5.9 3,6.8 3.4,5 2,3.8 3.8,3.6" fill="#FDE047" />
              <ellipse cx="0" cy="-10" rx="2.8" ry="2.2" fill="#FFFFFF" />
              <circle cx="0" cy="-12.8" r="2.2" fill="#FFFFFF" />
              <polygon points="-0.5,-14.8 0,-17.5 0.5,-14.8" fill="#FACC15" />
              <circle cx="-0.8" cy="-13" r="0.35" fill="#1E293B" />
              <circle cx="0.8" cy="-13" r="0.35" fill="#1E293B" />
            </g>

            {/* CRISP TWINKLE SPARKLES */}
            <motion.polygon
              points="96,30 97.2,32.8 100,34 97.2,35.2 96,38 94.8,35.2 92,34 94.8,32.8"
              fill="#FFFFFF"
              animate={prefersReducedMotion ? undefined : { scale: [0.75, 1.3, 0.75], opacity: [0.45, 1, 0.45] }}
              transition={{ duration: 1.6, repeat: Infinity }}
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            />
            <motion.polygon
              points="24,30 25.1,32.5 27.6,33.6 25.1,34.7 24,37.2 22.9,34.7 20.4,33.6 22.9,32.5"
              fill="#FEF08A"
              animate={prefersReducedMotion ? undefined : { scale: [1.25, 0.75, 1.25], opacity: [1, 0.45, 1] }}
              transition={{ duration: 1.9, repeat: Infinity }}
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            />
          </svg>
        </div>
      );
    }

    // =========================================================================
    // 1. HAPPY BIRTHDAY (HBD) PARTY GIFT FRAME — 299 coins / 1d
    // =========================================================================
    case 'bday_hbd_gift': {
      const hbdBeads = [
        { angle: 34, grad: `beadPink-${uid}`, r: 3.1 },
        { angle: 54, grad: `beadYellow-${uid}`, r: 2.9 },
        { angle: 74, grad: `beadBlue-${uid}`, r: 3.2 },
        { angle: 94, grad: `beadPurple-${uid}`, r: 2.9 },
        { angle: 114, grad: `beadPink-${uid}`, r: 3.1 },
        { angle: 134, grad: `beadYellow-${uid}`, r: 2.9 },
        { angle: 226, grad: `beadYellow-${uid}`, r: 2.9 },
        { angle: 246, grad: `beadPink-${uid}`, r: 3.1 },
        { angle: 266, grad: `beadPurple-${uid}`, r: 2.9 },
        { angle: 286, grad: `beadBlue-${uid}`, r: 3.2 },
        { angle: 306, grad: `beadYellow-${uid}`, r: 2.9 },
        { angle: 326, grad: `beadPink-${uid}`, r: 3.1 },
      ];
      const carnivalBulbs = [
        { cx: 36, cy: 21, color: '#FEF08A', delay: 0 },
        { cx: 44, cy: 15, color: '#67E8F9', delay: 0.2 },
        { cx: 52, cy: 12, color: '#FEF08A', delay: 0.4 },
        { cx: 60, cy: 11, color: '#F472B6', delay: 0.6 },
        { cx: 68, cy: 12, color: '#FEF08A', delay: 0.4 },
        { cx: 76, cy: 15, color: '#67E8F9', delay: 0.2 },
        { cx: 84, cy: 21, color: '#FEF08A', delay: 0 },
      ];

      return (
        <div className={fitBox ? fitBoxCls : 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[160%] h-[160%] pointer-events-none z-20 flex items-center justify-center'}>
          {/* Layer 1: Ambient Fiesta Rainbow Glow */}
          <motion.div
            aria-hidden="true"
            animate={
              prefersReducedMotion
                ? undefined
                : { scale: [0.96, 1.07, 0.96], opacity: [0.42, 0.84, 0.42] }
            }
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-[15%] rounded-full bg-[radial-gradient(circle,transparent_54%,rgba(236,72,153,0.42)_74%,rgba(6,182,212,0.28)_90%,transparent_100%)] shadow-[0_0_20px_rgba(236,72,153,0.5)]"
          />

          {/* Layer 2: Rotating Party Confetti & Shimmer Ring */}
          <motion.svg
            viewBox="0 0 120 120"
            animate={prefersReducedMotion ? undefined : { rotate: 360 }}
            transition={{ duration: 9, repeat: Infinity, ease: 'linear' }}
            className={`absolute inset-0 w-full h-full ${fitBox ? 'overflow-hidden' : 'overflow-visible'} select-none`}
          >
            <circle
              cx="60"
              cy="60"
              r="41.5"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.6"
              strokeDasharray="22 68 10 160"
              strokeLinecap="round"
              opacity="0.88"
            />
            <circle cx="10" cy="60" r="1.7" fill="#FACC15" />
            <circle cx="110" cy="60" r="1.7" fill="#38BDF8" />
            <rect x="58" y="4" width="3.5" height="1.6" rx="0.8" fill="#F43F5E" />
            <rect x="58" y="114" width="3.5" height="1.6" rx="0.8" fill="#34D399" />
          </motion.svg>

          {/* Layer 3: Main SVG Frame */}
          <svg
            viewBox="0 0 120 120"
            className={`relative w-full h-full drop-shadow-[0_2px_12px_rgba(219,39,119,0.58)] select-none ${fitBox ? 'overflow-hidden' : 'overflow-visible'}`}
          >
            <defs>
              <linearGradient id={`hbdRing-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#EC4899" />
                <stop offset="25%" stopColor="#8B5CF6" />
                <stop offset="50%" stopColor="#06B6D4" />
                <stop offset="75%" stopColor="#FACC15" />
                <stop offset="100%" stopColor="#F43F5E" />
              </linearGradient>
              <linearGradient id={`hbdMarquee-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#BE185D" />
                <stop offset="50%" stopColor="#9D174D" />
                <stop offset="100%" stopColor="#700C36" />
              </linearGradient>
              <linearGradient id={`hbdLetterH-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FF6BB5" />
                <stop offset="40%" stopColor="#F43F5E" />
                <stop offset="100%" stopColor="#BE123C" />
              </linearGradient>
              <linearGradient id={`hbdLetterB-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="40%" stopColor="#FBBF24" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
              <linearGradient id={`hbdLetterD-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#67E8F9" />
                <stop offset="40%" stopColor="#06B6D4" />
                <stop offset="100%" stopColor="#0369A1" />
              </linearGradient>
              <linearGradient id={`hbdGold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="40%" stopColor="#FACC15" />
                <stop offset="80%" stopColor="#EAB308" />
                <stop offset="100%" stopColor="#A16207" />
              </linearGradient>
              <linearGradient id={`hbdGiftMain-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#C026D3" />
                <stop offset="50%" stopColor="#9333EA" />
                <stop offset="100%" stopColor="#6B21A8" />
              </linearGradient>
              <linearGradient id={`hbdGiftSub-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F472B6" />
                <stop offset="50%" stopColor="#DB2777" />
                <stop offset="100%" stopColor="#9D174D" />
              </linearGradient>
              <radialGradient id={`beadPink-${uid}`} cx="35%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#FFF1F2" />
                <stop offset="30%" stopColor="#FB7185" />
                <stop offset="80%" stopColor="#E11D48" />
                <stop offset="100%" stopColor="#881337" />
              </radialGradient>
              <radialGradient id={`beadYellow-${uid}`} cx="35%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#FEF9C3" />
                <stop offset="30%" stopColor="#FACC15" />
                <stop offset="80%" stopColor="#EAB308" />
                <stop offset="100%" stopColor="#854D0E" />
              </radialGradient>
              <radialGradient id={`beadBlue-${uid}`} cx="35%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#E0F2FE" />
                <stop offset="30%" stopColor="#38BDF8" />
                <stop offset="80%" stopColor="#0284C7" />
                <stop offset="100%" stopColor="#075985" />
              </radialGradient>
              <radialGradient id={`beadPurple-${uid}`} cx="35%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#F3E8FF" />
                <stop offset="30%" stopColor="#C084FC" />
                <stop offset="80%" stopColor="#9333EA" />
                <stop offset="100%" stopColor="#581C87" />
              </radialGradient>
              <filter id={`hbdGlow-${uid}`} x="-40%" y="-40%" width="180%" height="180%">
                <feDropShadow dx="0" dy="0" stdDeviation="1.6" floodColor="#FEF08A" floodOpacity="0.9" />
              </filter>
            </defs>

            {/* BASE CELEBRATION RING (center 60,60, r=41.5 -> cleanly outside r=37.5 DP) */}
            <circle cx="60" cy="60" r="41.5" fill="none" stroke={`url(#hbdRing-${uid})`} strokeWidth="4.4" />
            <circle cx="60" cy="60" r="39.3" fill="none" stroke="#FFFFFF" strokeWidth="0.9" strokeOpacity="0.72" />
            <circle cx="60" cy="60" r="43.8" fill="none" stroke="#FDF4FF" strokeWidth="0.65" strokeOpacity="0.45" />

            {/* 3D PEARL BEADS AROUND r=41.5 */}
            {hbdBeads.map((bead) => {
              const rad = (bead.angle * Math.PI) / 180;
              const bx = 60 + 41.5 * Math.cos(rad);
              const by = 60 + 41.5 * Math.sin(rad);
              return (
                <g key={`bead-${bead.angle}`}>
                  <circle cx={bx} cy={by} r={bead.r} fill={`url(#${bead.grad})`} stroke="#FFFFFF" strokeWidth="0.6" />
                  <circle cx={bx - bead.r * 0.35} cy={by - bead.r * 0.35} r={bead.r * 0.3} fill="#FFFFFF" opacity="0.9" />
                </g>
              );
            })}

            {/* FESTIVE WAVING PARTY STREAMERS */}
            <motion.path
              d="M17 45 Q10 54.5 16 64 Q22 73.5 15 83"
              fill="none"
              stroke="#EC4899"
              strokeWidth="1.9"
              strokeLinecap="round"
              animate={prefersReducedMotion ? undefined : { rotate: [-2.5, 2.5, -2.5] }}
              transition={{ duration: 2.3, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformBox: 'fill-box', transformOrigin: 'top center' }}
            />
            <motion.path
              d="M103 45 Q110 54.5 104 64 Q98 73.5 105 83"
              fill="none"
              stroke="#06B6D4"
              strokeWidth="1.9"
              strokeLinecap="round"
              animate={prefersReducedMotion ? undefined : { rotate: [2.5, -2.5, 2.5] }}
              transition={{ duration: 2.3, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformBox: 'fill-box', transformOrigin: 'top center' }}
            />

            {/* TOP MARQUEE BANNER ARCH WITH CHASING CARNIVAL LIGHTS & 3D "HBD" */}
            <g transform="translate(0, -3)">
              <path d="M31 28 C40 12 80 12 89 28 C84 32 36 32 31 28 Z" fill="#4C0519" opacity="0.5" />
              <path
                d="M32 26 C41 11 79 11 88 26 C83 30 37 30 32 26 Z"
                fill={`url(#hbdMarquee-${uid})`}
                stroke={`url(#hbdGold-${uid})`}
                strokeWidth="1.8"
              />
              {carnivalBulbs.map((bulb) => (
                <motion.circle
                  key={`bulb-${bulb.cx}-${bulb.cy}`}
                  cx={bulb.cx}
                  cy={bulb.cy + 3}
                  r="1.5"
                  fill={bulb.color}
                  filter={`url(#hbdGlow-${uid})`}
                  animate={prefersReducedMotion ? undefined : { opacity: [0.45, 1, 0.45], scale: [0.85, 1.25, 0.85] }}
                  transition={{ duration: 1.2, repeat: Infinity, delay: bulb.delay }}
                  style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                />
              ))}
              <polygon points="60,7 62.5,12 60,11 57.5,12" fill="#FACC15" stroke="#CA8A04" strokeWidth="0.5" />
              <circle cx="60" cy="6.5" r="0.85" fill="#FFF" />

              {/* H */}
              <path d="M43 17.5 H45.5 V21.5 H48.5 V17.5 H51 V27 H48.5 V23.5 H45.5 V27 H43 Z" fill="#700C36" transform="translate(0.5, 0.5)" />
              <path
                d="M43 17.5 C43 16.5 45.5 16.5 45.5 17.5 V21.5 H48.5 V17.5 C48.5 16.5 51 16.5 51 17.5 V27 C51 28 48.5 28 48.5 27 V23.5 H45.5 V27 C45.5 28 43 28 43 27 Z"
                fill={`url(#hbdLetterH-${uid})`}
                stroke="#FFF"
                strokeWidth="0.6"
              />
              {/* B */}
              <path
                d="M55 17 H58.5 C60.8 17 62 18 62 19.8 C62 20.8 61.2 21.5 60.2 21.8 C61.6 22.2 62.4 23.2 62.4 24.5 C62.4 26.5 60.8 27.5 58.5 27.5 H55 Z"
                fill="#78350F"
                transform="translate(0.5, 0.5)"
              />
              <path
                d="M55 17 H58.5 C60.8 17 62 18 62 19.8 C62 20.8 61.2 21.5 60.2 21.8 C61.6 22.2 62.4 23.2 62.4 24.5 C62.4 26.5 60.8 27.5 58.5 27.5 H55 Z"
                fill={`url(#hbdLetterB-${uid})`}
                stroke="#FFF"
                strokeWidth="0.6"
              />
              <path d="M57 18.8 H58.2 C59.2 18.8 59.8 19.3 59.8 20 C59.8 20.7 59.2 21.2 58.2 21.2 H57 Z" fill="#78350F" opacity="0.65" />
              <path d="M57 22.5 H58.5 C59.5 22.5 60.2 23.1 60.2 23.9 C60.2 24.8 59.5 25.5 58.5 25.5 H57 Z" fill="#78350F" opacity="0.65" />
              {/* D */}
              <path
                d="M66.5 17 H70 C73.5 17 75.8 19 75.8 22.2 C75.8 25.5 73.5 27.5 70 27.5 H66.5 Z"
                fill="#0C4A6E"
                transform="translate(0.5, 0.5)"
              />
              <path
                d="M66.5 17 H70 C73.5 17 75.8 19 75.8 22.2 C75.8 25.5 73.5 27.5 70 27.5 H66.5 Z"
                fill={`url(#hbdLetterD-${uid})`}
                stroke="#FFF"
                strokeWidth="0.6"
              />
              <path d="M68.5 19 H70 C72 19 73.4 20.3 73.4 22.2 C73.4 24.2 72 25.5 70 25.5 H68.5 Z" fill="#0C4A6E" opacity="0.65" />
            </g>

            {/* BOTTOM WRAPPED BIRTHDAY GIFT BOXES (cleanly resting on outer bottom rim) */}
            <g transform="translate(0, 3)">
              <motion.g
                animate={prefersReducedMotion ? undefined : { scale: [1, 1.035, 1] }}
                transition={{ duration: 2.3, repeat: Infinity, ease: 'easeInOut' }}
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              >
                <ellipse cx="60" cy="107" rx="17" ry="3.8" fill="#1F0429" opacity="0.5" />
                <rect x="64" y="94" width="15.5" height="12.5" rx="2" fill={`url(#hbdGiftSub-${uid})`} stroke="#FBCFE8" strokeWidth="0.6" />
                <rect x="63" y="92" width="17.5" height="3.4" rx="1" fill="#DB2777" stroke={`url(#hbdGold-${uid})`} strokeWidth="0.6" />
                <rect x="70.8" y="92" width="2.4" height="14.5" fill={`url(#hbdGold-${uid})`} />

                <rect x="44" y="91" width="23" height="16.5" rx="2.5" fill={`url(#hbdGiftMain-${uid})`} stroke="#E9D5FF" strokeWidth="0.75" />
                <rect x="42" y="88" width="27" height="4.4" rx="1.5" fill="#9333EA" stroke={`url(#hbdGold-${uid})`} strokeWidth="0.8" />
                <rect x="53.5" y="88" width="4" height="19.5" fill={`url(#hbdGold-${uid})`} stroke="#CA8A04" strokeWidth="0.3" />
                <rect x="44" y="98" width="23" height="3" fill={`url(#hbdGold-${uid})`} stroke="#CA8A04" strokeWidth="0.3" />

                <path d="M55.5 89 C46 81.5 39.5 88 52.5 90 Z" fill={`url(#hbdGold-${uid})`} stroke="#FEF08A" strokeWidth="0.9" />
                <path d="M55.5 89 C65 81.5 71.5 88 58.5 90 Z" fill={`url(#hbdGold-${uid})`} stroke="#FEF08A" strokeWidth="0.9" />
                <circle cx="55.5" cy="89.5" r="2.5" fill="#FEF08A" stroke="#B45309" strokeWidth="0.8" />
                <circle cx="54.8" cy="88.7" r="0.85" fill="#FFF" />
              </motion.g>
            </g>

            {/* ANIMATED TWINKLE STARS */}
            <motion.polygon
              points="26,32 27.5,35 30.5,36 27.5,37 26,40 24.5,37 21.5,36 24.5,35"
              fill="#FDE047"
              animate={prefersReducedMotion ? undefined : { scale: [0.8, 1.3, 0.8], opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 1.6, repeat: Infinity }}
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            />
            <motion.polygon
              points="94,32 95.5,35 98.5,36 95.5,37 94,40 92.5,37 89.5,36 92.5,35"
              fill="#FDE047"
              animate={prefersReducedMotion ? undefined : { scale: [1.3, 0.8, 1.3], opacity: [1, 0.5, 1] }}
              transition={{ duration: 1.8, repeat: Infinity }}
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            />
          </svg>
        </div>
      );
    }

    // =========================================================================
    // 2. BIRTHDAY CAKE DELIGHT FRAME — 699 coins / 1d
    // =========================================================================
    case 'bday_cake_delight': {
      const cakeSprinkles = [
        { angle: 162, fill: '#F43F5E', rot: 30 },
        { angle: 180, fill: '#38BDF8', rot: -45 },
        { angle: 198, fill: '#FACC15', rot: 15 },
        { angle: 140, fill: '#A855F7', rot: 60 },
        { angle: 112, fill: '#34D399', rot: 0 },
        { angle: 68, fill: '#F43F5E', rot: 45 },
        { angle: 40, fill: '#38BDF8', rot: -20 },
        { angle: 18, fill: '#FACC15', rot: 35 },
        { angle: 0, fill: '#EC4899', rot: -60 },
        { angle: 342, fill: '#A855F7', rot: 10 },
      ];

      return (
        <div className={fitBox ? fitBoxCls : 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[160%] h-[160%] pointer-events-none z-20 flex items-center justify-center'}>
          {/* Layer 1: Warm Candlelit Pastry Aura */}
          <motion.div
            aria-hidden="true"
            animate={
              prefersReducedMotion
                ? undefined
                : { scale: [0.96, 1.07, 0.96], opacity: [0.45, 0.85, 0.45] }
            }
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-[15%] rounded-full bg-[radial-gradient(circle,transparent_54%,rgba(251,146,60,0.42)_74%,rgba(244,114,182,0.26)_90%,transparent_100%)] shadow-[0_0_22px_rgba(251,146,60,0.52)]"
          />

          {/* Layer 2: Rotating Sugar Sparkle & Shimmer Orbit */}
          <motion.svg
            viewBox="0 0 120 120"
            animate={prefersReducedMotion ? undefined : { rotate: 360 }}
            transition={{ duration: 10.5, repeat: Infinity, ease: 'linear' }}
            className={`absolute inset-0 w-full h-full ${fitBox ? 'overflow-hidden' : 'overflow-visible'} select-none`}
          >
            <circle
              cx="60"
              cy="60"
              r="41.5"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.6"
              strokeDasharray="24 72 10 154"
              strokeLinecap="round"
              opacity="0.88"
            />
            <polygon points="109,59 110.2,61.6 112.8,62.8 110.2,64 109,66.6 107.8,64 105.2,62.8 107.8,61.6" fill="#FEF08A" />
            <circle cx="11" cy="60" r="1.7" fill="#FBCFE8" />
            <circle cx="60" cy="111" r="1.6" fill="#38BDF8" />
          </motion.svg>

          {/* Layer 3: Main Cake Frame */}
          <svg
            viewBox="0 0 120 120"
            className={`relative w-full h-full drop-shadow-[0_2px_14px_rgba(251,146,60,0.58)] select-none ${fitBox ? 'overflow-hidden' : 'overflow-visible'}`}
          >
            <defs>
              <linearGradient id={`cakeRing-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FED7AA" />
                <stop offset="35%" stopColor="#FDE68A" />
                <stop offset="70%" stopColor="#FBCFE8" />
                <stop offset="100%" stopColor="#FED7AA" />
              </linearGradient>
              <linearGradient id={`cakeFrost-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#92400E" />
                <stop offset="50%" stopColor="#B45309" />
                <stop offset="100%" stopColor="#78350F" />
              </linearGradient>
              <linearGradient id={`cakeCream-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="60%" stopColor="#FFF1F2" />
                <stop offset="100%" stopColor="#FCE7F3" />
              </linearGradient>
              <radialGradient id={`cakeFlameHalo-${uid}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.9" />
                <stop offset="55%" stopColor="#F97316" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#F97316" stopOpacity="0" />
              </radialGradient>
              <filter id={`flameGlow-${uid}`} x="-60%" y="-60%" width="220%" height="220%">
                <feDropShadow dx="0" dy="0" stdDeviation="2.2" floodColor="#F97316" floodOpacity="0.95" />
              </filter>
            </defs>

            {/* BASE PASTRY RING (center 60,60, r=41.5 -> cleanly outside r=37.5 DP) */}
            <circle cx="60" cy="60" r="41.5" fill="none" stroke={`url(#cakeRing-${uid})`} strokeWidth="5" />
            <circle cx="60" cy="60" r="39.2" fill="none" stroke="#FDE68A" strokeWidth="1.2" strokeDasharray="4 2" />

            {/* RAINBOW SPRINKLES AROUND r=41.5 */}
            {cakeSprinkles.map((sprinkle) => {
              const rad = (sprinkle.angle * Math.PI) / 180;
              const sx = 60 + 41.5 * Math.cos(rad);
              const sy = 60 + 41.5 * Math.sin(rad);
              return (
                <rect
                  key={`sprinkle-${sprinkle.angle}`}
                  x={sx - 1.6}
                  y={sy - 0.75}
                  width="3.2"
                  height="1.5"
                  rx="0.75"
                  fill={sprinkle.fill}
                  transform={`rotate(${sprinkle.rot} ${sx} ${sy})`}
                />
              );
            })}

            {/* BOTTOM WHIPPED CREAM WAVES & PEARLS */}
            <g transform="translate(0, 3)">
              <path
                d="M40 96 Q46 102 53 98 Q60 103 67 98 Q74 102 80 96"
                fill="none"
                stroke={`url(#cakeCream-${uid})`}
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <circle cx="46" cy="100" r="1.5" fill="#FFF" />
              <circle cx="60" cy="101" r="1.8" fill="#FFF" />
              <circle cx="74" cy="100" r="1.5" fill="#FFF" />
            </g>

            {/* TOP BIRTHDAY CAKE WITH CHERRIES, 3 CANDLES & PULSING CANDLE HALO */}
            <g transform="translate(0, -3.5)">
              <motion.ellipse
                cx="60"
                cy="4"
                rx="16"
                ry="8"
                fill={`url(#cakeFlameHalo-${uid})`}
                animate={prefersReducedMotion ? undefined : { scale: [0.88, 1.22, 0.88], opacity: [0.5, 0.9, 0.5] }}
                transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              />
              <path
                d="M37 25 C37 19 83 19 83 25 L83 32 C80 36 77 32 73 36 C69 32 65 36 60 31 C55 36 51 32 47 36 C43 32 40 35 37 32 Z"
                fill={`url(#cakeFrost-${uid})`}
                stroke="#542407"
                strokeWidth="0.8"
              />
              <path
                d="M39 24 C39 20 81 20 81 24 L81 29 C78 32 76 29 72 32 C68 28 64 32 60 27 C56 32 52 28 48 32 C44 29 42 31 39 29 Z"
                fill={`url(#cakeCream-${uid})`}
                stroke="#FECDD3"
                strokeWidth="0.8"
              />
              <circle cx="47" cy="20" r="3.2" fill="#DC2626" />
              <circle cx="46" cy="19" r="0.9" fill="#FFF" opacity="0.9" />
              <path d="M47 17 Q48 12 52 13" fill="none" stroke="#15803D" strokeWidth="0.8" />
              <circle cx="73" cy="20" r="3.2" fill="#DC2626" />
              <circle cx="72" cy="19" r="0.9" fill="#FFF" opacity="0.9" />
              <path d="M73 17 Q74 12 78 13" fill="none" stroke="#15803D" strokeWidth="0.8" />

              {/* Candles */}
              <rect x="50.5" y="12" width="3" height="10" rx="1" fill="#38BDF8" stroke="#0284C7" strokeWidth="0.5" />
              <line x1="50.5" y1="15" x2="53.5" y2="14" stroke="#FFF" strokeWidth="1" />
              <line x1="50.5" y1="18" x2="53.5" y2="17" stroke="#FFF" strokeWidth="1" />
              <line x1="52" y1="12" x2="52" y2="9" stroke="#334155" strokeWidth="0.75" />

              <rect x="58.5" y="9" width="3" height="13" rx="1" fill="#F43F5E" stroke="#BE123C" strokeWidth="0.5" />
              <line x1="58.5" y1="13" x2="61.5" y2="12" stroke="#FDE047" strokeWidth="1" />
              <line x1="58.5" y1="17" x2="61.5" y2="16" stroke="#FDE047" strokeWidth="1" />
              <line x1="60" y1="9" x2="60" y2="6" stroke="#334155" strokeWidth="0.75" />

              <rect x="66.5" y="12" width="3" height="10" rx="1" fill="#FACC15" stroke="#CA8A04" strokeWidth="0.5" />
              <line x1="66.5" y1="15" x2="69.5" y2="14" stroke="#FFF" strokeWidth="1" />
              <line x1="66.5" y1="18" x2="69.5" y2="17" stroke="#FFF" strokeWidth="1" />
              <line x1="68" y1="12" x2="68" y2="9" stroke="#334155" strokeWidth="0.75" />

              {/* Flickering Flames */}
              <motion.path
                d="M52 9 C50 6 51 3 52 2 C53 3 54 6 52 9 Z"
                fill="#F97316"
                filter={`url(#flameGlow-${uid})`}
                animate={prefersReducedMotion ? undefined : { scale: [1, 1.25, 0.95, 1.15, 1], y: [0, -0.6, 0.4, -0.3, 0] }}
                transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
              />
              <circle cx="52" cy="6" r="1.2" fill="#FEF08A" />

              <motion.path
                d="M60 6 C58 3 59 0.5 60 0 C61 0.5 62 3 60 6 Z"
                fill="#F97316"
                filter={`url(#flameGlow-${uid})`}
                animate={prefersReducedMotion ? undefined : { scale: [1, 1.32, 0.9, 1.22, 1], y: [0, -0.8, 0.3, -0.5, 0] }}
                transition={{ duration: 0.95, repeat: Infinity, ease: 'easeInOut' }}
              />
              <circle cx="60" cy="3.5" r="1.4" fill="#FEF08A" />

              <motion.path
                d="M68 9 C66 6 67 3 68 2 C69 3 70 6 68 9 Z"
                fill="#F97316"
                filter={`url(#flameGlow-${uid})`}
                animate={prefersReducedMotion ? undefined : { scale: [1, 1.22, 0.92, 1.18, 1], y: [0, -0.5, 0.5, -0.3, 0] }}
                transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
              />
              <circle cx="68" cy="6" r="1.2" fill="#FEF08A" />
            </g>
          </svg>
        </div>
      );
    }

    // =========================================================================
    // 3. PARTY HAT & PLAYFUL EARS FRAME — 449 coins / 1d
    // =========================================================================
    case 'bday_party_hat':
      return (
        <div className={fitBox ? fitBoxCls : 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[160%] h-[160%] pointer-events-none z-20 flex items-center justify-center'}>
          {/* Layer 1: Ambient Sky-Cyan Celebration Pulse */}
          <motion.div
            aria-hidden="true"
            animate={
              prefersReducedMotion
                ? undefined
                : { scale: [0.96, 1.07, 0.96], opacity: [0.42, 0.84, 0.42] }
            }
            transition={{ duration: 2.3, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-[15%] rounded-full bg-[radial-gradient(circle,transparent_54%,rgba(56,189,248,0.44)_74%,rgba(250,204,21,0.24)_90%,transparent_100%)] shadow-[0_0_20px_rgba(56,189,248,0.52)]"
          />

          {/* Layer 2: Rotating Party Confetti & Shimmer Orbit */}
          <motion.svg
            viewBox="0 0 120 120"
            animate={prefersReducedMotion ? undefined : { rotate: 360 }}
            transition={{ duration: 8.5, repeat: Infinity, ease: 'linear' }}
            className={`absolute inset-0 w-full h-full ${fitBox ? 'overflow-hidden' : 'overflow-visible'} select-none`}
          >
            <circle
              cx="60"
              cy="60"
              r="41.5"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.6"
              strokeDasharray="20 74 10 156"
              strokeLinecap="round"
              opacity="0.88"
            />
            <rect x="107" y="59" width="3.5" height="1.6" rx="0.8" fill="#FACC15" transform="rotate(25 108.7 59.8)" />
            <rect x="10" y="59" width="3.5" height="1.6" rx="0.8" fill="#F43F5E" transform="rotate(-25 11.7 59.8)" />
            <circle cx="60" cy="111" r="1.7" fill="#38BDF8" />
          </motion.svg>

          {/* Layer 3: Party Hat & Ears */}
          <svg
            viewBox="0 0 120 120"
            className={`relative w-full h-full drop-shadow-[0_2px_12px_rgba(56,189,248,0.6)] select-none ${fitBox ? 'overflow-hidden' : 'overflow-visible'}`}
          >
            <defs>
              <linearGradient id={`hatEar-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#7DD3FC" />
                <stop offset="60%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#0284C7" />
              </linearGradient>
              <linearGradient id={`hatEarInner-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FCE7F3" />
                <stop offset="60%" stopColor="#F472B6" />
                <stop offset="100%" stopColor="#DB2777" />
              </linearGradient>
              <linearGradient id={`hatRing-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="50%" stopColor="#0EA5E9" />
                <stop offset="100%" stopColor="#0284C7" />
              </linearGradient>
              <linearGradient id={`hatCone-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F97316" />
                <stop offset="35%" stopColor="#FACC15" />
                <stop offset="70%" stopColor="#06B6D4" />
                <stop offset="100%" stopColor="#EC4899" />
              </linearGradient>
            </defs>

            {/* SKY BLUE RING (center 60,60, r=41.5 -> cleanly outside r=37.5 DP) */}
            <circle cx="60" cy="60" r="41.5" fill="none" stroke={`url(#hatRing-${uid})`} strokeWidth="4.6" />
            <circle cx="60" cy="60" r="39.3" fill="none" stroke="#FFFFFF" strokeWidth="1" strokeOpacity="0.72" />

            {/* PLAYFUL BOUNCING EARS + CONE PARTY HAT */}
            <g transform="translate(0, -3.5)">
              <motion.g
                animate={prefersReducedMotion ? undefined : { y: [0, -1.7, 0], rotate: [-2, 2, -2] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                style={{ transformBox: 'fill-box', transformOrigin: 'bottom center' }}
              >
                <path
                  d="M46 28 C38 12 24 16 32 33 C36 39 44 36 46 28 Z"
                  fill={`url(#hatEar-${uid})`}
                  stroke="#BAE6FD"
                  strokeWidth="1.2"
                />
                <path d="M42 28 C37 18 28 20 34 32 C37 35 41 33 42 28 Z" fill={`url(#hatEarInner-${uid})`} />

                <path
                  d="M74 28 C82 12 96 16 88 33 C84 39 76 36 74 28 Z"
                  fill={`url(#hatEar-${uid})`}
                  stroke="#BAE6FD"
                  strokeWidth="1.2"
                />
                <path d="M78 28 C83 18 92 20 86 32 C83 35 79 33 78 28 Z" fill={`url(#hatEarInner-${uid})`} />

                <polygon points="60,7 49,34 71,34" fill="#0C4A6E" opacity="0.35" />
                <polygon points="60,9 50,33 70,33" fill={`url(#hatCone-${uid})`} stroke="#FEF08A" strokeWidth="1" />
                <clipPath id={`hatClip-${uid}`}>
                  <polygon points="60,9 50,33 70,33" />
                </clipPath>
                <g clipPath={`url(#hatClip-${uid})`}>
                  <line x1="45" y1="18" x2="75" y2="14" stroke="#FDE047" strokeWidth="2.5" />
                  <line x1="45" y1="24" x2="75" y2="20" stroke="#0284C7" strokeWidth="2.5" />
                  <line x1="45" y1="30" x2="75" y2="26" stroke="#F43F5E" strokeWidth="2.5" />
                </g>
                <ellipse cx="60" cy="33" rx="10.5" ry="2" fill="#FEF08A" stroke="#EAB308" strokeWidth="0.8" />
                <circle cx="60" cy="8" r="3.2" fill="#FDE047" stroke="#CA8A04" strokeWidth="0.8" />
                <circle cx="59" cy="7" r="1.1" fill="#FFF" opacity="0.9" />
              </motion.g>
            </g>

            {/* TWINKLING PARTY STARS */}
            <motion.polygon
              points="23,34 24.3,36.8 27.1,38 24.3,39.2 23,42 21.7,39.2 18.9,38 21.7,36.8"
              fill="#FACC15"
              animate={prefersReducedMotion ? undefined : { scale: [0.75, 1.3, 0.75], opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            />
            <motion.polygon
              points="97,34 98.3,36.8 101.1,38 98.3,39.2 97,42 95.7,39.2 92.9,38 95.7,36.8"
              fill="#FACC15"
              animate={prefersReducedMotion ? undefined : { scale: [1.3, 0.75, 1.3], opacity: [1, 0.5, 1] }}
              transition={{ duration: 1.8, repeat: Infinity }}
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            />
          </svg>
        </div>
      );

    // =========================================================================
    // 4. FESTIVE FIREWORKS 2022 FRAME — 299 coins / 1d
    // =========================================================================
    case 'bday_fireworks_2022': {
      const mainFireworkRays = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
      const subFireworkRays = [45, 135, 225, 315];

      return (
        <div className={fitBox ? fitBoxCls : 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[160%] h-[160%] pointer-events-none z-20 flex items-center justify-center'}>
          {/* Layer 1: Ambient Fiery Amber-Red Glow */}
          <motion.div
            aria-hidden="true"
            animate={
              prefersReducedMotion
                ? undefined
                : { scale: [0.96, 1.08, 0.96], opacity: [0.45, 0.88, 0.45] }
            }
            transition={{ duration: 2.0, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-[15%] rounded-full bg-[radial-gradient(circle,transparent_54%,rgba(249,115,22,0.45)_74%,rgba(220,38,38,0.28)_90%,transparent_100%)] shadow-[0_0_22px_rgba(249,115,22,0.55)]"
          />

          {/* Layer 2: Rotating Golden Sparkler Orbit */}
          <motion.svg
            viewBox="0 0 120 120"
            animate={prefersReducedMotion ? undefined : { rotate: 360 }}
            transition={{ duration: 7.5, repeat: Infinity, ease: 'linear' }}
            className={`absolute inset-0 w-full h-full ${fitBox ? 'overflow-hidden' : 'overflow-visible'} select-none`}
          >
            <circle
              cx="60"
              cy="60"
              r="41.5"
              fill="none"
              stroke="#FEF08A"
              strokeWidth="1.6"
              strokeDasharray="16 64 8 172"
              strokeLinecap="round"
              opacity="0.92"
            />
            <circle cx="110" cy="60" r="1.8" fill="#FEF08A" />
            <circle cx="10" cy="60" r="1.6" fill="#F97316" />
            <circle cx="60" cy="111" r="1.7" fill="#EF4444" />
          </motion.svg>

          {/* Layer 3: Firework Ring & Animated Bursts */}
          <svg
            viewBox="0 0 120 120"
            className={`relative w-full h-full drop-shadow-[0_2px_12px_rgba(234,88,12,0.65)] select-none ${fitBox ? 'overflow-hidden' : 'overflow-visible'}`}
          >
            <defs>
              <linearGradient id={`fireRing-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FACC15" />
                <stop offset="50%" stopColor="#F97316" />
                <stop offset="100%" stopColor="#DC2626" />
              </linearGradient>
              <linearGradient id={`goldRibbon-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#991B1B" />
                <stop offset="50%" stopColor="#DC2626" />
                <stop offset="100%" stopColor="#B91C1C" />
              </linearGradient>
            </defs>

            {/* RADIANT FIREWORK RING (center 60,60, r=41.5 -> cleanly outside r=37.5 DP) */}
            <circle cx="60" cy="60" r="41.5" fill="none" stroke={`url(#fireRing-${uid})`} strokeWidth="4.6" />
            <circle cx="60" cy="60" r="39.1" fill="none" stroke="#FEF08A" strokeWidth="1" strokeOpacity="0.8" />

            {/* TOP-RIGHT EXPLODING FIREWORK BURST */}
            <g transform="translate(72, 2)">
              <motion.g
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { scale: [0.78, 1.18, 0.78], opacity: [0.65, 1, 0.65], rotate: [0, 15, 0] }
                }
                transition={{ duration: 1.7, repeat: Infinity, ease: 'easeInOut' }}
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              >
                {mainFireworkRays.map((deg) => (
                  <line
                    key={`ray-${deg}`}
                    x1="14"
                    y1="14"
                    x2={14 + 12 * Math.cos((deg * Math.PI) / 180)}
                    y2={14 + 12 * Math.sin((deg * Math.PI) / 180)}
                    stroke="#FDE047"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                  />
                ))}
                <circle cx="14" cy="14" r="3.4" fill="#EF4444" stroke="#FEF08A" strokeWidth="1" />
                <circle cx="14" cy="14" r="1.4" fill="#FFF" />
              </motion.g>
            </g>

            {/* TOP-LEFT BURST */}
            <g transform="translate(27, 8)">
              <motion.g
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { scale: [1.15, 0.75, 1.15], opacity: [1, 0.6, 1] }
                }
                transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              >
                {subFireworkRays.map((deg) => (
                  <line
                    key={`ray2-${deg}`}
                    x1="8"
                    y1="8"
                    x2={8 + 7.2 * Math.cos((deg * Math.PI) / 180)}
                    y2={8 + 7.2 * Math.sin((deg * Math.PI) / 180)}
                    stroke="#FBBF24"
                    strokeWidth="1.15"
                    strokeLinecap="round"
                  />
                ))}
                <circle cx="8" cy="8" r="2.1" fill="#F59E0B" />
              </motion.g>
            </g>

            {/* BOTTOM-LEFT RED RIBBON WITH '2022' */}
            <g transform="translate(-1, 2)">
              <path d="M19 79 C23 89 35 99 51 103 C45 97 27 89 19 79 Z" fill="#7F1D1D" />
              <path
                d="M17 77 C23 89 37 100 53 102 C46 96 29 88 20 76 Z"
                fill={`url(#goldRibbon-${uid})`}
                stroke="#FDE047"
                strokeWidth="1.2"
              />
              <text
                x="27"
                y="92"
                fill="#FEF08A"
                fontSize="7.4"
                fontWeight="900"
                fontFamily="sans-serif"
                transform="rotate(-28 31 91)"
                letterSpacing="0.5"
              >
                2022
              </text>
            </g>

            {/* TWINKLE STARS */}
            <motion.polygon
              points="102,42 103.2,44.6 105.8,45.8 103.2,47 102,49.6 100.8,47 98.2,45.8 100.8,44.6"
              fill="#FEF08A"
              animate={prefersReducedMotion ? undefined : { scale: [0.8, 1.3, 0.8], opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            />
            <motion.polygon
              points="17,54 18.2,56.6 20.8,57.8 18.2,59 17,61.6 15.8,59 13.2,57.8 15.8,56.6"
              fill="#FEF08A"
              animate={prefersReducedMotion ? undefined : { scale: [1.3, 0.8, 1.3], opacity: [1, 0.5, 1] }}
              transition={{ duration: 1.7, repeat: Infinity }}
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            />
          </svg>
        </div>
      );
    }

    default:
      return null;
  }
};
