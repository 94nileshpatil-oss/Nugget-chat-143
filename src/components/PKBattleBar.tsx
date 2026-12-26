import React, { useState, useEffect } from 'react';
import { playSound } from '../lib/sounds';
import { getSafeInitials } from '../lib/userUtils';

interface PKBattleBarProps {
  homeScore?: number;
  rivalScore?: number;
  timeLeftSec?: number;
  homeAvatar?: string;
  homeName?: string;
  rivalAvatar?: string;
  rivalName?: string;
  onOpenBattleModal?: () => void;
}

const PROGRESS_WIDTH_STEPS: ReadonlyArray<{ maxPct: number; cls: string }> = [
  { maxPct: 16, cls: 'w-[14%]' },
  { maxPct: 22, cls: 'w-[20%]' },
  { maxPct: 28, cls: 'w-[25%]' },
  { maxPct: 33, cls: 'w-[30%]' },
  { maxPct: 38, cls: 'w-[35%]' },
  { maxPct: 43, cls: 'w-[40%]' },
  { maxPct: 48, cls: 'w-[45%]' },
  { maxPct: 52, cls: 'w-[50%]' },
  { maxPct: 57, cls: 'w-[55%]' },
  { maxPct: 62, cls: 'w-[60%]' },
  { maxPct: 67, cls: 'w-[65%]' },
  { maxPct: 72, cls: 'w-[70%]' },
  { maxPct: 78, cls: 'w-[75%]' },
  { maxPct: 84, cls: 'w-[80%]' },
  { maxPct: 100, cls: 'w-[86%]' },
];

function getBattleLeftBarWidthClass(homeScore: number, rivalScore: number): string {
  const safeHome = Math.max(0, homeScore);
  const safeRival = Math.max(0, rivalScore);
  const total = safeHome + safeRival;
  if (total <= 0) {
    return 'w-[50%]';
  }
  const pct = Math.min(86, Math.max(14, Math.round((safeHome / total) * 100)));
  for (const step of PROGRESS_WIDTH_STEPS) {
    if (pct <= step.maxPct) {
      return step.cls;
    }
  }
  return 'w-[50%]';
}

function formatBattleTimer(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = String(Math.floor(clamped / 60)).padStart(2, '0');
  const secs = String(clamped % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

const BattleGoldCoinIcon: React.FC = () => (
  <svg
    viewBox="0 0 24 24"
    className="w-[19px] h-[19px] shrink-0 drop-shadow-sm"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="11" fill="#FFC800" />
    <circle cx="12" cy="12" r="7.4" fill="#DF8B00" />
    <circle cx="12" cy="12" r="4.6" fill="#FFBE0B" />
    <path
      d="M7.2 6.8A8.6 8.6 0 0 1 15.8 5"
      stroke="#FFF3B0"
      strokeWidth="1.3"
      strokeLinecap="round"
      fill="none"
    />
  </svg>
);

const HomeLeaderCrownIcon: React.FC = () => (
  <svg
    viewBox="0 0 20 14"
    className="w-3 h-2.5 drop-shadow-sm"
    aria-hidden="true"
  >
    <path
      d="M2 12L1 3.5L6.2 7.2L10 1.5L13.8 7.2L19 3.5L18 12H2Z"
      fill="#F5B027"
      stroke="#FDE68A"
      strokeWidth="0.7"
      strokeLinejoin="round"
    />
  </svg>
);

const RivalRoomDoorBadgeIcon: React.FC = () => (
  <svg
    viewBox="0 0 16 16"
    className="w-2.5 h-2.5"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M3.5 13.5V3.5C3.5 2.95 3.95 2.5 4.5 2.5H10.5C11.05 2.5 11.5 2.95 11.5 3.5V13.5"
      stroke="#FCE7F3"
      strokeWidth="1.35"
      strokeLinecap="round"
    />
    <path
      d="M6.5 3L10.2 4.1V12.8L6.5 13.8V3Z"
      fill="#F472B6"
      fillOpacity="0.45"
      stroke="#FCE7F3"
      strokeWidth="1.1"
      strokeLinejoin="round"
    />
    <path
      d="M2.2 13.5H13.2"
      stroke="#FCE7F3"
      strokeWidth="1.35"
      strokeLinecap="round"
    />
  </svg>
);

export const PKBattleBar: React.FC<PKBattleBarProps> = ({
  homeScore = 1314,
  rivalScore = 0,
  timeLeftSec = 1677,
  homeAvatar = '',
  homeName = 'Host',
  rivalAvatar = '',
  rivalName = 'Challenger',
  onOpenBattleModal,
}) => {
  const [homeImgErr, setHomeImgErr] = useState(false);
  const [rivalImgErr, setRivalImgErr] = useState(false);

  useEffect(() => {
    setHomeImgErr(false);
  }, [homeAvatar]);

  useEffect(() => {
    setRivalImgErr(false);
  }, [rivalAvatar]);

  const showHomeImg =
    Boolean(homeAvatar) &&
    !homeImgErr &&
    !homeAvatar.includes('initials') &&
    !homeAvatar.includes('dicebear.com/7.x/initials');

  const showRivalImg =
    Boolean(rivalAvatar) &&
    !rivalImgErr &&
    !rivalAvatar.includes('initials') &&
    !rivalAvatar.includes('dicebear.com/7.x/initials');

  const leftBarWidthClass = getBattleLeftBarWidthClass(homeScore, rivalScore);

  return (
    <div
      onClick={() => {
        playSound('click');
        onOpenBattleModal?.();
      }}
      className="relative z-20 w-full select-none cursor-pointer shrink-0"
    >
      {/* Top-Center White Trapezoid Countdown Timer Tab (Anchored directly on top of progress strip) */}
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 flex justify-center pointer-events-none z-20">
        <div className="relative w-[106px] h-[19px] flex items-center justify-center">
          <svg
            viewBox="0 0 112 20"
            className="absolute inset-0 w-full h-full drop-shadow-[0_-1px_3px_rgba(0,0,0,0.28)]"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M12.5 1.2C13.2 0.4 14.2 0 15.3 0H96.7C97.8 0 98.8 0.4 99.5 1.2L112 20H0L12.5 1.2Z"
              fill="#FFFFFF"
            />
          </svg>
          <div className="relative z-10 flex items-center justify-center gap-1 pt-[1px]">
            <span className="text-[12.5px] font-bold text-[#141418] tabular-nums tracking-[0.04em] leading-none">
              {formatBattleTimer(timeLeftSec)}
            </span>
            <svg
              viewBox="0 0 16 20"
              className="w-3 h-3.5 shrink-0"
              aria-hidden="true"
            >
              <path
                d="M9.6 1L2.5 10.8H7.5L6.2 19L13.5 9.2H8.5L9.6 1Z"
                fill="#F6AD3C"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Full-Width Split Battle Progress Strip (Cyan-Blue Left vs Golden-Yellow Right) */}
      <div className="w-full h-[3.5px] flex overflow-hidden bg-[#FFC400]">
        <div className={`h-full bg-[#19A7F6] transition-all duration-300 ${leftBarWidthClass}`} />
        <div className="h-full flex-1 bg-[#FFC400]" />
      </div>

      {/* Main Dark Plum Battle Patti (Left Crowned DP + Coin + Score | Right Coin + Score + Doorway DP) */}
      <div className="w-full h-[38px] bg-gradient-to-r from-[#221029] via-[#27112D] to-[#2B1230] border-b border-white/10 px-3 flex items-center justify-between">
        {/* Left Side: Home Host DP with Golden Crown + Battle Coin + Home Score */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="relative shrink-0">
            <span className="pointer-events-none absolute -top-[7px] -left-[2px] -rotate-[18deg] z-10">
              <HomeLeaderCrownIcon />
            </span>
            <div className="w-[29px] h-[29px] rounded-full border-[1.8px] border-[#F5B027] overflow-hidden bg-gradient-to-tr from-sky-600 to-indigo-800 flex items-center justify-center shadow-sm">
              {showHomeImg ? (
                <img
                  src={homeAvatar}
                  alt={homeName}
                  referrerPolicy="no-referrer"
                  onError={() => setHomeImgErr(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-[10px] font-extrabold text-white">
                  {getSafeInitials(homeName, 'H')}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <BattleGoldCoinIcon />
            <span className="text-[14.5px] font-bold text-white tabular-nums tracking-tight leading-none">
              {homeScore}
            </span>
          </div>
        </div>

        {/* Right Side: Battle Coin + Rival Score + Rival DP with Top-Right Room Badge */}
        <div className="flex items-center justify-end gap-2 min-w-0">
          <div className="flex items-center gap-1.5">
            <BattleGoldCoinIcon />
            <span className="text-[14.5px] font-bold text-white tabular-nums tracking-tight leading-none">
              {rivalScore}
            </span>
          </div>

          <div className="relative shrink-0">
            <div className="w-[29px] h-[29px] rounded-full border-[1.8px] border-[#D926A9] overflow-hidden bg-gradient-to-tr from-fuchsia-700 to-purple-900 flex items-center justify-center shadow-sm">
              {showRivalImg ? (
                <img
                  src={rivalAvatar}
                  alt={rivalName}
                  referrerPolicy="no-referrer"
                  onError={() => setRivalImgErr(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-[10px] font-extrabold text-white">
                  {getSafeInitials(rivalName, 'R')}
                </span>
              )}
            </div>
            <span className="pointer-events-none absolute -top-[4px] -right-[3px] z-10 w-[15px] h-[15px] rounded-full bg-[#3A0F2D] border border-[#F472B6] flex items-center justify-center shadow-sm">
              <RivalRoomDoorBadgeIcon />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};


