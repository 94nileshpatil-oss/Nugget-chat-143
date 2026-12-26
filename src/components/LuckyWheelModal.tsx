import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { X, Coins, Sparkles, AlertCircle } from 'lucide-react';
import { playSound } from '../lib/sounds';

export interface LuckyWheelPrize {
  id: string;
  label: string;
  shortLabel: string;
  rewardType: 'coins' | 'vip_frame' | 'special_entry' | 'try_again';
  coins: number;
  emoji: string;
  color: string;
}

export const LUCKY_WHEEL_PRIZES: readonly LuckyWheelPrize[] = [
  {
    id: 'prize-100',
    label: '100 Coins',
    shortLabel: '100 🪙',
    rewardType: 'coins',
    coins: 100,
    emoji: '🪙',
    color: '#7C3AED',
  },
  {
    id: 'prize-vip-frame',
    label: 'VIP Frame',
    shortLabel: 'VIP Frame',
    rewardType: 'vip_frame',
    coins: 0,
    emoji: '👑',
    color: '#FF2E8A',
  },
  {
    id: 'prize-special-entry',
    label: 'Special Entry',
    shortLabel: 'Entry ✨',
    rewardType: 'special_entry',
    coins: 0,
    emoji: '✨',
    color: '#2563EB',
  },
  {
    id: 'prize-500',
    label: '500 Coins',
    shortLabel: '500 🪙',
    rewardType: 'coins',
    coins: 500,
    emoji: '💰',
    color: '#D97706',
  },
  {
    id: 'prize-try-again',
    label: 'Try Again',
    shortLabel: 'Try Again',
    rewardType: 'try_again',
    coins: 0,
    emoji: '😅',
    color: '#334155',
  },
  {
    id: 'prize-1000',
    label: '1000 Coins',
    shortLabel: '1000 🪙',
    rewardType: 'coins',
    coins: 1000,
    emoji: '💎',
    color: '#059669',
  },
] as const;

interface LuckyWheelModalProps {
  isOpen: boolean;
  onClose: () => void;
  userCoins: number;
  freeSpins: number;
  onClaimPrize: (prize: LuckyWheelPrize) => void;
  onLockedNotice?: (message: string) => void;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArcWedge(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export const LuckyWheelModal: React.FC<LuckyWheelModalProps> = ({
  isOpen,
  onClose,
  userCoins,
  freeSpins,
  onClaimPrize,
  onLockedNotice,
}) => {
  const [rotationDeg, setRotationDeg] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [lastWonPrize, setLastWonPrize] = useState<LuckyWheelPrize | null>(null);
  const [lockedWarning, setLockedWarning] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) {
      setLockedWarning(false);
    }
  }, [isOpen]);

  if (typeof document === 'undefined') return null;

  const sliceAngle = 360 / LUCKY_WHEEL_PRIZES.length;
  const hasSpinUnlocked = freeSpins > 0;

  const handleSpin = () => {
    if (isSpinning) return;
    if (!hasSpinUnlocked) {
      playSound('click');
      setLockedWarning(true);
      onLockedNotice?.('5000+ coin wale gift pe hi wheel ghumega');
      return;
    }

    setLockedWarning(false);
    playSound('click');
    setIsSpinning(true);
    setLastWonPrize(null);

    const randomIndex = Math.floor(Math.random() * LUCKY_WHEEL_PRIZES.length);
    const chosen = LUCKY_WHEEL_PRIZES[randomIndex];
    const centerOfSlice = randomIndex * sliceAngle + sliceAngle / 2;
    const targetMod = (360 - centerOfSlice) % 360;
    const currentMod = ((rotationDeg % 360) + 360) % 360;
    const deltaMod = (targetMod - currentMod + 360) % 360;
    const nextRotation = rotationDeg + 360 * 5 + deltaMod;

    setRotationDeg(nextRotation);

    window.setTimeout(
      () => {
        setIsSpinning(false);
        setLastWonPrize(chosen);
        if (chosen.rewardType !== 'try_again') {
          playSound('win');
          try {
            confetti({
              particleCount: 70,
              spread: 85,
              origin: { y: 0.52 },
              colors: ['#FFD700', '#FF2E8A', '#8B5CF6', '#38BDF8'],
              disableForReducedMotion: true,
            });
          } catch {
            // Ignore canvas restrictions
          }
        }
        onClaimPrize(chosen);
      },
      shouldReduceMotion ? 150 : 3400
    );
  };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          onClick={() => {
            if (!isSpinning) onClose();
          }}
          className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 select-none"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#2A1046] via-[#1B0B31] to-[#120622] border border-purple-400/40 p-5 text-white shadow-2xl relative flex flex-col items-center"
          >
            <button
              type="button"
              onClick={() => {
                if (!isSpinning) onClose();
              }}
              aria-label="Close Lucky Wheel"
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-lg font-black text-[#FFD700] flex items-center gap-1.5">
              <span aria-hidden="true">🎡</span>
              <span>Lucky Wheel</span>
            </h3>
            <p className="text-xs text-[#C4B5E3] mt-0.5 text-center">
              5000+ coin wale gift pe hi wheel ghumega
            </p>

            {/* Balance & Spins Info */}
            <div className="flex items-center justify-center gap-4 mt-2.5 text-xs font-bold tabular-nums">
              <span className="flex items-center gap-1 text-yellow-300">
                <Coins className="w-3.5 h-3.5" />
                {userCoins.toLocaleString()} Coins
              </span>
              <span className={hasSpinUnlocked ? 'text-emerald-300' : 'text-pink-300'}>
                Spins Ready: {freeSpins}
              </span>
            </div>

            {/* 6-Prize Animated Wheel */}
            <div className="relative w-60 h-60 my-4 flex items-center justify-center">
              {/* Top Pointer */}
              <div
                aria-hidden="true"
                className="absolute -top-2 z-20 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[18px] border-l-transparent border-r-transparent border-t-[#FFD700] drop-shadow-[0_3px_6px_rgba(0,0,0,0.6)]"
              />

              <motion.svg
                viewBox="0 0 240 240"
                animate={{ rotate: rotationDeg }}
                transition={
                  shouldReduceMotion
                    ? { duration: 0.1 }
                    : { duration: 3.4, ease: [0.16, 1, 0.3, 1] }
                }
                className="w-full h-full drop-shadow-[0_0_24px_rgba(255,46,138,0.45)]"
              >
                <circle cx="120" cy="120" r="116" fill="#FFD700" />
                {LUCKY_WHEEL_PRIZES.map((seg, idx) => {
                  const start = idx * sliceAngle;
                  const end = start + sliceAngle;
                  const midAngle = start + sliceAngle / 2;
                  const labelPos = polarToCartesian(120, 120, 72, midAngle);
                  return (
                    <g key={seg.id}>
                      <path
                        d={describeArcWedge(120, 120, 110, start, end)}
                        fill={seg.color}
                        stroke="#1E0B36"
                        strokeWidth="1.5"
                      />
                      <text
                        x={labelPos.x}
                        y={labelPos.y}
                        fill="#FFFFFF"
                        fontSize="11.5"
                        fontWeight="800"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${midAngle} ${labelPos.x} ${labelPos.y})`}
                      >
                        {seg.shortLabel}
                      </text>
                    </g>
                  );
                })}
                <circle cx="120" cy="120" r="22" fill="#1E0B36" stroke="#FFD700" strokeWidth="3" />
                <text
                  x="120"
                  y="121"
                  fill="#FFD700"
                  fontSize="13"
                  fontWeight="900"
                  textAnchor="middle"
                  dominantBaseline="middle"
                >
                  SPIN
                </text>
              </motion.svg>
            </div>

            {lastWonPrize && (
              <div
                className={`mb-3 px-4 py-1.5 rounded-xl border text-xs font-black flex items-center gap-1.5 text-center ${
                  lastWonPrize.rewardType === 'try_again'
                    ? 'bg-slate-700/60 border-slate-400/40 text-slate-200'
                    : 'bg-amber-400/20 border-amber-300/50 text-amber-200'
                }`}
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>
                  🎡 Wheel Ghuma... Tu Jeeta: {lastWonPrize.label}
                </span>
              </div>
            )}

            {lockedWarning && !hasSpinUnlocked && (
              <div className="mb-3 px-3.5 py-2 rounded-xl bg-rose-500/20 border border-rose-400/45 text-rose-200 text-xs font-bold flex items-center gap-1.5 text-center">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-300" />
                <span>5000+ coin wale gift pe hi wheel ghumega</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleSpin}
              className={`w-full py-2.5 px-4 rounded-xl font-black text-sm transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 ${
                isSpinning
                  ? 'bg-purple-700/70 text-white/80 cursor-wait'
                  : hasSpinUnlocked
                    ? 'bg-gradient-to-r from-[#FF2E8A] to-amber-500 text-white shadow-lg'
                    : 'bg-white/15 hover:bg-white/20 text-purple-100 border border-white/20'
              }`}
            >
              {isSpinning
                ? '🎡 Wheel Ghoom Raha Hai...'
                : hasSpinUnlocked
                  ? `🎡 Wheel Ghumao (${freeSpins} Spin)`
                  : '🎡 Wheel Ghumao (5000+ Gift)'}
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};
