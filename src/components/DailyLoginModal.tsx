import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Coins, Crown, Gift, Loader2, Sparkles, X } from 'lucide-react';
import { User } from '../types';
import { playSound } from '../lib/sounds';
import {
  DAILY_REWARD_SCHEDULE,
  DailyRewardServerStatus,
  claimDailyRewardInFirestore,
  getDailyRewardServerStatusInFirestore,
} from '../lib/firebase';

interface DailyLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  authUid: string | null;
  currentUser: User;
  onRewardStateSynced: (patch: {
    coins: number;
    lastLoginDate?: string;
    loginStreak: number;
  }) => void;
  onShowToast?: (message: string) => void;
}

export const DailyLoginModal: React.FC<DailyLoginModalProps> = ({
  isOpen,
  onClose,
  authUid,
  currentUser,
  onRewardStateSynced,
  onShowToast,
}) => {
  const [serverStatus, setServerStatus] = useState<DailyRewardServerStatus | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState<boolean>(false);
  const [isClaiming, setIsClaiming] = useState<boolean>(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setFeedbackMessage(null);
      setErrorMessage(null);
      return;
    }

    if (!authUid) {
      setServerStatus(null);
      setIsLoadingStatus(false);
      setErrorMessage('Daily reward ke liye Google login zaroori hai.');
      return;
    }

    let cancelled = false;
    setIsLoadingStatus(true);
    setErrorMessage(null);

    void getDailyRewardServerStatusInFirestore(authUid, currentUser)
      .then((status) => {
        if (cancelled) return;
        setServerStatus(status);
        if (status.alreadyClaimed) {
          onRewardStateSynced({
            coins: status.coins,
            lastLoginDate: status.serverTodayKey,
            loginStreak: status.claimStreakDay,
          });
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setErrorMessage(
          err instanceof Error ? err.message : 'Server se daily reward status check nahi ho paya.'
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoadingStatus(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, authUid]);

  if (!isOpen) return null;

  const alreadyClaimed = Boolean(serverStatus?.alreadyClaimed);
  const activeDay = serverStatus?.claimStreakDay || currentUser.loginStreak || 1;
  const completedCount = serverStatus?.completedStreak ?? (alreadyClaimed ? activeDay : Math.max(0, activeDay - 1));
  const todayRewardCoins =
    serverStatus?.rewardCoins ?? DAILY_REWARD_SCHEDULE[(activeDay - 1) % 7] ?? 100;

  const handleCollect = async () => {
    if (!authUid || isClaiming || isLoadingStatus || alreadyClaimed) return;
    setIsClaiming(true);
    setErrorMessage(null);
    try {
      const result = await claimDailyRewardInFirestore(authUid, currentUser);
      if (result.claimed) {
        playSound('win');
      }
      setServerStatus({
        serverTodayKey: result.lastLoginDate,
        alreadyClaimed: true,
        completedStreak: result.loginStreak,
        claimStreakDay: result.loginStreak,
        rewardCoins: result.rewardCoins || todayRewardCoins,
        coins: result.newCoins,
        hasServerProfile: true,
        message: 'Aaj ka reward le liya hai, kal aana',
      });
      setFeedbackMessage(result.message);
      onRewardStateSynced({
        coins: result.newCoins,
        lastLoginDate: result.lastLoginDate,
        loginStreak: result.loginStreak,
      });
      onShowToast?.(result.message);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Reward collect karne me error aaya, dobara try karo.';
      setErrorMessage(msg);
      onShowToast?.(msg);
    } finally {
      setIsClaiming(false);
    }
  };

  return (
    <AnimatePresence>
      <div
        onClick={onClose}
        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 select-none"
      >
        <motion.div
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.92, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#2b0f47] via-[#170629] to-[#0a0214] border-2 border-yellow-400/60 p-5 shadow-2xl text-center"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close daily reward"
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-purple-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Header: ✨ DAILY REWARD ✨ */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-400/15 border border-yellow-400/40 text-yellow-300 text-xs font-black tracking-wide mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>DAILY REWARD</span>
            <Sparkles className="w-3.5 h-3.5" />
          </div>

          {/* Main Crown + Coins Card */}
          <div className="rounded-2xl bg-gradient-to-b from-amber-500/20 to-yellow-500/5 border border-yellow-400/40 px-4 py-4 mb-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-yellow-500 text-black flex items-center justify-center mx-auto mb-2 shadow-lg shadow-yellow-500/25">
              {activeDay === 7 ? <Gift className="w-6 h-6" /> : <Crown className="w-6 h-6" />}
            </div>
            <div className="text-2xl font-black text-yellow-300 tracking-tight">
              👑 +{todayRewardCoins} Coins
            </div>
            <p className="text-[11px] font-bold text-amber-200/90 mt-1">
              Day {activeDay} of 7 {activeDay === 7 ? '· Bada Gift Day!' : ''}
            </p>
          </div>

          <p className="text-xs font-semibold text-purple-100/90 leading-relaxed mb-3.5 px-2">
            Kal phir aana, 7 din lagatar aane pe bada gift milega
          </p>

          {/* 7-Day Streak Progress Grid (Stable Keys by day 1..7) */}
          <div className="grid grid-cols-7 gap-1.5 mb-4">
            {DAILY_REWARD_SCHEDULE.map((rew, idx) => {
              const day = idx + 1;
              const isClaimedDay = alreadyClaimed ? day <= activeDay : day <= completedCount;
              const isTodayTarget = !alreadyClaimed && day === activeDay;
              const isDay7 = day === 7;

              return (
                <div
                  key={`daily-day-${day}`}
                  className={`py-1.5 px-1 rounded-xl border flex flex-col items-center justify-center transition-all ${
                    isClaimedDay
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                      : isTodayTarget
                      ? 'bg-yellow-400/25 border-yellow-400 text-yellow-200 shadow-md shadow-yellow-500/20'
                      : isDay7
                      ? 'bg-pink-500/15 border-pink-400/40 text-pink-200'
                      : 'bg-black/40 border-purple-500/25 text-purple-300/70'
                  }`}
                >
                  <span className="text-[8px] font-bold uppercase">D{day}</span>
                  {isClaimedDay ? (
                    <Check className="w-3 h-3 my-0.5 text-emerald-300" />
                  ) : isDay7 ? (
                    <Gift className="w-3 h-3 my-0.5 text-pink-300" />
                  ) : (
                    <Coins className="w-3 h-3 my-0.5" />
                  )}
                  <span className="text-[9px] font-mono font-black">+{rew}</span>
                </div>
              );
            })}
          </div>

          {/* Server Verified Status Message */}
          {alreadyClaimed && (
            <div className="mb-3 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs font-bold">
              {feedbackMessage || 'Aaj ka reward le liya hai, kal aana'}
            </div>
          )}

          {errorMessage && (
            <div className="mb-3 px-3 py-2 rounded-xl bg-red-500/15 border border-red-400/40 text-red-200 text-xs font-bold">
              {errorMessage}
            </div>
          )}

          {/* Action Button */}
          {isLoadingStatus ? (
            <button
              type="button"
              disabled
              className="w-full py-3 rounded-2xl bg-yellow-400/25 text-yellow-200 font-black text-xs flex items-center justify-center gap-2 cursor-wait"
            >
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Server check ho raha hai...</span>
            </button>
          ) : alreadyClaimed ? (
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-purple-100 font-black text-xs transition-all cursor-pointer"
            >
              Aaj ka reward le liya hai, kal aana
            </button>
          ) : (
            <button
              type="button"
              disabled={isClaiming || !authUid}
              onClick={() => {
                void handleCollect();
              }}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-black font-black text-xs shadow-lg shadow-yellow-400/25 active:scale-95 disabled:opacity-60 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {isClaiming ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Collect ho raha hai...</span>
                </>
              ) : (
                <span>Collect Karo 👑</span>
              )}
            </button>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
