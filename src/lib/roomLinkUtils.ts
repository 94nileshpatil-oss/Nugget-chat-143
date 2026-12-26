import { Chatroom } from '../types';

export interface ParsedRoomInvite {
  roomId: string;
  displayLink: string;
  noteText: string;
  isStandaloneId: boolean;
}

export interface RoomMessageSegment {
  offset: number;
  text: string;
  isLink: boolean;
  roomId: string | null;
}

const EXPLICIT_LINK_TOKEN_REGEX =
  /(?:https?:\/\/nuggetparty\.app\/(?:room|chatroom)\/[^\s"'<>]+|nuggetparty:\/\/(?:room|chatroom)\/[^\s"'<>]+|https?:\/\/[^\s"'<>]*\/(?:room|chatroom)\/[^\s"'<>]+|nuggetparty\.app\/(?:room|chatroom)\/[^\s"'<>]+|https?:\/\/[^\s"'<>]*[?&]room=[a-zA-Z0-9_-]+[^\s"'<>]*|\/(?:chatroom|room)\/[a-zA-Z0-9_-]+(?:\?[^\s"'<>]*)?)/i;

const GLOBAL_LINK_TOKEN_REGEX =
  /(https?:\/\/nuggetparty\.app\/(?:room|chatroom)\/[^\s"'<>]+|nuggetparty:\/\/(?:room|chatroom)\/[^\s"'<>]+|https?:\/\/[^\s"'<>]*\/(?:room|chatroom)\/[^\s"'<>]+|nuggetparty\.app\/(?:room|chatroom)\/[^\s"'<>]+|https?:\/\/[^\s"'<>]*[?&]room=[a-zA-Z0-9_-]+[^\s"'<>]*|\/(?:chatroom|room)\/[a-zA-Z0-9_-]+(?:\?[^\s"'<>]*)?)/gi;

const SYSTEM_CHAT_PHRASE_REGEX =
  /\b(entered the room|joined the room|joined seat|treasure box opened|welcome to)\b/i;

function sanitizeExtractedId(raw: string): string | null {
  const cleaned = raw
    .trim()
    .replace(/^[#/]+/, '')
    .split(/[\s\n\r?&#"'<>)\],.!;:]/)[0]
    .replace(/\/+$/, '')
    .trim();

  if (!cleaned || cleaned.length > 64) return null;
  if (!/^[a-zA-Z0-9_-]+$/.test(cleaned)) return null;
  return cleaned;
}

export function findMatchingRoomInList(
  rawRoomId: string,
  rooms?: Chatroom[]
): Chatroom | null {
  if (!rooms || rooms.length === 0 || !rawRoomId) return null;
  const trimmed = rawRoomId.trim();
  const lower = trimmed.toLowerCase();
  const stripped = lower.replace(/^room[-_]?/i, '');

  // 1. Exact ID match
  const exact = rooms.find((r) => r.id.toLowerCase() === lower);
  if (exact) return exact;

  // 2. Prefix match (e.g. "101" -> "room-101")
  const prefixed = rooms.find((r) => r.id.toLowerCase() === `room-${lower}`);
  if (prefixed) return prefixed;

  // 3. Stripped room code match (e.g. "room-101" vs "101")
  if (stripped.length > 0) {
    const codeMatch = rooms.find(
      (r) => r.id.replace(/^room[-_]?/i, '').toLowerCase() === stripped
    );
    if (codeMatch) return codeMatch;
  }

  // 4. Shorthand aliases ("room1" -> "room-101" / first room, "room2" -> "room-102" / second room)
  if (lower === 'room1' || lower === 'room-1' || lower === 'room_1') {
    return rooms.find((r) => r.id === 'room-101') || rooms[0] || null;
  }
  if (lower === 'room2' || lower === 'room-2' || lower === 'room_2') {
    return rooms.find((r) => r.id === 'room-102') || rooms[1] || null;
  }

  return null;
}

export function getRoomIdCandidateList(rawRoomId: string): string[] {
  const clean = rawRoomId.trim();
  if (!clean) return [];
  const lower = clean.toLowerCase();
  const candidates: string[] = [];

  const pushUnique = (id: string) => {
    if (id && /^[a-zA-Z0-9_-]{1,128}$/.test(id) && !candidates.includes(id)) {
      candidates.push(id);
    }
  };

  if (lower === 'room1' || lower === 'room-1' || lower === 'room_1') {
    pushUnique('room-101');
  } else if (lower === 'room2' || lower === 'room-2' || lower === 'room_2') {
    pushUnique('room-102');
  }

  pushUnique(clean);
  if (!lower.startsWith('room-')) {
    pushUnique(`room-${clean}`);
  }
  const stripped = clean.replace(/^room[-_]?/i, '');
  if (stripped && stripped !== clean) {
    pushUnique(`room-${stripped}`);
    pushUnique(stripped);
  }

  return candidates;
}

function isStandaloneRoomIdToken(text: string, knownRooms?: Chatroom[]): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 3 || trimmed.length > 64) return false;
  if (/\s/.test(trimmed)) return false;
  if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) return false;

  // Match if it corresponds to an existing known room (e.g. "101", "102", "room-101")
  if (knownRooms && findMatchingRoomInList(trimmed, knownRooms)) {
    return true;
  }

  // Match UUID v4 room IDs (e.g. "414c3145-d0a4-4981-b027-b75b10356c46")
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) {
    return true;
  }

  // Match explicit room prefix (e.g. "room1", "room-101", "room_vip")
  if (/^room[-_]?[a-zA-Z0-9_-]{1,40}$/i.test(trimmed)) {
    return true;
  }

  // Match roomId alphanumeric pattern containing letters + digits (e.g. "djsonic123", "test123")
  if (trimmed.length < 30 && /^(?=.*[a-zA-Z])(?=.*[0-9])[a-zA-Z0-9_-]{4,29}$/.test(trimmed)) {
    return true;
  }

  return false;
}

export const isRoomLink = (text: string, knownRooms?: Chatroom[]): boolean => {
  if (!text || typeof text !== 'string') return false;
  if (SYSTEM_CHAT_PHRASE_REGEX.test(text)) return false;

  const lower = text.toLowerCase();
  if (
    lower.includes('nuggetparty://room/') ||
    lower.includes('nuggetparty://chatroom/') ||
    lower.includes('nuggetparty.app/room/') ||
    lower.includes('nuggetparty.app/chatroom/') ||
    lower.includes('/chatroom/') ||
    lower.includes('/room/') ||
    /[?&]room=[a-z0-9_-]+/i.test(text)
  ) {
    return extractRoomId(text, knownRooms) !== null;
  }

  return isStandaloneRoomIdToken(text, knownRooms);
};

export const extractRoomId = (text: string, knownRooms?: Chatroom[]): string | null => {
  if (!text || typeof text !== 'string') return null;
  if (SYSTEM_CHAT_PHRASE_REGEX.test(text)) return null;

  // 1. For nuggetparty://room/abc123 or nuggetparty://chatroom/abc123
  const schemeMatch = text.match(/nuggetparty:\/\/(?:room|chatroom)\/([^\s"'<>]+)/i);
  if (schemeMatch && schemeMatch[1]) {
    const parsed = sanitizeExtractedId(schemeMatch[1]);
    if (parsed) return parsed;
  }

  // 2. For https://nuggetparty.app/room/abc123?d=n, /chatroom/abc123?d=n, or /room/abc123
  const slashRoomMatch = text.match(/\/(?:room|chatroom)\/([^\s"'<>]+)/i);
  if (slashRoomMatch && slashRoomMatch[1]) {
    const parsed = sanitizeExtractedId(slashRoomMatch[1]);
    if (parsed) return parsed;
  }

  // 3. For web invite query links (?room=101&invite=true)
  const queryMatch = text.match(/[?&]room=([a-zA-Z0-9_-]+)/i);
  if (queryMatch && queryMatch[1]) {
    const parsed = sanitizeExtractedId(queryMatch[1]);
    if (parsed) return parsed;
  }

  // 4. Standalone roomId paste (e.g. "djsonic123", "room1", "414c3145-d0a4-4981-b027-b75b10356c46")
  if (isStandaloneRoomIdToken(text, knownRooms)) {
    return sanitizeExtractedId(text.trim());
  }

  return null;
};

export function formatShortRoomCode(roomId: string): string {
  const clean = roomId.replace(/^room[-_]?/i, '').trim();
  return clean || roomId.trim();
}

export function buildRoomShareUrl(roomId: string): string {
  const cleanId = roomId.trim() || '101';
  return `https://nuggetparty.app/room/${cleanId}?d=n`;
}

export function buildApkRoomDeepLink(roomId: string): string {
  const cleanId = roomId.trim() || '101';
  return `nuggetparty://room/${cleanId}`;
}

export function buildPlainChatroomPath(roomId: string): string {
  const cleanId = roomId.trim() || '101';
  return `/chatroom/${cleanId}?d=n`;
}

export function buildShareChatRoomInviteMessage(
  room: Pick<Chatroom, 'id' | 'name' | 'roomName'>,
  inviterName?: string
): string {
  const cleanRoomId = room.id.trim() || '101';
  // Keep user's display name & room name with special Unicode fonts/emojis intact as-is
  const currentUserName = inviterName && inviterName.trim().length > 0 ? inviterName : 'Host';
  const roomName =
    room.name && room.name.trim().length > 0
      ? room.name
      : room.roomName && room.roomName.trim().length > 0
        ? room.roomName
        : formatFallbackRoomTitle(cleanRoomId);

  const trackingHttpsLink = buildRoomShareUrl(cleanRoomId);
  return `You have been invited by ${currentUserName} to join chatroom ${roomName}. Click on this link to join and have a fun conversation: ${trackingHttpsLink}`;
}

export function tokenizeMessageWithRoomLinks(
  text: string,
  knownRooms?: Chatroom[]
): RoomMessageSegment[] {
  if (!text) return [];

  if (SYSTEM_CHAT_PHRASE_REGEX.test(text)) {
    return [{ offset: 0, text, isLink: false, roomId: null }];
  }

  const segments: RoomMessageSegment[] = [];
  const regex = new RegExp(GLOBAL_LINK_TOKEN_REGEX.source, 'gi');
  let cursor = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const rawMatched = match[0];
    const matchStart = match.index;

    // Trim trailing sentence punctuation so only the actual link is blue & underlined
    const cleanLink = rawMatched.replace(/[.,!;:)\\]+$/, '');
    const parsedRoomId = extractRoomId(cleanLink, knownRooms);

    if (!parsedRoomId) {
      continue;
    }

    if (matchStart > cursor) {
      segments.push({
        offset: cursor,
        text: text.slice(cursor, matchStart),
        isLink: false,
        roomId: null,
      });
    }

    segments.push({
      offset: matchStart,
      text: cleanLink,
      isLink: true,
      roomId: parsedRoomId,
    });

    cursor = matchStart + cleanLink.length;
  }

  if (segments.length === 0) {
    // Check if the entire message is a standalone roomId (e.g. "test123" or UUID)
    if (isStandaloneRoomIdToken(text, knownRooms)) {
      const standaloneId = sanitizeExtractedId(text.trim());
      if (standaloneId) {
        return [
          {
            offset: 0,
            text,
            isLink: true,
            roomId: standaloneId,
          },
        ];
      }
    }
    return [{ offset: 0, text, isLink: false, roomId: null }];
  }

  if (cursor < text.length) {
    segments.push({
      offset: cursor,
      text: text.slice(cursor),
      isLink: false,
      roomId: null,
    });
  }

  return segments;
}

export function parseRoomInviteMessage(
  text: string,
  knownRooms?: Chatroom[]
): ParsedRoomInvite | null {
  const roomId = extractRoomId(text, knownRooms);
  if (!roomId) return null;

  const tokenMatch = text.match(EXPLICIT_LINK_TOKEN_REGEX);
  if (tokenMatch && tokenMatch[0]) {
    const rawLink = tokenMatch[0];
    const normalizedNote = text
      .replace(rawLink, '')
      .replace(/\r\n/g, '\n')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n[ \t]+/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    return {
      roomId,
      displayLink: rawLink,
      noteText: normalizedNote,
      isStandaloneId: false,
    };
  }

  return {
    roomId,
    displayLink: buildRoomShareUrl(roomId),
    noteText: '',
    isStandaloneId: true,
  };
}

export function formatFallbackRoomTitle(roomId: string): string {
  const clean = roomId.replace(/^room[-_]?/i, '').trim();
  if (!clean) return 'Live Voice Room';
  if (/^\d+$/.test(clean)) {
    return 'Party Room';
  }
  const readable = clean
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
  return `${readable}'s Room`;
}
