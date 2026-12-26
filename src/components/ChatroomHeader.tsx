import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Heart,
  Lock,
  Minimize2,
  MoreVertical,
  Palette,
  Share2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Chatroom, DMConversation, Message, User } from '../types';
import { isMockSeedUserId } from '../lib/firebase';
import {
  formatCleanRoomName,
  getRoomLockState,
  isPrivateCoupleRoom,
} from '../lib/userUtils';
import { DisplayName } from './DisplayName';
import { playSound } from '../lib/sounds';
import { InviteFriendsSheet } from './InviteFriendsSheet';
import { computeRoomLevelProgress, RoomLevelBadge } from './RoomLevelBadge';
import { RoomPerformanceModal } from './RoomPerformanceModal';

interface ChatroomHeaderProps {
  room: Chatroom;
  roomXp?: number;
  messages?: Message[];
  currentUser?: User;
  onLeaveRoom: () => void;
  onMinimize: () => void;
  isBgmPlaying: boolean;
  onToggleBgm: () => void;
  onOpenMusicModal?: () => void;
  isSpeakerMuted?: boolean;
  onToggleSpeaker?: () => void;
  needsAudioUnlock?: boolean;
  onUnlockAudio?: () => void;
  nowPlayingLabel?: string | null;
  onHostClick?: () => void;
  onOpenOnlineUsers?: () => void;
  dmContacts?: User[];
  dmConversations?: DMConversation[];
  followingContacts?: User[];
  isBirthdayToday?: boolean;
  birthdayCelebrantName?: string;
  isSelfBirthday?: boolean;
  onTriggerBirthdayConfetti?: () => void;
  onOpenRoomThemes?: () => void;
  onSelectUser?: (user: User) => void;
  onInviteUserViaDM?: (
    targetUser: User,
    inviteMessage: string,
    roomId: string
  ) => Promise<void> | void;
}

export const ChatroomHeader: React.FC<ChatroomHeaderProps> = ({
  room,
  roomXp,
  messages = [],
  currentUser,
  onLeaveRoom,
  onMinimize,
  isSpeakerMuted = false,
  onToggleSpeaker,
  needsAudioUnlock = false,
  onUnlockAudio,
  onOpenOnlineUsers,
  dmContacts = [],
  dmConversations = [],
  followingContacts = [],
  isBirthdayToday = false,
  birthdayCelebrantName,
  isSelfBirthday = false,
  onTriggerBirthdayConfetti,
  onOpenRoomThemes,
  onSelectUser,
  onInviteUserViaDM,
}) => {
  const [showShareSheet, setShowShareSheet] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showPerformanceModal, setShowPerformanceModal] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  const resolvedRoomXp = typeof roomXp === 'number' ? roomXp : room.treasureProgress ?? 0;
  const roomLevelProgress = computeRoomLevelProgress(resolvedRoomXp);

  useEffect(() => {
    if (!showMoreMenu) return;
    const handleOutside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (moreMenuRef.current && !moreMenuRef.current.contains(target)) {
        setShowMoreMenu(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowMoreMenu(false);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [showMoreMenu]);

  const onlineMembersMap = new Map<string, User>();
  if (currentUser) {
    const meKey = currentUser.uid || currentUser.id;
    if (meKey && !isMockSeedUserId(meKey)) {
      onlineMembersMap.set(meKey, currentUser);
    }
  }
  for (const seat of room.seats) {
    if (seat.status === 'occupied' && seat.user) {
      const seatKey = seat.user.uid || seat.userId || seat.user.id;
      if (seatKey && !isMockSeedUserId(seatKey) && !onlineMembersMap.has(seatKey)) {
        onlineMembersMap.set(seatKey, seat.user);
      }
    }
  }
  for (const onlineUser of room.onlineUsers || []) {
    const uKey = onlineUser.uid || onlineUser.id;
    if (uKey && !isMockSeedUserId(uKey) && !onlineMembersMap.has(uKey)) {
      onlineMembersMap.set(uKey, onlineUser);
    }
  }
  const liveOnlineMembers = Array.from(onlineMembersMap.values());
  const liveOnlineCount = Math.max(liveOnlineMembers.length, currentUser ? 1 : 0);
  const roomData = room;
  const { isRoomLocked } = getRoomLockState(roomData);
  const isPrivateRoom = isPrivateCoupleRoom(roomData);

  const handleShareRoom = () => {
    playSound('click');
    setShowMoreMenu(false);
    setShowShareSheet(true);
  };

  return (
    <header className="relative flex items-center justify-between h-[56px] shrink-0 px-1 py-0 bg-transparent z-30 select-none">
      {/* Left: Back Arrow + Room Info (NO host DP) */}
      <div className="flex items-center gap-1.5 min-w-0">
        <button
          onClick={() => {
            playSound('click');
            onLeaveRoom();
          }}
          className="w-8 h-8 rounded-full bg-transparent hover:bg-white/10 active:scale-90 transition-all flex items-center justify-center text-white/95 hover:text-white flex-shrink-0 cursor-pointer"
          title="Leave Room"
          aria-label="Leave Room"
        >
          <ArrowLeft className="w-5 h-5 drop-shadow" />
        </button>

        {/* Room Title & Active Users */}
        <div className="flex flex-col min-w-0 flex-1">
          <div className="max-w-[180px] sm:max-w-[235px] overflow-x-auto overflow-y-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <DisplayName
              as="div"
              name={formatCleanRoomName(room.name, 'Nugget Chat Room')}
              className="room-name text-white drop-shadow"
              style={{ fontSize: '18px', paddingTop: '0px', paddingBottom: '0px' }}
            />
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onOpenOnlineUsers?.();
              }}
              className="text-left text-xs font-normal text-white/90 hover:text-white active:opacity-75 transition-opacity leading-tight cursor-pointer whitespace-nowrap"
              title="Click to view live online members"
            >
              {liveOnlineCount} Online
            </button>
            {isPrivateRoom && (
              <span
                className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-rose-500/25 border border-rose-400/50 text-[9px] font-bold text-rose-200"
                title="Private Couple Room — Voice & Chat Only"
              >
                <Heart className="w-2.5 h-2.5 text-rose-300 fill-rose-300 shrink-0" />
                <span>Private</span>
              </span>
            )}
            {isRoomLocked && (
              <span
                className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-[9px] font-bold text-amber-200"
                title="Room Locked — Admin is not on any seat"
              >
                <Lock className="w-2.5 h-2.5 text-amber-300 shrink-0" />
                <span>Locked</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right Controls: Optional Birthday Trigger + Single 3-Dot Menu (Speaker, Share, Minimize) */}
      <div className="flex items-center gap-1.5 flex-shrink-0">
        {/* Birthday Celebration Confetti & Wish Trigger Button (Shown to all users in room) */}
        {isBirthdayToday && onTriggerBirthdayConfetti && (
          <button
            type="button"
            onClick={() => {
              onTriggerBirthdayConfetti();
            }}
            className="px-2 py-1 rounded-full bg-gradient-to-r from-pink-500/35 via-purple-500/35 to-amber-500/35 hover:from-pink-500/55 hover:to-amber-500/55 border border-pink-400/70 text-amber-200 active:scale-95 transition-all flex items-center gap-1 cursor-pointer animate-pulse shadow-[0_0_12px_rgba(236,72,153,0.45)]"
            title={
              isSelfBirthday
                ? 'Celebrate your Birthday with Confetti!'
                : `Tap to wish Happy Birthday to ${birthdayCelebrantName || 'friend'} with animation!`
            }
            aria-label="Birthday Celebration"
          >
            <span className="text-xs">🎂</span>
            <span className="text-[10px] font-bold text-yellow-200 whitespace-nowrap">
              {isSelfBirthday
                ? 'Birthday!'
                : `Wish ${
                    birthdayCelebrantName
                      ? birthdayCelebrantName.split(' ')[0].length > 7
                        ? birthdayCelebrantName.split(' ')[0].slice(0, 6) + '..'
                        : birthdayCelebrantName.split(' ')[0]
                      : 'Bday'
                  }!`}
            </span>
          </button>
        )}

        {/* Room Level Badge (hidden in Private Rooms) */}
        {!isPrivateRoom && (
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setShowMoreMenu(false);
              setShowPerformanceModal(true);
            }}
            className="w-12 h-11 rounded-xl bg-transparent hover:bg-white/10 active:scale-90 transition-all flex items-center justify-center cursor-pointer"
            title={`Room Level ${roomLevelProgress.level} — Performance`}
            aria-label={`Room Level ${roomLevelProgress.level} Performance`}
          >
            <RoomLevelBadge level={roomLevelProgress.level} size="header" />
          </button>
        )}

        {/* 3-Dot Options Menu Container */}
        <div className="relative" ref={moreMenuRef}>
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setShowMoreMenu((prev) => !prev);
            }}
            className={`w-8 h-8 rounded-full transition-all active:scale-90 cursor-pointer flex items-center justify-center relative ${
              showMoreMenu
                ? 'bg-white/15 text-white'
                : needsAudioUnlock
                  ? 'bg-transparent text-amber-300 animate-pulse'
                  : 'bg-transparent text-white/95 hover:text-white hover:bg-white/10'
            }`}
            title="Room Options"
            aria-label="Room Options"
            aria-expanded={showMoreMenu}
          >
            <MoreVertical className="w-5 h-5 drop-shadow" />
            {(needsAudioUnlock || isSpeakerMuted) && (
              <span
                className={`absolute top-1 right-1 w-2 h-2 rounded-full border border-[#120422] ${
                  needsAudioUnlock ? 'bg-amber-400' : 'bg-rose-400'
                }`}
              />
            )}
          </button>

          {showMoreMenu && (
            <div
              role="menu"
              className="absolute right-0 top-full mt-2 w-48 rounded-2xl bg-[#18072b]/95 backdrop-blur-xl border border-purple-400/30 shadow-[0_12px_34px_rgba(0,0,0,0.7)] py-1.5 z-50 overflow-hidden"
            >
              {(onToggleSpeaker || onUnlockAudio) && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    playSound('click');
                    if (needsAudioUnlock && onUnlockAudio) {
                      onUnlockAudio();
                    } else if (onToggleSpeaker) {
                      onToggleSpeaker();
                    }
                    setShowMoreMenu(false);
                  }}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left text-xs font-medium text-white/90 hover:bg-white/10 active:bg-white/15 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {isSpeakerMuted ? (
                      <VolumeX className="w-4 h-4 text-rose-400 shrink-0" />
                    ) : (
                      <Volume2
                        className={`w-4 h-4 shrink-0 ${
                          needsAudioUnlock ? 'text-amber-300' : 'text-emerald-400'
                        }`}
                      />
                    )}
                    <span className="truncate">
                      {needsAudioUnlock
                        ? 'Enable Sound'
                        : isSpeakerMuted
                          ? 'Unmute Speaker'
                          : 'Room Speaker'}
                    </span>
                  </span>
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ${
                      needsAudioUnlock
                        ? 'bg-amber-500/20 text-amber-300'
                        : isSpeakerMuted
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {needsAudioUnlock ? 'TAP' : isSpeakerMuted ? 'OFF' : 'ON'}
                  </span>
                </button>
              )}

              {onOpenRoomThemes && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    playSound('click');
                    setShowMoreMenu(false);
                    onOpenRoomThemes();
                  }}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left text-xs font-medium text-white/90 hover:bg-white/10 active:bg-white/15 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Palette className="w-4 h-4 text-pink-300 shrink-0" />
                    <span className="truncate">Room Themes</span>
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-200 shrink-0">
                    24h 🎂
                  </span>
                </button>
              )}

              <button
                type="button"
                role="menuitem"
                onClick={handleShareRoom}
                className="w-full px-3.5 py-2.5 flex items-center gap-2.5 text-left text-xs font-medium text-white/90 hover:bg-white/10 active:bg-white/15 transition-colors cursor-pointer"
              >
                <Share2 className="w-4 h-4 text-pink-300 shrink-0" />
                <span>Share / Invite</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  playSound('click');
                  setShowMoreMenu(false);
                  onMinimize();
                }}
                className="w-full px-3.5 py-2.5 flex items-center gap-2.5 text-left text-xs font-medium text-white/90 hover:bg-white/10 active:bg-white/15 transition-colors cursor-pointer"
              >
                <Minimize2 className="w-4 h-4 text-purple-300 shrink-0" />
                <span>Minimize Room</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* App-Themed Invite Friends > DM List & Following Sheet */}
      <InviteFriendsSheet
        isOpen={showShareSheet}
        onClose={() => setShowShareSheet(false)}
        room={room}
        currentUser={currentUser}
        dmContacts={dmContacts}
        dmConversations={dmConversations}
        followingContacts={followingContacts}
        onSendRoomInviteDM={onInviteUserViaDM}
      />

      {/* Room Performance (Levels, Level Rewards, Previous Winners & Top Supporters) */}
      <RoomPerformanceModal
        isOpen={showPerformanceModal}
        onClose={() => setShowPerformanceModal(false)}
        room={room}
        roomXp={resolvedRoomXp}
        messages={messages}
        onSelectUser={(targetUser) => {
          setShowPerformanceModal(false);
          onSelectUser?.(targetUser);
        }}
      />
    </header>
  );
};
