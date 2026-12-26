import React, { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Mic, MicOff, Lock, LogOut, User as UserIcon, X, Sparkles, Clock, Loader2, Eye, EyeOff, Headphones } from 'lucide-react';
import { Chatroom, RoomCoHost, type Seat as SeatData, SeatRequest, User } from '../types';
import { AvatarWithFrame } from './AvatarWithFrame';
import { AdminCrownFrameOverlay } from './AdminCrownFrameOverlay';
import { CoHostCrownFrameOverlay } from './CoHostCrownFrameOverlay';
import { SpeakingVoiceBubbleRing } from './SpeakingVoiceBubbleRing';
import {
  isExpirableStoreFrameId,
  isFrameDisabled,
  resolveActiveEquippedFrameId,
} from '../lib/frameAssets';
import { getRoomLockState, isAppOfficialUser, isUserRoomOwner, renderUnicodeText } from '../lib/userUtils';
import { DisplayName } from './DisplayName';
import { OfficialGoldenFrameOverlay } from './RoleBadges';
import { playSound } from '../lib/sounds';
import { auth, checkAdminInRoom, isMockSeedUserId } from '../lib/firebase';
import { LiveReactionPayload, LiveAnimatedReactionOverlay } from './LiveAnimatedReactionOverlay';

interface RoomSeatsProps {
  seats: SeatData[];
  roomData?: Chatroom | null;
  currentUserId: string;
  adminId?: string;
  isRoomAdmin?: boolean;
  canModerateSeats?: boolean;
  coHosts?: RoomCoHost[];
  seatRequests?: SeatRequest[];
  liveSpeakingUserIds?: ReadonlySet<string>;
  activeMusicDjUid?: string | null;
  giftAnimationFor?: string | null;
  liveReaction?: LiveReactionPayload | null;
  onTakeSeat: (seatId: number) => void | Promise<void>;
  onLeaveSeat: (seatId: number) => void;
  onToggleMute: (seatId: number) => void;
  onToggleFrameEnabled?: (enable: boolean) => void;
  onSelectUser: (user: User) => void;
  onSelectSeatUser?: (user: User) => void;
  onCancelMySeatRequest?: () => void;
  onAdminOpenSeatRequests?: (seatNumber?: number) => void;
}

interface RenderSeatProps {
  seat: SeatData;
  index: number;
  currentUserId: string;
  isRoomLocked: boolean;
  isRequestSlot: boolean;
  shouldPulseRequestSlot: boolean;
  totalPendingRequests: number;
  hasMyPendingRequest: boolean;
  isAdminEmptyHostSeat: boolean;
  isClickable: boolean;
  isLiveSpeaking: boolean;
  isPlayingSong?: boolean;
  isGiftReceiver: boolean;
  isCoHostOccupant?: boolean;
  hasPendingSeatRequests: boolean;
  hasNewIncomingRequest: boolean;
  liveReaction?: LiveReactionPayload | null;
  nowMs: number;
  onSeatClick: (seatIndex: number, seatData: SeatData) => void;
  onToggleMute: (seatId: number) => void;
}

const GIFT_ORBIT_ANGLES = [
  'rotate-[0deg]',
  'rotate-[45deg]',
  'rotate-[90deg]',
  'rotate-[135deg]',
  'rotate-[180deg]',
  'rotate-[225deg]',
  'rotate-[270deg]',
  'rotate-[315deg]',
];

// Memoized Seat Component with stable seat.id key pattern
const RenderSeat = React.memo<RenderSeatProps>(({
  seat,
  index,
  currentUserId,
  isRoomLocked,
  isRequestSlot,
  shouldPulseRequestSlot,
  totalPendingRequests,
  hasMyPendingRequest,
  isAdminEmptyHostSeat,
  isClickable,
  isLiveSpeaking,
  isPlayingSong = false,
  isGiftReceiver,
  isCoHostOccupant = false,
  hasPendingSeatRequests = false,
  hasNewIncomingRequest = false,
  liveReaction,
  nowMs,
  onSeatClick,
  onToggleMute,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const isOccupied = seat.status === 'occupied' && Boolean(seat.user);
  const isSeatOne = seat.id === 1 || index === 0;
  const seatTransitionSpring = prefersReducedMotion
    ? { duration: 0.12 }
    : { type: 'spring' as const, stiffness: 420, damping: 26, mass: 0.78 };
  const seatExitTransition = prefersReducedMotion
    ? { duration: 0.12 }
    : { duration: 0.18, ease: [0.4, 0, 0.2, 1] as const };

  const isReacting = Boolean(
    isOccupied &&
      seat.user &&
      liveReaction &&
      (seat.user.id === liveReaction.userId ||
        seat.user.uid === liveReaction.userId ||
        seat.userId === liveReaction.userId ||
        (Array.isArray(liveReaction.altUserIds) &&
          liveReaction.altUserIds.some(
            (altId) =>
              altId === seat.user?.id ||
              altId === seat.user?.uid ||
              altId === seat.userId
          )))
  );

  const isSeat1StoreFrameDisabled = Boolean(
    isSeatOne && isOccupied && seat.user && isFrameDisabled(seat.user.equippedFrame)
  );
  const seat1ActiveStoreFrameId =
    isSeatOne && isOccupied && seat.user && !isSeat1StoreFrameDisabled
      ? resolveActiveEquippedFrameId(
          seat.user.equippedFrame,
          seat.user.ownedFrames,
          nowMs,
          seat.user.uid || seat.user.id || 'seat1'
        )
      : undefined;
  const hasSeat1CustomStoreFrame = Boolean(
    seat1ActiveStoreFrameId && isExpirableStoreFrameId(seat1ActiveStoreFrameId)
  );
  const isOfficialOccupant = Boolean(isOccupied && seat.user && isAppOfficialUser(seat.user));
  // Seat #1 displays Official Golden Frame for APP_OFFICIAL or Admin Crown frame for regular Room Admin unless a 24h Store frame is active
  const showSeat1AttachedCrown = isSeatOne && !hasSeat1CustomStoreFrame;

  return (
    <div
      style={{
        width: '100%',
        textAlign: 'center',
        overflow: 'visible',
        padding: '0 2px',
      }}
      className="flex flex-col items-center relative"
    >
      {/* Frame Wrapper (84x84 exact concentric container) */}
      <div
        data-seat-id={seat.id}
        data-seat-user-id={isOccupied && seat.user ? seat.user.id : undefined}
        onClick={isClickable ? () => onSeatClick(index, seat) : undefined}
        style={{
          position: 'relative',
          width: '84px',
          height: '84px',
          margin: '0 auto',
          flexShrink: 0,
        }}
        className={`transition-transform duration-150 ${
          isClickable ? 'cursor-pointer active:scale-95 pointer-events-auto' : 'cursor-default pointer-events-none'
        } ${
          isOccupied && isGiftReceiver ? 'gift-receiver-active' : ''
        }`}
      >
        {/* Official Golden Frame on Seat #1 for APP_OFFICIAL, or Admin Crystal Crown Frame for regular Room Admin */}
        {showSeat1AttachedCrown &&
          (isOfficialOccupant ? (
            <OfficialGoldenFrameOverlay fitBox />
          ) : (
            <AdminCrownFrameOverlay fitBox />
          ))}

        {/* Co-Host 2nd-Number Neon Crimson Crown Frame Overlay: Attached specifically when Admin promotes a user to Co-Host */}
        <AnimatePresence initial={false}>
          {!isSeatOne && isOccupied && isCoHostOccupant && (
            <motion.div
              key={`cohost-crown-${seat.id}`}
              initial={prefersReducedMotion ? { opacity: 0 } : { scale: 0.74, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0, transition: seatExitTransition }
                  : { scale: 0.74, opacity: 0, transition: seatExitTransition }
              }
              transition={seatTransitionSpring}
              style={{ zIndex: 2 }}
              className="absolute inset-0 pointer-events-none"
            >
              <CoHostCrownFrameOverlay fitBox />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Live Mic & Song Activity Radial Rainbow Voice Bubble around the audio seat circle */}
        <AnimatePresence>
          {isOccupied && ((!seat.isMuted && isLiveSpeaking) || isPlayingSong) && (
            <SpeakingVoiceBubbleRing key={`voice-ring-${seat.id}`} fitBox />
          )}
        </AnimatePresence>

        <AnimatePresence initial={false}>
          {isOccupied && seat.user ? (
            <motion.div
              key={`seat-occupied-${seat.user.id || seat.user.uid || seat.userId || seat.id}`}
              initial={prefersReducedMotion ? { opacity: 0 } : { scale: 0.68, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0, transition: seatExitTransition }
                  : { scale: 0.68, opacity: 0, transition: seatExitTransition }
              }
              transition={seatTransitionSpring}
              className="absolute inset-0 w-full h-full flex items-center justify-center"
            >
              {/* User Avatar - 60x60 centered inside 84x84 frame-wrapper */}
              <AvatarWithFrame
                user={seat.user}
                size="seat"
                hideFrame={
                  isSeatOne
                    ? !hasSeat1CustomStoreFrame
                    : isCoHostOccupant
                      ? true
                      : isFrameDisabled(seat.user.equippedFrame)
                }
              />

              {/* Golden Gift Receiver Circle & Rotating Dots around Receiver DP (contained within 84x84 wrapper) */}
              {isGiftReceiver && (
                <>
                  <div className="absolute inset-[10px] rounded-full border-2 border-yellow-400 animate-ping pointer-events-none z-[2]" />
                  <div className="absolute inset-[4px] rounded-full pointer-events-none z-[2]">
                    <div className="w-full h-full rounded-full border border-yellow-300/50 shadow-[0_0_20px_rgba(255,215,0,0.8)] animate-pulse" />
                    <div className="absolute inset-0 rounded-full animate-gift-dots-spin">
                      {GIFT_ORBIT_ANGLES.map((angleClass) => (
                        <div key={angleClass} className={`absolute inset-0 ${angleClass}`}>
                          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-2 h-2 bg-yellow-400 rounded-full shadow-[0_0_8px_rgba(255,215,0,0.95)]" />
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* Mic Status Indicator: centered directly over avatar & frame at zIndex 3 */}
              {seat.isMuted && (
                <div
                  style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    zIndex: 3,
                    pointerEvents: 'none',
                  }}
                  className="w-[60px] h-[60px] rounded-full bg-black/20 flex items-center justify-center text-white"
                  aria-label="Muted"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-[22px] h-[22px] text-white/95 drop-shadow-[0_2px_5px_rgba(0,0,0,0.85)]"
                    fill="none"
                    aria-hidden="true"
                  >
                    <rect x="9" y="2.5" width="6" height="10.5" rx="3" fill="currentColor" />
                    <path
                      d="M5.75 10.5v.75a6.25 6.25 0 0 0 12.5 0v-.75M12 17.5v3.25M9 20.75h6"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M4.5 4.5L19.5 19.5"
                      stroke="rgba(0,0,0,0.48)"
                      strokeWidth="3.8"
                      strokeLinecap="round"
                    />
                    <path
                      d="M4.5 4.5L19.5 19.5"
                      stroke="currentColor"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              )}
            </motion.div>
          ) : isRequestSlot ? (
            /* Dynamic Next-Seat Request Orb: 60x60 centered inside 84x84 frame-wrapper */
            <motion.div
              key={`seat-request-slot-${seat.id}`}
              initial={prefersReducedMotion ? { opacity: 0 } : { scale: 0.76, opacity: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0, transition: seatExitTransition }
                  : { scale: 0.76, opacity: 0, transition: seatExitTransition }
              }
              transition={seatTransitionSpring}
              style={{ zIndex: 1 }}
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
            >
              <motion.div
                animate={
                  !prefersReducedMotion && (hasPendingSeatRequests || hasNewIncomingRequest)
                    ? {
                        scale: [1, 1.055, 1],
                        boxShadow: [
                          '0 4px 16px rgba(251, 191, 36, 0.26), 0 0 0 0 rgba(251, 191, 36, 0.45)',
                          '0 4px 22px rgba(251, 191, 36, 0.55), 0 0 0 8px rgba(251, 191, 36, 0)',
                          '0 4px 16px rgba(251, 191, 36, 0.26), 0 0 0 0 rgba(251, 191, 36, 0)',
                        ],
                      }
                    : undefined
                }
                transition={
                  !prefersReducedMotion && (hasPendingSeatRequests || hasNewIncomingRequest)
                    ? {
                        scale: { type: 'tween', duration: 1.6, repeat: Infinity, ease: 'easeInOut' },
                        boxShadow: { type: 'tween', duration: 1.6, repeat: Infinity, ease: 'easeInOut' },
                      }
                    : undefined
                }
                className={`w-[60px] h-[60px] relative rounded-full flex items-center justify-center bg-gradient-to-b from-white via-[#F6F4FB] to-[#E4DDF3] ${
                  hasMyPendingRequest
                    ? 'ring-2 ring-amber-400 shadow-[0_6px_22px_rgba(251,191,36,0.48),inset_0_2px_3px_rgba(255,255,255,1),inset_0_-3px_6px_rgba(124,58,237,0.14)]'
                    : hasPendingSeatRequests || hasNewIncomingRequest
                      ? 'ring-2 ring-amber-400 shadow-[0_6px_22px_rgba(251,191,36,0.58),inset_0_2px_3px_rgba(255,255,255,1),inset_0_-3px_6px_rgba(124,58,237,0.14)] hover:brightness-105'
                      : 'ring-1 ring-white/95 shadow-[0_8px_22px_-4px_rgba(255,255,255,0.28),inset_0_2px_3px_rgba(255,255,255,1),inset_0_-3px_6px_rgba(124,58,237,0.14)] hover:brightness-105'
                }`}
              >
                {/* Subtle luminous halo when unseated & ready to request OR when a new user requests a seat */}
                {(hasPendingSeatRequests || hasNewIncomingRequest || (shouldPulseRequestSlot && !hasMyPendingRequest)) && (
                  <motion.span
                    aria-hidden="true"
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : {
                            scale: [1, 1.12, 1],
                            opacity: [0.5, 0.95, 0.5],
                          }
                    }
                    transition={{
                      duration: 1.6,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="absolute inset-0 rounded-full border border-amber-300/80 shadow-[0_0_14px_rgba(251,191,36,0.65)] pointer-events-none"
                  />
                )}

                {hasMyPendingRequest ? (
                  <Loader2
                    className="w-5 h-5 text-amber-600 animate-spin motion-reduce:animate-none"
                    aria-label="Seat request pending"
                  />
                ) : (
                  <>
                    <motion.span
                      animate={
                        !prefersReducedMotion && (hasPendingSeatRequests || hasNewIncomingRequest)
                          ? { scale: [1, 1.1, 1] }
                          : undefined
                      }
                      transition={{
                        duration: 1.6,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      className="text-[19px] font-semibold text-[#22252A] tabular-nums leading-none select-none"
                    >
                      {totalPendingRequests}
                    </motion.span>
                    {(shouldPulseRequestSlot || hasPendingSeatRequests || hasNewIncomingRequest) && (
                      <motion.span
                        aria-hidden="true"
                        animate={
                          !prefersReducedMotion && (hasPendingSeatRequests || hasNewIncomingRequest || shouldPulseRequestSlot)
                            ? {
                                scale: [1, 1.25, 1],
                                boxShadow: [
                                  '0 0 0 0 rgba(245, 158, 11, 0.6)',
                                  '0 0 0 6px rgba(245, 158, 11, 0)',
                                  '0 0 0 0 rgba(245, 158, 11, 0)',
                                ],
                              }
                            : undefined
                        }
                        transition={{
                          duration: 1.6,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        className="absolute -bottom-0.5 -right-0.5 w-4.5 h-4.5 rounded-full bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-500 border border-white flex items-center justify-center shadow-sm pointer-events-none"
                      >
                        <Mic className="w-2.5 h-2.5 text-white" />
                      </motion.span>
                    )}
                  </>
                )}
              </motion.div>
            </motion.div>
          ) : isSeatOne ? (
            <motion.div
              key="seat-one-empty"
              initial={prefersReducedMotion ? { opacity: 0 } : { scale: 0.78, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0, transition: seatExitTransition }
                  : { scale: 0.78, opacity: 0, transition: seatExitTransition }
              }
              transition={seatTransitionSpring}
              style={{ zIndex: 1 }}
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
            >
              <div className="w-[60px] h-[60px] relative rounded-full bg-gradient-to-b from-[#240d42]/92 to-[#120422]/96 border border-amber-300/45 shadow-[inset_0_1px_8px_rgba(251,191,36,0.22),0_6px_18px_rgba(0,0,0,0.48)] flex items-center justify-center">
                <span aria-hidden="true" className="absolute inset-[4px] rounded-full border border-amber-200/15 pointer-events-none" />
                {isAdminEmptyHostSeat ? (
                  <Mic className="w-4 h-4 relative z-10 text-amber-200/95" />
                ) : (
                  <Lock className="w-4 h-4 relative z-10 text-amber-300/75" />
                )}
              </div>
            </motion.div>
          ) : isRoomLocked ? (
            <motion.div
              key={`seat-locked-guest-${seat.id}`}
              initial={prefersReducedMotion ? { opacity: 0 } : { scale: 0.78, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0, transition: seatExitTransition }
                  : { scale: 0.78, opacity: 0, transition: seatExitTransition }
              }
              transition={seatTransitionSpring}
              style={{ zIndex: 1 }}
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
            >
              <div
                className="w-[60px] h-[60px] relative rounded-full bg-white/[0.035] backdrop-blur-[2px] border-[1.35px] border-dashed border-white/40 shadow-[inset_0_2px_10px_rgba(0,0,0,0.42),0_4px_14px_rgba(0,0,0,0.22)] flex items-center justify-center"
                aria-label="Audio seat locked while Admin is away"
              >
                <span aria-hidden="true" className="absolute inset-[4px] rounded-full border border-white/[0.07] pointer-events-none" />
                <Lock className="w-3.5 h-3.5 text-amber-200/55" />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={`seat-empty-open-${seat.id}`}
              initial={prefersReducedMotion ? { opacity: 0 } : { scale: 0.78, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0, transition: seatExitTransition }
                  : { scale: 0.78, opacity: 0, transition: seatExitTransition }
              }
              transition={seatTransitionSpring}
              style={{ zIndex: 1 }}
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
            >
              <div className="w-[60px] h-[60px] relative rounded-full bg-white/[0.04] backdrop-blur-[2px] border-[1.35px] border-dashed border-white/45 shadow-[inset_0_2px_10px_rgba(0,0,0,0.42),0_4px_14px_rgba(0,0,0,0.22)] flex items-center justify-center">
                <span aria-hidden="true" className="absolute inset-[4px] rounded-full border border-white/[0.08] pointer-events-none" />
                <Mic className="w-4 h-4 text-white/25" aria-hidden="true" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Live Audio Emoji Seat Reaction Overlay: placed directly inside outer seat circle above DP & frames */}
        {isReacting && liveReaction && (
          <LiveAnimatedReactionOverlay
            key={liveReaction.id}
            reaction={liveReaction}
            variant="seat"
          />
        )}
      </div>

      {/* Seat Details Below - Name when occupied, "Request"/"Pending" under dynamic Request slot, "Host Seat" under empty Seat #1 */}
      <AnimatePresence mode="wait" initial={false}>
        {isOccupied && seat.user ? (
          <motion.div
            key={`seat-name-${seat.user.id || seat.user.uid || seat.id}`}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.85, y: 3 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0, transition: { duration: 0.1 } }
                : { opacity: 0, scale: 0.85, y: 2, transition: { duration: 0.14 } }
            }
            transition={seatTransitionSpring}
            onClick={isClickable ? () => onSeatClick(index, seat) : undefined}
            className={`relative z-30 flex flex-col items-center w-full ${
              isClickable ? 'cursor-pointer' : ''
            }`}
          >
            <div
              className="text-white/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]"
              style={{
                width: '84px',
                margin: '2px auto 0',
                fontSize: '13px',
                textAlign: 'center',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                height: '24px',
                textShadow: '0 1px 3px rgba(0,0,0,0.9)',
              }}
            >
              <DisplayName
                name={seat.user.displayName}
                style={{
                  fontSize: '13px',
                  paddingTop: '0px',
                  paddingBottom: '0px',
                }}
              />
            </div>
          </motion.div>
        ) : isRequestSlot ? (
          <motion.div
            key={`seat-request-label-${seat.id}`}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.88, y: 3 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0, transition: { duration: 0.1 } }
                : { opacity: 0, scale: 0.88, y: 2, transition: { duration: 0.14 } }
            }
            transition={seatTransitionSpring}
            className="mt-[2px] h-[24px] relative z-30 flex flex-col items-center justify-center"
          >
            <span
              className={`text-[13px] leading-[1.8] tracking-[0.01em] drop-shadow-sm ${
                hasMyPendingRequest
                  ? 'font-semibold text-amber-300'
                  : hasPendingSeatRequests || hasNewIncomingRequest
                    ? 'font-semibold text-amber-300 animate-pulse'
                    : 'font-medium text-white/90'
              }`}
            >
              {hasMyPendingRequest ? 'Pending' : 'Request'}
            </span>
          </motion.div>
        ) : isSeatOne ? (
          <motion.div
            key="seat-host-label"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0, transition: { duration: 0.1 } }
                : { opacity: 0, scale: 0.88, transition: { duration: 0.14 } }
            }
            transition={seatTransitionSpring}
            onClick={isClickable ? () => onSeatClick(index, seat) : undefined}
            className={`mt-[2px] h-[24px] relative z-30 flex flex-col items-center justify-center ${
              isClickable ? 'cursor-pointer' : ''
            }`}
          >
            <span className="text-[13px] font-semibold tracking-[0.01em] text-amber-200/95 leading-[1.8] drop-shadow">
              {isRoomLocked && !isAdminEmptyHostSeat ? 'Host Away' : 'Host Seat'}
            </span>
          </motion.div>
        ) : (
          <div key={`seat-empty-label-${seat.id}`} className="mt-[2px] h-[24px]" />
        )}
      </AnimatePresence>
    </div>
  );
});
RenderSeat.displayName = 'RenderSeat';
export const Seat = RenderSeat;

export const RoomSeats: React.FC<RoomSeatsProps> = ({
  seats,
  roomData,
  currentUserId,
  adminId: adminIdProp,
  isRoomAdmin,
  canModerateSeats,
  coHosts = [],
  seatRequests = [],
  liveSpeakingUserIds,
  activeMusicDjUid = null,
  giftAnimationFor,
  liveReaction,
  onTakeSeat,
  onLeaveSeat,
  onToggleMute,
  onToggleFrameEnabled,
  onSelectUser,
  onSelectSeatUser,
  onCancelMySeatRequest,
  onAdminOpenSeatRequests,
}) => {
  const [ownSeatMenu, setOwnSeatMenu] = useState<SeatData | null>(null);
  const [pendingRequestMenuSeatId, setPendingRequestMenuSeatId] = useState<number | null>(null);
  const [isRequestSubmitting, setIsRequestSubmitting] = useState(false);
  const [seatLockAlert, setSeatLockAlert] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const seatLockAlertTimerRef = React.useRef<number | null>(null);
  const prevPendingRequestsCountRef = React.useRef<number>(seatRequests.length);
  const [hasNewIncomingRequest, setHasNewIncomingRequest] = useState(false);

  const coHostIdSet = React.useMemo(() => {
    const ids = new Set<string>();
    for (const ch of coHosts) {
      if (ch.uid) ids.add(ch.uid);
      if (ch.user?.uid) ids.add(ch.user.uid);
      if (ch.user?.id) ids.add(ch.user.id);
    }
    return ids;
  }, [coHosts]);

  React.useEffect(() => {
    const prevCount = prevPendingRequestsCountRef.current;
    prevPendingRequestsCountRef.current = seatRequests.length;
    if (seatRequests.length > prevCount) {
      setHasNewIncomingRequest(true);
      const timer = window.setTimeout(() => {
        setHasNewIncomingRequest(false);
      }, 7000);
      return () => window.clearTimeout(timer);
    }
  }, [seatRequests.length]);

  React.useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const showSeatLockAlert = (message: string) => {
    setSeatLockAlert(message);
    if (seatLockAlertTimerRef.current !== null) {
      window.clearTimeout(seatLockAlertTimerRef.current);
    }
    seatLockAlertTimerRef.current = window.setTimeout(() => {
      setSeatLockAlert(null);
      seatLockAlertTimerRef.current = null;
    }, 2600);
  };

  const resolvedCurrentUserId =
    auth.currentUser?.uid ||
    (currentUserId && !isMockSeedUserId(currentUserId) ? currentUserId : '') ||
    currentUserId ||
    ''; // jo app chala raha hai

  // Room ka data se Admin ka ID nikal + Check: Kya Admin abhi kisi bhi sit pe hai?
  const {
    adminId: resolvedAdminId,
    isRoomLocked,
  } = getRoomLockState(roomData, seats, adminIdProp);

  const isCurrentUserRoomAdmin =
    Boolean(isRoomAdmin) ||
    isUserRoomOwner(roomData, {
      id: currentUserId,
      uid: resolvedCurrentUserId,
      authUid: auth.currentUser?.uid,
    }) ||
    Boolean(resolvedCurrentUserId && resolvedAdminId && resolvedCurrentUserId === resolvedAdminId);

  const isModeratorForSeatRequests = Boolean(
    canModerateSeats ||
      isCurrentUserRoomAdmin ||
      (resolvedCurrentUserId && coHostIdSet.has(resolvedCurrentUserId)) ||
      (currentUserId && coHostIdSet.has(currentUserId))
  );

  const isCurrentUserAlreadySeated = seats.some((s) => {
    if (s.status !== 'occupied' || !s.user) return false;
    const occId = s.userId || s.user.uid || s.user.id || '';
    return (
      Boolean(resolvedCurrentUserId && (occId === resolvedCurrentUserId || s.user.uid === resolvedCurrentUserId || s.user.id === resolvedCurrentUserId)) ||
      Boolean(currentUserId && (occId === currentUserId || s.user.id === currentUserId))
    );
  });

  const myPendingRequest =
    seatRequests.find(
      (r) =>
        Boolean(resolvedCurrentUserId && r.requesterUid === resolvedCurrentUserId) ||
        Boolean(currentUserId && r.requesterUid === currentUserId)
    ) || null;

  React.useEffect(() => {
    if (isCurrentUserAlreadySeated) {
      setIsRequestSubmitting(false);
      setPendingRequestMenuSeatId(null);
    }
  }, [isCurrentUserAlreadySeated]);

  React.useEffect(() => {
    if (pendingRequestMenuSeatId !== null && (!myPendingRequest || isCurrentUserAlreadySeated)) {
      setPendingRequestMenuSeatId(null);
    }
  }, [myPendingRequest, pendingRequestMenuSeatId, isCurrentUserAlreadySeated]);

  React.useEffect(() => {
    return () => {
      if (seatLockAlertTimerRef.current !== null) {
        window.clearTimeout(seatLockAlertTimerRef.current);
      }
    };
  }, []);

  // Dynamic Request Slot: automatically targets the NEXT empty unlocked guest seat (2 -> 3 -> 4 -> 5 -> 6 -> 7 -> 8)
  const dynamicRequestSeat = seats.slice(0, 8).find((s, idx) => {
    const isAdminSlot = idx === 0 || s.id === 1;
    if (isAdminSlot || s.isLocked) return false;
    const occId = s.userId || s.user?.uid || s.user?.id || '';
    const occupied = s.status === 'occupied' && Boolean(occId);
    return !occupied;
  });
  const dynamicRequestSeatId = dynamicRequestSeat ? dynamicRequestSeat.id : null;

  const openSeatActionSheet = (_seatIndex: number, seatData: SeatData) => {
    const isOccupied = seatData.status === 'occupied' && Boolean(seatData.user);
    const occupantId = isOccupied
      ? seatData.userId || seatData.user?.uid || seatData.user?.id || ''
      : '';
    const isOwnSeat = Boolean(
      resolvedCurrentUserId &&
        occupantId &&
        (occupantId === resolvedCurrentUserId ||
          seatData.user?.uid === resolvedCurrentUserId ||
          seatData.user?.id === resolvedCurrentUserId ||
          seatData.user?.id === currentUserId)
    );

    if (isOccupied && seatData.user) {
      playSound('click');
      if (onSelectSeatUser || onSelectUser) {
        (onSelectSeatUser || onSelectUser)(seatData.user);
      } else if (isOwnSeat) {
        setOwnSeatMenu(seatData);
      }
      return;
    }

    // Empty seat handling:
    // 1. Room Admin tapping empty Seat 1 ALWAYS sits on Host Seat 1 to unlock the room
    if (isCurrentUserRoomAdmin && seatData.id === 1) {
      playSound('click');
      void onTakeSeat(1);
      return;
    }

    // 2. ONLY the current dynamic next-empty Request slot handles seat requests;
    //    clicking any other empty dashed seat does NOTHING at all.
    if (
      dynamicRequestSeatId === null ||
      seatData.id !== dynamicRequestSeatId ||
      seatData.isLocked
    ) {
      return;
    }

    if (isModeratorForSeatRequests) {
      playSound('click');
      onAdminOpenSeatRequests?.();
      return;
    }

    // Non-admin user already seated on another seat -> clicking Request does nothing
    if (isCurrentUserAlreadySeated) {
      return;
    }

    playSound('click');
    if (myPendingRequest) {
      setPendingRequestMenuSeatId(dynamicRequestSeatId);
      return;
    }
    if (isRequestSubmitting) {
      return;
    }

    setIsRequestSubmitting(true);
    void Promise.resolve(onTakeSeat(dynamicRequestSeatId)).finally(() => {
      setIsRequestSubmitting(false);
    });
  };

  const handleSeatClick = (seatIndex: number, seatData: SeatData) => {
    const targetUserId =
      seatData?.status === 'occupied'
        ? seatData?.userId || seatData?.user?.uid || seatData?.user?.id || null
        : null;
    const isCurrentUserAdmin = isCurrentUserRoomAdmin;
    const isAdminSeatIndex = seatIndex === 0 || seatData?.id === 1;
    const isDedicatedRequestSlot =
      !targetUserId &&
      dynamicRequestSeatId !== null &&
      seatData?.id === dynamicRequestSeatId &&
      (isModeratorForSeatRequests || !isCurrentUserAlreadySeated);

    // Dynamic Request slot is always interactive even when the Host/Admin is offline
    if (isDedicatedRequestSlot) {
      openSeatActionSheet(seatIndex, seatData);
      return;
    }

    // Non-admin visitors tapping Host Seat 1 or other empty locked seats when Admin is absent get a clear notice
    if (isRoomLocked && !isCurrentUserAdmin) {
      if (seatData?.id === 1 || !targetUserId) {
        showSeatLockAlert("Host is away — tap the Request button to send a seat request");
      }
      return;
    }

    // Clicking ANY empty dashed seat other than the dynamic Request slot (or Admin tapping empty Seat 1) does NOTHING at all
    if (!targetUserId && !isDedicatedRequestSlot && !(isCurrentUserAdmin && isAdminSeatIndex)) {
      return;
    }

    const isOwnOccupiedSeat = Boolean(
      targetUserId &&
        resolvedCurrentUserId &&
        (targetUserId === resolvedCurrentUserId ||
          seatData?.user?.uid === resolvedCurrentUserId ||
          seatData?.user?.id === resolvedCurrentUserId ||
          seatData?.user?.id === currentUserId)
    );

    if (
      isRoomLocked &&
      !isOwnOccupiedSeat &&
      !(isCurrentUserAdmin && isAdminSeatIndex)
    ) {
      return;
    }

    // If Room Admin taps Seat 1 when another stale/non-self user was somehow rendered there, reclaim Seat 1 directly
    if (isCurrentUserAdmin && isAdminSeatIndex && !isOwnOccupiedSeat) {
      playSound('click');
      void onTakeSeat(1);
      return;
    }

    // Fresh Firestore check for non-admin tapping another user's occupied seat (including Host Seat 1 or any guest seat)
    if (!isCurrentUserAdmin && !isOwnOccupiedSeat && targetUserId && roomData?.id) {
      void checkAdminInRoom(roomData.id, roomData)
        .then((adminStillInRoom) => {
          if (!adminStillInRoom) {
            showSeatLockAlert('Room locked, Host not available');
            return;
          }
          openSeatActionSheet(seatIndex, seatData);
        })
        .catch(() => {
          showSeatLockAlert('Room locked, Host not available');
        });
      return;
    }

    openSeatActionSheet(seatIndex, seatData);
  };

  // Keep ownSeatMenu data fresh if seats update (e.g., mute status toggles)
  const currentOwnSeat = ownSeatMenu
    ? seats.find((s) => s.id === ownSeatMenu.id) || ownSeatMenu
    : null;

  return (
    <div className="w-full max-w-[440px] mx-auto shrink-0 select-none relative z-10 overflow-visible">

      {/* In-App Seat Lock Alert (iframe-safe replacement for alert()) */}
      <AnimatePresence>
        {seatLockAlert && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            onClick={() => setSeatLockAlert(null)}
            className="fixed top-16 left-1/2 -translate-x-1/2 z-[90] w-[90%] max-w-xs px-4 py-3 rounded-2xl bg-[#1a0b2e]/95 border border-rose-500/60 shadow-2xl backdrop-blur-md flex items-center gap-2.5 text-white cursor-pointer"
            role="alert"
          >
            <Lock className="w-4 h-4 text-rose-400 shrink-0" />
            <span className="text-xs font-semibold leading-snug flex-1">
              {seatLockAlert}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Room Locked / Listener Mode Banner when Admin is not on any seat */}
      {isRoomLocked && (
        isCurrentUserRoomAdmin ? (
          <div
            onClick={() => {
              playSound('click');
              void onTakeSeat(1);
            }}
            className="relative z-10 mx-2 mt-2 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/45 flex items-center justify-center gap-2 text-amber-200 text-[11px] font-bold cursor-pointer active:scale-[0.99] transition-transform"
          >
            <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>Room Locked — Tap Seat 1 to sit & unlock room</span>
          </div>
        ) : (
          <div className="relative z-10 mx-2 mt-2 px-3 py-2 rounded-2xl bg-gradient-to-r from-[#1c0c36]/95 via-[#251044]/95 to-[#1c0c36]/95 border border-amber-400/30 shadow-[0_8px_24px_-12px_rgba(245,158,11,0.3)] flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-amber-400/15 border border-amber-300/35 flex items-center justify-center shrink-0">
              <Headphones className="w-4 h-4 text-amber-300" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-200 leading-tight">
                <span>Listener Mode · Admin Away</span>
              </div>
              <p className="text-[10px] text-purple-200/80 leading-snug mt-0.5 truncate">
                Tap Request to ask for a seat · Admin / Host can accept anytime
              </p>
            </div>
            <Lock className="w-3.5 h-3.5 text-amber-300/80 shrink-0" />
          </div>
        )
      )}

      {/* 8-Seat Grid (Above Fish Tank Layer) */}
      <div
        className="grid grid-cols-4 relative z-10"
        style={{ padding: '12px 8px', gap: '4px', overflow: 'visible' }}
      >
        {seats.slice(0, 8).map((seat, index) => {
          const occupantUid = seat.userId || seat.user?.uid || seat.user?.id || '';
          const isOccupiedSeat =
            seat.status === 'occupied' && Boolean(occupantUid);
          const isCurrentUserAdmin = isCurrentUserRoomAdmin;
          const isAdminSeatIndex = index === 0 || seat.id === 1;
          // Dynamic next-empty seat Request button: always available so users can request a seat even when Host is away
          const isRequestSlot =
            !isOccupiedSeat &&
            dynamicRequestSeatId !== null &&
            seat.id === dynamicRequestSeatId &&
            (isModeratorForSeatRequests || !isCurrentUserAlreadySeated);
          const isAdminEmptyHostSeat =
            !isOccupiedSeat && isCurrentUserAdmin && isAdminSeatIndex;
          const isOwnOccupiedSeat =
            isOccupiedSeat &&
            Boolean(
              resolvedCurrentUserId &&
                (occupantUid === resolvedCurrentUserId ||
                  seat.user?.uid === resolvedCurrentUserId ||
                  seat.user?.id === resolvedCurrentUserId ||
                  seat.user?.id === currentUserId)
            );

          // Seat clickability:
          // - Occupied seat: clickable for own seat controls, Admin reclaiming Seat 1, or unlocked visitor profile taps
          // - Empty seat: clickable for Request slot, Admin empty Seat 1, or locked-seat feedback tap
          const isClickable = isOccupiedSeat
            ? isOwnOccupiedSeat ||
              (isCurrentUserAdmin && isAdminSeatIndex) ||
              !isRoomLocked
            : isAdminEmptyHostSeat ||
              (isRequestSlot &&
                !seat.isLocked &&
                (isModeratorForSeatRequests || !isCurrentUserAlreadySeated)) ||
              (isRoomLocked && !isCurrentUserAdmin);

          const isMockOccupant =
            occupantUid.startsWith('user-') || occupantUid.startsWith('host-');
          const isLiveSpeaking = Boolean(
            isOccupiedSeat &&
              !seat.isMuted &&
              !isMockOccupant &&
              liveSpeakingUserIds &&
              (liveSpeakingUserIds.has(occupantUid) ||
                (seat.user?.uid ? liveSpeakingUserIds.has(seat.user.uid) : false) ||
                (seat.user?.id ? liveSpeakingUserIds.has(seat.user.id) : false))
          );
          const isPlayingSongOnSeat = Boolean(
            isOccupiedSeat &&
              !isMockOccupant &&
              activeMusicDjUid &&
              (occupantUid === activeMusicDjUid ||
                seat.user?.uid === activeMusicDjUid ||
                seat.user?.id === activeMusicDjUid ||
                (isOwnOccupiedSeat && activeMusicDjUid === (resolvedCurrentUserId || currentUserId)))
          );
          const isGiftReceiver = Boolean(
            isOccupiedSeat &&
              giftAnimationFor &&
              (seat.user?.id === giftAnimationFor ||
                seat.user?.uid === giftAnimationFor ||
                seat.userId === giftAnimationFor)
          );
          const isMyRequestPending =
            !isModeratorForSeatRequests &&
            !isCurrentUserAlreadySeated &&
            (Boolean(myPendingRequest) || isRequestSubmitting);
          const shouldPulseRequestSlot =
            isRequestSlot &&
            !seat.isLocked &&
            !isModeratorForSeatRequests &&
            !isCurrentUserAlreadySeated &&
            !isMyRequestPending;
          const isCoHostOccupant = Boolean(
            isOccupiedSeat &&
              !isAdminSeatIndex &&
              seat.user &&
              (coHostIdSet.has(occupantUid) ||
                (seat.user.uid ? coHostIdSet.has(seat.user.uid) : false) ||
                (seat.user.id ? coHostIdSet.has(seat.user.id) : false) ||
                seat.user.role === 'co-host')
          );
          return (
            <RenderSeat
              key={`seat-${seat.id}`}
              seat={seat}
              index={index}
              currentUserId={resolvedCurrentUserId || currentUserId}
              isRoomLocked={isRoomLocked}
              isRequestSlot={isRequestSlot}
              shouldPulseRequestSlot={shouldPulseRequestSlot}
              totalPendingRequests={seatRequests.length}
              hasMyPendingRequest={isMyRequestPending}
              isAdminEmptyHostSeat={isAdminEmptyHostSeat}
              isClickable={isClickable}
              isLiveSpeaking={isLiveSpeaking}
              isPlayingSong={isPlayingSongOnSeat}
              isGiftReceiver={isGiftReceiver}
              isCoHostOccupant={isCoHostOccupant}
              hasPendingSeatRequests={seatRequests.length > 0}
              hasNewIncomingRequest={hasNewIncomingRequest}
              liveReaction={liveReaction}
              nowMs={nowMs}
              onSeatClick={handleSeatClick}
              onToggleMute={onToggleMute}
            />
          );
        })}
      </div>

      {/* User's Own Seat Action Modal (Mute/Unmute, Leave Seat, View Profile) */}
      <AnimatePresence>
        {currentOwnSeat && currentOwnSeat.user && (
          <div
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4 select-none"
            onClick={() => setOwnSeatMenu(null)}
          >
            <motion.div
              initial={{ y: 50, opacity: 0, scale: 0.95 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 50, opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#210c3b] via-[#150527] to-[#0a0114] border border-purple-500/40 p-4 shadow-2xl flex flex-col space-y-3"
            >
              {/* Header */}
              <div className="flex items-center justify-between pb-2 border-b border-purple-500/20">
                <div className="flex items-center gap-2.5">
                  <div className="relative">
                    <AvatarWithFrame user={currentOwnSeat.user} size="sm" />
                    {((!currentOwnSeat.isMuted &&
                      (liveSpeakingUserIds?.has(currentUserId) ||
                        (currentOwnSeat.user.uid
                          ? liveSpeakingUserIds?.has(currentOwnSeat.user.uid)
                          : false) ||
                        liveSpeakingUserIds?.has(currentOwnSeat.user.id))) ||
                      Boolean(
                        activeMusicDjUid &&
                          (activeMusicDjUid === currentUserId ||
                            activeMusicDjUid === currentOwnSeat.user.uid ||
                            activeMusicDjUid === currentOwnSeat.user.id)
                      )) && (
                      <span className="absolute -inset-0.5 rounded-full border border-cyan-400 animate-ping" />
                    )}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                      <span>Seat #{currentOwnSeat.id} Controls</span>
                      <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
                    </h4>
                    <span className="text-[10px] text-purple-300/80">
                      <DisplayName name={currentOwnSeat.user.displayName} /> (You are on this seat)
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    playSound('click');
                    setOwnSeatMenu(null);
                  }}
                  className="p-1 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Status Pill */}
              <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-black/40 border border-purple-500/20">
                <span className="text-xs text-purple-300/80">Microphone Status:</span>
                <span
                  className={`text-xs font-bold font-mono px-2 py-0.5 rounded-full ${
                    currentOwnSeat.isMuted
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  }`}
                >
                  {currentOwnSeat.isMuted
                    ? '🔴 Muted'
                    : liveSpeakingUserIds?.has(currentUserId)
                      ? '🔊 Speaking Live...'
                      : '🟢 Mic On (Ready)'}
                </span>
              </div>

              {/* User's Choice: Avatar Frame Enable / Disable Toggle */}
              {onToggleFrameEnabled && (() => {
                const isOwnFrameOff = isFrameDisabled(currentOwnSeat.user?.equippedFrame);
                const isOwnSeatOne = currentOwnSeat.id === 1;
                const ownSeatActiveStoreFrameId =
                  !isOwnFrameOff && currentOwnSeat.user
                    ? resolveActiveEquippedFrameId(
                        currentOwnSeat.user.equippedFrame,
                        currentOwnSeat.user.ownedFrames,
                        nowMs,
                        currentOwnSeat.user.uid || currentOwnSeat.user.id || 'self'
                      )
                    : undefined;
                const hasOwnActiveStoreFrame = Boolean(
                  ownSeatActiveStoreFrameId && isExpirableStoreFrameId(ownSeatActiveStoreFrameId)
                );
                return (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-black/40 border border-purple-500/25">
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-white block">
                        {isOwnSeatOne ? 'Store Frame (Seat #1)' : 'Avatar Frame'}
                      </span>
                      <span className="text-[10px] text-purple-300/75 block truncate">
                        {isOwnSeatOne
                          ? isOwnFrameOff || !hasOwnActiveStoreFrame
                            ? 'Seat #1 Attached Crown showing'
                            : '24h Store frame active on Seat #1'
                          : isOwnFrameOff
                            ? 'Disabled (No frame shown)'
                            : 'Enabled (Showing your frame)'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-white/5 border border-white/10 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          onToggleFrameEnabled(true);
                        }}
                        className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                          !isOwnFrameOff
                            ? 'bg-emerald-500 text-black shadow-sm'
                            : 'text-purple-200 hover:text-white'
                        }`}
                      >
                        <Eye className="w-3 h-3" />
                        <span>Enable</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          onToggleFrameEnabled(false);
                        }}
                        className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                          isOwnFrameOff
                            ? 'bg-rose-500 text-white shadow-sm'
                            : 'text-purple-200 hover:text-white'
                        }`}
                      >
                        <EyeOff className="w-3 h-3" />
                        <span>Disable</span>
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* 1. Mute / Unmute Mic Button */}
              <button
                onClick={() => {
                  playSound('click');
                  onToggleMute(currentOwnSeat.id);
                  setOwnSeatMenu(null);
                }}
                className={`w-full py-3 px-4 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 shadow-lg active:scale-98 transition-all cursor-pointer ${
                  currentOwnSeat.isMuted
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white border border-emerald-400/50 shadow-emerald-500/20'
                    : 'bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white border border-rose-400/50 shadow-rose-500/20'
                }`}
              >
                {currentOwnSeat.isMuted ? (
                  <>
                    <Mic className="w-4 h-4 text-white animate-pulse" />
                    <span>Unmute My Microphone</span>
                  </>
                ) : (
                  <>
                    <MicOff className="w-4 h-4 text-white" />
                    <span>Mute My Microphone</span>
                  </>
                )}
              </button>

              {/* 2. Leave Seat (Level Sit) Button */}
              <button
                onClick={() => {
                  playSound('leave');
                  onLeaveSeat(currentOwnSeat.id);
                  setOwnSeatMenu(null);
                }}
                className="w-full py-2.5 px-4 rounded-2xl bg-black/40 hover:bg-rose-950/40 border border-rose-500/30 text-rose-300 hover:text-rose-200 font-bold text-xs flex items-center justify-center gap-2 active:scale-98 transition-all cursor-pointer shadow"
              >
                <LogOut className="w-4 h-4" />
                <span>Leave Audio Seat #{currentOwnSeat.id}</span>
              </button>

              {/* 3. View My Profile & Settings Button */}
              <button
                onClick={() => {
                  playSound('click');
                  const targetUser = currentOwnSeat.user;
                  setOwnSeatMenu(null);
                  if (targetUser) {
                    onSelectUser(targetUser);
                  }
                }}
                className="w-full py-2.5 px-4 rounded-2xl bg-purple-950/50 hover:bg-purple-900/60 border border-purple-500/30 text-purple-200 hover:text-white font-bold text-xs flex items-center justify-center gap-2 active:scale-98 transition-all cursor-pointer shadow"
              >
                <UserIcon className="w-4 h-4 text-purple-300" />
                <span>View & Edit My Profile</span>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Member's Pending Seat Request Sheet (Cancel Request) */}
      <AnimatePresence>
        {pendingRequestMenuSeatId !== null && myPendingRequest && (
          <div
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4 select-none"
            onClick={() => setPendingRequestMenuSeatId(null)}
          >
            <motion.div
              initial={{ y: 50, opacity: 0, scale: 0.95 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 50, opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#210c3b] via-[#150527] to-[#0a0114] border border-amber-400/40 p-4 shadow-2xl flex flex-col space-y-3"
            >
              <div className="flex items-center justify-between pb-2 border-b border-purple-500/20">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300">
                    <Clock className="w-5 h-5 animate-pulse" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">
                      Audio Seat Requested
                    </h4>
                    <span className="text-[11px] text-purple-300/80">
                      Waiting for Admin / Host to accept your request
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setPendingRequestMenuSeatId(null);
                  }}
                  className="p-1 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  playSound('leave');
                  setPendingRequestMenuSeatId(null);
                  onCancelMySeatRequest?.();
                }}
                className="w-full py-2.5 px-4 rounded-2xl bg-rose-600/25 hover:bg-rose-600/40 border border-rose-500/40 text-rose-200 font-bold text-xs flex items-center justify-center gap-2 active:scale-98 transition-all cursor-pointer shadow"
              >
                <X className="w-4 h-4" />
                <span>Cancel Seat Request</span>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

