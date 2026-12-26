import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Coins, Sparkles, Users, X, ShieldCheck, ArrowRight } from 'lucide-react';
import { User } from '../types';
import { FRAME_DEFINITIONS, parseFrameToken } from '../lib/frameAssets';
import { AvatarWithFrame } from './AvatarWithFrame';
import { DisplayName } from './DisplayName';
import { playSound } from '../lib/sounds';
const chiragLampImg = '/assets/chirag_lamp.png';

export const TREASURE_OPEN_LIMIT = 1432;
export const TREASURE_REWARD_COINS = 143;

export interface TreasureRewardWinner {
  user: User;
  coinsWon: number;
  frameId: string;
}

interface TreasureBoxProps {
  onlineCount?: number;
  currentProgress: number;
  currentUserCoins: number;
  presentUsersCount: number;
  lastWinners: TreasureRewardWinner[] | null;
  onClearLastWinners: () => void;
  onContributeCoins: (amount: number) => void;
}

const CHIRAG_STAGES = [
  {
    id: 'stage-resting',
    label: 'Awaken Lamp',
    threshold: 0,
  },
  {
    id: 'stage-smoke',
    label: 'Magic Smoke',
    threshold: 716,
  },
  {
    id: 'stage-genie',
    label: 'Genie Bless',
    threshold: TREASURE_OPEN_LIMIT,
  },
] as const;

const GENIE_BLESSING_ORBS = [
  { id: 'orb-left-top', dx: -115, dy: -82, delay: 0.25, label: '+143' },
  { id: 'orb-right-top', dx: 115, dy: -86, delay: 0.35, label: '+143' },
  { id: 'orb-left-mid', dx: -135, dy: -16, delay: 0.45, label: '✨' },
  { id: 'orb-right-mid', dx: 135, dy: -20, delay: 0.55, label: '✨' },
  { id: 'orb-left-low', dx: -95, dy: 48, delay: 0.65, label: '🪙' },
  { id: 'orb-right-low', dx: 95, dy: 46, delay: 0.72, label: '🪙' },
  { id: 'orb-center-high', dx: 0, dy: -128, delay: 0.4, label: '👑' },
];

const GenieCharacterSvg: React.FC = () => (
  <svg
    viewBox="0 0 240 240"
    className="w-48 h-48 sm:w-56 sm:h-56 drop-shadow-[0_0_26px_rgba(56,189,248,0.65)] select-none"
    aria-label="Aladdin Magic Genie"
  >
    <defs>
      <linearGradient id="genie-skin" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#67e8f9" />
        <stop offset="55%" stopColor="#06b6d4" />
        <stop offset="100%" stopColor="#4f46e5" />
      </linearGradient>
      <linearGradient id="genie-tail" x1="50%" y1="0%" x2="50%" y2="100%">
        <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.95" />
        <stop offset="55%" stopColor="#8b5cf6" stopOpacity="0.88" />
        <stop offset="100%" stopColor="#d946ef" stopOpacity="0.35" />
      </linearGradient>
      <linearGradient id="genie-gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="50%" stopColor="#f59e0b" />
        <stop offset="100%" stopColor="#b45309" />
      </linearGradient>
      <linearGradient id="genie-turban" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#a855f7" />
        <stop offset="60%" stopColor="#6d28d9" />
        <stop offset="100%" stopColor="#3b0764" />
      </linearGradient>
    </defs>

    {/* Swirling Magic Smoke Tail Entering the Chirag Spout */}
    <path
      d="M120 232 C102 214, 146 202, 124 182 C102 166, 134 148, 120 132 C142 146, 152 174, 132 192 C144 206, 128 220, 120 232 Z"
      fill="url(#genie-tail)"
    />
    <path
      d="M92 142 C96 172, 144 172, 148 142 Z"
      fill="url(#genie-tail)"
    />

    {/* Golden Waist Sash */}
    <path
      d="M88 134 Q120 146 152 134 L147 150 Q120 160 93 150 Z"
      fill="url(#genie-gold)"
      stroke="#fef08a"
      strokeWidth="1.5"
    />

    {/* Muscular Spirit Torso */}
    <path
      d="M72 86 Q120 74 168 86 L150 138 Q120 148 90 138 Z"
      fill="url(#genie-skin)"
      stroke="#a5f3fc"
      strokeWidth="1.5"
    />
    {/* Chest highlight lines */}
    <path
      d="M94 98 Q108 106 118 102 M146 98 Q132 106 122 102"
      stroke="#cffafe"
      strokeWidth="2"
      strokeLinecap="round"
      fill="none"
      opacity="0.7"
    />

    {/* Outstretched Left & Right Arms Granting Rewards */}
    <path
      d="M75 88 C48 82, 34 66, 22 52 C28 42, 42 46, 48 58 C56 68, 68 72, 82 76 Z"
      fill="url(#genie-skin)"
      stroke="#a5f3fc"
      strokeWidth="1.4"
    />
    <path
      d="M165 88 C192 82, 206 66, 218 52 C212 42, 198 46, 192 58 C184 68, 172 72, 158 76 Z"
      fill="url(#genie-skin)"
      stroke="#a5f3fc"
      strokeWidth="1.4"
    />

    {/* Golden Wristbands */}
    <rect x="26" y="47" width="14" height="8" rx="3" transform="rotate(-36 33 51)" fill="url(#genie-gold)" />
    <rect x="200" y="47" width="14" height="8" rx="3" transform="rotate(36 207 51)" fill="url(#genie-gold)" />

    {/* Blessing Magic Orbs in Hands */}
    <circle cx="22" cy="40" r="8" fill="#fde047" opacity="0.9" />
    <circle cx="218" cy="40" r="8" fill="#fde047" opacity="0.9" />
    <circle cx="22" cy="40" r="14" fill="#fde047" opacity="0.25" />
    <circle cx="218" cy="40" r="14" fill="#fde047" opacity="0.25" />

    {/* Head */}
    <ellipse cx="120" cy="60" rx="22" ry="24" fill="url(#genie-skin)" stroke="#a5f3fc" strokeWidth="1.5" />

    {/* Golden Earring */}
    <circle cx="96" cy="64" r="4.5" fill="none" stroke="url(#genie-gold)" strokeWidth="2.5" />

    {/* Eyebrows & Glowing Eyes */}
    <path d="M105 52 Q111 47 117 51" stroke="#083344" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    <path d="M123 51 Q129 47 135 52" stroke="#083344" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    <ellipse cx="111" cy="57" rx="3.4" ry="4" fill="#ffffff" />
    <ellipse cx="129" cy="57" rx="3.4" ry="4" fill="#ffffff" />
    <circle cx="111.5" cy="57" r="2" fill="#1e1b4b" />
    <circle cx="129.5" cy="57" r="2" fill="#1e1b4b" />

    {/* Warm Smile & Curled Genie Beard */}
    <path d="M111 69 Q120 76 129 69" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    <path d="M114 78 Q120 88 126 78 Q122 93 117 89 Z" fill="#0f172a" />

    {/* Ornate Purple & Gold Genie Turban */}
    <path
      d="M95 46 C94 24, 146 24, 145 46 C135 52, 105 52, 95 46 Z"
      fill="url(#genie-turban)"
      stroke="#fbbf24"
      strokeWidth="1.6"
    />
    <path d="M98 43 Q120 50 142 43" stroke="url(#genie-gold)" strokeWidth="2.4" fill="none" />

    {/* Plume Feather & Ruby/Violet Gem */}
    <path
      d="M120 26 C116 10, 134 6, 136 18 C128 20, 124 24, 120 30 Z"
      fill="#fef08a"
      opacity="0.95"
    />
    <ellipse cx="120" cy="34" rx="5.5" ry="7" fill="#ec4899" stroke="url(#genie-gold)" strokeWidth="2" />
    <circle cx="119" cy="32" r="1.8" fill="#ffffff" opacity="0.85" />
  </svg>
);

export const TreasureBox: React.FC<TreasureBoxProps> = ({
  currentProgress,
  currentUserCoins,
  presentUsersCount,
  lastWinners,
  onClearLastWinners,
  onContributeCoins,
}) => {
  const [showModal, setShowModal] = useState(false);
  const [animPhase, setAnimPhase] = useState<'genie' | 'rewards'>('genie');

  const clampedProgress = Math.min(TREASURE_OPEN_LIMIT, Math.max(0, currentProgress));
  const progressPercent = Math.min(100, Math.round((clampedProgress / TREASURE_OPEN_LIMIT) * 100));
  const remainingCoins = Math.max(0, TREASURE_OPEN_LIMIT - clampedProgress);
  const isSmokingStage = clampedProgress >= 716;

  useEffect(() => {
    if (!lastWinners || lastWinners.length === 0) {
      setAnimPhase('genie');
      return;
    }

    setShowModal(false);
    setAnimPhase('genie');
    playSound('win');
    try {
      confetti({
        particleCount: 75,
        spread: 90,
        origin: { y: 0.55 },
        colors: ['#A855F7', '#FACC15', '#22D3EE', '#F472B6'],
        disableForReducedMotion: true,
      });
    } catch {}

    const timer = window.setTimeout(() => {
      setAnimPhase('rewards');
    }, 3300);

    return () => window.clearTimeout(timer);
  }, [lastWinners]);

  const handleBoost = (amount: number) => {
    if (amount <= 0) return;
    playSound('click');
    onContributeCoins(amount);
  };

  return (
    <>
      {/* Floating Room Magic Chirag Widget */}
      <button
        type="button"
        onClick={() => {
          playSound('click');
          setShowModal(true);
        }}
        className="relative w-[48px] flex flex-col items-center justify-center cursor-pointer transition-transform active:scale-95 bg-transparent border-0 p-0"
        title={`Magic Chirag: ${clampedProgress}/${TREASURE_OPEN_LIMIT} Coins`}
      >
        {/* Subtle rising violet/cyan magic smoke wisps when Chirag is charging or glowing */}
        {(isSmokingStage || (lastWinners && lastWinners.length > 0)) && (
          <div className="pointer-events-none absolute -top-3 left-1.5 flex items-center gap-0.5">
            <span className="w-2 h-2 rounded-full bg-purple-400/70 blur-[2px] animate-chirag-smoke-1" />
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-300/75 blur-[1.5px] animate-chirag-smoke-2" />
          </div>
        )}

        <img
          src={chiragLampImg}
          alt="Magic Chirag"
          className={`w-[48px] h-[48px] object-contain animate-chirag-float ${
            isSmokingStage
              ? 'drop-shadow-[0_0_12px_rgba(192,132,252,0.85)]'
              : 'drop-shadow-[0_4px_10px_rgba(0,0,0,0.75)]'
          }`}
        />

        {/* Mini SVG Progress Bar */}
        <svg viewBox="0 0 100 10" className="w-11 h-1.5 -mt-0.5 rounded-full overflow-hidden">
          <defs>
            <linearGradient id="chirag-mini-bar" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#c084fc" />
              <stop offset="50%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#34d399" />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="100" height="10" rx="5" fill="rgba(0,0,0,0.72)" />
          <rect x="0" y="0" width={progressPercent} height="10" rx="5" fill="url(#chirag-mini-bar)" />
        </svg>

        <span className="text-[9px] font-mono font-extrabold text-amber-300 mt-0.5 leading-none tracking-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
          {clampedProgress}/{TREASURE_OPEN_LIMIT}
        </span>
      </button>

      {/* Interactive Magic Chirag Coin Task Modal (Portaled above all room UI) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {showModal && (
              <div
                onClick={() => setShowModal(false)}
                className="fixed inset-0 z-[125] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 select-none"
              >
                <motion.div
                  initial={{ scale: 0.9, opacity: 0, y: 16 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.9, opacity: 0, y: 16 }}
                  transition={{ duration: 0.2 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#2b104d] via-[#16062c] to-[#090114] border-2 border-purple-400/50 p-5 shadow-[0_0_40px_rgba(168,85,247,0.35)] relative text-white"
                >
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    aria-label="Close Magic Chirag modal"
                    className="absolute top-3.5 right-3.5 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-purple-200 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  {/* Header */}
                  <div className="flex flex-col items-center text-center">
                    <span className="px-2.5 py-0.5 rounded-full bg-purple-500/25 border border-amber-300/40 text-amber-300 text-[10px] font-extrabold uppercase tracking-wider">
                      Room Magic Chirag
                    </span>
                    <h3 className="text-base font-black text-white mt-1.5 flex items-center gap-1.5">
                      <span>1,432 Coin Chirag Task</span>
                      <Sparkles className="w-4 h-4 text-amber-300" />
                    </h3>
                  </div>

                  {/* 3 Chirag Task Milestones */}
                  <div className="grid grid-cols-3 gap-2 my-3.5 p-2.5 rounded-2xl bg-black/45 border border-purple-500/35">
                    {CHIRAG_STAGES.map((st) => {
                      const reached = clampedProgress >= st.threshold;
                      return (
                        <div
                          key={st.id}
                          className={`relative flex flex-col items-center p-2 rounded-xl border transition-all overflow-hidden ${
                            reached
                              ? 'bg-gradient-to-b from-purple-500/25 to-amber-400/15 border-amber-300/65 shadow-sm'
                              : 'bg-white/5 border-white/10 opacity-55'
                          }`}
                        >
                          {st.id === 'stage-smoke' && reached && (
                            <span className="absolute top-1.5 left-3 w-3 h-3 rounded-full bg-cyan-300/60 blur-[3px] animate-chirag-smoke-1" />
                          )}
                          {st.id === 'stage-genie' && (
                            <span className="absolute top-1 right-1 text-[10px]">🧞‍♂️</span>
                          )}
                          <img
                            src={chiragLampImg}
                            alt={st.label}
                            className={`w-12 h-11 object-contain ${
                              st.id === 'stage-genie' && reached
                                ? 'drop-shadow-[0_0_10px_rgba(250,204,21,0.85)]'
                                : st.id === 'stage-smoke' && reached
                                ? 'drop-shadow-[0_0_8px_rgba(168,85,247,0.8)]'
                                : ''
                            }`}
                          />
                          <span className="text-[10px] font-bold text-amber-200 mt-0.5 text-center leading-tight">
                            {st.label}
                          </span>
                          <span className="text-[9px] font-mono text-purple-300">
                            {st.threshold}c
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Coin Task Progress Bar */}
                  <div className="mb-3.5">
                    <div className="flex items-center justify-between text-xs font-bold mb-1">
                      <span className="text-purple-200">Chirag Coin Task</span>
                      <span className="font-mono text-amber-300">
                        {clampedProgress} / {TREASURE_OPEN_LIMIT} Coins
                      </span>
                    </div>
                    <div className="w-full h-3.5 rounded-full bg-black/65 border border-amber-400/40 overflow-hidden p-0.5">
                      <svg viewBox="0 0 300 10" preserveAspectRatio="none" className="w-full h-full rounded-full">
                        <defs>
                          <linearGradient id="chirag-modal-bar" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#a855f7" />
                            <stop offset="50%" stopColor="#facc15" />
                            <stop offset="100%" stopColor="#34d399" />
                          </linearGradient>
                        </defs>
                        <rect
                          x="0"
                          y="0"
                          width={Math.round((progressPercent / 100) * 300)}
                          height="10"
                          rx="5"
                          fill="url(#chirag-modal-bar)"
                        />
                      </svg>
                    </div>
                    <p className="text-[11px] text-amber-200/90 font-semibold mt-1.5 text-center">
                      {remainingCoins > 0
                        ? `Feed ${remainingCoins} more coins to summon Aladdin Genie!`
                        : 'Aladdin Genie ready to appear!'}
                    </p>
                  </div>

                  {/* Same Level & Reward Rules */}
                  <div className="p-3 rounded-2xl bg-purple-950/65 border border-purple-400/30 space-y-1.5 text-left mb-4">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                      <Coins className="w-4 h-4 flex-shrink-0" />
                      <span>Every room user gets +{TREASURE_REWARD_COINS} Coins</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-bold text-pink-300">
                      <Sparkles className="w-4 h-4 flex-shrink-0" />
                      <span>Everyone gets a DIFFERENT 24h Exclusive Frame</span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-emerald-300 font-medium">
                      <ShieldCheck className="w-4 h-4 flex-shrink-0" />
                      <span>
                        Strictly ONLY for {presentUsersCount} users inside this room when Chirag awakens!
                      </span>
                    </div>
                  </div>

                  {/* Coin Task Action Controls */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-purple-300 px-1">
                      <span>Send gifts or charge Chirag coins:</span>
                      <span className="font-mono text-yellow-300 font-bold">
                        Balance: {currentUserCoins}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleBoost(Math.min(200, remainingCoins || 200))}
                        className="py-2 px-3 rounded-xl bg-purple-800/80 hover:bg-purple-700 border border-purple-400/40 text-xs font-bold text-white cursor-pointer active:scale-95 transition-all"
                      >
                        +{Math.min(200, remainingCoins || 200)} Coins
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBoost(remainingCoins > 0 ? remainingCoins : TREASURE_OPEN_LIMIT)}
                        className="py-2 px-3 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500 text-[#2b1200] text-xs font-black shadow-lg shadow-amber-500/25 cursor-pointer active:scale-95 transition-all"
                      >
                        Rub &amp; Awaken ({remainingCoins > 0 ? remainingCoins : TREASURE_OPEN_LIMIT}c)
                      </button>
                    </div>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Full-Room Aladdin Genie Arrival Animation + Rewards Breakdown (Portaled at top z-index) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {lastWinners && lastWinners.length > 0 && (
              <div
                onClick={animPhase === 'rewards' ? onClearLastWinners : undefined}
                className="fixed inset-0 z-[135] bg-[#0b021d]/90 backdrop-blur-md flex items-center justify-center p-4 select-none overflow-hidden"
              >
                {animPhase === 'genie' ? (
                  <motion.div
                    key="genie-stage"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.3 }}
                    className="relative w-full max-w-md flex flex-col items-center justify-center text-center py-4"
                  >
                    {/* Skip / View Rewards Shortcut */}
                    <button
                      type="button"
                      onClick={() => setAnimPhase('rewards')}
                      className="absolute top-0 right-0 px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-bold text-purple-100 flex items-center gap-1 cursor-pointer z-20"
                    >
                      <span>View Rewards</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>

                    {/* Rotating Golden Sunburst Aura */}
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <svg
                        viewBox="0 0 240 240"
                        className="w-80 h-80 opacity-30 animate-chirag-rays"
                      >
                        {Array.from({ length: 12 }).map((_, idx) => {
                          const angle = idx * 30;
                          return (
                            <polygon
                              key={`ray-${angle}`}
                              points="120,120 108,8 132,8"
                              fill="#facc15"
                              transform={`rotate(${angle} 120 120)`}
                            />
                          );
                        })}
                      </svg>
                    </div>

                    {/* Title Banner */}
                    <motion.div
                      initial={{ y: -18, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ duration: 0.45 }}
                      className="relative z-10 mb-1"
                    >
                      <span className="px-3 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/60 text-amber-200 text-[10px] font-black uppercase tracking-widest">
                        1,432 Coin Chirag Awakened
                      </span>
                      <h2 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-300 to-cyan-200 mt-1 drop-shadow">
                        Aladdin Genie Arrived! 🧞‍♂️✨
                      </h2>
                      <p className="text-xs text-purple-200 font-medium mt-0.5">
                        Gifting <span className="text-amber-300 font-bold">+{TREASURE_REWARD_COINS} Coins</span> &amp;{' '}
                        <span className="text-pink-300 font-bold">Unique 24h Frames</span> to {lastWinners.length} room members!
                      </p>
                    </motion.div>

                    {/* Genie Rising Out of Magic Chirag */}
                    <div className="relative z-10 flex flex-col items-center justify-center my-1">
                      {/* Flying Reward Blessing Orbs */}
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        {GENIE_BLESSING_ORBS.map((orb) => (
                          <motion.div
                            key={orb.id}
                            initial={{ x: 0, y: 20, scale: 0.3, opacity: 0 }}
                            animate={{
                              x: orb.dx,
                              y: orb.dy,
                              scale: [0.5, 1.15, 0.95],
                              opacity: [0, 1, 0],
                            }}
                            transition={{
                              duration: 1.6,
                              delay: orb.delay,
                              repeat: 1,
                              ease: 'easeOut',
                            }}
                            className="absolute px-2 py-0.5 rounded-full bg-amber-400/90 text-[#2b1200] font-black text-[10px] shadow-[0_0_12px_rgba(250,204,21,0.85)]"
                          >
                            {orb.label}
                          </motion.div>
                        ))}
                      </div>

                      <motion.div
                        initial={{ y: 80, scale: 0.3, opacity: 0 }}
                        animate={{ y: [80, -8, 0], scale: [0.3, 1.06, 1], opacity: 1 }}
                        transition={{ duration: 0.85, ease: 'easeOut' }}
                      >
                        <GenieCharacterSvg />
                      </motion.div>

                      {/* Glowing Chirag Lamp Underneath Genie Tail */}
                      <motion.div
                        initial={{ scale: 0.9 }}
                        animate={{
                          scale: [0.95, 1.08, 1],
                          rotate: [-4, 4, -3, 3, 0],
                        }}
                        transition={{ duration: 0.9, repeat: 2 }}
                        className="-mt-7 relative"
                      >
                        <div className="absolute inset-0 rounded-full bg-purple-500/45 blur-xl scale-125" />
                        <img
                          src={chiragLampImg}
                          alt="Awakened Magic Chirag"
                          className="relative w-24 h-20 object-contain drop-shadow-[0_0_22px_rgba(250,204,21,0.85)]"
                        />
                      </motion.div>
                    </div>

                    {/* Live Room Winners Receiving Genie Blessing */}
                    <motion.div
                      initial={{ y: 18, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ delay: 0.45, duration: 0.4 }}
                      className="relative z-10 w-full mt-2 px-3 py-2.5 rounded-2xl bg-black/50 border border-amber-300/35"
                    >
                      <div className="flex flex-wrap items-center justify-center gap-2.5">
                        {lastWinners.slice(0, 8).map((w, idx) => (
                          <motion.div
                            key={w.user.id}
                            initial={{ scale: 0.5, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ delay: 0.55 + idx * 0.1, type: 'spring', stiffness: 260 }}
                            className="flex flex-col items-center"
                          >
                            <div className="rounded-full p-0.5 bg-gradient-to-tr from-amber-400 via-purple-500 to-cyan-400 shadow-[0_0_10px_rgba(250,204,21,0.65)]">
                              <AvatarWithFrame user={w.user} size="sm" ignoreFrameExpiry />
                            </div>
                            <span className="mt-1 px-1.5 py-0.5 rounded-md bg-amber-400/20 text-amber-300 font-mono font-black text-[9px] leading-none">
                              +{w.coinsWon}🪙
                            </span>
                          </motion.div>
                        ))}
                      </div>
                    </motion.div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="rewards-card"
                    initial={{ scale: 0.88, opacity: 0, y: 18 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#2b104d] via-[#17062c] to-[#090114] border-2 border-amber-300 p-5 shadow-[0_0_45px_rgba(251,191,36,0.4)] relative text-white flex flex-col max-h-[84vh]"
                  >
                    <button
                      type="button"
                      onClick={onClearLastWinners}
                      aria-label="Close Chirag rewards"
                      className="absolute top-3.5 right-3.5 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>

                    <div className="flex flex-col items-center text-center">
                      <div className="relative flex items-center justify-center">
                        <img
                          src={chiragLampImg}
                          alt="Magic Chirag Rewards"
                          className="w-24 h-20 object-contain drop-shadow-[0_0_20px_rgba(251,191,36,0.8)] animate-chirag-float"
                        />
                        <span className="absolute -top-1 -right-2 text-2xl drop-shadow">🧞‍♂️</span>
                      </div>
                      <h3 className="text-lg font-black text-amber-300 mt-1">
                        Magic Chirag Awakened! ✨
                      </h3>
                      <p className="text-xs text-purple-200 mt-0.5">
                        1,432 Coin limit reached! Only the{' '}
                        <span className="font-bold text-emerald-300">
                          {lastWinners.length} users in this room
                        </span>{' '}
                        received {TREASURE_REWARD_COINS} Coins + Different Frames:
                      </p>
                    </div>

                    {/* Winners List showing +143 Coins & Different Frame for Every Room User */}
                    <div className="mt-3.5 space-y-2 overflow-y-auto pr-1 flex-1 min-h-0">
                      {lastWinners.map((w) => {
                        const baseFrameId = parseFrameToken(w.frameId)?.frameId || w.frameId;
                        const frameDef = FRAME_DEFINITIONS[baseFrameId];
                        return (
                          <div
                            key={w.user.id}
                            className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-black/45 border border-amber-400/30"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <AvatarWithFrame user={w.user} size="sm" ignoreFrameExpiry />
                              <div className="min-w-0">
                                <span className="text-xs text-white block truncate">
                                  <DisplayName name={w.user.displayName} />
                                </span>
                                <span className="text-[10px] text-pink-300 font-semibold flex items-center gap-1 truncate">
                                  <span>{frameDef?.badge || '✨'}</span>
                                  <span className="truncate">
                                    {frameDef?.name || baseFrameId} (24h)
                                  </span>
                                </span>
                              </div>
                            </div>

                            <div className="px-2.5 py-1 rounded-xl bg-amber-400/20 border border-amber-300/50 text-amber-300 font-mono font-black text-xs flex-shrink-0">
                              +{w.coinsWon} 🪙
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-3 pt-2 border-t border-purple-500/20 flex items-center justify-between text-[11px] text-purple-300">
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-emerald-400" />
                        Outside-room users got 0 rewards
                      </span>
                      <button
                        type="button"
                        onClick={onClearLastWinners}
                        className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-black font-black text-xs cursor-pointer active:scale-95"
                      >
                        Collect &amp; Close
                      </button>
                    </div>
                  </motion.div>
                )}
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
};
