import React, { useState, useEffect } from 'react';
import { ArrowRight, Loader2, Mic } from 'lucide-react';
import { Chatroom } from '../types';
import {
  ParsedRoomInvite,
  findMatchingRoomInList,
  formatFallbackRoomTitle,
  formatShortRoomCode,
} from '../lib/roomLinkUtils';
import { fetchRoomByIdFromFirestore, isMockSeedUserId } from '../lib/firebase';
import { formatCleanRoomName, renderUnicodeText } from '../lib/userUtils';

interface RoomInviteCardProps {
  invite: ParsedRoomInvite;
  rooms?: Chatroom[];
  onJoinRoom: (roomId: string) => Promise<void> | void;
  compact?: boolean;
}

export const RoomInviteCard: React.FC<RoomInviteCardProps> = ({
  invite,
  rooms,
  onJoinRoom,
  compact = false,
}) => {
  const [isJoining, setIsJoining] = useState(false);
  const [fetchedRoom, setFetchedRoom] = useState<Chatroom | null>(null);
  const [thumbFailed, setThumbFailed] = useState(false);

  const localRoom = findMatchingRoomInList(invite.roomId, rooms);
  const hasLocalRoom = Boolean(localRoom);
  const resolvedRoom = localRoom || fetchedRoom;

  useEffect(() => {
    setThumbFailed(false);
  }, [invite.roomId, resolvedRoom?.adminPhoto, resolvedRoom?.backgroundUrl]);

  useEffect(() => {
    let active = true;
    if (hasLocalRoom) {
      setFetchedRoom(null);
      return;
    }
    void fetchRoomByIdFromFirestore(invite.roomId)
      .then((remote) => {
        if (active && remote) {
          setFetchedRoom(remote);
        }
      })
      .catch(() => {
        // Ignore transient lookup failures; fallback metadata is shown
      });
    return () => {
      active = false;
    };
  }, [invite.roomId, hasLocalRoom]);

  const computeOnlineCount = (rm: Chatroom | null): number => {
    if (!rm) return 1;
    const uniqueIds = new Set<string>();
    for (const s of rm.seats || []) {
      if (s.status === 'occupied' && s.user) {
        const uid = s.user.uid || s.userId || s.user.id;
        if (uid && !isMockSeedUserId(uid)) {
          uniqueIds.add(uid);
        }
      }
    }
    for (const u of rm.onlineUsers || []) {
      const uid = u.uid || u.id;
      if (uid && !isMockSeedUserId(uid)) {
        uniqueIds.add(uid);
      }
    }
    if (uniqueIds.size > 0) return uniqueIds.size;
    if (typeof rm.activeUsersCount === 'number' && rm.activeUsersCount > 0) {
      return Math.min(25, rm.activeUsersCount);
    }
    return 1;
  };

  const roomTitle =
    resolvedRoom?.name ||
    resolvedRoom?.roomName ||
    formatFallbackRoomTitle(invite.roomId);
  const shortCode = formatShortRoomCode(resolvedRoom?.id || invite.roomId);
  const onlineCount = computeOnlineCount(resolvedRoom);

  const seatedHostOrSpeaker = resolvedRoom?.seats?.find(
    (s) => s.status === 'occupied' && (s.user?.frontDP || s.user?.avatar)
  )?.user;

  const roomCoverThumb =
    resolvedRoom?.adminPhoto ||
    seatedHostOrSpeaker?.frontDP ||
    seatedHostOrSpeaker?.avatar ||
    resolvedRoom?.backgroundUrl ||
    '';

  const effectiveInviteText =
    invite.noteText ||
    [
      `Hey! Join my live chatroom "${roomTitle}" on Nugget Party! 🎙️✨`,
      `Let's talk, listen to music & have fun together! 🎧`,
      `Tap the link below to join 👇`,
    ].join('\n');

  const handleCardTap = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isJoining) return;

    // Close active keyboard immediately
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    setIsJoining(true);
    try {
      await onJoinRoom(invite.roomId);
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <div
      className={`flex flex-col gap-2 ${
        compact ? 'min-w-[225px] max-w-[265px]' : 'min-w-[235px] max-w-[285px]'
      }`}
    >
      {/* ShareChat-Style Embedded Link Preview Header */}
      <div
        role="button"
        tabIndex={0}
        onClick={handleCardTap}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            void handleCardTap(e as unknown as React.MouseEvent);
          }
        }}
        className="w-full rounded-xl bg-[#09152b]/90 hover:bg-[#0d1e3d] border border-[#1E90FF]/40 p-2.5 flex items-center gap-2.5 transition-colors cursor-pointer text-left"
      >
        {/* Room / Host Cover Thumbnail */}
        <div className="relative w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-gradient-to-br from-[#1E90FF] via-indigo-600 to-purple-700 flex items-center justify-center border border-white/15">
          {roomCoverThumb && !thumbFailed ? (
            <img
              src={roomCoverThumb}
              alt={roomTitle}
              onError={() => setThumbFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <Mic className="w-5 h-5 text-white drop-shadow" />
          )}
          <div className="absolute bottom-1 right-1 w-4 h-4 rounded-md bg-black/75 flex items-center justify-center">
            <Mic className="w-2.5 h-2.5 text-[#1E90FF]" />
          </div>
        </div>

        {/* Clean Unboxed Metadata Stack */}
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-medium text-[#8cc8ff] truncate">
            Nugget Party · Voice Chatroom
          </div>
          <div className="room-name text-xs sm:text-[13px] font-bold text-white truncate mt-0.5">
            {renderUnicodeText(formatCleanRoomName(roomTitle, 'Voice Chatroom'))}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-[#bfe0ff]/90 mt-0.5 truncate font-variant-numeric tabular-nums">
            <span>{onlineCount}/25 Online</span>
          </div>
        </div>
      </div>

      {/* Auto-Generated Multi-Line ShareChat Invite Copy */}
      <p className="text-xs font-normal text-white/95 whitespace-pre-line leading-relaxed break-words">
        {renderUnicodeText(effectiveInviteText)}
      </p>

      {/* Clickable Blue HTTPS Room Link (#1E90FF + underline) */}
      <button
        type="button"
        onClick={handleCardTap}
        className="inline-flex items-center gap-1 text-left text-xs font-semibold text-[#1E90FF] underline decoration-[#1E90FF] underline-offset-2 hover:opacity-90 break-all cursor-pointer"
      >
        <span className="shrink-0 no-underline" aria-hidden="true">
          🎤
        </span>
        <span className="break-all line-clamp-2">{invite.displayLink}</span>
      </button>

      {/* Primary Join Chatroom Action Button */}
      <button
        type="button"
        onClick={handleCardTap}
        disabled={isJoining}
        className="mt-0.5 w-full py-2 px-4 rounded-xl bg-[#1E90FF] hover:bg-[#187bcd] active:scale-[0.98] disabled:opacity-75 text-white text-xs font-bold tracking-wide shadow-md flex items-center justify-center gap-1.5 transition-all cursor-pointer"
      >
        {isJoining ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            <span className="truncate">Joining room...</span>
          </>
        ) : (
          <>
            <span className="truncate">Join Chatroom</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </>
        )}
      </button>
    </div>
  );
};
