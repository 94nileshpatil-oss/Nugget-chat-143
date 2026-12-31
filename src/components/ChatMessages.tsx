import React, { useMemo, useRef, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Chatroom, Message, User } from '../types';
import { ChatBubble } from './ChatBubble';
import { AvatarWithFrame } from './AvatarWithFrame';
import { UserStyledBubbleBox } from './UserStyledBubbleBox';
import { getBubbleDefinition } from '../lib/bubbleAssets';
import { renderUnicodeText } from '../lib/userUtils';
import { DisplayName } from './DisplayName';
import { UserRoleBadge } from './RoleBadges';
import {
  parseRoomStickerToken,
  resolveStickerItem,
  RoomStickerArt,
  RoomStickerItem,
  ROOM_STICKER_ITEMS,
} from './RoomStickerDrawer';

interface ChatMessagesProps {
  messages: Message[];
  onSelectUser: (user: User) => void;
  rooms?: Chatroom[];
  onJoinRoomLink?: (roomId: string) => Promise<void> | void;
  isPrivateRoom?: boolean;
  roomName?: string;
}

const ROOM_ENTRY_PATTERN =
  /\b(entered the room|joined the room|entered room|has entered|welcome to)\b/i;

const extractWelcomeRoomTitle = (
  message: string,
  fallbackRoomName?: string
): string => {
  const match = message.match(/\bwelcome to\s+(.+?)(?:\s*[✨👑🎉💫🌟]+)?$/i);
  if (match && match[1]?.trim()) {
    return match[1].trim();
  }
  return (fallbackRoomName || '').trim() || 'VIP Lounge';
};

const SEAT_REQUEST_ACCEPTED_PATTERN =
  /^accepted\s+.+\s+on\s+Seat\s+\d+!?\s*(?:🎙️)?$/i;

const normalizeMessageBaseId = (id: string): string =>
  id.replace(/-r[12]$/, '');

const isRoomEntryMessage = (msg: Message): boolean => {
  if (
    msg.giftData ||
    msg.type === 'gift' ||
    msg.type === 'sticker' ||
    Boolean(msg.stickerUrl) ||
    msg.id.startsWith('gift-msg-') ||
    msg.id.startsWith('msg-')
  ) {
    return false;
  }
  return msg.id.startsWith('entry-') || ROOM_ENTRY_PATTERN.test(msg.message);
};

const StickerCornerSwords: React.FC = () => (
  <svg
    viewBox="0 0 48 48"
    fill="none"
    aria-hidden="true"
    style={{
      width: '44px',
      height: '44px',
      position: 'absolute',
      right: '-10px',
      bottom: '-14px',
      pointerEvents: 'none',
      zIndex: 2,
    }}
    className="drop-shadow-[0_3px_8px_rgba(0,0,0,0.45)]"
  >
    <defs>
      <linearGradient id="corner-sword-blade-a" x1="8" y1="8" x2="36" y2="36" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F8FAFC" />
        <stop offset="50%" stopColor="#CBD5E1" />
        <stop offset="100%" stopColor="#64748B" />
      </linearGradient>
      <linearGradient id="corner-sword-gold" x1="10" y1="10" x2="38" y2="38" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="50%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
    </defs>
    {/* Sword 1: Top-left to bottom-right */}
    <path d="M10 10L16 12L34 30L31 33L13 15L10 10Z" fill="url(#corner-sword-blade-a)" stroke="#334155" strokeWidth="0.9" />
    <path d="M29 35L35 29" stroke="url(#corner-sword-gold)" strokeWidth="3.2" strokeLinecap="round" />
    <path d="M33 33L38 38" stroke="#78350F" strokeWidth="2.8" strokeLinecap="round" />
    <circle cx="38.8" cy="38.8" r="2" fill="url(#corner-sword-gold)" />
    {/* Sword 2: Top-right to bottom-left */}
    <path d="M38 10L32 12L14 30L17 33L35 15L38 10Z" fill="url(#corner-sword-blade-a)" stroke="#334155" strokeWidth="0.9" />
    <path d="M19 35L13 29" stroke="url(#corner-sword-gold)" strokeWidth="3.2" strokeLinecap="round" />
    <path d="M15 33L10 38" stroke="#78350F" strokeWidth="2.8" strokeLinecap="round" />
    <circle cx="9.2" cy="38.8" r="2" fill="url(#corner-sword-gold)" />
  </svg>
);

const StickerChatImage: React.FC<{
  stickerUrl?: string;
  fallbackItem?: RoomStickerItem | null;
  messageText?: string;
}> = ({ stickerUrl, fallbackItem, messageText }) => {
  const [loadError, setLoadError] = useState(false);

  // 1. Resolve vector RoomStickerItem first if possible
  const resolved =
    fallbackItem ||
    resolveStickerItem(stickerUrl) ||
    resolveStickerItem(messageText);

  if (resolved) {
    return (
      <div
        style={{ width: '150px', height: '150px', display: 'block' }}
        className="select-none pointer-events-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.35)]"
      >
        <div className="w-full h-full flex items-center justify-center">
          <RoomStickerArt sticker={resolved} />
        </div>
      </div>
    );
  }

  // 2. If it's a real image URL (http, https, data:image, blob, or local /stickers/ PNG)
  const isExternalImage =
    Boolean(stickerUrl) &&
    (stickerUrl!.startsWith('http://') ||
      stickerUrl!.startsWith('https://') ||
      stickerUrl!.startsWith('/stickers/') ||
      stickerUrl!.startsWith('data:image/') ||
      stickerUrl!.startsWith('blob:'));

  if (!loadError && isExternalImage && stickerUrl) {
    return (
      <img
        src={stickerUrl}
        alt="Sticker"
        onError={() => setLoadError(true)}
        style={{
          width: '150px',
          height: '150px',
          objectFit: 'contain',
          display: 'block',
        }}
        className="select-none pointer-events-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.35)]"
        loading="lazy"
      />
    );
  }

  // 3. Fallback to first sticker artwork cleanly instead of avatar
  return (
    <div
      style={{ width: '150px', height: '150px', display: 'block' }}
      className="select-none pointer-events-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.35)]"
    >
      <div className="w-full h-full flex items-center justify-center">
        <RoomStickerArt sticker={ROOM_STICKER_ITEMS[0]} />
      </div>
    </div>
  );
};

interface RenderMessageProps {
  item: Message;
  onSelectUser: (user: User) => void;
  getRooms: () => Chatroom[] | undefined;
  onJoinRoomLink: (roomId: string) => Promise<void> | void;
  roomName?: string;
  isPrivateRoom?: boolean;
}

const areRenderMessagePropsEqual = (
  prev: Readonly<RenderMessageProps>,
  next: Readonly<RenderMessageProps>
): boolean => {
  if (
    prev.item === next.item &&
    prev.roomName === next.roomName &&
    Boolean(prev.isPrivateRoom) === Boolean(next.isPrivateRoom)
  ) {
    return true;
  }
  if (prev.roomName !== next.roomName) return false;
  if (Boolean(prev.isPrivateRoom) !== Boolean(next.isPrivateRoom)) return false;
  const a = prev.item;
  const b = next.item;
  if (
    a.id !== b.id ||
    a.message !== b.message ||
    a.time !== b.time ||
    a.type !== b.type ||
    Boolean(a.isSending) !== Boolean(b.isSending) ||
    a.stickerUrl !== b.stickerUrl ||
    a.text !== b.text ||
    a.user?.id !== b.user?.id ||
    a.user?.displayName !== b.user?.displayName ||
    a.user?.name !== b.user?.name ||
    a.user?.avatar !== b.user?.avatar ||
    a.user?.frontDP !== b.user?.frontDP ||
    a.user?.level !== b.user?.level ||
    a.user?.equippedFrame !== b.user?.equippedFrame ||
    a.user?.equippedBubble !== b.user?.equippedBubble
  ) {
    return false;
  }
  const ga = a.giftData;
  const gb = b.giftData;
  if (Boolean(ga) !== Boolean(gb)) return false;
  if (ga && gb) {
    return (
      ga.giftId === gb.giftId &&
      ga.giftName === gb.giftName &&
      ga.giftIcon === gb.giftIcon &&
      ga.giftImage === gb.giftImage &&
      ga.count === gb.count &&
      ga.receiverName === gb.receiverName &&
      ga.receiverId === gb.receiverId &&
      ga.recipientSeatId === gb.recipientSeatId &&
      ga.cost === gb.cost
    );
  }
  return true;
};

// Memoized Message Component with stable item.id key pattern
const RenderMessage = React.memo<RenderMessageProps>(
  ({ item: msg, onSelectUser, getRooms, onJoinRoomLink, roomName, isPrivateRoom = false }) => {
    const prefersReducedMotion = useReducedMotion();
    const isGiftItem = msg.type === 'gift' || Boolean(msg.giftData);
    const isSystemSolo =
      (!isGiftItem && !(msg.user?.displayName || msg.user?.name)) || msg.id.startsWith('system-center');
    const isRoomEntry = isRoomEntryMessage(msg);

    const rowSpring = prefersReducedMotion
      ? { duration: 0.12 }
      : { type: 'spring' as const, stiffness: 360, damping: 26, mass: 0.72 };

    const bubblePopTransition = prefersReducedMotion
      ? { duration: 0.12 }
      : { type: 'spring' as const, stiffness: 420, damping: 25, mass: 0.65, delay: 0.02 };

  if (isSystemSolo) {
    return (
      <motion.div
        initial={
          prefersReducedMotion
            ? { opacity: 0 }
            : isRoomEntry
              ? { opacity: 0, x: -40, scale: 0.94 }
              : { opacity: 0, y: 24, scale: 0.96 }
        }
        animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
        transition={
          prefersReducedMotion
            ? { duration: 0.12 }
            : isRoomEntry
              ? { type: 'spring', stiffness: 320, damping: 26, mass: 0.85 }
              : rowSpring
        }
        className="flex justify-center"
      >
        <div className="px-4 py-1.5 rounded-2xl bg-[#1f0b3b] border border-purple-500/30 text-white text-[15px] font-medium shadow-md">
          {renderUnicodeText(msg.message)}
        </div>
      </motion.div>
    );
  }

  const bubbleDef = getBubbleDefinition(msg.user.equippedBubble);

  // =========================================================================
  // Gift Chat Message Bubble (Outer Speech Bubble + Metallic Lv Crest + Inner Gift Card)
  // =========================================================================
  if (msg.type === 'gift' || Boolean(msg.giftData)) {
    const giftName = msg.giftData?.giftName || 'Gift';
    const giftIcon = msg.giftData?.giftIcon || '🎁';
    const giftImage = msg.giftData?.giftImage;
    const giftCount = msg.giftData?.count || 1;
    const receiverName = msg.giftData?.receiverName || 'Host';
    const hasImageUrl =
      Boolean(giftImage) &&
      (giftImage!.startsWith('http://') ||
        giftImage!.startsWith('https://') ||
        giftImage!.startsWith('/') ||
        giftImage!.startsWith('data:image/') ||
        giftImage!.startsWith('blob:'));

    return (
      <motion.div
        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={rowSpring}
        style={{
          transformOrigin: 'bottom left',
          display: 'flex',
          justifyContent: 'flex-start',
          width: '100%',
          gap: '6px',
          alignItems: 'flex-start',
          overflow: 'visible',
        }}
        className="select-none"
      >
        {/* Sender Avatar (44x44px circle, no frame) */}
        <motion.button
          type="button"
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.86 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={rowSpring}
          onClick={() => onSelectUser(msg.user)}
          style={{
            width: '44px',
            height: '44px',
            borderRadius: '50%',
            flexShrink: 0,
            marginTop: '2px',
          }}
          className="overflow-hidden cursor-pointer active:scale-95 transition-transform focus-visible:outline-none"
        >
          <AvatarWithFrame user={msg.user} size="comment" hideFrame />
        </motion.button>

        {/* User Equipped Chat Bubble Box for Gift Comment */}
        <motion.div
          initial={
            prefersReducedMotion
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.94, y: 16 }
          }
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={bubblePopTransition}
          style={{
            transformOrigin: 'bottom left',
            width: 'fit-content',
            maxWidth: 'min(calc(100% - 50px), 62vw)',
            marginLeft: 0,
            marginRight: 0,
          }}
          className="relative min-w-0"
        >
          <UserStyledBubbleBox
            bubbleId={msg.user.equippedBubble}
            variant="room"
            wrapperStyle={{ width: 'fit-content', maxWidth: '100%' }}
            bubbleStyle={{
              padding: '10px 14px 12px',
              borderRadius: '4px 16px 16px 16px',
            }}
          >
            {/* Header Row: Sender Name + Metallic Star Shield Lv Badge + Time */}
            <div className="flex items-center gap-1.5 min-w-0">
              <DisplayName
                name={msg.user?.displayName || 'User'}
                onClick={() => onSelectUser(msg.user)}
                className={`text-[14px] ${
                  bubbleDef.bubbleBgColor || bubbleDef.isLightSurface
                    ? bubbleDef.textColor
                    : bubbleDef.nameColor || 'text-white/95'
                } hover:underline cursor-pointer`}
                style={{ fontSize: '14px' }}
              />
              <UserRoleBadge user={msg.user} compact />

              {/* Metallic Gunmetal Star-Shield Level Badge (★ Lv X) */}
              <span className="inline-flex items-center gap-1 pl-1 pr-1.5 py-[2px] rounded-md bg-gradient-to-r from-[#3a4354] via-[#262d3a] to-[#1b202b] border border-slate-400/45 shadow-sm shrink-0">
                <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-b from-slate-200 to-slate-500 flex items-center justify-center shadow-inner">
                  <svg
                    viewBox="0 0 16 16"
                    className="w-2.5 h-2.5 text-[#1b202b]"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M8 1.5l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.3l-3.8 2 .7-4.3-3.1-3 4.3-.6L8 1.5z" />
                  </svg>
                </span>
                <span className="text-[10px] font-extrabold text-[#FBBF24] leading-none tabular-nums tracking-tight">
                  Lv {msg.user.level || 1}
                </span>
              </span>

              {/* Right-Aligned Timestamp */}
              <span
                className={`text-[12px] tabular-nums ml-auto shrink-0 pl-1 font-mono ${
                  bubbleDef.bubbleBgColor || bubbleDef.isLightSurface
                    ? 'opacity-65'
                    : 'text-white/60'
                }`}
              >
                {msg.time}
              </span>
            </div>

            {/* Inner Gift Box Card */}
            <div className="relative mt-2 rounded-xl bg-black/30 backdrop-blur-[2px] border border-white/15 px-3 py-2.5 overflow-hidden">
              {/* Subtle Gift Box Silhouette on Right */}
              <svg
                viewBox="0 0 64 64"
                className="pointer-events-none absolute right-2.5 bottom-1.5 w-13 h-13 text-white/[0.14]"
                fill="currentColor"
                aria-hidden="true"
              >
                {/* Ribbon Bow Loops */}
                <path
                  d="M32 18c-5.5-8.5-15-7.5-15-1.2 0 4.5 7.5 5.4 15 1.2zm0 0c5.5-8.5 15-7.5 15-1.2 0 4.5-7.5 5.4-15 1.2z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4.2"
                  strokeLinejoin="round"
                />
                {/* Top Left & Right Lid */}
                <rect x="8" y="19" width="21.5" height="10" rx="2.5" />
                <rect x="34.5" y="19" width="21.5" height="10" rx="2.5" />
                {/* Bottom Left & Right Box Base */}
                <rect x="11" y="33" width="18.5" height="23" rx="2.5" />
                <rect x="34.5" y="33" width="18.5" height="23" rx="2.5" />
              </svg>

              {/* Row 1: Sent + Receiver Name */}
              <div className="relative z-10 flex items-center gap-1.5 text-[15px] min-w-0 pr-10">
                <span className="text-white/80 font-medium shrink-0">Sent</span>
                <DisplayName
                  name={receiverName}
                  className="text-[#38BDF8]"
                />
              </div>

              {/* Row 2: Large Gift Image/Icon + Gift Name + xN Multiplier */}
              <div className="relative z-10 flex items-center gap-2.5 mt-1.5 pr-8 min-w-0">
                {hasImageUrl ? (
                  <img
                    src={giftImage}
                    alt={giftName}
                    className="w-11 h-11 object-contain shrink-0 drop-shadow-[0_3px_8px_rgba(0,0,0,0.45)]"
                  />
                ) : (
                  <span className="text-[36px] leading-none shrink-0 drop-shadow-[0_3px_6px_rgba(0,0,0,0.4)]">
                    {giftIcon}
                  </span>
                )}
                <div className="flex items-baseline gap-1.5 min-w-0">
                  <span className="text-[13px] font-bold text-amber-200 truncate">
                    {renderUnicodeText(giftName)}
                  </span>
                  <span className="italic font-semibold text-white/90 text-[13.5px] tabular-nums leading-none shrink-0">
                    x{giftCount}
                  </span>
                </div>
              </div>
            </div>
          </UserStyledBubbleBox>
        </motion.div>
      </motion.div>
    );
  }

  // =========================================================================
  // Room Entry Slide-In Message (Luxury Royal VIP Welcome to <Room Name>)
  // =========================================================================
  if (isRoomEntry) {
    const welcomeRoomTitle = extractWelcomeRoomTitle(msg.message, roomName);
    return (
      <motion.div
        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: -56, scale: 0.95 }}
        animate={{ opacity: 1, x: 0, scale: 1 }}
        transition={
          prefersReducedMotion
            ? { duration: 0.14 }
            : {
                type: 'spring',
                stiffness: 310,
                damping: 25,
                mass: 0.85,
              }
        }
        style={{
          display: 'flex',
          justifyContent: 'flex-start',
          width: '100%',
          gap: '6px',
          alignItems: 'flex-start',
          overflow: 'visible',
        }}
        className="select-none"
      >
        {/* Entrant Circular Avatar (44x44px circle, no frame) */}
        <motion.button
          type="button"
          initial={prefersReducedMotion ? { opacity: 0 } : { scale: 0.72, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={
            prefersReducedMotion
              ? { duration: 0.12 }
              : { delay: 0.05, type: 'spring', stiffness: 360, damping: 22 }
          }
          onClick={() => onSelectUser(msg.user)}
          style={{
            width: '44px',
            height: '44px',
            borderRadius: '50%',
            flexShrink: 0,
            marginTop: '2px',
          }}
          className="overflow-hidden cursor-pointer active:scale-95 transition-transform focus-visible:outline-none"
        >
          <AvatarWithFrame user={msg.user} size="comment" hideFrame />
        </motion.button>

        {/* Expensive 24K Gold & Royal Velvet Entrance Card */}
        <div
          style={{
            width: 'fit-content',
            maxWidth: 'min(calc(100% - 50px), 62vw)',
            marginLeft: 0,
            marginRight: 0,
          }}
          className="p-[1.5px] rounded-2xl bg-gradient-to-r from-amber-300/80 via-yellow-100/75 to-pink-400/70 shadow-[0_6px_22px_rgba(245,158,11,0.22),0_2px_10px_rgba(168,85,247,0.26)] min-w-0"
        >
          <div className="relative overflow-hidden rounded-[14.5px] bg-gradient-to-r from-[#1b0834] via-[#2c0d4d] to-[#160528] px-3.5 py-2.5">
            {/* Top 1px specular gold bevel */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-200/75 to-transparent"
            />
            {/* Warm ambient corner aura */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-5 -right-5 w-20 h-20 rounded-full bg-amber-400/15 blur-xl"
            />

            {/* Subtle Ornate Corner Crown Watermark (public rooms only) */}
            {!isPrivateRoom && (
              <svg
                viewBox="0 0 36 28"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none absolute right-2 bottom-1 w-9 h-7 text-amber-300/[0.11]"
              >
                <path
                  d="M4 22L2 8L11 15L18 4L25 15L34 8L32 22H4Z"
                  fill="currentColor"
                />
                <rect x="4" y="24" width="28" height="2.5" rx="1.25" fill="currentColor" />
              </svg>
            )}

            {/* Animated Golden Luxury Shimmer Sweep on Entry */}
            {!prefersReducedMotion && (
              <motion.div
                initial={{ x: '-140%' }}
                animate={{ x: '280%' }}
                transition={{ duration: 1.05, ease: 'easeOut', delay: 0.12 }}
                className="pointer-events-none absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-amber-200/20 to-transparent skew-x-12"
              />
            )}

            {/* Header Row: Crown + User Name + Metallic Level + Time */}
            <div className="relative z-10 flex items-center gap-1.5 min-w-0">
              <svg
                viewBox="0 0 20 16"
                fill="none"
                aria-hidden="true"
                className="w-3.5 h-3.5 text-amber-300 shrink-0 drop-shadow-[0_0_4px_rgba(251,191,36,0.55)]"
              >
                <path
                  d="M2.5 13L1.5 4.5L6.5 8.5L10 2.5L13.5 8.5L18.5 4.5L17.5 13H2.5Z"
                  fill="currentColor"
                  stroke="#FDE68A"
                  strokeWidth="0.8"
                  strokeLinejoin="round"
                />
                <rect x="2.5" y="13.8" width="15" height="1.5" rx="0.75" fill="#FDE68A" />
              </svg>

              <DisplayName
                name={msg.user.displayName}
                onClick={() => onSelectUser(msg.user)}
                className="text-[14px] text-amber-100 cursor-pointer hover:underline"
                style={{ fontSize: '14px' }}
              />
              <UserRoleBadge user={msg.user} compact />

              {!isPrivateRoom && (
                <span className="px-1.5 py-[2px] rounded-md bg-gradient-to-r from-amber-500/25 to-yellow-500/15 border border-amber-300/40 text-[9px] font-extrabold text-amber-200 leading-none tabular-nums shrink-0">
                  Lv.{msg.user.level || 1}
                </span>
              )}

              <span className="text-[12px] text-amber-200/55 font-mono tabular-nums ml-auto shrink-0 pl-1.5">
                {msg.time}
              </span>
            </div>

            {/* Thin Gold Hairline Divider */}
            <div
              aria-hidden="true"
              className="relative z-10 my-1.5 h-px bg-gradient-to-r from-amber-300/40 via-pink-300/25 to-transparent"
            />

            {/* Expensive Welcome Message Row */}
            <div className="relative z-10 flex items-center gap-1.5 flex-wrap leading-[1.8]">
              <span className="px-1.5 py-0.5 rounded-md bg-amber-400/15 border border-amber-300/35 text-[9px] font-black uppercase tracking-wider text-amber-300 shrink-0">
                VIP Entry
              </span>
              <span className="text-[15px] font-medium text-purple-100/90 leading-[1.8]">
                Welcome to{' '}
                <span className="room-name font-black bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-200 bg-clip-text text-transparent leading-[1.8]">
                  {renderUnicodeText(welcomeRoomTitle)}
                </span>{' '}
                <span aria-hidden="true">✨</span>
              </span>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  // =========================================================================
  // Standard Room Chat Message
  // =========================================================================
  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 32, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={rowSpring}
      style={{
        transformOrigin: 'bottom left',
        display: 'flex',
        justifyContent: 'flex-start',
        width: '100%',
        gap: '6px',
        alignItems: 'flex-start',
        overflow: 'visible',
      }}
      className="select-none"
    >
      {/* Standard / Sticker / Audio Emoji Message */}
      {(() => {
        const stickerItem =
          resolveStickerItem(msg.stickerUrl) ||
          resolveStickerItem(msg.message) ||
          resolveStickerItem(msg.text);
        const isSticker =
          msg.type === 'sticker' ||
          Boolean(msg.stickerUrl) ||
          Boolean(stickerItem);

        const renderHeaderLine = (isStickerBubble: boolean) => (
          <div className="flex items-center gap-1.5 min-w-0">
            <DisplayName
              name={msg.user.displayName}
              onClick={() => onSelectUser(msg.user)}
              className={`${
                bubbleDef.bubbleBgColor || bubbleDef.isLightSurface
                  ? bubbleDef.textColor
                  : bubbleDef.nameColor || 'text-pink-300'
              } cursor-pointer hover:underline truncate`}
              style={{ fontSize: '15px' }}
            />
            <UserRoleBadge user={msg.user} compact />

            {/* Level Badge (hidden in Private Rooms) */}
            {!isPrivateRoom && (
              <span
                style={{
                  height: '20px',
                  fontSize: '11px',
                  padding: '2px 7px',
                }}
                className="inline-flex items-center justify-center rounded-full font-bold leading-none bg-purple-600/40 border border-purple-400/40 text-purple-200 shrink-0 tabular-nums"
              >
                Lv.{msg.user.level || 1}
              </span>
            )}

            {/* Timestamp & subtle optimistic sending state */}
            <span
              style={{
                fontSize: '14px',
                marginLeft: 'auto',
                color: isStickerBubble ? '#38BDF8' : undefined,
              }}
              className={`inline-flex items-center gap-1 font-mono shrink-0 pl-1.5 ${
                isStickerBubble
                  ? ''
                  : bubbleDef.bubbleBgColor || bubbleDef.isLightSurface
                    ? 'opacity-65'
                    : 'text-purple-300/70'
              }`}
            >
              {msg.isSending && (
                <span
                  className="inline-block w-1.5 h-1.5 rounded-full bg-pink-400 animate-pulse"
                  title="Sending..."
                />
              )}
              {msg.time}
            </span>
          </div>
        );

        return (
          <>
            {/* Sender Avatar (44x44px circle, no frame) */}
            <motion.button
              type="button"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.86 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={rowSpring}
              onClick={() => onSelectUser(msg.user)}
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                flexShrink: 0,
                marginTop: '2px',
              }}
              className="overflow-hidden cursor-pointer active:scale-95 transition-transform focus-visible:outline-none"
            >
              <AvatarWithFrame user={msg.user} size="comment" hideFrame />
            </motion.button>

            {isSticker ? (
              /* 2. Graphical Room Sticker Bubble (maxWidth min(calc(100% - 50px), 66vw), 150x150 sticker, 44x44 corner swords) */
              <motion.div
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.92, y: 18 }
                }
                animate={{ opacity: msg.isSending ? 0.78 : 1, scale: 1, y: 0 }}
                transition={bubblePopTransition}
                style={{
                  transformOrigin: 'bottom left',
                  width: 'fit-content',
                  maxWidth: 'min(calc(100% - 50px), 66vw)',
                  marginLeft: 0,
                  marginRight: 0,
                  overflow: 'visible',
                }}
                className="min-w-0"
              >
                <UserStyledBubbleBox
                  bubbleId={msg.user.equippedBubble}
                  variant="room"
                  overflowVisible
                  wrapperStyle={{ width: 'fit-content', maxWidth: '100%', overflow: 'visible' }}
                  bubbleStyle={{
                    padding: '10px 14px 14px',
                    borderRadius: '4px 18px 18px 18px',
                    position: 'relative',
                    overflow: 'visible',
                  }}
                  cornerDecoration={<StickerCornerSwords />}
                >
                  {renderHeaderLine(true)}
                  <motion.div
                    initial={prefersReducedMotion ? { opacity: 0 } : { scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0.12 }
                        : { type: 'spring', stiffness: 360, damping: 22, delay: 0.05 }
                    }
                    style={{
                      width: '150px',
                      height: '150px',
                      maxWidth: '100%',
                      marginTop: '8px',
                      display: 'block',
                    }}
                    className="select-none"
                    title={stickerItem?.label || 'Sticker'}
                  >
                    <StickerChatImage
                      stickerUrl={msg.stickerUrl}
                      fallbackItem={stickerItem}
                      messageText={msg.message}
                    />
                  </motion.div>
                </UserStyledBubbleBox>
              </motion.div>
            ) : (
              /* 3. Text Message Bubble (width fit-content, maxWidth min(calc(100% - 50px), 62vw), height auto) */
              <motion.div
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.94, y: 18 }
                }
                animate={{ opacity: msg.isSending ? 0.78 : 1, scale: 1, y: 0 }}
                transition={bubblePopTransition}
                style={{
                  transformOrigin: 'bottom left',
                  width: 'fit-content',
                  maxWidth: 'min(calc(100% - 50px), 62vw)',
                  marginLeft: 0,
                  marginRight: 0,
                  height: 'auto',
                }}
                className="min-w-0"
              >
                <UserStyledBubbleBox
                  bubbleId={msg.user.equippedBubble}
                  variant="room"
                  className="chat-message"
                  wrapperStyle={{ width: 'fit-content', maxWidth: '100%' }}
                  bubbleStyle={{
                    padding: '10px 14px 12px',
                    borderRadius: '4px 16px 16px 16px',
                    height: 'auto',
                  }}
                >
                  {renderHeaderLine(false)}
                  <ChatBubble
                    messageKey={msg.id}
                    text={msg.text !== undefined && msg.text !== '' ? msg.text : msg.message}
                    rooms={getRooms()}
                    onJoinRoom={onJoinRoomLink}
                    bodyClassName="whitespace-pre-line"
                    bodyStyle={{
                      fontSize: '16px',
                      lineHeight: 1.35,
                      marginTop: '5px',
                      wordBreak: 'break-word',
                    }}
                  />
                </UserStyledBubbleBox>
              </motion.div>
            )}
          </>
        );
      })()}
    </motion.div>
  );
},
areRenderMessagePropsEqual);
RenderMessage.displayName = 'RenderMessage';

export const ChatMessages: React.FC<ChatMessagesProps> = ({
  messages,
  onSelectUser,
  rooms,
  onJoinRoomLink,
  isPrivateRoom = false,
  roomName,
}) => {
  const bottomRef = useRef<HTMLDivElement>(null);
  const onSelectUserRef = useRef(onSelectUser);
  onSelectUserRef.current = onSelectUser;
  const onJoinRoomLinkRef = useRef(onJoinRoomLink);
  onJoinRoomLinkRef.current = onJoinRoomLink;
  const roomsRef = useRef(rooms);
  roomsRef.current = rooms;

  const stableSelectUser = useMemo(
    () => (u: User) => onSelectUserRef.current(u),
    []
  );
  const stableJoinRoomLink = useMemo(
    () => (roomId: string) => onJoinRoomLinkRef.current?.(roomId),
    []
  );
  const stableGetRooms = useMemo(() => () => roomsRef.current, []);

  // Deduplicate room-entry messages per user & collapse any retry-suffixed duplicate IDs
  const deduplicatedMessages = useMemo(() => {
    const latestEntryIdByUser = new Map<string, string>();
    for (const msg of messages) {
      if (isRoomEntryMessage(msg)) {
        const userKey = msg.user?.id || msg.user?.name || 'system';
        latestEntryIdByUser.set(userKey, normalizeMessageBaseId(msg.id));
      }
    }

    const seenBaseIds = new Set<string>();
    return messages.filter((msg) => {
      const baseId = normalizeMessageBaseId(msg.id);
      if (seenBaseIds.has(baseId)) return false;
      seenBaseIds.add(baseId);

      const isGiftMsg = msg.type === 'gift' || Boolean(msg.giftData);
      if (!isGiftMsg && SEAT_REQUEST_ACCEPTED_PATTERN.test(msg.message.trim())) {
        return false;
      }

      if (isPrivateRoom && !isGiftMsg && msg.id.startsWith('system-center-treasure-')) {
        return false;
      }

      if (isRoomEntryMessage(msg)) {
        const userKey = msg.user?.id || msg.user?.name || 'system';
        return latestEntryIdByUser.get(userKey) === baseId;
      }
      return true;
    });
  }, [messages, isPrivateRoom]);

  const lastMessageKeyRef = useRef<string | null>(null);
  const lastCountRef = useRef<number>(0);

  useEffect(() => {
    const lastId =
      deduplicatedMessages.length > 0
        ? deduplicatedMessages[deduplicatedMessages.length - 1].id
        : null;
    if (
      lastId !== lastMessageKeyRef.current ||
      deduplicatedMessages.length > lastCountRef.current
    ) {
      lastMessageKeyRef.current = lastId;
      lastCountRef.current = deduplicatedMessages.length;
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    } else {
      lastCountRef.current = deduplicatedMessages.length;
    }
  }, [deduplicatedMessages]);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        padding: '12px 70px 56px 10px',
        overflowY: 'auto',
        maskImage: 'linear-gradient(to bottom, transparent 0px, black 16px, black 100%)',
        WebkitMaskImage:
          'linear-gradient(to bottom, transparent 0px, black 16px, black 100%)',
      }}
      className="flex-1 min-h-0 overflow-x-hidden select-none no-scrollbar"
    >
      {deduplicatedMessages.map((msg) => (
        <RenderMessage
          key={msg.id}
          item={msg}
          onSelectUser={stableSelectUser}
          getRooms={stableGetRooms}
          onJoinRoomLink={stableJoinRoomLink}
          roomName={roomName}
          isPrivateRoom={isPrivateRoom}
        />
      ))}
      <div ref={bottomRef} />
    </div>
  );
};
