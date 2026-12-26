import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Heart } from 'lucide-react';
import { GiftEvent } from '../types';
import { renderUnicodeText } from '../lib/userUtils';

interface GiftAnimationOverlayProps {
  giftEvent: GiftEvent | null;
  onComplete: () => void;
}

const FLOAT_TRAIL_SLOTS = [
  { id: 'trail-1', rightPct: 22, driftX: 12, delay: 0 },
  { id: 'trail-2', rightPct: 38, driftX: -12, delay: 0.1 },
  { id: 'trail-3', rightPct: 54, driftX: 10, delay: 0.2 },
] as const;

export const GiftAnimationOverlay: React.FC<GiftAnimationOverlayProps> = ({
  giftEvent,
  onComplete,
}) => {
  const [seatDelta, setSeatDelta] = useState<{ dx: number; dy: number } | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const giftEventId = giftEvent?.id || null;
  const totalGiftValue = giftEvent ? giftEvent.gift.cost * giftEvent.count : 0;
  const isFullScreenGift = Boolean(
    giftEvent && (giftEvent.gift.cost >= 1000 || totalGiftValue >= 1000)
  );

  useEffect(() => {
    if (!giftEvent) {
      setSeatDelta(null);
      return;
    }

    let foundEl: Element | null = null;
    if (giftEvent.receiverId) {
      foundEl = document.querySelector(`[data-seat-user-id="${giftEvent.receiverId}"]`);
    }
    if (!foundEl && giftEvent.recipientSeatId) {
      const candidate = document.querySelector(`[data-seat-id="${giftEvent.recipientSeatId}"]`);
      if (candidate && candidate.getAttribute('data-seat-user-id')) {
        foundEl = candidate;
      }
    }

    if (foundEl && typeof window !== 'undefined') {
      const rect = foundEl.getBoundingClientRect();
      const startX = window.innerWidth / 2;
      const startY = window.innerHeight * 0.86;
      const targetX = rect.left + rect.width / 2;
      const targetY = rect.top + rect.height / 2;
      setSeatDelta({
        dx: targetX - startX,
        dy: targetY - startY,
      });
    } else {
      setSeatDelta(null);
    }

    if (isFullScreenGift || totalGiftValue >= 100) {
      try {
        confetti({
          particleCount: isFullScreenGift ? 78 : 42,
          spread: isFullScreenGift ? 95 : 68,
          origin: { y: isFullScreenGift ? 0.5 : 0.45 },
          colors: ['#FF2E8A', '#FFD700', '#8B5CF6', '#38BDF8'],
          disableForReducedMotion: true,
        });
      } catch {
        // Ignore canvas restrictions
      }
    }

    const removeTimer = setTimeout(() => {
      onCompleteRef.current();
    }, isFullScreenGift ? 3500 : 1100);

    return () => {
      clearTimeout(removeTimer);
    };
  }, [giftEventId, isFullScreenGift, totalGiftValue]);

  const activeSlots = giftEvent
    ? FLOAT_TRAIL_SLOTS.slice(0, Math.min(3, Math.max(1, giftEvent.count)))
    : [];

  const senderName = giftEvent?.sender?.displayName || 'User';
  const receiverName = giftEvent?.receiverName || 'Room';
  const senderAvatar =
    giftEvent?.sender?.frontDP ||
    giftEvent?.sender?.avatar ||
    giftEvent?.sender?.photoURL ||
    '/default-avatar.png';

  return (
    <AnimatePresence>
      {giftEvent && (
        <div
          key={giftEvent.id}
          className="fixed inset-0 z-[100] pointer-events-none overflow-hidden select-none"
        >
          {isFullScreenGift ? (
            /* Full-Screen Premium Celebration (1000+ coins: Rocket, Castle, Diamond Ring, Dragon, etc.) */
            <motion.div
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
              animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="absolute inset-0 bg-black/65 backdrop-blur-[2px] flex flex-col items-center justify-center p-6"
            >
              {/* Soft Radial Spotlight */}
              <div
                aria-hidden="true"
                className="absolute w-72 h-72 rounded-full bg-gradient-to-tr from-[#FF2E8A]/35 via-purple-500/30 to-[#FFD700]/35 blur-3xl"
              />

              {/* Top Sender Pill */}
              <motion.div
                initial={{ y: -24, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.08 }}
                className="relative z-10 flex items-center gap-2.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#FF2E8A] to-purple-600 shadow-2xl border border-white/25 mb-5"
              >
                <img
                  src={senderAvatar}
                  alt={senderName}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover border border-white/70 shrink-0 bg-[#2E1E4A]"
                />
                <span className="text-white text-sm font-extrabold truncate max-w-[210px]">
                  {renderUnicodeText(senderName)} → {renderUnicodeText(receiverName)}
                </span>
                <span className="text-[#FFD700] text-sm font-black tabular-nums">
                  x{giftEvent.count}
                </span>
              </motion.div>

              {/* Hero Gift Icon */}
              <motion.div
                initial={shouldReduceMotion ? { scale: 1 } : { scale: 0.25, rotate: -12 }}
                animate={
                  shouldReduceMotion
                    ? { scale: 1 }
                    : {
                        scale: [0.25, 1.15, 1],
                        y: giftEvent.gift.animationType === 'rocket' ? [20, -14, 0] : [0, -8, 0],
                        rotate: [0, 3, -3, 0],
                      }
                }
                transition={{ duration: 0.75, ease: 'easeOut' }}
                className="relative z-10 flex flex-col items-center text-center"
              >
                <span className="text-[112px] sm:text-[136px] leading-none drop-shadow-[0_14px_34px_rgba(255,46,138,0.6)]">
                  {giftEvent.gift.icon}
                </span>
                <span className="mt-3 text-2xl font-black text-[#FFD700] tracking-tight drop-shadow">
                  {giftEvent.gift.name}
                </span>
                <span className="mt-1 text-xs font-bold text-white/90 tabular-nums">
                  {totalGiftValue.toLocaleString()} 🪙 · {giftEvent.gift.cost >= 5000 ? '🎡 Lucky Wheel Spin Unlocked!' : 'Premium Gift'}
                </span>
              </motion.div>
            </motion.div>
          ) : (
            <>
              {/* Small Gift (<1000 coins): Seat Arc Flight Trail */}
              {seatDelta && (
                <motion.div
                  initial={{ x: 0, y: 0, scale: 0.55, opacity: 0 }}
                  animate={{
                    x: seatDelta.dx,
                    y: seatDelta.dy,
                    scale: [0.55, 1.28, 0.92],
                    opacity: [0, 1, 0],
                  }}
                  transition={{ duration: 0.65, ease: 'easeOut' }}
                  className="absolute left-1/2 bottom-[14%] -ml-5 -mb-5 flex items-center justify-center pointer-events-none"
                >
                  <div className="relative flex items-center justify-center">
                    <div className="absolute -inset-3 rounded-full bg-pink-500/45 blur-md" />
                    <div className="absolute -inset-1.5 rounded-full bg-amber-300/55 blur-sm" />
                    <span className="text-4xl drop-shadow-[0_0_14px_rgba(236,72,153,0.85)]">
                      {giftEvent.gift.icon}
                    </span>
                  </div>
                </motion.div>
              )}

              {/* Subtle Rising Gift Sparkle Trail */}
              <div className="absolute inset-0 pointer-events-none overflow-hidden">
                {activeSlots.map((slot) => (
                  <motion.div
                    key={`${giftEvent.id}-${slot.id}`}
                    initial={{ x: 0, y: 0, scale: 0.6, opacity: 0 }}
                    animate={{
                      x: [0, slot.driftX, 0],
                      y: [0, -140, -240],
                      scale: [0.6, 1.15, 0.8],
                      opacity: [0, 0.95, 0],
                    }}
                    transition={{
                      duration: 0.8,
                      ease: 'easeOut',
                      delay: slot.delay,
                    }}
                    style={{ right: `${slot.rightPct}%`, bottom: '13%' }}
                    className="absolute flex items-center gap-1 drop-shadow-[0_0_10px_rgba(236,72,153,0.65)]"
                  >
                    <span className="text-2xl">{giftEvent.gift.icon}</span>
                    <Heart className="w-3 h-3 text-pink-400 fill-pink-400" />
                  </motion.div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </AnimatePresence>
  );
};
