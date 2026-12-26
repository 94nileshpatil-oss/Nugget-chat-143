import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Share2,
  Link2,
  Check,
  Send,
  X,
  Loader2,
  MessageSquare,
  Users,
  Search,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { Chatroom, DMConversation, User } from '../types';
import {
  auth,
  fetchCategorizedInviteContactsFromFirestore,
  isMockSeedUserId,
} from '../lib/firebase';
import {
  formatCleanRoomName,
  getUserDisplayId,
  isPrivateCoupleRoom,
  renderUnicodeText,
} from '../lib/userUtils';
import { buildShareChatRoomInviteMessage } from '../lib/roomLinkUtils';
import { emitPrivateSecurityTrigger } from '../lib/privateRoomSecurity';
import { playSound } from '../lib/sounds';
import { AvatarWithFrame } from './AvatarWithFrame';

interface InviteFriendsSheetProps {
  isOpen: boolean;
  onClose: () => void;
  room: Chatroom;
  currentUser?: User;
  dmContacts?: User[];
  dmConversations?: DMConversation[];
  followingContacts?: User[];
  onSendRoomInviteDM?: (
    targetUser: User,
    inviteText: string,
    roomId: string
  ) => Promise<void> | void;
}

type InviteSheetTab = 'dm' | 'following';

const SKELETON_ROW_IDS = [
  'freq-skel-1',
  'freq-skel-2',
  'freq-skel-3',
  'freq-skel-4',
] as const;

export const InviteFriendsSheet: React.FC<InviteFriendsSheetProps> = ({
  isOpen,
  onClose,
  room,
  currentUser,
  dmContacts = [],
  dmConversations = [],
  followingContacts = [],
  onSendRoomInviteDM,
}) => {
  const [activeTab, setActiveTab] = useState<InviteSheetTab>('dm');
  const [firestoreDmUsers, setFirestoreDmUsers] = useState<User[]>([]);
  const [firestoreFollowingUsers, setFirestoreFollowingUsers] = useState<User[]>([]);
  const [isLoadingContacts, setIsLoadingContacts] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [shareHintVisible, setShareHintVisible] = useState<boolean>(false);
  const [sendingByUid, setSendingByUid] = useState<Record<string, boolean>>({});
  const [invitedByUid, setInvitedByUid] = useState<Record<string, boolean>>({});

  const inviteText = buildShareChatRoomInviteMessage(room, currentUser?.name);
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(inviteText)}`;
  const currentUserId =
    auth.currentUser?.uid || currentUser?.uid || currentUser?.id || '';

  const dmContactsRef = useRef<User[]>(dmContacts);
  dmContactsRef.current = dmContacts;
  const followingContactsRef = useRef<User[]>(followingContacts);
  followingContactsRef.current = followingContacts;
  const dmContactsKey = dmContacts.map((u) => u.uid || u.id).join('|');
  const followingContactsKey = followingContacts.map((u) => u.uid || u.id).join('|');

  // Always default to DM List when opening the sheet
  useEffect(() => {
    if (isOpen) {
      setActiveTab('dm');
      setSearchQuery('');
      setShareHintVisible(false);
    }
  }, [isOpen]);

  // Reset per-room invite status when room changes
  useEffect(() => {
    setInvitedByUid({});
    setSendingByUid({});
  }, [room.id]);

  // Fetch & refresh categorized DM + Following contacts from Firestore without blanking instant local DM state
  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;

    if (!currentUserId || isMockSeedUserId(currentUserId)) {
      setFirestoreDmUsers([]);
      setFirestoreFollowingUsers([]);
      setIsLoadingContacts(false);
      return;
    }

    const hasInstantDmData = dmContactsRef.current.length > 0;
    if (!hasInstantDmData) {
      setIsLoadingContacts(true);
    }

    fetchCategorizedInviteContactsFromFirestore(currentUserId)
      .then(({ dmUsers, followingUsers }) => {
        if (cancelled) return;
        setFirestoreDmUsers(dmUsers);
        setFirestoreFollowingUsers(followingUsers);
      })
      .catch(() => {
        if (cancelled) return;
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingContacts(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, currentUserId, dmContactsKey, followingContactsKey]);

  const conversationMetaByUid = useMemo(() => {
    const map = new Map<string, { lastMessage: string; lastMessageTime: string; unreadCount: number }>();
    for (const conv of dmConversations) {
      const key = conv.partnerUser.uid || conv.partnerUser.id;
      if (!key) continue;
      map.set(key, {
        lastMessage: conv.lastMessage || '',
        lastMessageTime: conv.lastMessageTime || '',
        unreadCount: conv.unreadCount || 0,
      });
    }
    return map;
  }, [dmConversations]);

  const mergeUniqueUsers = (primary: User[], secondary: User[]): User[] => {
    const merged: User[] = [];
    const seen = new Set<string>();

    const pushIfValid = (u: User) => {
      const uidKey = u.uid || u.id;
      if (
        !uidKey ||
        uidKey === currentUserId ||
        u.id === currentUser?.id ||
        isMockSeedUserId(uidKey) ||
        seen.has(uidKey)
      ) {
        return;
      }
      seen.add(uidKey);
      merged.push(u);
    };

    for (const u of primary) pushIfValid(u);
    for (const u of secondary) pushIfValid(u);
    return merged;
  };

  // Enrich live DM contacts with latest Firestore profile fields while keeping recent DM order
  const dmList = useMemo(() => {
    const enrichedByKey = new Map<string, User>();
    for (const u of firestoreDmUsers) {
      const key = u.uid || u.id;
      if (key) enrichedByKey.set(key, u);
    }
    const hydratedLocalDm = dmContacts.map((u) => {
      const key = u.uid || u.id;
      const fresh = key ? enrichedByKey.get(key) : undefined;
      return fresh ? { ...u, ...fresh } : u;
    });
    return mergeUniqueUsers(hydratedLocalDm, firestoreDmUsers);
  }, [dmContacts, firestoreDmUsers, currentUserId, currentUser?.id]);

  const followingList = useMemo(() => {
    return mergeUniqueUsers(firestoreFollowingUsers, followingContacts);
  }, [firestoreFollowingUsers, followingContacts, currentUserId, currentUser?.id]);

  const displayedContacts = useMemo(() => {
    const base = activeTab === 'dm' ? dmList : followingList;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter((u) => {
      const name = (u.name || '').toLowerCase();
      const customId = getUserDisplayId(u).toLowerCase();
      return name.includes(q) || customId.includes(q);
    });
  }, [activeTab, dmList, followingList, searchQuery]);

  const handleCopyInviteText = async () => {
    playSound('click');
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(inviteText);
      }
    } catch {
      // Ignore clipboard permission errors
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2400);
  };

  const handleSystemShare = async () => {
    playSound('click');
    setActiveTab('dm');
    setShareHintVisible(true);
    setTimeout(() => setShareHintVisible(false), 2600);

    if (isPrivateCoupleRoom(room)) {
      emitPrivateSecurityTrigger(
        'system-share',
        'System share sheet opened in Private Mode — stage obfuscated for participant privacy.'
      );
    }

    if (Capacitor.isNativePlatform()) {
      try {
        await Share.share({
          title: `${room.name || 'Chatroom'} - Nugget Party`,
          text: inviteText,
          dialogTitle: 'Share Chatroom link',
        });
        return;
      } catch {
        return;
      }
    }

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${room.name || 'Chatroom'}`,
          text: inviteText,
        });
        return;
      } catch {
        // Fallback to clipboard copy if share is dismissed or blocked inside iframe
      }
    }

    await handleCopyInviteText();
  };

  const handleInviteContactClick = async (contact: User) => {
    const targetKey = contact.uid || contact.id;
    if (!targetKey || invitedByUid[targetKey] || sendingByUid[targetKey]) return;

    playSound('click');
    setSendingByUid((prev) => ({ ...prev, [targetKey]: true }));

    try {
      await onSendRoomInviteDM?.(contact, inviteText, room.id);
      setInvitedByUid((prev) => ({ ...prev, [targetKey]: true }));
    } finally {
      setSendingByUid((prev) => ({ ...prev, [targetKey]: false }));
    }
  };

  const handleSwitchTab = (tab: InviteSheetTab) => {
    if (tab === activeTab) return;
    playSound('click');
    setActiveTab(tab);
  };

  const navTabs: {
    key: InviteSheetTab;
    label: string;
    icon: typeof MessageSquare;
    count: number;
  }[] = [
    { key: 'dm', label: 'DM List', icon: MessageSquare, count: dmList.length },
    { key: 'following', label: 'Following', icon: Users, count: followingList.length },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4 select-none"
        >
          <motion.div
            initial={{ y: 180, opacity: 0.6, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 180, opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md max-h-[84vh] rounded-t-3xl sm:rounded-3xl bg-gradient-to-b from-[#220d3b] via-[#130525] to-[#0a0214] border-t-2 sm:border-2 border-purple-500/40 text-white shadow-[0_-12px_40px_rgba(168,85,247,0.28)] flex flex-col overflow-hidden"
          >
            {/* Drag Handle + Header */}
            <div className="pt-2.5 pb-3 px-4 border-b border-purple-500/20 shrink-0">
              <div className="w-10 h-1 rounded-full bg-purple-400/35 mx-auto mb-2.5" />
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-pink-400 shadow-[0_0_8px_rgba(244,114,182,0.9)]" />
                    <span>Invite Friends</span>
                  </h3>
                  <p className="text-[11px] text-purple-300/70 truncate mt-0.5">
                    Share {renderUnicodeText(formatCleanRoomName(room.name, 'Chatroom'))} link to DM
                  </p>
                </div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onClick={() => {
                    playSound('click');
                    onClose();
                  }}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-purple-500/25 border border-purple-400/25 flex items-center justify-center text-purple-200 transition-colors cursor-pointer shrink-0"
                  aria-label="Close Invite Friends"
                >
                  <X className="w-4 h-4" />
                </motion.button>
              </div>
            </div>

            {/* Top Share Actions Row (Share Chatroom link, Invite via Whatsapp, Copy Link) */}
            <div className="px-4 py-3 border-b border-purple-500/15 bg-[#120624]/60 shrink-0">
              <div className="grid grid-cols-3 gap-2.5">
                {/* 1. Share Chatroom link */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => void handleSystemShare()}
                  className="flex flex-col items-center gap-1.5 py-2 px-1 rounded-2xl bg-[#160a2a]/80 hover:bg-[#1f0f3a] border border-purple-500/25 hover:border-pink-400/45 transition-all duration-200 cursor-pointer"
                >
                  <span className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-500/30 to-purple-500/30 border border-pink-400/40 text-pink-300 flex items-center justify-center shadow-[0_0_12px_rgba(244,114,182,0.25)]">
                    <Share2 className="w-4 h-4" />
                  </span>
                  <span className="text-[11px] font-semibold text-purple-100 text-center leading-tight">
                    Share link
                  </span>
                </motion.button>

                {/* 2. Invite via Whatsapp */}
                <motion.a
                  whileTap={{ scale: 0.94 }}
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playSound('click')}
                  className="flex flex-col items-center gap-1.5 py-2 px-1 rounded-2xl bg-[#160a2a]/80 hover:bg-[#1f0f3a] border border-purple-500/25 hover:border-emerald-400/45 transition-all duration-200 cursor-pointer"
                >
                  <span className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center shadow-[0_0_12px_rgba(16,185,129,0.2)]">
                    <svg
                      viewBox="0 0 24 24"
                      className="w-5 h-5 fill-current"
                      aria-hidden="true"
                    >
                      <path d="M20.52 3.48A11.82 11.82 0 0 0 12.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.15 1.6 5.95L0 24l6.33-1.66a11.87 11.87 0 0 0 5.73 1.46h.01c6.55 0 11.89-5.34 11.89-11.9 0-3.18-1.24-6.17-3.44-8.42ZM12.07 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.75.98 1-3.66-.24-.38a9.86 9.86 0 0 1-1.51-5.24c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 7 2.9a9.83 9.83 0 0 1 2.89 7c0 5.45-4.44 9.88-9.89 9.88Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.62-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z" />
                    </svg>
                  </span>
                  <span className="text-[11px] font-semibold text-purple-100 text-center leading-tight">
                    WhatsApp
                  </span>
                </motion.a>

                {/* 3. Copy Link */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => void handleCopyInviteText()}
                  className="flex flex-col items-center gap-1.5 py-2 px-1 rounded-2xl bg-[#160a2a]/80 hover:bg-[#1f0f3a] border border-purple-500/25 hover:border-cyan-400/45 transition-all duration-200 cursor-pointer"
                >
                  <span
                    className={`w-10 h-10 rounded-full border flex items-center justify-center transition-colors duration-200 ${
                      copiedLink
                        ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                        : 'bg-cyan-500/20 border-cyan-400/40 text-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.2)]'
                    }`}
                  >
                    {copiedLink ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Link2 className="w-4 h-4" />
                    )}
                  </span>
                  <span className="text-[11px] font-semibold text-purple-100 text-center leading-tight">
                    {copiedLink ? 'Copied!' : 'Copy Link'}
                  </span>
                </motion.button>
              </div>

              <AnimatePresence>
                {shareHintVisible && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="mt-2.5 px-3 py-1.5 rounded-xl bg-pink-500/15 border border-pink-400/35 text-[11px] font-semibold text-pink-200 text-center"
                  >
                    Room link ready! Tap any DM contact below to invite directly.
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* App-Matched Smooth Navigation Bar (DM List | Following) */}
            <div className="bg-[#0d031a]/95 border-b border-purple-500/20 backdrop-blur-md px-3 py-2 shrink-0">
              <div className="relative grid grid-cols-2 p-1 rounded-2xl bg-[#160a2a]/90 border border-purple-500/20">
                {/* Sliding active pill (transform-only, zero layoutId projection) */}
                <motion.div
                  aria-hidden="true"
                  initial={false}
                  animate={{ x: activeTab === 'dm' ? '0%' : '100%' }}
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-xl bg-gradient-to-r from-pink-600/25 via-purple-600/30 to-pink-600/25 border border-pink-400/45 shadow-[0_0_14px_rgba(244,114,182,0.22)]"
                >
                  <span className="absolute bottom-0.5 left-4 right-4 h-0.5 rounded-full bg-gradient-to-r from-pink-400 via-fuchsia-400 to-purple-400 shadow-[0_0_8px_rgba(244,114,182,0.9)]" />
                </motion.div>

                {navTabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.key;

                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => handleSwitchTab(tab.key)}
                      className={`relative z-10 py-2 px-3 rounded-xl flex items-center justify-center gap-2 text-xs font-bold transition-colors duration-200 active:scale-[0.97] cursor-pointer ${
                        isActive
                          ? 'text-pink-400'
                          : 'text-purple-300/65 hover:text-purple-200'
                      }`}
                    >
                      <Icon
                        className={`relative z-10 w-4 h-4 transition-transform duration-200 ${
                          isActive
                            ? 'scale-110 drop-shadow-[0_0_8px_rgba(244,114,182,0.85)]'
                            : ''
                        }`}
                      />
                      <span className="relative z-10">{tab.label}</span>
                      <span
                        className={`relative z-10 px-1.5 py-0.5 rounded-full text-[10px] font-mono leading-none transition-colors duration-200 ${
                          isActive
                            ? 'bg-pink-600 text-white shadow-[0_0_8px_rgba(236,72,153,0.65)]'
                            : 'bg-purple-950/80 text-purple-300/75 border border-purple-500/25'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Search filter */}
              <div className="relative mt-2">
                <Search className="w-3.5 h-3.5 text-purple-300/55 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    activeTab === 'dm'
                      ? 'Search DM contacts by name or ID...'
                      : 'Search following friends...'
                  }
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#160a2a] border border-purple-500/25 text-xs text-white placeholder-purple-300/45 focus:outline-none focus:border-pink-500/70 transition-colors select-text"
                />
              </div>
            </div>

            {/* Contacts Scrollable List */}
            <div className="flex-1 min-h-0 flex flex-col bg-[#0a0214]/90">
              <div className="flex-1 overflow-y-auto px-3.5 py-2.5 space-y-2">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  className="space-y-2"
                >
                    {isLoadingContacts && displayedContacts.length === 0 ? (
                      SKELETON_ROW_IDS.map((skelId) => (
                        <div
                          key={skelId}
                          className="p-2.5 rounded-2xl bg-purple-950/30 border border-purple-500/20 flex items-center justify-between gap-3 animate-pulse"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-full bg-purple-800/40 shrink-0" />
                            <div className="space-y-1.5">
                              <div className="h-3.5 w-32 rounded bg-purple-800/45" />
                              <div className="h-2.5 w-24 rounded bg-purple-900/40" />
                            </div>
                          </div>
                          <div className="w-16 h-8 rounded-xl bg-pink-500/20 shrink-0" />
                        </div>
                      ))
                    ) : displayedContacts.length === 0 ? (
                      <div className="py-10 text-center px-4">
                        <div className="w-11 h-11 rounded-full bg-purple-950/70 border border-purple-500/25 flex items-center justify-center mx-auto mb-2.5 text-purple-300/70">
                          {activeTab === 'dm' ? (
                            <MessageSquare className="w-5 h-5" />
                          ) : (
                            <Users className="w-5 h-5" />
                          )}
                        </div>
                        <p className="text-xs font-semibold text-purple-200/80">
                          {searchQuery.trim()
                            ? 'No matching friends found.'
                            : activeTab === 'dm'
                              ? 'No DM chats yet. Check Following or share the room link above!'
                              : 'You are not following anyone yet.'}
                        </p>
                        {activeTab === 'dm' && !searchQuery.trim() && followingList.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleSwitchTab('following')}
                            className="mt-3 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-pink-600 to-purple-600 text-xs font-bold text-white shadow-md active:scale-95 transition-transform cursor-pointer"
                          >
                            View Following ({followingList.length})
                          </button>
                        )}
                      </div>
                    ) : (
                      displayedContacts.map((contact) => {
                        const cKey = contact.uid || contact.id;
                        const isSending = Boolean(sendingByUid[cKey]);
                        const isInvited = Boolean(invitedByUid[cKey]);
                        const customNumericId = getUserDisplayId(contact);
                        const convMeta = conversationMetaByUid.get(cKey);
                        const previewSub =
                          activeTab === 'dm' && convMeta?.lastMessage
                            ? convMeta.lastMessage
                            : `ID: ${customNumericId}`;

                        return (
                          <div
                            key={cKey}
                            className="p-2.5 rounded-2xl bg-purple-950/30 hover:bg-purple-900/40 border border-purple-500/20 flex items-center justify-between gap-3 transition-colors"
                          >
                            {/* Left: AvatarWithFrame + Name & DM preview / ID */}
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <AvatarWithFrame user={contact} size="md" />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[13px] font-bold text-white leading-snug truncate">
                                    {renderUnicodeText(contact.name)}
                                  </span>
                                  {activeTab === 'dm' && convMeta?.lastMessageTime && (
                                    <span className="text-[9px] text-purple-300/55 shrink-0 font-mono">
                                      {convMeta.lastMessageTime}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-purple-300/65 truncate mt-0.5">
                                  {renderUnicodeText(previewSub)}
                                </p>
                              </div>
                            </div>

                            {/* Right: Invite / Sent button */}
                            <motion.button
                              type="button"
                              whileTap={isInvited || isSending ? undefined : { scale: 0.93 }}
                              disabled={isInvited || isSending}
                              onClick={() => void handleInviteContactClick(contact)}
                              className={`h-8.5 px-3 rounded-xl flex items-center justify-center gap-1.5 font-bold text-xs shrink-0 transition-all duration-200 ${
                                isInvited
                                  ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 cursor-default'
                                  : 'bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white shadow-[0_0_12px_rgba(236,72,153,0.35)] cursor-pointer'
                              }`}
                              aria-label={
                                isInvited
                                  ? `Invited ${contact.name}`
                                  : `Invite ${contact.name}`
                              }
                            >
                              {isSending ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                              ) : isInvited ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                                  <span>Sent</span>
                                </>
                              ) : (
                                <>
                                  <Send className="w-3.5 h-3.5" />
                                  <span>Invite</span>
                                </>
                              )}
                            </motion.button>
                          </div>
                        );
                      })
                    )}
                </motion.div>
              </div>
            </div>

            {/* Bottom App-Matched Navigation Bar Strip */}
            <div className="px-4 py-2.5 bg-[#0d031a]/95 border-t border-purple-500/20 backdrop-blur-md flex items-center justify-between text-[11px] text-purple-300/70 shrink-0">
              <span>
                {activeTab === 'dm'
                  ? `${dmList.length} DM ${dmList.length === 1 ? 'contact' : 'contacts'}`
                  : `${followingList.length} following`}
              </span>
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  onClose();
                }}
                className="px-3 py-1 rounded-full bg-purple-950/80 hover:bg-purple-900/80 border border-purple-500/30 text-pink-300 font-semibold transition-colors cursor-pointer active:scale-95"
              >
                Done
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
