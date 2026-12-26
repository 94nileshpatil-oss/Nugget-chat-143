import React from 'react';
import { motion } from 'framer-motion';

interface DailyStoreFrameOverlayProps {
  frameId: string;
  fitBox?: boolean;
}

export const DAILY_STORE_FRAME_IDS = new Set([
  'fire',
  'evil_eye',
  'dragon',
  'heart',
  'crown',
  'flower',
  'butterfly',
  'star',
  'snow',
  'golden_angel_hearts',
]);

/**
 * Hollow-center ornamental SVG + Motion avatar frames (photo stays visible inside at z-0,
 * while the transparent-center ring & decorations sit cleanly on top at z-20).
 */
export const DailyStoreFrameOverlay: React.FC<DailyStoreFrameOverlayProps> = ({
  frameId,
  fitBox = false,
}) => {
  const uidSuffix = React.useId().replace(/:/g, '');
  const fitBoxCls = 'absolute inset-0 w-full h-full pointer-events-none z-[2] flex items-center justify-center overflow-hidden';

  switch (frameId) {
    case 'fire':
      return (
        <div className={fitBox ? fitBoxCls : 'absolute -inset-[32%] w-[164%] h-[164%] pointer-events-none z-20 flex items-center justify-center'}>
          <motion.svg
            viewBox="0 0 120 120"
            animate={{ rotate: 360 }}
            transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 w-full h-full drop-shadow-[0_0_8px_rgba(249,115,22,0.85)]"
          >
            <defs>
              <linearGradient id={`fireGrad-${uidSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="45%" stopColor="#F97316" />
                <stop offset="100%" stopColor="#DC2626" />
              </linearGradient>
            </defs>
            <circle
              cx="60"
              cy="60"
              r="42"
              fill="none"
              stroke={`url(#fireGrad-${uidSuffix})`}
              strokeWidth="5"
              strokeDasharray="20 6 10 5"
            />
            <circle
              cx="60"
              cy="60"
              r="38.5"
              fill="none"
              stroke="#FDBA74"
              strokeWidth="1.5"
            />
            {/* Flame Tongues on Outer Rim Only */}
            <path d="M54 18 Q60 4 66 18 Q60 14 54 18 Z" fill="#FDE047" />
            <path d="M102 54 Q116 60 102 66 Q106 60 102 54 Z" fill="#FB923C" />
            <path d="M54 102 Q60 116 66 102 Q60 106 54 102 Z" fill="#EF4444" />
            <path d="M18 54 Q4 60 18 66 Q14 60 18 54 Z" fill="#F97316" />
          </motion.svg>
        </div>
      );

    case 'evil_eye':
      return (
        <div className={fitBox ? fitBoxCls : 'absolute -inset-[30%] w-[160%] h-[160%] pointer-events-none z-20 flex items-center justify-center'}>
          <svg
            viewBox="0 0 120 120"
            className="w-full h-full drop-shadow-[0_0_8px_rgba(37,99,235,0.75)]"
          >
            <defs>
              <linearGradient id={`nazarGrad-${uidSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1D4ED8" />
                <stop offset="50%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#312E81" />
              </linearGradient>
            </defs>
            <circle
              cx="60"
              cy="60"
              r="42"
              fill="none"
              stroke={`url(#nazarGrad-${uidSuffix})`}
              strokeWidth="4.5"
            />
            <circle
              cx="60"
              cy="60"
              r="38.5"
              fill="none"
              stroke="#E0F2FE"
              strokeWidth="1.4"
            />
            {/* Nazar Charm Bead at Bottom Right */}
            <circle cx="92" cy="92" r="9.5" fill="#1E40AF" stroke="#FFFFFF" strokeWidth="1.6" />
            <circle cx="92" cy="92" r="6" fill="#FFFFFF" />
            <circle cx="92" cy="92" r="4" fill="#38BDF8" />
            <circle cx="92" cy="92" r="2" fill="#0F172A" />
          </svg>
        </div>
      );

    case 'dragon':
      return (
        <div className={fitBox ? fitBoxCls : 'absolute -inset-[32%] w-[164%] h-[164%] pointer-events-none z-20 flex items-center justify-center'}>
          <motion.svg
            viewBox="0 0 120 120"
            animate={{ rotate: -360 }}
            transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 w-full h-full drop-shadow-[0_0_8px_rgba(245,158,11,0.8)]"
          >
            <defs>
              <linearGradient id={`drgGrad-${uidSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="50%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#EA580C" />
              </linearGradient>
            </defs>
            <circle
              cx="60"
              cy="60"
              r="42"
              fill="none"
              stroke={`url(#drgGrad-${uidSuffix})`}
              strokeWidth="4.5"
              strokeDasharray="16 5"
            />
            <circle cx="60" cy="18" r="3" fill="#FEF08A" />
            <circle cx="60" cy="102" r="3" fill="#F59E0B" />
          </motion.svg>
          <svg viewBox="0 0 120 120" className="absolute inset-0 w-full h-full">
            <circle cx="60" cy="60" r="38.5" fill="none" stroke="#FCD34D" strokeWidth="1.6" />
            <path d="M35 24 L26 10 L43 20 Z" fill="#FBBF24" stroke="#FEF08A" strokeWidth="0.9" />
            <path d="M85 24 L94 10 L77 20 Z" fill="#FBBF24" stroke="#FEF08A" strokeWidth="0.9" />
            <circle cx="60" cy="16" r="4.5" fill="#10B981" stroke="#FEF08A" strokeWidth="1.3" />
          </svg>
        </div>
      );

    case 'heart':
      return (
        <div className={fitBox ? fitBoxCls : 'absolute -inset-[30%] w-[160%] h-[160%] pointer-events-none z-20 flex items-center justify-center'}>
          <svg
            viewBox="0 0 120 120"
            className="w-full h-full drop-shadow-[0_0_8px_rgba(244,63,94,0.8)]"
          >
            <defs>
              <linearGradient id={`hrtGrad-${uidSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FB7185" />
                <stop offset="50%" stopColor="#EF4444" />
                <stop offset="100%" stopColor="#EC4899" />
              </linearGradient>
            </defs>
            <circle
              cx="60"
              cy="60"
              r="42"
              fill="none"
              stroke={`url(#hrtGrad-${uidSuffix})`}
              strokeWidth="4.5"
            />
            <circle cx="60" cy="60" r="38.5" fill="none" stroke="#FECDD3" strokeWidth="1.3" />
            {/* Top Crimson Heart Emblem */}
            <path
              d="M60 22 C54 15, 46 18, 49 25 C52 30, 60 33, 60 33 C60 33, 68 30, 71 25 C74 18, 66 15, 60 22 Z"
              transform="translate(0 -9)"
              fill="#F43F5E"
              stroke="#FFE4E6"
              strokeWidth="1.2"
            />
            {/* Bottom Accent Heart */}
            <circle cx="91" cy="91" r="6.5" fill="#E11D48" stroke="#FFFFFF" strokeWidth="1.3" />
          </svg>
        </div>
      );

    case 'crown':
      return (
        <div className={fitBox ? fitBoxCls : 'absolute -inset-[32%] w-[164%] h-[164%] pointer-events-none z-20 flex items-center justify-center'}>
          <svg
            viewBox="0 0 120 120"
            className="w-full h-full drop-shadow-[0_0_8px_rgba(245,158,11,0.8)]"
          >
            <defs>
              <linearGradient id={`crnGrad-${uidSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="50%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
            </defs>
            <circle
              cx="60"
              cy="60"
              r="41.5"
              fill="none"
              stroke={`url(#crnGrad-${uidSuffix})`}
              strokeWidth="4.5"
            />
            <circle cx="60" cy="60" r="38" fill="none" stroke="#FEF9C3" strokeWidth="1.3" />
            {/* Royal Gold Crown Perched on Top Edge */}
            <path
              d="M42 22 L39 10 L51 17 L60 7 L69 17 L81 10 L78 22 Z"
              fill="#FACC15"
              stroke="#FEF08A"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <circle cx="60" cy="17" r="2.2" fill="#EC4899" />
          </svg>
        </div>
      );

    case 'flower':
      return (
        <div className={fitBox ? fitBoxCls : 'absolute -inset-[30%] w-[160%] h-[160%] pointer-events-none z-20 flex items-center justify-center'}>
          <svg
            viewBox="0 0 120 120"
            className="w-full h-full drop-shadow-[0_0_8px_rgba(255,255,255,0.65)]"
          >
            <circle cx="60" cy="60" r="41.5" fill="none" stroke="#D1FAE5" strokeWidth="3.5" />
            <circle cx="60" cy="60" r="38.5" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
            {/* White Blossoms on Rim */}
            {[
              { cx: 29, cy: 29 },
              { cx: 91, cy: 91 },
              { cx: 91, cy: 29 },
            ].map((pos, idx) => (
              <g key={`fl-${idx}`} transform={`translate(${pos.cx} ${pos.cy})`}>
                <circle cx="0" cy="-4.5" r="3.2" fill="#FFFFFF" />
                <circle cx="4.3" cy="-1.5" r="3.2" fill="#FDF2F8" />
                <circle cx="2.7" cy="3.7" r="3.2" fill="#FFFFFF" />
                <circle cx="-2.7" cy="3.7" r="3.2" fill="#FDF2F8" />
                <circle cx="-4.3" cy="-1.5" r="3.2" fill="#FFFFFF" />
                <circle cx="0" cy="0" r="2.4" fill="#FACC15" />
              </g>
            ))}
          </svg>
        </div>
      );

    case 'butterfly':
      return (
        <div className={fitBox ? fitBoxCls : 'absolute -inset-[32%] w-[164%] h-[164%] pointer-events-none z-20 flex items-center justify-center'}>
          <motion.svg
            viewBox="0 0 120 120"
            animate={{ rotate: 360 }}
            transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 w-full h-full drop-shadow-[0_0_8px_rgba(56,189,248,0.85)]"
          >
            <defs>
              <linearGradient id={`btfGrad-${uidSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#7DD3FC" />
                <stop offset="50%" stopColor="#3B82F6" />
                <stop offset="100%" stopColor="#22D3EE" />
              </linearGradient>
            </defs>
            <circle
              cx="60"
              cy="60"
              r="41.5"
              fill="none"
              stroke={`url(#btfGrad-${uidSuffix})`}
              strokeWidth="4"
              strokeDasharray="14 6"
            />
          </motion.svg>
          <motion.svg
            viewBox="0 0 120 120"
            animate={{ scale: [1, 1.04, 1] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 w-full h-full"
          >
            <circle cx="60" cy="60" r="38.5" fill="none" stroke="#BAE6FD" strokeWidth="1.4" />
            {/* Blue Butterfly Perched Top-Right */}
            <g transform="translate(91 27) rotate(22)">
              <ellipse cx="-4.5" cy="-2" rx="4.5" ry="6" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="0.8" />
              <ellipse cx="4.5" cy="-2" rx="4.5" ry="6" fill="#2563EB" stroke="#E0F2FE" strokeWidth="0.8" />
              <ellipse cx="-3" cy="4.5" rx="3" ry="3.8" fill="#60A5FA" />
              <ellipse cx="3" cy="4.5" rx="3" ry="3.8" fill="#38BDF8" />
              <rect x="-1" y="-5" width="2" height="11" rx="1" fill="#0F172A" />
            </g>
            {/* Smaller Butterfly Bottom-Left */}
            <g transform="translate(28 91) rotate(-32) scale(0.8)">
              <ellipse cx="-4.5" cy="-2" rx="4.5" ry="6" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="0.8" />
              <ellipse cx="4.5" cy="-2" rx="4.5" ry="6" fill="#2563EB" stroke="#E0F2FE" strokeWidth="0.8" />
              <rect x="-1" y="-5" width="2" height="10" rx="1" fill="#0F172A" />
            </g>
          </motion.svg>
        </div>
      );

    case 'star':
      return (
        <div className={fitBox ? fitBoxCls : 'absolute -inset-[30%] w-[160%] h-[160%] pointer-events-none z-20 flex items-center justify-center'}>
          <svg
            viewBox="0 0 120 120"
            className="w-full h-full drop-shadow-[0_0_8px_rgba(250,204,21,0.8)]"
          >
            <defs>
              <linearGradient id={`strGrad-${uidSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="55%" stopColor="#FACC15" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
            </defs>
            <circle
              cx="60"
              cy="60"
              r="41.5"
              fill="none"
              stroke={`url(#strGrad-${uidSuffix})`}
              strokeWidth="4.2"
            />
            <circle cx="60" cy="60" r="38.5" fill="none" stroke="#FEF9C3" strokeWidth="1.2" />
            <polygon
              points="60,8 63,15 70,15 64,19 66,26 60,22 54,26 56,19 50,15 57,15"
              fill="#FDE047"
              stroke="#FFFFFF"
              strokeWidth="0.9"
            />
            <circle cx="94" cy="84" r="2.6" fill="#FEF08A" />
            <circle cx="26" cy="84" r="2.2" fill="#FDE047" />
          </svg>
        </div>
      );

    case 'snow':
      return (
        <div className={fitBox ? fitBoxCls : 'absolute -inset-[32%] w-[164%] h-[164%] pointer-events-none z-20 flex items-center justify-center'}>
          <motion.svg
            viewBox="0 0 120 120"
            animate={{ rotate: 360 }}
            transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 w-full h-full drop-shadow-[0_0_8px_rgba(125,211,252,0.85)]"
          >
            <defs>
              <linearGradient id={`snwGrad-${uidSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#E0F2FE" />
                <stop offset="50%" stopColor="#67E8F9" />
                <stop offset="100%" stopColor="#818CF8" />
              </linearGradient>
            </defs>
            <circle
              cx="60"
              cy="60"
              r="41.5"
              fill="none"
              stroke={`url(#snwGrad-${uidSuffix})`}
              strokeWidth="4.2"
              strokeDasharray="12 5"
            />
          </motion.svg>
          <svg viewBox="0 0 120 120" className="absolute inset-0 w-full h-full">
            <circle cx="60" cy="60" r="38.5" fill="none" stroke="#E0F2FE" strokeWidth="1.4" />
            {/* Frost Snowflakes Along Perimeter */}
            {[
              { x: 60, y: 17 },
              { x: 92, cy: 91, y: 91 },
              { x: 28, y: 91 },
            ].map((pt, i) => (
              <g key={`sn-${i}`} transform={`translate(${pt.x} ${pt.y})`}>
                <line x1="-5" y1="0" x2="5" y2="0" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
                <line x1="0" y1="-5" x2="0" y2="5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
                <line x1="-3.5" y1="-3.5" x2="3.5" y2="3.5" stroke="#BAE6FD" strokeWidth="1.3" strokeLinecap="round" />
                <line x1="-3.5" y1="3.5" x2="3.5" y2="-3.5" stroke="#BAE6FD" strokeWidth="1.3" strokeLinecap="round" />
              </g>
            ))}
          </svg>
        </div>
      );

    case 'golden_angel_hearts':
      return (
        <div className={fitBox ? fitBoxCls : 'absolute -inset-[32%] w-[164%] h-[164%] pointer-events-none z-20 flex items-center justify-center'}>
          <svg
            viewBox="0 0 120 120"
            className="w-full h-full drop-shadow-[0_2px_8px_rgba(217,119,6,0.55)]"
          >
            <defs>
              {/* Photorealistic Brushed & Polished Metallic Gold Ring Gradient */}
              <linearGradient id={`goldRing-${uidSuffix}`} x1="8%" y1="5%" x2="92%" y2="95%">
                <stop offset="0%" stopColor="#FFFBEB" />
                <stop offset="18%" stopColor="#FDE047" />
                <stop offset="42%" stopColor="#CA8A04" />
                <stop offset="64%" stopColor="#FEF08A" />
                <stop offset="84%" stopColor="#B45309" />
                <stop offset="100%" stopColor="#FACC15" />
              </linearGradient>

              {/* Sculpted Metallic Gold Wing Gradient */}
              <linearGradient id={`goldWingL-${uidSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFBEB" />
                <stop offset="35%" stopColor="#FACC15" />
                <stop offset="75%" stopColor="#D97706" />
                <stop offset="100%" stopColor="#78350F" />
              </linearGradient>
              <linearGradient id={`goldWingR-${uidSuffix}`} x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFFBEB" />
                <stop offset="35%" stopColor="#FACC15" />
                <stop offset="75%" stopColor="#D97706" />
                <stop offset="100%" stopColor="#78350F" />
              </linearGradient>

              {/* Glossy 3D Crimson Heart Gradient */}
              <radialGradient id={`glossHeart-${uidSuffix}`} cx="35%" cy="28%" r="70%">
                <stop offset="0%" stopColor="#FCA5A5" />
                <stop offset="35%" stopColor="#EF4444" />
                <stop offset="80%" stopColor="#B91C1C" />
                <stop offset="100%" stopColor="#7F1D1D" />
              </radialGradient>
            </defs>

            {/* Thin Shiny Metallic Gold Circular Ring (Hollow Center) */}
            <circle
              cx="60"
              cy="60"
              r="41.5"
              fill="none"
              stroke={`url(#goldRing-${uidSuffix})`}
              strokeWidth="2.8"
            />
            {/* Crisp Specular Rim Reflection */}
            <circle
              cx="60"
              cy="60"
              r="40.3"
              fill="none"
              stroke="#FFFBEB"
              strokeOpacity="0.65"
              strokeWidth="0.65"
            />
            {/* Outer Deep Gold Bevel */}
            <circle
              cx="60"
              cy="60"
              r="42.8"
              fill="none"
              stroke="#92400E"
              strokeOpacity="0.45"
              strokeWidth="0.6"
            />

            {/* Elegant Golden Angel Wings Attached at Bottom Center */}
            <g>
              {/* Left Wing Layers */}
              <path
                d="M59 101 C51 98, 41 94, 30 85 C33 93, 41 98, 53 103 Z"
                fill={`url(#goldWingL-${uidSuffix})`}
                stroke="#FEF9C3"
                strokeWidth="0.6"
                strokeLinejoin="round"
              />
              <path
                d="M58.5 102 C49 102, 39 100, 32 95 C37 101, 46 105, 56 106 Z"
                fill={`url(#goldWingL-${uidSuffix})`}
                stroke="#FEF3C7"
                strokeWidth="0.55"
                strokeLinejoin="round"
              />
              <path
                d="M58.5 104 C51 106, 44 106, 38 103 C43 108, 50 110, 58 109 Z"
                fill={`url(#goldWingL-${uidSuffix})`}
                stroke="#FDE68A"
                strokeWidth="0.5"
                strokeLinejoin="round"
              />

              {/* Right Wing Layers */}
              <path
                d="M61 101 C69 98, 79 94, 90 85 C87 93, 79 98, 67 103 Z"
                fill={`url(#goldWingR-${uidSuffix})`}
                stroke="#FEF9C3"
                strokeWidth="0.6"
                strokeLinejoin="round"
              />
              <path
                d="M61.5 102 C71 102, 81 100, 88 95 C83 101, 74 105, 64 106 Z"
                fill={`url(#goldWingR-${uidSuffix})`}
                stroke="#FEF3C7"
                strokeWidth="0.55"
                strokeLinejoin="round"
              />
              <path
                d="M61.5 104 C69 106, 76 106, 82 103 C77 108, 70 110, 62 109 Z"
                fill={`url(#goldWingR-${uidSuffix})`}
                stroke="#FDE68A"
                strokeWidth="0.5"
                strokeLinejoin="round"
              />

              {/* Sculpted Gold Wing Knot Joining Bottom of Ring */}
              <path
                d="M55 100.5 Q60 98 65 100.5 Q63 106 60 108 Q57 106 55 100.5 Z"
                fill={`url(#goldRing-${uidSuffix})`}
                stroke="#FFFBEB"
                strokeWidth="0.6"
              />
            </g>

            {/* Small Glossy Red Floating Heart — Left Side */}
            <motion.g
              animate={{ y: [0, -1.6, 0] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
            >
              <path
                d="M14 55.2 C12.4 53.2, 9 53.8, 9 56.8 C9 59.5, 14 62.6, 14 62.6 C14 62.6, 19 59.5, 19 56.8 C19 53.8, 15.6 53.2, 14 55.2 Z"
                fill={`url(#glossHeart-${uidSuffix})`}
                stroke="#FECACA"
                strokeWidth="0.45"
              />
              <ellipse
                cx="11.7"
                cy="56.1"
                rx="1.15"
                ry="0.65"
                transform="rotate(-25 11.7 56.1)"
                fill="#FFFFFF"
                fillOpacity="0.82"
              />
            </motion.g>

            {/* Small Glossy Red Floating Heart — Right Side */}
            <motion.g
              animate={{ y: [0, -1.6, 0] }}
              transition={{ duration: 2.6, delay: 0.4, repeat: Infinity, ease: 'easeInOut' }}
            >
              <path
                d="M106 55.2 C104.4 53.2, 101 53.8, 101 56.8 C101 59.5, 106 62.6, 106 62.6 C106 62.6, 111 59.5, 111 56.8 C111 53.8, 107.6 53.2, 106 55.2 Z"
                fill={`url(#glossHeart-${uidSuffix})`}
                stroke="#FECACA"
                strokeWidth="0.45"
              />
              <ellipse
                cx="103.7"
                cy="56.1"
                rx="1.15"
                ry="0.65"
                transform="rotate(-25 103.7 56.1)"
                fill="#FFFFFF"
                fillOpacity="0.82"
              />
            </motion.g>
          </svg>
        </div>
      );

    default:
      return null;
  }
};
