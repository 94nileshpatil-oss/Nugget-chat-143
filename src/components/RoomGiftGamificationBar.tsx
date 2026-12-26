import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DisplayName } from './DisplayName';
import { playSound } from '../lib/sounds';

export interface RoomThroneKing {
  name: string;
  total: number;
  uid?: string;
}

interface RoomGiftGamificationBarProps {
  throneKing: RoomThroneKing;
  trainCount: number;
  jarFill: number;
  wheelSpins: number;
  onOpenWheel: () => void;
}

export const RoomGiftGamificationBar: React.FC<RoomGiftGamificationBarProps> = ({
  throneKing,
  trainCount,
  jarFill,
  wheelSpins,
  onOpenWheel,
}) => {
  const clampedJar = Math.min(100, Math.max(0, jarFill));
  const jarPercentText = Math.floor(clampedJar);

  return (
    <div className="shrink-0 px-2.5 pt-1.5 pb-1 flex flex-col gap-1 z-20 select-none">
      {/* Main Compact Row: Throne King + Gift Jar + Lucky Wheel */}
      <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#160829]/80 backdrop-blur-md border border-purple-500/25 px-2.5 py-1.5 shadow-md">
        {/* 1. Throne King */}
        <div
          className="flex items-center gap-1.5 min-w-0 px-2 py-0.5 rounded-xl bg-[#FFD700]/15 border border-[#FFD700]/45"
          title={`Throne King: ${throneKing.name} (${throneKing.total} coins)`}
        >
          <span className="text-xs leading-none shrink-0" aria-hidden="true">
            👑
          </span>
          <span className="text-[11px] font-extrabold text-[#FFE57F] truncate max-w-[105px] sm:max-w-[160px]">
            {throneKing.total > 0 ? (
              <DisplayName name={throneKing.name} />
            ) : (
              'Throne: Koi Nahi'
            )}
          </span>
          <span className="text-[10px] font-bold text-[#FFD700] tabular-nums shrink-0">
            {throneKing.total.toLocaleString()}🪙
          </span>
        </div>

        {/* 2. Gift Jar Progress (100 coins = 1%) */}
        <div
          className="flex items-center gap-1.5 min-w-0 flex-1 justify-center"
          title={`Gift Jar: ${jarPercentText}% full (Har 100 coins = 1%)`}
        >
          <span className="text-xs leading-none shrink-0" aria-hidden="true">
            🫙
          </span>
          <div className="flex flex-col min-w-[64px] max-w-[105px] w-full">
            <svg
              viewBox="0 0 100 10"
              preserveAspectRatio="none"
              className="w-full h-2 rounded-full overflow-hidden"
              aria-hidden="true"
            >
              <rect x="0" y="0" width="100" height="10" rx="5" fill="#2E1E4A" />
              <rect x="0" y="0" width={clampedJar} height="10" rx="5" fill="#FF2E8A" />
            </svg>
          </div>
          <span className="text-[10px] font-extrabold text-pink-200 tabular-nums whitespace-nowrap shrink-0">
            {jarPercentText}%
          </span>
        </div>

        {/* 3. Lucky Wheel Button */}
        <button
          type="button"
          onClick={() => {
            playSound('click');
            onOpenWheel();
          }}
          title="Lucky Wheel (5000+ Gift par Free Spin!)"
          className={`shrink-0 px-2.5 py-1 rounded-xl text-[11px] font-extrabold flex items-center gap-1 whitespace-nowrap cursor-pointer active:scale-95 transition-all ${
            wheelSpins > 0
              ? 'bg-gradient-to-r from-amber-400 to-[#FF2E8A] text-white shadow-[0_0_12px_rgba(255,46,138,0.5)]'
              : 'bg-[#2E1E4A] hover:bg-[#3A275C] text-amber-200 border border-amber-400/35'
          }`}
        >
          <span aria-hidden="true">🎡</span>
          <span>{wheelSpins > 0 ? `Spin (${wheelSpins})` : 'Wheel'}</span>
        </button>
      </div>

      {/* Conditional Active Gift Train Strip (15s active window) */}
      <AnimatePresence>
        {trainCount > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="w-full rounded-xl bg-gradient-to-r from-[#FF2E8A]/85 via-purple-600/85 to-amber-500/85 px-3 py-1 flex items-center justify-center gap-2 shadow-md border border-white/20"
          >
            <span className="text-xs font-black text-white tracking-tight tabular-nums whitespace-nowrap">
              🚂 Gift Train: {trainCount} {trainCount === 1 ? 'gift' : 'gifts'}! Train chal rahi hai!
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
