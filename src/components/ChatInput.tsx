import React, { useState } from 'react';
import { Send } from 'lucide-react';
import { playSound } from '../lib/sounds';
import { getUnicodeFontClass } from '../lib/userUtils';
import { Chatroom, RoomCoHost, User } from '../types';
import { canChatroomUserSendMessage, canSendMessage, Room, RoomUser } from '../utils/permissions';

export type ChatMessageSendPayload =
  | string
  | { type: 'sticker'; stickerUrl: string; text?: string };

interface ChatInputProps {
  onSendMessage: (payload: ChatMessageSendPayload) => Promise<boolean | void> | boolean | void;
  currentUser?: (Omit<User, 'role'> & { role?: User['role'] | RoomUser['role'] }) | null;
  currentRoom?: (Chatroom & Partial<Room>) | null;
  authUid?: string | null;
  isRoomLocked?: boolean;
  isPrimaryAdmin?: boolean;
  coHosts?: RoomCoHost[];
  extraSeatedUids?: string[];
  onLockedChatAttempt?: (message: string) => void;
  onRejectedSend?: (message: string) => void;
  onOpenGiftMenu?: () => void;
  isMuted?: boolean;
  onToggleMute?: () => void;
}

const QUICK_EMOJIS = ['💖', '🌹', '🎁', '💎', '⭐', '🔥'];

export const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  currentUser = null,
  currentRoom = null,
  authUid = null,
  isRoomLocked = false,
  isPrimaryAdmin = false,
  coHosts = [],
  extraSeatedUids = [],
  onLockedChatAttempt,
  onRejectedSend,
}) => {
  const [text, setText] = useState('');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const checkPermission = (): boolean => {
    if (!currentUser || !currentRoom) {
      return !isRoomLocked;
    }

    const normalizedProfileUser: User = {
      ...currentUser,
      role:
        currentUser.role === 'admin' || currentUser.role === 'owner'
          ? 'admin'
          : currentUser.role === 'co-host'
            ? 'co-host'
            : 'user',
    };

    if (canChatroomUserSendMessage({
      user: normalizedProfileUser,
      authUid: authUid || currentUser.uid || currentUser.id,
      room: currentRoom,
      isRoomLocked,
      isPrimaryAdmin,
      coHosts,
      extraSeatedUids,
    })) {
      return true;
    }

    const mappedUser: RoomUser = {
      uid: (authUid || currentUser.uid || currentUser.id || '').trim(),
      role:
        currentUser.role === 'admin'
          ? 'admin'
          : currentUser.role === 'owner'
            ? 'owner'
            : 'member',
    };
    const mappedRoom: Room = {
      ownerId:
        currentRoom.ownerId ||
        currentRoom.adminId ||
        currentRoom.hostId ||
        currentRoom.createdBy ||
        currentRoom.hostUid ||
        '',
      admins: currentRoom.admins || currentRoom.adminIds,
      seatedUsers: currentRoom.seatedUsers,
      isLocked: Boolean(currentRoom.isLocked ?? isRoomLocked),
      chatMode: currentRoom.chatMode,
    };

    return canSendMessage(mappedUser, mappedRoom);
  };

  const handleSend = (rawText: string, stickerUrl?: string) => {
    const trimmedText = rawText.trim();
    if (!trimmedText && !stickerUrl) return;

    // Check room/user permission before sending or showing the message
    const allowed = checkPermission();
    if (!allowed) {
      const lockedMsg = 'Room is locked! Join a seat to chat.';
      setErrorBanner(lockedMsg);
      onLockedChatAttempt?.(lockedMsg);
      return;
    }

    setErrorBanner(null);
    playSound('click');
    if (!stickerUrl) {
      setText('');
    }
    const payload: ChatMessageSendPayload = stickerUrl
      ? { type: 'sticker', stickerUrl, text: trimmedText }
      : trimmedText;

    void Promise.resolve(onSendMessage(payload))
      .then((result) => {
        if (result === false) {
          if (!stickerUrl) {
            setText((prev) => (prev ? prev : trimmedText));
          }
          const rejectedMsg = 'Message not sent — please try again.';
          setErrorBanner(rejectedMsg);
          onRejectedSend?.(rejectedMsg);
        }
      })
      .catch(() => {
        if (!stickerUrl) {
          setText((prev) => (prev ? prev : trimmedText));
        }
        const rejectedMsg = 'Message not sent — please try again.';
        setErrorBanner(rejectedMsg);
        onRejectedSend?.(rejectedMsg);
      });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSend(text);
  };

  const handleQuickEmoji = (emoji: string) => {
    handleSend(emoji);
  };

  return (
    <div className="mt-2 mb-3 mx-3 px-1 flex flex-col gap-2.5 select-none z-20 shrink-0">
      {errorBanner && (
        <div className="px-3 py-1.5 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-[11px] font-medium">
          {errorBanner}
        </div>
      )}

      {/* Floating Quick Reaction Emoji Bar */}
      <div className="flex items-center gap-3.5 px-3.5 py-1.5 rounded-full bg-[#1b0833]/90 border border-purple-500/30 w-fit backdrop-blur-md shadow-lg">
        {QUICK_EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => handleQuickEmoji(emoji)}
            className="text-base hover:scale-125 active:scale-95 transition-transform cursor-pointer drop-shadow"
            title={`Send ${emoji}`}
          >
            {emoji}
          </button>
        ))}
      </div>

      {/* Input Field with Send Button inside */}
      <form onSubmit={handleSubmit} className="relative w-full">
        <input
          type="text"
          value={text}
          maxLength={500}
          onChange={(e) => {
            if (errorBanner) setErrorBanner(null);
            setText(e.target.value);
          }}
          placeholder="Say something nice..."
          className={`${getUnicodeFontClass(
            text
          )} w-full pl-4 pr-11 py-2.5 rounded-full bg-[#1e0a38]/90 border border-purple-500/30 text-white text-xs placeholder-purple-300/40 focus:outline-none focus:border-pink-500/60 shadow-inner backdrop-blur-md transition-colors select-text`}
        />

        <button
          type="submit"
          disabled={!text.trim()}
          className={`absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center transition-all ${
            text.trim()
              ? 'bg-gradient-to-tr from-pink-500 to-purple-600 text-white active:scale-90 shadow-md cursor-pointer'
              : 'text-purple-300/50 cursor-default'
          }`}
          title="Send Message"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
