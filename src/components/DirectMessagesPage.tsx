import React, { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Send,
  ArrowLeft,
  MessageSquare,
  Mic,
  Check,
  CheckCheck,
  ChevronDown,
  ImagePlus,
  X,
  Loader2,
  MoreVertical,
  Ban,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { User, DMConversation, DirectMessage, Chatroom } from '../types';
import { AvatarWithFrame } from './AvatarWithFrame';
import {
  formatCleanRoomName,
  getUnicodeFontClass,
  getUserDisplayId,
  isAppOfficialUser,
  renderUnicodeText,
} from '../lib/userUtils';
import { DisplayName } from './DisplayName';
import { playSound } from '../lib/sounds';
import {
  buildShareChatRoomInviteMessage,
  isRoomLink,
} from '../lib/roomLinkUtils';
import {
  auth,
  DmConversationPresenceState,
  setDmConversationActivityInFirestore,
  subscribeToDmConversationPresence,
  subscribeToIsDmBlockedByUserInFirestore,
  uploadDmPhotoImage,
} from '../lib/firebase';
import { ChatBubble } from './ChatBubble';
import { UserStyledBubbleBox } from './UserStyledBubbleBox';
import { DmTypingIndicator } from './DmTypingIndicator';
import { ShakeAndChatModal, ShakePhoneIcon } from './ShakeAndChatModal';
import { DmGifPicker, DmGifItem } from './DmGifPicker';

interface DirectMessagesPageProps {
  currentUser: User;
  conversations: DMConversation[];
  activePartner: User | null;
  onSelectPartner: (partner: User | null) => void;
  messages: DirectMessage[];
  onSendMessage: (receiverId: string, text: string, receiverUser?: User) => void;
  onSendPhoto?: (
    receiverId: string,
    imageUrl: string,
    caption?: string,
    receiverUser?: User
  ) => void | Promise<void>;
  onSendGif?: (
    receiverId: string,
    gifUrl: string,
    label?: string,
    receiverUser?: User
  ) => void | Promise<void>;
  rooms?: Chatroom[];
  activeRoom?: Chatroom | null;
  onJoinRoomLink?: (roomId: string) => Promise<void> | void;
  blockedUserIds?: string[];
  onOpenPartnerProfile?: (partner: User) => void;
  onBlockDmUser?: (partner: User) => void | Promise<void>;
  onUnblockDmUser?: (partner: User) => void | Promise<void>;
  onMarkMessagesRead?: (dmIds: string[]) => void | Promise<string[] | void>;
  onRecheckCoinRequest?: (partner: User, coinsHint?: number) => Promise<void> | void;
  isRecheckingCoinRequest?: boolean;
}

const formatRelativeDmTime = (
  timestampMs: number | undefined,
  fallback: string | undefined,
  nowMs: number
): string => {
  if (!timestampMs || !Number.isFinite(timestampMs)) {
    return fallback || 'Today';
  }
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(timestampMs).toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
  });
};

export const DirectMessagesPage: React.FC<DirectMessagesPageProps> = ({
  currentUser,
  conversations,
  activePartner,
  onSelectPartner,
  messages,
  onSendMessage,
  onSendPhoto,
  onSendGif,
  rooms,
  activeRoom,
  onJoinRoomLink,
  blockedUserIds = [],
  onOpenPartnerProfile,
  onBlockDmUser,
  onUnblockDmUser,
  onMarkMessagesRead,
  onRecheckCoinRequest,
  isRecheckingCoinRequest = false,
}) => {
  const [inputVal, setInputVal] = useState('');
  const [inviteSentBanner, setInviteSentBanner] = useState(false);
  const [showRoomPicker, setShowRoomPicker] = useState(false);
  const [showHeaderMoreMenu, setShowHeaderMoreMenu] = useState(false);
  const [isBlockActionBusy, setIsBlockActionBusy] = useState(false);
  const [isBlockedByPartner, setIsBlockedByPartner] = useState(false);
  const [showShakeModal, setShowShakeModal] = useState(false);
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [pendingPhotoFile, setPendingPhotoFile] = useState<File | null>(null);
  const [pendingPhotoPreviewUrl, setPendingPhotoPreviewUrl] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [isSendingPhoto, setIsSendingPhoto] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<{
    url: string;
    caption?: string;
    time?: string;
    senderName: string;
  } | null>(null);
  const [partnerPresence, setPartnerPresence] = useState<DmConversationPresenceState>({
    isPartnerActive: false,
    partnerActiveAtMs: 0,
    isPartnerTyping: false,
    partnerTypingAtMs: 0,
  });
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const bottomRef = useRef<HTMLDivElement>(null);
  const dmInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const gifFileInputRef = useRef<HTMLInputElement>(null);
  const isLocalTypingRef = useRef<boolean>(false);
  const lastTypingWriteMsRef = useRef<number>(0);
  const typingIdleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const markedReadIdsRef = useRef<Set<string>>(new Set());
  const inFlightReadIdsRef = useRef<Set<string>>(new Set());
  const currentUserRef = useRef<User>(currentUser);
  currentUserRef.current = currentUser;

  const myIdentityIds = new Set(
    [currentUser.id, currentUser.uid, auth.currentUser?.uid].filter((v): v is string =>
      Boolean(v)
    )
  );
  const partnerIdentityIds = new Set(
    [activePartner?.id, activePartner?.uid].filter((v): v is string => Boolean(v))
  );

  const chatMsgs = activePartner
    ? messages.filter(
        (m) =>
          (myIdentityIds.has(m.senderId) && partnerIdentityIds.has(m.receiverId)) ||
          (partnerIdentityIds.has(m.senderId) && myIdentityIds.has(m.receiverId))
      )
    : [];

  const partnerUniqueKey = activePartner ? activePartner.uid || activePartner.id : '';

  const isPartnerTypingLive = Boolean(
    activePartner &&
      partnerPresence.isPartnerTyping &&
      partnerPresence.partnerTypingAtMs > 0 &&
      nowTick - partnerPresence.partnerTypingAtMs < 6500
  );

  const isPartnerActiveLive = Boolean(
    activePartner &&
      partnerPresence.isPartnerActive &&
      partnerPresence.partnerActiveAtMs > 0 &&
      nowTick - partnerPresence.partnerActiveAtMs < 45000
  );

  useEffect(() => {
    if (!activePartner) {
      if (conversations.length === 0) return;
      setNowTick(Date.now());
      const listInterval = setInterval(() => {
        setNowTick(Date.now());
      }, 30000);
      return () => clearInterval(listInterval);
    }
    if (!partnerPresence.isPartnerTyping && !partnerPresence.isPartnerActive) {
      return;
    }
    setNowTick(Date.now());
    const interval = setInterval(() => {
      setNowTick(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [
    activePartner,
    conversations.length,
    partnerPresence.isPartnerTyping,
    partnerPresence.isPartnerActive,
  ]);

  useEffect(() => {
    setPartnerPresence({
      isPartnerActive: false,
      partnerActiveAtMs: 0,
      isPartnerTyping: false,
      partnerTypingAtMs: 0,
    });
    isLocalTypingRef.current = false;
    lastTypingWriteMsRef.current = 0;
    if (typingIdleTimerRef.current) {
      clearTimeout(typingIdleTimerRef.current);
      typingIdleTimerRef.current = null;
    }

    if (!activePartner) return;

    const partnerSnapshot = activePartner;
    const unsubscribe = subscribeToDmConversationPresence({
      currentUser: currentUserRef.current,
      partnerUser: partnerSnapshot,
      onChange: (nextState) => {
        setNowTick(Date.now());
        setPartnerPresence(nextState);
      },
    });

    void setDmConversationActivityInFirestore({
      currentUser: currentUserRef.current,
      partnerUser: partnerSnapshot,
      isActive: true,
      isTyping: false,
    });

    const heartbeat = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      void setDmConversationActivityInFirestore({
        currentUser: currentUserRef.current,
        partnerUser: partnerSnapshot,
        isActive: true,
        isTyping: isLocalTypingRef.current,
      });
    }, 20000);

    const handleVisibilityOrHide = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        isLocalTypingRef.current = false;
        void setDmConversationActivityInFirestore({
          currentUser: currentUserRef.current,
          partnerUser: partnerSnapshot,
          isActive: false,
          isTyping: false,
        });
      } else {
        void setDmConversationActivityInFirestore({
          currentUser: currentUserRef.current,
          partnerUser: partnerSnapshot,
          isActive: true,
          isTyping: isLocalTypingRef.current,
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityOrHide);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityOrHide);
      clearInterval(heartbeat);
      if (typingIdleTimerRef.current) {
        clearTimeout(typingIdleTimerRef.current);
        typingIdleTimerRef.current = null;
      }
      isLocalTypingRef.current = false;
      unsubscribe();
      void setDmConversationActivityInFirestore({
        currentUser: currentUserRef.current,
        partnerUser: partnerSnapshot,
        isActive: false,
        isTyping: false,
      });
    };
  }, [partnerUniqueKey]);

  useEffect(() => {
    setShowRoomPicker(false);
    setShowHeaderMoreMenu(false);
    setInviteSentBanner(false);
    setPhotoError('');
    setLightboxPhoto(null);
    if (activePartner) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activePartner, chatMsgs.length, isPartnerTypingLive]);

  useEffect(() => {
    const myUid = currentUser.uid || currentUser.id;
    const targetUid = activePartner?.uid || activePartner?.id || '';
    if (!myUid || !targetUid) {
      setIsBlockedByPartner(false);
      return;
    }
    const unsub = subscribeToIsDmBlockedByUserInFirestore({
      currentUserUid: myUid,
      partnerUid: targetUid,
      onChange: (blocked) => setIsBlockedByPartner(blocked),
    });
    return () => {
      unsub();
    };
  }, [currentUser.uid, currentUser.id, partnerUniqueKey]);

  useEffect(() => {
    return () => {
      if (pendingPhotoPreviewUrl && pendingPhotoPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(pendingPhotoPreviewUrl);
      }
    };
  }, [pendingPhotoPreviewUrl]);

  useEffect(() => {
    if (pendingPhotoPreviewUrl && pendingPhotoPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(pendingPhotoPreviewUrl);
    }
    setPendingPhotoFile(null);
    setPendingPhotoPreviewUrl('');
    setPhotoError('');
    setShowGifPicker(false);
    setShowHeaderMoreMenu(false);
    if (photoInputRef.current) {
      photoInputRef.current.value = '';
    }
    if (gifFileInputRef.current) {
      gifFileInputRef.current.value = '';
    }
  }, [partnerUniqueKey]);

  const blockedIdSet = new Set(blockedUserIds.filter(Boolean));
  const isPartnerBlockedByMe = Boolean(
    activePartner &&
      ((activePartner.uid && blockedIdSet.has(activePartner.uid)) ||
        (activePartner.id && blockedIdSet.has(activePartner.id)))
  );

  // Clear transient read-receipt tracking whenever switching DM conversations so unread messages always re-sync cleanly
  useEffect(() => {
    markedReadIdsRef.current.clear();
    inFlightReadIdsRef.current.clear();
  }, [partnerUniqueKey]);

  // Mark incoming messages in the active conversation as read (Read Receipt)
  const unreadIncomingSignature = activePartner && !isPartnerBlockedByMe
    ? chatMsgs
        .filter((m) => !myIdentityIds.has(m.senderId) && !m.isRead)
        .map((m) => m.id)
        .join(',')
    : '';

  useEffect(() => {
    if (!activePartner || isPartnerBlockedByMe || !onMarkMessagesRead || !unreadIncomingSignature) {
      return;
    }

    const flushReadReceipts = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      const pendingIds = unreadIncomingSignature
        .split(',')
        .filter(
          (id) =>
            id &&
            !markedReadIdsRef.current.has(id) &&
            !inFlightReadIdsRef.current.has(id)
        );
      if (pendingIds.length === 0) return;
      for (const id of pendingIds) {
        inFlightReadIdsRef.current.add(id);
      }
      void Promise.resolve(onMarkMessagesRead(pendingIds))
        .then((confirmed) => {
          const confirmedList = Array.isArray(confirmed) ? confirmed : pendingIds;
          for (const id of confirmedList) {
            markedReadIdsRef.current.add(id);
          }
        })
        .catch(() => {
          // Leave out of markedReadIdsRef so reopening or receiving updates retries cleanly
        })
        .finally(() => {
          for (const id of pendingIds) {
            inFlightReadIdsRef.current.delete(id);
          }
        });
    };

    flushReadReceipts();
    document.addEventListener('visibilitychange', flushReadReceipts);
    return () => {
      document.removeEventListener('visibilitychange', flushReadReceipts);
    };
  }, [partnerUniqueKey, isPartnerBlockedByMe, unreadIncomingSignature]);

  // If in an active conversation
  if (activePartner) {
    const partnerTargetId = activePartner.uid || activePartner.id;

    const myHostedRoom = rooms?.find(
      (r) =>
        (currentUser.uid && r.hostUid === currentUser.uid) ||
        r.hostId === currentUser.id ||
        r.ownerId === currentUser.id ||
        (currentUser.uid && r.adminUid === currentUser.uid)
    );
    const defaultInviteRoom = activeRoom || myHostedRoom || null;
    const canInviteAnyRoom = Boolean(defaultInviteRoom || (rooms && rooms.length > 0));

    const syncLocalTypingState = (typingNow: boolean) => {
      if (typingIdleTimerRef.current) {
        clearTimeout(typingIdleTimerRef.current);
        typingIdleTimerRef.current = null;
      }

      if (!typingNow) {
        if (isLocalTypingRef.current) {
          isLocalTypingRef.current = false;
          lastTypingWriteMsRef.current = 0;
          void setDmConversationActivityInFirestore({
            currentUser,
            partnerUser: activePartner,
            isActive: true,
            isTyping: false,
          });
        }
        return;
      }

      const now = Date.now();
      const shouldWriteFirestore =
        !isLocalTypingRef.current || now - lastTypingWriteMsRef.current >= 2000;
      isLocalTypingRef.current = true;

      if (shouldWriteFirestore) {
        lastTypingWriteMsRef.current = now;
        void setDmConversationActivityInFirestore({
          currentUser,
          partnerUser: activePartner,
          isActive: true,
          isTyping: true,
        });
      }

      typingIdleTimerRef.current = setTimeout(() => {
        isLocalTypingRef.current = false;
        lastTypingWriteMsRef.current = 0;
        void setDmConversationActivityInFirestore({
          currentUser: currentUserRef.current,
          partnerUser: activePartner,
          isActive: true,
          isTyping: false,
        });
      }, 3200);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const nextVal = e.target.value;
      setInputVal(nextVal);
      if (nextVal.trim().length > 0) {
        syncLocalTypingState(true);
      } else {
        syncLocalTypingState(false);
      }
    };

    const clearPendingPhoto = () => {
      if (pendingPhotoPreviewUrl && pendingPhotoPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(pendingPhotoPreviewUrl);
      }
      setPendingPhotoFile(null);
      setPendingPhotoPreviewUrl('');
      setPhotoError('');
      if (photoInputRef.current) {
        photoInputRef.current.value = '';
      }
    };

    const handlePhotoFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        setPhotoError('Please choose a valid photo or GIF image.');
        return;
      }
      if (pendingPhotoPreviewUrl && pendingPhotoPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(pendingPhotoPreviewUrl);
      }
      playSound('click');
      setShowGifPicker(false);
      setPhotoError('');
      setPendingPhotoFile(file);
      setPendingPhotoPreviewUrl(URL.createObjectURL(file));
    };

    const handleDeviceGifSelected = async (
      e: React.ChangeEvent<HTMLInputElement>
    ) => {
      const file = e.target.files?.[0];
      if (gifFileInputRef.current) {
        gifFileInputRef.current.value = '';
      }
      if (!file || isSendingPhoto) return;
      if (!file.type.startsWith('image/')) {
        setPhotoError('Please select a valid GIF image.');
        return;
      }
      setIsSendingPhoto(true);
      setPhotoError('');
      try {
        const senderIdentity = currentUser.uid || currentUser.id;
        const dmGifId = `dm-gif-${Date.now()}-${senderIdentity.slice(0, 8)}`;
        const uploadedUrl = await uploadDmPhotoImage({
          fileOrBlob: file,
          senderUid: senderIdentity,
          dmId: dmGifId,
        });
        playSound('click');
        setShowGifPicker(false);
        if (onSendGif) {
          await onSendGif(partnerTargetId, uploadedUrl, 'GIF', activePartner);
        } else if (onSendPhoto) {
          await onSendPhoto(partnerTargetId, uploadedUrl, 'GIF', activePartner);
        }
      } catch {
        setPhotoError('Could not upload GIF. Please try a smaller GIF file.');
      } finally {
        setIsSendingPhoto(false);
      }
    };

    const handleSend = async (e: React.FormEvent) => {
      e.preventDefault();
      if (isSendingPhoto) return;

      if (pendingPhotoFile) {
        setIsSendingPhoto(true);
        setPhotoError('');
        try {
          if (typingIdleTimerRef.current) {
            clearTimeout(typingIdleTimerRef.current);
            typingIdleTimerRef.current = null;
          }
          isLocalTypingRef.current = false;
          lastTypingWriteMsRef.current = 0;

          const senderIdentity = currentUser.uid || currentUser.id;
          const isAnimatedGifFile = pendingPhotoFile.type === 'image/gif';
          const dmMediaId = `dm-${Date.now()}-${senderIdentity.slice(0, 8)}`;
          const uploadedUrl = await uploadDmPhotoImage({
            fileOrBlob: pendingPhotoFile,
            senderUid: senderIdentity,
            dmId: dmMediaId,
          });
          const captionText = inputVal.trim();
          playSound('click');
          if (isAnimatedGifFile && onSendGif) {
            await onSendGif(
              partnerTargetId,
              uploadedUrl,
              captionText || 'GIF',
              activePartner
            );
          } else if (onSendPhoto) {
            await onSendPhoto(partnerTargetId, uploadedUrl, captionText, activePartner);
          } else {
            onSendMessage(
              partnerTargetId,
              captionText ? `📷 ${captionText}` : '📷 Photo',
              activePartner
            );
          }
          setInputVal('');
          clearPendingPhoto();
        } catch {
          setPhotoError('Could not prepare photo. Please try a smaller image.');
        } finally {
          setIsSendingPhoto(false);
        }
        return;
      }

      if (!inputVal.trim()) return;
      if (typingIdleTimerRef.current) {
        clearTimeout(typingIdleTimerRef.current);
        typingIdleTimerRef.current = null;
      }
      isLocalTypingRef.current = false;
      lastTypingWriteMsRef.current = 0;
      playSound('click');
      onSendMessage(partnerTargetId, inputVal.trim(), activePartner);
      setInputVal('');
    };

    const handleSelectGif = (gif: DmGifItem) => {
      setShowGifPicker(false);
      if (onSendGif) {
        void onSendGif(partnerTargetId, gif.url, gif.label, activePartner);
      } else {
        onSendMessage(partnerTargetId, `🎞️ ${gif.label} GIF`, activePartner);
      }
    };

    const sendShareChatInviteForRoom = (targetRoom: Chatroom) => {
      playSound('click');
      const inviteText = buildShareChatRoomInviteMessage(targetRoom, currentUser.displayName);
      onSendMessage(partnerTargetId, inviteText, activePartner);
      setShowRoomPicker(false);
      setInviteSentBanner(true);
      setTimeout(() => setInviteSentBanner(false), 2000);
    };

    const handleInviteClick = () => {
      if (defaultInviteRoom) {
        sendShareChatInviteForRoom(defaultInviteRoom);
        return;
      }
      if (rooms && rooms.length === 1) {
        sendShareChatInviteForRoom(rooms[0]);
        return;
      }
      if (rooms && rooms.length > 1) {
        playSound('click');
        setShowRoomPicker((prev) => !prev);
      }
    };

    return (
      <div className="flex-1 flex flex-col bg-[#0a0214] pb-16 select-none overflow-hidden relative">
        {/* Header */}
        <div className="relative px-3 py-3 border-b border-purple-500/20 bg-purple-950/40 flex items-center justify-between gap-2 z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => onSelectPartner(null)}
              className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white shrink-0 cursor-pointer"
              aria-label="Back to messages"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (!onOpenPartnerProfile) return;
                playSound('click');
                setShowHeaderMoreMenu(false);
                onOpenPartnerProfile(activePartner);
              }}
              className={`flex items-center gap-2.5 min-w-0 text-left rounded-xl py-0.5 pr-1.5 transition-colors ${
                onOpenPartnerProfile ? 'hover:bg-white/5 cursor-pointer' : 'cursor-default'
              }`}
              title={onOpenPartnerProfile ? `View ${activePartner.displayName}'s profile` : undefined}
            >
              <AvatarWithFrame user={activePartner} size="sm" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <DisplayName
                    as="h3"
                    name={activePartner.displayName}
                    className="text-xs text-white"
                  />
                  {isPartnerBlockedByMe && (
                    <span className="px-1.5 py-0.5 rounded bg-rose-500/25 border border-rose-400/40 text-[9px] font-bold text-rose-300 shrink-0 leading-none">
                      Blocked
                    </span>
                  )}
                </div>
                {isPartnerBlockedByMe ? (
                  <span className="text-[10px] font-medium text-rose-300/80 block leading-tight mt-0.5">
                    Tap profile or menu to unblock
                  </span>
                ) : isPartnerTypingLive ? (
                  <span className="text-[10px] font-medium text-pink-400 italic block leading-tight mt-0.5 animate-pulse">
                    typing...
                  </span>
                ) : isPartnerActiveLive ? (
                  <span className="text-[10px] font-medium text-emerald-400 flex items-center gap-1 leading-tight mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block shrink-0" />
                    <span>Active in chat</span>
                  </span>
                ) : onOpenPartnerProfile ? (
                  <span className="text-[10px] text-purple-300/65 block leading-tight mt-0.5">
                    Tap to view profile
                  </span>
                ) : null}
              </div>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* 1-Tap ShareChat-Style Room Invite Button in DM */}
            {canInviteAnyRoom && !isPartnerBlockedByMe && !isBlockedByPartner && (
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={handleInviteClick}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer border ${
                    inviteSentBanner
                      ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                      : 'bg-[#1E90FF] hover:bg-[#187bcd] border-[#5eb0ff]/50 text-white shadow-md'
                  }`}
                  title={
                    defaultInviteRoom
                      ? `Invite ${activePartner.displayName} to ${defaultInviteRoom.name}`
                      : `Invite ${activePartner.displayName} to a voice chatroom`
                  }
                >
                  {inviteSentBanner ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Invited</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-3.5 h-3.5" />
                      <span>Invite</span>
                      {!defaultInviteRoom && rooms && rooms.length > 1 && (
                        <ChevronDown className="w-3 h-3 opacity-80" />
                      )}
                    </>
                  )}
                </button>

                {/* Room Selector Popover when user isn't currently inside a room */}
                {showRoomPicker && rooms && rooms.length > 0 && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setShowRoomPicker(false)}
                    />
                    <div className="absolute right-0 top-full mt-2 z-40 w-60 rounded-2xl bg-[#140826] border border-purple-500/40 p-2 shadow-2xl space-y-1">
                      <div className="px-2 py-1 text-[10px] font-semibold text-purple-300">
                        Select chatroom to invite <DisplayName name={activePartner.displayName} />
                      </div>
                      {rooms.slice(0, 6).map((rm) => (
                        <button
                          key={rm.id}
                          type="button"
                          onClick={() => sendShareChatInviteForRoom(rm)}
                          className="w-full px-2.5 py-2 rounded-xl hover:bg-white/10 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="room-name text-xs font-bold text-white truncate">
                              {renderUnicodeText(formatCleanRoomName(rm.name, 'Live Room'))}
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-lg bg-[#1E90FF] text-white text-[10px] font-bold shrink-0">
                            Send
                          </span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* DM 3-Dot Action Menu: Open Profile + Block / Unblock */}
            {(onOpenPartnerProfile || onBlockDmUser || onUnblockDmUser) && (
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setShowRoomPicker(false);
                    setShowHeaderMoreMenu((prev) => !prev);
                  }}
                  aria-label="Conversation options"
                  title="More options"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>

                {showHeaderMoreMenu && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setShowHeaderMoreMenu(false)}
                    />
                    <div className="absolute right-0 top-full mt-2 z-40 w-48 rounded-2xl bg-[#140826] border border-purple-500/40 shadow-2xl overflow-hidden py-1">
                      {onOpenPartnerProfile && (
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setShowHeaderMoreMenu(false);
                            onOpenPartnerProfile(activePartner);
                          }}
                          className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-white hover:bg-white/10 flex items-center gap-2.5 transition-colors cursor-pointer"
                        >
                          <UserIcon className="w-4 h-4 text-purple-300 shrink-0" />
                          <span>Open Profile</span>
                        </button>
                      )}
                      {(onBlockDmUser || onUnblockDmUser) && (
                        <button
                          type="button"
                          disabled={isBlockActionBusy}
                          onClick={async () => {
                            if (isBlockActionBusy) return;
                            playSound('click');
                            setIsBlockActionBusy(true);
                            try {
                              if (isPartnerBlockedByMe) {
                                await onUnblockDmUser?.(activePartner);
                              } else {
                                await onBlockDmUser?.(activePartner);
                              }
                              setShowHeaderMoreMenu(false);
                            } finally {
                              setIsBlockActionBusy(false);
                            }
                          }}
                          className={`w-full px-3.5 py-2.5 text-left text-xs font-bold flex items-center gap-2.5 transition-colors cursor-pointer disabled:opacity-50 ${
                            isPartnerBlockedByMe
                              ? 'text-emerald-300 hover:bg-emerald-500/15'
                              : 'text-rose-300 hover:bg-rose-500/15'
                          }`}
                        >
                          {isPartnerBlockedByMe ? (
                            <>
                              <ShieldCheck className="w-4 h-4 shrink-0" />
                              <span>Unblock User</span>
                            </>
                          ) : (
                            <>
                              <Ban className="w-4 h-4 shrink-0" />
                              <span>Block User</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Owner Coin Rejection Contact Banner */}
        {(() => {
          if (!isAppOfficialUser(currentUser)) return null;
          const latestRejectInquiry = [...chatMsgs]
            .reverse()
            .find(
              (m) =>
                !myIdentityIds.has(m.senderId) &&
                /wala request reject hua/i.test(m.message)
            );
          if (!latestRejectInquiry) return null;

          const lines = latestRejectInquiry.message
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean);
          const quoteLine = lines[0] || latestRejectInquiry.message;
          const paymentLineFromMsg = lines.find((l) => /^Payment:/i.test(l));
          const coinsMatch = latestRejectInquiry.message.match(/(\d+)\s*Coins/i);
          const coinsHint = coinsMatch ? Number(coinsMatch[1]) : undefined;
          const displayPaymentLine =
            paymentLineFromMsg ||
            (coinsHint ? `Payment: ${coinsHint} Coins` : 'Payment: Coin Request');

          return (
            <div className="mx-3 mt-2.5 p-3 rounded-2xl bg-gradient-to-r from-amber-950/75 to-pink-950/65 border border-amber-400/50 shadow-lg space-y-2 z-10">
              <div className="text-xs font-black text-amber-300">
                <DisplayName name={activePartner.displayName} /> (ID:{' '}
                {getUserDisplayId(activePartner)})
              </div>
              <p className="text-xs text-white/95 italic bg-black/35 rounded-xl px-2.5 py-1.5 border border-white/10">
                "{quoteLine}"
              </p>
              <div className="text-[11px] font-bold text-yellow-200">
                {displayPaymentLine}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    if (!inputVal.trim()) {
                      setInputVal('Aapka coin request check kar raha hoon, please wait.');
                    }
                    dmInputRef.current?.focus();
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-black text-xs font-black shadow cursor-pointer active:scale-95 transition-transform"
                >
                  Reply
                </button>
                {onRecheckCoinRequest && (
                  <button
                    type="button"
                    disabled={isRecheckingCoinRequest}
                    onClick={() => {
                      playSound('click');
                      void onRecheckCoinRequest(activePartner, coinsHint);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-purple-600/80 hover:bg-purple-500/90 border border-purple-300/40 disabled:opacity-50 text-white text-xs font-black shadow cursor-pointer active:scale-95 transition-all"
                  >
                    {isRecheckingCoinRequest
                      ? 'Checking...'
                      : 'Request Dobara Check Karo'}
                  </button>
                )}
              </div>
            </div>
          );
        })()}

        {/* Message history */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {chatMsgs.length === 0 ? (
            <div className="text-center py-12 text-xs text-purple-300/50">
              No messages yet. Say hello or share a room link with <DisplayName name={activePartner.displayName} />! 👋
            </div>
          ) : (
            (() => {
              let latestReadOutgoingMsgId = '';
              for (const msg of chatMsgs) {
                if (myIdentityIds.has(msg.senderId) && msg.isRead) {
                  latestReadOutgoingMsgId = msg.id;
                }
              }

              return chatMsgs.map((m) => {
                const isMine = myIdentityIds.has(m.senderId);
                const readReceipt: 'sent' | 'read' | undefined = isMine
                  ? m.isRead
                    ? 'read'
                    : 'sent'
                  : undefined;
                const isLatestSeenOutgoing =
                  isMine && m.isRead && m.id === latestReadOutgoingMsgId;
                const isGifMsg = m.type === 'gif' && Boolean(m.imageUrl);
                const isPhotoMsg =
                  !isGifMsg &&
                  (m.type === 'photo' || Boolean(m.imageUrl)) &&
                  Boolean(m.imageUrl);
                const hasRoomLink = Boolean(
                  !isGifMsg && !isPhotoMsg && onJoinRoomLink && isRoomLink(m.message, rooms)
                );
                const msgTime = m.timestamp
                  ? new Date(m.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : '';

                const rawPhotoCaption = isPhotoMsg
                  ? m.message === '📷 Photo'
                    ? ''
                    : m.message.replace(/^📷\s*/, '').trim()
                  : '';

                const gifLabel = isGifMsg
                  ? m.message.replace(/^🎞️\s*/, '').trim()
                  : '';

                const renderReceiptIcon = () => {
                  if (!readReceipt) return null;
                  return readReceipt === 'read' ? (
                    <CheckCheck
                      className="w-3.5 h-3.5 text-sky-400 shrink-0"
                      aria-label="Read"
                    />
                  ) : (
                    <Check
                      className="w-3 h-3 opacity-65 shrink-0"
                      aria-label="Sent"
                    />
                  );
                };

                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    {isGifMsg && m.imageUrl ? (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.92 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.18 }}
                        className={`max-w-[75%] rounded-2xl overflow-hidden border shadow-md p-2 ${
                          isMine
                            ? 'bg-[#1f0e38]/95 border-pink-400/35 text-white rounded-tr-sm'
                            : 'bg-[#150a28]/95 border-purple-500/35 text-white rounded-tl-sm'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setLightboxPhoto({
                              url: m.imageUrl!,
                              caption: gifLabel && gifLabel !== 'GIF' ? gifLabel : undefined,
                              time: msgTime || undefined,
                              senderName: (isMine ? currentUser.displayName : activePartner.displayName) || 'User',
                            });
                          }}
                          className="block rounded-xl bg-black/25 p-1.5 cursor-pointer group focus:outline-none"
                        >
                          <img
                            src={m.imageUrl}
                            alt={gifLabel || 'Animated GIF'}
                            className="w-36 h-36 sm:w-44 sm:h-44 object-contain mx-auto select-none group-hover:scale-105 transition-transform"
                          />
                        </button>
                        <div className="mt-1.5 px-1 flex items-center justify-between gap-2">
                          <span className="px-1.5 py-0.5 rounded bg-pink-500/25 border border-pink-400/40 text-[9px] font-black tracking-wider text-pink-200 uppercase">
                            GIF{gifLabel && gifLabel !== 'GIF' ? ` · ${gifLabel}` : ''}
                          </span>
                          {(msgTime || readReceipt) && (
                            <span className="inline-flex items-center gap-1 shrink-0 leading-none">
                              {msgTime && (
                                <span className="text-[10px] opacity-65 font-mono">
                                  {msgTime}
                                </span>
                              )}
                              {renderReceiptIcon()}
                            </span>
                          )}
                        </div>
                      </motion.div>
                    ) : isPhotoMsg && m.imageUrl ? (
                      <div
                        className={`max-w-[78%] rounded-2xl overflow-hidden border shadow-md ${
                          isMine
                            ? 'bg-[#1c1033] border-pink-400/35 text-white rounded-tr-sm'
                            : 'bg-[#140a26] border-purple-500/35 text-white rounded-tl-sm'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setLightboxPhoto({
                              url: m.imageUrl!,
                              caption: rawPhotoCaption || undefined,
                              time: msgTime || undefined,
                              senderName: (isMine ? currentUser.displayName : activePartner.displayName) || 'User',
                            });
                          }}
                          className="block w-full text-left cursor-pointer group focus:outline-none"
                        >
                          <img
                            src={m.imageUrl}
                            alt={rawPhotoCaption || 'Shared photo'}
                            className="w-full max-w-[240px] max-h-[280px] object-cover bg-black/40 group-hover:brightness-105 transition-all"
                          />
                        </button>
                        <div className="px-2.5 py-1.5 flex items-end justify-between gap-2">
                          {rawPhotoCaption ? (
                            <span className="text-xs leading-snug text-white break-words flex-1">
                              {renderUnicodeText(rawPhotoCaption)}
                            </span>
                          ) : (
                            <span className="text-[10px] text-purple-200/70 font-medium">
                              📷 Photo
                            </span>
                          )}
                          {(msgTime || readReceipt) && (
                            <span className="inline-flex items-center gap-1 shrink-0 leading-none">
                              {msgTime && (
                                <span className="text-[10px] opacity-65 font-mono">
                                  {msgTime}
                                </span>
                              )}
                              {renderReceiptIcon()}
                            </span>
                          )}
                        </div>
                      </div>
                    ) : hasRoomLink ? (
                      <div
                        className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed shadow-sm ${
                          isMine
                            ? 'bg-[#1c1632] border border-purple-400/30 text-white rounded-tr-sm'
                            : 'bg-[#17112b] border border-purple-500/30 text-white rounded-tl-sm'
                        }`}
                      >
                        <ChatBubble
                          messageKey={m.id}
                          text={m.message}
                          time={msgTime}
                          readReceipt={readReceipt}
                          rooms={rooms}
                          onJoinRoom={onJoinRoomLink}
                        />
                      </div>
                    ) : (
                      <UserStyledBubbleBox
                        bubbleId={
                          isMine
                            ? currentUser.equippedBubble
                            : activePartner.equippedBubble
                        }
                        variant="dm"
                        align={isMine ? 'right' : 'left'}
                        className="max-w-[82%] text-xs leading-relaxed"
                      >
                        <ChatBubble
                          messageKey={m.id}
                          text={m.message}
                          time={msgTime}
                          readReceipt={readReceipt}
                          rooms={rooms}
                          onJoinRoom={onJoinRoomLink}
                        />
                      </UserStyledBubbleBox>
                    )}
                    {isLatestSeenOutgoing && (
                      <span className="mt-0.5 pr-1 text-[10px] font-medium text-sky-300/80 inline-flex items-center gap-1 select-none">
                        <CheckCheck className="w-3 h-3 text-sky-400" />
                        <span>Seen</span>
                      </span>
                    )}
                  </div>
                );
              });
            })()
          )}
          <DmTypingIndicator
            partner={activePartner}
            isTyping={isPartnerTypingLive}
          />
          <div ref={bottomRef} />
        </div>

        {/* Animated GIF Picker Drawer / Blocked Notice / Composer */}
        {isPartnerBlockedByMe ? (
          <div className="px-4 py-3 bg-[#150826] border-t border-rose-500/30 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Ban className="w-4 h-4 text-rose-400 shrink-0" />
              <span className="text-xs text-rose-200 truncate">
                You blocked <DisplayName name={activePartner.displayName} className="text-white" />
              </span>
            </div>
            {onUnblockDmUser && (
              <button
                type="button"
                disabled={isBlockActionBusy}
                onClick={async () => {
                  if (isBlockActionBusy) return;
                  playSound('click');
                  setIsBlockActionBusy(true);
                  try {
                    await onUnblockDmUser(activePartner);
                  } finally {
                    setIsBlockActionBusy(false);
                  }
                }}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-400/50 text-emerald-200 text-xs font-bold shrink-0 cursor-pointer disabled:opacity-50"
              >
                Unblock
              </button>
            )}
          </div>
        ) : isBlockedByPartner ? (
          <div className="px-4 py-3.5 bg-black/80 border-t border-purple-500/20 text-center text-xs text-purple-300/75">
            You can no longer send messages to this user.
          </div>
        ) : (
          <>
            <DmGifPicker
              isOpen={showGifPicker}
              onClose={() => setShowGifPicker(false)}
              onSelectGif={handleSelectGif}
              onUploadGifFile={() => gifFileInputRef.current?.click()}
            />

            {/* Pending Photo Attachment Strip & Error */}
            {(pendingPhotoPreviewUrl || photoError) && (
              <div className="px-3 py-2 bg-[#130826]/95 border-t border-purple-500/25 flex items-center gap-3">
                {pendingPhotoPreviewUrl && (
                  <>
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden border border-pink-400/50 shrink-0 bg-black/50">
                      <img
                        src={pendingPhotoPreviewUrl}
                        alt="Selected photo preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-white truncate">
                        Photo ready to send
                      </div>
                      <div className="text-[10px] text-purple-200/75 truncate">
                        Add an optional caption below or tap Send
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isSendingPhoto}
                      onClick={clearPendingPhoto}
                      className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer"
                      aria-label="Remove selected photo"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                )}
                {photoError && !pendingPhotoPreviewUrl && (
                  <div className="text-[11px] font-semibold text-rose-300 flex-1">
                    {photoError}
                  </div>
                )}
              </div>
            )}

            {/* Hidden Photo & Device GIF Pickers */}
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoFileSelected}
              className="hidden"
            />
            <input
              ref={gifFileInputRef}
              type="file"
              accept="image/gif"
              onChange={handleDeviceGifSelected}
              className="hidden"
            />

            {/* Composer Toolbar: Photo + GIF + Input + Send */}
            <form
              onSubmit={handleSend}
              className="px-2.5 py-2.5 bg-black/75 border-t border-purple-500/20 flex items-center gap-1.5"
            >
              <button
                type="button"
                disabled={isSendingPhoto}
                onClick={() => {
                  playSound('click');
                  setShowGifPicker(false);
                  photoInputRef.current?.click();
                }}
                className="w-10 h-10 rounded-full bg-purple-950/70 hover:bg-purple-900/80 border border-purple-400/35 text-purple-100 flex items-center justify-center shrink-0 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                title="Send Photo"
                aria-label="Send photo"
              >
                <ImagePlus className="w-4 h-4 text-sky-300" />
              </button>

              <button
                type="button"
                disabled={isSendingPhoto}
                onClick={() => {
                  playSound('click');
                  setShowGifPicker((prev) => !prev);
                }}
                className={`w-10 h-10 rounded-full border flex items-center justify-center shrink-0 active:scale-95 transition-all cursor-pointer disabled:opacity-50 ${
                  showGifPicker
                    ? 'bg-gradient-to-br from-pink-600 to-purple-600 border-pink-300 text-white shadow-[0_0_12px_rgba(236,72,153,0.45)]'
                    : 'bg-gradient-to-br from-pink-500/20 to-purple-600/25 hover:from-pink-500/35 hover:to-purple-600/40 border-pink-400/45 text-pink-200'
                }`}
                title="Send GIF"
                aria-label="Send GIF"
              >
                <span className="text-[10px] font-black tracking-tight leading-none">
                  GIF
                </span>
              </button>

              <input
                ref={dmInputRef}
                type="text"
                value={inputVal}
                maxLength={500}
                onChange={handleInputChange}
                onFocus={() => {
                  if (inputVal.trim().length > 0) {
                    syncLocalTypingState(true);
                  }
                }}
                onBlur={() => {
                  syncLocalTypingState(false);
                }}
                placeholder={
                  pendingPhotoFile
                    ? 'Add a photo caption (optional)...'
                    : `Message ${activePartner.displayName}...`
                }
                className={`${getUnicodeFontClass(
                  inputVal
                )} flex-1 min-w-0 px-3.5 py-2.5 rounded-full bg-purple-950/50 border border-purple-500/30 text-white text-xs focus:outline-none focus:border-pink-500 select-text`}
              />

              <button
                type="submit"
                disabled={isSendingPhoto || (!inputVal.trim() && !pendingPhotoFile)}
                className="w-10 h-10 rounded-full bg-gradient-to-r from-pink-600 to-purple-600 disabled:opacity-45 text-white flex items-center justify-center shrink-0 shadow-md active:scale-95 transition-all cursor-pointer"
                aria-label={pendingPhotoFile ? 'Send photo message' : 'Send message'}
              >
                {isSendingPhoto ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </form>
          </>
        )}

        {/* Full-Screen Photo / GIF Lightbox Viewer */}
        <AnimatePresence>
          {lightboxPhoto && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setLightboxPhoto(null)}
              className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex flex-col items-center justify-center p-4"
            >
              <div className="w-full max-w-md flex items-center justify-between mb-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">
                    {renderUnicodeText(lightboxPhoto.senderName)}
                  </div>
                  {lightboxPhoto.time && (
                    <div className="text-[10px] text-purple-200/70 font-mono">
                      {lightboxPhoto.time}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxPhoto(null)}
                  className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
                  aria-label="Close preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <motion.img
                initial={{ scale: 0.94, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.94, opacity: 0 }}
                src={lightboxPhoto.url}
                alt={lightboxPhoto.caption || 'Direct message media'}
                onClick={(e) => e.stopPropagation()}
                className="max-w-full max-h-[75vh] rounded-2xl object-contain border border-white/15 shadow-2xl"
              />
              {lightboxPhoto.caption && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="mt-3 px-4 py-2 rounded-xl bg-white/10 text-xs text-white max-w-md text-center break-words"
                >
                  {renderUnicodeText(lightboxPhoto.caption)}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // Conversation list view
  return (
    <div className="flex-1 overflow-y-auto px-4 pt-3 pb-24 space-y-3 select-none bg-[#0a0214]">
      <h3 className="text-sm font-black text-white flex items-center gap-2">
        <MessageSquare className="w-4 h-4 text-pink-400" />
        <span>Direct Messages</span>
      </h3>

      {/* Shake and Chat Feature Card (matches ShareChat Messages reference) */}
      <button
        type="button"
        onClick={() => {
          playSound('click');
          setShowShakeModal(true);
        }}
        className="w-full p-3.5 rounded-xl bg-[#160a2a] hover:bg-[#1f0f3a] border border-purple-500/25 flex items-center gap-3.5 text-left transition-all active:scale-[0.99] shadow-sm cursor-pointer"
      >
        <div className="w-11 h-11 flex items-center justify-center shrink-0 text-purple-200">
          <ShakePhoneIcon className="w-11 h-11" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold text-white leading-snug">
            Shake and Chat
          </div>
          <p className="mt-0.5 text-xs text-purple-200/75 leading-snug">
            Chat anonymously and securely to discover interesting people
          </p>
        </div>
      </button>

      <div className="space-y-2">
        {conversations.map((conv) => {
          const convKey = conv.partnerUser.uid || conv.partnerUser.id;
          const isConvBlocked = Boolean(
            (conv.partnerUser.uid && blockedIdSet.has(conv.partnerUser.uid)) ||
              (conv.partnerUser.id && blockedIdSet.has(conv.partnerUser.id))
          );
          const hasInvitePreview = Boolean(
            conv.lastMessage && isRoomLink(conv.lastMessage, rooms)
          );
          const isPhotoPreview = Boolean(conv.lastMessage?.startsWith('📷'));
          const isGifPreview = Boolean(conv.lastMessage?.startsWith('🎞️'));
          return (
            <div
              key={convKey}
              onClick={() => {
                playSound('click');
                onSelectPartner(conv.partnerUser);
              }}
              className="p-3 rounded-2xl bg-purple-950/30 hover:bg-purple-900/40 border border-purple-500/20 flex items-center justify-between cursor-pointer transition-all active:scale-98 shadow"
            >
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={(e) => {
                    if (!onOpenPartnerProfile) return;
                    e.stopPropagation();
                    playSound('click');
                    onOpenPartnerProfile(conv.partnerUser);
                  }}
                  className={`shrink-0 rounded-full ${
                    onOpenPartnerProfile ? 'cursor-pointer' : 'cursor-default'
                  }`}
                  aria-label={`Open ${conv.partnerUser.displayName}'s profile`}
                >
                  <AvatarWithFrame user={conv.partnerUser} size="md" />
                </button>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <DisplayName
                      name={conv.partnerUser.displayName}
                      className="text-xs text-white block"
                    />
                    {isConvBlocked && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 text-[9px] font-bold text-rose-300 shrink-0 leading-none">
                        Blocked
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 min-w-0">
                    {conv.lastMessageIsMine &&
                      (conv.lastMessageIsRead ? (
                        <CheckCheck
                          className="w-3 h-3 text-sky-400 shrink-0"
                          aria-label="Read"
                        />
                      ) : (
                        <Check
                          className="w-3 h-3 text-purple-300/60 shrink-0"
                          aria-label="Sent"
                        />
                      ))}
                    {hasInvitePreview ? (
                      <span className="text-[10px] font-semibold text-[#1E90FF] underline block truncate">
                        🎤 Room Invite • Tap to join
                      </span>
                    ) : isGifPreview ? (
                      <span className="text-[10px] font-semibold text-pink-300 block truncate">
                        {renderUnicodeText(conv.lastMessage || '🎞️ GIF')}
                      </span>
                    ) : isPhotoPreview ? (
                      <span className="text-[10px] font-semibold text-sky-300 block truncate">
                        {renderUnicodeText(conv.lastMessage || '📷 Photo')}
                      </span>
                    ) : (
                      <span className="text-[10px] text-purple-300/70 block truncate">
                        {renderUnicodeText(conv.lastMessage || 'Tap to chat')}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="text-right flex-shrink-0">
                <span className="text-[9px] text-purple-400/60 block">
                  {formatRelativeDmTime(
                    conv.lastMessageTimestamp,
                    conv.lastMessageTime,
                    nowTick
                  )}
                </span>
                {conv.unreadCount > 0 && (
                  <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded-full bg-pink-600 text-[9px] font-bold text-white">
                    {conv.unreadCount}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <ShakeAndChatModal
        isOpen={showShakeModal}
        onClose={() => setShowShakeModal(false)}
        currentUser={currentUser}
        onOpenRealDM={(partnerUser) => {
          setShowShakeModal(false);
          onSelectPartner(partnerUser);
        }}
      />
    </div>
  );
};
