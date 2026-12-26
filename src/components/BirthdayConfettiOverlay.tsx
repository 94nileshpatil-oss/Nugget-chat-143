import React, { useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, X } from 'lucide-react';
import { stopBirthdayMusic } from '../lib/sounds';

interface BirthdayConfettiOverlayProps {
  show: boolean;
  userName?: string;
  userAvatar?: string;
  onComplete?: () => void;
  includeBanner?: boolean;
}

interface BirthdayAnnouncementBannerProps {
  show: boolean;
  userName?: string;
  userAvatar?: string;
  onComplete?: () => void;
}

interface ConfettiPiece {
  id: string;
  leftPct: number;
  color: string;
  shape: 'rect' | 'circle' | 'ribbon' | 'star';
  size: number;
  duration: number;
  delay: number;
  driftX: number;
  rotationZ: number;
  flipX: number;
}

const CONFETTI_COLORS = [
  '#F43F5E', // Rose/Pink
  '#EC4899', // Pink
  '#FACC15', // Gold
  '#38BDF8', // Sky Blue
  '#A855F7', // Purple
  '#34D399', // Emerald
  '#FB923C', // Orange
  '#F472B6', // Light Pink
  '#67E8F9', // Cyan
  '#FEF08A', // Pale Gold
];

/**
 * Celebratory Birthday Announcement Banner Card
 * Positioned right below the 8 seats (the exact red area track), without obscuring the seats.
 */
export const BirthdayAnnouncementBanner: React.FC<BirthdayAnnouncementBannerProps> = ({
  show,
  userName = 'Member',
  userAvatar,
  onComplete,
}) => {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{
            type: 'spring',
            stiffness: 420,
            damping: 26,
            mass: 0.85,
          }}
          className="pointer-events-auto absolute top-0 left-0 right-0 w-full z-40 select-none overflow-hidden"
        >
          {/* Edge-to-edge full width Birthday Announcement Bar */}
          <div className="relative w-full h-[46px] bg-gradient-to-r from-[#290842]/95 via-[#180528]/98 to-[#320a48]/95 backdrop-blur-md px-3 sm:px-4 flex items-center justify-between gap-2.5 border-y border-pink-500/40 shadow-[0_4px_22px_rgba(244,63,94,0.38)]">
            {/* Top Crystal Highlight Line */}
            <div className="absolute top-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-transparent via-pink-400 via-amber-300 to-transparent opacity-85" />

            {/* Bottom Crystal Highlight Line */}
            <div className="absolute bottom-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-transparent via-purple-400 via-pink-400 to-transparent opacity-85" />

            {/* Left Avatar with Birthday Cake / Frame Halo */}
            <div className="relative shrink-0 flex items-center justify-center">
              <div className="w-[32px] h-[32px] rounded-full p-[1.5px] bg-gradient-to-tr from-amber-400 via-pink-500 to-cyan-400 animate-pulse shadow-sm">
                <div className="w-full h-full rounded-full overflow-hidden bg-slate-900 flex items-center justify-center">
                  <img
                    src={userAvatar || '/default-avatar.png'}
                    alt={userName}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = '/default-avatar.png';
                    }}
                  />
                </div>
              </div>
              {/* Mini Birthday Cake Badge */}
              <div className="absolute -bottom-0.5 -right-1 text-[10px] leading-none drop-shadow select-none">
                🎂
              </div>
            </div>

            {/* Center Text Announcement (Full-width Sleek Bar) */}
            <div className="flex-1 min-w-0 flex flex-col justify-center">
              <div className="flex items-center gap-1.5 leading-none">
                <span className="px-1.5 py-[2px] rounded-md bg-amber-400/25 border border-amber-300/40 text-[8px] font-black tracking-wider uppercase text-amber-300 flex items-center gap-0.5 shrink-0">
                  <Sparkles className="w-2.5 h-2.5 text-amber-300 animate-spin" />
                  Birthday Star
                </span>
                <span className="text-[11.5px] font-black text-white truncate drop-shadow leading-tight">
                  Happy Birthday, <span className="text-yellow-300">{userName}</span>!
                </span>
              </div>
              <p className="text-[9.5px] text-purple-200/90 truncate leading-none mt-1 font-medium">
                Joined the chatroom to celebrate today! 🥳✨
              </p>
            </div>

            {/* Dismiss Button */}
            <button
              type="button"
              onClick={() => onComplete?.()}
              className="shrink-0 w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 text-purple-200 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Dismiss birthday celebration"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const BirthdayConfettiOverlay: React.FC<BirthdayConfettiOverlayProps> = ({
  show,
  userName = 'Member',
  userAvatar,
  onComplete,
  includeBanner = false,
}) => {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (show) {
      const timer = window.setTimeout(() => {
        onCompleteRef.current?.();
      }, 7100);
      return () => {
        window.clearTimeout(timer);
        stopBirthdayMusic();
      };
    }
  }, [show]);

  // Generate 65 stable randomized confetti particles
  const particles = useMemo<ConfettiPiece[]>(() => {
    const list: ConfettiPiece[] = [];
    const shapes: ('rect' | 'circle' | 'ribbon' | 'star')[] = [
      'rect',
      'ribbon',
      'circle',
      'rect',
      'star',
    ];

    for (let i = 0; i < 65; i++) {
      const shape = shapes[i % shapes.length];
      const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      const leftPct = (i * 1.52 + (i % 7) * 4.3) % 96 + 2;
      const size = shape === 'ribbon' ? 14 : shape === 'rect' ? 10 : shape === 'star' ? 12 : 8;
      const duration = 3.6 + (i % 5) * 0.35;
      const delay = (i % 12) * 0.12;
      const driftX = (i % 2 === 0 ? 1 : -1) * (20 + (i % 4) * 15);
      const rotationZ = (i % 2 === 0 ? 1 : -1) * (360 + (i % 6) * 180);
      const flipX = (i % 2 === 0 ? 1 : -1) * (360 + (i % 4) * 180);

      list.push({
        id: `confetti-piece-${i}`,
        leftPct,
        color,
        shape,
        size,
        duration,
        delay,
        driftX,
        rotationZ,
        flipX,
      });
    }
    return list;
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden flex flex-col items-center">
          {/* 1. Falling Confetti Streamers & Particles across entire room */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {particles.map((p) => (
              <motion.div
                key={p.id}
                initial={{
                  y: -30,
                  x: 0,
                  opacity: 1,
                  rotate: 0,
                  rotateX: 0,
                  scale: 0.8,
                }}
                animate={{
                  y: ['0vh', '115vh'],
                  x: [0, p.driftX, -p.driftX / 2, p.driftX / 1.5],
                  rotate: [0, p.rotationZ],
                  rotateX: [0, p.flipX],
                  opacity: [1, 1, 0.95, 0],
                  scale: [0.8, 1, 0.9, 0.7],
                }}
                transition={{
                  duration: p.duration,
                  delay: p.delay,
                  ease: [0.25, 0.1, 0.25, 1],
                  repeat: 0,
                }}
                style={{
                  left: `${p.leftPct}%`,
                  position: 'absolute',
                  top: 0,
                }}
              >
                {p.shape === 'rect' && (
                  <div
                    style={{
                      width: `${p.size}px`,
                      height: `${p.size * 1.6}px`,
                      backgroundColor: p.color,
                      borderRadius: '2px',
                      boxShadow: `0 0 6px ${p.color}88`,
                    }}
                  />
                )}
                {p.shape === 'ribbon' && (
                  <div
                    style={{
                      width: `${p.size * 0.45}px`,
                      height: `${p.size * 2}px`,
                      backgroundColor: p.color,
                      borderRadius: '999px',
                      boxShadow: `0 0 8px ${p.color}aa`,
                    }}
                  />
                )}
                {p.shape === 'circle' && (
                  <div
                    style={{
                      width: `${p.size}px`,
                      height: `${p.size}px`,
                      backgroundColor: p.color,
                      borderRadius: '50%',
                      boxShadow: `0 0 6px ${p.color}88`,
                    }}
                  />
                )}
                {p.shape === 'star' && (
                  <div
                    className="select-none text-[12px] leading-none"
                    style={{
                      filter: `drop-shadow(0 0 4px ${p.color})`,
                    }}
                  >
                    ✨
                  </div>
                )}
              </motion.div>
            ))}
          </div>

          {/* Optional inline banner if includeBanner is requested */}
          {includeBanner && (
            <BirthdayAnnouncementBanner
              show={show}
              userName={userName}
              userAvatar={userAvatar}
              onComplete={onComplete}
            />
          )}
        </div>
      )}
    </AnimatePresence>
  );
};
