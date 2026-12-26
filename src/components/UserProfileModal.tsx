import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Armchair,
  Ban,
  Check,
  Crown,
  Flag,
  Mic,
  Shield,
  ShieldCheck,
  UserMinus,
  X,
} from 'lucide-react';
import {
  Chatroom,
  RoomBlockedUser,
  RoomCoHost,
  SeatRequest,
  User as UserType,
} from '../types';
import { SocialProfileView } from './SocialProfileView';
import { isSameUserIdentity } from '../lib/userUtils';
import { auth, fetchUserProfileFromFirestore } from '../lib/firebase';
import { playSound } from '../lib/sounds';

interface UserProfileModalProps {
  user: UserType | null;
  currentUser: UserType;
  activeRoom?: Chatroom | null;
  isRoomAdmin?: boolean;
  isCoHostModerator?: boolean;
  coHosts?: RoomCoHost[];
  blockedUsers?: RoomBlockedUser[];
  seatRequests?: SeatRequest[];
  processingUid?: string | null;
  onClose: () => void;
  onSendDM: (targetUser: UserType) => void;
  onOpenGiftMenu?: () => void;
  onToggleFollow?: (userId: string) => void;
  isFollowing?: boolean;
  isDmBlocked?: boolean;
  onToggleDmBlock?: (
    targetUser: UserType,
    currentlyBlocked: boolean
  ) => void | Promise<void>;
  onOpenSettings?: (tab?: 'edit' | 'dp' | 'privacy' | 'account') => void;
  onUpdateUser?: (updated: Partial<UserType>) => void;
  onSelectUser?: (targetUser: UserType) => void;
  onNotify?: (message: string) => void;
  onGiveSeat?: (targetUser: UserType, preferredSeatNumber?: number) => void | Promise<void>;
  onRemoveFromSeat?: (targetUser: UserType) => void | Promise<void>;
  onAcceptSeatRequest?: (req: SeatRequest) => void | Promise<void>;
  onDeclineSeatRequest?: (req: SeatRequest) => void | Promise<void>;
  onToggleCoHost?: (targetUser: UserType, makeCoHost: boolean) => void | Promise<void>;
  onBlockUser?: (targetUser: UserType, reason?: string) => void | Promise<void>;
  onUnblockUser?: (targetUid: string) => void | Promise<void>;
  onReportUser?: (targetUser: UserType, reason?: string) => void | Promise<void>;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  user,
  currentUser,
  activeRoom = null,
  isRoomAdmin = false,
  isCoHostModerator = false,
  coHosts = [],
  blockedUsers = [],
  seatRequests = [],
  processingUid = null,
  onClose,
  onSendDM,
  onOpenGiftMenu,
  onToggleFollow,
  isFollowing = false,
  isDmBlocked = false,
  onToggleDmBlock,
  onOpenSettings,
  onUpdateUser,
  onSelectUser,
  onNotify,
  onGiveSeat,
  onRemoveFromSeat,
  onAcceptSeatRequest,
  onDeclineSeatRequest,
  onToggleCoHost,
  onBlockUser,
  onUnblockUser,
  onReportUser,
}) => {
  const [remoteProfile, setRemoteProfile] = useState<Partial<UserType> | null>(
    null
  );
  const [localBusy, setLocalBusy] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    setRemoteProfile(null);
    const targetId = user?.uid || user?.id;
    if (targetId && targetId !== currentUser.id) {
      void fetchUserProfileFromFirestore(targetId)
        .then((prof) => {
          if (active && prof) {
            setRemoteProfile(prof);
          }
        })
        .catch(() => {
          // Fallback to inline user object if unreachable
        });
    }
    return () => {
      active = false;
    };
  }, [user?.id, user?.uid, currentUser.id]);

  const targetUid = user ? user.uid || user.id : '';

  const emptyGuestSeats = useMemo(() => {
    if (!activeRoom) return [];
    return activeRoom.seats
      .slice(0, 8)
      .filter((s) => s.id >= 2 && s.id <= 8 && s.status !== 'occupied' && !s.isLocked)
      .map((s) => s.id);
  }, [activeRoom]);

  if (!user) return null;

  const isSelf = isSameUserIdentity(user, currentUser, auth.currentUser?.uid);
  const effectiveUser: UserType = isSelf
    ? currentUser
    : remoteProfile
      ? { ...user, ...remoteProfile }
      : user;

  // Check if the viewer clicking this profile is Room Admin / Host / Co-Host
  const canOpenAdminSheet = Boolean(
    activeRoom && !isSelf && (isRoomAdmin || isCoHostModerator)
  );

  const roomAdminId =
    activeRoom?.adminId ||
    activeRoom?.hostId ||
    activeRoom?.createdBy ||
    activeRoom?.hostUid ||
    activeRoom?.ownerId;
  const isTargetRoomOwner = Boolean(
    roomAdminId &&
      (targetUid === roomAdminId ||
        effectiveUser.uid === roomAdminId ||
        effectiveUser.id === roomAdminId)
  );
  const isTargetCoHost = coHosts.some((c) => c.uid === targetUid);
  const isTargetBlocked = blockedUsers.some((b) => b.uid === targetUid);
  const pendingSeatReq = seatRequests.find((r) => r.requesterUid === targetUid);
  const occupiedSeat = activeRoom?.seats.find(
    (s) =>
      s.status === 'occupied' &&
      (s.user?.uid === targetUid ||
        s.user?.id === targetUid ||
        s.userId === targetUid)
  );

  const isActionBusy = localBusy || processingUid === targetUid;
  const canBlockTarget = Boolean(
    canOpenAdminSheet &&
      !isTargetRoomOwner &&
      (isRoomAdmin || !isTargetCoHost)
  );

  const runModAction = async (fn?: () => void | Promise<void>) => {
    if (!fn || isActionBusy) return;
    setLocalBusy(true);
    try {
      await fn();
    } finally {
      setLocalBusy(false);
    }
  };

  return (
    <AnimatePresence>
      <div
        onClick={onClose}
        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 select-none"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 18 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-sm max-h-[88vh] overflow-y-auto rounded-3xl bg-black border-2 border-[#c21875]/60 shadow-[0_12px_40px_rgba(194,24,117,0.3)] relative"
        >
          {/* Admin Sheet: Shown ONLY when clicked by Room Admin / Co-Host on another user */}
          {canOpenAdminSheet && (
            <div className="px-3.5 py-2.5 bg-[#111118] border-b border-white/15 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-amber-300">
                  <Crown className="w-3.5 h-3.5" />
                  <span>{isRoomAdmin ? 'Admin Controls' : 'Co-Host Controls'}</span>
                </div>
                <div className="flex items-center gap-1 flex-wrap">
                  {isTargetRoomOwner && (
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/35">
                      Room Host
                    </span>
                  )}
                  {!isTargetRoomOwner && isTargetCoHost && (
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-indigo-500/25 text-indigo-300 border border-indigo-400/35">
                      Co-Host
                    </span>
                  )}
                  {occupiedSeat && (
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-cyan-500/20 text-cyan-200 border border-cyan-400/30 inline-flex items-center gap-0.5 font-mono">
                      <Mic className="w-2.5 h-2.5" />
                      Seat #{occupiedSeat.id}
                    </span>
                  )}
                  {isTargetBlocked && (
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-500/25 text-rose-300 border border-rose-400/40">
                      Blocked
                    </span>
                  )}
                </div>
              </div>

              {!isTargetRoomOwner && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {/* Admin Sit Option / Remove from Seat */}
                  {occupiedSeat && occupiedSeat.id >= 2 ? (
                    onRemoveFromSeat && (
                      <button
                        type="button"
                        disabled={isActionBusy}
                        onClick={() => {
                          playSound('click');
                          void runModAction(() => onRemoveFromSeat(effectiveUser));
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <UserMinus className="w-3.5 h-3.5" />
                        <span>Remove Seat #{occupiedSeat.id}</span>
                      </button>
                    )
                  ) : pendingSeatReq ? (
                    <>
                      {onAcceptSeatRequest && (
                        <button
                          type="button"
                          disabled={isActionBusy}
                          onClick={() => {
                            playSound('click');
                            void runModAction(() => onAcceptSeatRequest(pendingSeatReq));
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Accept Seat Request</span>
                        </button>
                      )}
                      {onDeclineSeatRequest && (
                        <button
                          type="button"
                          disabled={isActionBusy}
                          onClick={() => {
                            playSound('click');
                            void runModAction(() => onDeclineSeatRequest(pendingSeatReq));
                          }}
                          className="px-2 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-zinc-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Decline</span>
                        </button>
                      )}
                    </>
                  ) : (
                    onGiveSeat && (
                      <button
                        type="button"
                        disabled={isActionBusy || emptyGuestSeats.length === 0}
                        onClick={() => {
                          playSound('click');
                          void runModAction(() => onGiveSeat(effectiveUser));
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                      >
                        <Armchair className="w-3.5 h-3.5" />
                        <span>
                          {emptyGuestSeats.length > 0
                            ? `Sit on Seat #${emptyGuestSeats[0]}`
                            : 'All Seats Full'}
                        </span>
                      </button>
                    )
                  )}

                  {/* Co-Host Promotion / Removal (Room Admin Only) */}
                  {isRoomAdmin && onToggleCoHost && (
                    <button
                      type="button"
                      disabled={isActionBusy}
                      onClick={() => {
                        playSound('click');
                        void runModAction(() =>
                          onToggleCoHost(effectiveUser, !isTargetCoHost)
                        );
                      }}
                      className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 ${
                        isTargetCoHost
                          ? 'bg-amber-500/20 border-amber-400/40 text-amber-200 hover:bg-amber-500/30'
                          : 'bg-indigo-500/25 border-indigo-400/45 text-indigo-200 hover:bg-indigo-500/35'
                      }`}
                    >
                      <Shield className="w-3.5 h-3.5" />
                      <span>{isTargetCoHost ? 'Remove Co-Host' : 'Make Co-Host'}</span>
                    </button>
                  )}

                  {/* Block / Unblock User */}
                  {canBlockTarget &&
                    (isTargetBlocked ? (
                      onUnblockUser && (
                        <button
                          type="button"
                          disabled={isActionBusy}
                          onClick={() => {
                            playSound('click');
                            void runModAction(() => onUnblockUser(targetUid));
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-400/45 text-emerald-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Unblock</span>
                        </button>
                      )
                    ) : (
                      onBlockUser && (
                        <button
                          type="button"
                          disabled={isActionBusy}
                          onClick={() => {
                            playSound('click');
                            void runModAction(async () => {
                              await onBlockUser(effectiveUser);
                              onClose();
                            });
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-rose-400 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Block</span>
                        </button>
                      )
                    ))}
                </div>
              )}

              {/* Direct Seat #2..8 quick pills for Admin Sit */}
              {!isTargetRoomOwner &&
                !occupiedSeat &&
                onGiveSeat &&
                emptyGuestSeats.length > 1 && (
                  <div className="flex items-center gap-1 flex-wrap pt-0.5">
                    <span className="text-[10px] text-zinc-400 mr-1">Seat:</span>
                    {emptyGuestSeats.map((seatNum) => (
                      <button
                        key={seatNum}
                        type="button"
                        disabled={isActionBusy}
                        onClick={() => {
                          playSound('click');
                          void runModAction(() => onGiveSeat(effectiveUser, seatNum));
                        }}
                        className="px-2 py-0.5 rounded-md bg-white/8 hover:bg-emerald-500/30 border border-white/15 text-[10px] font-bold text-emerald-200 cursor-pointer disabled:opacity-50"
                      >
                        #{seatNum}
                      </button>
                    ))}
                  </div>
                )}
            </div>
          )}

          {/* Normal Profile Sheet (also shown below Admin Controls for Admins; standalone for normal users) */}
          <SocialProfileView
            currentUser={currentUser}
            profileUser={effectiveUser}
            authUid={auth.currentUser?.uid || null}
            isOwnProfile={isSelf}
            isFollowing={isFollowing}
            isDmBlocked={isDmBlocked}
            layout="modal"
            onCloseModal={onClose}
            onSendDM={onSendDM}
            onOpenGiftMenu={onOpenGiftMenu}
            onToggleFollow={onToggleFollow}
            onToggleDmBlock={onToggleDmBlock}
            onOpenSettings={onOpenSettings}
            onUpdateUser={onUpdateUser}
            onSelectUser={onSelectUser}
            onNotify={onNotify}
          />

          {/* Subtle Report button for Normal Users viewing another non-admin user inside a room */}
          {activeRoom && !isSelf && !canOpenAdminSheet && !isTargetRoomOwner && onReportUser && (
            <div className="px-4 pb-3 pt-1 flex justify-end bg-black">
              <button
                type="button"
                disabled={isActionBusy}
                onClick={() => {
                  playSound('click');
                  void runModAction(() =>
                    onReportUser(effectiveUser, 'Reported from user profile')
                  );
                }}
                className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Flag className="w-3 h-3" />
                <span>Report User</span>
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

