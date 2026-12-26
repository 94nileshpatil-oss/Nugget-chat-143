import { Seat, User } from '../types';
import {
  SPECIAL_UNICODE_CLASS,
  FancyText,
  hasSpecialUnicode,
  getSpecialUnicodeClass,
  renderUnicodeText,
} from './unicodeText';

export {
  SPECIAL_UNICODE_CLASS,
  FancyText,
  hasSpecialUnicode,
  getSpecialUnicodeClass,
  renderUnicodeText,
};

export function getUserDisplayId(user: User): string {
  if (user.numericId) return user.numericId;
  const numMatch = user.id.match(/\d+/);
  if (numMatch) return numMatch[0];
  let hash = 0;
  for (let i = 0; i < user.id.length; i++) {
    hash = (hash << 5) - hash + user.id.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash % 900000 + 100000).toString();
}

export function maskEmail(email?: string | null): string {
  if (!email || !email.includes('@')) return '****@gmail.com';
  const [localPart, domain] = email.split('@');
  if (!localPart || !domain) return '****@gmail.com';
  if (localPart.length <= 2) {
    return `${localPart[0] || '*'}****@${domain}`;
  }
  const visiblePrefix = localPart.slice(0, Math.min(4, localPart.length - 1));
  return `${visiblePrefix}****@${domain}`;
}

export function getRoomAdminIds(
  roomData?: {
    adminId?: string | null;
    hostUid?: string | null;
    hostId?: string | null;
    createdBy?: string | null;
    ownerId?: string | null;
  } | null,
  fallbackAdminId?: string | null
): string[] {
  const rawList = [
    roomData?.hostUid,
    roomData?.adminId,
    roomData?.hostId,
    roomData?.createdBy,
    roomData?.ownerId,
    fallbackAdminId,
  ];
  const unique: string[] = [];
  for (const val of rawList) {
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed.length > 0 && !PLACEHOLDER_SEED_USER_IDS.has(trimmed) && !unique.includes(trimmed)) {
        unique.push(trimmed);
      }
    }
  }
  return unique;
}

export function getRoomAdminId(
  roomData?: {
    adminId?: string | null;
    hostId?: string | null;
    createdBy?: string | null;
    hostUid?: string | null;
    ownerId?: string | null;
  } | null
): string | undefined {
  const realOwners = getRoomAdminIds(roomData);
  if (realOwners.length > 0) {
    return realOwners[0];
  }
  const fallback =
    roomData?.adminId ||
    roomData?.hostId ||
    roomData?.createdBy ||
    roomData?.hostUid ||
    roomData?.ownerId;
  return typeof fallback === 'string' && fallback.trim().length > 0
    ? fallback.trim()
    : undefined;
}

export function isUserRoomOwner(
  roomData?: {
    id?: string | null;
    adminId?: string | null;
    hostUid?: string | null;
    hostId?: string | null;
    createdBy?: string | null;
    ownerId?: string | null;
  } | null,
  userIdentity?: {
    id?: string | null;
    uid?: string | null;
    authUid?: string | null;
  } | null,
  isPrimaryAdmin = false
): boolean {
  if (!roomData) return false;
  if (roomData.id === 'room-101') {
    if (isPrimaryAdmin) return true;
  }
  const ownerIds = new Set(getRoomAdminIds(roomData));
  if (ownerIds.size === 0) return false;

  const myIds = [userIdentity?.authUid, userIdentity?.uid, userIdentity?.id]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .map((v) => v.trim())
    .filter((v) => !PLACEHOLDER_SEED_USER_IDS.has(v));

  return myIds.some((id) => ownerIds.has(id));
}

const PLACEHOLDER_SEED_USER_IDS = new Set([
  'user-1',
  'user-2',
  'user-3',
  'user-4',
  'user-5',
  'user-admin-1',
  'host-2',
  'guest-logged-out',
  'nugget-official-host-101',
  'host-dj-sonic',
  'room-host',
]);

export function isPlaceholderSeedUserId(rawId?: string | null): boolean {
  if (!rawId || typeof rawId !== 'string') return false;
  return PLACEHOLDER_SEED_USER_IDS.has(rawId.trim());
}

export function isSameUserIdentity(
  candidate?: { id?: string | null; uid?: string | null } | null,
  currentUser?: { id?: string | null; uid?: string | null } | null,
  authUid?: string | null
): boolean {
  if (!candidate) return false;
  const candidateIds = [candidate.uid, candidate.id]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .map((v) => v.trim());
  if (candidateIds.length === 0) return false;

  const selfIds = new Set(
    [authUid, currentUser?.uid, currentUser?.id]
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      .map((v) => v.trim())
  );
  if (selfIds.size === 0) return false;

  return candidateIds.some((cid) => selfIds.has(cid));
}

export function isUserSeatedInRoom(
  room?: {
    seats?: Seat[] | null;
  } | null,
  candidate?: { id?: string | null; uid?: string | null } | string | null
): boolean {
  if (!room?.seats || !candidate) return false;
  const candidateIds =
    typeof candidate === 'string'
      ? [candidate.trim()].filter(Boolean)
      : [candidate.uid, candidate.id]
          .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
          .map((v) => v.trim());
  if (candidateIds.length === 0) return false;

  return room.seats.some((s) => {
    if (!s || s.status !== 'occupied') return false;
    const seatIds = [s.userId, s.user?.uid, s.user?.id]
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      .map((v) => v.trim());
    return candidateIds.some((cid) => seatIds.includes(cid));
  });
}

export function getEligibleGiftRecipients(
  room?: {
    id?: string | null;
    adminId?: string | null;
    hostId?: string | null;
    createdBy?: string | null;
    hostUid?: string | null;
    ownerId?: string | null;
    adminName?: string | null;
    adminPhoto?: string | null;
    seats?: Seat[] | null;
    onlineUsers?: User[] | null;
  } | null,
  currentUser?: User | null,
  authUid?: string | null
): User[] {
  if (!room) return [];
  const adminId = getRoomAdminId(room);
  const seenKeys = new Set<string>();
  const ordered: User[] = [];

  const pushIfEligible = (u?: User | null) => {
    if (!u) return;
    const canonicalKey = (u.uid || u.id || '').trim();
    if (!canonicalKey || isPlaceholderSeedUserId(canonicalKey) || isPlaceholderSeedUserId(u.id)) {
      return;
    }
    if (isSameUserIdentity(u, currentUser, authUid)) {
      return;
    }
    if (seenKeys.has(canonicalKey)) return;
    seenKeys.add(canonicalKey);
    ordered.push(u);
  };

  const seats = room.seats || [];

  // 1. Prioritize seated Room Admin / Host (including Seat 1 in room-101) if not self
  for (const s of seats) {
    if (s.status !== 'occupied' || !s.user) continue;
    const occId = s.user.uid || s.userId || s.user.id;
    const isHostSeat =
      (adminId && (occId === adminId || s.user.id === adminId)) ||
      (room.id === 'room-101' && s.id === 1);
    if (isHostSeat) {
      pushIfEligible(s.user);
    }
  }

  // 2. Other seated users sitting on audio seats (Seats 1–8) excluding self
  for (const s of seats) {
    if (s.status === 'occupied' && s.user) {
      pushIfEligible(s.user);
    }
  }

  return ordered;
}

export function getRoomLockState(
  roomData?: {
    id?: string | null;
    adminId?: string | null;
    hostId?: string | null;
    createdBy?: string | null;
    hostUid?: string | null;
    ownerId?: string | null;
    adminPresent?: boolean | null;
    seats?: Seat[] | null;
  } | null,
  fallbackSeats?: Seat[] | null,
  fallbackAdminId?: string | null
): {
  adminId: string;
  isAdminInRoom: boolean;
  isRoomLocked: boolean;
} {
  // Room ka data se Admin ke sabhi valid IDs nikal
  const ownerIds = getRoomAdminIds(roomData, fallbackAdminId);
  const adminId =
    ownerIds[0] ||
    roomData?.adminId ||
    roomData?.hostId ||
    roomData?.createdBy ||
    roomData?.hostUid ||
    roomData?.ownerId ||
    fallbackAdminId ||
    '';
  const ownerIdSet = new Set(ownerIds);
  const currentSeats = roomData?.seats || fallbackSeats || []; // tere sits ka array

  // Check: Kya Admin abhi kisi bhi sit pe hai (ya Host Seat 1 par real Admin baitha hai)?
  const hasSeatedAdmin = Boolean(
    currentSeats.some((seat, idx) => {
      if (!seat || seat.status !== 'occupied') {
        return false;
      }
      const seatIds = [seat?.userId, seat?.user?.uid, seat?.user?.id]
        .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
        .map((v) => v.trim());
      if (seatIds.length === 0 || seatIds.every((id) => isPlaceholderSeedUserId(id))) {
        return false;
      }
      if (seatIds.some((id) => ownerIdSet.has(id))) {
        return true;
      }
      // Seat 1 is strictly the Admin/Host Seat; default rooms unlock with any real host on Seat 1
      if (
        (seat.id === 1 || idx === 0) &&
        (roomData?.id === 'room-101' ||
          roomData?.id === 'room-102' ||
          ownerIdSet.size === 0)
      ) {
        return true;
      }
      return false;
    })
  );

  // Also honor explicit Firestore roomData.adminPresent === true when Seat 1 hasn't hydrated locally yet
  const isAdminInRoom = hasSeatedAdmin || roomData?.adminPresent === true;

  // Agar Admin nahi hai to Room Locked
  const isRoomLocked = !isAdminInRoom;

  return { adminId, isAdminInRoom, isRoomLocked };
}

export function isPrivateCoupleRoom(
  roomData?: {
    isPrivate?: boolean | null;
    roomType?: 'treasure' | 'private' | string | null;
    visibility?: 'public' | 'private' | string | null;
    category?: string | null;
  } | null
): boolean {
  if (!roomData) return false;
  return Boolean(
    roomData.isPrivate === true ||
      roomData.roomType === 'private' ||
      roomData.visibility === 'private' ||
      roomData.category === 'Private Couple'
  );
}

export const SYSTEM_SEEDED_ROOM_IDS = new Set(['room-101', 'room-102']);

export function hasUserCreatedPublicRoom(
  rooms?: Array<{
    id?: string | null;
    adminId?: string | null;
    hostId?: string | null;
    createdBy?: string | null;
    hostUid?: string | null;
    ownerId?: string | null;
    isPrivate?: boolean | null;
    roomType?: 'treasure' | 'private' | string | null;
    visibility?: 'public' | 'private' | string | null;
    category?: string | null;
  }> | null,
  userId?: string | null
): boolean {
  const trimmedUid = typeof userId === 'string' ? userId.trim() : '';
  if (!trimmedUid || !Array.isArray(rooms) || rooms.length === 0) return false;

  return rooms.some((room) => {
    if (!room) return false;
    const roomId = typeof room.id === 'string' ? room.id.trim() : '';
    if (roomId && SYSTEM_SEEDED_ROOM_IDS.has(roomId)) {
      return false;
    }
    if (isPrivateCoupleRoom(room)) {
      return false;
    }
    const owners = [
      room.adminId,
      room.hostUid,
      room.hostId,
      room.createdBy,
      room.ownerId,
    ]
      .filter((val): val is string => typeof val === 'string' && val.trim().length > 0)
      .map((val) => val.trim());

    return owners.includes(trimmedUid);
  });
}

export function formatCleanRoomName(
  rawName?: string | null,
  fallback = 'Nugget Chat Room'
): string {
  if (typeof rawName !== 'string') return fallback;
  return rawName.trim().length > 0 ? rawName : fallback;
}


export function hasSpecialUnicodeChars(text?: string | null): boolean {
  return hasSpecialUnicode(text);
}

export function getUnicodeFontClass(
  text?: string | null,
  normalClass = ''
): string {
  return hasSpecialUnicode(text) ? 'special-unicode-text' : normalClass;
}

export function getSafeInitials(name?: string | null, fallback = 'U'): string {
  const raw = typeof name === 'string' ? name.trim() : '';
  if (!raw) return fallback;
  const strippedMarks = raw.replace(/\p{M}+/gu, '').trim();
  const source = strippedMarks || raw;
  const words = source.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    const first = Array.from(words[0])[0] || '';
    const second = Array.from(words[1])[0] || '';
    const pair = `${first}${second}`.toUpperCase();
    return pair || fallback;
  }
  const chars = Array.from(source).slice(0, 2).join('').toUpperCase();
  return chars || fallback;
}

/**
 * Checks whether today is the user's birthday based on their birthday string
 * or if they are actively celebrating with a birthday frame equipped from the store.
 */
export function isUserBirthdayToday(user?: Partial<User> | null): boolean {
  if (!user) return false;

  // 1. If birthday string is set (e.g. 'YYYY-MM-DD', 'MM-DD', or 'MM/DD/YYYY')
  if (user.birthday && typeof user.birthday === 'string') {
    const today = new Date();
    const todayMonth = today.getMonth() + 1; // 1-12
    const todayDay = today.getDate(); // 1-31

    const parts = user.birthday
      .split(/[-/]/)
      .map((p) => parseInt(p.trim(), 10))
      .filter((n) => !isNaN(n));

    if (parts.length >= 2) {
      if (parts[0] > 1900) {
        // YYYY-MM-DD
        if (parts[1] === todayMonth && parts[2] === todayDay) return true;
      } else {
        // MM-DD or MM/DD/YYYY
        if (parts[0] === todayMonth && parts[1] === todayDay) return true;
      }
    }
  }

  // 2. Equipped 24h store birthday frame qualifies as actively celebrating their birthday
  const equipped = typeof user.equippedFrame === 'string' ? user.equippedFrame : '';
  if (equipped.startsWith('bday_')) {
    return true;
  }

  return false;
}

const APP_OFFICIAL_UIDS = new Set([
  'Clk11cT9GfYHFpJflA7adElb1k23',
  'user-admin-1',
  'nugget-official-host-101',
]);

const APP_OFFICIAL_NUMERIC_IDS = new Set(['187959']);

const APP_OFFICIAL_EMAILS = new Set([
  '94nileshpatil07@gmail.com',
  '94nileshpatil@gmail.com',
]);

/**
 * Strictly checks whether a user is the verified APP_OFFICIAL account.
 * Regular Room Admins (`role === 'admin'`) NEVER qualify for Official perks.
 */
export function isAppOfficialUser(user?: Partial<User> | null): boolean {
  if (!user) return false;
  if (user.role === 'APP_OFFICIAL' || user.isOfficial === true) {
    return true;
  }
  const uid = typeof user.uid === 'string' ? user.uid.trim() : '';
  const id = typeof user.id === 'string' ? user.id.trim() : '';
  if ((uid && APP_OFFICIAL_UIDS.has(uid)) || (id && APP_OFFICIAL_UIDS.has(id))) {
    return true;
  }
  const numericId = typeof user.numericId === 'string' ? user.numericId.trim() : '';
  if (numericId && APP_OFFICIAL_NUMERIC_IDS.has(numericId)) {
    return true;
  }
  const emailCandidates = [user.email, user.googleEmail, user.boundEmail];
  for (const rawEmail of emailCandidates) {
    if (typeof rawEmail === 'string') {
      const normalized = rawEmail.trim().toLowerCase();
      if (normalized && APP_OFFICIAL_EMAILS.has(normalized)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Checks whether a user is a regular (non-official) Room Admin.
 */
export function isRegularAdminUser(
  user?: Partial<User> | null,
  isRoomAdminOrOwner = false
): boolean {
  if (isAppOfficialUser(user)) return false;
  return Boolean(user?.role === 'admin' || isRoomAdminOrOwner);
}

export function getUserDisplayRole(
  user?: Partial<User> | null,
  isRoomAdminOrOwner = false
): 'APP_OFFICIAL' | 'ADMIN' | 'CO_HOST' | 'USER' {
  if (isAppOfficialUser(user)) return 'APP_OFFICIAL';
  if (user?.role === 'admin' || isRoomAdminOrOwner) return 'ADMIN';
  if (user?.role === 'co-host') return 'CO_HOST';
  return 'USER';
}

/**
 * DM sirf APP_OFFICIAL ko jayega — regular Room Admin ko DM nahi jayega, chahe wo online ho.
 */
export function canReceiveOwnerSupportDM(receiver?: Partial<User> | null): boolean {
  if (!receiver) return false;
  return isAppOfficialUser(receiver) && !isRegularAdminUser(receiver);
}
