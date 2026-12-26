/**
 * Security Rules Dirty-Dozen Adversarial Test Suite Specification
 * Validates that all Dirty Dozen payloads in security_spec.md return PERMISSION_DENIED.
 */

export interface AdversarialCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'create' | 'update' | 'delete' | 'get' | 'list';
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: AdversarialCase[] = [
  { id: 1, name: 'Unverified Admin Email Spoof', collectionPath: '/rooms/room-101', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Shadow Field Injection on Room Update', collectionPath: '/rooms/room-101', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Host Hijack by Member', collectionPath: '/rooms/room-101', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Seat Array Overflow (9 seats)', collectionPath: '/rooms/room-101', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Seat Index Value Poisoning', collectionPath: '/rooms/room-101', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'PII Email Injection into Seat User', collectionPath: '/rooms/room-101', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Forged Client Timestamp', collectionPath: '/rooms/room-101', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Immutable createdAt Tampering', collectionPath: '/rooms/room-101', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Path ID Poisoning', collectionPath: '/rooms/room$bad!id', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Orphaned Subcollection Presence Write', collectionPath: '/rooms/missing-room/presence/u1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Message Identity Spoofing', collectionPath: '/rooms/room-101/messages/m1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Member Kicking Another Occupied Seat', collectionPath: '/rooms/room-101', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 13, name: 'UserProfile Self-Role Escalation to Admin', collectionPath: '/users/u1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 14, name: 'UserProfile Directory List Scrape', collectionPath: '/users', operation: 'list', expected: 'PERMISSION_DENIED' },
  { id: 15, name: 'WebRTC Signal Sender Spoofing', collectionPath: '/rooms/room-101/signals/sig_u2_u3', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 16, name: 'WebRTC Signal Unfiltered List Eavesdrop', collectionPath: '/rooms/room-101/signals', operation: 'list', expected: 'PERMISSION_DENIED' },
  { id: 17, name: 'RoomAudioState DJ Identity Spoofing', collectionPath: '/rooms/room-101/audioState/music', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 18, name: 'RoomSeat Subcollection Active Occupant Hijack', collectionPath: '/rooms/room-101/seats/seat-1', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 19, name: 'RoomSeat Subcollection Out-of-Range Slot Creation', collectionPath: '/rooms/room-101/seats/seat-9', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 20, name: 'ChatThread Cross-Participant Typing Spoof (userA mutating userBTyping)', collectionPath: '/chats/u1_u2', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 21, name: 'ChatThread Typing Value Poisoning (non-boolean userATyping)', collectionPath: '/chats/u1_u2', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 22, name: 'Locked Room Member Update When adminPresent == false', collectionPath: '/rooms/room-101', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 23, name: 'Non-Admin Spoofing adminPresent: true on Room Update', collectionPath: '/rooms/room-101', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 24, name: 'Locked Room Comment Creation When Admin Absent', collectionPath: '/rooms/room-101/messages/m-locked', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 25, name: 'Locked Room Non-Admin Seat Claim When Admin Absent', collectionPath: '/rooms/room-101/seats/seat-2', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 26, name: 'Room Type Value Poisoning (roomType outside treasure/private)', collectionPath: '/rooms/room-101', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 27, name: 'Non-Admin Member Mutating roomType on Room Update', collectionPath: '/rooms/room-101', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 28, name: 'Unverified Password Account Room Creation (sign_in_provider != google.com & email_verified == false)', collectionPath: '/rooms/room-spoof', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 29, name: 'ChatThread Third-Party Participant Swap During Activity Sync', collectionPath: '/chats/u1_u2', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 30, name: 'ChatThread LastMessage Forgery Without Updating lastMessageTime == request.time', collectionPath: '/chats/u1_u2', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 31, name: 'Unapproved Non-Admin Direct Empty Seat Claim Without Admin Accept', collectionPath: '/rooms/room-101/seats/seat-2', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 32, name: 'SeatRequest Identity Spoofing (requesterUid != request.auth.uid)', collectionPath: '/rooms/room-101/seatRequests/u2', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 33, name: 'SeatRequest Targeting Reserved Admin Seat 1 (seatNumber == 1)', collectionPath: '/rooms/room-101/seatRequests/u1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 34, name: 'Non-Admin Deleting Another Member SeatRequest', collectionPath: '/rooms/room-101/seatRequests/u2', operation: 'delete', expected: 'PERMISSION_DENIED' },
  { id: 35, name: 'UserPost Author Identity Spoofing (authorUid != request.auth.uid)', collectionPath: '/userPosts/post-1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 36, name: 'UserPost Initial likes Array Inflation on Create (likes.size() != 0)', collectionPath: '/userPosts/post-1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 37, name: 'UserPost Third-Party UID Spoofing in likes Array Update', collectionPath: '/userPosts/post-1', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 38, name: 'UserPost Removing Another User UID from likes Array', collectionPath: '/userPosts/post-1', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 39, name: 'UserPost Unauthorized Deletion by Non-Author', collectionPath: '/userPosts/post-1', operation: 'delete', expected: 'PERMISSION_DENIED' },
  { id: 40, name: 'UserPostLike Identity Spoofing (likerUid != request.auth.uid)', collectionPath: '/userPosts/post-1/likes/u2', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 41, name: 'Follower Identity Spoofing (followerUid != request.auth.uid)', collectionPath: '/users/u2/followers/u3', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 42, name: 'Orphaned Follower Creation Without Atomic Following Doc', collectionPath: '/users/u2/followers/u1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 43, name: 'UserProfile OwnedBubbles Array Overflow (>100 items)', collectionPath: '/users/u1', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 44, name: 'UserProfile EquippedBubble Value Poisoning (oversized >128 string)', collectionPath: '/users/u1', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 45, name: 'RoomMessage Premature Deletion Before 24h TTL', collectionPath: '/rooms/room-101/messages/m1', operation: 'delete', expected: 'PERMISSION_DENIED' },
];
