import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export type SpecialStageEffectType =
  | 'heart-shower'
  | 'vip-sparkle'
  | 'party-pop'
  | 'fire-vibe';

export interface SpecialStageEffectPayload {
  id: string;
  type: SpecialStageEffectType;
  senderName?: string;
  triggeredAt: number;
}

interface EffectParticleSpec {
  key: string;
  leftPct: number;
  delay: number;
  duration: number;
  driftX: number;
  scale: number;
  symbol: string;
  colorClass: string;
}

const EFFECT_PARTICLES: Record<SpecialStageEffectType, EffectParticleSpec[]> = {
  'heart-shower': [
    { key: 'hs-1', leftPct: 10, delay: 0, duration: 2.3, driftX: 16, scale: 1.15, symbol: '💖', colorClass: 'text-pink-400' },
    { key: 'hs-2', leftPct: 22, delay: 0.18, duration: 2.5, driftX: -20, scale: 0.95, symbol: '❤️', colorClass: 'text-rose-500' },
    { key: 'hs-3', leftPct: 35, delay: 0.08, duration: 2.2, driftX: 18, scale: 1.25, symbol: '💘', colorClass: 'text-pink-300' },
    { key: 'hs-4', leftPct: 48, delay: 0.25, duration: 2.6, driftX: -14, scale: 1.05, symbol: '💕', colorClass: 'text-rose-400' },
    { key: 'hs-5', leftPct: 60, delay: 0.12, duration: 2.4, driftX: 22, scale: 1.2, symbol: '💖', colorClass: 'text-pink-400' },
    { key: 'hs-6', leftPct: 74, delay: 0.3, duration: 2.3, driftX: -18, scale: 1.0, symbol: '💗', colorClass: 'text-fuchsia-400' },
    { key: 'hs-7', leftPct: 86, delay: 0.05, duration: 2.5, driftX: -12, scale: 1.25, symbol: '❤️', colorClass: 'text-rose-500' },
    { key: 'hs-8', leftPct: 16, delay: 0.45, duration: 2.2, driftX: 14, scale: 0.9, symbol: '💞', colorClass: 'text-pink-300' },
    { key: 'hs-9', leftPct: 42, delay: 0.52, duration: 2.3, driftX: 16, scale: 1.1, symbol: '💖', colorClass: 'text-rose-400' },
    { key: 'hs-10', leftPct: 68, delay: 0.48, duration: 2.4, driftX: -20, scale: 1.15, symbol: '💓', colorClass: 'text-pink-500' },
    { key: 'hs-11', leftPct: 91, delay: 0.38, duration: 2.1, driftX: -16, scale: 0.95, symbol: '💕', colorClass: 'text-pink-300' },
    { key: 'hs-12', leftPct: 29, delay: 0.65, duration: 2.1, driftX: -12, scale: 1.05, symbol: '❤️', colorClass: 'text-rose-400' },
  ],
  'vip-sparkle': [
    { key: 'vs-1', leftPct: 12, delay: 0, duration: 2.1, driftX: 10, scale: 1.2, symbol: '✨', colorClass: 'text-amber-300' },
    { key: 'vs-2', leftPct: 26, delay: 0.15, duration: 2.4, driftX: -12, scale: 1.05, symbol: '🌟', colorClass: 'text-yellow-300' },
    { key: 'vs-3', leftPct: 40, delay: 0.05, duration: 2.2, driftX: 16, scale: 1.3, symbol: '💫', colorClass: 'text-cyan-300' },
    { key: 'vs-4', leftPct: 54, delay: 0.22, duration: 2.5, driftX: -15, scale: 1.1, symbol: '⭐', colorClass: 'text-amber-200' },
    { key: 'vs-5', leftPct: 68, delay: 0.1, duration: 2.3, driftX: 14, scale: 1.25, symbol: '✨', colorClass: 'text-purple-300' },
    { key: 'vs-6', leftPct: 82, delay: 0.28, duration: 2.2, driftX: -18, scale: 1.0, symbol: '🌟', colorClass: 'text-amber-300' },
    { key: 'vs-7', leftPct: 19, delay: 0.42, duration: 2.1, driftX: 12, scale: 1.15, symbol: '💫', colorClass: 'text-yellow-200' },
    { key: 'vs-8', leftPct: 47, delay: 0.48, duration: 2.3, driftX: -10, scale: 1.25, symbol: '✨', colorClass: 'text-amber-300' },
    { key: 'vs-9', leftPct: 75, delay: 0.55, duration: 2.0, driftX: -14, scale: 1.05, symbol: '💎', colorClass: 'text-cyan-300' },
    { key: 'vs-10', leftPct: 89, delay: 0.35, duration: 2.2, driftX: -16, scale: 1.15, symbol: '⭐', colorClass: 'text-amber-300' },
  ],
  'party-pop': [
    { key: 'pp-1', leftPct: 11, delay: 0, duration: 2.2, driftX: -22, scale: 1.2, symbol: '🎉', colorClass: 'text-amber-300' },
    { key: 'pp-2', leftPct: 24, delay: 0.1, duration: 2.4, driftX: 18, scale: 1.1, symbol: '🎊', colorClass: 'text-pink-400' },
    { key: 'pp-3', leftPct: 37, delay: 0.04, duration: 2.3, driftX: -14, scale: 1.25, symbol: '🥳', colorClass: 'text-yellow-300' },
    { key: 'pp-4', leftPct: 50, delay: 0.16, duration: 2.5, driftX: 20, scale: 1.15, symbol: '🎈', colorClass: 'text-rose-400' },
    { key: 'pp-5', leftPct: 63, delay: 0.08, duration: 2.2, driftX: -18, scale: 1.2, symbol: '✨', colorClass: 'text-cyan-300' },
    { key: 'pp-6', leftPct: 76, delay: 0.22, duration: 2.4, driftX: 16, scale: 1.1, symbol: '🎉', colorClass: 'text-emerald-300' },
    { key: 'pp-7', leftPct: 88, delay: 0.12, duration: 2.1, driftX: -20, scale: 1.25, symbol: '🎊', colorClass: 'text-purple-300' },
    { key: 'pp-8', leftPct: 31, delay: 0.4, duration: 2.2, driftX: 15, scale: 1.05, symbol: '🎇', colorClass: 'text-amber-300' },
    { key: 'pp-9', leftPct: 58, delay: 0.46, duration: 2.3, driftX: -14, scale: 1.15, symbol: '🎆', colorClass: 'text-pink-300' },
    { key: 'pp-10', leftPct: 81, delay: 0.5, duration: 2.1, driftX: -12, scale: 1.05, symbol: '🎈', colorClass: 'text-sky-300' },
  ],
  'fire-vibe': [
    { key: 'fv-1', leftPct: 12, delay: 0, duration: 2.0, driftX: 12, scale: 1.2, symbol: '🔥', colorClass: 'text-orange-400' },
    { key: 'fv-2', leftPct: 25, delay: 0.14, duration: 2.2, driftX: -14, scale: 1.1, symbol: '⚡', colorClass: 'text-amber-300' },
    { key: 'fv-3', leftPct: 38, delay: 0.06, duration: 2.1, driftX: 15, scale: 1.3, symbol: '🔥', colorClass: 'text-red-400' },
    { key: 'fv-4', leftPct: 52, delay: 0.2, duration: 2.3, driftX: -12, scale: 1.15, symbol: '💥', colorClass: 'text-amber-400' },
    { key: 'fv-5', leftPct: 66, delay: 0.1, duration: 2.1, driftX: 16, scale: 1.25, symbol: '🔥', colorClass: 'text-orange-500' },
    { key: 'fv-6', leftPct: 79, delay: 0.24, duration: 2.2, driftX: -16, scale: 1.1, symbol: '✨', colorClass: 'text-yellow-300' },
    { key: 'fv-7', leftPct: 90, delay: 0.08, duration: 2.0, driftX: -12, scale: 1.2, symbol: '🔥', colorClass: 'text-orange-400' },
    { key: 'fv-8', leftPct: 33, delay: 0.42, duration: 2.0, driftX: 10, scale: 1.05, symbol: '⚡', colorClass: 'text-yellow-300' },
    { key: 'fv-9', leftPct: 61, delay: 0.48, duration: 2.1, driftX: -10, scale: 1.15, symbol: '🔥', colorClass: 'text-rose-400' },
  ],
};

const EFFECT_META: Record<
  SpecialStageEffectType,
  { label: string; glowClass: string }
> = {
  'heart-shower': {
    label: 'Heart Rain',
    glowClass: 'from-pink-500/25 via-rose-500/15 to-transparent border-pink-400/50 text-pink-200',
  },
  'vip-sparkle': {
    label: 'VIP Sparkle',
    glowClass: 'from-amber-400/25 via-purple-500/20 to-transparent border-amber-300/50 text-amber-200',
  },
  'party-pop': {
    label: 'Celebration Burst',
    glowClass: 'from-cyan-400/25 via-fuchsia-500/20 to-transparent border-cyan-300/50 text-cyan-100',
  },
  'fire-vibe': {
    label: 'Hype Flame',
    glowClass: 'from-orange-500/25 via-red-500/20 to-transparent border-orange-400/50 text-orange-200',
  },
};

interface SpecialStageEffectOverlayProps {
  effect: SpecialStageEffectPayload | null;
  onComplete?: () => void;
}

export const SpecialStageEffectOverlay: React.FC<SpecialStageEffectOverlayProps> = ({
  effect,
  onComplete,
}) => {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!effect) return;
    const timer = window.setTimeout(() => {
      onCompleteRef.current?.();
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [effect?.id]);

  return (
    <AnimatePresence>
      {effect && (
        <motion.div
          key={effect.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="pointer-events-none absolute inset-0 z-[45] overflow-hidden"
          aria-hidden="true"
        >
          {/* Ambient Top-to-Bottom Stage Glow */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.75, 0.35, 0] }}
            transition={{ duration: 2.8, ease: 'easeOut' }}
            className={`absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t ${EFFECT_META[effect.type].glowClass}`}
          />

          {/* Floating Animated Stage Particles */}
          {EFFECT_PARTICLES[effect.type].map((p) => (
            <motion.div
              key={`${effect.id}-${p.key}`}
              initial={{
                bottom: '4%',
                left: `${p.leftPct}%`,
                opacity: 0,
                scale: 0.35,
                x: 0,
                rotate: -12,
              }}
              animate={{
                bottom: ['4%', '52%', '96%'],
                opacity: [0, 1, 1, 0],
                scale: [0.4, p.scale, p.scale * 1.12, 0.75],
                x: [0, p.driftX, -p.driftX * 0.5, p.driftX * 0.6],
                rotate: [-12, 14, -10, 12],
              }}
              transition={{
                duration: p.duration,
                delay: p.delay,
                ease: 'easeOut',
              }}
              className={`absolute -translate-x-1/2 text-2xl sm:text-3xl drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)] select-none ${p.colorClass}`}
            >
              {p.symbol}
            </motion.div>
          ))}

          {/* Floating Center Effect Banner */}
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.85 }}
            animate={{
              opacity: [0, 1, 1, 0],
              y: [18, 0, -6, -18],
              scale: [0.85, 1.04, 1, 0.94],
            }}
            transition={{ duration: 2.5, ease: 'easeOut' }}
            className="absolute top-6 inset-x-0 flex justify-center px-4"
          >
            <div
              className={`px-4 py-1.5 rounded-full bg-[#151829]/85 backdrop-blur-md border shadow-xl flex items-center gap-2 text-xs font-bold tracking-wide ${EFFECT_META[effect.type].glowClass}`}
            >
              <span>{EFFECT_PARTICLES[effect.type][0]?.symbol}</span>
              <span>
                {effect.senderName
                  ? `${effect.senderName} • ${EFFECT_META[effect.type].label}`
                  : EFFECT_META[effect.type].label}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
