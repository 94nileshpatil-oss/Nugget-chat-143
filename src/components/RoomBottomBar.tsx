import React, { useState, useEffect, useMemo, useRef } from 'react';
import { CalendarPlus, Sparkles, Volume2, Flame, Headphones, Lock, MessageSquareOff } from 'lucide-react';
import { Chatroom, Gift, User } from '../types';
import { auth, isMockSeedUserId, isPrimaryAdminIdentity } from '../lib/firebase';
import {
  getEligibleGiftRecipients,
  getRoomLockState,
  getUnicodeFontClass,
  isPrivateCoupleRoom,
} from '../lib/userUtils';
import { canChatroomUserSendMessage } from '../utils/permissions';
import { playSound } from '../lib/sounds';
import { RoomStickerDrawer } from './RoomStickerDrawer';
import { SpecialReactionIcon } from './SpecialReactionIcon';
import { SpecialReactionsDrawer } from './SpecialReactionsDrawer';
import { SpecialStageEffectType } from './SpecialStageEffectOverlay';
import { AUDIO_EMOJI_ITEMS, AudioEmojiArt } from './AudioEmojiDrawer';

interface QuickGiftBarItem {
  id: string;
  name: string;
  price: number;
  originalPrice: number;
  giftPayload: Gift;
  renderGraphic: () => React.ReactNode;
}

export type AdminMoreMenuOption =
  | 'Create Event'
  | 'Special Stickers'
  | 'Animated Stickers';

interface RoomBottomBarProps {
  currentUser?: User | null;
  room?: Chatroom | null;
  isRoomAdmin?: boolean;
  isRoomOwner?: boolean;
  canBypassChatLock?: boolean;
  onLockedChatAttempt?: () => void;
  pendingSeatRequests?: string[];
  onOpenSeatRequests?: () => void;
  hasMyPendingSeatRequest?: boolean;
  onSendMessage: (
    payload: string | { type: 'sticker'; stickerUrl: string; text?: string }
  ) => void | Promise<boolean | void>;
  onSendQuickGift: (
    gift: Gift,
    receiver?: User | null
  ) => Promise<boolean> | boolean | void;
  onOpenGiftMenu: () => void;
  onToggleSeat: () => void;
  onOpenPkBattle: () => void;
  hasActivePkBattle?: boolean;
  hasPendingPkRequest?: boolean;
  onToggleMusic: () => void;
  isBgmPlaying: boolean;
  onOpenTimer: () => void;
  onOpenMore: () => void;
  onSelectAdminMenuOption?: (option: AdminMoreMenuOption) => void;
  treasureProgressRatio?: number;
  hasSeatedSelf?: boolean;
  isMuted?: boolean;
  isLocalSpeaking?: boolean;
  onToggleMic?: () => void;
  onTriggerLiveReaction?: (emojiId: string) => void;
  onTriggerStageEffect?: (effectType: SpecialStageEffectType) => void;
}

const GoldCoinBadge: React.FC = () => (
  <svg
    viewBox="0 0 24 24"
    className="w-3.5 h-3.5 shrink-0 drop-shadow-sm"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="11" fill="#F59E0B" />
    <circle cx="12" cy="12" r="8.8" fill="#FBBF24" />
    <path
      d="M12 6.8c-1.8 1.5-2.6 3.5-2.2 5.7.4 1.6 1.5 2.9 2.2 3.5.7-.6 1.8-1.9 2.2-3.5.4-2.2-.4-4.2-2.2-5.7z"
      fill="#D97706"
    />
    <path
      d="M9.5 13.2c1.1-.4 2-.2 2.5.4.5-.6 1.4-.8 2.5-.4"
      stroke="#FEF3C7"
      strokeWidth="1.1"
      strokeLinecap="round"
      fill="none"
    />
  </svg>
);

const QUICK_GIFT_ITEMS: QuickGiftBarItem[] = [
  {
    id: 'quick-gift-rose',
    name: 'Rose',
    price: 9,
    originalPrice: 10,
    giftPayload: {
      id: 'quick-rose',
      name: 'Rose',
      cost: 9,
      icon: '🌹',
      animationType: 'heart',
    },
    renderGraphic: () => (
      <svg viewBox="0 0 40 40" className="w-7 h-7 shrink-0 drop-shadow">
        <path
          d="M20 23v14"
          stroke="#22C55E"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M20 30c-3.5-1-5.5-3-6-5 2.5-.3 4.8.8 6 3.2z"
          fill="#16A34A"
        />
        <path
          d="M20 28c3.5-1.2 5.5-2.8 6.2-4.8-2.5-.2-4.8.9-6.2 3.2z"
          fill="#4ADE80"
        />
        <ellipse cx="20" cy="15" rx="10.5" ry="8.5" fill="#BE123C" />
        <path
          d="M10.5 14c0-5 4.2-8.5 9.5-8.5s9.5 3.5 9.5 8.5c0 4.5-4.2 8-9.5 8s-9.5-3.5-9.5-8z"
          fill="#E11D48"
        />
        <ellipse cx="20" cy="13.2" rx="6.8" ry="5" fill="#F43F5E" />
        <path
          d="M15.5 12.8c1.5-2.5 7.5-2.5 9 0-1.5 2.4-7.5 2.4-9 0z"
          fill="#FB7185"
        />
        <ellipse cx="20" cy="12.2" rx="3.2" ry="2" fill="#9F1239" />
      </svg>
    ),
  },
  {
    id: 'quick-gift-lips',
    name: 'Lips',
    price: 9,
    originalPrice: 10,
    giftPayload: {
      id: 'quick-lips',
      name: 'Lips',
      cost: 9,
      icon: '💋',
      animationType: 'heart',
    },
    renderGraphic: () => (
      <svg viewBox="0 0 44 38" className="w-8 h-7 shrink-0 drop-shadow">
        {/* Upper Lip */}
        <path
          d="M5 19.5C9.5 11.5 15.2 10 19 14c1.3 1.3 2.7 1.3 4 0 3.8-4 9.5-2.5 14 5.5-6.2 1.2-11.2 2-16 2s-9.8-.8-16-2z"
          fill="#FF1E7A"
        />
        {/* Lower Lip */}
        <path
          d="M5 19.5c5.2 9.8 11.5 13 16 13s10.8-3.2 16-13c-5.8 2.2-10.8 3-16 3s-10.2-.8-16-3z"
          fill="#E11D68"
        />
        {/* Lip Center Parting Line */}
        <path
          d="M5.5 19.6c5.5 1.8 10.7 2.4 15.5 2.4s10-.6 15.5-2.4"
          stroke="#880E4F"
          strokeWidth="1.2"
          fill="none"
        />
        {/* Glossy Highlight */}
        <path
          d="M13 24.5c2.5 1.6 6 2 9.2 1.2"
          stroke="#FBCFE8"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />
        <ellipse cx="14.5" cy="14.5" rx="2.5" ry="1.1" fill="#F9A8D4" />
      </svg>
    ),
  },
  {
    id: 'quick-gift-krishna',
    name: 'Jai Shri Krishna',
    price: 103,
    originalPrice: 121,
    giftPayload: {
      id: 'quick-jai-shri-krishna',
      name: 'Jai Shri Krishna',
      cost: 103,
      icon: '🪈',
      animationType: 'crown',
    },
    renderGraphic: () => (
      <svg viewBox="0 0 54 38" className="w-9 h-7 shrink-0 drop-shadow">
        <ellipse cx="40" cy="10" rx="5.5" ry="7.5" fill="#10B981" transform="rotate(22 40 10)" />
        <ellipse cx="40" cy="10" rx="3.2" ry="4.5" fill="#0284C7" transform="rotate(22 40 10)" />
        <circle cx="40" cy="10.5" r="1.8" fill="#1E1B4B" />
        <line x1="10" y1="21" x2="46" y2="19" stroke="#FBBF24" strokeWidth="2.2" strokeLinecap="round" />
        <text
          x="22"
          y="16"
          textAnchor="middle"
          fill="#38BDF8"
          fontSize="10.5"
          fontWeight="900"
        >
          जय
        </text>
        <text
          x="27"
          y="32"
          textAnchor="middle"
          fill="#FBBF24"
          fontSize="10.5"
          fontWeight="900"
        >
          श्री कृष्णा
        </text>
      </svg>
    ),
  },
  {
    id: 'quick-gift-gola',
    name: 'Pink Sundae',
    price: 19,
    originalPrice: 22,
    giftPayload: {
      id: 'quick-ice-cream',
      name: 'Pink Sundae',
      cost: 19,
      icon: '🍧',
      animationType: 'sparkle',
    },
    renderGraphic: () => (
      <svg viewBox="0 0 40 40" className="w-7 h-7 shrink-0 drop-shadow">
        <g transform="rotate(-24 20 21)">
          {/* Stick */}
          <line x1="20" y1="4" x2="20" y2="12" stroke="#FDE68A" strokeWidth="2.6" strokeLinecap="round" />
          {/* Pink Ice Scoop */}
          <ellipse cx="20" cy="15" rx="7.5" ry="6" fill="#F472B6" />
          <ellipse cx="18.5" cy="13.5" rx="4.5" ry="2.8" fill="#FBCFE8" />
          {/* Glass Cup */}
          <path d="M12.5 16.5L15 33h10l2.5-16.5H12.5z" fill="#EC4899" stroke="#F9A8D4" strokeWidth="1.2" />
          <path d="M14.5 21h11l-1.2 9.5h-8.6L14.5 21z" fill="#BE185D" />
        </g>
      </svg>
    ),
  },
  {
    id: 'quick-gift-heart',
    name: 'Love Heart',
    price: 45,
    originalPrice: 52,
    giftPayload: {
      id: 'quick-love-heart',
      name: 'Love Heart',
      cost: 45,
      icon: '💖',
      animationType: 'heart',
    },
    renderGraphic: () => (
      <svg viewBox="0 0 40 40" className="w-7 h-7 shrink-0 drop-shadow">
        <path
          d="M20 33s-11-6.8-11-15.2C9 13.2 12.5 10 16.5 10c2.4 0 4.4 1.2 3.5 3.2-.9-2 1.1-3.2 3.5-3.2 4 0 7.5 3.2 7.5 7.8C31 26.2 20 33 20 33z"
          fill="#F43F5E"
        />
        <circle cx="15" cy="15.5" r="2" fill="#FDA4AF" opacity="0.8" />
      </svg>
    ),
  },
  {
    id: 'quick-gift-crown',
    name: 'Royal Crown',
    price: 199,
    originalPrice: 235,
    giftPayload: {
      id: 'quick-royal-crown',
      name: 'Royal Crown',
      cost: 199,
      icon: '👑',
      animationType: 'crown',
    },
    renderGraphic: () => (
      <svg viewBox="0 0 40 40" className="w-7 h-7 shrink-0 drop-shadow">
        <path
          d="M7 28L9.5 14l7 6L20 11l3.5 9 7-6L33 28H7z"
          fill="#FBBF24"
          stroke="#F59E0B"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <rect x="7" y="28" width="26" height="4" rx="1.5" fill="#D97706" />
        <circle cx="20" cy="22" r="2" fill="#EF4444" />
      </svg>
    ),
  },
  {
    id: 'quick-gift-bday-cake',
    name: 'Bday Cake',
    price: 99,
    originalPrice: 120,
    giftPayload: {
      id: 'g-bday-cake',
      name: 'Birthday Cake',
      cost: 99,
      icon: '🎂',
      animationType: 'sparkle',
    },
    renderGraphic: () => (
      <span className="text-2xl drop-shadow select-none flex items-center justify-center">🎂</span>
    ),
  },
];

const ADMIN_MORE_OPTIONS: {
  id: string;
  label: AdminMoreMenuOption;
  icon: React.ReactNode;
}[] = [
  {
    id: 'create-event',
    label: 'Create Event',
    icon: <CalendarPlus className="w-4 h-4 text-pink-400 shrink-0" />,
  },
  {
    id: 'special-stickers',
    label: 'Special Stickers',
    icon: <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />,
  },
  {
    id: 'animated-stickers',
    label: 'Animated Stickers',
    icon: <Flame className="w-4 h-4 text-purple-400 shrink-0" />,
  },
];

const QUICK_EMOJIS = [
  { id: 'em-1', symbol: '👏' },
  { id: 'em-2', symbol: '🔥' },
  { id: 'em-3', symbol: '😂' },
  { id: 'em-4', symbol: '❤️' },
  { id: 'em-5', symbol: '😢' },
  { id: 'em-6', symbol: '😡' },
  { id: 'em-7', symbol: '😊' },
  { id: 'em-8', symbol: '😜' },
];

const QUICK_ANIMATED_REACTION_IDS = ['heart', 'clap', 'laugh', 'kiss', 'fire', 'party'] as const;

export const RoomBottomBar: React.FC<RoomBottomBarProps> = ({
  currentUser,
  room,
  isRoomAdmin,
  isRoomOwner,
  canBypassChatLock,
  onLockedChatAttempt,
  pendingSeatRequests = [],
  onOpenSeatRequests,
  hasMyPendingSeatRequest = false,
  onSendMessage,
  onSendQuickGift,
  onOpenGiftMenu,
  onToggleSeat,
  onOpenPkBattle,
  hasActivePkBattle = false,
  hasPendingPkRequest = false,
  onToggleMusic,
  isBgmPlaying,
  onOpenTimer,
  onOpenMore,
  onSelectAdminMenuOption,
  treasureProgressRatio = 0.68,
  hasSeatedSelf = false,
  onTriggerLiveReaction,
  onTriggerStageEffect,
}) => {
  const bottomBarRef = useRef<HTMLDivElement | null>(null);
  const isSendingCommentRef = useRef<boolean>(false);
  const lastCommentDispatchRef = useRef<{ text: string; atMs: number }>({
    text: '',
    atMs: 0,
  });
  const lastStickerDispatchRef = useRef<{ token: string; atMs: number }>({
    token: '',
    atMs: 0,
  });
  const quickGiftCooldownUntilRef = useRef<number>(0);
  const isSendingQuickGiftRef = useRef<boolean>(false);
  const [text, setText] = useState('');
  const [showAdminMoreMenu, setShowAdminMoreMenu] = useState(false);
  const [memberTray, setMemberTray] = useState<'emoji' | 'sticker' | 'special' | null>(null);
  const [selectedQuickGiftId, setSelectedQuickGiftId] = useState<string | null>(null);
  const [selectedRecipientId, setSelectedRecipientId] = useState<string | null>(null);
  const [isSendingQuickGift, setIsSendingQuickGift] = useState(false);
  const [failedAvatarIds, setFailedAvatarIds] = useState<Record<string, boolean>>({});

  const roomData = room;
  const fallbackUserId =
    currentUser?.uid && !isMockSeedUserId(currentUser.uid)
      ? currentUser.uid
      : currentUser?.id && !isMockSeedUserId(currentUser.id)
        ? currentUser.id
        : undefined;
  const currentUserId = auth.currentUser?.uid || fallbackUserId; // jo app chala raha hai
  const adminId =
    roomData?.adminId ||
    roomData?.hostId ||
    roomData?.createdBy ||
    roomData?.hostUid ||
    roomData?.ownerId; // room ka admin

  // Room-specific isAdmin check ONLY (guard against undefined === undefined)
  const isAdmin =
    isRoomAdmin ??
    Boolean(
      currentUserId &&
        ((adminId && currentUserId === adminId) ||
          (Array.isArray(roomData?.admins) && roomData.admins.includes(currentUserId)) ||
          (Array.isArray(roomData?.adminIds) && roomData.adminIds.includes(currentUserId)))
    );

  const resolvedIsRoomOwner =
    isRoomOwner ??
    Boolean(
      currentUserId &&
        ((adminId && currentUserId === adminId) ||
          (roomData?.id === 'room-101' && currentUser?.role === 'admin'))
    );

  const isPrimaryAdminUser = Boolean(
    currentUserId === 'Clk11cT9GfYHFpJflA7adElb1k23' ||
      isPrimaryAdminIdentity(
        currentUser?.email ||
          currentUser?.googleEmail ||
          (auth.currentUser?.uid === currentUserId ? auth.currentUser?.email : null),
        auth.currentUser?.uid === currentUserId ? auth.currentUser?.providerData : null
      )
  );

  const { isRoomLocked } = getRoomLockState(roomData);
  const canChatViaPermissions = canChatroomUserSendMessage({
    user: currentUser,
    authUid: currentUserId,
    room: roomData,
    isRoomLocked,
    isPrimaryAdmin: isPrimaryAdminUser,
    extraSeatedUids: hasSeatedSelf && currentUserId ? [currentUserId] : [],
  });
  // Room Owner, Primary Admin, role === 'admin', room admins, Co-Hosts, and seated users (when seat-only/locked) can chat
  const resolvedCanBypassChatLock = Boolean(
    canBypassChatLock ||
      resolvedIsRoomOwner ||
      isAdmin ||
      isPrimaryAdminUser ||
      currentUser?.role === 'admin' ||
      (currentUserId &&
        ((Array.isArray(roomData?.admins) && roomData.admins.includes(currentUserId)) ||
          (Array.isArray(roomData?.adminIds) && roomData.adminIds.includes(currentUserId))))
  );
  const isChatLockedForUser = !(resolvedCanBypassChatLock || canChatViaPermissions);
  const isPrivateRoom = isPrivateCoupleRoom(roomData);

  const eligibleRecipients = useMemo(
    () => getEligibleGiftRecipients(roomData, currentUser, currentUserId),
    [roomData, currentUser, currentUserId]
  );

  const selectedQuickGift = useMemo(
    () => QUICK_GIFT_ITEMS.find((item) => item.id === selectedQuickGiftId) || null,
    [selectedQuickGiftId]
  );

  const activeRecipient = useMemo(() => {
    if (eligibleRecipients.length === 0) return null;
    if (selectedRecipientId) {
      const matched = eligibleRecipients.find(
        (u) => (u.uid || u.id) === selectedRecipientId
      );
      if (matched) return matched;
    }
    return eligibleRecipients[0];
  }, [eligibleRecipients, selectedRecipientId]);

  useEffect(() => {
    setShowAdminMoreMenu(false);
    setMemberTray(null);
    setSelectedQuickGiftId(null);
    setSelectedRecipientId(null);
  }, [room?.id, adminId, currentUserId, isAdmin]);

  useEffect(() => {
    if (isChatLockedForUser) {
      setMemberTray(null);
    }
    if (isPrivateRoom) {
      setSelectedQuickGiftId(null);
    }
  }, [isChatLockedForUser, isPrivateRoom]);

  useEffect(() => {
    if (!memberTray) return;
    const handleOutsideTrayTap = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && bottomBarRef.current && !bottomBarRef.current.contains(target)) {
        setMemberTray(null);
      }
    };
    document.addEventListener('pointerdown', handleOutsideTrayTap);
    return () => {
      document.removeEventListener('pointerdown', handleOutsideTrayTap);
    };
  }, [memberTray]);

  useEffect(() => {
    if (!selectedQuickGiftId) return;
    const handleOutsidePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && bottomBarRef.current && !bottomBarRef.current.contains(target)) {
        setSelectedQuickGiftId(null);
      }
    };
    document.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown);
    };
  }, [selectedQuickGiftId]);

  const sendComment = (e?: React.FormEvent | React.MouseEvent) => {
    if (e) e.preventDefault();
    if (isChatLockedForUser) {
      playSound('click');
      onLockedChatAttempt?.();
      return;
    }
    const outgoing = text.trim();
    if (!outgoing) return;
    const nowMs = Date.now();
    if (
      lastCommentDispatchRef.current.text === outgoing &&
      nowMs - lastCommentDispatchRef.current.atMs < 350
    ) {
      return;
    }
    lastCommentDispatchRef.current = { text: outgoing, atMs: nowMs };
    playSound('click');
    // 0-second UX: clear input immediately while Firestore write runs in background
    setText('');
    void Promise.resolve(onSendMessage(outgoing))
      .then((sent) => {
        if (sent === false) {
          setText((prev) => (prev ? prev : outgoing));
        }
      })
      .catch(() => {
        setText((prev) => (prev ? prev : outgoing));
      });
  };

  const normalizedArc = Math.min(1, Math.max(0.22, treasureProgressRatio));
  const circleRadius = 21;
  const circleCircumference = 2 * Math.PI * circleRadius;
  const strokeDashoffset = circleCircumference * (1 - normalizedArc);

  const renderGiftCircleButton = (sizeClass: string) => (
    <button
      type="button"
      onClick={() => {
        playSound('click');
        onOpenGiftMenu();
      }}
      className={`relative ${sizeClass} flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer`}
      title="Open Gifts"
    >
      <svg
        viewBox="0 0 48 48"
        className="absolute inset-0 w-full h-full -rotate-90"
        aria-hidden="true"
      >
        <circle cx="24" cy="24" r="21" fill="#181d2c" />
        <circle
          cx="24"
          cy="24"
          r={circleRadius}
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="2.8"
        />
        <circle
          cx="24"
          cy="24"
          r={circleRadius}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeDasharray={circleCircumference}
          strokeDashoffset={strokeDashoffset}
        />
      </svg>

      <svg
        viewBox="0 0 32 32"
        className="relative z-10 w-7 h-7 drop-shadow-sm"
        aria-hidden="true"
      >
        <path
          d="M16 10c-2.2-3.5-6.2-3.2-6.2-.4 0 2 3.2 2.4 6.2.4zm0 0c2.2-3.5 6.2-3.2 6.2-.4 0 2-3.2 2.4-6.2.4z"
          fill="#FBBF24"
          stroke="#F59E0B"
          strokeWidth="1"
        />
        <rect x="6" y="10" width="20" height="4.8" rx="1.4" fill="#FF2E4C" />
        <rect x="7.5" y="14.8" width="17" height="11.5" rx="1.8" fill="#EF233C" />
        <rect x="14.2" y="10" width="3.6" height="16.3" fill="#FBBF24" />
      </svg>
    </button>
  );

  return (
    <div
      ref={bottomBarRef}
      className="relative w-full bg-[#1a1f2f] shrink-0 z-30 select-none border-t border-[#252b3d]"
    >
      {/* Horizontal Emoji Shortcut Bar + Quick 2s Animated Reactions (Toggled open/close by smiley button) */}
      {!isChatLockedForUser && memberTray === 'emoji' && (
        <div className="w-full bg-[#131927] border-b border-white/10 select-none">
          <div className="px-3 py-2 flex items-center justify-between">
            {QUICK_EMOJIS.map((em) => (
              <button
                key={em.id}
                type="button"
                onClick={() => {
                  playSound('click');
                  setText((prev) => `${prev}${em.symbol}`);
                }}
                className="p-1 flex items-center justify-center text-2xl hover:scale-125 active:scale-90 transition-transform cursor-pointer select-none"
                title={`Emoji ${em.symbol}`}
              >
                {em.symbol}
              </button>
            ))}
          </div>

          {onTriggerLiveReaction && (
            <div className="px-3 py-1.5 border-t border-white/8 flex items-center justify-between gap-2 bg-[#101522]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-pink-300/85 shrink-0">
                Live 2s
              </span>
              <div className="flex items-center justify-between flex-1 max-w-[260px] gap-1">
                {QUICK_ANIMATED_REACTION_IDS.map((reactionId) => {
                  const emojiItem = AUDIO_EMOJI_ITEMS.find((e) => e.id === reactionId);
                  if (!emojiItem) return null;
                  return (
                    <button
                      key={`quick-rx-${emojiItem.id}`}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        onTriggerLiveReaction(emojiItem.id);
                      }}
                      className="w-8 h-8 rounded-lg bg-[#1c2336] hover:bg-[#27314a] border border-white/10 p-1 flex items-center justify-center hover:scale-110 active:scale-90 transition-transform cursor-pointer"
                      title={`Trigger ${emojiItem.name} (2s)`}
                      aria-label={`Trigger ${emojiItem.name}`}
                    >
                      <AudioEmojiArt emoji={emojiItem} className="w-full h-full" />
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setMemberTray('special');
                }}
                className="px-2 py-1 rounded-lg bg-pink-500/15 hover:bg-pink-500/25 border border-pink-400/35 text-[10px] font-semibold text-pink-200 shrink-0 active:scale-95 transition-all cursor-pointer"
                title="Open all animated reactions"
              >
                More
              </button>
            </div>
          )}
        </div>
      )}

      {/* 1. TOP QUICK GIFT BAR (Hidden in Private Couple Rooms or while Sticker / Emoji / Special Drawer is open) */}
      {!isPrivateRoom &&
        memberTray !== 'sticker' &&
        memberTray !== 'emoji' &&
        memberTray !== 'special' && (
        <div className="bg-[#171e30] border-b border-white/10 py-1 px-1.5 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex items-center min-w-max">
            {QUICK_GIFT_ITEMS.map((item, idx) => {
              const isSelectedGift = selectedQuickGiftId === item.id;
              return (
                <React.Fragment key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setShowAdminMoreMenu(false);
                      setMemberTray(null);
                      setSelectedQuickGiftId((prev) => (prev === item.id ? null : item.id));
                    }}
                    className={`flex items-center gap-1 px-2 py-1 rounded-lg transition-all ${
                      isSelectedGift
                        ? 'bg-white shadow-sm active:scale-95 cursor-pointer'
                        : 'hover:bg-white/5 active:scale-95 cursor-pointer'
                    }`}
                    title={`Select ${item.name} (${item.price} Coins)`}
                  >
                    {item.renderGraphic()}
                    <GoldCoinBadge />
                    <span
                      className={`font-extrabold text-[13px] leading-none tracking-tight tabular-nums ${
                        isSelectedGift ? 'text-[#111827]' : 'text-white'
                      }`}
                    >
                      {item.price}
                    </span>
                    <span
                      className={`line-through text-[10.5px] font-medium leading-none tabular-nums ${
                        isSelectedGift ? 'text-[#64748B]' : 'text-white/75'
                      }`}
                    >
                      {item.originalPrice}
                    </span>
                  </button>

                  {idx < QUICK_GIFT_ITEMS.length - 1 && (
                    <span className="text-white/55 text-xs font-light mx-1 select-none">
                      |
                    </span>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. BOTTOM BAR: Quick Gift Recipient Selector OR Conditional Admin/Member Layout */}
      {!isPrivateRoom && selectedQuickGift ? (
        <div className="flex items-center justify-between gap-2.5 px-3 py-2 min-h-[62px] bg-[#141928]">
          {/* Horizontal Scrollable Recipient User Avatars */}
          <div className="flex-1 min-w-0 flex items-center gap-3 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden py-0.5">
            {eligibleRecipients.length > 0 ? (
              eligibleRecipients.map((recipient) => {
                const recipientKey = (recipient.uid || recipient.id).trim();
                const activeKey = activeRecipient
                  ? (activeRecipient.uid || activeRecipient.id).trim()
                  : '';
                const isSelectedRecipient = recipientKey === activeKey;
                const fallbackAvatar = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                  recipient.name || 'U'
                )}`;
                const avatarSrc = failedAvatarIds[recipientKey]
                  ? fallbackAvatar
                  : recipient.frontDP || recipient.avatar || fallbackAvatar;

                return (
                  <button
                    key={recipientKey}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setSelectedRecipientId(recipientKey);
                    }}
                    className={`rounded-full overflow-hidden shrink-0 transition-all cursor-pointer ${
                      isSelectedRecipient
                        ? 'w-[46px] h-[46px] border-[3.5px] border-[#6D8CFF] shadow-[0_0_10px_rgba(109,140,255,0.45)]'
                        : 'w-[38px] h-[38px] border-[1.8px] border-white/95 opacity-95 hover:opacity-100 active:scale-95'
                    }`}
                    title={`Select ${recipient.name}`}
                  >
                    <img
                      src={avatarSrc}
                      alt={recipient.name}
                      onError={() =>
                        setFailedAvatarIds((prev) => ({
                          ...prev,
                          [recipientKey]: true,
                        }))
                      }
                      className="w-full h-full object-cover rounded-full"
                    />
                  </button>
                );
              })
            ) : (
              <span className="text-xs text-white/65 truncate pl-1">
                Sirf audio seat par baithe user ko hi gift send hoga...
              </span>
            )}
          </div>

          {/* Right Cornflower-Blue Circular Send Button */}
          <button
            type="button"
            disabled={isSendingQuickGift}
            onClick={() => {
              console.log('SEND DABA - SELECTED:', selectedQuickGift?.name || selectedQuickGift);
              console.log('SELECTED TYPE:', typeof selectedQuickGift, selectedQuickGift);
              if (!selectedQuickGift || isSendingQuickGiftRef.current) return;
              const nowMs = Date.now();
              if (nowMs < quickGiftCooldownUntilRef.current) return;
              quickGiftCooldownUntilRef.current = nowMs + 240;
              playSound('click');
              isSendingQuickGiftRef.current = true;
              setIsSendingQuickGift(true);
              void (async () => {
                try {
                  const res = await onSendQuickGift(
                    selectedQuickGift.giftPayload,
                    activeRecipient || null
                  );
                  if (res !== false) {
                    setSelectedQuickGiftId(null);
                  }
                } finally {
                  isSendingQuickGiftRef.current = false;
                  setIsSendingQuickGift(false);
                }
              })();
            }}
            className={`w-[42px] h-[42px] rounded-full bg-gradient-to-br from-[#7696FF] to-[#5273FF] flex items-center justify-center shrink-0 shadow-[0_2px_10px_rgba(82,115,255,0.45)] transition-all ${
              isSendingQuickGift
                ? 'opacity-75 cursor-wait'
                : eligibleRecipients.length === 0 || !activeRecipient
                  ? 'opacity-50 cursor-pointer active:scale-95'
                  : 'hover:brightness-105 active:scale-90 cursor-pointer'
            }`}
            title={
              isSendingQuickGift
                ? `Sending ${selectedQuickGift.name}...`
                : activeRecipient
                  ? `Send ${selectedQuickGift.name} to ${activeRecipient.name}`
                  : `Send ${selectedQuickGift.name}`
            }
          >
            {isSendingQuickGift ? (
              <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
            ) : (
              <svg
                viewBox="0 0 32 32"
                className="w-5 h-5 text-white translate-x-[1px]"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M5.4 5.8c-.8-.4-1.7.4-1.4 1.3l3.1 7.6 11.4 1.3-11.4 1.3-3.1 7.6c-.3.9.6 1.7 1.4 1.3l22.2-9.2c.9-.4.9-1.6 0-2L5.4 5.8z" />
              </svg>
            )}
          </button>
        </div>
      ) : (
        /* ================= UNIFIED 72px SINGLE-ROW CHAT INPUT BAR ================= */
        <form
          onSubmit={sendComment}
          style={{ height: '72px', padding: '10px' }}
          className="flex items-center gap-2 bg-[#1a1f2f] w-full"
        >
          {/* 1. Gift Button (56x56px, Hidden in Private Couple Rooms) */}
          {!isPrivateRoom && renderGiftCircleButton('w-[56px] h-[56px]')}

          {/* 2. Type Input (flex-1, height 48px, fontSize 16px, borderRadius 14px) */}
          <div
            onClick={() => {
              if (isChatLockedForUser) {
                playSound('click');
                onLockedChatAttempt?.();
              }
            }}
            style={{ height: '48px', borderRadius: '14px' }}
            className={`flex-1 min-w-0 bg-[#252c40] border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] flex items-center px-3 ${
              isChatLockedForUser ? 'cursor-not-allowed' : ''
            }`}
          >
            <input
              type="text"
              value={text}
              maxLength={500}
              disabled={isChatLockedForUser}
              onFocus={() => {
                if (memberTray === 'sticker' || memberTray === 'special') {
                  setMemberTray(null);
                }
              }}
              onChange={(e) => setText(e.target.value)}
              placeholder={
                isChatLockedForUser ? 'Room is locked, request a seat to chat' : 'Type...'
              }
              style={{ fontSize: '16px' }}
              className={`${getUnicodeFontClass(
                text
              )} flex-1 min-w-0 h-full bg-transparent border-0 outline-none focus:outline-none focus:ring-0 text-white placeholder-white/80 caret-white select-text ${
                isChatLockedForUser
                  ? 'opacity-50 pointer-events-none placeholder:text-amber-200/75'
                  : 'opacity-100 pointer-events-auto'
              }`}
            />
          </div>

          {/* 3. Emoji, Sticker, and Send Icons (32px each) */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Emoji Button (32x32px) */}
            <span
              onClick={(e) => {
                if (isChatLockedForUser) {
                  e.stopPropagation();
                  playSound('click');
                  onLockedChatAttempt?.();
                }
              }}
              className="flex items-center justify-center shrink-0"
            >
              <button
                type="button"
                disabled={isChatLockedForUser}
                onClick={() => {
                  if (isChatLockedForUser) return;
                  playSound('click');
                  setShowAdminMoreMenu(false);
                  setSelectedQuickGiftId(null);
                  setMemberTray((prev) => (prev === 'emoji' ? null : 'emoji'));
                }}
                className={`w-[32px] h-[32px] rounded-full flex items-center justify-center shrink-0 transition-all ${
                  isChatLockedForUser
                    ? 'opacity-50 pointer-events-none text-white cursor-not-allowed'
                    : `active:scale-90 cursor-pointer ${
                        memberTray === 'emoji'
                          ? 'bg-amber-400/20 text-amber-300 border border-amber-400/35'
                          : 'text-white/95 hover:bg-white/10'
                      }`
                }`}
                title="Emojis"
                aria-label="Emojis"
              >
                <svg
                  viewBox="0 0 28 28"
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="14" cy="14" r="10.5" />
                  <path d="M9.5 11.5c.6-.9 1.8-.9 2.4 0" />
                  <path d="M16.1 11.5c.6-.9 1.8-.9 2.4 0" />
                  <path d="M9.2 15.2h9.6c-.3 3.2-2.2 4.8-4.8 4.8s-4.5-1.6-4.8-4.8z" />
                </svg>
              </button>
            </span>

            {/* Sticker Button (32x32px) */}
            <span
              onClick={(e) => {
                if (isChatLockedForUser) {
                  e.stopPropagation();
                  playSound('click');
                  onLockedChatAttempt?.();
                }
              }}
              className="flex items-center justify-center shrink-0"
            >
              <button
                type="button"
                disabled={isChatLockedForUser}
                onClick={() => {
                  if (isChatLockedForUser) return;
                  playSound('click');
                  setShowAdminMoreMenu(false);
                  setSelectedQuickGiftId(null);
                  setMemberTray((prev) => (prev === 'sticker' ? null : 'sticker'));
                }}
                className={`w-[32px] h-[32px] rounded-full flex items-center justify-center shrink-0 transition-all ${
                  isChatLockedForUser
                    ? 'opacity-50 pointer-events-none text-white cursor-not-allowed'
                    : `active:scale-90 cursor-pointer ${
                        memberTray === 'sticker'
                          ? 'bg-[#7696FF]/20 text-[#7696FF] border border-[#7696FF]/35'
                          : 'text-white/95 hover:bg-white/10'
                      }`
                }`}
                title={memberTray === 'sticker' ? 'Keyboard' : 'Stickers'}
                aria-label="Stickers"
              >
                <svg
                  viewBox="0 0 28 28"
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M7.5 4.5h13a3 3 0 0 1 3 3v10.2L17.7 23.5H7.5a3 3 0 0 1-3-3v-13a3 3 0 0 1 3-3z" />
                  <path d="M17.5 23.5v-4.2a1.8 1.8 0 0 1 1.8-1.8h4.2" />
                  <line x1="10.8" y1="10.5" x2="10.8" y2="12.2" strokeWidth="2.3" />
                  <line x1="17.2" y1="10.5" x2="17.2" y2="12.2" strokeWidth="2.3" />
                  <path d="M11 15.5c1.5 1.3 4.5 1.3 6 0" />
                </svg>
              </button>
            </span>

            {/* Send Button (32x32px) */}
            <span
              onClick={(e) => {
                if (isChatLockedForUser) {
                  e.stopPropagation();
                  playSound('click');
                  onLockedChatAttempt?.();
                }
              }}
              className="flex items-center justify-center shrink-0"
            >
              <button
                type="submit"
                disabled={isChatLockedForUser}
                className={`w-[32px] h-[32px] rounded-full flex items-center justify-center shrink-0 transition-all ${
                  isChatLockedForUser
                    ? 'opacity-40 pointer-events-none bg-white/[0.04] border border-white/10 text-[#7c8496] cursor-not-allowed'
                    : text.trim()
                      ? 'bg-gradient-to-br from-[#7696FF] to-[#5273FF] text-white shadow-[0_2px_12px_rgba(82,115,255,0.5)] active:scale-90 cursor-pointer'
                      : 'bg-white/[0.07] border border-white/12 text-[#9aa3b8] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] cursor-default'
                }`}
                title={
                  isChatLockedForUser
                    ? 'Room is locked, request a seat to chat'
                    : 'Send'
                }
                aria-label="Send message"
              >
                <svg
                  viewBox="0 0 32 32"
                  className="w-[16px] h-[16px] translate-x-[0.5px]"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M5.4 5.8c-.8-.4-1.7.4-1.4 1.3l3.1 7.6 11.4 1.3-11.4 1.3-3.1 7.6c-.3.9.6 1.7 1.4 1.3l22.2-9.2c.9-.4.9-1.6 0-2L5.4 5.8z" />
                </svg>
              </button>
            </span>
          </div>
        </form>
      )}

      {/* ================= RESTORED ADMIN HOST CONTROLS BAR (Seat, Battle, Music, Timer, Special, More/Event) ================= */}
      {isAdmin && !selectedQuickGift && (
        <div className="relative w-full bg-[#151a2a] border-t border-white/10 px-2 py-1.5 flex items-center justify-around gap-1">
          {/* 1. Seat / Seat Requests */}
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setShowAdminMoreMenu(false);
              if (onOpenSeatRequests) {
                onOpenSeatRequests();
              } else {
                onToggleSeat();
              }
            }}
            className="relative flex flex-col items-center justify-center gap-0.5 min-w-[46px] py-1 px-1.5 rounded-xl text-white/90 hover:bg-white/10 active:scale-90 transition-all cursor-pointer"
            title="Seat Requests"
            aria-label="Seat Requests"
          >
            <span className="relative flex items-center justify-center w-6 h-6">
              <svg
                viewBox="0 0 24 24"
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M7 11V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v5" />
                <path d="M5 11h14v3a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-3z" />
                <path d="M8 16v4M16 16v4" />
              </svg>
              {pendingSeatRequests.length > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#FF453A] text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-[#151a2a]">
                  {pendingSeatRequests.length > 9 ? '9+' : pendingSeatRequests.length}
                </span>
              )}
              {pendingSeatRequests.length === 0 && hasMyPendingSeatRequest && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-amber-400 animate-pulse ring-2 ring-[#151a2a]" />
              )}
            </span>
            <span className="text-[10px] font-medium leading-none text-white/80">Seat</span>
          </button>

          {/* 2. PK Battle (hidden in Private Couple Rooms) */}
          {!isPrivateRoom && (
            <button
              type="button"
              onClick={() => {
                playSound('click');
                setShowAdminMoreMenu(false);
                onOpenPkBattle();
              }}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-w-[46px] py-1 px-1.5 rounded-xl active:scale-90 transition-all cursor-pointer ${
                hasActivePkBattle
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-400/35'
                  : 'text-white/90 hover:bg-white/10'
              }`}
              title="Cross-Room PK Battle"
              aria-label="Cross-Room PK Battle"
            >
              <span className="relative flex items-center justify-center w-6 h-6">
                <svg
                  viewBox="0 0 24 24"
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M14.5 17.5 3 6V3h3l11.5 11.5" />
                  <path d="m13 19 6-6" />
                  <path d="m16 16 4 4" />
                  <path d="m19 21 2-2" />
                  <path d="M14.5 6.5 18 3h3v3l-3.5 3.5" />
                  <path d="m5 14 4 4" />
                  <path d="m7 17-3 3" />
                  <path d="m3 19 2 2" />
                </svg>
                {hasActivePkBattle && (
                  <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-emerald-400 animate-pulse ring-2 ring-[#151a2a]" />
                )}
                {!hasActivePkBattle && hasPendingPkRequest && (
                  <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-[#FF453A] animate-pulse ring-2 ring-[#151a2a]" />
                )}
              </span>
              <span className="text-[10px] font-medium leading-none text-white/80">Battle</span>
            </button>
          )}

          {/* 3. Music */}
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setShowAdminMoreMenu(false);
              onToggleMusic();
            }}
            className={`relative flex flex-col items-center justify-center gap-0.5 min-w-[46px] py-1 px-1.5 rounded-xl active:scale-90 transition-all cursor-pointer ${
              isBgmPlaying
                ? 'bg-amber-500/20 text-amber-300 border border-amber-400/35'
                : 'text-white/90 hover:bg-white/10'
            }`}
            title={isBgmPlaying ? 'Music Controls (Playing)' : 'Room Music'}
            aria-label={isBgmPlaying ? 'Music Controls (Playing)' : 'Room Music'}
          >
            <span className="relative flex items-center justify-center w-6 h-6">
              {isBgmPlaying ? (
                <Volume2 className="w-5 h-5 text-amber-300 animate-pulse" />
              ) : (
                <Headphones className="w-5 h-5" />
              )}
            </span>
            <span
              className={`text-[10px] font-medium leading-none ${
                isBgmPlaying ? 'text-amber-300' : 'text-white/80'
              }`}
            >
              Music
            </span>
          </button>

          {/* 4. Timer & Daily Rewards */}
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setShowAdminMoreMenu(false);
              onOpenTimer();
            }}
            className="relative flex flex-col items-center justify-center gap-0.5 min-w-[46px] py-1 px-1.5 rounded-xl text-white/90 hover:bg-white/10 active:scale-90 transition-all cursor-pointer"
            title="Timer & Daily Rewards"
            aria-label="Timer & Daily Rewards"
          >
            <span className="flex items-center justify-center w-6 h-6">
              <svg
                viewBox="0 0 24 24"
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="13" r="8" />
                <path d="M12 9v4l2.5 2.5" />
                <path d="M9 2h6" />
                <path d="M12 2v3" />
              </svg>
            </span>
            <span className="text-[10px] font-medium leading-none text-white/80">Timer</span>
          </button>

          {/* 5. Special Reactions */}
          <button
            type="button"
            disabled={isChatLockedForUser}
            onClick={() => {
              if (isChatLockedForUser) {
                playSound('click');
                onLockedChatAttempt?.();
                return;
              }
              playSound('click');
              setShowAdminMoreMenu(false);
              setSelectedQuickGiftId(null);
              setMemberTray((prev) => (prev === 'special' ? null : 'special'));
            }}
            className={`relative flex flex-col items-center justify-center gap-0.5 min-w-[46px] py-1 px-1.5 rounded-xl transition-all ${
              isChatLockedForUser
                ? 'opacity-45 text-white/70 cursor-not-allowed'
                : memberTray === 'special'
                  ? 'bg-pink-500/20 text-pink-200 border border-pink-400/35 active:scale-90 cursor-pointer'
                  : 'text-white/90 hover:bg-white/10 active:scale-90 cursor-pointer'
            }`}
            title="Special Animated Reactions"
            aria-label="Special Animated Reactions"
          >
            <span className="flex items-center justify-center w-6 h-6">
              <SpecialReactionIcon
                isActive={memberTray === 'special'}
                isDisabled={isChatLockedForUser}
                sizeClassName="w-5 h-5"
              />
            </span>
            <span className="text-[10px] font-medium leading-none text-white/80">Special</span>
          </button>

          {/* 6. More (Create Event, Special Stickers, Animated Stickers, Members) */}
          <div className="relative flex items-center justify-center">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                setShowAdminMoreMenu((prev) => !prev);
              }}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-w-[46px] py-1 px-1.5 rounded-xl active:scale-90 transition-all cursor-pointer ${
                showAdminMoreMenu
                  ? 'bg-[#7696FF]/25 text-white border border-[#7696FF]/45'
                  : 'text-white/90 hover:bg-white/10'
              }`}
              title="More Admin Controls"
              aria-label="More Admin Controls"
            >
              <span className="flex items-center justify-center w-6 h-6">
                <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
                  <circle cx="14" cy="14" r="10.5" stroke="currentColor" strokeWidth="2.1" />
                  <circle cx="9.5" cy="14" r="1.5" fill="currentColor" />
                  <circle cx="14" cy="14" r="1.5" fill="currentColor" />
                  <circle cx="18.5" cy="14" r="1.5" fill="currentColor" />
                </svg>
              </span>
              <span className="text-[10px] font-medium leading-none text-white/80">More</span>
            </button>

            {showAdminMoreMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowAdminMoreMenu(false)}
                />
                <div className="absolute bottom-full right-0 mb-2 z-50 w-52 rounded-2xl bg-[#252b3d] border border-white/15 p-1.5 shadow-2xl space-y-0.5">
                  {ADMIN_MORE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setShowAdminMoreMenu(false);
                        if (opt.label === 'Animated Stickers') {
                          if (isChatLockedForUser) {
                            onLockedChatAttempt?.();
                            return;
                          }
                          setSelectedQuickGiftId(null);
                          setMemberTray('special');
                          return;
                        }
                        if (opt.label === 'Special Stickers') {
                          if (isChatLockedForUser) {
                            onLockedChatAttempt?.();
                            return;
                          }
                          setSelectedQuickGiftId(null);
                          setMemberTray('sticker');
                          return;
                        }
                        if (onSelectAdminMenuOption) {
                          onSelectAdminMenuOption(opt.label);
                        } else {
                          onOpenMore();
                        }
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold text-white hover:bg-white/10 active:bg-white/15 transition-colors cursor-pointer"
                    >
                      {opt.icon}
                      <span>{opt.label}</span>
                    </button>
                  ))}
                  <div className="my-1 border-t border-white/10" />
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setShowAdminMoreMenu(false);
                      onOpenMore();
                    }}
                    className="w-full flex items-center px-3 py-2 rounded-xl text-left text-xs font-semibold text-white hover:bg-white/10 active:bg-white/15 transition-colors cursor-pointer"
                  >
                    <span>Online Members</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Attached Special Animated Reactions & Stage Effects Drawer */}
      {!isChatLockedForUser && memberTray === 'special' && (
        <SpecialReactionsDrawer
          onTriggerLiveReaction={onTriggerLiveReaction}
          onTriggerStageEffect={onTriggerStageEffect}
          onClose={() => setMemberTray(null)}
        />
      )}

      {/* Attached Categorized Sticker Drawer Below Input Bar */}
      {!isChatLockedForUser && memberTray === 'sticker' && (
        <RoomStickerDrawer
          onSelectSticker={(stickerToken, item, stickerData) => {
            if (isChatLockedForUser) {
              onLockedChatAttempt?.();
              return;
            }
            const nowMs = Date.now();
            if (
              lastStickerDispatchRef.current.token === stickerToken &&
              nowMs - lastStickerDispatchRef.current.atMs < 400
            ) {
              return;
            }
            lastStickerDispatchRef.current = { token: stickerToken, atMs: nowMs };
            setMemberTray(null);
            void Promise.resolve(
              onSendMessage(
                stickerData || {
                  type: 'sticker',
                  stickerUrl: item?.id || stickerToken,
                  text: stickerToken,
                }
              )
            ).catch(() => {});
          }}
        />
      )}

      {isRoomLocked && (isAdmin || resolvedCanBypassChatLock) && (
        <div className="text-center text-amber-300 text-[12px] p-[5px]">
          {resolvedIsRoomOwner
            ? '🔒 Room locked for visitors — Tap Seat 1 to unlock (Owner chat active)'
            : resolvedCanBypassChatLock
              ? '🔒 Room locked for visitors (Admin chat active)'
              : '🔒 Room is locked — Request a seat or wait for Host to join'}
        </div>
      )}
      {isChatLockedForUser && !isAdmin && (
        <div
          onClick={() => {
            playSound('click');
            onLockedChatAttempt?.();
          }}
          className="text-center text-amber-300 text-[11px] pb-1.5 px-2 cursor-pointer"
        >
          🔒 Room is locked, request a seat to chat
        </div>
      )}
    </div>
  );
};
