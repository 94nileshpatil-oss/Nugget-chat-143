import React, { useState } from 'react';
import { Crown, Flame, Headphones, Heart, Lock, Plus, Radio } from 'lucide-react';
import { Chatroom } from '../types';
import {
  formatCleanRoomName,
  getRoomAdminIds,
  getRoomLockState,
  getSafeInitials,
  isPrivateCoupleRoom,
  isUserRoomOwner,
  renderUnicodeText,
} from '../lib/userUtils';
import { playSound } from '../lib/sounds';
import { getRoomThemeDefinition, resolveActiveRoomThemeToken } from '../lib/roomThemeAssets';
import { NuggetLuxuryHeaderBar } from './NuggetLuxuryHeaderBar';
import { DisplayName } from './DisplayName';

interface DiscoverPageProps {
  rooms: Chatroom[];
  currentUserId?: string;
  currentUserAvatar?: string;
  isPrimaryAdmin?: boolean;
  onSelectRoom: (room: Chatroom) => void;
  onCreateRoom: () => void;
  onOpenDailyLogin: () => void;
  onOpenFrameStore: () => void;
  onOpenWallet: () => void;
  pendingCoinRequestsCount?: number;
  onOpenOwnerCoinRequests?: () => void;
}

export const DiscoverPage: React.FC<DiscoverPageProps> = ({
  rooms,
  currentUserId,
  currentUserAvatar,
  isPrimaryAdmin = false,
  onSelectRoom,
  onCreateRoom,
  pendingCoinRequestsCount = 0,
  onOpenOwnerCoinRequests,
}) => {
  const [failedDpKeys, setFailedDpKeys] = useState<Record<string, boolean>>({});

  const totalOnlineCount = rooms.reduce((sum, r) => {
    const seated = r.seats.filter((s) => s.status === 'occupied').length;
    return sum + Math.max(seated, r.activeUsersCount || 0);
  }, 0);

  const resolveAdminDp = (roomData: Chatroom): string => {
    const adminIds = getRoomAdminIds(roomData);

    // 1. Live occupied seat belonging to room admin/host
    const adminSeat = roomData.seats.find((s) => {
      if (s.status !== 'occupied' || !s.user) return false;
      const occUid = (s.user.uid || s.userId || s.user.id || '').trim();
      return Boolean(occUid && adminIds.includes(occUid));
    });
    const seatAdminDp =
      adminSeat?.user?.frontDP || adminSeat?.user?.avatar || adminSeat?.user?.photoURL;
    if (typeof seatAdminDp === 'string' && seatAdminDp.trim().length > 0) {
      return seatAdminDp.trim();
    }

    // 2. Stored roomData.adminPhoto (synced from Firestore profile & room creation)
    if (typeof roomData.adminPhoto === 'string' && roomData.adminPhoto.trim().length > 0) {
      return roomData.adminPhoto.trim();
    }

    // 3. Current logged-in user's live avatar when they own this room
    if (
      currentUserId &&
      currentUserAvatar &&
      adminIds.includes(currentUserId) &&
      currentUserAvatar.trim().length > 0
    ) {
      return currentUserAvatar.trim();
    }

    // 4. Seat 1 occupied host fallback
    const seat1 = roomData.seats.find((s) => s.id === 1 && s.status === 'occupied' && s.user);
    const seat1Dp = seat1?.user?.frontDP || seat1?.user?.avatar || seat1?.user?.photoURL;
    if (typeof seat1Dp === 'string' && seat1Dp.trim().length > 0) {
      return seat1Dp.trim();
    }

    return '';
  };

  const myRooms = rooms.filter((roomData) =>
    isUserRoomOwner(roomData, { id: currentUserId, uid: currentUserId }, isPrimaryAdmin)
  );
  const otherRooms = rooms.filter(
    (roomData) =>
      !isUserRoomOwner(roomData, { id: currentUserId, uid: currentUserId }, isPrimaryAdmin)
  );

  const renderRoomRow = (roomData: Chatroom, isRoomOwner: boolean) => {
    const seatedCount = roomData.seats.filter((s) => s.status === 'occupied').length;
    const liveCount = Math.max(seatedCount, roomData.activeUsersCount || 0);
    const { isRoomLocked } = getRoomLockState(roomData);
    const isPrivateRoom = isPrivateCoupleRoom(roomData);
    const isListenerPreview = isRoomLocked && !isRoomOwner;

    const cleanRoomName = formatCleanRoomName(
      roomData.name || roomData.roomName,
      'Live Room'
    );
    const cleanAdminName = formatCleanRoomName(roomData.adminName, 'Host');
    const adminDpUrl = resolveAdminDp(roomData);
    const dpStateKey = `${roomData.id}:${adminDpUrl}`;
    const showAdminDpImg = Boolean(adminDpUrl && !failedDpKeys[dpStateKey]);
    const adminInitials = getSafeInitials(cleanAdminName, 'H');

    return (
      <button
        key={roomData.id}
        type="button"
        onClick={() => {
          playSound('click');
          onSelectRoom(roomData);
        }}
        className={`w-full text-left relative rounded-2xl overflow-hidden border transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
          isListenerPreview
            ? 'bg-[#160829]/95 border-amber-400/25 hover:border-amber-300/45 shadow-[0_10px_24px_-14px_rgba(245,158,11,0.22)]'
            : isRoomOwner
              ? 'bg-[#1b0b32]/95 border-amber-400/35 hover:border-amber-300/60 shadow-[0_10px_28px_-14px_rgba(245,158,11,0.35)]'
              : 'bg-[#160829]/95 border-purple-500/25 hover:border-pink-400/50 shadow-[0_10px_28px_-14px_rgba(168,85,247,0.45)]'
        }`}
      >
        {/* Subtle atmospheric room tint on far right without obscuring text */}
        {(() => {
          const activeTheme = resolveActiveRoomThemeToken(roomData.roomTheme);
          const cardBgUrl =
            (activeTheme && getRoomThemeDefinition(activeTheme.themeId).imageUrl) ||
            roomData.backgroundUrl;
          if (!cardBgUrl) return null;
          return (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-1/2 overflow-hidden"
            >
              <img
                src={cardBgUrl}
                alt=""
                className="w-full h-full object-cover opacity-[0.18] scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#160829] via-[#160829]/80 to-transparent" />
            </div>
          );
        })()}

        <div className="relative z-10 p-3 flex items-center gap-3.5">
          {/* Left: Prominent Circular Admin DP */}
          <div className="relative shrink-0">
            <div
              className={`w-14 h-14 rounded-full p-[2px] ${
                isRoomLocked
                  ? 'bg-gradient-to-br from-amber-400/75 via-amber-500/40 to-purple-500/35'
                  : isPrivateRoom
                    ? 'bg-gradient-to-br from-rose-400 via-pink-500 to-purple-600'
                    : 'bg-gradient-to-br from-amber-300 via-pink-500 to-purple-500'
              } shadow-[0_0_14px_rgba(236,72,153,0.22)]`}
            >
              <div className="w-full h-full rounded-full overflow-hidden bg-[#220d3c] ring-1 ring-[#160829]/80 flex items-center justify-center">
                {showAdminDpImg ? (
                  <img
                    src={adminDpUrl}
                    alt={`${cleanAdminName} DP`}
                    onError={() =>
                      setFailedDpKeys((prev) => ({
                        ...prev,
                        [dpStateKey]: true,
                      }))
                    }
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <span className="text-sm font-black tracking-wide text-amber-200">
                    {adminInitials}
                  </span>
                )}
              </div>
            </div>
            {/* Tiny Admin Crown crest on circular DP */}
            <span
              aria-hidden="true"
              className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-gradient-to-b from-amber-200 to-amber-500 border-2 border-[#160829] flex items-center justify-center shadow"
            >
              <Crown className="w-2.5 h-2.5 text-[#1b0800] fill-[#1b0800]" />
            </span>
          </div>

          {/* Center: Clear Room Name & Specific Admin Metadata */}
          <div className="flex-1 min-w-0">
            <div className="min-w-0 overflow-x-auto overflow-y-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <DisplayName
                as="div"
                name={cleanRoomName}
                className="room-name text-[15px] text-white"
                style={{ fontSize: '15px', paddingTop: '2px', paddingBottom: '2px' }}
              />
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-purple-200/75 min-w-0">
              <DisplayName
                name={cleanAdminName}
                className="host-name"
              />
              <span aria-hidden="true" className="text-purple-400/50 shrink-0">
                ·
              </span>
              <span className="text-purple-300/70 shrink-0">
                {roomData.category || 'Lounge'}
              </span>
            </div>
          </div>

          {/* Right: Clean Status & Tabular Seat Count */}
          <div className="shrink-0 flex flex-col items-end justify-center gap-1 pl-2">
            {isRoomLocked ? (
              isRoomOwner ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                  <Lock className="w-3 h-3 shrink-0" />
                  <span>Tap to Host</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-200/90">
                  <Headphones className="w-3 h-3 text-amber-300 shrink-0" />
                  <span>Listen Only</span>
                </span>
              )
            ) : isPrivateRoom ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-300">
                <Heart className="w-3 h-3 fill-rose-400 text-rose-400 shrink-0" />
                <span>Private</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-pink-300 tabular-nums">
                <Flame className="w-3 h-3 fill-pink-400 text-pink-400 shrink-0" />
                <span>{liveCount} Live</span>
              </span>
            )}
            <span className="text-xs font-mono font-bold text-yellow-300 tabular-nums">
              {seatedCount}/8
            </span>
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 pt-3 pb-24 space-y-4 select-none bg-[#0a0214]">
      {/* Animated Luxury Nugget Chatroom Header Bar */}
      <NuggetLuxuryHeaderBar
        activeRoomsCount={rooms.length}
        totalOnlineCount={totalOnlineCount}
      />

      {/* Owner Only: Incoming Coin Purchase Requests Shortcut */}
      {isPrimaryAdmin && onOpenOwnerCoinRequests && (
        <button
          type="button"
          onClick={() => {
            playSound('click');
            onOpenOwnerCoinRequests();
          }}
          className="w-full px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500/20 via-yellow-500/15 to-pink-500/15 border border-amber-400/50 flex items-center justify-between gap-2 text-left cursor-pointer hover:brightness-110 transition-all shadow-md"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Crown className="w-4 h-4 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-black text-amber-200 truncate">
                {pendingCoinRequestsCount > 0
                  ? 'Naya Purchase Request Aaya Hai'
                  : 'Owner Coin Requests'}
              </div>
              <div className="text-[10px] text-amber-100/75 truncate">
                {pendingCoinRequestsCount > 0
                  ? `${pendingCoinRequestsCount} pending approval — tap to review`
                  : 'Approve or reject user coin purchases'}
              </div>
            </div>
          </div>
          <span
            className={`px-2.5 py-1 rounded-xl text-[10px] font-black shrink-0 ${
              pendingCoinRequestsCount > 0
                ? 'bg-amber-400 text-black animate-pulse'
                : 'bg-white/10 text-amber-200'
            }`}
          >
            {pendingCoinRequestsCount > 0 ? `${pendingCoinRequestsCount} Pending` : 'Open'}
          </span>
        </button>
      )}

      {/* Section Header: Live Voice Party Rooms */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2 min-w-0">
          <Radio className="w-4 h-4 text-pink-400 shrink-0" />
          <h3 className="text-sm font-black text-white truncate">Live Voice Party Rooms</h3>
        </div>
        <button
          onClick={() => {
            playSound('click');
            onCreateRoom();
          }}
          className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 text-white font-bold text-[11px] flex items-center gap-1.5 shadow-md active:scale-95 transition-transform shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create Room</span>
        </button>
      </div>

      {/* User's Own Chatroom Section (shown on top when the user has room(s)) */}
      {myRooms.length > 0 && (
        <section aria-label="My Chatroom" className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <div className="flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <h4 className="text-xs font-bold tracking-wide text-amber-200">
                My Chatroom
              </h4>
            </div>
            {myRooms.length > 1 && (
              <span className="text-[11px] font-medium text-amber-200/70 tabular-nums">
                {myRooms.length} rooms
              </span>
            )}
          </div>
          <div className="space-y-2.5">
            {myRooms.map((roomData) => renderRoomRow(roomData, true))}
          </div>
        </section>
      )}

      {/* All Other Chatrooms */}
      {otherRooms.length > 0 && (
        <section aria-label="All Chatrooms" className="space-y-2">
          {myRooms.length > 0 && (
            <div className="flex items-center justify-between px-0.5 pt-1">
              <h4 className="text-xs font-bold tracking-wide text-purple-200/80">
                All Chatrooms
              </h4>
              <span className="text-[11px] font-medium text-purple-300/65 tabular-nums">
                {otherRooms.length} live
              </span>
            </div>
          )}
          <div className="space-y-2.5">
            {otherRooms.map((roomData) => renderRoomRow(roomData, false))}
          </div>
        </section>
      )}
    </div>
  );
};



