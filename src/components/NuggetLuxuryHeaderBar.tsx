import React from 'react';
import { motion } from 'framer-motion';
import { Crown } from 'lucide-react';

interface NuggetLuxuryHeaderBarProps {
  activeRoomsCount?: number;
  totalOnlineCount?: number;
}

const SOUND_BARS = [
  { id: 'eq-1', heights: ['30%', '88%', '42%', '95%', '30%'], duration: 1.35, delay: 0 },
  { id: 'eq-2', heights: ['75%', '35%', '96%', '48%', '75%'], duration: 1.15, delay: 0.18 },
  { id: 'eq-3', heights: ['45%', '100%', '38%', '82%', '45%'], duration: 1.45, delay: 0.08 },
  { id: 'eq-4', heights: ['85%', '40%', '90%', '32%', '85%'], duration: 1.25, delay: 0.26 },
  { id: 'eq-5', heights: ['35%', '78%', '46%', '68%', '35%'], duration: 1.5, delay: 0.14 },
] as const;

export const NuggetLuxuryHeaderBar: React.FC<NuggetLuxuryHeaderBarProps> = ({
  activeRoomsCount = 0,
  totalOnlineCount = 0,
}) => {
  return (
    <header className="relative w-full rounded-2xl p-[1px] overflow-hidden shadow-[0_14px_38px_-10px_rgba(245,158,11,0.28)] select-none">
      {/* Animated Conic 24K Gold Hairline Frame */}
      <motion.div
        aria-hidden="true"
        animate={{ rotate: 360 }}
        transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
        className="pointer-events-none absolute -inset-[120%] bg-[conic-gradient(from_0deg,rgba(251,191,36,0.12)_0deg,rgba(253,230,138,0.85)_65deg,rgba(217,119,6,0.18)_140deg,rgba(236,72,153,0.45)_230deg,rgba(253,224,71,0.8)_310deg,rgba(251,191,36,0.12)_360deg)]"
      />

      {/* Inner Obsidian-Velvet Luxury Bar */}
      <div className="relative rounded-[15px] bg-gradient-to-r from-[#0e041b] via-[#19072e] to-[#0d0419] px-3.5 py-3 overflow-hidden">
        {/* Subtle Champagne-Gold Sweeping Light Sheen */}
        <motion.div
          aria-hidden="true"
          initial={{ x: '-140%' }}
          animate={{ x: '240%' }}
          transition={{
            duration: 3.4,
            repeat: Infinity,
            repeatDelay: 3.2,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="pointer-events-none absolute inset-y-0 w-28 -skew-x-24 bg-gradient-to-r from-transparent via-amber-200/15 to-transparent"
        />

        {/* Ambient Royal Warm Backlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 left-10 w-36 h-24 rounded-full bg-amber-400/12 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 right-8 w-32 h-24 rounded-full bg-fuchsia-500/12 blur-2xl"
        />

        <div className="relative z-10 flex items-center justify-between gap-3">
          {/* Left: Royal Gold Orbital Mascot Crest */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
              {/* Outer Rotating Gold Filigree Ring */}
              <motion.div
                aria-hidden="true"
                animate={{ rotate: 360 }}
                transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-0 rounded-full border border-dashed border-amber-300/65 shadow-[0_0_16px_rgba(251,191,36,0.28)]"
              />
              {/* Soft Breathing Halo */}
              <motion.div
                aria-hidden="true"
                animate={{ scale: [0.96, 1.07, 0.96], opacity: [0.45, 0.85, 0.45] }}
                transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute inset-1 rounded-full bg-gradient-to-tr from-amber-500/30 via-yellow-200/20 to-pink-500/30 blur-[2px]"
              />
              {/* Mascot Medallion */}
              <div className="relative w-10 h-10 rounded-full p-[1.5px] bg-gradient-to-b from-amber-200 via-amber-400 to-yellow-700 shadow-inner">
                <img
                  src="/assets/splash_nugget_chatroom.jpg"
                  alt="Nugget Chatroom Emblem"
                  className="w-full h-full rounded-full object-cover"
                />
              </div>
              {/* Micro Royal Crown Crest */}
              <span className="absolute -top-1 -right-0.5 w-4 h-4 rounded-full bg-gradient-to-b from-amber-200 to-amber-500 border border-[#140526] flex items-center justify-center shadow">
                <Crown className="w-2.5 h-2.5 text-[#1b0800] fill-[#1b0800]" />
              </span>
            </div>

            {/* Brand Typography Lockup */}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-[15px] sm:text-base font-black tracking-[0.06em] uppercase bg-gradient-to-r from-[#fff8db] via-[#fbd25b] to-[#e0911f] bg-clip-text text-transparent drop-shadow-[0_1px_8px_rgba(251,191,36,0.25)] truncate">
                  Nugget Chatroom
                </h1>
              </div>

              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-amber-100/75 truncate">
                <span className="relative flex h-1.5 w-1.5 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-300 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-amber-400" />
                </span>
                <span className="font-medium tracking-wide text-amber-100/85 truncate">
                  Royal Voice Lounge
                </span>
                {activeRoomsCount > 0 && (
                  <>
                    <span aria-hidden="true" className="text-amber-300/40">
                      ·
                    </span>
                    <span className="tabular-nums text-amber-200/70 shrink-0">
                      {totalOnlineCount > 0
                        ? `${totalOnlineCount} Live`
                        : `${activeRoomsCount} Rooms`}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right: 24K Gold Live Acoustic Waveform Visualizer */}
          <div
            aria-hidden="true"
            className="flex items-end gap-[3px] h-7 px-2.5 py-1 rounded-xl bg-black/35 border border-amber-300/20 shrink-0"
          >
            {SOUND_BARS.map((bar) => (
              <motion.span
                key={bar.id}
                animate={{ height: [...bar.heights] }}
                transition={{
                  duration: bar.duration,
                  repeat: Infinity,
                  delay: bar.delay,
                  ease: 'easeInOut',
                }}
                className="w-[3px] rounded-full bg-gradient-to-t from-amber-600 via-amber-300 to-yellow-100 shadow-[0_0_6px_rgba(251,191,36,0.55)]"
              />
            ))}
          </div>
        </div>
      </div>
    </header>
  );
};
