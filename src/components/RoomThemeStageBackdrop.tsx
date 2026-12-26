import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  DEFAULT_ROOM_THEME_ID,
  getRoomThemeDefinition,
  RoomThemeDefinition,
} from '../lib/roomThemeAssets';
import { RoomThemeBirthdayDecor } from './RoomThemeBirthdayDecor';

interface RoomThemeStageBackdropProps {
  themeId?: string | null;
}

interface AmbientSparkle {
  id: string;
  leftPct: number;
  topPct: number;
  sizePx: number;
  delaySec: number;
  durationSec: number;
  color: string;
  shape: 'orb' | 'diamond';
}

const PRESET_SPARKLES: Record<RoomThemeDefinition['particlePreset'], AmbientSparkle[]> = {
  none: [],
  gold_candlelight: [
    { id: 'gc1', leftPct: 12, topPct: 14, sizePx: 7, delaySec: 0.2, durationSec: 5.5, color: 'rgba(253, 224, 71, 0.55)', shape: 'orb' },
    { id: 'gc2', leftPct: 84, topPct: 19, sizePx: 9, delaySec: 1.1, durationSec: 6.2, color: 'rgba(251, 191, 36, 0.5)', shape: 'orb' },
    { id: 'gc3', leftPct: 24, topPct: 48, sizePx: 5, delaySec: 2.0, durationSec: 4.8, color: 'rgba(254, 240, 138, 0.45)', shape: 'diamond' },
    { id: 'gc4', leftPct: 74, topPct: 58, sizePx: 6, delaySec: 0.8, durationSec: 5.8, color: 'rgba(245, 158, 11, 0.45)', shape: 'orb' },
    { id: 'gc5', leftPct: 49, topPct: 10, sizePx: 6, delaySec: 1.7, durationSec: 6.0, color: 'rgba(253, 224, 71, 0.4)', shape: 'diamond' },
  ],
  fireworks_ember: [
    { id: 'fe1', leftPct: 18, topPct: 16, sizePx: 6, delaySec: 0.0, durationSec: 4.6, color: 'rgba(244, 114, 182, 0.6)', shape: 'diamond' },
    { id: 'fe2', leftPct: 81, topPct: 14, sizePx: 8, delaySec: 1.3, durationSec: 5.2, color: 'rgba(251, 191, 36, 0.55)', shape: 'orb' },
    { id: 'fe3', leftPct: 62, topPct: 34, sizePx: 5, delaySec: 0.7, durationSec: 4.2, color: 'rgba(251, 146, 60, 0.5)', shape: 'diamond' },
    { id: 'fe4', leftPct: 33, topPct: 28, sizePx: 6, delaySec: 2.1, durationSec: 5.4, color: 'rgba(253, 164, 175, 0.5)', shape: 'orb' },
    { id: 'fe5', leftPct: 88, topPct: 54, sizePx: 5, delaySec: 1.8, durationSec: 4.9, color: 'rgba(253, 224, 71, 0.45)', shape: 'diamond' },
  ],
  pastel_confetti: [
    { id: 'pc1', leftPct: 14, topPct: 12, sizePx: 7, delaySec: 0.4, durationSec: 5.6, color: 'rgba(244, 114, 182, 0.55)', shape: 'diamond' },
    { id: 'pc2', leftPct: 86, topPct: 18, sizePx: 6, delaySec: 1.5, durationSec: 6.1, color: 'rgba(192, 132, 252, 0.55)', shape: 'orb' },
    { id: 'pc3', leftPct: 28, topPct: 62, sizePx: 5, delaySec: 0.9, durationSec: 5.0, color: 'rgba(253, 224, 71, 0.5)', shape: 'diamond' },
    { id: 'pc4', leftPct: 76, topPct: 48, sizePx: 6, delaySec: 2.4, durationSec: 5.8, color: 'rgba(125, 211, 252, 0.45)', shape: 'orb' },
    { id: 'pc5', leftPct: 52, topPct: 15, sizePx: 5, delaySec: 1.1, durationSec: 5.2, color: 'rgba(249, 168, 212, 0.5)', shape: 'diamond' },
  ],
  diamond_champagne: [
    { id: 'dc1', leftPct: 15, topPct: 22, sizePx: 6, delaySec: 0.3, durationSec: 5.4, color: 'rgba(253, 224, 71, 0.6)', shape: 'diamond' },
    { id: 'dc2', leftPct: 85, topPct: 24, sizePx: 6, delaySec: 1.4, durationSec: 5.1, color: 'rgba(110, 231, 183, 0.5)', shape: 'diamond' },
    { id: 'dc3', leftPct: 22, topPct: 56, sizePx: 7, delaySec: 2.0, durationSec: 6.2, color: 'rgba(251, 191, 36, 0.45)', shape: 'orb' },
    { id: 'dc4', leftPct: 78, topPct: 60, sizePx: 5, delaySec: 0.6, durationSec: 4.8, color: 'rgba(255, 255, 255, 0.45)', shape: 'diamond' },
    { id: 'dc5', leftPct: 50, topPct: 14, sizePx: 7, delaySec: 1.7, durationSec: 5.7, color: 'rgba(167, 243, 208, 0.45)', shape: 'orb' },
  ],
  butterfly_crystal: [
    { id: 'bc1', leftPct: 14, topPct: 18, sizePx: 7, delaySec: 0.2, durationSec: 5.2, color: 'rgba(249, 168, 212, 0.65)', shape: 'diamond' },
    { id: 'bc2', leftPct: 84, topPct: 16, sizePx: 7, delaySec: 1.1, durationSec: 5.8, color: 'rgba(147, 197, 253, 0.6)', shape: 'diamond' },
    { id: 'bc3', leftPct: 26, topPct: 48, sizePx: 5, delaySec: 1.9, durationSec: 4.9, color: 'rgba(253, 224, 71, 0.52)', shape: 'orb' },
    { id: 'bc4', leftPct: 76, topPct: 54, sizePx: 6, delaySec: 0.7, durationSec: 5.4, color: 'rgba(244, 114, 182, 0.55)', shape: 'orb' },
    { id: 'bc5', leftPct: 50, topPct: 12, sizePx: 6, delaySec: 1.5, durationSec: 5.6, color: 'rgba(255, 255, 255, 0.5)', shape: 'diamond' },
  ],
  neon_starfall: [
    { id: 'ns1', leftPct: 15, topPct: 15, sizePx: 7, delaySec: 0.1, durationSec: 4.4, color: 'rgba(236, 72, 153, 0.65)', shape: 'diamond' },
    { id: 'ns2', leftPct: 35, topPct: 24, sizePx: 6, delaySec: 0.9, durationSec: 4.8, color: 'rgba(56, 189, 248, 0.6)', shape: 'diamond' },
    { id: 'ns3', leftPct: 58, topPct: 18, sizePx: 7, delaySec: 1.6, durationSec: 5.1, color: 'rgba(251, 191, 36, 0.6)', shape: 'diamond' },
    { id: 'ns4', leftPct: 78, topPct: 28, sizePx: 6, delaySec: 0.5, durationSec: 4.6, color: 'rgba(168, 85, 247, 0.6)', shape: 'orb' },
    { id: 'ns5', leftPct: 86, topPct: 52, sizePx: 5, delaySec: 2.0, durationSec: 5.2, color: 'rgba(52, 211, 153, 0.55)', shape: 'diamond' },
  ],
  winter_snow: [
    { id: 'ws1', leftPct: 16, topPct: 14, sizePx: 6, delaySec: 0.3, durationSec: 6.0, color: 'rgba(186, 230, 253, 0.62)', shape: 'diamond' },
    { id: 'ws2', leftPct: 82, topPct: 20, sizePx: 7, delaySec: 1.2, durationSec: 6.5, color: 'rgba(224, 242, 254, 0.6)', shape: 'orb' },
    { id: 'ws3', leftPct: 30, topPct: 44, sizePx: 5, delaySec: 2.2, durationSec: 5.4, color: 'rgba(216, 180, 254, 0.52)', shape: 'diamond' },
    { id: 'ws4', leftPct: 72, topPct: 56, sizePx: 6, delaySec: 0.8, durationSec: 5.8, color: 'rgba(253, 224, 71, 0.45)', shape: 'orb' },
  ],
  festival_lanterns: [
    { id: 'fl1', leftPct: 16, topPct: 12, sizePx: 8, delaySec: 0.2, durationSec: 5.8, color: 'rgba(251, 191, 36, 0.6)', shape: 'orb' },
    { id: 'fl2', leftPct: 78, topPct: 16, sizePx: 9, delaySec: 1.0, durationSec: 6.4, color: 'rgba(245, 158, 11, 0.55)', shape: 'orb' },
    { id: 'fl3', leftPct: 46, topPct: 24, sizePx: 6, delaySec: 1.8, durationSec: 5.2, color: 'rgba(253, 224, 71, 0.5)', shape: 'orb' },
    { id: 'fl4', leftPct: 24, topPct: 60, sizePx: 5, delaySec: 0.9, durationSec: 4.9, color: 'rgba(251, 146, 60, 0.48)', shape: 'diamond' },
    { id: 'fl5', leftPct: 82, topPct: 58, sizePx: 6, delaySec: 2.1, durationSec: 5.6, color: 'rgba(253, 224, 71, 0.48)', shape: 'orb' },
  ],
  carnival_lights: [
    { id: 'cl1', leftPct: 14, topPct: 20, sizePx: 6, delaySec: 0.3, durationSec: 4.8, color: 'rgba(244, 114, 182, 0.58)', shape: 'diamond' },
    { id: 'cl2', leftPct: 84, topPct: 22, sizePx: 6, delaySec: 1.2, durationSec: 5.3, color: 'rgba(45, 212, 191, 0.52)', shape: 'orb' },
    { id: 'cl3', leftPct: 34, topPct: 38, sizePx: 5, delaySec: 2.0, durationSec: 5.0, color: 'rgba(251, 191, 36, 0.52)', shape: 'diamond' },
    { id: 'cl4', leftPct: 72, topPct: 48, sizePx: 6, delaySec: 0.8, durationSec: 5.6, color: 'rgba(232, 121, 249, 0.5)', shape: 'orb' },
  ],
  aurora_stars: [
    { id: 'as1', leftPct: 20, topPct: 18, sizePx: 6, delaySec: 0.5, durationSec: 6.4, color: 'rgba(94, 234, 212, 0.5)', shape: 'orb' },
    { id: 'as2', leftPct: 80, topPct: 22, sizePx: 5, delaySec: 1.9, durationSec: 5.8, color: 'rgba(192, 132, 252, 0.5)', shape: 'diamond' },
    { id: 'as3', leftPct: 68, topPct: 45, sizePx: 6, delaySec: 1.0, durationSec: 6.0, color: 'rgba(56, 189, 248, 0.45)', shape: 'orb' },
  ],
};

export const RoomThemeStageBackdrop: React.FC<RoomThemeStageBackdropProps> = ({
  themeId,
}) => {
  const theme = getRoomThemeDefinition(themeId);
  const [imgFailed, setImgFailed] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    setImgFailed(false);
  }, [theme.imageUrl]);

  const isActiveCustomTheme = Boolean(theme && theme.id !== DEFAULT_ROOM_THEME_ID);
  const sparkles = isActiveCustomTheme
    ? PRESET_SPARKLES[theme.particlePreset] || []
    : [];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden select-none"
    >
      <AnimatePresence mode="sync" initial={true}>
        {isActiveCustomTheme && (
          <motion.div
            key={theme.id}
            initial={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 1.06 }
            }
            animate={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1 }
            }
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.985 }
            }
            transition={{
              duration: shouldReduceMotion ? 0.18 : 0.65,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="absolute inset-0 will-change-transform"
            style={{ backgroundImage: theme.fallbackGradient }}
          >
            {theme.imageUrl && !imgFailed && (
              <img
                src={theme.imageUrl}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover object-center opacity-75 scale-[1.02]"
              />
            )}

            {/* Bespoke Pure-SVG Birthday Stage Artwork (Zero Image Imports) */}
            <RoomThemeBirthdayDecor theme={theme} variant="stage" />

            {/* Atmospheric Legibility Scrim so seats, usernames & chat share one continuous canvas */}
            <div className="absolute inset-0 bg-gradient-to-b from-[#090213]/52 via-[#090213]/52 to-[#07010f]/76" />
            <motion.div
              initial={shouldReduceMotion ? undefined : { opacity: 0, scale: 0.92 }}
              animate={shouldReduceMotion ? undefined : { opacity: 0.6, scale: 1 }}
              transition={{
                duration: shouldReduceMotion ? 0.15 : 0.85,
                delay: shouldReduceMotion ? 0 : 0.1,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="absolute inset-0"
              style={{
                background: `radial-gradient(ellipse 85% 52% at 50% 0%, ${theme.accentGlow}, transparent 76%)`,
              }}
            />

            {/* Ambient Celebration Sparkles (Honors prefers-reduced-motion) */}
            {sparkles.length > 0 && (
              <motion.div
                initial={shouldReduceMotion ? undefined : { opacity: 0 }}
                animate={shouldReduceMotion ? undefined : { opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.18 }}
                className="absolute inset-0 motion-reduce:hidden"
              >
                {sparkles.map((sp) => (
                  <span
                    key={sp.id}
                    className="absolute animate-pulse"
                    style={{
                      left: `${sp.leftPct}%`,
                      top: `${sp.topPct}%`,
                      width: `${sp.sizePx}px`,
                      height: `${sp.sizePx}px`,
                      backgroundColor: sp.color,
                      borderRadius: sp.shape === 'orb' ? '9999px' : '2px',
                      transform: sp.shape === 'diamond' ? 'rotate(45deg)' : undefined,
                      boxShadow: `0 0 ${sp.sizePx * 2.2}px ${sp.color}`,
                      animationDelay: `${sp.delaySec}s`,
                      animationDuration: `${sp.durationSec}s`,
                    }}
                  />
                ))}
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
