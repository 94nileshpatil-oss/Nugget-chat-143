import React, { useEffect, useId, useRef } from 'react';
import { motion, useReducedMotion, type TargetAndTransition } from 'framer-motion';
import { User } from '../types';
import { AvatarWithFrame } from './AvatarWithFrame';
import { AUDIO_EMOJI_ITEMS, AudioEmojiArt } from './AudioEmojiDrawer';
import { DisplayName } from './DisplayName';

export interface LiveReactionPayload {
  id: string;
  userId: string;
  altUserIds?: string[];
  emojiId: string;
  user?: User | null;
  timestamp: number;
}

interface LiveAnimatedReactionOverlayProps {
  reaction: LiveReactionPayload;
  variant?: 'seat' | 'floating';
  onComplete?: () => void;
}

/* ============================================================================
 * High-Craft Inline Vector Props for Realistic Particle Effects
 * ========================================================================== */

const GlossyLipMarkSvg: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 64 46" className={className} fill="none">
      <defs>
        <linearGradient id={`${uid}-upper`} x1="16" y1="6" x2="48" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF4D79" />
          <stop offset="50%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#9F1239" />
        </linearGradient>
        <linearGradient id={`${uid}-lower`} x1="18" y1="20" x2="46" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="48%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
      </defs>
      {/* Plump upper lip with Cupid's bow */}
      <path
        d="M5 23C11 16 18 10 24.5 11.5C28 12.3 30.2 14.5 32 15.6C33.8 14.5 36 12.3 39.5 11.5C46 10 53 16 59 23C50.5 22.8 40 24.8 32 23.6C24 24.8 13.5 22.8 5 23Z"
        fill={`url(#${uid}-upper)`}
      />
      {/* Plump lower lip */}
      <path
        d="M7 24.5C15.5 24.5 24 26 32 25.2C40 26 48.5 24.5 57 24.5C52 34.5 42.5 40.5 32 40.5C21.5 40.5 12 34.5 7 24.5Z"
        fill={`url(#${uid}-lower)`}
      />
      {/* Natural lip crease line & subtle texture strokes */}
      <path
        d="M11 23.8C19 23.8 25.5 25.2 32 24.4C38.5 25.2 45 23.8 53 23.8"
        stroke="#4C0519"
        strokeOpacity="0.45"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M21 29C22.2 32 24 34.5 25.5 36"
        stroke="#881337"
        strokeOpacity="0.35"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <path
        d="M42.5 29C41.3 32 39.6 34.5 38 36"
        stroke="#881337"
        strokeOpacity="0.35"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      {/* Glossy wet specular highlights */}
      <path
        d="M20 14.8C22.5 13.6 25.5 14 27.6 15.4"
        stroke="#FFF1F2"
        strokeOpacity="0.72"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M22.5 33.2C27.5 36.2 35.5 36.2 40.5 33.4"
        stroke="#FFE4E6"
        strokeOpacity="0.82"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <ellipse cx="37.5" cy="14.6" rx="2.4" ry="1.1" fill="#FFE4E6" fillOpacity="0.55" />
    </svg>
  );
};

const GlossyHeartSvg: React.FC<{ className?: string; variant?: 'rose' | 'crimson' }> = ({
  className = 'w-full h-full',
  variant = 'rose',
}) => {
  const uid = useId().replace(/:/g, '');
  const light = variant === 'rose' ? '#FF85A6' : '#FB7185';
  const mid = variant === 'rose' ? '#F43F5E' : '#E11D48';
  const dark = variant === 'rose' ? '#BE123C' : '#881337';

  return (
    <svg viewBox="0 0 36 34" className={className} fill="none">
      <defs>
        <radialGradient id={`${uid}-hg`} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor={light} />
          <stop offset="55%" stopColor={mid} />
          <stop offset="100%" stopColor={dark} />
        </radialGradient>
      </defs>
      <path
        d="M18 31.2C17.4 31.2 4 21.8 4 11.4C4 6.5 7.9 2.8 12.6 2.8C15.3 2.8 17.2 4.1 18 5.7C18.8 4.1 20.7 2.8 23.4 2.8C28.1 2.8 32 6.5 32 11.4C32 21.8 18.6 31.2 18 31.2Z"
        fill={`url(#${uid}-hg)`}
        stroke="#FFF1F2"
        strokeOpacity="0.45"
        strokeWidth="1"
      />
      <ellipse
        cx="11.5"
        cy="9.2"
        rx="3.1"
        ry="1.7"
        transform="rotate(-28 11.5 9.2)"
        fill="#FFFFFF"
        fillOpacity="0.78"
      />
    </svg>
  );
};

const SparkleStarSvg: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none">
    <path
      d="M12 1L14.6 9.4L23 12L14.6 14.6L12 23L9.4 14.6L1 12L9.4 9.4L12 1Z"
      fill="#FFF1F2"
    />
    <circle cx="12" cy="12" r="2.2" fill="#FDA4AF" />
  </svg>
);

const TearDropSvg: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 20 28" className={className} fill="none">
      <defs>
        <linearGradient id={`${uid}-tg`} x1="6" y1="4" x2="15" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="55%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
      </defs>
      <path
        d="M10 2C10 2 18 12.2 18 17.5C18 22 14.4 25.5 10 25.5C5.6 25.5 2 22 2 17.5C2 12.2 10 2 10 2Z"
        fill={`url(#${uid}-tg)`}
      />
      <ellipse cx="7.4" cy="16.5" rx="1.6" ry="3.1" transform="rotate(-12 7.4 16.5)" fill="#E0F2FE" fillOpacity="0.85" />
    </svg>
  );
};

const SteamPuffSvg: React.FC<{ className?: string; flip?: boolean }> = ({
  className = 'w-full h-full',
  flip = false,
}) => (
  <svg
    viewBox="0 0 36 28"
    className={className}
    fill="none"
    style={flip ? { transform: 'scaleX(-1)' } : undefined}
  >
    <path
      d="M11 22C7.2 22 4 19 4 15.4C4 12.5 6 10 8.8 9.3C9.8 5.9 13 3.5 16.8 3.5C21.2 3.5 24.8 6.8 25.2 11C28.8 11.4 31.5 14.2 31.5 17.6C31.5 21 28.6 23.5 25 23.5H12.5"
      fill="#F8FAFC"
      fillOpacity="0.92"
    />
    <path
      d="M2 20L6.5 18M3 24L8.5 21.5"
      stroke="#FCA5A5"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

/* ============================================================================
 * Realistic Kiss & Reaction Particle Layers
 * - `contained`: keeps all effects strictly inside the exact seat circle
 * - `uncontained` (floating VIP pill): lets effects float freely around the emoji
 * ========================================================================== */

const KISS_HEARTS_FREE = [
  { id: 'kh-1', delay: 0.12, duration: 1.7, size: 'w-4 h-4', x: [8, 22, 16, 26], y: [2, -18, -36, -52], variant: 'rose' as const },
  { id: 'kh-2', delay: 0.28, duration: 1.65, size: 'w-3.5 h-3.5', x: [-6, -18, -12, -22], y: [4, -16, -34, -48], variant: 'crimson' as const },
  { id: 'kh-3', delay: 0.48, duration: 1.65, size: 'w-5 h-5', x: [2, -8, 6, -4], y: [0, -22, -42, -58], variant: 'rose' as const },
  { id: 'kh-4', delay: 0.68, duration: 1.5, size: 'w-3 h-3', x: [12, 28, 22, 30], y: [4, -14, -30, -44], variant: 'crimson' as const },
  { id: 'kh-5', delay: 0.85, duration: 1.4, size: 'w-3.5 h-3.5', x: [-10, -24, -18, -26], y: [2, -14, -30, -42], variant: 'rose' as const },
];

const KISS_SPARKLES_FREE = [
  { id: 'ks-1', delay: 0.18, duration: 1.2, x: 24, y: -20, size: 'w-3 h-3' },
  { id: 'ks-2', delay: 0.42, duration: 1.2, x: -24, y: -14, size: 'w-2.5 h-2.5' },
  { id: 'ks-3', delay: 0.68, duration: 1.2, x: 14, y: -38, size: 'w-3 h-3' },
  { id: 'ks-4', delay: 0.92, duration: 1.15, x: -14, y: -34, size: 'w-2.5 h-2.5' },
];

const KISS_HEARTS_CONTAINED = [
  { id: 'khc-1', delay: 0.18, duration: 1.45, size: 'w-2.5 h-2.5', x: [8, 13, 10], y: [4, -6, -14], variant: 'rose' as const },
  { id: 'khc-2', delay: 0.52, duration: 1.4, size: 'w-2 h-2', x: [-6, -12, -9], y: [4, -5, -13], variant: 'crimson' as const },
  { id: 'khc-3', delay: 0.9, duration: 1.4, size: 'w-2.5 h-2.5', x: [4, 10, 7], y: [2, -8, -15], variant: 'rose' as const },
];

const KISS_SPARKLES_CONTAINED = [
  { id: 'ksc-1', delay: 0.28, duration: 1.15, x: 13, y: -11, size: 'w-2 h-2' },
  { id: 'ksc-2', delay: 0.72, duration: 1.15, x: -13, y: -10, size: 'w-2 h-2' },
  { id: 'ksc-3', delay: 1.15, duration: 1.15, x: 11, y: 11, size: 'w-2 h-2' },
];

const KissEffectLayers: React.FC<{
  scale?: number;
  contained?: boolean;
  reducedMotion?: boolean | null;
}> = ({ scale = 1, contained = false, reducedMotion = false }) => {
  if (reducedMotion) {
    return null;
  }

  if (contained) {
    return (
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
        {/* Soft inner rose glow pulse strictly inside the circle */}
        <motion.div
          initial={{ scale: 0.75, opacity: 0 }}
          animate={{ scale: [0.75, 0.96, 1], opacity: [0, 0.55, 0] }}
          transition={{ duration: 1.1, delay: 0.18, ease: 'easeOut' }}
          className="absolute inset-1 rounded-full border border-rose-200/75"
        />

        {/* Glossy Lipstick Kiss Stamp #1 popping cleanly inside upper-right of seat circle */}
        <motion.div
          key="kiss-lip-contained-1"
          initial={{ x: 2, y: 3, scale: 0.2, opacity: 0, rotate: -14 }}
          animate={{
            x: [2, 11, 13],
            y: [3, -6, -12],
            scale: [0.2, 1.08, 0.85, 0.65],
            rotate: [-14, 10, 6],
            opacity: [0, 1, 0.95, 0],
          }}
          transition={{ duration: 1.55, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="absolute w-4 h-3 filter drop-shadow-[0_1px_4px_rgba(190,18,60,0.65)]"
        >
          <GlossyLipMarkSvg />
        </motion.div>

        {/* Glossy Lipstick Kiss Stamp #2 popping cleanly on 2nd kiss beat */}
        <motion.div
          key="kiss-lip-contained-2"
          initial={{ x: 0, y: 2, scale: 0.2, opacity: 0, rotate: 12 }}
          animate={{
            x: [0, -10, -12],
            y: [2, -6, -12],
            scale: [0.2, 0.95, 0.78, 0.58],
            rotate: [12, -10, -6],
            opacity: [0, 1, 0.9, 0],
          }}
          transition={{ duration: 1.45, delay: 0.82, ease: [0.22, 1, 0.36, 1] }}
          className="absolute w-3.5 h-2.5 filter drop-shadow-[0_1px_4px_rgba(190,18,60,0.6)]"
        >
          <GlossyLipMarkSvg />
        </motion.div>

        {/* Contained Micro Hearts */}
        {KISS_HEARTS_CONTAINED.map((h) => (
          <motion.div
            key={h.id}
            initial={{ x: h.x[0], y: h.y[0], scale: 0.2, opacity: 0 }}
            animate={{
              x: h.x,
              y: h.y,
              scale: [0.2, 1.05, 0.7],
              opacity: [0, 1, 0],
            }}
            transition={{ duration: h.duration, delay: h.delay, ease: 'easeOut' }}
            className={`absolute ${h.size}`}
          >
            <GlossyHeartSvg variant={h.variant} />
          </motion.div>
        ))}

        {/* Contained Twinkling Sparkles */}
        {KISS_SPARKLES_CONTAINED.map((sp) => (
          <motion.div
            key={sp.id}
            initial={{ x: sp.x, y: sp.y, scale: 0, opacity: 0 }}
            animate={{
              scale: [0, 1.15, 0.5, 1, 0],
              rotate: [0, 45, 90],
              opacity: [0, 1, 0.75, 0],
            }}
            transition={{ duration: sp.duration, delay: sp.delay, ease: 'easeInOut' }}
            className={`absolute ${sp.size}`}
          >
            <SparkleStarSvg />
          </motion.div>
        ))}
      </div>
    );
  }

  return (
    <div
      className="absolute inset-0 pointer-events-none flex items-center justify-center"
      style={{ transform: `scale(${scale})` }}
    >
      {/* Double Expanding Romantic Rose Pulse Rings */}
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: [0.9, 1.45, 1.75], opacity: [0, 0.72, 0] }}
        transition={{ duration: 1.25, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="absolute -inset-1 rounded-full border-2 border-rose-400/80 shadow-[0_0_20px_rgba(244,63,94,0.65)]"
      />
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: [0.9, 1.42, 1.7], opacity: [0, 0.65, 0] }}
        transition={{ duration: 1.25, delay: 0.82, ease: [0.16, 1, 0.3, 1] }}
        className="absolute -inset-1 rounded-full border-2 border-pink-300/75 shadow-[0_0_18px_rgba(244,114,182,0.55)]"
      />

      {/* Primary Glossy Lipstick Kiss Stamp */}
      <motion.div
        key="kiss-lip-primary"
        initial={{ x: 4, y: 2, scale: 0.15, opacity: 0, rotate: -18 }}
        animate={{
          x: [4, 22, 32, 37],
          y: [2, -16, -34, -49],
          scale: [0.15, 1.18, 0.96, 1.04, 0.72],
          rotate: [-18, 12, 5, 13],
          opacity: [0, 1, 1, 0.88, 0],
        }}
        transition={{
          duration: 2.15,
          delay: 0.22,
          times: [0, 0.22, 0.52, 0.78, 1],
          ease: [0.22, 1, 0.36, 1],
        }}
        className="absolute w-7 h-5 filter drop-shadow-[0_3px_8px_rgba(225,29,72,0.7)]"
      >
        <GlossyLipMarkSvg />
      </motion.div>

      {/* Secondary Glossy Lipstick Kiss Stamp */}
      <motion.div
        key="kiss-lip-secondary"
        initial={{ x: -2, y: 0, scale: 0.15, opacity: 0, rotate: 16 }}
        animate={{
          x: [-2, -20, -28, -32],
          y: [0, -14, -30, -45],
          scale: [0.15, 0.96, 0.84, 0.9, 0.6],
          rotate: [16, -14, -7, -15],
          opacity: [0, 1, 0.96, 0.78, 0],
        }}
        transition={{
          duration: 1.95,
          delay: 0.78,
          times: [0, 0.22, 0.54, 0.8, 1],
          ease: [0.22, 1, 0.36, 1],
        }}
        className="absolute w-6 h-4 filter drop-shadow-[0_3px_7px_rgba(225,29,72,0.65)]"
      >
        <GlossyLipMarkSvg />
      </motion.div>

      {/* 5 Curved Rising 3D Love Hearts */}
      {KISS_HEARTS_FREE.map((h) => (
        <motion.div
          key={h.id}
          initial={{ x: h.x[0], y: h.y[0], scale: 0.2, opacity: 0 }}
          animate={{
            x: h.x,
            y: h.y,
            scale: [0.2, 1.15, 0.96, 0.65],
            rotate: [-10, 10, -8, 6],
            opacity: [0, 1, 0.95, 0],
          }}
          transition={{
            duration: h.duration,
            delay: h.delay,
            ease: 'easeOut',
          }}
          className={`absolute ${h.size} filter drop-shadow-[0_2px_6px_rgba(244,63,94,0.6)]`}
        >
          <GlossyHeartSvg variant={h.variant} />
        </motion.div>
      ))}

      {/* 4 Twinkling Diamond Sparkles */}
      {KISS_SPARKLES_FREE.map((sp) => (
        <motion.div
          key={sp.id}
          initial={{ x: sp.x, y: sp.y, scale: 0, opacity: 0, rotate: 0 }}
          animate={{
            scale: [0, 1.25, 0.5, 1.1, 0],
            rotate: [0, 45, 90, 135],
            opacity: [0, 1, 0.75, 0.95, 0],
          }}
          transition={{
            duration: sp.duration,
            delay: sp.delay,
            ease: 'easeInOut',
          }}
          className={`absolute ${sp.size} filter drop-shadow-[0_0_5px_rgba(255,228,230,0.9)]`}
        >
          <SparkleStarSvg />
        </motion.div>
      ))}
    </div>
  );
};

const HEART_BURSTS = [
  { id: 'hb-1', delay: 0.1, x: [-4, -18, -14, -22], y: [0, -18, -36, -52], size: 'w-4 h-4' },
  { id: 'hb-2', delay: 0.26, x: [4, 20, 16, 24], y: [0, -20, -38, -54], size: 'w-4 h-4' },
  { id: 'hb-3', delay: 0.5, x: [0, -8, 6, -2], y: [-2, -22, -42, -58], size: 'w-5 h-5' },
  { id: 'hb-4', delay: 0.72, x: [8, 22, 16, 24], y: [4, -14, -30, -44], size: 'w-3.5 h-3.5' },
];

const CLAP_SPARKS_FREE = [
  { id: 'cs-1', delay: 0.12, x: [0, -22, -30], y: [-2, -20, -32], rot: [-15, 25], color: 'bg-amber-300' },
  { id: 'cs-2', delay: 0.16, x: [0, 22, 30], y: [-2, -22, -34], rot: [15, -25], color: 'bg-yellow-200' },
  { id: 'cs-3', delay: 0.52, x: [-2, -24, -32], y: [4, -14, -24], rot: [0, 45], color: 'bg-amber-400' },
  { id: 'cs-4', delay: 0.56, x: [2, 24, 32], y: [4, -14, -24], rot: [0, -45], color: 'bg-orange-300' },
  { id: 'cs-5', delay: 0.92, x: [0, 0, -6], y: [-8, -28, -42], rot: [0, 60], color: 'bg-yellow-300' },
];

const PARTY_CONFETTI_FREE = [
  { id: 'pc-1', delay: 0.1, x: [0, -24, -32], y: [0, -26, -38], color: 'bg-rose-400' },
  { id: 'pc-2', delay: 0.16, x: [0, 22, 30], y: [0, -28, -40], color: 'bg-sky-400' },
  { id: 'pc-3', delay: 0.28, x: [2, -10, -14], y: [-2, -32, -48], color: 'bg-amber-300' },
  { id: 'pc-4', delay: 0.36, x: [-2, 14, 22], y: [-2, -28, -44], color: 'bg-emerald-400' },
  { id: 'pc-5', delay: 0.55, x: [0, 26, 34], y: [2, -18, -30], color: 'bg-fuchsia-400' },
];

const SLEEPY_ZS = [
  { id: 'sz-1', glyph: 'Z', delay: 0.18, x: [8, 16, 20], y: [-8, -24, -38], size: 'text-[13px]' },
  { id: 'sz-2', glyph: 'z', delay: 0.55, x: [12, 22, 26], y: [-12, -28, -44], size: 'text-[11px]' },
  { id: 'sz-3', glyph: 'z', delay: 0.92, x: [6, 16, 22], y: [-10, -26, -42], size: 'text-[10px]' },
];

const ReactionParticles: React.FC<{
  emojiId: string;
  scale?: number;
  contained?: boolean;
  reducedMotion?: boolean | null;
}> = ({ emojiId, scale = 1, contained = false, reducedMotion = false }) => {
  if (emojiId === 'kiss') {
    return <KissEffectLayers scale={scale} contained={contained} reducedMotion={reducedMotion} />;
  }

  if (reducedMotion) return null;

  // Strictly inside-circle secondary sparkles/motion for seat variant
  if (contained) {
    switch (emojiId) {
      case 'heart':
        return (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <motion.div
              animate={{ scale: [0.68, 0.98], opacity: [0, 0.72, 0] }}
              transition={{ duration: 0.72, delay: 0.12, repeat: 2, repeatDelay: 0.12, ease: 'easeOut' }}
              className="absolute inset-1 rounded-full border-2 border-rose-200/75"
            />
            <motion.div
              initial={{ x: -8, y: 2, scale: 0.2, opacity: 0 }}
              animate={{ x: [-8, -11], y: [2, -13], scale: [0.2, 0.9, 0.6], opacity: [0, 1, 0] }}
              transition={{ duration: 1.15, delay: 0.25, ease: 'easeOut' }}
              className="absolute w-2.5 h-2.5"
            >
              <GlossyHeartSvg variant="rose" />
            </motion.div>
            <motion.div
              initial={{ x: 8, y: 2, scale: 0.2, opacity: 0 }}
              animate={{ x: [8, 11], y: [2, -14], scale: [0.2, 0.9, 0.6], opacity: [0, 1, 0] }}
              transition={{ duration: 1.15, delay: 0.75, ease: 'easeOut' }}
              className="absolute w-2.5 h-2.5"
            >
              <GlossyHeartSvg variant="crimson" />
            </motion.div>
          </div>
        );
      case 'clap':
        return (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <motion.div
              animate={{ scale: [0.68, 0.98], opacity: [0, 0.72, 0] }}
              transition={{ duration: 0.62, delay: 0.1, repeat: 2, repeatDelay: 0.1, ease: 'easeOut' }}
              className="absolute inset-1 rounded-full border-2 border-amber-200/80"
            />
            <motion.div
              initial={{ x: -11, y: -9, scale: 0, opacity: 0 }}
              animate={{ scale: [0, 1.15, 0], rotate: [0, 45, 90], opacity: [0, 1, 0] }}
              transition={{ duration: 0.9, delay: 0.2, repeat: 1, ease: 'easeInOut' }}
              className="absolute w-2.5 h-2.5"
            >
              <SparkleStarSvg />
            </motion.div>
            <motion.div
              initial={{ x: 11, y: -10, scale: 0, opacity: 0 }}
              animate={{ scale: [0, 1.15, 0], rotate: [0, -45, -90], opacity: [0, 1, 0] }}
              transition={{ duration: 0.9, delay: 0.45, repeat: 1, ease: 'easeInOut' }}
              className="absolute w-2.5 h-2.5"
            >
              <SparkleStarSvg />
            </motion.div>
          </div>
        );
      case 'fire':
        return (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <motion.div
              animate={{ opacity: [0, 0.55, 0] }}
              transition={{ duration: 0.65, repeat: 2, ease: 'easeInOut' }}
              className="absolute inset-0 rounded-full ring-2 ring-inset ring-amber-300/75"
            />
          </div>
        );
      case 'party':
      case 'thumbs-up':
        return (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <motion.div
              animate={{ scale: [0.7, 0.96], opacity: [0, 0.65, 0] }}
              transition={{ duration: 0.8, delay: 0.15, repeat: 1, ease: 'easeOut' }}
              className="absolute inset-1 rounded-full border border-yellow-200/75"
            />
          </div>
        );
      case 'sleepy':
        return (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <motion.span
              key="sz-in-1"
              initial={{ x: 6, y: -2, scale: 0.4, opacity: 0 }}
              animate={{ x: [6, 11], y: [-2, -13], scale: [0.4, 1, 0.7], opacity: [0, 1, 0] }}
              transition={{ duration: 1.0, delay: 0.2, repeat: 1, ease: 'easeOut' }}
              className="absolute text-[9px] font-black text-sky-100 drop-shadow-[0_1px_2px_rgba(3,105,161,0.9)]"
            >
              Z
            </motion.span>
          </div>
        );
      case 'angry':
        return (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <motion.div
              animate={{ opacity: [0, 0.45, 0] }}
              transition={{ duration: 0.65, repeat: 2, ease: 'easeInOut' }}
              className="absolute inset-0 rounded-full ring-2 ring-inset ring-red-300/65"
            />
          </div>
        );
      default:
        return null;
    }
  }

  switch (emojiId) {
    case 'heart':
      return (
        <div
          className="absolute inset-0 pointer-events-none flex items-center justify-center"
          style={{ transform: `scale(${scale})` }}
        >
          <motion.div
            animate={{ scale: [0.9, 1.55, 1.8], opacity: [0, 0.8, 0] }}
            transition={{ duration: 0.75, delay: 0.08, ease: 'easeOut' }}
            className="absolute -inset-1 rounded-full border-2 border-rose-400/85"
          />
          <motion.div
            animate={{ scale: [0.9, 1.55, 1.8], opacity: [0, 0.75, 0] }}
            transition={{ duration: 0.75, delay: 0.65, ease: 'easeOut' }}
            className="absolute -inset-1 rounded-full border-2 border-pink-400/80"
          />
          <motion.div
            animate={{ scale: [0.9, 1.55, 1.8], opacity: [0, 0.7, 0] }}
            transition={{ duration: 0.75, delay: 1.22, ease: 'easeOut' }}
            className="absolute -inset-1 rounded-full border-2 border-rose-300/75"
          />
          {HEART_BURSTS.map((hb) => (
            <motion.div
              key={hb.id}
              initial={{ x: hb.x[0], y: hb.y[0], scale: 0.2, opacity: 0 }}
              animate={{ x: hb.x, y: hb.y, scale: [0.2, 1.15, 0.95, 0.6], opacity: [0, 1, 0.95, 0] }}
              transition={{ duration: 1.35, delay: hb.delay, ease: 'easeOut' }}
              className={`absolute ${hb.size}`}
            >
              <GlossyHeartSvg variant="crimson" />
            </motion.div>
          ))}
        </div>
      );

    case 'clap':
      return (
        <div
          className="absolute inset-0 pointer-events-none flex items-center justify-center"
          style={{ transform: `scale(${scale})` }}
        >
          <motion.div
            animate={{ scale: [0.85, 1.5, 1.75], opacity: [0, 0.8, 0] }}
            transition={{ duration: 0.65, delay: 0.1, repeat: 2, repeatDelay: 0.05, ease: 'easeOut' }}
            className="absolute -inset-1 rounded-full border-2 border-amber-300/85 shadow-[0_0_16px_rgba(251,191,36,0.6)]"
          />
          {CLAP_SPARKS_FREE.map((sp) => (
            <motion.div
              key={sp.id}
              initial={{ x: sp.x[0], y: sp.y[0], scale: 0.3, opacity: 0 }}
              animate={{
                x: sp.x,
                y: sp.y,
                scale: [0.3, 1.15, 0.5],
                rotate: sp.rot,
                opacity: [0, 1, 0],
              }}
              transition={{ duration: 1.05, delay: sp.delay, ease: 'easeOut' }}
              className={`absolute w-2.5 h-2.5 rounded-sm ${sp.color} shadow-[0_0_8px_rgba(251,191,36,0.9)]`}
            />
          ))}
        </div>
      );

    case 'fire':
      return (
        <div
          className="absolute inset-0 pointer-events-none flex items-center justify-center"
          style={{ transform: `scale(${scale})` }}
        >
          <motion.div
            animate={{ scale: [0.9, 1.48, 1.72], opacity: [0, 0.78, 0] }}
            transition={{ duration: 0.75, repeat: 2, ease: 'easeOut' }}
            className="absolute -inset-1 rounded-full border-2 border-orange-400/80 shadow-[0_0_18px_rgba(249,115,22,0.7)]"
          />
          {[
            { id: 'fe-1', x: [-12, -18], delay: 0.12 },
            { id: 'fe-2', x: [12, 20], delay: 0.3 },
            { id: 'fe-3', x: [-4, -8], delay: 0.56 },
            { id: 'fe-4', x: [6, 12], delay: 0.82 },
          ].map((ember) => (
            <motion.div
              key={ember.id}
              initial={{ x: ember.x[0], y: 6, scale: 0.4, opacity: 0 }}
              animate={{ x: ember.x, y: [6, -24, -44], scale: [0.4, 1.15, 0.4], opacity: [0, 1, 0] }}
              transition={{ duration: 1.25, delay: ember.delay, ease: 'easeOut' }}
              className="absolute w-2.5 h-2.5 rounded-full bg-gradient-to-t from-orange-500 to-yellow-200 shadow-[0_0_8px_rgba(251,191,36,0.95)]"
            />
          ))}
        </div>
      );

    case 'party':
      return (
        <div
          className="absolute inset-0 pointer-events-none flex items-center justify-center"
          style={{ transform: `scale(${scale})` }}
        >
          <motion.div
            animate={{ scale: [0.85, 1.5, 1.75], opacity: [0, 0.75, 0] }}
            transition={{ duration: 0.9, delay: 0.1, ease: 'easeOut' }}
            className="absolute -inset-1 rounded-full border-2 border-fuchsia-400/75"
          />
          {PARTY_CONFETTI_FREE.map((c) => (
            <motion.div
              key={c.id}
              initial={{ x: c.x[0], y: c.y[0], scale: 0.3, opacity: 0 }}
              animate={{
                x: c.x,
                y: c.y,
                scale: [0.3, 1.2, 0.6],
                rotate: [0, 140],
                opacity: [0, 1, 0],
              }}
              transition={{ duration: 1.35, delay: c.delay, ease: 'easeOut' }}
              className={`absolute w-2.5 h-2.5 rounded-sm ${c.color}`}
            />
          ))}
        </div>
      );

    case 'thumbs-up':
      return (
        <div
          className="absolute inset-0 pointer-events-none flex items-center justify-center"
          style={{ transform: `scale(${scale})` }}
        >
          <motion.div
            animate={{ scale: [0.85, 1.5, 1.7], opacity: [0, 0.75, 0] }}
            transition={{ duration: 0.85, delay: 0.12, ease: 'easeOut' }}
            className="absolute -inset-1 rounded-full border-2 border-amber-300/80"
          />
          {[
            { id: 'tu-1', x: -22, y: -18, delay: 0.16 },
            { id: 'tu-2', x: 22, y: -22, delay: 0.38 },
            { id: 'tu-3', x: 14, y: -36, delay: 0.68 },
          ].map((sp) => (
            <motion.div
              key={sp.id}
              initial={{ x: sp.x, y: sp.y, scale: 0, opacity: 0 }}
              animate={{ scale: [0, 1.2, 0], rotate: [0, 60, 120], opacity: [0, 1, 0] }}
              transition={{ duration: 1.05, delay: sp.delay, ease: 'easeInOut' }}
              className="absolute w-3 h-3"
            >
              <SparkleStarSvg />
            </motion.div>
          ))}
        </div>
      );

    case 'laugh':
      return (
        <div
          className="absolute inset-0 pointer-events-none flex items-center justify-center"
          style={{ transform: `scale(${scale})` }}
        >
          <motion.div
            key="laugh-tear-l"
            initial={{ x: -12, y: -2, scale: 0.2, opacity: 0, rotate: 35 }}
            animate={{ x: [-12, -26, -34], y: [-2, -10, 6], scale: [0.2, 1, 0.6], opacity: [0, 1, 0], rotate: [35, 55, 70] }}
            transition={{ duration: 1.0, delay: 0.18, repeat: 1, repeatDelay: 0.1, ease: 'easeOut' }}
            className="absolute w-3 h-4"
          >
            <TearDropSvg />
          </motion.div>
          <motion.div
            key="laugh-tear-r"
            initial={{ x: 12, y: -2, scale: 0.2, opacity: 0, rotate: -35 }}
            animate={{ x: [12, 26, 34], y: [-2, -10, 6], scale: [0.2, 1, 0.6], opacity: [0, 1, 0], rotate: [-35, -55, -70] }}
            transition={{ duration: 1.0, delay: 0.26, repeat: 1, repeatDelay: 0.1, ease: 'easeOut' }}
            className="absolute w-3 h-4"
          >
            <TearDropSvg />
          </motion.div>
        </div>
      );

    case 'angry':
      return (
        <div
          className="absolute inset-0 pointer-events-none flex items-center justify-center"
          style={{ transform: `scale(${scale})` }}
        >
          <motion.div
            animate={{ scale: [0.95, 1.45, 1.68], opacity: [0, 0.72, 0] }}
            transition={{ duration: 0.85, repeat: 1, ease: 'easeOut' }}
            className="absolute -inset-1 rounded-full border-2 border-red-500/80 shadow-[0_0_16px_rgba(239,68,68,0.65)]"
          />
          <motion.div
            key="steam-l"
            initial={{ x: -14, y: -8, scale: 0.3, opacity: 0 }}
            animate={{ x: [-14, -28, -36], y: [-8, -22, -34], scale: [0.3, 1.05, 1.2, 0.8], opacity: [0, 0.95, 0.85, 0] }}
            transition={{ duration: 0.95, delay: 0.14, repeat: 1, repeatDelay: 0.1, ease: 'easeOut' }}
            className="absolute w-6 h-5"
          >
            <SteamPuffSvg />
          </motion.div>
          <motion.div
            key="steam-r"
            initial={{ x: 14, y: -8, scale: 0.3, opacity: 0 }}
            animate={{ x: [14, 28, 36], y: [-8, -22, -34], scale: [0.3, 1.05, 1.2, 0.8], opacity: [0, 0.95, 0.85, 0] }}
            transition={{ duration: 0.95, delay: 0.22, repeat: 1, repeatDelay: 0.1, ease: 'easeOut' }}
            className="absolute w-6 h-5"
          >
            <SteamPuffSvg flip />
          </motion.div>
        </div>
      );

    case 'crying':
      return (
        <div
          className="absolute inset-0 pointer-events-none flex items-center justify-center"
          style={{ transform: `scale(${scale})` }}
        >
          {[
            { id: 'cry-l1', x: -11, delay: 0.14 },
            { id: 'cry-r1', x: 11, delay: 0.28 },
            { id: 'cry-l2', x: -12, delay: 0.68 },
            { id: 'cry-r2', x: 12, delay: 0.82 },
          ].map((drop) => (
            <motion.div
              key={drop.id}
              initial={{ x: drop.x, y: -2, scale: 0.4, opacity: 0 }}
              animate={{ y: [-2, 16, 30], scale: [0.4, 1, 0.75], opacity: [0, 1, 0] }}
              transition={{ duration: 1.0, delay: drop.delay, ease: 'easeIn' }}
              className="absolute w-3 h-4"
            >
              <TearDropSvg />
            </motion.div>
          ))}
        </div>
      );

    case 'broken-heart':
      return (
        <div
          className="absolute inset-0 pointer-events-none flex items-center justify-center"
          style={{ transform: `scale(${scale})` }}
        >
          <motion.div
            animate={{ scale: [0.8, 1.4, 1.65], opacity: [0, 0.7, 0] }}
            transition={{ duration: 0.8, delay: 0.1, ease: 'easeOut' }}
            className="absolute -inset-1 rounded-full border-2 border-rose-500/70"
          />
          {[
            { id: 'bhs-1', x: [-4, -14], y: [0, 22], delay: 0.22 },
            { id: 'bhs-2', x: [4, 16], y: [2, 24], delay: 0.3 },
            { id: 'bhs-3', x: [0, -6], y: [4, 28], delay: 0.4 },
          ].map((shard) => (
            <motion.div
              key={shard.id}
              initial={{ x: shard.x[0], y: shard.y[0], scale: 0.6, opacity: 0 }}
              animate={{
                x: shard.x,
                y: shard.y,
                rotate: [0, 65],
                opacity: [0, 1, 0],
              }}
              transition={{ duration: 1.15, delay: shard.delay, ease: 'easeIn' }}
              className="absolute w-2.5 h-2.5 rounded-sm bg-gradient-to-br from-rose-400 to-rose-700"
            />
          ))}
        </div>
      );

    case 'devil':
      return (
        <div
          className="absolute inset-0 pointer-events-none flex items-center justify-center"
          style={{ transform: `scale(${scale})` }}
        >
          <motion.div
            animate={{ scale: [0.9, 1.48, 1.7], opacity: [0, 0.72, 0] }}
            transition={{ duration: 0.9, repeat: 1, ease: 'easeOut' }}
            className="absolute -inset-1 rounded-full border-2 border-fuchsia-500/75 shadow-[0_0_18px_rgba(192,38,211,0.65)]"
          />
          {[
            { id: 'de-1', x: [-14, -20], delay: 0.16 },
            { id: 'de-2', x: [14, 22], delay: 0.34 },
            { id: 'de-3', x: [-6, -10], delay: 0.6 },
            { id: 'de-4', x: [8, 14], delay: 0.82 },
          ].map((ember) => (
            <motion.div
              key={ember.id}
              initial={{ x: ember.x[0], y: 6, scale: 0.4, opacity: 0 }}
              animate={{ x: ember.x, y: [6, -24, -42], scale: [0.4, 1.1, 0.4], opacity: [0, 1, 0] }}
              transition={{ duration: 1.15, delay: ember.delay, ease: 'easeOut' }}
              className="absolute w-2 h-2 rounded-full bg-gradient-to-t from-rose-500 to-amber-300 shadow-[0_0_6px_rgba(251,146,60,0.9)]"
            />
          ))}
        </div>
      );

    case 'sleepy':
      return (
        <div
          className="absolute inset-0 pointer-events-none flex items-center justify-center"
          style={{ transform: `scale(${scale})` }}
        >
          {SLEEPY_ZS.map((z) => (
            <motion.span
              key={z.id}
              initial={{ x: z.x[0], y: z.y[0], scale: 0.4, opacity: 0 }}
              animate={{
                x: z.x,
                y: z.y,
                scale: [0.4, 1.1, 0.85],
                rotate: [-8, 10, -4],
                opacity: [0, 1, 0.9, 0],
              }}
              transition={{ duration: 1.15, delay: z.delay, ease: 'easeOut' }}
              className={`absolute font-black ${z.size} text-sky-200 drop-shadow-[0_2px_4px_rgba(14,116,144,0.85)] select-none`}
            >
              {z.glyph}
            </motion.span>
          ))}
        </div>
      );

    default:
      return null;
  }
};

interface SeatLuxuryConfig {
  veilBackground: string;
  ringGradient: string;
  outerGlow: string;
  stickerGlow: string;
}

function getSeatLuxuryConfig(emojiId: string): SeatLuxuryConfig {
  switch (emojiId) {
    case 'heart':
      return {
        veilBackground: 'radial-gradient(circle at 50% 42%, rgba(244,63,94,0.22) 0%, rgba(136,19,55,0.52) 68%, rgba(45,6,20,0.72) 100%)',
        ringGradient: 'conic-gradient(from 0deg, #fda4af, #f43f5e, #fbbf24, #fb7185, #fda4af)',
        outerGlow: '0 0 22px rgba(244,63,94,0.68), inset 0 0 12px rgba(251,113,133,0.45)',
        stickerGlow: 'drop-shadow(0 6px 14px rgba(159,18,57,0.75)) drop-shadow(0 0 10px rgba(251,113,133,0.55))',
      };
    case 'kiss':
      return {
        veilBackground: 'radial-gradient(circle at 50% 42%, rgba(251,113,133,0.2) 0%, rgba(159,18,57,0.48) 68%, rgba(48,8,24,0.7) 100%)',
        ringGradient: 'conic-gradient(from 0deg, #fecdd3, #fb7185, #fde68a, #f43f5e, #fecdd3)',
        outerGlow: '0 0 22px rgba(244,63,94,0.65), inset 0 0 12px rgba(253,164,175,0.45)',
        stickerGlow: 'drop-shadow(0 6px 14px rgba(136,19,55,0.72)) drop-shadow(0 0 10px rgba(253,164,175,0.5))',
      };
    case 'clap':
      return {
        veilBackground: 'radial-gradient(circle at 50% 40%, rgba(251,191,36,0.2) 0%, rgba(76,29,149,0.52) 68%, rgba(24,10,56,0.74) 100%)',
        ringGradient: 'conic-gradient(from 0deg, #fef08a, #f59e0b, #c084fc, #fbbf24, #fef08a)',
        outerGlow: '0 0 24px rgba(251,191,36,0.62), inset 0 0 12px rgba(253,224,71,0.4)',
        stickerGlow: 'drop-shadow(0 6px 14px rgba(30,10,60,0.78)) drop-shadow(0 0 10px rgba(251,191,36,0.55))',
      };
    case 'fire':
      return {
        veilBackground: 'radial-gradient(circle at 50% 45%, rgba(251,146,60,0.22) 0%, rgba(124,45,18,0.55) 68%, rgba(36,10,4,0.76) 100%)',
        ringGradient: 'conic-gradient(from 0deg, #fef08a, #f97316, #ef4444, #fbbf24, #fef08a)',
        outerGlow: '0 0 24px rgba(249,115,22,0.7), inset 0 0 12px rgba(251,191,36,0.42)',
        stickerGlow: 'drop-shadow(0 6px 14px rgba(124,45,18,0.8)) drop-shadow(0 0 12px rgba(251,146,60,0.65))',
      };
    case 'party':
      return {
        veilBackground: 'radial-gradient(circle at 50% 42%, rgba(232,121,249,0.2) 0%, rgba(59,7,100,0.52) 68%, rgba(18,12,48,0.74) 100%)',
        ringGradient: 'conic-gradient(from 0deg, #fde047, #f472b6, #38bdf8, #a78bfa, #fde047)',
        outerGlow: '0 0 22px rgba(217,70,239,0.62), inset 0 0 12px rgba(250,204,21,0.38)',
        stickerGlow: 'drop-shadow(0 6px 14px rgba(46,16,101,0.78)) drop-shadow(0 0 10px rgba(232,121,249,0.52))',
      };
    case 'thumbs-up':
      return {
        veilBackground: 'radial-gradient(circle at 50% 42%, rgba(56,189,248,0.2) 0%, rgba(30,58,138,0.52) 68%, rgba(12,20,54,0.74) 100%)',
        ringGradient: 'conic-gradient(from 0deg, #fde68a, #38bdf8, #fbbf24, #818cf8, #fde68a)',
        outerGlow: '0 0 22px rgba(56,189,248,0.6), inset 0 0 12px rgba(251,191,36,0.38)',
        stickerGlow: 'drop-shadow(0 6px 14px rgba(15,23,42,0.8)) drop-shadow(0 0 10px rgba(251,191,36,0.55))',
      };
    case 'laugh':
      return {
        veilBackground: 'radial-gradient(circle at 50% 42%, rgba(250,204,21,0.2) 0%, rgba(133,77,14,0.48) 68%, rgba(36,20,6,0.7) 100%)',
        ringGradient: 'conic-gradient(from 0deg, #fef08a, #f59e0b, #38bdf8, #facc15, #fef08a)',
        outerGlow: '0 0 20px rgba(250,204,21,0.58), inset 0 0 10px rgba(254,240,138,0.4)',
        stickerGlow: 'drop-shadow(0 6px 12px rgba(66,32,6,0.75)) drop-shadow(0 0 8px rgba(250,204,21,0.45))',
      };
    case 'angry':
      return {
        veilBackground: 'radial-gradient(circle at 50% 42%, rgba(239,68,68,0.24) 0%, rgba(127,29,29,0.56) 68%, rgba(40,6,6,0.76) 100%)',
        ringGradient: 'conic-gradient(from 0deg, #fca5a5, #ef4444, #f97316, #dc2626, #fca5a5)',
        outerGlow: '0 0 22px rgba(239,68,68,0.68), inset 0 0 12px rgba(248,113,113,0.45)',
        stickerGlow: 'drop-shadow(0 6px 14px rgba(69,10,10,0.82)) drop-shadow(0 0 10px rgba(239,68,68,0.55))',
      };
    case 'devil':
      return {
        veilBackground: 'radial-gradient(circle at 50% 42%, rgba(192,38,211,0.22) 0%, rgba(88,28,135,0.56) 68%, rgba(28,4,36,0.76) 100%)',
        ringGradient: 'conic-gradient(from 0deg, #f0abfc, #d946ef, #f43f5e, #a855f7, #f0abfc)',
        outerGlow: '0 0 22px rgba(192,38,211,0.68), inset 0 0 12px rgba(232,121,249,0.42)',
        stickerGlow: 'drop-shadow(0 6px 14px rgba(46,16,101,0.82)) drop-shadow(0 0 10px rgba(217,70,239,0.55))',
      };
    case 'broken-heart':
      return {
        veilBackground: 'radial-gradient(circle at 50% 42%, rgba(225,29,72,0.2) 0%, rgba(76,5,25,0.56) 68%, rgba(20,4,12,0.78) 100%)',
        ringGradient: 'conic-gradient(from 0deg, #fda4af, #e11d48, #9f1239, #fb7185, #fda4af)',
        outerGlow: '0 0 20px rgba(225,29,72,0.62), inset 0 0 10px rgba(251,113,133,0.38)',
        stickerGlow: 'drop-shadow(0 6px 14px rgba(40,4,16,0.82)) drop-shadow(0 0 8px rgba(244,63,94,0.45))',
      };
    case 'crying':
      return {
        veilBackground: 'radial-gradient(circle at 50% 42%, rgba(56,189,248,0.2) 0%, rgba(30,64,175,0.52) 68%, rgba(12,20,56,0.75) 100%)',
        ringGradient: 'conic-gradient(from 0deg, #bae6fd, #38bdf8, #60a5fa, #93c5fd, #bae6fd)',
        outerGlow: '0 0 20px rgba(56,189,248,0.58), inset 0 0 10px rgba(186,230,253,0.4)',
        stickerGlow: 'drop-shadow(0 6px 12px rgba(15,23,42,0.78)) drop-shadow(0 0 8px rgba(56,189,248,0.45))',
      };
    case 'sleepy':
    default:
      return {
        veilBackground: 'radial-gradient(circle at 50% 42%, rgba(125,211,252,0.18) 0%, rgba(49,46,129,0.52) 68%, rgba(15,18,52,0.74) 100%)',
        ringGradient: 'conic-gradient(from 0deg, #e0f2fe, #818cf8, #38bdf8, #a5b4fc, #e0f2fe)',
        outerGlow: '0 0 20px rgba(129,140,248,0.58), inset 0 0 10px rgba(186,230,253,0.38)',
        stickerGlow: 'drop-shadow(0 6px 12px rgba(15,23,42,0.78)) drop-shadow(0 0 8px rgba(125,211,252,0.45))',
      };
  }
}

/* ============================================================================
 * Main Live Animated Reaction Overlay
 * ========================================================================== */

export const LiveAnimatedReactionOverlay: React.FC<LiveAnimatedReactionOverlayProps> = ({
  reaction,
  variant = 'seat',
  onComplete,
}) => {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const timer = setTimeout(() => {
      onCompleteRef.current?.();
    }, 2400);
    return () => clearTimeout(timer);
  }, [reaction.id]);

  const emojiItem =
    AUDIO_EMOJI_ITEMS.find(
      (e) => e.id === reaction.emojiId || reaction.emojiId.includes(e.id)
    ) || AUDIO_EMOJI_ITEMS[0];

  const isKiss = emojiItem.id === 'kiss';

  // Floating VIP stage movement: active for 2 full seconds (0 -> 2.0s / 0.85), then fades cleanly (2.0s -> 2.35s)
  const getEmojiMovement = (emojiId: string): TargetAndTransition => {
    if (shouldReduceMotion) {
      return {
        scale: [0.9, 1.05, 1, 0.95],
        opacity: [0, 1, 1, 0],
        transition: { duration: 2.35, times: [0, 0.08, 0.85, 1], ease: 'easeInOut' as const },
      };
    }

    switch (emojiId) {
      case 'kiss':
        return {
          scaleX: [0.4, 1.08, 1.14, 0.96, 1.12, 1.0, 1.04, 0.85],
          scaleY: [0.4, 1.06, 0.92, 1.08, 0.93, 1.04, 1.0, 0.85],
          x: [0, -2, 4, -2, 3, 0, 0, 0],
          y: [10, -4, -8, -4, -7, -3, -2, -6],
          rotate: [-10, -7, 8, -4, 7, -2, 0, 0],
          opacity: [0, 1, 1, 1, 1, 1, 1, 0],
          transition: {
            duration: 2.35,
            times: [0, 0.1, 0.24, 0.4, 0.56, 0.72, 0.85, 1],
            ease: 'easeInOut' as const,
          },
        };
      case 'clap':
        return {
          scaleX: [0.4, 1.24, 0.9, 1.26, 0.92, 1.22, 0.95, 1.12, 0.85],
          scaleY: [0.4, 0.96, 1.16, 0.95, 1.15, 0.97, 1.1, 1.0, 0.85],
          y: [12, -10, -4, -11, -4, -10, -5, -4, -6],
          rotate: [-8, 7, -8, 8, -6, 6, -3, 0, 0],
          opacity: [0, 1, 1, 1, 1, 1, 1, 1, 0],
          transition: {
            duration: 2.35,
            times: [0, 0.1, 0.22, 0.34, 0.48, 0.6, 0.72, 0.85, 1],
            ease: 'easeInOut' as const,
          },
        };
      case 'fire':
        return {
          scale: [0.4, 1.26, 1.08, 1.3, 1.08, 1.24, 0.85],
          y: [12, -10, -5, -12, -6, -8, -4],
          rotate: [-4, 4, -4, 4, -2, 0, 0],
          opacity: [0, 1, 1, 1, 1, 1, 0],
          transition: { duration: 2.35, times: [0, 0.12, 0.3, 0.5, 0.7, 0.85, 1], ease: 'easeInOut' as const },
        };
      case 'party':
        return {
          scale: [0.35, 1.28, 1.05, 1.22, 1.08, 0.85],
          rotate: [-14, 10, -8, 8, -4, 0],
          y: [14, -12, -5, -10, -6, -4],
          opacity: [0, 1, 1, 1, 1, 0],
          transition: { duration: 2.35, times: [0, 0.14, 0.35, 0.6, 0.85, 1], ease: 'easeOut' as const },
        };
      case 'thumbs-up':
        return {
          scale: [0.35, 1.3, 1.06, 1.22, 1.08, 0.85],
          rotate: [-12, 8, -4, 6, 0, 0],
          y: [14, -10, -4, -9, -6, -4],
          opacity: [0, 1, 1, 1, 1, 0],
          transition: { duration: 2.35, times: [0, 0.14, 0.36, 0.62, 0.85, 1], ease: 'easeOut' as const },
        };
      case 'sleepy':
        return {
          scale: [0.35, 1.25, 1.08, 1.18, 1.05, 0.85],
          y: [14, -8, -5, -9, -6, -4],
          rotate: [-4, 4, -3, 3, 0, 0],
          opacity: [0, 1, 1, 1, 1, 0],
          transition: { duration: 2.35, times: [0, 0.14, 0.36, 0.6, 0.85, 1], ease: 'easeInOut' as const },
        };
      case 'laugh':
        return {
          scaleX: [0.35, 1.28, 0.96, 1.24, 0.98, 1.16, 0.85],
          scaleY: [0.35, 0.94, 1.22, 0.95, 1.18, 1.02, 0.85],
          y: [14, -14, -6, -13, -7, -9, -4],
          rotate: [-9, 9, -7, 7, -4, 0, 0],
          opacity: [0, 1, 1, 1, 1, 1, 0],
          transition: { duration: 2.35, times: [0, 0.14, 0.32, 0.5, 0.68, 0.85, 1], ease: 'easeInOut' as const },
        };
      case 'broken-heart':
        return {
          scale: [0.35, 1.26, 1.05, 1.18, 1.06, 0.85],
          x: [0, -5, 5, -3.5, 3.5, 0],
          y: [14, -10, -6, -8, -6, -4],
          opacity: [0, 1, 1, 1, 1, 0],
          transition: { duration: 2.35, times: [0, 0.14, 0.34, 0.58, 0.85, 1], ease: 'easeOut' as const },
        };
      case 'heart':
        return {
          scale: [0.35, 1.32, 1.02, 1.38, 1.04, 1.32, 1.02, 1.24, 0.85],
          y: [14, -10, -4, -12, -5, -10, -5, -7, -4],
          opacity: [0, 1, 1, 1, 1, 1, 1, 1, 0],
          transition: {
            duration: 2.35,
            times: [0, 0.11, 0.23, 0.36, 0.48, 0.62, 0.74, 0.85, 1],
            ease: 'easeInOut' as const,
          },
        };
      case 'devil':
        return {
          scale: [0.35, 1.3, 1.08, 1.22, 1.08, 0.85],
          rotate: [-10, 10, -8, 8, 0, 0],
          y: [14, -12, -6, -10, -7, -4],
          opacity: [0, 1, 1, 1, 1, 0],
          transition: { duration: 2.35, times: [0, 0.14, 0.36, 0.6, 0.85, 1], ease: 'easeInOut' as const },
        };
      case 'crying':
        return {
          scale: [0.35, 1.26, 1.06, 1.18, 1.06, 0.85],
          y: [14, -8, -3, -8, -4, 0],
          opacity: [0, 1, 1, 1, 1, 0],
          transition: { duration: 2.35, times: [0, 0.14, 0.36, 0.62, 0.85, 1], ease: 'easeOut' as const },
        };
      case 'angry':
        return {
          scale: [0.35, 1.32, 1.1, 1.26, 1.1, 0.85],
          x: [-4, 4, -4, 4, -2, 0],
          y: [14, -10, -6, -9, -6, -4],
          opacity: [0, 1, 1, 1, 1, 0],
          transition: { duration: 2.35, times: [0, 0.14, 0.34, 0.58, 0.85, 1], ease: 'easeInOut' as const },
        };
      default:
        return {
          scale: [0.35, 1.25, 1.08, 1.18, 1.05, 0.85],
          y: [14, -10, -5, -9, -6, -4],
          opacity: [0, 1, 1, 1, 1, 0],
          transition: { duration: 2.35, times: [0, 0.14, 0.36, 0.62, 0.85, 1], ease: 'easeOut' as const },
        };
    }
  };

  // =========================================================================
  // 1. LUXURY FOREGROUND SEAT DP REACTION
  // Renders directly in front of the seat's circular DP with a frosted jewel
  // glass veil, rotating metallic halo rim, oversized 3D animated sticker,
  // and unclipped emotion-specific particles bursting around the circle.
  // Lasts 2 seconds visibly before fading out cleanly.
  // =========================================================================
  if (variant === 'seat') {
    const luxury = getSeatLuxuryConfig(emojiItem.id);

    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 1, 0] }}
        transition={{ duration: 2.35, times: [0, 0.06, 0.85, 1], ease: 'easeOut' }}
        className="absolute inset-0 w-full h-full rounded-full pointer-events-none z-[35] flex items-center justify-center select-none"
      >
        {/* Translucent Jewel Glass Veil over Seat DP + Luxury Inner Rim */}
        <div
          className="absolute inset-0 rounded-full backdrop-blur-[1.5px]"
          style={{
            background: luxury.veilBackground,
            boxShadow: luxury.outerGlow,
          }}
        />

        {/* Rotating Metallic Halo Ring around the Circular DP */}
        <motion.div
          animate={shouldReduceMotion ? undefined : { rotate: 360 }}
          transition={
            shouldReduceMotion
              ? undefined
              : { duration: 2.35, ease: 'linear' }
          }
          className="absolute -inset-[2px] rounded-full p-[2px]"
          style={{
            background: luxury.ringGradient,
            WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude',
          }}
        />

        {/* Glossy Top Highlight Crescent on Seat Glass */}
        <div
          className="absolute inset-[2px] rounded-full pointer-events-none opacity-65"
          style={{
            background:
              'linear-gradient(155deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.08) 28%, transparent 52%)',
          }}
        />

        {/* Heroic Oversized 3D Animated Sticker Hovering Directly In Front of Seat DP */}
        <motion.div
          animate={getEmojiMovement(emojiItem.id)}
          className="relative z-[36] w-[112%] h-[112%] -translate-y-0.5 flex items-center justify-center pointer-events-none"
          style={{ filter: luxury.stickerGlow }}
        >
          <AudioEmojiArt emoji={emojiItem} className="w-full h-full object-contain" />
        </motion.div>

        {/* Unclipped Emotion-Specific Luxury Particles & Shockwave Rings */}
        <div className="absolute inset-0 z-[38] pointer-events-none">
          <ReactionParticles
            emojiId={emojiItem.id}
            scale={0.76}
            contained={false}
            reducedMotion={shouldReduceMotion}
          />
        </div>
      </motion.div>
    );
  }

  // =========================================================================
  // 2. FLOATING VIP STAGE PROFILE CIRCLE ANIMATION
  // Positioned right below the 8-seat grid so it is never clipped when bottom drawers are open.
  // Lasts 2 seconds visibly before fading out cleanly.
  // =========================================================================
  const vipBorderClass =
    isKiss || emojiItem.id === 'heart'
      ? 'border-rose-400/85 shadow-[0_12px_34px_rgba(0,0,0,0.68),0_0_24px_rgba(244,63,94,0.45)]'
      : 'border-amber-400/80 shadow-[0_10px_32px_rgba(0,0,0,0.65),0_0_20px_rgba(251,191,36,0.4)]';

  return (
    <div className="pointer-events-none absolute inset-x-0 top-[236px] sm:top-[254px] z-[60] flex items-center justify-center px-4">
      <motion.div
        initial={{ scale: 0.6, y: 24, opacity: 0 }}
        animate={{
          scale: [0.65, 1.03, 1, 1, 0.92],
          y: [24, -2, 0, 0, -14],
          opacity: [0, 1, 1, 1, 0],
        }}
        transition={{
          duration: 2.35,
          times: [0, 0.08, 0.14, 0.85, 1],
          ease: 'easeOut',
        }}
        className={`relative flex items-center gap-3 px-4 py-2.5 rounded-full bg-[#181126]/95 border-2 ${vipBorderClass} backdrop-blur-md pointer-events-none`}
      >
        {/* User Circular Avatar with Rotating Luxury Aura */}
        <div className="relative shrink-0">
          <div className="w-12 h-12 rounded-full p-[2px] bg-gradient-to-tr from-amber-400 via-rose-500 to-yellow-300 animate-spin opacity-95 shadow-[0_0_12px_rgba(251,191,36,0.8)]">
            <div className="w-full h-full rounded-full bg-[#181126]" />
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            {reaction.user ? (
              <AvatarWithFrame user={reaction.user} size="md" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-700 to-indigo-900 flex items-center justify-center text-white font-bold text-sm">
                VIP
              </div>
            )}
          </div>
        </div>

        {/* User Info Label */}
        <div className="flex flex-col min-w-0 pr-1">
          <div className="flex items-center gap-1.5">
            <DisplayName
              name={reaction.user?.displayName}
              fallback="User"
              className="text-xs text-amber-200 truncate max-w-[110px]"
            />
            <span className="px-1.5 py-0.2 rounded-full bg-amber-500/30 border border-amber-400/40 text-[9px] font-extrabold text-amber-300">
              Lv.{reaction.user?.level || 1}
            </span>
          </div>
          <span className="text-[10px] font-semibold text-white/85">
            {emojiItem.name}
          </span>
        </div>

        {/* Animated Live Reaction Emoji + Particle Layer */}
        <div className="relative w-12 h-12 sm:w-14 sm:h-14 shrink-0 flex items-center justify-center">
          <motion.div
            animate={getEmojiMovement(emojiItem.id)}
            className="w-full h-full filter drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]"
          >
            <AudioEmojiArt emoji={emojiItem} />
          </motion.div>
          <ReactionParticles
            emojiId={emojiItem.id}
            scale={0.9}
            contained={false}
            reducedMotion={shouldReduceMotion}
          />
        </div>
      </motion.div>
    </div>
  );
};
