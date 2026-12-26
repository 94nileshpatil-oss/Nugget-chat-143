export type UserRole = 'user' | 'admin' | 'co-host' | 'APP_OFFICIAL';

export type SpeakingIntensity = 'low' | 'medium' | 'high';

export interface PrivacySettings {
  privateAccount?: boolean;
  personalizedAds?: boolean;
  hideOnlineStatus: boolean;
  hideVisitors: boolean;
  hideWealthLevel: boolean;
  allowDirectMessages: 'everyone' | 'following' | 'nobody';
  allowRoomInvites: 'everyone' | 'following' | 'nobody';
  allowMentions?: 'everyone' | 'following' | 'nobody';
  allowDMsFromStrangers?: boolean;
  showOnlineStatus?: boolean;
  privateRoomAccess?: boolean;
}

export interface User {
  id: string;
  uid?: string;
  name: string;
  displayName?: string;
  username?: string;
  avatar: string; // Front DP
  frontDP?: string; // Front DP (Avatar in Rooms)
  photoURL?: string; // Standard photo URL / fallback
  coverPhoto?: string; // Back DP (Cover Photo)
  backDP?: string; // Back DP (Room & Profile Banner)
  level: number;
  role: UserRole;
  isOfficial?: boolean;
  numericId?: string;
  email?: string;
  gender?: 'male' | 'female' | 'secret';
  age?: number;
  birthday?: string;
  country?: string;
  countryFlag?: string;
  language?: string;
  bio?: string;
  handle?: string;
  starSign?: string;
  followers?: string[];
  following?: string[];
  coins: number;
  ownedFrames?: string[];
  equippedFrame?: string;
  ownedBubbles?: string[];
  equippedBubble?: string;
  ownedThemes?: string[];
  equippedTheme?: string;
  lastLoginDate?: string;
  loginStreak?: number;
  privacy?: PrivacySettings;
  boundEmail?: string;
  boundPhone?: string;
  googleEmail?: string;
  isGoogleUser?: boolean;
  isHost?: boolean;
}

export interface Seat {
  id: number;
  status: 'empty' | 'occupied' | 'locked';
  userId?: string | null;
  numericId?: string | null;
  user?: User | null;
  isSpeaking?: boolean;
  speakingIntensity?: SpeakingIntensity;
  isMuted?: boolean;
  isLocked?: boolean;
}

export interface Chatroom {
  id: string;
  name: string;
  roomName?: string;
  adminName?: string;
  adminPhoto?: string;
  adminId?: string;
  hostId?: string;
  hostUid?: string;
  ownerId?: string;
  admins?: string[];
  adminIds?: string[];
  adminUid?: string;
  adminPresent?: boolean;
  openToBattle?: boolean;
  visibility?: 'public' | 'private';
  roomType?: 'treasure' | 'private';
  treasureProgress?: number;
  category: string;
  seats: Seat[];
  activeUsersCount?: number;
  onlineUsers?: User[];
  isPrivate?: boolean;
  isLocked?: boolean;
  chatMode?: 'everyone' | 'seat-only' | 'owner-only';
  tags?: string[];
  backgroundUrl?: string;
  roomTheme?: string | null;
  lastGiftAnimationFor?: string | null;
  lastGiftEventId?: string | null;
  lastGiftSenderName?: string | null;
  lastGiftReceiverName?: string | null;
  lastGiftIcon?: string | null;
  lastGiftName?: string | null;
  lastGiftCount?: number | null;
  createdBy?: string;
  createdAt?: number | unknown;
  updatedAt?: number | unknown;
}

export interface Message {
  id: string;
  user: User;
  message: string;
  time: string;
  createdAtMs?: number;
  isSending?: boolean;
  type?: 'text' | 'sticker' | 'gift' | string;
  stickerUrl?: string;
  text?: string;
  giftData?: {
    giftId?: string;
    giftName: string;
    giftIcon: string;
    giftImage?: string;
    count: number;
    receiverName: string;
    receiverId?: string;
    recipientSeatId?: number;
    cost?: number;
    animationType?: Gift['animationType'];
    previewEmoji?: string;
  };
}

export interface Gift {
  id: string;
  name: string;
  cost: number;
  icon: string;
  animationType: 'sparkle' | 'rocket' | 'heart' | 'crown' | 'dragon';
  category?: 'all' | 'birthday' | 'popular' | 'luxury';
  tag?: string;
}

export interface GiftEvent {
  id: string;
  sender: User;
  receiverId?: string;
  recipientSeatId?: number;
  receiverName?: string;
  gift: Gift;
  count: number;
  timestamp: number;
}

export interface Reaction {
  id: string;
  emoji: string;
  x: number;
  y: number;
  seatId?: number;
}

export interface DirectMessage {
  id: string;
  firestoreDocId?: string;
  senderId: string;
  receiverId: string;
  message: string;
  timestamp: number;
  isRead: boolean;
  type?: 'text' | 'room_invite' | 'photo' | 'gift' | 'gif';
  imageUrl?: string;
  giftData?: Message['giftData'];
}

export interface DMConversation {
  partnerUser: User;
  lastMessage?: string;
  lastMessageTime?: string;
  lastMessageTimestamp?: number;
  lastMessageIsMine?: boolean;
  lastMessageIsRead?: boolean;
  unreadCount: number;
}

export interface BattleMvp {
  userId: string;
  name: string;
  avatar: string;
  coins: number;
}

export interface BattleConclusionResult {
  winnerRoomName: string;
  winnerAvatar: string;
  margin: number;
  homeScore: number;
  rivalScore: number;
  homeMvp?: BattleMvp;
  rivalMvp?: BattleMvp;
  mvpBonusReward?: number;
}

export interface FrameItem {
  id: string;
  name: string;
  cost: number;
  durationLabel: string;
  tag?: string;
  category: 'frames' | 'animated_avatars' | 'mini_profile';
  badge?: string;
  gradient: string;
  description: string;
  svgPreview: string;
}

export interface SeatRequest {
  id: string;
  roomId: string;
  requesterUid: string;
  seatNumber: number;
  micReady: boolean;
  user: User;
  createdAtMs: number;
  updatedAtMs?: number;
}

export type PkBattleDurationSec = 900 | 1800 | 3600;

export type PkBattleStatus =
  | 'pending'
  | 'active'
  | 'declined'
  | 'cancelled'
  | 'ended';

export interface PkBattleSession {
  id: string;
  roomIds: [string, string];
  challengerRoomId: string;
  challengerRoomName: string;
  challengerAdminUid: string;
  challengerAdminName: string;
  challengerAdminPhoto: string;
  targetRoomId: string;
  targetRoomName: string;
  targetAdminUid: string;
  targetAdminName: string;
  targetAdminPhoto: string;
  durationSec: PkBattleDurationSec;
  status: PkBattleStatus;
  challengerScore: number;
  targetScore: number;
  createdAtMs: number;
  startedAtMs: number;
  endsAtMs: number;
  updatedAtMs?: number;
}

export interface UserPost {
  id: string;
  authorUid: string;
  authorUser: User;
  imageUrl: string;
  caption: string;
  likes: string[];
  likesCount: number;
  createdAtMs: number;
  updatedAtMs?: number;
}

export interface ShakeSession {
  id: string;
  participants: [string, string];
  userAId: string;
  userBId: string;
  aliasA: string;
  aliasB: string;
  status: 'active' | 'ended';
  revealA: boolean;
  revealB: boolean;
  revealedUserA?: User | null;
  revealedUserB?: User | null;
  createdAtMs: number;
  updatedAtMs?: number;
}

export interface ShakeMessage {
  id: string;
  sessionId: string;
  participants: [string, string];
  senderId: string;
  senderAlias: string;
  text: string;
  createdAtMs: number;
}

export interface UserPostComment {
  id: string;
  postId: string;
  authorUid: string;
  authorUser: User;
  text: string;
  createdAtMs: number;
}

export interface RoomCoHost {
  id: string;
  roomId: string;
  uid: string;
  addedByUid: string;
  user: User;
  createdAtMs: number;
  updatedAtMs?: number;
}

export interface RoomUserReport {
  id: string;
  roomId: string;
  targetUid: string;
  reporterUid: string;
  reporterName: string;
  reason: string;
  targetUser: User;
  createdAtMs: number;
  updatedAtMs?: number;
}

export interface RoomBlockedUser {
  id: string;
  roomId: string;
  uid: string;
  blockedByUid: string;
  blockedByName: string;
  reason: string;
  user: User;
  createdAtMs: number;
  updatedAtMs?: number;
}

export type CoinPurchaseStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface CoinPurchaseRequest {
  id: string;
  userId: string;
  numericId: string;
  userName: string;
  userAvatar: string;
  coins: number;
  priceLabel: string;
  paymentId: string;
  status: CoinPurchaseStatus;
  rejectionReason?: string | null;
  reviewedByUid?: string | null;
  createdAtMs: number;
  updatedAtMs: number;
}

