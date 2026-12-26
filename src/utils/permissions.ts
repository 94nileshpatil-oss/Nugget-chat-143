import { Chatroom, RoomCoHost, User } from '../types';
import { getRoomAdminIds, isPlaceholderSeedUserId, isUserRoomOwner } from '../lib/userUtils';

export type RoomUser = {
  uid: string;
  role?: 'owner' | 'admin' | 'member';
};

export type Room = {
  ownerId: string;
  admins?: string[]; // admin ke uid ki list
  seatedUsers?: string[]; // mic pe baithe logo ke uid
  isLocked?: boolean;
  chatMode?: 'everyone' | 'seat-only' | 'owner-only';
};

// Ye function batayega kaun message bhej sakta hai
export function canSendMessage(user: RoomUser | null, room: Room): boolean {
  if (!user) return false;

  // 1. Owner ko hamesha permission hai
  if (user.uid === room.ownerId) return true;

  // 2. Admin ko hamesha permission hai - YEHI FIX HAI
  if (room.admins?.includes(user.uid)) return true;
  if (user.role === 'admin') return true;

  // 3. Agar ChatMode owner-only hai, to baki koi nahi bhej sakta
  if (room.chatMode === 'owner-only') return false;

  // 4. Agar Room Lock hai, to sirf Seat wale bhej sakte hai
  if (room.isLocked || room.chatMode === 'seat-only') {
    return room.seatedUsers?.includes(user.uid) ?? false;
  }

  // 5. Public Room hai to sab bhej sakte hai
  return true;
}

export function canChatroomUserSendMessage(params: {
  user?: User | null;
  authUid?: string | null;
  room?: Chatroom | null;
  isRoomLocked: boolean;
  isPrimaryAdmin?: boolean;
  coHosts?: RoomCoHost[];
  extraSeatedUids?: string[];
}): boolean {
  const {
    user,
    authUid,
    room,
    isRoomLocked,
    isPrimaryAdmin = false,
    coHosts = [],
    extraSeatedUids = [],
  } = params;

  if (!user || !room) return false;

  const resolvedUid = (authUid || user.uid || user.id || '').trim();
  if (!resolvedUid || isPlaceholderSeedUserId(resolvedUid)) {
    return false;
  }

  const isOwner = isUserRoomOwner(
    room,
    { id: user.id, uid: user.uid, authUid: resolvedUid },
    isPrimaryAdmin
  );

  const ownerIds = getRoomAdminIds(room);
  const ownerId = isOwner ? resolvedUid : ownerIds[0] || '';

  const adminSet = new Set<string>();
  if (Array.isArray(room.admins)) {
    for (const id of room.admins) {
      if (typeof id === 'string' && id.trim()) adminSet.add(id.trim());
    }
  }
  if (Array.isArray(room.adminIds)) {
    for (const id of room.adminIds) {
      if (typeof id === 'string' && id.trim()) adminSet.add(id.trim());
    }
  }
  for (const ch of coHosts) {
    if (ch?.uid) adminSet.add(ch.uid.trim());
  }
  if (isPrimaryAdmin) {
    adminSet.add(resolvedUid);
  }

  const seatedSet = new Set<string>(
    extraSeatedUids.filter((id) => typeof id === 'string' && id.trim().length > 0)
  );
  for (const s of room.seats || []) {
    if (s?.status === 'occupied') {
      for (const candidate of [s.userId, s.user?.uid, s.user?.id]) {
        if (
          typeof candidate === 'string' &&
          candidate.trim().length > 0 &&
          !isPlaceholderSeedUserId(candidate)
        ) {
          seatedSet.add(candidate.trim());
        }
      }
    }
  }

  const normalizedRole: RoomUser['role'] = isOwner
    ? 'owner'
    : isPrimaryAdmin ||
        user.role === 'admin' ||
        user.role === 'co-host' ||
        adminSet.has(resolvedUid)
      ? 'admin'
      : 'member';

  return canSendMessage(
    {
      uid: resolvedUid,
      role: normalizedRole,
    },
    {
      ownerId,
      admins: Array.from(adminSet),
      seatedUsers: Array.from(seatedSet),
      isLocked: Boolean(room.isLocked || isRoomLocked),
      chatMode: room.chatMode,
    }
  );
}
