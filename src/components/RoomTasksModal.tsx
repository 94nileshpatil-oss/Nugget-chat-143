import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Lock, Trophy, Unlock, X } from 'lucide-react';
import { Chatroom, Message, User } from '../types';
import { AvatarWithFrame } from './AvatarWithFrame';
import { DisplayName } from './DisplayName';
import { getUserDisplayId, renderUnicodeText } from '../lib/userUtils';
import { playSound } from '../lib/sounds';

interface RoomTasksModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: Chatroom;
  messages: Message[];
  onSelectUser?: (user: User) => void;
}

interface TaskWinnerEntry {
  uid: string;
  user: User;
  totalCoins: number;
  giftsCount: number;
}

const DAILY_COIN_GOAL = 5000;
const DAILY_GIFT_COUNT_GOAL = 1;
const WEEKLY_COIN_GOAL = 800000;

function formatCompactCoins(value: number): string {
  const safe = Math.max(0, Math.floor(value));
  if (safe === 0) return '0';
  if (safe >= 1000) {
    const k = safe / 1000;
    return Number.isInteger(k) ? `${k}K` : `${k.toFixed(1).replace(/\.0$/, '')}K`;
  }
  return safe.toLocaleString();
}

const GoldCoinBadge: React.FC = () => (
  <svg
    viewBox="0 0 48 48"
    className="w-11 h-11 shrink-0 drop-shadow-[0_3px_8px_rgba(245,158,11,0.45)]"
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="room-task-coin-outer" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="48%" stopColor="#FACC15" />
        <stop offset="100%" stopColor="#D97706" />
      </radialGradient>
      <radialGradient id="room-task-coin-inner" cx="40%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#FDE047" />
        <stop offset="65%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#B45309" />
      </radialGradient>
    </defs>
    <circle cx="24" cy="24" r="21" fill="url(#room-task-coin-outer)" />
    <circle cx="24" cy="24" r="16.5" fill="url(#room-task-coin-inner)" stroke="#FEF9C3" strokeOpacity="0.45" strokeWidth="1.2" />
    {/* Subtle leaf/wheat emblem matching reference coin */}
    <path
      d="M24 14.5 C26.8 18 27.6 22 24 26.5 C20.4 22 21.2 18 24 14.5 Z"
      fill="#FEF9C3"
      opacity="0.92"
    />
    <path
      d="M24 21 C27.2 21.8 29.2 24.4 28.8 28.4 C25.6 27.8 24.2 25.2 24 21 Z"
      fill="#FEF08A"
      opacity="0.88"
    />
    <path
      d="M24 21 C20.8 21.8 18.8 24.4 19.2 28.4 C22.4 27.8 23.8 25.2 24 21 Z"
      fill="#FEF08A"
      opacity="0.88"
    />
    <rect x="23" y="25.5" width="2" height="8" rx="1" fill="#FEF9C3" opacity="0.9" />
  </svg>
);

const HeartGiftBadge: React.FC<{ hostPhoto?: string }> = ({ hostPhoto }) => (
  <div className="relative w-11 h-11 shrink-0 flex items-center justify-center drop-shadow-[0_3px_10px_rgba(236,72,153,0.45)]">
    <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
      <defs>
        <linearGradient id="room-task-heart-ring" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F472B6" />
          <stop offset="55%" stopColor="#EC4899" />
          <stop offset="100%" stopColor="#9333EA" />
        </linearGradient>
      </defs>
      <path
        d="M24 42.5 C24 42.5 6 31.4 6 17.8 C6 11.8 10.6 7.5 16.2 7.5 C19.6 7.5 22.5 9.3 24 11.9 C25.5 9.3 28.4 7.5 31.8 7.5 C37.4 7.5 42 11.8 42 17.8 C42 31.4 24 42.5 24 42.5 Z"
        fill="#270D45"
        stroke="url(#room-task-heart-ring)"
        strokeWidth="3"
      />
    </svg>
    {hostPhoto ? (
      <img
        src={hostPhoto}
        alt="Host"
        className="absolute w-6 h-6 rounded-full object-cover border border-pink-200/70 top-[11px]"
      />
    ) : (
      <span className="absolute text-sm top-[12px]" aria-hidden="true">
        💝
      </span>
    )}
  </div>
);

export const RoomTasksModal: React.FC<RoomTasksModalProps> = ({
  isOpen,
  onClose,
  room,
  messages,
  onSelectUser,
}) => {
  const [activeTab, setActiveTab] = useState<'tasks' | 'winners'>('tasks');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const { totalGiftCoins, totalGiftsCount, winners } = useMemo(() => {
    const byUser = new Map<string, { user: User; totalCoins: number; giftsCount: number }>();
    let coinsSum = 0;
    let giftsSum = 0;

    for (const msg of messages) {
      const gd = msg.giftData;
      if (!gd || !msg.user) continue;
      const uid = msg.user.uid || msg.user.id;
      if (!uid) continue;

      const count = Math.max(1, Number(gd.count || 1));
      const cost = Math.max(1, Number(gd.cost || 10));
      const value = count * cost;

      coinsSum += value;
      giftsSum += count;

      const existing = byUser.get(uid);
      if (existing) {
        existing.totalCoins += value;
        existing.giftsCount += count;
      } else {
        byUser.set(uid, {
          user: msg.user,
          totalCoins: value,
          giftsCount: count,
        });
      }
    }

    const sortedWinners: TaskWinnerEntry[] = Array.from(byUser.entries())
      .map(([uid, item]) => ({
        uid,
        user: item.user,
        totalCoins: item.totalCoins,
        giftsCount: item.giftsCount,
      }))
      .sort((a, b) => b.totalCoins - a.totalCoins)
      .slice(0, 20);

    return {
      totalGiftCoins: coinsSum,
      totalGiftsCount: giftsSum,
      winners: sortedWinners,
    };
  }, [messages]);

  if (!isOpen || typeof document === 'undefined') return null;

  const dailyCoinsProgress = Math.min(DAILY_COIN_GOAL, totalGiftCoins);
  const dailyCoinsPct = Math.min(100, Math.round((dailyCoinsProgress / DAILY_COIN_GOAL) * 100));

  const dailyGiftsProgress = Math.min(DAILY_GIFT_COUNT_GOAL, totalGiftsCount);
  const dailyGiftsPct = Math.min(100, Math.round((dailyGiftsProgress / DAILY_GIFT_COUNT_GOAL) * 100));

  const weeklyCoinsProgress = Math.min(WEEKLY_COIN_GOAL, totalGiftCoins);
  const weeklyCoinsPct = Math.min(100, Math.round((weeklyCoinsProgress / WEEKLY_COIN_GOAL) * 100));
  const isWeeklyUnlocked = weeklyCoinsProgress >= WEEKLY_COIN_GOAL;

  const hostPhoto =
    room.adminPhoto ||
    room.seats?.find((s) => s.id === 1 && s.status === 'occupied' && s.user)?.user?.frontDP ||
    room.seats?.find((s) => s.id === 1 && s.status === 'occupied' && s.user)?.user?.avatar;

  return createPortal(
    <div
      className="fixed inset-0 z-40 bg-black/65 backdrop-blur-[2px] flex items-end justify-center select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[76vh] flex flex-col rounded-t-[24px] bg-gradient-to-b from-[#1a0730] via-[#100320] to-[#090114] border-t border-x border-purple-400/30 text-white shadow-[0_-12px_40px_rgba(0,0,0,0.85)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Two-Tab Bar: Tasks | Winners */}
        <div className="relative grid grid-cols-2 bg-[#16062a] border-b border-purple-500/25 shrink-0">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setActiveTab('tasks');
            }}
            className={`relative py-3.5 text-[15px] font-bold transition-colors cursor-pointer ${
              activeTab === 'tasks'
                ? 'text-white'
                : 'text-purple-200/55 hover:text-purple-100'
            }`}
          >
            Tasks
            {activeTab === 'tasks' && (
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-28 h-[3px] rounded-full bg-gradient-to-r from-fuchsia-500 via-purple-400 to-amber-400 shadow-[0_0_10px_rgba(217,70,239,0.75)]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('click');
              setActiveTab('winners');
            }}
            className={`relative py-3.5 text-[15px] font-bold transition-colors cursor-pointer ${
              activeTab === 'winners'
                ? 'text-white'
                : 'text-purple-200/55 hover:text-purple-100'
            }`}
          >
            Winners
            {activeTab === 'winners' && (
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-28 h-[3px] rounded-full bg-gradient-to-r from-fuchsia-500 via-purple-400 to-amber-400 shadow-[0_0_10px_rgba(217,70,239,0.75)]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('click');
              onClose();
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center text-purple-200/80 hover:text-white transition-colors cursor-pointer"
            aria-label="Close Tasks"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Sheet Body */}
        <div className="flex-1 overflow-y-auto">
          {activeTab === 'tasks' ? (
            <div className="flex flex-col">
              {/* App-Matched Daily Tasks Purple Gradient Banner */}
              <div className="relative overflow-hidden bg-gradient-to-r from-[#3b1272] via-[#5b21b6] to-[#7e22ce] px-4 py-4 border-b border-purple-300/25 flex items-center justify-between gap-3">
                <div className="pointer-events-none absolute -left-8 -top-8 w-32 h-32 rounded-full bg-fuchsia-400/20 blur-2xl" />
                <div className="pointer-events-none absolute right-10 -bottom-8 w-28 h-28 rounded-full bg-amber-300/15 blur-2xl" />

                <div className="relative min-w-0">
                  <h3 className="text-[18px] font-extrabold text-white tracking-tight leading-tight">
                    Daily Tasks
                  </h3>
                  <p className="text-[12px] text-purple-100/85 mt-1 leading-snug">
                    Final Rank will be based on Weekly Task completion
                  </p>
                </div>

                {/* Right Stacked 1d Reward Preview Badge */}
                <div className="relative shrink-0 pr-1.5">
                  {/* Stacked peek card behind */}
                  <div className="absolute inset-y-1 right-0 w-14 rounded-xl bg-gradient-to-b from-fuchsia-500/45 to-purple-800/70 border border-purple-200/25 translate-x-1" />

                  <div className="relative w-16 h-16 rounded-xl bg-gradient-to-br from-[#270d4b] via-[#1c0838] to-[#130526] border border-purple-200/35 shadow-[0_6px_16px_rgba(0,0,0,0.5)] flex items-center justify-center overflow-hidden">
                    <span className="absolute top-1 right-1 px-1.5 py-[1px] rounded bg-emerald-500 text-[9px] font-extrabold text-white leading-tight shadow">
                      1d
                    </span>
                    <div
                      className={`w-9 h-9 rounded-full border-2 flex items-center justify-center shadow-inner ${
                        isWeeklyUnlocked
                          ? 'bg-emerald-500/20 border-emerald-300 text-emerald-300'
                          : 'bg-purple-500/20 border-purple-200/45 text-purple-100'
                      }`}
                    >
                      {isWeeklyUnlocked ? (
                        <Unlock className="w-4 h-4" />
                      ) : (
                        <Lock className="w-4 h-4" />
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Daily Task Rows */}
              <div className="px-4 py-5 space-y-6 bg-[#110421]">
                {/* Daily Task 1: 5,000 Coins Gift */}
                <div className="flex items-center gap-3.5">
                  <GoldCoinBadge />
                  <div className="flex-1 min-w-0">
                    <div className="relative h-5 w-full rounded-full bg-[#240d44] border border-purple-400/25 overflow-hidden flex items-center justify-end px-2.5 shadow-inner">
                      <div
                        className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-fuchsia-500 transition-all duration-500"
                        style={{ width: `${dailyCoinsPct}%` }}
                      />
                      <span className="relative z-10 text-[11px] font-bold text-amber-100 tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                        {formatCompactCoins(dailyCoinsProgress)} / 5K
                      </span>
                    </div>
                    <p className="mt-1.5 text-[13.5px] font-medium text-purple-100/85 leading-snug">
                      Help host to receive 5,000 worth of coins gift in your chatroom
                    </p>
                  </div>
                </div>

                {/* Daily Task 2: 1 Gift */}
                <div className="flex items-center gap-3.5">
                  <HeartGiftBadge hostPhoto={hostPhoto} />
                  <div className="flex-1 min-w-0">
                    <div className="relative h-5 w-full rounded-full bg-[#240d44] border border-purple-400/25 overflow-hidden flex items-center justify-end px-2.5 shadow-inner">
                      <div
                        className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-pink-500 via-fuchsia-500 to-amber-400 transition-all duration-500"
                        style={{ width: `${dailyGiftsPct}%` }}
                      />
                      <span className="relative z-10 text-[11px] font-bold text-amber-100 tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                        {dailyGiftsProgress} / {DAILY_GIFT_COUNT_GOAL}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[13.5px] font-medium text-purple-100/85 leading-snug">
                      Help host to receive 1 of gifts in your chatroom
                    </p>
                  </div>
                </div>
              </div>

              {/* Weekly Tasks Band (distinct warm purple-amber tinted bottom section matching reference) */}
              <div className="bg-gradient-to-b from-[#230b3f] to-[#17062c] border-t border-amber-400/20 px-4 pt-4 pb-6">
                <h4 className="text-[16px] font-extrabold text-white tracking-tight mb-3.5">
                  Weekly tasks
                </h4>

                <div className="flex items-center gap-3.5">
                  <GoldCoinBadge />
                  <div className="flex-1 min-w-0">
                    <div className="relative h-5 w-full rounded-full bg-amber-500/15 border border-amber-400/30 overflow-hidden flex items-center justify-end px-2.5 shadow-inner">
                      <div
                        className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-orange-400 transition-all duration-500"
                        style={{ width: `${weeklyCoinsPct}%` }}
                      />
                      <span className="relative z-10 text-[11px] font-bold text-amber-100 tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                        {formatCompactCoins(weeklyCoinsProgress)} / 800K
                      </span>
                    </div>
                    <p className="mt-1.5 text-[13.5px] font-medium text-purple-100/85 leading-snug">
                      Help host Receive total 8,00,000 worth of coins gift to unlock your next reward
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Winners Tab */
            <div className="px-4 py-4 space-y-3.5 bg-[#110421] min-h-[280px]">
              <div className="rounded-2xl bg-gradient-to-r from-[#2c1054] via-[#1f0a3e] to-[#2c1054] border border-purple-400/30 px-3.5 py-3 flex items-center justify-between shadow-md">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-purple-300/80">
                    {renderUnicodeText(room.name || 'Chatroom')} Tasks
                  </div>
                  <div className="text-base font-extrabold text-amber-300 mt-0.5 tabular-nums">
                    🪙 {totalGiftCoins.toLocaleString()} Coins Gifted
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-purple-200/70">Total Gifts</div>
                  <div className="text-sm font-bold text-white tabular-nums">
                    {totalGiftsCount.toLocaleString()}
                  </div>
                </div>
              </div>

              {winners.length === 0 ? (
                <div className="rounded-2xl bg-[#18072f] border border-purple-500/20 p-6 text-center">
                  <Trophy className="w-8 h-8 text-amber-300/65 mx-auto mb-2" />
                  <p className="text-sm font-bold text-white">No Winners Yet</p>
                  <p className="text-xs text-purple-200/65 mt-1">
                    Send gifts in this chatroom to complete tasks and rank on the Winners board!
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 pb-2">
                  {winners.map((winner, idx) => {
                    const rank = idx + 1;
                    const displayId = getUserDisplayId(winner.user);
                    return (
                      <button
                        key={winner.uid}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          onSelectUser?.(winner.user);
                        }}
                        className="w-full flex items-center justify-between gap-3 rounded-2xl bg-[#18072f] hover:bg-[#240c45] border border-purple-500/25 px-3 py-2.5 transition-colors text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold tabular-nums shrink-0 ${
                              rank === 1
                                ? 'bg-amber-400/20 text-amber-300 border border-amber-400/50'
                                : rank === 2
                                  ? 'bg-slate-300/20 text-slate-200 border border-slate-300/40'
                                  : rank === 3
                                    ? 'bg-orange-400/20 text-orange-300 border border-orange-400/40'
                                    : 'text-purple-300/75'
                            }`}
                          >
                            {rank}
                          </span>

                          <AvatarWithFrame user={winner.user} size="sm" className="shrink-0" />

                          <div className="min-w-0">
                            <div className="text-sm text-white truncate">
                              <DisplayName name={winner.user.displayName} fallback="Member" />
                            </div>
                            <div className="text-[11px] text-purple-200/60 truncate">
                              ID: {displayId} • {winner.giftsCount} gifts
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-xs font-bold text-amber-300 tabular-nums">
                          🪙 {winner.totalCoins.toLocaleString()}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
