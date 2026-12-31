import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, Clock, RefreshCw, Loader2, Check, Search } from 'lucide-react';
import {
  Chatroom,
  PkBattleDurationSec,
  PkBattleSession,
  User,
} from '../types';
import {
  inspectRoomLiveAdminForBattle,
  LiveRoomBattleAdminStatus,
} from '../lib/firebase';
import { getSafeInitials, isPrivateCoupleRoom, renderUnicodeText } from '../lib/userUtils';
import { playSound } from '../lib/sounds';

interface FloatingPKBattleWidgetProps {
  homeUser?: User | null;
  rivalUser?: User | null;
  homeScore: number;
  rivalScore: number;
  onClick: () => void;
}

const PROGRESS_WIDTH_STEPS: readonly string[] = [
  'w-[0%]',
  'w-[5%]',
  'w-[10%]',
  'w-[15%]',
  'w-[20%]',
  'w-[25%]',
  'w-[30%]',
  'w-[35%]',
  'w-[40%]',
  'w-[45%]',
  'w-[50%]',
  'w-[55%]',
  'w-[60%]',
  'w-[65%]',
  'w-[70%]',
  'w-[75%]',
  'w-[80%]',
  'w-[85%]',
  'w-[90%]',
  'w-[95%]',
  'w-[100%]',
];

function getStepWidthClass(percent: number): string {
  const clamped = Math.min(100, Math.max(0, percent));
  const stepIdx = Math.min(20, Math.max(0, Math.round(clamped / 5)));
  return PROGRESS_WIDTH_STEPS[stepIdx];
}

const BATTLE_DURATION_OPTIONS: readonly {
  seconds: PkBattleDurationSec;
  shortLabel: string;
  fullLabel: string;
}[] = [
  { seconds: 900, shortLabel: '15 Min', fullLabel: '15 Minutes' },
  { seconds: 1800, shortLabel: '30 Min', fullLabel: '30 Minutes' },
  { seconds: 3600, shortLabel: '1 Hour', fullLabel: '1 Hour' },
];

export function formatPkDurationLabel(durationSec: PkBattleDurationSec): string {
  const matched = BATTLE_DURATION_OPTIONS.find((opt) => opt.seconds === durationSec);
  return matched ? matched.fullLabel : '15 Minutes';
}

const CrossedSwordsIcon: React.FC<{ className?: string }> = ({ className = 'w-3 h-3' }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    fill="none"
    stroke="currentColor"
    strokeWidth="2.1"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M14.5 17.5L3 6V3h3l11.5 11.5" />
    <path d="M13 19l6-6" />
    <path d="M16 16l4 4" />
    <path d="M19 21l2-2" />
    <path d="M9.5 17.5L21 6V3h-3L6.5 14.5" />
    <path d="M11 19l-6-6" />
    <path d="M8 16l-4 4" />
    <path d="M5 21l-2-2" />
  </svg>
);

export const FloatingPKBattleWidget: React.FC<FloatingPKBattleWidgetProps> = ({
  homeUser,
  rivalUser,
  homeScore,
  rivalScore,
  onClick,
}) => {
  const [homeImgErr, setHomeImgErr] = useState(false);
  const [rivalImgErr, setRivalImgErr] = useState(false);

  const homeAvatar = homeUser?.frontDP || homeUser?.avatar || '';
  const rivalAvatar = rivalUser?.frontDP || rivalUser?.avatar || '';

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

  const total = homeScore + rivalScore;
  const homeRatio =
    total > 0 ? Math.min(90, Math.max(15, Math.round((homeScore / total) * 100))) : 50;
  const stripWidthClass = getStepWidthClass(homeRatio);

  return (
    <button
      type="button"
      onClick={() => {
        playSound('click');
        onClick();
      }}
      style={{ width: '72px', height: '44px' }}
      className="group relative rounded-[10px] bg-[#1e242d] border border-white/15 shadow-[0_6px_16px_rgba(0,0,0,0.55)] overflow-hidden flex flex-col justify-between cursor-pointer active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
      title="Live PK Battle"
    >
      {/* Dual Square-Rounded Avatars + Center Crossed Swords Badge */}
      <div className="relative flex-1 px-[5px] flex items-center justify-between gap-[3px] w-full">
        {/* Left Player Portrait */}
        <div className="w-[27px] h-[27px] rounded-[6px] border-[1.4px] border-white overflow-hidden bg-gradient-to-br from-sky-500 to-indigo-700 flex items-center justify-center shrink-0 shadow-sm">
          {showHomeImg ? (
            <img
              src={homeAvatar}
              alt={homeUser?.name || 'Host'}
              referrerPolicy="no-referrer"
              onError={() => setHomeImgErr(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-[9px] font-extrabold text-white tracking-tight">
              {getSafeInitials(homeUser?.name, 'H')}
            </span>
          )}
        </div>

        {/* Center Overlapping Circle with Crossed Swords */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-[17px] h-[17px] rounded-full bg-[#363d48] border-[1.2px] border-white flex items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.65)] text-white">
          <CrossedSwordsIcon className="w-[10px] h-[10px] text-white" />
        </div>

        {/* Right Rival Portrait */}
        <div className="w-[27px] h-[27px] rounded-[6px] border-[1.4px] border-white overflow-hidden bg-gradient-to-br from-amber-600 to-stone-800 flex items-center justify-center shrink-0 shadow-sm">
          {showRivalImg ? (
            <img
              src={rivalAvatar}
              alt={rivalUser?.name || 'Challenger'}
              referrerPolicy="no-referrer"
              onError={() => setRivalImgErr(true)}
              className="w-full h-full object-cover"
            />
          ) : rivalUser?.name ? (
            <span className="text-[9px] font-extrabold text-white tracking-tight">
              {getSafeInitials(rivalUser.name, 'R')}
            </span>
          ) : (
            <svg
              viewBox="0 0 24 24"
              className="w-3.5 h-3.5 text-amber-100/90"
              fill="currentColor"
              aria-hidden="true"
            >
              <circle cx="12" cy="8.5" r="4" />
              <path d="M5 20c0-3.8 3.1-6.5 7-6.5s7 2.7 7 6.5H5z" />
            </svg>
          )}
        </div>
      </div>

      {/* Bottom Emerald-Teal Battle Strip */}
      <div className="w-full h-[5px] bg-[#0f5142] relative overflow-hidden shrink-0">
        <div className={`h-full bg-[#13b98e] transition-all duration-300 ${stripWidthClass}`} />
      </div>
    </button>
  );
};

interface PKBattleModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRoom?: Chatroom | null;
  otherRooms?: Chatroom[];
  isRoomAdmin?: boolean;
  isOpenToBattle?: boolean;
  activeBattle?: PkBattleSession | null;
  outgoingRequest?: PkBattleSession | null;
  homeUser?: User | null;
  rivalUser?: User | null;
  homeRoomName?: string;
  rivalRoomName?: string;
  homeScore: number;
  rivalScore: number;
  timeLeftFormatted: string;
  onToggleOpenToBattle?: (nextValue: boolean) => Promise<boolean>;
  onFindAutoMatch?: (durationSec: PkBattleDurationSec) => Promise<boolean>;
  onSendBattleRequest?: (
    targetRoom: Chatroom,
    durationSec: PkBattleDurationSec
  ) => Promise<boolean>;
  onCancelOutgoingRequest?: (battleId: string) => Promise<void>;
  onEndActiveBattle?: (battleId: string) => Promise<void>;
  onSendSupportGift: () => void;
}

export const PKBattleModal: React.FC<PKBattleModalProps> = ({
  isOpen,
  onClose,
  currentRoom,
  otherRooms = [],
  isRoomAdmin = false,
  isOpenToBattle = false,
  activeBattle = null,
  outgoingRequest = null,
  homeUser,
  rivalUser,
  homeRoomName,
  rivalRoomName,
  homeScore,
  rivalScore,
  timeLeftFormatted,
  onToggleOpenToBattle,
  onFindAutoMatch,
  onSendBattleRequest,
  onCancelOutgoingRequest,
  onEndActiveBattle,
  onSendSupportGift,
}) => {
  const [homeErr, setHomeErr] = useState(false);
  const [rivalErr, setRivalErr] = useState(false);
  const [selectedDurationSec, setSelectedDurationSec] =
    useState<PkBattleDurationSec>(900);
  const [roomStatuses, setRoomStatuses] = useState<
    Record<string, LiveRoomBattleAdminStatus>
  >({});
  const [isCheckingRooms, setIsCheckingRooms] = useState(false);
  const [sendingRoomId, setSendingRoomId] = useState<string | null>(null);
  const [isTogglingOpenToBattle, setIsTogglingOpenToBattle] = useState(false);
  const [isFindingMatch, setIsFindingMatch] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [failedRoomAvatars, setFailedRoomAvatars] = useState<Record<string, boolean>>({});

  const homeAvatar = homeUser?.frontDP || homeUser?.avatar || '';
  const rivalAvatar = rivalUser?.frontDP || rivalUser?.avatar || '';

  useEffect(() => {
    setHomeErr(false);
  }, [homeAvatar]);

  useEffect(() => {
    setRivalErr(false);
  }, [rivalAvatar]);

  const otherRoomsRef = useRef<Chatroom[]>(otherRooms);
  otherRoomsRef.current = otherRooms;

  const candidateRooms = otherRooms.filter(
    (rm) => rm.id !== currentRoom?.id && !isPrivateCoupleRoom(rm)
  );
  const candidateRoomIdsKey = candidateRooms.map((rm) => rm.id).join('|');
  const activeBattleId = activeBattle?.id || '';
  const outgoingRequestId = outgoingRequest?.id || '';

  const refreshCandidateRoomAdmins = useCallback(async () => {
    if (!isOpen || activeBattleId || outgoingRequestId) return;
    const list = otherRoomsRef.current.filter(
      (rm) => rm.id !== currentRoom?.id && !isPrivateCoupleRoom(rm)
    );
    if (list.length === 0) {
      setRoomStatuses({});
      return;
    }
    setIsCheckingRooms(true);
    try {
      const inspected = await Promise.all(
        list.map((rm) => inspectRoomLiveAdminForBattle(rm.id, rm))
      );
      const nextMap: Record<string, LiveRoomBattleAdminStatus> = {};
      for (const st of inspected) {
        nextMap[st.roomId] = st;
      }
      setRoomStatuses(nextMap);
    } finally {
      setIsCheckingRooms(false);
    }
  }, [isOpen, activeBattleId, outgoingRequestId, candidateRoomIdsKey, currentRoom?.id]);

  useEffect(() => {
    if (!isOpen || activeBattleId || outgoingRequestId) return;
    void refreshCandidateRoomAdmins();
  }, [isOpen, activeBattleId, outgoingRequestId, refreshCandidateRoomAdmins]);

  const sortedCandidateRooms = [...candidateRooms].sort((a, b) => {
    const aOpen = roomStatuses[a.id]?.openToBattle ? 1 : 0;
    const bOpen = roomStatuses[b.id]?.openToBattle ? 1 : 0;
    if (aOpen !== bOpen) return bOpen - aOpen;
    const aOnline = roomStatuses[a.id]?.isAdminOnline ? 1 : 0;
    const bOnline = roomStatuses[b.id]?.isAdminOnline ? 1 : 0;
    if (aOnline !== bOnline) return bOnline - aOnline;
    return 0;
  });

  const total = homeScore + rivalScore || 1;
  const homePercent =
    homeScore === 0 && rivalScore === 0 ? 50 : Math.round((homeScore / total) * 100);
  const homeBarClass = getStepWidthClass(homePercent);
  const rivalBarClass = getStepWidthClass(100 - homePercent);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 select-none"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#1f2633] via-[#151a24] to-[#0f131b] border border-white/15 p-5 text-white shadow-2xl relative"
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-white/10 hover:bg-white/15 flex items-center justify-center text-white/80 cursor-pointer"
              aria-label="Close battle panel"
            >
              <X className="w-4 h-4" />
            </button>

            {activeBattle ? (
              /* ================= 1. ACTIVE CROSS-ROOM PK BATTLE ================= */
              <>
                <div className="flex flex-col items-center text-center mb-4 pr-6 pl-6">
                  <span className="text-xs font-semibold text-emerald-300 tracking-wide">
                    Live Room Match · {timeLeftFormatted}
                  </span>
                  <h3 className="text-base font-bold text-white mt-0.5 truncate max-w-full">
                    {renderUnicodeText(homeRoomName || 'My Room')} vs{' '}
                    {renderUnicodeText(rivalRoomName || 'Rival Room')}
                  </h3>
                </div>

                {/* Arena Cards */}
                <div className="relative flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#19202b] border border-white/10">
                  {/* Home Side */}
                  <div className="flex-1 flex flex-col items-center min-w-0">
                    <div className="w-16 h-16 rounded-2xl border-2 border-white overflow-hidden bg-gradient-to-br from-sky-500 to-indigo-700 flex items-center justify-center shadow-md">
                      {homeAvatar &&
                      !homeErr &&
                      !homeAvatar.includes('initials') &&
                      !homeAvatar.includes('dicebear.com/7.x/initials') ? (
                        <img
                          src={homeAvatar}
                          alt={homeUser?.name || 'Host'}
                          referrerPolicy="no-referrer"
                          onError={() => setHomeErr(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-lg font-extrabold text-white">
                          {getSafeInitials(homeUser?.name, 'H')}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-bold text-white mt-2 truncate max-w-[110px]">
                      {renderUnicodeText(homeUser?.name || 'Room Host')}
                    </span>
                    <span className="text-sm font-extrabold text-amber-300 tabular-nums mt-0.5">
                      {homeScore.toLocaleString()} pts
                    </span>
                  </div>

                  {/* Center Crossed Swords */}
                  <div className="w-10 h-10 rounded-full bg-[#323946] border-2 border-white flex items-center justify-center shadow-lg shrink-0">
                    <CrossedSwordsIcon className="w-5 h-5 text-white" />
                  </div>

                  {/* Rival Side */}
                  <div className="flex-1 flex flex-col items-center min-w-0">
                    <div className="w-16 h-16 rounded-2xl border-2 border-white overflow-hidden bg-gradient-to-br from-amber-600 to-stone-800 flex items-center justify-center shadow-md">
                      {rivalAvatar &&
                      !rivalErr &&
                      !rivalAvatar.includes('initials') &&
                      !rivalAvatar.includes('dicebear.com/7.x/initials') ? (
                        <img
                          src={rivalAvatar}
                          alt={rivalUser?.name || 'Challenger'}
                          referrerPolicy="no-referrer"
                          onError={() => setRivalErr(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-lg font-extrabold text-white">
                          {getSafeInitials(rivalUser?.name, 'R')}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-bold text-white mt-2 truncate max-w-[110px]">
                      {renderUnicodeText(rivalUser?.name || 'Challenger')}
                    </span>
                    <span className="text-sm font-extrabold text-pink-300 tabular-nums mt-0.5">
                      {rivalScore.toLocaleString()} pts
                    </span>
                  </div>
                </div>

                {/* Split Battle Bar */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5 tabular-nums">
                    <span>{homePercent}%</span>
                    <span>{100 - homePercent}%</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-slate-800">
                    <div
                      className={`h-full bg-[#13b98e] transition-all duration-300 ${homeBarClass}`}
                    />
                    <div
                      className={`h-full bg-pink-500 transition-all duration-300 ${rivalBarClass}`}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    onClose();
                    onSendSupportGift();
                  }}
                  className="mt-5 w-full py-3 px-4 rounded-xl bg-[#13b98e] hover:bg-[#10a37c] text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Send Gift to Boost Score</span>
                </button>

                {isRoomAdmin && onEndActiveBattle && (
                  <button
                    type="button"
                    disabled={isEnding}
                    onClick={async () => {
                      playSound('click');
                      setIsEnding(true);
                      try {
                        await onEndActiveBattle(activeBattle.id);
                        onClose();
                      } finally {
                        setIsEnding(false);
                      }
                    }}
                    className="mt-2.5 w-full py-2.5 px-4 rounded-xl bg-white/8 hover:bg-white/12 text-rose-300 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isEnding ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : null}
                    <span>End PK Battle</span>
                  </button>
                )}
              </>
            ) : outgoingRequest ? (
              /* ================= 2. OUTGOING BATTLE REQUEST PENDING ================= */
              <div className="flex flex-col items-center text-center pt-1">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300 mb-3">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </div>
                <span className="text-xs font-semibold text-amber-300">
                  Battle Request Sent · {formatPkDurationLabel(outgoingRequest.durationSec)}
                </span>
                <h3 className="text-lg font-bold text-white mt-1">
                  Waiting for Admin Acceptance
                </h3>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  Request sent to{' '}
                  <span className="text-white font-semibold">
                    {renderUnicodeText(outgoingRequest.targetRoomName)}
                  </span>{' '}
                  ({renderUnicodeText(outgoingRequest.targetAdminName)}). Battle timer will
                  start automatically once accepted.
                </p>

                <div className="w-full mt-4 p-3 rounded-2xl bg-[#19202b] border border-white/10 flex items-center justify-between gap-2 text-left">
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] text-slate-400">Challenger</div>
                    <div className="text-xs font-bold text-white truncate">
                      {renderUnicodeText(outgoingRequest.challengerRoomName)}
                    </div>
                  </div>
                  <CrossedSwordsIcon className="w-4 h-4 text-amber-300 shrink-0" />
                  <div className="min-w-0 flex-1 text-right">
                    <div className="text-[11px] text-slate-400">Target Room</div>
                    <div className="text-xs font-bold text-emerald-300 truncate">
                      {renderUnicodeText(outgoingRequest.targetRoomName)}
                    </div>
                  </div>
                </div>

                {isRoomAdmin && onCancelOutgoingRequest && (
                  <button
                    type="button"
                    disabled={isCancelling}
                    onClick={async () => {
                      playSound('click');
                      setIsCancelling(true);
                      try {
                        await onCancelOutgoingRequest(outgoingRequest.id);
                      } finally {
                        setIsCancelling(false);
                      }
                    }}
                    className="mt-5 w-full py-2.5 px-4 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-200 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isCancelling ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : null}
                    <span>Cancel Request</span>
                  </button>
                )}
              </div>
            ) : (
              /* ================= 3. CHALLENGE ANOTHER ROOM SETUP ================= */
              <div>
                <div className="flex flex-col items-start pr-8 mb-4">
                  <span className="text-xs font-semibold text-amber-300">
                    Cross-Room Challenge
                  </span>
                  <h3 className="text-lg font-bold text-white mt-0.5">
                    Start Room PK Battle
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Select battle time and challenge an active Room Admin.
                  </p>
                </div>

                {!isRoomAdmin ? (
                  <div className="p-4 rounded-2xl bg-[#19202b] border border-white/10 text-center text-xs text-slate-300">
                    Only the Room Admin can send a PK Battle request to another room.
                  </div>
                ) : (
                  <>
                    {/* Battle Time Selector: 15 Min / 30 Min / 1 Hour */}
                    <div className="mb-3.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 mb-2">
                        <Clock className="w-3.5 h-3.5 text-amber-300" />
                        <span>Select Battle Time</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-[#131822] border border-white/10">
                        {BATTLE_DURATION_OPTIONS.map((opt) => {
                          const isSelected = selectedDurationSec === opt.seconds;
                          return (
                            <button
                              key={opt.seconds}
                              type="button"
                              onClick={() => {
                                playSound('click');
                                setSelectedDurationSec(opt.seconds);
                              }}
                              className={`py-2 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                                isSelected
                                  ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-md'
                                  : 'text-slate-300 hover:text-white hover:bg-white/5'
                              }`}
                            >
                              {opt.shortLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Open to Battle Status Toggle + Auto-Match Button */}
                    {currentRoom && !isPrivateCoupleRoom(currentRoom) && onToggleOpenToBattle && (
                      <div className="mb-4 p-3 rounded-2xl bg-[#161d29] border border-white/10">
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white">
                              Open to Battle
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                              {isOpenToBattle
                                ? 'Your room is visible for instant PK auto-matching.'
                                : 'Turn on to auto-match with other open rooms.'}
                            </p>
                          </div>

                          <button
                            type="button"
                            role="switch"
                            aria-checked={isOpenToBattle}
                            aria-label="Toggle Open to Battle status"
                            disabled={isTogglingOpenToBattle || isFindingMatch}
                            onClick={async () => {
                              playSound('click');
                              setIsTogglingOpenToBattle(true);
                              try {
                                await onToggleOpenToBattle(!isOpenToBattle);
                              } finally {
                                setIsTogglingOpenToBattle(false);
                              }
                            }}
                            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
                              isOpenToBattle ? 'bg-[#13b98e]' : 'bg-slate-700'
                            }`}
                          >
                            <span
                              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                                isOpenToBattle ? 'translate-x-6' : 'translate-x-1'
                              }`}
                            />
                          </button>
                        </div>

                        {isOpenToBattle && onFindAutoMatch && (
                          <button
                            type="button"
                            disabled={
                              isFindingMatch ||
                              isTogglingOpenToBattle ||
                              Boolean(sendingRoomId)
                            }
                            onClick={async () => {
                              playSound('click');
                              setIsFindingMatch(true);
                              try {
                                const matched = await onFindAutoMatch(selectedDurationSec);
                                if (!matched) {
                                  void refreshCandidateRoomAdmins();
                                }
                              } finally {
                                setIsFindingMatch(false);
                              }
                            }}
                            className="mt-3 w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap"
                          >
                            {isFindingMatch ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                                <span>Searching Open Rooms...</span>
                              </>
                            ) : (
                              <>
                                <Search className="w-4 h-4 shrink-0" />
                                <span>Find Match</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    )}

                    {/* Rooms List Header + Live Refresh */}
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-slate-300">
                        Other Rooms ({sortedCandidateRooms.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          void refreshCandidateRoomAdmins();
                        }}
                        disabled={isCheckingRooms}
                        className="flex items-center gap-1 text-xs font-medium text-sky-300 hover:text-sky-200 cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${isCheckingRooms ? 'animate-spin' : ''}`}
                        />
                        <span>Refresh</span>
                      </button>
                    </div>

                    {/* Candidate Rooms List */}
                    <div className="max-h-52 overflow-y-auto space-y-2 pr-0.5">
                      {isCheckingRooms && Object.keys(roomStatuses).length === 0 ? (
                        <div className="py-8 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
                          <Loader2 className="w-5 h-5 animate-spin text-amber-300" />
                          <span>Checking online Room Admins...</span>
                        </div>
                      ) : sortedCandidateRooms.length === 0 ? (
                        <div className="py-6 px-3 rounded-2xl bg-[#19202b] border border-white/10 text-center text-xs text-slate-400">
                          No other public rooms available right now.
                        </div>
                      ) : (
                        sortedCandidateRooms.map((rm) => {
                          const status = roomStatuses[rm.id];
                          const isAdminOnline = Boolean(status?.isAdminOnline);
                          const isRoomOpen = Boolean(status?.openToBattle && isAdminOnline);
                          const displayAdminName =
                            status?.adminName || rm.adminName || 'Room Admin';
                          const displayPhoto =
                            status?.adminPhoto || rm.adminPhoto || '';
                          const showAvatarImg =
                            Boolean(displayPhoto) &&
                            !failedRoomAvatars[rm.id] &&
                            !displayPhoto.includes('initials') &&
                            !displayPhoto.includes('dicebear.com/7.x/initials');
                          const isSendingThis = sendingRoomId === rm.id;

                          return (
                            <div
                              key={rm.id}
                              className="flex items-center justify-between gap-2.5 p-2.5 rounded-2xl bg-[#19202b] border border-white/10"
                            >
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <div className="relative shrink-0">
                                  <div className="w-10 h-10 rounded-xl overflow-hidden bg-gradient-to-br from-indigo-600 to-slate-800 border border-white/20 flex items-center justify-center">
                                    {showAvatarImg ? (
                                      <img
                                        src={displayPhoto}
                                        alt={displayAdminName}
                                        referrerPolicy="no-referrer"
                                        onError={() =>
                                          setFailedRoomAvatars((prev) => ({
                                            ...prev,
                                            [rm.id]: true,
                                          }))
                                        }
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      <span className="text-xs font-extrabold text-white">
                                        {getSafeInitials(displayAdminName, 'R')}
                                      </span>
                                    )}
                                  </div>
                                  <span
                                    className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full ring-2 ring-[#19202b] ${
                                      isAdminOnline ? 'bg-emerald-400' : 'bg-slate-500'
                                    }`}
                                  />
                                </div>

                                <div className="min-w-0 flex-1">
                                  <div className="text-xs font-bold text-white truncate">
                                    {renderUnicodeText(rm.name)}
                                  </div>
                                  <div className="flex items-center gap-1.5 text-[11px] truncate mt-0.5">
                                    <span
                                      className={
                                        isRoomOpen
                                          ? 'text-amber-300 font-semibold'
                                          : isAdminOnline
                                            ? 'text-emerald-300 font-semibold'
                                            : 'text-slate-400'
                                      }
                                    >
                                      {isRoomOpen
                                        ? 'Open to Battle'
                                        : isAdminOnline
                                          ? 'Admin Online'
                                          : 'Admin Offline'}
                                    </span>
                                    <span aria-hidden="true" className="text-slate-500">
                                      ·
                                    </span>
                                    <span className="text-slate-300 truncate">
                                      {renderUnicodeText(displayAdminName)}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                disabled={
                                  !isAdminOnline ||
                                  Boolean(sendingRoomId) ||
                                  isFindingMatch ||
                                  !onSendBattleRequest
                                }
                                onClick={async () => {
                                  if (!isAdminOnline || !onSendBattleRequest) return;
                                  playSound('click');
                                  setSendingRoomId(rm.id);
                                  try {
                                    await onSendBattleRequest(rm, selectedDurationSec);
                                  } finally {
                                    setSendingRoomId(null);
                                  }
                                }}
                                className={`px-3 py-2 rounded-xl text-xs font-bold shrink-0 flex items-center gap-1.5 transition-all whitespace-nowrap ${
                                  isAdminOnline
                                    ? 'bg-[#13b98e] hover:bg-[#10a37c] text-slate-950 shadow-sm active:scale-95 cursor-pointer'
                                    : 'bg-white/5 text-slate-500 cursor-not-allowed'
                                }`}
                              >
                                {isSendingThis ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <CrossedSwordsIcon className="w-3.5 h-3.5" />
                                )}
                                <span>{isAdminOnline ? 'Battle' : 'Offline'}</span>
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

interface PKBattleIncomingModalProps {
  request: PkBattleSession | null;
  isProcessing?: boolean;
  onAccept: (battle: PkBattleSession) => Promise<void> | void;
  onDecline: (battleId: string) => Promise<void> | void;
}

export const PKBattleIncomingModal: React.FC<PKBattleIncomingModalProps> = ({
  request,
  isProcessing = false,
  onAccept,
  onDecline,
}) => {
  const [challengerImgErr, setChallengerImgErr] = useState(false);

  useEffect(() => {
    setChallengerImgErr(false);
  }, [request?.challengerAdminPhoto]);

  const photo = request?.challengerAdminPhoto || '';
  const showPhoto =
    Boolean(photo) &&
    !challengerImgErr &&
    !photo.includes('initials') &&
    !photo.includes('dicebear.com/7.x/initials');

  return (
    <AnimatePresence>
      {request && (
        <div className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 select-none">
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#232b3b] via-[#171d29] to-[#10141d] border border-amber-400/35 p-5 text-white shadow-2xl"
          >
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center text-amber-300 mb-3">
                <CrossedSwordsIcon className="w-6 h-6" />
              </div>

              <span className="text-xs font-semibold text-amber-300">
                Incoming PK Battle Request
              </span>
              <h3 className="text-lg font-bold text-white mt-0.5">
                {renderUnicodeText(request.challengerRoomName)}
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                Admin{' '}
                <span className="text-white font-semibold">
                  {renderUnicodeText(request.challengerAdminName)}
                </span>{' '}
                challenged your room!
              </p>

              {/* Challenger Card + Duration Info */}
              <div className="w-full mt-4 p-3.5 rounded-2xl bg-[#19202b] border border-white/10 flex items-center justify-between gap-3 text-left">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl border border-white/25 overflow-hidden bg-gradient-to-br from-sky-500 to-indigo-700 flex items-center justify-center shrink-0">
                    {showPhoto ? (
                      <img
                        src={photo}
                        alt={request.challengerAdminName}
                        referrerPolicy="no-referrer"
                        onError={() => setChallengerImgErr(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-sm font-extrabold text-white">
                        {getSafeInitials(request.challengerAdminName, 'C')}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      {renderUnicodeText(request.challengerAdminName)}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {renderUnicodeText(request.challengerRoomName)}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-[11px] text-slate-400">Battle Time</div>
                  <div className="text-xs font-extrabold text-amber-300">
                    {formatPkDurationLabel(request.durationSec)}
                  </div>
                </div>
              </div>

              {/* Decline / Accept Buttons */}
              <div className="w-full grid grid-cols-2 gap-2.5 mt-5">
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => {
                    playSound('click');
                    void onDecline(request.id);
                  }}
                  className="py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 font-bold text-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  Decline
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => {
                    playSound('click');
                    void onAccept(request);
                  }}
                  className="py-2.5 px-4 rounded-xl bg-[#13b98e] hover:bg-[#10a37c] text-slate-950 font-bold text-sm flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isProcessing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4 stroke-[2.6]" />
                  )}
                  <span>Accept</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

