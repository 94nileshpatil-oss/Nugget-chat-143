import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, X } from 'lucide-react';
import { AUDIO_EMOJI_ITEMS, AudioEmojiArt, AudioEmojiItem } from './AudioEmojiDrawer';
import { SpecialStageEffectType } from './SpecialStageEffectOverlay';
import { playSound } from '../lib/sounds';

interface StageEffectOption {
  id: SpecialStageEffectType;
  label: string;
  emojiId: string;
  soundType?: 'win' | 'levelUp';
  accentClass: string;
  renderAnimatedGlyph: () => React.ReactNode;
}

const STAGE_EFFECT_OPTIONS: StageEffectOption[] = [
  {
    id: 'heart-shower',
    label: 'Heart Rain',
    emojiId: 'heart',
    accentClass:
      'from-pink-500/20 to-rose-500/15 border-pink-400/35 hover:border-pink-400/70 text-pink-200',
    renderAnimatedGlyph: () => (
      <motion.span
        animate={{ scale: [1, 1.25, 1.05, 1.2, 1] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
        className="text-xl leading-none select-none"
      >
        💖
      </motion.span>
    ),
  },
  {
    id: 'vip-sparkle',
    label: 'VIP Sparkle',
    emojiId: 'kiss',
    soundType: 'win',
    accentClass:
      'from-amber-400/20 to-purple-500/15 border-amber-300/35 hover:border-amber-300/70 text-amber-200',
    renderAnimatedGlyph: () => (
      <motion.span
        animate={{ rotate: [0, 18, -18, 0], scale: [1, 1.2, 1] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        className="text-xl leading-none select-none"
      >
        ✨
      </motion.span>
    ),
  },
  {
    id: 'party-pop',
    label: 'Party Burst',
    emojiId: 'laugh',
    soundType: 'levelUp',
    accentClass:
      'from-cyan-400/20 to-indigo-500/15 border-cyan-300/35 hover:border-cyan-300/70 text-cyan-200',
    renderAnimatedGlyph: () => (
      <motion.span
        animate={{ y: [0, -3, 0], rotate: [-10, 10, -10] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
        className="text-xl leading-none select-none"
      >
        🎉
      </motion.span>
    ),
  },
  {
    id: 'fire-vibe',
    label: 'Hype Flame',
    emojiId: 'devil',
    accentClass:
      'from-orange-500/20 to-red-500/15 border-orange-400/35 hover:border-orange-400/70 text-orange-200',
    renderAnimatedGlyph: () => (
      <motion.span
        animate={{ scale: [1, 1.18, 0.96, 1.14, 1], y: [0, -2, 0] }}
        transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
        className="text-xl leading-none select-none"
      >
        🔥
      </motion.span>
    ),
  },
];

interface SpecialReactionsDrawerProps {
  onTriggerLiveReaction?: (emojiId: string) => void;
  onTriggerStageEffect?: (effectType: SpecialStageEffectType) => void;
  onClose?: () => void;
}

export const SpecialReactionsDrawer: React.FC<SpecialReactionsDrawerProps> = ({
  onTriggerLiveReaction,
  onTriggerStageEffect,
  onClose,
}) => {
  const [burstingKey, setBurstingKey] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const triggerBurstFeedback = (key: string, callback: () => void) => {
    setBurstingKey(key);
    callback();
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setBurstingKey(null);
    }, 320);
  };

  const handleStageEffectTap = (opt: StageEffectOption) => {
    triggerBurstFeedback(`fx-${opt.id}`, () => {
      onTriggerStageEffect?.(opt.id);
      onTriggerLiveReaction?.(opt.emojiId);
    });
  };

  const handleAudioEmojiTap = (item: AudioEmojiItem) => {
    triggerBurstFeedback(`em-${item.id}`, () => {
      onTriggerLiveReaction?.(item.id);
    });
  };

  const getShortLabel = (item: AudioEmojiItem): string => {
    switch (item.id) {
      case 'heart':
        return 'Heart';
      case 'clap':
        return 'Clap';
      case 'thumbs-up':
        return 'Like';
      case 'fire':
        return 'Fire';
      case 'party':
        return 'Party';
      case 'broken-heart':
        return 'Broken';
      default:
        return item.name.split(' ')[0];
    }
  };

  const getIdleMotion = (id: string) => {
    switch (id) {
      case 'heart':
        return {
          scale: [1, 1.16, 1.02, 1.14, 1],
          transition: { duration: 1.45, repeat: Infinity, ease: 'easeInOut' as const },
        };
      case 'clap':
        return {
          scaleX: [1, 0.88, 1.1, 0.9, 1],
          rotate: [-5, 6, -5, 6, 0],
          transition: { duration: 1.35, repeat: Infinity, ease: 'easeInOut' as const },
        };
      case 'fire':
        return {
          scale: [1, 1.1, 0.96, 1.1, 1],
          y: [0, -2, 0],
          transition: { duration: 1.2, repeat: Infinity, ease: 'easeInOut' as const },
        };
      case 'party':
        return {
          rotate: [-8, 8, -5, 5, 0],
          y: [0, -2.5, 0],
          transition: { duration: 1.5, repeat: Infinity, ease: 'easeInOut' as const },
        };
      case 'thumbs-up':
        return {
          rotate: [-4, 7, 0],
          scale: [1, 1.09, 1],
          transition: { duration: 1.65, repeat: Infinity, ease: 'easeInOut' as const },
        };
      case 'laugh':
        return {
          rotate: [-4, 4, -3, 3, 0],
          y: [0, -2, 0],
          transition: { duration: 2.0, repeat: Infinity, ease: 'easeInOut' as const },
        };
      case 'kiss':
        return {
          scale: [1, 1.08, 1],
          rotate: [-3, 3, 0],
          transition: { duration: 2.0, repeat: Infinity, ease: 'easeInOut' as const },
        };
      case 'broken-heart':
        return {
          x: [-1, 1, -1, 1, 0],
          transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' as const },
        };
      case 'devil':
        return {
          rotate: [-4, 4, 0],
          y: [0, -1.5, 0],
          transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' as const },
        };
      case 'crying':
        return {
          y: [0, 2, 0],
          transition: { duration: 1.9, repeat: Infinity, ease: 'easeInOut' as const },
        };
      case 'angry':
        return {
          x: [-1.5, 1.5, -1.5, 1.5, 0],
          transition: { duration: 1.6, repeat: Infinity, ease: 'easeInOut' as const },
        };
      default:
        return {
          y: [0, 1.8, 0],
          rotate: [-2, 2, 0],
          transition: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' as const },
        };
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="w-full bg-[#131927] border-t border-white/10 px-3 pt-2.5 pb-3 select-none shadow-2xl"
    >
      {/* Header Row */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <motion.span
            animate={{ rotate: [0, 15, -15, 0], scale: [1, 1.15, 1] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="text-pink-400 shrink-0"
          >
            <Sparkles className="w-4 h-4" />
          </motion.span>
          <span className="text-xs font-bold text-white tracking-wide truncate">
            Animated Reactions
          </span>
          <span className="text-[10px] font-medium text-pink-300/80 hidden sm:inline">
            • 2s Live Effects
          </span>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onClose();
            }}
            className="p-1 rounded-lg text-white/60 hover:text-white hover:bg-white/10 active:scale-90 transition-all cursor-pointer"
            title="Close Special Reactions"
            aria-label="Close Special Reactions"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* 1. Live Stage Effects Row (4 Animated Particle Bursts) */}
      <div className="grid grid-cols-4 gap-1.5 mb-2.5">
        {STAGE_EFFECT_OPTIONS.map((opt) => {
          const isBursting = burstingKey === `fx-${opt.id}`;
          return (
            <motion.button
              key={opt.id}
              type="button"
              onClick={() => handleStageEffectTap(opt)}
              animate={isBursting ? { scale: [1, 1.12, 0.96, 1] } : { scale: 1 }}
              whileTap={{ scale: 0.92 }}
              transition={{ duration: 0.24 }}
              className={`rounded-xl bg-gradient-to-br ${opt.accentClass} border px-1.5 py-2 flex flex-col items-center justify-center gap-1 transition-all cursor-pointer`}
              title={`Launch ${opt.label} on Stage`}
            >
              {opt.renderAnimatedGlyph()}
              <span className="text-[10px] font-semibold leading-tight truncate max-w-full">
                {opt.label}
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* 2. Live Reactions Grid (8 Animated Seat/Stage Reactions) */}
      <div className="grid grid-cols-4 gap-1.5">
        {AUDIO_EMOJI_ITEMS.map((item) => {
          const isBursting = burstingKey === `em-${item.id}`;
          return (
            <motion.button
              key={item.id}
              type="button"
              onClick={() => handleAudioEmojiTap(item)}
              animate={
                isBursting
                  ? {
                      scale: [1, 1.22, 1.06],
                      boxShadow: '0 0 16px rgba(244, 114, 182, 0.5)',
                    }
                  : { scale: 1, boxShadow: '0 0 0 rgba(0,0,0,0)' }
              }
              whileTap={{ scale: 0.9 }}
              transition={{ duration: 0.22 }}
              className={`rounded-xl py-1.5 px-1 flex flex-col items-center justify-center gap-1 border transition-colors cursor-pointer ${
                isBursting
                  ? 'bg-pink-500/20 border-pink-400/60'
                  : 'bg-[#1c2336] hover:bg-[#242c44] border-white/8'
              }`}
              title={`${item.name} (Animated Live Reaction)`}
              aria-label={item.name}
            >
              <motion.div
                animate={isBursting ? { scale: [1, 1.25, 1.1] } : getIdleMotion(item.id)}
                className="w-9 h-9 flex items-center justify-center pointer-events-none"
              >
                <AudioEmojiArt emoji={item} className="w-full h-full" />
              </motion.div>
              <span className="text-[10px] font-medium text-white/80 leading-none truncate max-w-full">
                {getShortLabel(item)}
              </span>
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );
};
