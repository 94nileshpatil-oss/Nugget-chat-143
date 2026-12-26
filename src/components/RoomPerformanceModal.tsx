import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Crown, Play, Sparkles, Trophy } from 'lucide-react';
import { Chatroom, Message, User } from '../types';
import { AvatarWithFrame } from './AvatarWithFrame';
import { computeRoomLevelProgress, RoomLevelBadge } from './RoomLevelBadge';
import { DisplayName } from './DisplayName';
import { getUserDisplayId, renderUnicodeText } from '../lib/userUtils';
import { playSound } from '../lib/sounds';

interface RoomPerformanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: Chatroom;
  roomXp: number;
  messages: Message[];
  onSelectUser?: (user: User) => void;
}

interface SupporterEntry {
  uid: string;
  user: User;
  totalCoins: number;
  giftsCount: number;
  rewardCoins: number;
}

export const RoomPerformanceModal: React.FC<RoomPerformanceModalProps> = ({
  isOpen,
  onClose,
  room,
  roomXp,
  messages,
  onSelectUser,
}) => {
  const [activeTab, setActiveTab] = useState<'levels' | 'supporters'>('levels');

  const progress = useMemo(() => computeRoomLevelProgress(roomXp), [roomXp]);

  const { supporters, totalRoomGiftCoins, totalGiftsSent } = useMemo(() => {
    const map = new Map<string, { user: User; totalCoins: number; giftsCount: number }>();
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

      const existing = map.get(uid);
      if (existing) {
        existing.totalCoins += value;
        existing.giftsCount += count;
      } else {
        map.set(uid, {
          user: msg.user,
          totalCoins: value,
          giftsCount: count,
        });
      }
    }

    const sorted: SupporterEntry[] = Array.from(map.entries())
      .map(([uid, item]) => ({
        uid,
        user: item.user,
        totalCoins: item.totalCoins,
        giftsCount: item.giftsCount,
        rewardCoins: Math.max(25, Math.min(500, Math.round(item.totalCoins * 0.1) || 100)),
      }))
      .sort((a, b) => b.totalCoins - a.totalCoins)
      .slice(0, 20);

    return {
      supporters: sorted,
      totalRoomGiftCoins: coinsSum,
      totalGiftsSent: giftsSum,
    };
  }, [messages]);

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

  if (!isOpen || typeof document === 'undefined') return null;

  const progressWidth = Math.max(4, Math.round(progress.progressRatio * 100));

  return createPortal(
    <div
      className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-sm flex justify-center select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full flex flex-col bg-gradient-to-b from-[#19072c] via-[#0e021a] to-[#080111] text-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top App-Matched Header */}
        <header className="flex items-center justify-between px-3 pt-3.5 pb-2.5 bg-[#19072c]/90 border-b border-purple-500/20 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onClose();
              }}
              className="w-8 h-8 rounded-full bg-transparent hover:bg-white/10 active:scale-90 transition-all flex items-center justify-center text-white/95 cursor-pointer"
              aria-label="Back to Chatroom"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 className="text-base font-bold tracking-tight text-white truncate">
              Performance
            </h2>
          </div>

          <div className="px-2.5 py-1 rounded-full bg-purple-500/15 border border-purple-400/30 text-[11px] font-semibold text-purple-200 max-w-[155px] truncate">
            {renderUnicodeText(room.name || 'Chatroom')}
          </div>
        </header>

        {/* Tabs: Levels | Top Supporters */}
        <div className="grid grid-cols-2 bg-[#140526] border-b border-purple-500/20 shrink-0">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setActiveTab('levels');
            }}
            className={`relative py-3 text-sm font-bold transition-colors cursor-pointer ${
              activeTab === 'levels'
                ? 'text-white'
                : 'text-purple-200/55 hover:text-purple-100'
            }`}
          >
            Levels
            {activeTab === 'levels' && (
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-24 h-0.5 rounded-full bg-gradient-to-r from-fuchsia-500 via-purple-400 to-amber-400 shadow-[0_0_10px_rgba(217,70,239,0.75)]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('click');
              setActiveTab('supporters');
            }}
            className={`relative py-3 text-sm font-bold transition-colors cursor-pointer ${
              activeTab === 'supporters'
                ? 'text-white'
                : 'text-purple-200/55 hover:text-purple-100'
            }`}
          >
            Top Supporters
            {activeTab === 'supporters' && (
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-28 h-0.5 rounded-full bg-gradient-to-r from-fuchsia-500 via-purple-400 to-amber-400 shadow-[0_0_10px_rgba(217,70,239,0.75)]" />
            )}
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto pb-8">
          {activeTab === 'levels' ? (
            <div className="flex flex-col">
              {/* Spotlight Stage Hero Card */}
              <section className="relative overflow-hidden px-4 pt-4 pb-3.5 bg-gradient-to-b from-[#2b1054] via-[#1c083c] to-[#110324] border-b border-purple-500/25">
                {/* Ambient Spotlight Glows */}
                <div className="absolute -top-10 left-4 w-32 h-32 rounded-full bg-purple-400/20 blur-2xl pointer-events-none" />
                <div className="absolute -top-10 right-4 w-32 h-32 rounded-full bg-fuchsia-400/20 blur-2xl pointer-events-none" />
                <div className="absolute inset-x-12 top-2.5 bottom-12 border border-purple-300/10 rounded-xl pointer-events-none" />

                {/* Center Level Badge Emblem */}
                <div className="relative flex flex-col items-center justify-center py-1">
                  <div className="w-24 h-24 rounded-2xl bg-[#190837]/85 border border-purple-300/25 shadow-[0_0_30px_rgba(168,85,247,0.38)] flex items-center justify-center">
                    <RoomLevelBadge level={progress.level} size="lg" />
                  </div>
                </div>

                {/* Progress Bar Glass Card */}
                <div className="relative mt-3 rounded-2xl bg-[#14052b]/90 border border-purple-400/30 px-3.5 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.5)] backdrop-blur-md">
                  <svg
                    viewBox="0 0 100 6"
                    className="w-full h-2 rounded-full overflow-hidden"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="perf-xp-bar" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#fde047" />
                        <stop offset="60%" stopColor="#f59e0b" />
                        <stop offset="100%" stopColor="#ec4899" />
                      </linearGradient>
                    </defs>
                    <rect x="0" y="0" width="100" height="6" rx="3" fill="rgba(255,255,255,0.14)" />
                    <rect
                      x="0"
                      y="0"
                      width={progressWidth}
                      height="6"
                      rx="3"
                      fill="url(#perf-xp-bar)"
                    />
                  </svg>

                  <div className="flex items-center justify-between mt-2 text-xs font-bold">
                    <div className="flex items-center gap-1.5 text-white">
                      <span>Lv {progress.level} /</span>
                      <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-amber-400 text-[#422006] text-[9px] font-black shadow">
                        🪙
                      </span>
                      <span className="tabular-nums text-amber-300">
                        {progress.currentXp.toLocaleString()}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-purple-100/90">
                      <span>Lv {progress.level + 1} /</span>
                      <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-amber-400 text-[#422006] text-[9px] font-black shadow">
                        🪙
                      </span>
                      <span className="tabular-nums text-amber-200">
                        {progress.nextLevelXp.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Level Rewards Section */}
              <section className="px-4 pt-4 pb-3.5 border-b border-purple-500/15">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-[15px] font-bold text-white flex items-center gap-1.5">
                      <span>Level Rewards</span>
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    </h3>
                    <p className="text-xs text-purple-200/65 mt-0.5">
                      Top 10 contributors may win rewards
                    </p>
                  </div>
                </div>

                <div className="mt-3.5 flex gap-3 overflow-x-auto pb-1.5">
                  {/* Reward 1: 1 Day Avatar Frame */}
                  <div className="relative w-24 shrink-0 rounded-2xl bg-[#190933] border border-purple-400/25 p-2.5 flex flex-col items-center justify-between shadow-md">
                    <div className="w-16 h-16 rounded-xl bg-[#240e46] border border-white/10 flex items-center justify-center relative">
                      <div className="w-11 h-11 rounded-full border-[3px] border-rose-300/90 shadow-[0_0_12px_rgba(244,114,182,0.55)] relative flex items-center justify-center">
                        <span className="absolute -top-2.5 left-1 text-xs">🎀</span>
                        <Crown className="w-4 h-4 text-amber-300" />
                      </div>
                    </div>
                    <span className="mt-2 px-3 py-0.5 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 text-[10px] font-bold text-white shadow">
                      1 Day
                    </span>
                  </div>

                  {/* Reward 2: 1 Day Entry Effect */}
                  <div className="relative w-24 shrink-0 rounded-2xl bg-[#190933] border border-purple-400/25 p-2.5 flex flex-col items-center justify-between shadow-md">
                    <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-fuchsia-700/60 via-purple-800/80 to-cyan-600/50 border border-cyan-300/30 flex items-center justify-center relative overflow-hidden">
                      <div className="w-7 h-7 rounded-full bg-black/45 border border-white/30 flex items-center justify-center">
                        <Play className="w-3.5 h-3.5 text-white fill-white ml-0.5" />
                      </div>
                    </div>
                    <span className="mt-2 px-3 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 text-[10px] font-bold text-slate-950 shadow">
                      1 Day
                    </span>
                  </div>

                  {/* Reward 3: +5000 Diamonds / Gems */}
                  <div className="relative w-24 shrink-0 rounded-2xl bg-[#190933] border border-purple-400/25 p-2.5 flex flex-col items-center justify-between shadow-md">
                    <div className="w-16 h-16 rounded-xl bg-[#240e46] border border-cyan-400/25 flex items-center justify-center">
                      <svg viewBox="0 0 48 48" className="w-11 h-11 drop-shadow-[0_0_10px_rgba(56,189,248,0.6)]" aria-hidden="true">
                        <polygon points="24,5 40,14 40,34 24,43 8,34 8,14" fill="#0284c7" />
                        <polygon points="24,5 40,14 24,24 8,14" fill="#38bdf8" />
                        <polygon points="24,24 40,14 40,34" fill="#0369a1" />
                        <polygon points="24,24 8,14 8,34" fill="#7dd3fc" />
                      </svg>
                    </div>
                    <span className="mt-2 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-sky-500 to-blue-500 text-[10px] font-bold text-white shadow">
                      +5000
                    </span>
                  </div>

                  {/* Reward 4: 1 Day Chat Bubble */}
                  <div className="relative w-24 shrink-0 rounded-2xl bg-[#190933] border border-purple-400/25 p-2.5 flex flex-col items-center justify-between shadow-md">
                    <div className="w-16 h-16 rounded-xl bg-[#240e46] border border-amber-400/25 flex items-center justify-center px-1.5">
                      <div className="w-full py-2 px-2 rounded-xl rounded-bl-sm bg-gradient-to-r from-amber-300/90 to-yellow-200/90 text-[#422006] text-[10px] font-extrabold text-center shadow">
                        Hello!
                      </div>
                    </div>
                    <span className="mt-2 px-3 py-0.5 rounded-full bg-gradient-to-r from-purple-500 to-fuchsia-500 text-[10px] font-bold text-white shadow">
                      1 Day
                    </span>
                  </div>
                </div>
              </section>

              {/* Previous Winners Section */}
              <section className="px-4 pt-5">
                <h3 className="text-[15px] font-bold text-white flex items-center gap-1.5">
                  <span>Previous winners</span>
                  <Trophy className="w-3.5 h-3.5 text-amber-300" />
                </h3>
                <p className="text-xs text-purple-200/65 mt-0.5">
                  Congratulations! You have helped chatroom level up!
                </p>

                {supporters.length === 0 ? (
                  <div className="mt-4 rounded-2xl bg-[#17072c] border border-purple-500/20 p-5 text-center">
                    <p className="text-xs text-purple-200/75">
                      Send gifts in this room to appear on the Previous Winners board!
                    </p>
                  </div>
                ) : (
                  <div className="mt-3.5 space-y-2.5">
                    {supporters.map((sup, idx) => {
                      const rank = idx + 1;
                      const displayId = getUserDisplayId(sup.user);
                      return (
                        <button
                          key={sup.uid}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            onSelectUser?.(sup.user);
                          }}
                          className="w-full flex items-center justify-between gap-3 rounded-2xl bg-[#17072c]/90 hover:bg-[#220c3f] border border-purple-500/20 px-3 py-2.5 transition-colors text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-5 text-center text-sm font-extrabold tabular-nums shrink-0 ${
                                rank === 1
                                  ? 'text-amber-300'
                                  : rank === 2
                                    ? 'text-slate-200'
                                    : rank === 3
                                      ? 'text-amber-500'
                                      : 'text-purple-300/70'
                              }`}
                            >
                              {rank}
                            </span>

                            <AvatarWithFrame user={sup.user} size="sm" className="shrink-0" />

                            <div className="min-w-0">
                              <div className="text-sm text-white truncate">
                                <DisplayName name={sup.user.displayName} fallback="Member" />
                              </div>
                              <div className="text-[11px] text-purple-200/60 truncate">
                                ID: {displayId}
                              </div>
                            </div>
                          </div>

                          <div className="shrink-0 flex flex-col items-center justify-center rounded-xl bg-amber-500/15 border border-amber-400/35 px-3 py-1.5 min-w-[64px]">
                            <span className="text-xs">🪙</span>
                            <span className="text-[11px] font-bold text-amber-300 tabular-nums mt-0.5">
                              +{sup.rewardCoins}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          ) : (
            /* Top Supporters Tab */
            <div className="px-4 pt-4 space-y-3.5">
              <div className="rounded-2xl bg-gradient-to-r from-[#280e4d] via-[#1c0839] to-[#280e4d] border border-purple-400/30 p-3.5 flex items-center justify-between shadow-lg">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-purple-300/80">
                    Room Gift Support
                  </div>
                  <div className="text-lg font-extrabold text-amber-300 mt-0.5 tabular-nums">
                    🪙 {totalRoomGiftCoins.toLocaleString()} Coins
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-purple-200/70">Total Gifts</div>
                  <div className="text-sm font-bold text-white tabular-nums">
                    {totalGiftsSent.toLocaleString()}
                  </div>
                </div>
              </div>

              {supporters.length === 0 ? (
                <div className="rounded-2xl bg-[#17072c] border border-purple-500/20 p-6 text-center">
                  <Trophy className="w-8 h-8 text-amber-300/60 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-white">No Supporters Yet</p>
                  <p className="text-xs text-purple-200/65 mt-1">
                    Send gifts in this chatroom to lead the Top Supporters ranking!
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {supporters.map((sup, idx) => {
                    const rank = idx + 1;
                    return (
                      <button
                        key={sup.uid}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          onSelectUser?.(sup.user);
                        }}
                        className="w-full flex items-center justify-between gap-3 rounded-2xl bg-[#17072c]/95 hover:bg-[#230c42] border border-purple-500/25 px-3 py-2.5 transition-colors text-left cursor-pointer"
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

                          <AvatarWithFrame user={sup.user} size="sm" className="shrink-0" />

                          <div className="min-w-0">
                            <div className="text-sm text-white truncate">
                              <DisplayName name={sup.user.displayName} fallback="Member" />
                            </div>
                            <div className="text-[11px] text-purple-200/65 flex items-center gap-1.5">
                              <span>Lv.{sup.user.level || 1}</span>
                              <span>•</span>
                              <span>{sup.giftsCount} gifts</span>
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-xs font-bold text-amber-300 tabular-nums">
                          🪙 {sup.totalCoins.toLocaleString()}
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
