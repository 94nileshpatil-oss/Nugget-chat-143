import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Armchair,
  ArrowLeft,
  Award,
  Ban,
  Check,
  Flag,
  Gift,
  Heart,
  LogOut,
  Mic,
  MicOff,
  Shield,
  ShieldCheck,
  TrendingUp,
  User as UserIcon,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  Chatroom,
  Message,
  RoomBlockedUser,
  RoomCoHost,
  SeatRequest,
  User,
} from '../types';
import { auth, fetchUserProfileFromFirestore } from '../lib/firebase';
import { getUserDisplayId, isAppOfficialUser, isSameUserIdentity } from '../lib/userUtils';
import { DisplayName } from './DisplayName';
import { OfficialGoldenFrameOverlay, UserRoleBadge } from './RoleBadges';
import { playSound } from '../lib/sounds';

interface AdminUserActionSheetProps {
  user: User | null;
  currentUser: User;
  room: Chatroom | null;
  messages?: Message[];
  isRoomAdmin?: boolean;
  isCoHostModerator?: boolean;
  coHosts?: RoomCoHost[];
  blockedUsers?: RoomBlockedUser[];
  seatRequests?: SeatRequest[];
  isFollowing?: boolean;
  processingUid?: string | null;
  onClose: () => void;
  onSendCpCard: (targetUser: User) => void | Promise<void>;
  onSendGift: (targetUser: User) => void;
  onViewProfile: (targetUser: User) => void;
  onToggleFollow: (targetUserId: string) => void;
  onMuteUser: (targetUser: User, muted: boolean) => void | Promise<void>;
  onGiveSeat?: (targetUser: User, preferredSeatNumber?: number) => void | Promise<void>;
  onRemoveFromSeat?: (targetUser: User) => void | Promise<void>;
  onAcceptSeatRequest?: (req: SeatRequest) => void | Promise<void>;
  onToggleCoHost?: (targetUser: User, makeCoHost: boolean) => void | Promise<void>;
  onReportUser: (targetUser: User, reason?: string) => void | Promise<void>;
  onBlockUser: (targetUser: User, reason?: string) => void | Promise<void>;
  onUnblockUser?: (targetUid: string) => void | Promise<void>;
  onOpenHostHub?: () => void;
  onToggleOwnMute?: () => void;
  onLeaveOwnSeat?: () => void;
}

interface SupporterSummary {
  uid: string;
  user: User;
  totalCoins: number;
  giftsCount: number;
}

interface CpExchangeSummary {
  id: string;
  partner: User;
  direction: 'sent' | 'received';
  count: number;
  time: string;
}

const ADMIN_REPORT_REASONS = [
  { id: 'abuse', label: 'Abusive / Harassment' },
  { id: 'spam', label: 'Spam / Disturbance' },
  { id: 'inappropriate', label: 'Inappropriate Behavior' },
] as const;

function resolveDisplayHandle(u: User, fallbackId: string): string {
  const explicitHandle = u.handle?.trim().replace(/^@+/, '');
  if (explicitHandle) {
    return `@${explicitHandle}`;
  }
  const cleanName = (u.displayName || '')
    .normalize('NFKD')
    .replace(/[^\w]/g, '')
    .toLowerCase()
    .slice(0, 14);
  if (cleanName) {
    return `@${cleanName}`;
  }
  const numeric = getUserDisplayId(u);
  return numeric && numeric !== '000000'
    ? `@user_${numeric}`
    : `@${fallbackId.slice(0, 10)}`;
}

export const AdminUserActionSheet: React.FC<AdminUserActionSheetProps> = (props) => {
  return (
    <AnimatePresence>
      {props.user && props.room ? (
        <AdminUserActionSheetBody
          key={props.user.uid || props.user.id}
          {...props}
          user={props.user}
          room={props.room}
        />
      ) : null}
    </AnimatePresence>
  );
};

type AdminUserActionSheetBodyProps = Omit<AdminUserActionSheetProps, 'user' | 'room'> & {
  user: User;
  room: Chatroom;
};

const AdminUserActionSheetBody: React.FC<AdminUserActionSheetBodyProps> = ({
  user,
  currentUser,
  room,
  messages = [],
  isRoomAdmin = false,
  isCoHostModerator = false,
  coHosts = [],
  blockedUsers = [],
  seatRequests = [],
  isFollowing = false,
  processingUid = null,
  onClose,
  onSendCpCard,
  onSendGift,
  onViewProfile,
  onToggleFollow,
  onMuteUser,
  onGiveSeat,
  onRemoveFromSeat,
  onAcceptSeatRequest,
  onToggleCoHost,
  onReportUser,
  onBlockUser,
  onUnblockUser,
  onOpenHostHub,
  onToggleOwnMute,
  onLeaveOwnSeat,
}) => {
  const [remoteProfile, setRemoteProfile] = useState<Partial<User> | null>(null);
  const [activeSubView, setActiveSubView] = useState<'menu' | 'supporters' | 'level' | 'cp'>('menu');
  const [showReportPicker, setShowReportPicker] = useState<boolean>(false);
  const [selectedReportReason, setSelectedReportReason] = useState<string>(
    ADMIN_REPORT_REASONS[0].label
  );
  const [localBusy, setLocalBusy] = useState<boolean>(false);
  const [coverFailed, setCoverFailed] = useState<boolean>(false);
  const [avatarFailed, setAvatarFailed] = useState<boolean>(false);

  const targetUid = user.uid || user.id;
  const isOwnProfile = isSameUserIdentity(user, currentUser, auth.currentUser?.uid);

  useEffect(() => {
    let active = true;
    setRemoteProfile(null);
    setActiveSubView('menu');
    setCoverFailed(false);
    setAvatarFailed(false);
    if (targetUid && !isOwnProfile) {
      void fetchUserProfileFromFirestore(targetUid)
        .then((prof) => {
          if (active && prof) {
            setRemoteProfile(prof);
          }
        })
        .catch(() => {
          // Keep inline user data on fallback
        });
    }
    return () => {
      active = false;
    };
  }, [targetUid, isOwnProfile]);

  const effectiveUser: User = isOwnProfile
    ? { ...user, ...currentUser }
    : remoteProfile
      ? { ...user, ...remoteProfile }
      : user;

  const { giftsSent, giftsReceived, topSupporters, cpConnections } = useMemo(() => {
    if (!targetUid) {
      return {
        giftsSent: 0,
        giftsReceived: 0,
        topSupporters: [] as SupporterSummary[],
        cpConnections: [] as CpExchangeSummary[],
      };
    }
    let sent = 0;
    let received = 0;
    const supporterMap = new Map<string, SupporterSummary>();
    const roomSupporterMap = new Map<string, SupporterSummary>();
    const cpList: CpExchangeSummary[] = [];

    for (const msg of messages) {
      const gd = msg.giftData;
      if (!gd) continue;
      const count = Math.max(1, Number(gd.count || 1));
      const unitCost = Math.max(1, Number(gd.cost || 10));
      const coinsValue = count * unitCost;
      const senderUid = msg.user?.uid || msg.user?.id || '';
      const receiverUid = gd.receiverId || '';
      const isCpGift =
        gd.giftId === 'g-cp-card' ||
        gd.giftName?.toLowerCase().includes('cp');

      if (senderUid === targetUid) {
        sent += count;
        if (isCpGift && receiverUid) {
          const seatMatch = room.seats.find(
            (s) => s.user?.uid === receiverUid || s.user?.id === receiverUid
          );
          if (seatMatch?.user) {
            cpList.push({
              id: msg.id,
              partner: seatMatch.user,
              direction: 'sent',
              count,
              time: msg.time,
            });
          }
        }
      }
      if (receiverUid === targetUid) {
        received += count;
        if (senderUid && msg.user) {
          const prev = supporterMap.get(senderUid);
          if (prev) {
            prev.totalCoins += coinsValue;
            prev.giftsCount += count;
          } else {
            supporterMap.set(senderUid, {
              uid: senderUid,
              user: msg.user,
              totalCoins: coinsValue,
              giftsCount: count,
            });
          }
          if (isCpGift) {
            cpList.push({
              id: msg.id,
              partner: msg.user,
              direction: 'received',
              count,
              time: msg.time,
            });
          }
        }
      }
      if (senderUid && msg.user) {
        const prevRoom = roomSupporterMap.get(senderUid);
        if (prevRoom) {
          prevRoom.totalCoins += coinsValue;
          prevRoom.giftsCount += count;
        } else {
          roomSupporterMap.set(senderUid, {
            uid: senderUid,
            user: msg.user,
            totalCoins: coinsValue,
            giftsCount: count,
          });
        }
      }
    }

    const list =
      supporterMap.size > 0
        ? Array.from(supporterMap.values())
        : Array.from(roomSupporterMap.values());
    list.sort((a, b) => b.totalCoins - a.totalCoins);

    return {
      giftsSent: sent,
      giftsReceived: received,
      topSupporters: list.slice(0, 12),
      cpConnections: cpList.slice(-10).reverse(),
    };
  }, [messages, targetUid, room.seats]);

  const roomAdminId =
    room.adminId || room.hostId || room.createdBy || room.hostUid || room.ownerId;
  const isTargetRoomOwner = Boolean(
    roomAdminId &&
      (targetUid === roomAdminId || user.uid === roomAdminId || user.id === roomAdminId)
  );
  const isTargetCoHost = coHosts.some((c) => c.uid === targetUid);
  const isTargetBlocked = blockedUsers.some((b) => b.uid === targetUid);
  const pendingReq = seatRequests.find((r) => r.requesterUid === targetUid);
  const occupiedSeat = room.seats.find(
    (s) =>
      s.status === 'occupied' &&
      (s.user?.uid === targetUid || s.user?.id === targetUid || s.userId === targetUid)
  );
  const emptyGuestSeats = room.seats
    .slice(0, 8)
    .filter((s) => s.id >= 2 && s.id <= 8 && s.status !== 'occupied' && !s.isLocked)
    .map((s) => s.id);

  const isBusy = localBusy || processingUid === targetUid;
  const canBlockTarget = !isOwnProfile && !isTargetRoomOwner && (isRoomAdmin || !isTargetCoHost);
  const handleLabel = resolveDisplayHandle(effectiveUser, targetUid);
  const coverUrl =
    !coverFailed && (effectiveUser.backDP || effectiveUser.coverPhoto)
      ? effectiveUser.backDP || effectiveUser.coverPhoto || ''
      : '';
  const avatarUrl =
    !avatarFailed && (effectiveUser.frontDP || effectiveUser.avatar || effectiveUser.photoURL)
      ? effectiveUser.frontDP || effectiveUser.avatar || effectiveUser.photoURL || ''
      : '';
  const roleSeatLabel = [
    isTargetCoHost && !isTargetRoomOwner ? 'Co-Host' : null,
    occupiedSeat ? `Seat #${occupiedSeat.id}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const handleClose = () => {
    setActiveSubView('menu');
    setShowReportPicker(false);
    onClose();
  };

  const runAction = async (fn: () => void | Promise<void>) => {
    if (isBusy) return;
    setLocalBusy(true);
    try {
      await fn();
    } finally {
      setLocalBusy(false);
    }
  };

  const hasSeatControls = Boolean(
    !isOwnProfile &&
      !isTargetRoomOwner &&
      ((occupiedSeat && occupiedSeat.id >= 2) ||
        (!occupiedSeat &&
          ((pendingReq && onAcceptSeatRequest) ||
            (onGiveSeat && emptyGuestSeats.length > 0))) ||
        (isRoomAdmin && onToggleCoHost))
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={handleClose}
      className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center sm:p-4 select-none"
    >
      <motion.div
        initial={{ y: 240, opacity: 0.6 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 240, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 360, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-sm h-[50vh] max-h-[460px] flex flex-col overflow-hidden rounded-t-[20px] sm:rounded-[20px] bg-[#1E1233] border-t sm:border border-[#462F70]/60 text-white shadow-[0_-12px_40px_rgba(0,0,0,0.65)]"
      >
        {/* Top Handle Bar to Dismiss */}
        <button
          type="button"
          onClick={() => {
            playSound('click');
            handleClose();
          }}
          aria-label="Close profile sheet"
          className="w-full py-2 bg-[#1E1233] flex items-center justify-center shrink-0 cursor-pointer hover:bg-[#271842] transition-colors"
        >
          <span className="w-10 h-1 rounded-full bg-[#6A5A8A]" />
        </button>

        {activeSubView !== 'menu' ? (
          <div className="flex-1 overflow-y-auto px-4 pb-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#432C6B]/60">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setActiveSubView('menu');
                }}
                aria-label="Back to profile options"
                className="min-w-[44px] min-h-[44px] rounded-full bg-[#2E1E4A] hover:bg-[#3A275C] flex items-center justify-center text-[#D4C7EC] cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-bold text-white truncate">
                  {activeSubView === 'supporters'
                    ? isOwnProfile
                      ? 'My Supporters'
                      : 'Top Supporters'
                    : activeSubView === 'level'
                      ? 'My Level'
                      : 'CP Connection'}
                </h3>
                <p className="text-xs text-[#B8A9D1] truncate">
                  <DisplayName name={effectiveUser.displayName} /> <span>· {handleLabel}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  handleClose();
                }}
                aria-label="Close"
                className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[#2E1E4A] flex items-center justify-center text-[#B8A9D1] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeSubView === 'supporters' &&
              (topSupporters.length === 0 ? (
                <div className="py-10 text-center flex flex-col items-center justify-center gap-2 text-[#B8A9D1]">
                  <div className="w-12 h-12 rounded-full bg-[#2E1E4A] flex items-center justify-center">
                    <Users className="w-6 h-6 text-[#8F7BB5]" />
                  </div>
                  <p className="text-sm font-semibold text-white">
                    No supporters recorded in this session yet
                  </p>
                  <p className="text-xs text-[#B8A9D1] max-w-[240px]">
                    Members who send gifts in the room will appear ranked here.
                  </p>
                </div>
              ) : (
                topSupporters.map((sup, idx) => (
                  <button
                    key={sup.uid}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      handleClose();
                      onViewProfile(sup.user);
                    }}
                    className="w-full p-2.5 rounded-[10px] bg-[#2E1E4A] hover:bg-[#3A275C] border border-[#432C6B]/60 flex items-center justify-between gap-2.5 text-left cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums ${
                          idx === 0
                            ? 'bg-amber-400 text-slate-950'
                            : idx === 1
                              ? 'bg-slate-200 text-slate-900'
                              : idx === 2
                                ? 'bg-[#FF9F43] text-white'
                                : 'bg-[#160C27] text-[#D4C7EC]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <img
                        src={sup.user.frontDP || sup.user.avatar || sup.user.photoURL || '/default-avatar.png'}
                        alt={sup.user.displayName}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-full object-cover bg-[#160C27] shrink-0"
                      />
                      <div className="min-w-0">
                        <DisplayName
                          as="div"
                          name={sup.user.displayName}
                          className="text-sm text-white"
                        />
                        <div className="text-xs text-[#B8A9D1]">
                          {sup.giftsCount} gift{sup.giftsCount > 1 ? 's' : ''}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#FFCF70] tabular-nums shrink-0">
                      🪙 {sup.totalCoins.toLocaleString()}
                    </span>
                  </button>
                ))
              ))}

            {activeSubView === 'level' && (
              <div className="space-y-3 pt-1">
                <div className="p-4 rounded-[12px] bg-[#2E1E4A] border border-[#462F70] flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-[#B8A9D1]">Current Level</div>
                    <div className="text-2xl font-extrabold text-white tabular-nums mt-0.5">
                      Level {effectiveUser.level || 1}
                    </div>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-[#FF9F43] border-2 border-white flex items-center justify-center shadow">
                    <span className="text-lg font-extrabold text-white tabular-nums">
                      {effectiveUser.level || 1}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-[10px] bg-[#2E1E4A] text-center">
                    <div className="text-lg font-bold text-white tabular-nums">
                      {giftsSent.toLocaleString()}
                    </div>
                    <div className="text-xs text-[#B8A9D1]">Gifts Sent</div>
                  </div>
                  <div className="p-3 rounded-[10px] bg-[#2E1E4A] text-center">
                    <div className="text-lg font-bold text-white tabular-nums">
                      {giftsReceived.toLocaleString()}
                    </div>
                    <div className="text-xs text-[#B8A9D1]">Gifts Received</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    handleClose();
                    onViewProfile(effectiveUser);
                  }}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-[10px] bg-[#2E1E4A] hover:bg-[#3A275C] text-sm font-semibold text-white cursor-pointer transition-colors"
                >
                  Open Full Profile
                </button>
              </div>
            )}

            {activeSubView === 'cp' &&
              (cpConnections.length === 0 ? (
                <div className="py-10 text-center flex flex-col items-center justify-center gap-2.5 text-[#B8A9D1]">
                  <div className="w-12 h-12 rounded-full bg-[#2E1E4A] flex items-center justify-center">
                    <Heart className="w-6 h-6 text-pink-400" />
                  </div>
                  <p className="text-sm font-semibold text-white">
                    No CP Card connection in this room yet
                  </p>
                  <p className="text-xs text-[#B8A9D1] max-w-[240px]">
                    Send a CP Card to a seated friend to build your CP connection.
                  </p>
                </div>
              ) : (
                cpConnections.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      handleClose();
                      onViewProfile(entry.partner);
                    }}
                    className="w-full p-3 rounded-[10px] bg-[#2E1E4A] hover:bg-[#3A275C] border border-[#432C6B]/60 flex items-center justify-between gap-2.5 text-left cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={
                          entry.partner.frontDP ||
                          entry.partner.avatar ||
                          entry.partner.photoURL ||
                          '/default-avatar.png'
                        }
                        alt={entry.partner.displayName}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full object-cover bg-[#160C27] shrink-0"
                      />
                      <div className="min-w-0">
                        <DisplayName
                          as="div"
                          name={entry.partner.displayName}
                          className="text-sm text-white"
                        />
                        <div className="text-xs text-[#B8A9D1]">
                          {entry.direction === 'sent' ? 'Sent CP Card' : 'Received CP Card'} · {entry.time}
                        </div>
                      </div>
                    </div>
                    <Heart className="w-4 h-4 text-pink-400 fill-pink-400 shrink-0" />
                  </button>
                ))
              ))}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto pb-4">
            {/* Cover Banner + Overlapping Circular DP with Level Badge */}
            <div className="relative">
              <div className="relative h-[70px] w-full overflow-hidden bg-gradient-to-br from-[#341C5C] via-[#251242] to-[#130824]">
                {coverUrl ? (
                  <img
                    src={coverUrl}
                    alt={`${effectiveUser.displayName} cover`}
                    referrerPolicy="no-referrer"
                    onError={() => setCoverFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : null}
                <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-[#1E1233]/55 pointer-events-none" />
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    handleClose();
                  }}
                  aria-label="Close"
                  className="absolute top-1 right-1.5 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full text-white/90 hover:text-white hover:bg-black/35 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Left Overlapping DP + Orange Level Badge */}
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  handleClose();
                  onViewProfile(effectiveUser);
                }}
                aria-label={`View ${effectiveUser.displayName} profile`}
                className="absolute left-5 top-[30px] z-10 cursor-pointer"
              >
                <div className="relative w-[70px] h-[70px] rounded-full border-[3px] border-[#1E1233] bg-[#2E1E4A] shadow-lg overflow-hidden flex items-center justify-center">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={effectiveUser.displayName}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xl font-bold text-[#D4C7EC]">
                      {(effectiveUser.displayName || 'U').charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                {isAppOfficialUser(effectiveUser) && <OfficialGoldenFrameOverlay />}
                <div
                  aria-label={`Level ${effectiveUser.level || 1}`}
                  className="absolute bottom-0 -right-[5px] z-30 w-[26px] h-[26px] rounded-[6px] bg-[#FF9F43] border-2 border-white flex items-center justify-center shadow-sm"
                >
                  <span className="text-white text-[11px] font-extrabold tabular-nums">
                    {effectiveUser.level || 1}
                  </span>
                </div>
              </button>

              {/* Name + Role Badge + @Username Right Beside DP */}
              <div className="pl-[105px] pr-4 pt-[2px] min-h-[36px]">
                <div className="flex items-center gap-1.5 min-w-0 flex-wrap overflow-visible">
                  <DisplayName
                    as="h3"
                    name={effectiveUser.displayName}
                    className="text-[17px] text-white"
                    style={{ fontSize: '17px' }}
                  />
                  <UserRoleBadge user={effectiveUser} isRoomAdmin={isTargetRoomOwner} compact />
                </div>
                <p className="text-[12px] text-[#B8A9D1] truncate mt-0.5">
                  <span>{handleLabel}</span>
                  {roleSeatLabel ? (
                    <>
                      <span aria-hidden="true" className="mx-1.5 text-[#6A5A8A]">
                        ·
                      </span>
                      <span className="text-[11px] font-medium text-[#D4C7EC]">
                        {roleSeatLabel}
                      </span>
                    </>
                  ) : null}
                </p>
              </div>
            </div>

            {/* 2-Column Gift Stats Row */}
            <div className="grid grid-cols-2 px-4 mt-[10px] mb-[8px] text-center">
              <div>
                <div className="text-[18px] font-bold text-white leading-tight tabular-nums">
                  {giftsSent.toLocaleString()}
                </div>
                <div className="text-[12px] text-[#B8A9D1] mt-[1px]">Gifts Sent</div>
              </div>
              <div>
                <div className="text-[18px] font-bold text-white leading-tight tabular-nums">
                  {giftsReceived.toLocaleString()}
                </div>
                <div className="text-[12px] text-[#B8A9D1] mt-[1px]">Gifts Received</div>
              </div>
            </div>

            {isOwnProfile ? (
              /* Admin / Own Profile Controls */
              <div className="px-[15px] space-y-[6px]">
                {onOpenHostHub && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      playSound('click');
                      handleClose();
                      onOpenHostHub();
                    }}
                    className="w-full p-[10px] px-3 rounded-[10px] bg-[#2E1E4A] hover:bg-[#3A275C] active:scale-[0.99] flex items-center justify-between gap-2.5 text-left text-white transition-all cursor-pointer disabled:opacity-50"
                  >
                    <div className="flex items-center gap-3">
                      <TrendingUp className="w-[18px] h-[18px] text-cyan-300 shrink-0" />
                      <span className="text-[14px] font-medium whitespace-nowrap">
                        Chatroom host hub
                      </span>
                    </div>
                    <span className="bg-[#1DA1F2] px-2 py-0.5 rounded-[10px] text-white text-[11px] font-bold leading-tight shrink-0">
                      NEW
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    playSound('click');
                    setActiveSubView('level');
                  }}
                  className="w-full p-[10px] px-3 rounded-[10px] bg-[#2E1E4A] hover:bg-[#3A275C] active:scale-[0.99] flex items-center justify-between gap-2.5 text-left text-white transition-all cursor-pointer disabled:opacity-50"
                >
                  <div className="flex items-center gap-3">
                    <Award className="w-[18px] h-[18px] text-[#FF9F43] shrink-0" />
                    <span className="text-[14px] font-medium whitespace-nowrap">
                      My level
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-[#B8A9D1] tabular-nums">
                    Lv.{effectiveUser.level || 1}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    playSound('click');
                    setActiveSubView('supporters');
                  }}
                  className="w-full p-[10px] px-3 rounded-[10px] bg-[#2E1E4A] hover:bg-[#3A275C] active:scale-[0.99] flex items-center justify-between gap-2.5 text-left text-white transition-all cursor-pointer disabled:opacity-50"
                >
                  <div className="flex items-center gap-3">
                    <Users className="w-[18px] h-[18px] text-[#C7B8EA] shrink-0" />
                    <span className="text-[14px] font-medium whitespace-nowrap">
                      My Supporters
                    </span>
                  </div>
                  {topSupporters.length > 0 && (
                    <span className="text-xs font-semibold text-[#B8A9D1] tabular-nums">
                      {topSupporters.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    playSound('click');
                    setActiveSubView('cp');
                  }}
                  className="w-full p-[10px] px-3 rounded-[10px] bg-[#2E1E4A] hover:bg-[#3A275C] active:scale-[0.99] flex items-center gap-3 text-left text-white transition-all cursor-pointer disabled:opacity-50"
                >
                  <Heart className="w-[18px] h-[18px] text-pink-400 fill-pink-400 shrink-0" />
                  <span className="text-[14px] font-medium whitespace-nowrap">
                    CP Connection
                  </span>
                </button>

                {onToggleOwnMute && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      playSound('click');
                      handleClose();
                      onToggleOwnMute();
                    }}
                    className="w-full p-[10px] px-3 rounded-[10px] bg-[#2E1E4A] hover:bg-[#3A275C] active:scale-[0.99] flex items-center justify-between gap-2.5 text-left text-white transition-all cursor-pointer disabled:opacity-50"
                  >
                    <div className="flex items-center gap-3">
                      {occupiedSeat?.isMuted ? (
                        <Mic className="w-[18px] h-[18px] text-emerald-400 shrink-0" />
                      ) : (
                        <MicOff className="w-[18px] h-[18px] text-[#FF9F43] shrink-0" />
                      )}
                      <span className="text-[14px] font-medium whitespace-nowrap">
                        {occupiedSeat?.isMuted ? 'Unmute' : 'Mute'}
                      </span>
                    </div>
                    {occupiedSeat && (
                      <span className="text-xs font-medium text-[#B8A9D1]">
                        {occupiedSeat.isMuted ? 'Muted' : 'Mic Live'}
                      </span>
                    )}
                  </button>
                )}

                {occupiedSeat && onLeaveOwnSeat && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      playSound('leave');
                      handleClose();
                      onLeaveOwnSeat();
                    }}
                    className="w-full p-[10px] px-3 rounded-[10px] bg-[#4A1A1A] hover:bg-[#5E2222] active:scale-[0.99] flex items-center gap-3 text-left text-[#FF6B6B] transition-all cursor-pointer disabled:opacity-50"
                  >
                    <LogOut className="w-[18px] h-[18px] text-[#FF6B6B] shrink-0" />
                    <span className="text-[14px] font-semibold whitespace-nowrap">
                      Leave Audio
                    </span>
                  </button>
                )}
              </div>
            ) : (
              /* Other User Half-Profile Actions + Host Controls */
              <div className="px-[15px] space-y-[6px]">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    playSound('click');
                    void runAction(async () => {
                      handleClose();
                      await onSendCpCard(effectiveUser);
                    });
                  }}
                  className="w-full p-[10px] px-3 rounded-[10px] bg-[#2E1E4A] hover:bg-[#3A275C] active:scale-[0.99] flex items-center gap-3 text-left text-white transition-all cursor-pointer disabled:opacity-50"
                >
                  <Heart className="w-[18px] h-[18px] text-pink-400 fill-pink-400 shrink-0" />
                  <span className="text-[14px] font-medium whitespace-nowrap">
                    Send CP Card
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    playSound('click');
                    handleClose();
                    onSendGift(effectiveUser);
                  }}
                  className="w-full p-[10px] px-3 rounded-[10px] bg-gradient-to-r from-[#4A3310] to-[#3A2714] hover:from-[#5C3F14] hover:to-[#4A3219] border border-[#FF9F43]/50 active:scale-[0.99] flex items-center gap-3 text-left text-[#FFE8B3] transition-all cursor-pointer disabled:opacity-50"
                >
                  <Gift className="w-[18px] h-[18px] text-[#FF9F43] shrink-0" />
                  <span className="text-[14px] font-semibold whitespace-nowrap">
                    Send Gifts
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    playSound('click');
                    handleClose();
                    onViewProfile(effectiveUser);
                  }}
                  className="w-full p-[10px] px-3 rounded-[10px] bg-[#2E1E4A] hover:bg-[#3A275C] active:scale-[0.99] flex items-center gap-3 text-left text-white transition-all cursor-pointer disabled:opacity-50"
                >
                  <UserIcon className="w-[18px] h-[18px] text-[#C7B8EA] shrink-0" />
                  <span className="text-[14px] font-medium whitespace-nowrap">
                    View Profile
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    playSound('click');
                    onToggleFollow(targetUid);
                  }}
                  className={`w-full p-[10px] px-3 rounded-[10px] active:scale-[0.99] flex items-center justify-between gap-2.5 text-left transition-all cursor-pointer disabled:opacity-50 ${
                    isFollowing
                      ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200'
                      : 'bg-[#2E1E4A] hover:bg-[#3A275C] text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {isFollowing ? (
                      <Check className="w-[18px] h-[18px] text-emerald-400 shrink-0" />
                    ) : (
                      <UserPlus className="w-[18px] h-[18px] text-[#C7B8EA] shrink-0" />
                    )}
                    <span className="text-[14px] font-medium whitespace-nowrap">
                      {isFollowing ? 'Following' : 'Follow'}
                    </span>
                  </div>
                  {isFollowing && (
                    <span className="text-xs font-medium text-emerald-300">
                      Tap to unfollow
                    </span>
                  )}
                </button>

                {!isTargetRoomOwner && (
                  <>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        playSound('click');
                        setShowReportPicker((prev) => !prev);
                      }}
                      className={`w-full p-[10px] px-3 rounded-[10px] active:scale-[0.99] flex items-center justify-between gap-2.5 text-left transition-all cursor-pointer disabled:opacity-50 ${
                        showReportPicker
                          ? 'bg-rose-500/20 border border-rose-400/45 text-rose-200'
                          : 'bg-[#2E1E4A] hover:bg-rose-950/50 text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Flag className="w-[18px] h-[18px] text-rose-400 shrink-0" />
                        <span className="text-[14px] font-medium whitespace-nowrap">
                          Report
                        </span>
                      </div>
                      {showReportPicker && (
                        <span className="text-xs font-medium text-rose-300">
                          Select reason
                        </span>
                      )}
                    </button>

                    <AnimatePresence>
                      {showReportPicker && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.16 }}
                          className="overflow-hidden"
                        >
                          <div className="p-3 rounded-[10px] bg-[#160C27] border border-[#432C6B] space-y-2.5">
                            <div className="flex flex-wrap gap-1.5">
                              {ADMIN_REPORT_REASONS.map((r) => {
                                const active = selectedReportReason === r.label;
                                return (
                                  <button
                                    key={r.id}
                                    type="button"
                                    onClick={() => {
                                      playSound('click');
                                      setSelectedReportReason(r.label);
                                    }}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                                      active
                                        ? 'bg-rose-600 text-white border-rose-500'
                                        : 'bg-[#2E1E4A] text-[#D4C7EC] border-[#432C6B] hover:bg-[#3A275C]'
                                    }`}
                                  >
                                    {r.label}
                                  </button>
                                );
                              })}
                            </div>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                playSound('click');
                                void runAction(async () => {
                                  await onReportUser(effectiveUser, selectedReportReason);
                                  handleClose();
                                });
                              }}
                              className="w-full min-h-[42px] py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                            >
                              {isBusy ? 'Submitting Report...' : 'Submit Report'}
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </>
                )}

                {/* Host / Co-Host Moderation Controls */}
                {(hasSeatControls || canBlockTarget || topSupporters.length > 0 || isRoomAdmin || isCoHostModerator) && (
                  <div className="pt-3 mt-2 border-t border-[#432C6B]/60 space-y-2">
                    <div className="px-1 text-xs font-semibold text-[#B8A9D1]">
                      {isRoomAdmin ? 'Host Controls' : 'Room Controls'}
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        playSound('click');
                        setActiveSubView('supporters');
                      }}
                      className="w-full min-h-[46px] px-4 py-2.5 rounded-[10px] bg-[#2E1E4A] hover:bg-[#3A275C] flex items-center justify-between gap-3 text-left text-white transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <div className="flex items-center gap-3.5">
                        <Users className="w-5 h-5 text-[#C7B8EA] shrink-0" />
                        <span className="text-[14px] font-medium">Top Supporters</span>
                      </div>
                      {topSupporters.length > 0 && (
                        <span className="text-xs font-semibold text-[#B8A9D1] tabular-nums">
                          {topSupporters.length}
                        </span>
                      )}
                    </button>

                    {!isTargetRoomOwner && occupiedSeat && occupiedSeat.id >= 2 && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          playSound('click');
                          void runAction(async () => {
                            await onMuteUser(effectiveUser, !occupiedSeat.isMuted);
                            handleClose();
                          });
                        }}
                        className="w-full min-h-[46px] px-4 py-2.5 rounded-[10px] bg-[#2E1E4A] hover:bg-[#3A275C] flex items-center justify-between gap-3 text-left text-white transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <div className="flex items-center gap-3.5">
                          {occupiedSeat.isMuted ? (
                            <Mic className="w-5 h-5 text-emerald-400 shrink-0" />
                          ) : (
                            <MicOff className="w-5 h-5 text-[#FF9F43] shrink-0" />
                          )}
                          <span className="text-[14px] font-medium">
                            {occupiedSeat.isMuted ? 'Unmute Mic' : 'Mute Mic'}
                          </span>
                        </div>
                        <span className="text-xs font-medium text-[#B8A9D1]">
                          {occupiedSeat.isMuted ? 'Muted' : 'Live'}
                        </span>
                      </button>
                    )}

                    {!isTargetRoomOwner && !occupiedSeat && (
                      <>
                        {pendingReq && onAcceptSeatRequest ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              playSound('click');
                              void runAction(async () => {
                                await onAcceptSeatRequest(pendingReq);
                                handleClose();
                              });
                            }}
                            className="w-full min-h-[46px] px-4 py-2.5 rounded-[10px] bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 flex items-center justify-between gap-3 text-left text-emerald-200 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <div className="flex items-center gap-3.5">
                              <Armchair className="w-5 h-5 text-emerald-400 shrink-0" />
                              <span className="text-[14px] font-semibold">
                                Accept Seat Request
                              </span>
                            </div>
                            <span className="text-xs font-medium text-emerald-300">
                              Pending
                            </span>
                          </button>
                        ) : (
                          onGiveSeat &&
                          emptyGuestSeats.length > 0 && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                playSound('click');
                                void runAction(async () => {
                                  await onGiveSeat(effectiveUser);
                                  handleClose();
                                });
                              }}
                              className="w-full min-h-[46px] px-4 py-2.5 rounded-[10px] bg-[#2E1E4A] hover:bg-[#3A275C] flex items-center justify-between gap-3 text-left text-white transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <div className="flex items-center gap-3.5">
                                <Armchair className="w-5 h-5 text-emerald-400 shrink-0" />
                                <span className="text-[14px] font-medium">
                                  Sit on Seat #{emptyGuestSeats[0]}
                                </span>
                              </div>
                              <span className="text-xs font-medium text-[#B8A9D1]">
                                Invite
                              </span>
                            </button>
                          )
                        )}
                      </>
                    )}

                    {!isTargetRoomOwner && isRoomAdmin && onToggleCoHost && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          playSound('click');
                          void runAction(async () => {
                            await onToggleCoHost(effectiveUser, !isTargetCoHost);
                            handleClose();
                          });
                        }}
                        className="w-full min-h-[46px] px-4 py-2.5 rounded-[10px] bg-[#2E1E4A] hover:bg-[#3A275C] flex items-center justify-between gap-3 text-left text-white transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <div className="flex items-center gap-3.5">
                          <Shield
                            className={`w-5 h-5 shrink-0 ${
                              isTargetCoHost ? 'text-rose-400' : 'text-indigo-400'
                            }`}
                          />
                          <span className="text-[14px] font-medium">
                            {isTargetCoHost ? 'Remove Co-Host' : 'Make Co-Host'}
                          </span>
                        </div>
                        <span className="text-xs font-medium text-[#B8A9D1]">
                          {isTargetCoHost ? 'Active' : 'Seat #2'}
                        </span>
                      </button>
                    )}

                    {!isTargetRoomOwner &&
                      occupiedSeat &&
                      occupiedSeat.id >= 2 &&
                      onRemoveFromSeat && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            playSound('click');
                            void runAction(async () => {
                              await onRemoveFromSeat(effectiveUser);
                              handleClose();
                            });
                          }}
                          className="w-full min-h-[46px] px-4 py-2.5 rounded-[10px] bg-[#2E1E4A] hover:bg-rose-950/50 flex items-center gap-3.5 text-left text-rose-300 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <UserMinus className="w-5 h-5 text-rose-400 shrink-0" />
                          <span className="text-[14px] font-medium">
                            Remove from Seat #{occupiedSeat.id}
                          </span>
                        </button>
                      )}

                    {canBlockTarget &&
                      (isTargetBlocked
                        ? onUnblockUser && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                playSound('click');
                                void runAction(async () => {
                                  await onUnblockUser(targetUid);
                                  handleClose();
                                });
                              }}
                              className="w-full min-h-[46px] px-4 py-2.5 rounded-[10px] bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 flex items-center gap-3.5 text-left text-emerald-200 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                              <span className="text-[14px] font-semibold">
                                Unblock from Chatroom
                              </span>
                            </button>
                          )
                        : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                playSound('click');
                                void runAction(async () => {
                                  await onBlockUser(effectiveUser, 'Blocked from Admin Action Sheet');
                                  handleClose();
                                });
                              }}
                              className="w-full min-h-[46px] px-4 py-2.5 rounded-[10px] bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 flex items-center gap-3.5 text-left text-rose-200 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <Ban className="w-5 h-5 text-rose-400 shrink-0" />
                              <span className="text-[14px] font-semibold">
                                Block from Chatroom
                              </span>
                            </button>
                          ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};
