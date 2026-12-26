import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Armchair,
  ArrowLeft,
  Ban,
  Check,
  Crown,
  Flag,
  Gift,
  Heart,
  MessageSquare,
  Mic,
  Plus,
  Shield,
  ShieldAlert,
  UserMinus,
  X,
} from 'lucide-react';
import {
  Chatroom,
  Message,
  RoomBlockedUser,
  RoomCoHost,
  RoomUserReport,
  SeatRequest,
  User,
} from '../types';
import { AvatarWithFrame } from './AvatarWithFrame';
import { auth, LIVE_ROOM_STALE_MS, isMockSeedUserId } from '../lib/firebase';
import {
  getUserDisplayId,
  isAppOfficialUser,
  isPrivateCoupleRoom,
  isSameUserIdentity,
  renderUnicodeText,
} from '../lib/userUtils';
import { OfficialBatchBadge, SmallAdminBadge } from './RoleBadges';
import { DisplayName } from './DisplayName';
import { playSound } from '../lib/sounds';

export type RoomUsersTab = 'online' | 'co-host' | 'reported' | 'blocked';

interface LiveOnlineUsersModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: Chatroom;
  currentUser: User;
  messages?: Message[];
  isRoomAdmin?: boolean;
  isCoHostModerator?: boolean;
  coHosts?: RoomCoHost[];
  reports?: RoomUserReport[];
  blockedUsers?: RoomBlockedUser[];
  seatRequests?: SeatRequest[];
  processingUid?: string | null;
  onSelectUser: (user: User) => void;
  onSendDM: (targetUser: User) => void;
  onOpenGiftMenu?: (targetUser?: User) => void;
  onToggleFollow: (userId: string) => void;
  onGiveSeat?: (targetUser: User, preferredSeatNumber?: number) => void | Promise<void>;
  onRemoveFromSeat?: (targetUser: User) => void | Promise<void>;
  onAcceptSeatRequest?: (req: SeatRequest) => void | Promise<void>;
  onDeclineSeatRequest?: (req: SeatRequest) => void | Promise<void>;
  onToggleCoHost?: (targetUser: User, makeCoHost: boolean) => void | Promise<void>;
  onBlockUser?: (targetUser: User, reason?: string) => void | Promise<void>;
  onUnblockUser?: (targetUid: string) => void | Promise<void>;
  onReportUser?: (targetUser: User, reason?: string) => void | Promise<void>;
  onDismissReport?: (reportId: string) => void | Promise<void>;
}

function extractRecentTimestampFromMessageId(msgId: string): number {
  const matches = msgId.match(/17\d{11}/g);
  if (!matches || matches.length === 0) return 0;
  const parsed = Number(matches[matches.length - 1]);
  return Number.isFinite(parsed) ? parsed : 0;
}

function buildHandleSlug(u: User, fallbackId: string): string {
  const numeric = getUserDisplayId(u);
  if (numeric && numeric !== '000000') {
    return `@${numeric}`;
  }
  const cleanName = (u.displayName || '')
    .normalize('NFKD')
    .replace(/[^\w]/g, '')
    .toLowerCase()
    .slice(0, 14);
  return `@${cleanName || fallbackId.slice(0, 10)}`;
}

export const LiveOnlineUsersModal: React.FC<LiveOnlineUsersModalProps> = ({
  isOpen,
  onClose,
  room,
  currentUser,
  messages = [],
  isRoomAdmin = false,
  isCoHostModerator = false,
  coHosts = [],
  reports = [],
  blockedUsers = [],
  seatRequests = [],
  processingUid = null,
  onSelectUser,
  onSendDM,
  onOpenGiftMenu,
  onToggleFollow,
  onGiveSeat,
  onRemoveFromSeat,
  onAcceptSeatRequest,
  onDeclineSeatRequest,
  onToggleCoHost,
  onBlockUser,
  onUnblockUser,
  onReportUser,
  onDismissReport,
}) => {
  const [activeTab, setActiveTab] = useState<RoomUsersTab>('online');
  const [expandedActionUid, setExpandedActionUid] = useState<string | null>(null);
  const [busyUid, setBusyUid] = useState<string | null>(null);

  const currentUserId =
    auth.currentUser?.uid || currentUser.uid || currentUser.id;
  const adminId =
    room?.adminId ||
    room?.hostId ||
    room?.createdBy ||
    room?.hostUid ||
    room?.ownerId;

  const canModerate = Boolean(isRoomAdmin || isCoHostModerator);

  const blockedSet = useMemo(
    () => new Set(blockedUsers.map((b) => b.uid)),
    [blockedUsers]
  );
  const coHostSet = useMemo(
    () => new Set(coHosts.map((c) => c.uid)),
    [coHosts]
  );

  const seatRequestByUid = useMemo(() => {
    const map = new Map<string, SeatRequest>();
    for (const req of seatRequests) {
      map.set(req.requesterUid, req);
    }
    return map;
  }, [seatRequests]);

  const emptyGuestSeats = useMemo(() => {
    return room.seats
      .slice(0, 8)
      .filter((s) => s.id >= 2 && s.id <= 8 && s.status !== 'occupied' && !s.isLocked)
      .map((s) => s.id);
  }, [room.seats]);

  const allUsers = useMemo(() => {
    const nowMs = Date.now();
    const memberMap = new Map<string, User>();

    const registerMember = (candidate?: User | null) => {
      if (!candidate) return;
      const key = candidate.uid || candidate.id;
      if (!key || isMockSeedUserId(key) || blockedSet.has(key)) return;
      if (key === currentUserId) {
        memberMap.set(key, { ...candidate, ...currentUser });
        return;
      }
      const existing = memberMap.get(key);
      if (!existing) {
        memberMap.set(key, candidate);
      } else {
        memberMap.set(key, {
          ...existing,
          ...candidate,
          numericId: candidate.numericId || existing.numericId,
          avatar: candidate.avatar || existing.avatar,
        });
      }
    };

    registerMember(currentUser);

    for (const seat of room.seats) {
      if (seat.status === 'occupied' && seat.user) {
        registerMember(seat.user);
      }
    }

    for (const onlineUser of room.onlineUsers || []) {
      registerMember(onlineUser);
    }

    for (const req of seatRequests) {
      registerMember(req.user);
    }

    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      const msgTs = extractRecentTimestampFromMessageId(m.id);
      if (msgTs > 0 && nowMs - msgTs <= LIVE_ROOM_STALE_MS) {
        registerMember(m.user);
      }
    }

    return Array.from(memberMap.values());
  }, [
    blockedSet,
    currentUser,
    currentUserId,
    messages,
    room.onlineUsers,
    room.seats,
    seatRequests,
  ]);

  if (!isOpen) return null;

  const isPrivateRoom = isPrivateCoupleRoom(room);

  const runAction = async (uid: string, fn?: () => void | Promise<void>) => {
    if (!fn) return;
    setBusyUid(uid);
    try {
      await fn();
    } finally {
      setBusyUid(null);
    }
  };

  const tabs: { id: RoomUsersTab; label: string; count: number }[] = [
    { id: 'online', label: 'Online', count: allUsers.length },
    { id: 'co-host', label: 'Co-Host', count: coHosts.length },
    { id: 'reported', label: 'Reported', count: reports.length },
    { id: 'blocked', label: 'Blocked', count: blockedUsers.length },
  ];

  const renderOnlineRow = (u: User) => {
    const memberKey = u.uid || u.id;
    const isMe = isSameUserIdentity(u, currentUser, currentUserId);
    const isTargetAdmin = Boolean(adminId && memberKey === adminId);
    const isTargetCoHost = coHostSet.has(memberKey);
    const pendingReq = seatRequestByUid.get(memberKey);
    const isFollowing = Boolean(
      currentUser.following?.includes(u.id) ||
        (u.uid && currentUser.following?.includes(u.uid))
    );
    const occupiedSeat = room.seats.find(
      (s) =>
        s.status === 'occupied' &&
        (s.user?.uid === memberKey ||
          s.user?.id === memberKey ||
          s.userId === memberKey)
    );
    const isActionExpanded = expandedActionUid === memberKey;
    const isRowBusy = busyUid === memberKey || processingUid === memberKey;
    const canBlockTarget =
      canModerate &&
      !isMe &&
      !isTargetAdmin &&
      (isRoomAdmin || !isTargetCoHost);

    return (
      <div
        key={memberKey}
        className="rounded-2xl bg-[#16161d] hover:bg-[#1c1c26] border border-white/8 transition-colors overflow-visible"
      >
        <div
          onClick={() => {
            playSound('click');
            onSelectUser(u);
          }}
          className="px-3 py-2.5 flex items-center justify-between gap-2.5 cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <AvatarWithFrame user={u} size="md" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <DisplayName
                  name={u.displayName}
                  className="text-[13px] text-white"
                  style={{ fontSize: '13px' }}
                />
                {isMe && (
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                    You
                  </span>
                )}
                {isAppOfficialUser(u) ? (
                  <OfficialBatchBadge compact />
                ) : (isTargetAdmin || u.role === 'admin') ? (
                  <SmallAdminBadge compact />
                ) : null}
                {!isAppOfficialUser(u) && !isTargetAdmin && isTargetCoHost && (
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-indigo-500/25 text-indigo-300 border border-indigo-400/35 inline-flex items-center gap-0.5">
                    <Shield className="w-2.5 h-2.5" />
                    Co-Host
                  </span>
                )}
                {occupiedSeat && (
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-cyan-500/20 text-cyan-200 border border-cyan-400/30 inline-flex items-center gap-0.5 font-mono">
                    <Mic className="w-2.5 h-2.5" />
                    Seat #{occupiedSeat.id}
                  </span>
                )}
                {!occupiedSeat && pendingReq && (
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-pink-500/20 text-pink-200 border border-pink-400/35">
                    Seat Req
                  </span>
                )}
              </div>
              <div className="text-[11px] text-zinc-400 truncate mt-0.5 font-mono">
                {buildHandleSlug(u, memberKey)} · Lv.{u.level || 1}
              </div>
            </div>
          </div>

          {!isMe && (
            <div
              className="flex items-center gap-2 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              {canModerate ? (
                <>
                  {/* Quick "+" Action Button: Admin Sit Option / Seat Assignment / Co-Host / More */}
                  <button
                    type="button"
                    disabled={isRowBusy}
                    onClick={() => {
                      playSound('click');
                      setExpandedActionUid((prev) =>
                        prev === memberKey ? null : memberKey
                      );
                    }}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 ${
                      isActionExpanded
                        ? 'bg-indigo-500 text-white'
                        : 'bg-zinc-700/80 hover:bg-zinc-600 text-zinc-100'
                    }`}
                    title="Sit / Co-Host Options"
                  >
                    {isActionExpanded ? (
                      <X className="w-4 h-4" />
                    ) : (
                      <Plus className="w-4 h-4 stroke-[2.5]" />
                    )}
                  </button>

                  {/* Red "⊘" Block Button */}
                  {canBlockTarget && onBlockUser && (
                    <button
                      type="button"
                      disabled={isRowBusy}
                      onClick={() => {
                        playSound('click');
                        void runAction(memberKey, () => onBlockUser(u));
                      }}
                      className="w-8 h-8 rounded-full bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/30 flex items-center justify-center text-rose-500 transition-colors cursor-pointer disabled:opacity-50"
                      title="Block User from Room"
                    >
                      <Ban className="w-4 h-4 stroke-[2.3]" />
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      onToggleFollow(memberKey);
                    }}
                    className={`p-1.5 rounded-xl border text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                      isFollowing
                        ? 'bg-white/10 text-white border-white/20'
                        : 'bg-pink-600 text-white border-pink-400'
                    }`}
                    title="Follow User"
                  >
                    {isFollowing ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Heart className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onSendDM(u)}
                    className="p-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white cursor-pointer"
                    title="Direct Message"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                  </button>

                  {!isPrivateRoom && Boolean(occupiedSeat) && onOpenGiftMenu && (
                    <button
                      type="button"
                      onClick={() => onOpenGiftMenu(u)}
                      className="p-1.5 rounded-xl bg-amber-500 text-black cursor-pointer"
                      title="Send Gift"
                    >
                      <Gift className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {!isTargetAdmin && onReportUser && (
                    <button
                      type="button"
                      disabled={isRowBusy}
                      onClick={() => {
                        playSound('click');
                        void runAction(memberKey, () =>
                          onReportUser(u, 'Reported from room members list')
                        );
                      }}
                      className="p-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/30 text-rose-400 cursor-pointer disabled:opacity-50"
                      title="Report User"
                    >
                      <Flag className="w-3.5 h-3.5" />
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Expanded Admin/Co-Host "+" Action Panel: Admin Sit Option, Seat Picker, Co-Host, Report, DM, Gift */}
        {canModerate && !isMe && isActionExpanded && (
          <div className="px-3 pb-3 pt-2 border-t border-white/10 bg-[#101016] space-y-2">
            {/* Admin Sit Option */}
            {!isTargetAdmin && (
              <div className="flex flex-wrap items-center gap-1.5">
                {occupiedSeat && occupiedSeat.id >= 2 ? (
                  onRemoveFromSeat && (
                    <button
                      type="button"
                      disabled={isRowBusy}
                      onClick={() => {
                        playSound('click');
                        void runAction(memberKey, async () => {
                          await onRemoveFromSeat(u);
                          setExpandedActionUid(null);
                        });
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/35 text-rose-200 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <UserMinus className="w-3.5 h-3.5" />
                      <span>Remove from Seat #{occupiedSeat.id}</span>
                    </button>
                  )
                ) : (
                  <>
                    {pendingReq && onAcceptSeatRequest ? (
                      <button
                        type="button"
                        disabled={isRowBusy}
                        onClick={() => {
                          playSound('click');
                          void runAction(memberKey, async () => {
                            await onAcceptSeatRequest(pendingReq);
                            setExpandedActionUid(null);
                          });
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Armchair className="w-3.5 h-3.5" />
                        <span>Accept Seat Request</span>
                      </button>
                    ) : (
                      onGiveSeat && (
                        <button
                          type="button"
                          disabled={isRowBusy || emptyGuestSeats.length === 0}
                          onClick={() => {
                            playSound('click');
                            void runAction(memberKey, async () => {
                              await onGiveSeat(u);
                              setExpandedActionUid(null);
                            });
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-700 text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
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

                    {/* Direct empty seat number pills (#2..8) */}
                    {onGiveSeat && emptyGuestSeats.length > 1 && (
                      <div className="flex items-center gap-1 flex-wrap">
                        {emptyGuestSeats.map((seatNum) => (
                          <button
                            key={seatNum}
                            type="button"
                            disabled={isRowBusy}
                            onClick={() => {
                              playSound('click');
                              void runAction(memberKey, async () => {
                                await onGiveSeat(u, seatNum);
                                setExpandedActionUid(null);
                              });
                            }}
                            className="px-2 py-1 rounded-lg bg-white/8 hover:bg-emerald-500/30 border border-white/15 text-[10px] font-bold text-emerald-200 cursor-pointer disabled:opacity-50"
                            title={`Assign Seat #${seatNum}`}
                          >
                            #{seatNum}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}

                {/* Co-Host Promotion / Removal (Room Admin only) */}
                {isRoomAdmin && onToggleCoHost && (
                  <button
                    type="button"
                    disabled={isRowBusy}
                    onClick={() => {
                      playSound('click');
                      void runAction(memberKey, async () => {
                        await onToggleCoHost(u, !isTargetCoHost);
                        setExpandedActionUid(null);
                      });
                    }}
                    className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                      isTargetCoHost
                        ? 'bg-amber-500/20 border-amber-400/40 text-amber-200 hover:bg-amber-500/30'
                        : 'bg-indigo-500/25 border-indigo-400/45 text-indigo-200 hover:bg-indigo-500/35'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>
                      {isTargetCoHost ? 'Remove Co-Host' : 'Make Co-Host'}
                    </span>
                  </button>
                )}
              </div>
            )}

            {/* Quick Social + Report row */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  onToggleFollow(memberKey);
                }}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                  isFollowing
                    ? 'bg-white/10 text-white border-white/20'
                    : 'bg-pink-600/80 text-white border-pink-400/50'
                }`}
              >
                {isFollowing ? (
                  <>
                    <Check className="w-3 h-3" />
                    <span>Following</span>
                  </>
                ) : (
                  <>
                    <Heart className="w-3 h-3" />
                    <span>Follow</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onSendDM(u)}
                className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <MessageSquare className="w-3 h-3" />
                <span>Message</span>
              </button>

              {!isPrivateRoom && Boolean(occupiedSeat) && onOpenGiftMenu && (
                <button
                  type="button"
                  onClick={() => onOpenGiftMenu(u)}
                  className="px-2.5 py-1 rounded-lg bg-amber-500 text-black text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Gift className="w-3 h-3" />
                  <span>Gift</span>
                </button>
              )}

              {!isTargetAdmin && onReportUser && (
                <button
                  type="button"
                  disabled={isRowBusy}
                  onClick={() => {
                    playSound('click');
                    void runAction(memberKey, async () => {
                      await onReportUser(u, 'Flagged by room moderator');
                      setExpandedActionUid(null);
                    });
                  }}
                  className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <Flag className="w-3 h-3" />
                  <span>Report</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <AnimatePresence>
      <div
        onClick={onClose}
        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4 select-none"
      >
        <motion.div
          initial={{ y: 200, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 200, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full sm:max-w-md h-[84vh] rounded-t-3xl sm:rounded-3xl bg-[#0b0b0f] border-t sm:border border-white/15 shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Top Header matching Screenshot */}
          <div className="px-4 pt-3.5 pb-2.5 flex items-center justify-between bg-[#0f0f15] border-b border-white/10">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  onClose();
                }}
                className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center text-white cursor-pointer shrink-0"
                aria-label="Back"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h3 className="text-[15px] font-bold text-white truncate">
                  {renderUnicodeText(room.name)}
                </h3>
                <p className="text-[10px] text-zinc-400">
                  {allUsers.length} online in room
                  {seatRequests.length > 0 && canModerate
                    ? ` · ${seatRequests.length} seat request${seatRequests.length > 1 ? 's' : ''}`
                    : ''}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                playSound('click');
                onClose();
              }}
              className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center text-zinc-300 cursor-pointer shrink-0"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 4-Tab Bar: Online | Co-Host | Reported | Blocked */}
          <div className="grid grid-cols-4 bg-[#12121a] border-b border-white/10 px-1">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setActiveTab(tab.id);
                  }}
                  className={`relative py-3 text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-indigo-400'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.count > 0 && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[9px] font-bold ${
                        tab.id === 'reported'
                          ? 'bg-amber-500/25 text-amber-300'
                          : tab.id === 'blocked'
                            ? 'bg-rose-500/25 text-rose-300'
                            : isActive
                              ? 'bg-indigo-500/25 text-indigo-300'
                              : 'bg-white/10 text-zinc-300'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute bottom-0 left-3 right-3 h-[2.5px] rounded-full bg-indigo-400" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {activeTab === 'online' && (
              <>
                {/* Pending Seat Requests Panel for Admin / Co-Host */}
                {canModerate && seatRequests.length > 0 && (
                  <div className="p-2.5 rounded-2xl bg-gradient-to-r from-[#23103b] to-[#1a102b] border border-pink-500/35 space-y-2 mb-1">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[11px] font-extrabold text-pink-200 flex items-center gap-1.5">
                        <Armchair className="w-3.5 h-3.5 text-pink-400" />
                        User Seat Requests ({seatRequests.length})
                      </span>
                      <span className="text-[10px] text-zinc-400">
                        Tap + to Sit or ⊘ to Block
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {seatRequests.map((req) => {
                        const isReqBusy =
                          busyUid === req.requesterUid ||
                          processingUid === req.requesterUid;
                        return (
                          <div
                            key={`req-${req.id}`}
                            className="p-2 rounded-xl bg-black/40 border border-white/10 flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <AvatarWithFrame user={req.user} size="sm" />
                              <div className="overflow-visible">
                                <DisplayName
                                  as="div"
                                  name={req.user.displayName}
                                  className="text-xs text-white"
                                />
                                <div className="text-[10px] text-pink-300/90">
                                  Requesting Audio Seat
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {onAcceptSeatRequest && (
                                <button
                                  type="button"
                                  disabled={isReqBusy}
                                  onClick={() => {
                                    playSound('click');
                                    void runAction(req.requesterUid, () =>
                                      onAcceptSeatRequest(req)
                                    );
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>Sit</span>
                                </button>
                              )}
                              {onDeclineSeatRequest && (
                                <button
                                  type="button"
                                  disabled={isReqBusy}
                                  onClick={() => {
                                    playSound('click');
                                    void runAction(req.requesterUid, () =>
                                      onDeclineSeatRequest(req)
                                    );
                                  }}
                                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-zinc-200 cursor-pointer disabled:opacity-50"
                                  title="Decline request"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {onBlockUser && (
                                <button
                                  type="button"
                                  disabled={isReqBusy}
                                  onClick={() => {
                                    playSound('click');
                                    void runAction(req.requesterUid, () =>
                                      onBlockUser(
                                        req.user,
                                        'Blocked from seat request'
                                      )
                                    );
                                  }}
                                  className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-500 cursor-pointer disabled:opacity-50"
                                  title="Block user"
                                >
                                  <Ban className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {allUsers.map(renderOnlineRow)}
              </>
            )}

            {activeTab === 'co-host' && (
              <>
                {coHosts.length === 0 ? (
                  <div className="py-14 text-center flex flex-col items-center justify-center gap-2 text-zinc-400">
                    <Shield className="w-9 h-9 text-indigo-400/50" />
                    <p className="text-xs font-semibold text-zinc-200">
                      No Co-Hosts added yet
                    </p>
                    <p className="text-[11px] text-zinc-400 max-w-[240px]">
                      {isRoomAdmin
                        ? 'Open the Online tab and tap the + icon next to a user to make them Co-Host.'
                        : 'Co-Hosts promoted by the room Admin will appear here.'}
                    </p>
                  </div>
                ) : (
                  coHosts.map((co) => {
                    const isSelfCoHost = co.uid === currentUserId;
                    const isBusy = busyUid === co.uid;
                    const coSeat = room.seats.find(
                      (s) =>
                        s.status === 'occupied' &&
                        (s.user?.uid === co.uid ||
                          s.user?.id === co.uid ||
                          s.userId === co.uid)
                    );
                    return (
                      <div
                        key={co.id}
                        className="p-2.5 rounded-2xl bg-[#16161d] border border-indigo-500/25 flex items-center justify-between gap-2.5"
                      >
                        <div
                          onClick={() => {
                            playSound('click');
                            onSelectUser(co.user);
                          }}
                          className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
                        >
                          <AvatarWithFrame user={co.user} size="md" />
                          <div className="overflow-visible">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <DisplayName
                                name={co.user.displayName}
                                className="text-[13px] text-white"
                                style={{ fontSize: '13px' }}
                              />
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-indigo-500/25 text-indigo-300 border border-indigo-400/35">
                                Co-Host
                              </span>
                              {coSeat && (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-cyan-500/20 text-cyan-200 font-mono">
                                  Seat #{coSeat.id}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-zinc-400 font-mono mt-0.5">
                              {buildHandleSlug(co.user, co.uid)}
                            </div>
                          </div>
                        </div>

                        {isRoomAdmin && !isSelfCoHost && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            {onGiveSeat && !coSeat && emptyGuestSeats.length > 0 && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  playSound('click');
                                  void runAction(co.uid, () =>
                                    onGiveSeat(co.user)
                                  );
                                }}
                                className="w-8 h-8 rounded-full bg-zinc-700/80 hover:bg-emerald-600 text-white flex items-center justify-center cursor-pointer disabled:opacity-50"
                                title="Sit Co-Host on empty seat"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            )}
                            {onToggleCoHost && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  playSound('click');
                                  void runAction(co.uid, () =>
                                    onToggleCoHost(co.user, false)
                                  );
                                }}
                                className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                              >
                                Remove
                              </button>
                            )}
                            {onBlockUser && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  playSound('click');
                                  void runAction(co.uid, () =>
                                    onBlockUser(co.user)
                                  );
                                }}
                                className="w-8 h-8 rounded-full bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/30 flex items-center justify-center text-rose-500 cursor-pointer disabled:opacity-50"
                                title="Block User"
                              >
                                <Ban className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </>
            )}

            {activeTab === 'reported' && (
              <>
                {reports.length === 0 ? (
                  <div className="py-14 text-center flex flex-col items-center justify-center gap-2 text-zinc-400">
                    <ShieldAlert className="w-9 h-9 text-amber-400/50" />
                    <p className="text-xs font-semibold text-zinc-200">
                      No reported users
                    </p>
                    <p className="text-[11px] text-zinc-400 max-w-[240px]">
                      Users reported in this room will appear here for Admin & Co-Host review.
                    </p>
                  </div>
                ) : (
                  reports.map((rep) => {
                    const isBusy =
                      busyUid === rep.targetUid || busyUid === rep.id;
                    const alreadyBlocked = blockedSet.has(rep.targetUid);
                    const isMyReport = rep.reporterUid === currentUserId;
                    return (
                      <div
                        key={rep.id}
                        className="p-2.5 rounded-2xl bg-[#16161d] border border-amber-500/25 flex items-center justify-between gap-2.5"
                      >
                        <div
                          onClick={() => {
                            playSound('click');
                            onSelectUser(rep.targetUser);
                          }}
                          className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
                        >
                          <AvatarWithFrame user={rep.targetUser} size="md" />
                          <div className="overflow-visible">
                            <DisplayName
                              as="div"
                              name={rep.targetUser.displayName}
                              className="text-[13px] text-white"
                              style={{ fontSize: '13px' }}
                            />
                            <div className="text-[11px] text-amber-300/90 truncate">
                              {rep.reason}
                            </div>
                            <div className="text-[10px] text-zinc-400 truncate">
                              By {renderUnicodeText(rep.reporterName)} ·{' '}
                              {buildHandleSlug(rep.targetUser, rep.targetUid)}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {canModerate &&
                            !alreadyBlocked &&
                            onBlockUser &&
                            rep.targetUid !== adminId && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  playSound('click');
                                  void runAction(rep.targetUid, async () => {
                                    await onBlockUser(
                                      rep.targetUser,
                                      rep.reason
                                    );
                                    if (onDismissReport) {
                                      await onDismissReport(rep.id);
                                    }
                                  });
                                }}
                                className="px-2.5 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-rose-400 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                title="Block reported user"
                              >
                                <Ban className="w-3.5 h-3.5" />
                                <span>Block</span>
                              </button>
                            )}

                          {(canModerate || isMyReport) && onDismissReport && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                playSound('click');
                                void runAction(rep.id, () =>
                                  onDismissReport(rep.id)
                                );
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-zinc-200 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              Dismiss
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </>
            )}

            {activeTab === 'blocked' && (
              <>
                {blockedUsers.length === 0 ? (
                  <div className="py-14 text-center flex flex-col items-center justify-center gap-2 text-zinc-400">
                    <Ban className="w-9 h-9 text-rose-500/50" />
                    <p className="text-xs font-semibold text-zinc-200">
                      Blocked list is empty
                    </p>
                    <p className="text-[11px] text-zinc-400 max-w-[240px]">
                      {canModerate
                        ? 'Tap the red ⊘ icon on any user to block them from this room. You can unblock them anytime here.'
                        : 'Users blocked from this room will be listed here.'}
                    </p>
                  </div>
                ) : (
                  blockedUsers.map((blocked) => {
                    const isBusy = busyUid === blocked.uid;
                    return (
                      <div
                        key={blocked.id}
                        className="p-2.5 rounded-2xl bg-[#16161d] border border-rose-500/25 flex items-center justify-between gap-2.5"
                      >
                        <div
                          onClick={() => {
                            playSound('click');
                            onSelectUser(blocked.user);
                          }}
                          className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
                        >
                          <AvatarWithFrame user={blocked.user} size="md" />
                          <div className="overflow-visible">
                            <DisplayName
                              as="div"
                              name={blocked.user.displayName}
                              className="text-[13px] text-white"
                              style={{ fontSize: '13px' }}
                            />
                            <div className="text-[11px] text-zinc-400 font-mono truncate">
                              {buildHandleSlug(blocked.user, blocked.uid)}
                            </div>
                            <div className="text-[10px] text-rose-300/80 truncate">
                              Blocked by {renderUnicodeText(blocked.blockedByName)}
                            </div>
                          </div>
                        </div>

                        {canModerate && onUnblockUser && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              playSound('click');
                              void runAction(blocked.uid, () =>
                                onUnblockUser(blocked.uid)
                              );
                            }}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-400/45 text-emerald-200 text-[11px] font-extrabold shrink-0 cursor-pointer disabled:opacity-50"
                          >
                            {isBusy ? '...' : 'Unblock'}
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
