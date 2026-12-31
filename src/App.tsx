import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import confetti from 'canvas-confetti';
import {
  Chatroom,
  User,
  Seat,
  SeatRequest,
  Message,
  Gift,
  GiftEvent,
  DirectMessage,
  DMConversation,
  PkBattleDurationSec,
  PkBattleSession,
  RoomBlockedUser,
  RoomCoHost,
  RoomUserReport,
  CoinPurchaseRequest,
} from './types';
import {
  DISABLED_FRAME_ID,
  FRAME_DEFINITIONS,
  STORE_FRAME_DURATION_MS,
  TREASURE_BOX_FRAME_POOL,
  encodeStoreFrameToken,
  getBestEnableFrameToken,
  getOwnedFrameExpiresAtMs,
  isExpirableStoreFrameId,
  mergeAndPruneOwnedFrames24h,
  normalizeUserFrames24h,
  parseFrameToken,
} from './lib/frameAssets';
import {
  DEFAULT_ROOM_THEME_ID,
  DISABLED_THEME_ID,
  ROOM_THEME_DEFINITIONS,
  STORE_THEME_DURATION_MS,
  encodeStoreThemeToken,
  getBestEnableThemeToken,
  getOwnedThemeExpiresAtMs,
  isExpirableStoreThemeId,
  isThemeDisabled,
  mergeAndPruneOwnedThemes24h,
  normalizeUserThemes24h,
  parseThemeToken,
  resolveActiveEquippedThemeId,
  resolveActiveRoomThemeToken,
} from './lib/roomThemeAssets';
import { RoomThemeStageBackdrop } from './components/RoomThemeStageBackdrop';
import { AudioStageFishTankBackdrop } from './components/AudioStageFishTankBackdrop';
import { playSound } from './lib/sounds';
import {
  LiveReactionPayload,
  LiveAnimatedReactionOverlay,
} from './components/LiveAnimatedReactionOverlay';
import {
  SpecialStageEffectOverlay,
  SpecialStageEffectPayload,
  SpecialStageEffectType,
} from './components/SpecialStageEffectOverlay';
import {
  getUserDisplayId,
  getRoomAdminId,
  getRoomAdminIds,
  getRoomLockState,
  isUserRoomOwner,
  isPrivateCoupleRoom,
  hasUserCreatedPublicRoom,
  isSameUserIdentity,
  isUserSeatedInRoom,
  getEligibleGiftRecipients,
  renderUnicodeText,
  isUserBirthdayToday,
  isAppOfficialUser,
  canReceiveOwnerSupportDM,
} from './lib/userUtils';
import { canChatroomUserSendMessage } from './utils/permissions';
import { AnimatePresence } from 'framer-motion';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { App as CapacitorApp, type AppState } from '@capacitor/app';
import { getApps } from 'firebase/app';
import { getRedirectResult, onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, doc, onSnapshot, query, Timestamp, where } from 'firebase/firestore';
import {
  db,
  auth,
  isPrimaryAdminIdentity,
  OperationType,
  handleFirestoreError,
  sanitizeFirestoreId,
  computeDeterministicNumericId,
  normalizeSeatsFromFirestore,
  LIVE_ROOM_STALE_MS,
  LIVE_ROOM_ADMIN_STALE_MS,
  updateServerClockOffsetFromDoc,
  hasCalibratedServerClock,
  getEstimatedServerNowMs,
  isTimestampFreshAgainstServerOrClient,
  isMockSeedUserId,
  HydratedRoomSeat,
  normalizeSeatSubcollectionDoc,
  refreshOwnSeatHeartbeatInFirestore,
  ensureDefaultRoomsSeeded,
  joinOrClaimSeatInFirestore,
  clearOwnSeatsOnRoomEntryInFirestore,
  checkAdminInRoom as checkFirestoreAdminInRoom,
  leaveSeatInFirestore,
  toggleMuteSeatInFirestore,
  leaveRoomCompletelyInFirestore,
  createRoomInFirestore,
  ROOM_MESSAGE_TTL_MS,
  toPublicRoomUser,
  sendRoomMessageInFirestore,
  sendRoomMessageDetailedInFirestore,
  sendGiftMessageOnlyInFirestore,
  deleteExpiredRoomMessagesInFirestore,
  upsertRoomPresenceInFirestore,
  updateRoomGiftAndTreasureInFirestore,
  updateRoomThemeInFirestore,
  fetchUserProfileFromFirestore,
  parseFirestoreUserDoc,
  hasLegacyBase64DpInDoc,
  migrateLegacyBase64UserDpsInFirestore,
  upsertUserProfileInFirestore,
  syncUserDpInRoomsFirestore,
  saveLocalUserThemeState,
  setSeatMutedInFirestore,
  upsertRoomMusicStateInFirestore,
  stopRoomMusicIfOwnerInFirestore,
  fetchRoomByIdFromFirestore,
  sendDirectMessageInFirestore,
  sendRoomInviteDmInFirestore,
  followUserInFirestore,
  unfollowUserInFirestore,
  fetchFollowingUsersFromFirestore,
  blockUserInDmInFirestore,
  unblockUserInDmInFirestore,
  subscribeToUserDmBlockedListInFirestore,
  markDirectMessagesReadInFirestore,
  parseFirestoreDirectMessageDoc,
  normalizeSeatRequestDoc,
  requestSeatInFirestore,
  cancelSeatRequestInFirestore,
  declineSeatRequestInFirestore,
  acceptSeatRequestInFirestore,
  parsePkBattleDoc,
  sendPkBattleRequestInFirestore,
  acceptPkBattleRequestInFirestore,
  declinePkBattleRequestInFirestore,
  cancelPkBattleRequestInFirestore,
  incrementPkBattleScoreInFirestore,
  endPkBattleInFirestore,
  setRoomOpenToBattleInFirestore,
  findAndAutoMatchPkBattleInFirestore,
  normalizeRoomCoHostDoc,
  normalizeRoomUserReportDoc,
  normalizeRoomBlockedUserDoc,
  assignUserToSeatInFirestore,
  removeUserFromSeatInFirestore,
  muteUserSeatByModeratorInFirestore,
  addRoomCoHostInFirestore,
  removeRoomCoHostInFirestore,
  reportUserInRoomInFirestore,
  dismissRoomReportInFirestore,
  blockUserInRoomInFirestore,
  unblockUserInRoomInFirestore,
  checkIsUserBlockedInRoomInFirestore,
  OWNER_PRIMARY_UID,
  createCoinPurchaseRequestInFirestore,
  subscribeToMyCoinRequestsInFirestore,
  subscribeToPendingCoinRequestsForOwnerInFirestore,
  approveCoinPurchaseRequestInFirestore,
  rejectCoinPurchaseRequestInFirestore,
  fetchUserCoinRequestsForOwnerInFirestore,
  reopenCoinRequestForRecheckInFirestore,
  getDailyRewardServerStatusInFirestore,
} from './lib/firebase';
import {
  extractRoomId,
  findMatchingRoomInList,
  formatFallbackRoomTitle,
} from './lib/roomLinkUtils';
import { useRoomAudioEngine } from './lib/roomAudioEngine';

// Components
import { ChatroomHeader } from './components/ChatroomHeader';
import { BirthdayConfettiOverlay, BirthdayAnnouncementBanner } from './components/BirthdayConfettiOverlay';
import { RoomSeats } from './components/RoomSeats';
import { PrivateRoomSecurityOverlay } from './components/PrivateRoomSecurityOverlay';
import { PKBattleBar } from './components/PKBattleBar';
import {
  TreasureBox,
  TREASURE_OPEN_LIMIT,
  TREASURE_REWARD_COINS,
  TreasureRewardWinner,
} from './components/TreasureBox';
import { ChatMessages } from './components/ChatMessages';
import { ChatInput } from './components/ChatInput';
import { RoomBottomBar } from './components/RoomBottomBar';
import { GiftMenu } from './components/GiftMenu';
import { GiftAnimationOverlay } from './components/GiftAnimationOverlay';
import { GiftComboBanner, GiftComboBannerData } from './components/GiftComboBanner';
import { RoomGiftGamificationBar, RoomThroneKing } from './components/RoomGiftGamificationBar';
import { LuckyWheelModal } from './components/LuckyWheelModal';
import {
  FloatingPKBattleWidget,
  PKBattleModal,
  PKBattleIncomingModal,
  formatPkDurationLabel,
} from './components/FloatingPKBattleWidget';
import { RoomExitModal } from './components/RoomExitModal';
import { MiniRoomPlayer } from './components/MiniRoomPlayer';
import { SpecialRoomsNavigationBar } from './components/SpecialRoomsNavigationBar';
import { DailyLoginModal } from './components/DailyLoginModal';
import { RoomTasksModal } from './components/RoomTasksModal';
import { RoomPerformanceModal } from './components/RoomPerformanceModal';
import { FrameStoreModal } from './components/FrameStoreModal';
import { WalletModal } from './components/WalletModal';
import { OwnerCoinRequestsModal } from './components/OwnerCoinRequestsModal';
import { UserProfileModal } from './components/UserProfileModal';
import { AdminUserActionSheet } from './components/AdminUserActionSheet';
import { SeatUserActionSheet } from './components/SeatUserActionSheet';
import { ProfileSettingsModal } from './components/ProfileSettingsModal';
import { LiveOnlineUsersModal } from './components/LiveOnlineUsersModal';
import {
  GoogleAuthGateModal,
  SelectedGoogleAccount,
  disableGoogleAutoSelectSafely,
  cleanupGoogleIdentitySession,
  isInteractiveGoogleSignInActive,
  markExplicitGoogleSessionUid,
  getExplicitGoogleSessionUid,
  hasPendingGoogleRedirectSession,
  clearExplicitGoogleSession,
} from './components/GoogleAuthGateModal';
import { MicrophonePermissionModal } from './components/MicrophonePermissionModal';
import { SplashScreen } from './components/SplashScreen';
import { DiscoverPage } from './components/DiscoverPage';
import { StorePage } from './components/StorePage';
import { DirectMessagesPage } from './components/DirectMessagesPage';
import { CreateRoomModal } from './components/CreateRoomModal';
import { RoomMusicModal } from './components/RoomMusicModal';
import { MediaFilesPermissionModal } from './components/MediaFilesPermissionModal';
import { ApkRoomDownloadModal } from './components/ApkRoomDownloadModal';
import { SocialProfileView } from './components/SocialProfileView';
import { SeatRequestsModal, SeatRequestQuickBanner } from './components/SeatRequestsModal';
import { AudioSongs } from './plugins/audio-songs';
import { ChatroomMusic } from './lib/chatroomMusic';
import {
  LocalMusicTrack,
  checkForNewSongsInBackground,
  getCachedMediaStoreSongsSync,
  getCachedSongsFromRoomSync,
  getFromLocalDB,
  hasReadMediaAudioPermission,
  isAndroidNativeMediaBridgeAvailable,
  loadSavedDeviceMusic,
  removeSavedDeviceMusic,
} from './lib/deviceMusicStore';
import {
  Coins,
  Crown,
  Calendar,
  Sparkles,
  Settings,
  Camera,
  Edit3,
  Shield,
  KeyRound,
  LogOut,
  Copy,
  Armchair,
  Swords,
  Timer,
  MoreHorizontal,
  Music,
  EyeOff,
} from 'lucide-react';

const EMPTY_SEATS: Seat[] = [];
const EMPTY_USERS: User[] = [];

// Primary Admin Defaults (populated strictly when verified primary admin signs in via Firebase Auth)
const PRIMARY_GOOGLE_USER: User = {
  id: 'user-admin-1',
  numericId: '187959',
  name: 'Official Host',
  displayName: 'Official Host',
  avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
  coverPhoto: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=1000&q=80',
  level: 42,
  role: 'admin',
  isOfficial: true,
  coins: 95000,
  equippedFrame: 'white_border',
  ownedFrames: [],
  ownedBubbles: ['default_purple'],
  equippedBubble: 'default_purple',
  loginStreak: 1,
  followers: [],
  following: [],
  bio: 'Official Admin & Host 👑 Welcome to Nugget Live Rooms!',
  gender: 'male',
  age: 26,
  country: 'India',
  countryFlag: '🇮🇳',
  language: 'Hindi (हिन्दी)',
  isGoogleUser: true,
};

// Initial Mock Rooms
const INITIAL_ROOMS: Chatroom[] = [
  {
    id: 'room-101',
    name: 'Nugget Chat Room 👑',
    category: 'Lounge',
    adminName: 'Official Host',
    adminPhoto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    hostId: 'user-admin-1',
    activeUsersCount: 0,
    seats: [
      { id: 1, status: 'empty', user: null },
      { id: 2, status: 'empty', user: null },
      { id: 3, status: 'empty', user: null },
      { id: 4, status: 'empty', user: null },
      { id: 5, status: 'empty', user: null },
      { id: 6, status: 'empty', user: null },
      { id: 7, status: 'empty', user: null },
      { id: 8, status: 'empty', user: null },
    ],
  },
  {
    id: 'room-102',
    name: 'Late Night Chill & Beats 🎵',
    category: 'Music',
    adminName: 'DJ Sonic',
    adminPhoto: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
    hostId: 'host-2',
    activeUsersCount: 215,
    seats: [
      { id: 1, status: 'occupied', user: { id: 'host-2', name: 'DJ Sonic', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80', level: 33, role: 'admin', coins: 23000, equippedFrame: 'admin_golden_crown' }, isSpeaking: true },
      { id: 2, status: 'empty', user: null },
      { id: 3, status: 'empty', user: null },
      { id: 4, status: 'empty', user: null },
      { id: 5, status: 'empty', user: null },
      { id: 6, status: 'empty', user: null },
      { id: 7, status: 'empty', user: null },
      { id: 8, status: 'empty', user: null },
    ],
  },
];

type GuardLifecycleState = 'active' | 'inactive' | 'background';

type ExtendedCapacitorAppState = AppState & {
  state?: GuardLifecycleState;
};

function useScreenshotGuard(isPrivateMode: boolean): {
  isScreenCleared: boolean;
  appLifecycleState: GuardLifecycleState;
  restoreScreen: () => void;
} {
  const [isScreenCleared, setIsScreenCleared] = useState<boolean>(false);
  const [appLifecycleState, setAppLifecycleState] = useState<GuardLifecycleState>('active');

  const restoreScreen = useCallback(() => {
    setAppLifecycleState('active');
    setIsScreenCleared(false);
  }, []);

  useEffect(() => {
    if (!isPrivateMode) {
      setAppLifecycleState('active');
      setIsScreenCleared(false);
      return;
    }

    let isMounted = true;
    const handles: PluginListenerHandle[] = [];

    const handleLifecycleState = (rawState: ExtendedCapacitorAppState | GuardLifecycleState) => {
      if (!isMounted) return;

      const explicitState =
        typeof rawState === 'string'
          ? rawState
          : rawState?.state;
      const isInactiveOrBackground =
        explicitState === 'inactive' ||
        explicitState === 'background' ||
        (typeof rawState === 'object' && rawState !== null && rawState.isActive === false);

      if (isInactiveOrBackground) {
        const nextLifecycle: GuardLifecycleState =
          explicitState === 'background' || document.hidden ? 'background' : 'inactive';
        setAppLifecycleState(nextLifecycle);
        setIsScreenCleared(true);
      } else {
        setAppLifecycleState('active');
        if (!document.hidden && document.hasFocus()) {
          setIsScreenCleared(false);
        }
      }
    };

    void CapacitorApp.addListener('appStateChange', (state) => {
      handleLifecycleState(state as ExtendedCapacitorAppState);
    })
      .then((handle) => {
        if (isMounted) {
          handles.push(handle);
        } else {
          void handle.remove();
        }
      })
      .catch(() => {});

    void CapacitorApp.addListener('pause', () => {
      handleLifecycleState('background');
    })
      .then((handle) => {
        if (isMounted) {
          handles.push(handle);
        } else {
          void handle.remove();
        }
      })
      .catch(() => {});

    void CapacitorApp.addListener('resume', () => {
      handleLifecycleState({ isActive: true, state: 'active' });
    })
      .then((handle) => {
        if (isMounted) {
          handles.push(handle);
        } else {
          void handle.remove();
        }
      })
      .catch(() => {});

    const handleWindowBlur = () => handleLifecycleState('inactive');
    const handleWindowFocus = () => {
      if (!document.hidden) {
        handleLifecycleState({ isActive: true, state: 'active' });
      }
    };
    const handlePageHide = () => handleLifecycleState('background');

    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      isMounted = false;
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
      window.removeEventListener('pagehide', handlePageHide);
      for (const handle of handles) {
        void handle.remove().catch(() => {});
      }
    };
  }, [isPrivateMode]);

  return {
    isScreenCleared,
    appLifecycleState,
    restoreScreen,
  };
}

export const App: React.FC = () => {
  // Authenticated Google user state (null when logged out -> blocked by Global Auth Guard)
  const [authUid, setAuthUid] = useState<string | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(true);
  const [user, setUser] = useState<User | null>(null);

  // Navigation State ('stage' | 'dms' | 'store' | 'profile') — Rooms & Users come strictly from Cloud Firestore (with Firestore IndexedDB offline cache)
  const [activePage, setActivePage] = useState<'stage' | 'dms' | 'store' | 'profile'>('stage');
  const [rooms, setRooms] = useState<Chatroom[]>([]);
  const [activeRoom, setActiveRoom] = useState<Chatroom | null>(null);
  const [isInRoom, setIsInRoom] = useState<boolean>(false);
  const [isRoomMinimized, setIsRoomMinimized] = useState<boolean>(false);
  const [showRoomExitModal, setShowRoomExitModal] = useState<boolean>(false);

  // Audio & Mic State
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isBgmPlaying, setIsBgmPlaying] = useState<boolean>(false);
  const [showMusicModal, setShowMusicModal] = useState<boolean>(false);
  const [showMediaPermissionModal, setShowMediaPermissionModal] = useState<boolean>(false);
  const [musicPlaylist, setMusicPlaylist] = useState<LocalMusicTrack[]>([]);
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [musicCurrentTime, setMusicCurrentTime] = useState<number>(0);
  const [musicDuration, setMusicDuration] = useState<number>(0);
  const [musicVolume, setMusicVolume] = useState<number>(0.8);
  const [isMusicLoop, setIsMusicLoop] = useState<boolean>(false);
  const bgmAudioRef = useRef<HTMLAudioElement | null>(null);

  const mergeMusicPlaylistTracks = (incoming: LocalMusicTrack[]) => {
    if (incoming.length === 0) return;
    setMusicPlaylist((prev) => {
      const map = new Map<string, LocalMusicTrack>();
      prev.forEach((t) => map.set(t.id, t));
      incoming.forEach((t) => map.set(t.id, t));
      return Array.from(map.values()).sort((a, b) => {
        const aIsBuiltIn = a.id.startsWith('builtin-') ? 1 : 0;
        const bIsBuiltIn = b.id.startsWith('builtin-') ? 1 : 0;
        if (aIsBuiltIn !== bIsBuiltIn) return aIsBuiltIn - bIsBuiltIn;
        return (b.dateAdded || 0) - (a.dateAdded || 0);
      });
    });
    setCurrentTrackId((prev) => prev || incoming[0].id);
  };

  const openMusicPlayer = (preloadedSongs?: LocalMusicTrack[]) => {
    // 0.1 sec me: Pehle Room DB / ChatroomMusic Cache turant state me daal ke sheet khol do
    if (preloadedSongs && preloadedSongs.length > 0) {
      mergeMusicPlaylistTracks(preloadedSongs);
    } else if (musicPlaylist.length === 0) {
      const chatroomCache = ChatroomMusic.getCachedInstantSync();
      const roomCache = getCachedSongsFromRoomSync(1, 50);
      const instantSongs =
        chatroomCache.length > 0
          ? chatroomCache
          : roomCache.songs.length > 0
            ? roomCache.songs
            : getCachedMediaStoreSongsSync();
      if (instantSongs.length > 0) {
        mergeMusicPlaylistTracks(instantSongs);
      }
    }
    setShowMusicModal(true);
  };

  // Permission turant check/request karo (Android popup / settings rationale)
  const onMusicIconClick_Permission = async (): Promise<boolean> => {
    const perm = await AudioSongs.checkPermission();
    if (perm.granted) return true;

    if (isAndroidNativeMediaBridgeAvailable()) {
      const res = await AudioSongs.requestPermission();
      if (res.granted) return true;
      if (res.suppressedByOs) {
        setShowMediaPermissionModal(true);
      }
    }
    return false;
  };

  // Music Icon dabate hi - Ab permission bhi turant, list bhi turant
  const onMusicIconClick = async () => {
    openMusicPlayer();

    await onMusicIconClick_Permission();
    const instantList = await ChatroomMusic.getInstantList();
    if (instantList.length > 0) {
      mergeMusicPlaylistTracks(instantList);
    }

    const cached = await getFromLocalDB();
    if (cached.length > 0) {
      mergeMusicPlaylistTracks(cached);
    }

    // Peeche se MediaStore check -> naya gaana aaya to chupke se add
    checkForNewSongsInBackground((updatedSongs) => {
      if (updatedSongs.length > 0) {
        mergeMusicPlaylistTracks(updatedSongs);
      }
    });
  };
  const onMusicClick = onMusicIconClick;

  // Chatroom khulte hi -> 0.1 sec me purani list Cache se + peeche se version-gated background sync
  useEffect(() => {
    let active = true;
    let cancelBgCheck: (() => void) | null = null;
    const unsubscribeChatroomMusic = ChatroomMusic.subscribe((songs) => {
      if (active && songs.length > 0) {
        mergeMusicPlaylistTracks(songs);
      }
    });

    // 0.1 sec instant synchronous read from ChatroomMusic / Room DB / localStorage cache
    const chatroomCache = ChatroomMusic.getCachedInstantSync();
    const roomCache = getCachedSongsFromRoomSync(1, 50);
    const instantSongs =
      chatroomCache.length > 0
        ? chatroomCache
        : roomCache.songs.length > 0
          ? roomCache.songs
          : getCachedMediaStoreSongsSync();
    if (instantSongs.length > 0) {
      mergeMusicPlaylistTracks(instantSongs);
    }

    async function onChatroomOpen() {
      // 1. TURANT - ChatroomMusic.getInstantList() se list turant aa jayegi
      const instant = await ChatroomMusic.getInstantList();
      if (active && instant.length > 0) {
        mergeMusicPlaylistTracks(instant);
      }

      const cachedSongs = await getFromLocalDB();
      if (active && cachedSongs.length > 0) {
        mergeMusicPlaylistTracks(cachedSongs);
      }

      // 2. CHUPKE SE - Peeche se naya gaana check hua, aaya to chupke se add
      if (active) {
        cancelBgCheck = checkForNewSongsInBackground((updatedSongs) => {
          if (active && updatedSongs.length > 0) {
            mergeMusicPlaylistTracks(updatedSongs);
          }
        });
      }
    }

    void onChatroomOpen();

    return () => {
      active = false;
      unsubscribeChatroomMusic();
      cancelBgCheck?.();
    };
  }, [activeRoom?.id, isInRoom]);

  // Room music playback handlers are wired below alongside useRoomAudioEngine

  // Modals & Panels
  const [showGiftMenu, setShowGiftMenu] = useState<boolean>(false);
  const [showDailyLoginModal, setShowDailyLoginModal] = useState<boolean>(false);
  const [showRoomTasksModal, setShowRoomTasksModal] = useState<boolean>(false);
  const [showHostHubModal, setShowHostHubModal] = useState<boolean>(false);
  const [showFrameStoreModal, setShowFrameStoreModal] = useState<boolean>(false);
  const [frameStoreSection, setFrameStoreSection] = useState<'frames' | 'bubbles' | 'themes'>('frames');
  const [showWalletModal, setShowWalletModal] = useState<boolean>(false);
  const [showOwnerCoinRequestsModal, setShowOwnerCoinRequestsModal] = useState<boolean>(false);
  const [myCoinRequests, setMyCoinRequests] = useState<CoinPurchaseRequest[]>([]);
  const [ownerPendingCoinRequests, setOwnerPendingCoinRequests] = useState<CoinPurchaseRequest[]>([]);
  const [processingCoinRequestId, setProcessingCoinRequestId] = useState<string | null>(null);
  const [isRecheckingCoinRequest, setIsRecheckingCoinRequest] = useState<boolean>(false);
  const [rejectedCoinAlert, setRejectedCoinAlert] = useState<CoinPurchaseRequest | null>(null);
  const seenMyCoinReqStatusRef = useRef<Map<string, string>>(new Map());
  const seenOwnerPendingCoinReqIdsRef = useRef<Set<string>>(new Set());
  const isMyCoinReqInitialSnapRef = useRef<boolean>(true);
  const isOwnerCoinReqInitialSnapRef = useRef<boolean>(true);
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [showOnlineUsersModal, setShowOnlineUsersModal] = useState<boolean>(false);
  const [selectedUserForModal, setSelectedUserForModal] = useState<User | null>(null);
  const [adminSheetUser, setAdminSheetUser] = useState<User | null>(null);
  const [seatActionUser, setSeatActionUser] = useState<User | null>(null);
  const [showProfileSettingsModal, setShowProfileSettingsModal] = useState<boolean>(false);
  const [profileSettingsTab, setProfileSettingsTab] = useState<'edit' | 'dp' | 'privacy' | 'account'>('edit');
  const [hasMicPermission, setHasMicPermission] = useState<boolean>(() => {
    return localStorage.getItem('nugget_mic_permission') === 'true';
  });
  const [showMicPermissionModal, setShowMicPermissionModal] = useState<boolean>(false);
  const [pendingSeatIdForMic, setPendingSeatIdForMic] = useState<number | null>(null);
  const [pendingSeatRequests, setPendingSeatRequests] = useState<string[]>([]);
  const [seatRequests, setSeatRequests] = useState<SeatRequest[]>([]);
  const [showSeatRequestsModal, setShowSeatRequestsModal] = useState<boolean>(false);
  const [processingSeatRequestUid, setProcessingSeatRequestUid] = useState<string | null>(null);
  const [roomCoHosts, setRoomCoHosts] = useState<RoomCoHost[]>([]);
  const [roomReports, setRoomReports] = useState<RoomUserReport[]>([]);
  const [roomBlockedUsers, setRoomBlockedUsers] = useState<RoomBlockedUser[]>([]);
  const [birthdayConfettiData, setBirthdayConfettiData] = useState<{
    userName: string;
    avatar?: string;
  } | null>(null);
  const prevApprovedSeatIdRef = useRef<number | null>(null);
  const seenSeatRequestKeysRef = useRef<Set<string>>(new Set());
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    return Boolean(getExplicitGoogleSessionUid());
  });
  const interactiveSessionUidRef = useRef<string | null>(getExplicitGoogleSessionUid());

  // Persist user's explicit Google login across app restarts; reject only unapproved/legacy sessions
  useEffect(() => {
    let isMounted = true;

    if (getApps().length > 0 && hasPendingGoogleRedirectSession()) {
      void getRedirectResult(auth)
          .then((cred) => {
            if (cred?.user?.uid) {
              interactiveSessionUidRef.current = cred.user.uid;
              markExplicitGoogleSessionUid(cred.user.uid);
            }
          })
        .catch(() => {
          // Handled by GoogleAuthGateModal if open
        });
    }

    const unsubscribeFirebase = onAuthStateChanged(auth, (fbUser) => {
      if (!isMounted) return;

      if (fbUser && !fbUser.isAnonymous && fbUser.uid) {
        const uid = fbUser.uid;
        const persistedApprovedUid = getExplicitGoogleSessionUid();
        const isApprovedLogin =
          persistedApprovedUid === uid ||
          interactiveSessionUidRef.current === uid ||
          isInteractiveGoogleSignInActive() ||
          hasPendingGoogleRedirectSession();

        if (!isApprovedLogin) {
          // Sign out unapproved legacy session so unknown/owner accounts never auto-login without user login
          interactiveSessionUidRef.current = null;
          void cleanupGoogleIdentitySession();
          void signOut(auth).catch(() => {});
          setAuthUid(null);
          setUser(null);
          setActiveRoom(null);
          setActiveDMPartner(null);
          setFollowingUsers([]);
          setDmBlockedUsers([]);
          setConversations([]);
          setDmMessages([]);
          setShowSplash(false);
          setIsInRoom(false);
          setIsRoomMinimized(false);
          setIsAuthChecking(false);
          return;
        }

        interactiveSessionUidRef.current = uid;
        markExplicitGoogleSessionUid(uid);

        const email = fbUser.email || fbUser.providerData?.[0]?.email || '';
        const isPrimaryAdmin = isPrimaryAdminIdentity(email, fbUser.providerData);
        const uniqueNumericId = computeDeterministicNumericId(uid, email, fbUser.providerData);

        try {
          localStorage.removeItem('nugget_current_user');
          localStorage.removeItem('nugget_credential_manager_authed');
          localStorage.removeItem(`nugget_user_profile_${uid}`);
        } catch {
          // Ignore storage restrictions
        }

        const primaryAuthDisplayName =
          fbUser.displayName || PRIMARY_GOOGLE_USER.displayName || 'Official Host';
        const memberAuthDisplayName = fbUser.displayName || 'Google User';

        const synced: User = isPrimaryAdmin
          ? {
              ...PRIMARY_GOOGLE_USER,
              id: uid,
              uid,
              numericId: '187959',
              name: primaryAuthDisplayName,
              displayName: primaryAuthDisplayName,
              avatar: fbUser.photoURL || PRIMARY_GOOGLE_USER.avatar,
              email,
              googleEmail: email,
              boundEmail: email,
              isGoogleUser: true,
            }
          : {
              id: uid,
              uid,
              numericId: uniqueNumericId,
              name: memberAuthDisplayName,
              displayName: memberAuthDisplayName,
              avatar:
                fbUser.photoURL ||
                `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                  fbUser.displayName || 'GU'
                )}`,
              coverPhoto:
                'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=1000&q=80',
              level: 1,
              role: 'user',
              coins: 5000,
              ownedFrames: [],
              ownedBubbles: ['default_purple'],
              equippedBubble: 'default_purple',
              loginStreak: 1,
              followers: [],
              following: [],
              bio: 'Living in the moment with Nugget Chat live rooms! 🎧',
              gender: 'secret',
              age: 22,
              country: 'India',
              countryFlag: '🇮🇳',
              language: 'Hindi (हिन्दी)',
              email,
              googleEmail: email,
              boundEmail: email,
              isGoogleUser: true,
            };

        setAuthUid(uid);
        setUser((prev) => (prev && prev.uid === uid ? prev : synced));
        setIsAuthChecking(false);

        void ensureDefaultRoomsSeeded(uid, email, fbUser.providerData);
        void fetchUserProfileFromFirestore(uid)
          .then((remoteProf) => {
            if (!isMounted || interactiveSessionUidRef.current !== uid) return;
            if (remoteProf) {
              setUser((prev) => {
                const base = prev && prev.uid === uid ? prev : synced;
                const syncedDisplayName =
                  remoteProf.displayName ||
                  remoteProf.name ||
                  base.displayName ||
                  base.name;
                return {
                  ...base,
                  ...remoteProf,
                  id: uid,
                  uid,
                  name: syncedDisplayName,
                  displayName: syncedDisplayName,
                  avatar: remoteProf.avatar || base.avatar,
                  frontDP:
                    remoteProf.frontDP !== undefined
                      ? remoteProf.frontDP
                      : base.frontDP || base.avatar,
                  backDP:
                    remoteProf.backDP !== undefined
                      ? remoteProf.backDP
                      : base.backDP ?? base.coverPhoto,
                  coverPhoto:
                    remoteProf.backDP !== undefined
                      ? remoteProf.backDP
                      : remoteProf.coverPhoto !== undefined
                        ? remoteProf.coverPhoto
                        : base.coverPhoto,
                };
              });
            } else {
              void upsertUserProfileInFirestore(synced, uid);
            }
          })
          .catch(() => {
            // Firestore offline cache or live listener below handles reconnection
          });

        void fetchFollowingUsersFromFirestore(uid)
          .then((followedUsers) => {
            if (!isMounted || interactiveSessionUidRef.current !== uid) return;
            setFollowingUsers(followedUsers);
            const followedIds = followedUsers
              .map((u) => u.uid || u.id)
              .filter(Boolean);
            setUser((prev) =>
              prev && prev.uid === uid ? { ...prev, following: followedIds } : prev
            );
          })
          .catch(() => {
            // Non-fatal offline fallback
          });
      } else {
        interactiveSessionUidRef.current = null;
        disableGoogleAutoSelectSafely();
        setAuthUid(null);
        setUser(null);
        setActiveRoom(null);
        setActiveDMPartner(null);
        setFollowingUsers([]);
        setDmBlockedUsers([]);
        setConversations([]);
        setDmMessages([]);
        setShowSplash(false);
        setIsInRoom(false);
        setIsRoomMinimized(false);
        setIsAuthChecking(false);
      }
    });

    return () => {
      isMounted = false;
      unsubscribeFirebase();
    };
  }, []);

  // Live Cloud Firestore Listener on users/{authUid} (frontDP, backDP, name, coins, bio, frames)
  useEffect(() => {
    if (!authUid) return;
    const userDocRef = doc(db, 'users', authUid);
    const unsubUser = onSnapshot(
      userDocRef,
      (snap) => {
        if (!snap.exists()) return;
        const rawDoc = snap.data() as Record<string, unknown>;
        const remoteProf = parseFirestoreUserDoc(rawDoc, authUid);
        setUser((prev) => {
          if (!prev) return prev;
          const syncedDisplayName =
            remoteProf.displayName ||
            remoteProf.name ||
            prev.displayName ||
            prev.name;
          const mergedUser: User = {
            ...prev,
            ...remoteProf,
            id: authUid,
            uid: authUid,
            name: syncedDisplayName,
            displayName: syncedDisplayName,
            avatar: remoteProf.avatar || prev.avatar,
            frontDP:
              remoteProf.frontDP !== undefined
                ? remoteProf.frontDP
                : prev.frontDP || prev.avatar,
            backDP:
              remoteProf.backDP !== undefined
                ? remoteProf.backDP
                : prev.backDP ?? prev.coverPhoto,
            coverPhoto:
              remoteProf.backDP !== undefined
                ? remoteProf.backDP
                : remoteProf.coverPhoto !== undefined
                  ? remoteProf.coverPhoto
                  : prev.coverPhoto,
          };

          if (hasLegacyBase64DpInDoc(rawDoc)) {
            void migrateLegacyBase64UserDpsInFirestore({
              rawDoc,
              currentUser: mergedUser,
              authUid,
              activeRoomId: null,
            }).then((migratedPatch) => {
              if (!migratedPatch) return;
              setUser((latest) =>
                latest ? { ...latest, ...migratedPatch } : latest
              );
            });
          }

          const rawNormCheck = normalizeUserFrames24h({
            uid: authUid,
            ownedFrames: Array.isArray(rawDoc.ownedFrames)
              ? (rawDoc.ownedFrames as unknown[])
              : [],
            equippedFrame: rawDoc.equippedFrame,
          });
          const rawThemeNormCheck = normalizeUserThemes24h({
            uid: authUid,
            ownedThemes: mergedUser.ownedThemes || [],
            equippedTheme: mergedUser.equippedTheme,
          });
          if (rawNormCheck.changed || rawThemeNormCheck.changed) {
            void upsertUserProfileInFirestore(mergedUser, authUid);
            void syncUserDpInRoomsFirestore({
              user: mergedUser,
              authUid,
              activeRoomId: latestActiveRoomRef.current?.id || null,
            });
          }

          return mergedUser;
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${authUid}`);
      }
    );
    return () => unsubUser();
  }, [authUid]);

  // Automatic 24-Hour Store Frame & Theme Expiry Sweep (ensures zero permanent Store items for any user or Admin)
  useEffect(() => {
    if (!authUid) return;
    const sweepExpiredStoreItems = () => {
      const curr = latestUserRef.current;
      if (!curr) return;
      const nowMs = Date.now();
      const norm = normalizeUserFrames24h({
        uid: authUid,
        ownedFrames: curr.ownedFrames || [],
        equippedFrame: curr.equippedFrame,
        nowMs,
      });
      const normThemes = normalizeUserThemes24h({
        uid: authUid,
        ownedThemes: curr.ownedThemes || [],
        equippedTheme: curr.equippedTheme,
        nowMs,
      });

      const currRoom = latestActiveRoomRef.current;
      if (
        currRoom?.roomTheme &&
        !resolveActiveRoomThemeToken(currRoom.roomTheme, nowMs)
      ) {
        setActiveRoom((prev) => (prev ? { ...prev, roomTheme: null } : prev));
        setRooms((prev) =>
          prev.map((r) => (r.id === currRoom.id ? { ...r, roomTheme: null } : r))
        );
        if (isCurrentRoomAdminRef.current) {
          void updateRoomThemeInFirestore({
            roomId: currRoom.id,
            authUid,
            roomThemeToken: null,
          });
        }
      }

      if (!norm.changed && !normThemes.changed) return;

      const updatedUser: User = {
        ...curr,
        ownedFrames: norm.ownedFrames,
        equippedFrame: norm.equippedFrame,
        ownedThemes: normThemes.ownedThemes,
        equippedTheme: normThemes.equippedTheme,
      };
      saveLocalUserThemeState(
        authUid,
        normThemes.equippedTheme,
        normThemes.ownedThemes
      );
      setUser(updatedUser);
      void upsertUserProfileInFirestore(updatedUser, authUid);
      void syncUserDpInRoomsFirestore({
        user: updatedUser,
        authUid,
        activeRoomId: latestActiveRoomRef.current?.id || null,
      });
    };

    const timerId = window.setInterval(sweepExpiredStoreItems, 30_000);
    return () => window.clearInterval(timerId);
  }, [authUid]);
  const [roomTreasureProgress, setRoomTreasureProgress] = useState<Record<string, number>>({
    'room-101': 820,
    'room-102': 340,
  });
  const [lastTreasureWinners, setLastTreasureWinners] = useState<TreasureRewardWinner[] | null>(null);
  const treasureRoundRef = useRef<number>(0);

  // Gifting, Combo Banner & PK Battle State
  const [activeGiftEvent, setActiveGiftEvent] = useState<GiftEvent | null>(null);
  const [giftComboBanner, setGiftComboBanner] = useState<GiftComboBannerData | null>(null);
  const [giftAnimationFor, setGiftAnimationFor] = useState<string | null>(null);
  const [selectedGiftReceiver, setSelectedGiftReceiver] = useState<User | null>(null);
  const [showPKBattleModal, setShowPKBattleModal] = useState<boolean>(false);
  const [activePkBattle, setActivePkBattle] = useState<PkBattleSession | null>(null);
  const [incomingPkRequest, setIncomingPkRequest] = useState<PkBattleSession | null>(null);
  const [outgoingPkRequest, setOutgoingPkRequest] = useState<PkBattleSession | null>(null);
  const [isProcessingIncomingPk, setIsProcessingIncomingPk] = useState<boolean>(false);
  const [pkTimeLeftSec, setPkTimeLeftSec] = useState<number>(0);
  const activePkBattleRef = useRef<PkBattleSession | null>(null);
  const seenPkStatusesRef = useRef<Map<string, string>>(new Map());
  const endedPkIdsRef = useRef<Set<string>>(new Set());
  const giftAnimationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const giftComboTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [throneKing, setThroneKing] = useState<RoomThroneKing>({ name: 'Koi Nahi', total: 0 });
  const roomGifterTotalsRef = useRef<Record<string, { name: string; total: number }>>({});
  const [giftTrainCount, setGiftTrainCount] = useState<number>(0);
  const giftTrainTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [giftJarFill, setGiftJarFill] = useState<number>(0);
  const giftJarFillRef = useRef<number>(0);
  const [luckyWheelSpins, setLuckyWheelSpins] = useState<number>(0);
  const [showLuckyWheelModal, setShowLuckyWheelModal] = useState<boolean>(false);
  const luckyWheelAutoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [activeLiveReaction, setActiveLiveReaction] = useState<LiveReactionPayload | null>(null);
  const liveReactionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const liveReactionSeqRef = useRef<number>(0);
  const [activeStageEffect, setActiveStageEffect] = useState<SpecialStageEffectPayload | null>(null);
  const stageEffectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stageEffectSeqRef = useRef<number>(0);

  const handleTriggerLiveReaction = (emojiId: string) => {
    if (liveReactionTimerRef.current) {
      clearTimeout(liveReactionTimerRef.current);
    }
    liveReactionSeqRef.current += 1;
    const nextId = `rx-${Date.now()}-${liveReactionSeqRef.current}`;
    const candidateIds = Array.from(
      new Set(
        [currentUserId, authUid, currentUser.uid, currentUser.id].filter(
          (v): v is string => Boolean(v && v.trim())
        )
      )
    );
    const payload: LiveReactionPayload = {
      id: nextId,
      userId: candidateIds[0] || currentUser.id,
      altUserIds: candidateIds,
      emojiId,
      user: currentUser,
      timestamp: Date.now(),
    };
    setActiveLiveReaction(payload);
    liveReactionTimerRef.current = setTimeout(() => {
      setActiveLiveReaction((prev) => (prev?.id === nextId ? null : prev));
    }, 2400);
  };

  const handleTriggerStageEffect = (effectType: SpecialStageEffectType) => {
    if (stageEffectTimerRef.current) {
      clearTimeout(stageEffectTimerRef.current);
    }
    stageEffectSeqRef.current += 1;
    const nextId = `fx-${Date.now()}-${stageEffectSeqRef.current}`;
    const payload: SpecialStageEffectPayload = {
      id: nextId,
      type: effectType,
      senderName: currentUser.displayName || currentUser.name,
      triggeredAt: Date.now(),
    };
    setActiveStageEffect(payload);
    stageEffectTimerRef.current = setTimeout(() => {
      setActiveStageEffect((prev) => (prev?.id === nextId ? null : prev));
    }, 3100);
  };

  useEffect(() => {
    activePkBattleRef.current = activePkBattle;
  }, [activePkBattle]);

  useEffect(() => {
    if (!activePkBattle || activePkBattle.status !== 'active' || activePkBattle.endsAtMs <= 0) {
      setPkTimeLeftSec(0);
      return;
    }

    const syncCountdown = () => {
      const nowMs = Date.now();
      const remaining = Math.max(0, Math.ceil((activePkBattle.endsAtMs - nowMs) / 1000));
      setPkTimeLeftSec(remaining);

      if (nowMs >= activePkBattle.endsAtMs && !endedPkIdsRef.current.has(activePkBattle.id)) {
        endedPkIdsRef.current.add(activePkBattle.id);
        const currentRoomId = latestActiveRoomRef.current?.id;
        const isChallengerSide = activePkBattle.challengerRoomId === currentRoomId;
        const myScore = isChallengerSide
          ? activePkBattle.challengerScore
          : activePkBattle.targetScore;
        const otherScore = isChallengerSide
          ? activePkBattle.targetScore
          : activePkBattle.challengerScore;
        const otherRoomName = isChallengerSide
          ? activePkBattle.targetRoomName
          : activePkBattle.challengerRoomName;

        if (myScore > otherScore) {
          playSound('win');
          showRoomToast(`🏆 PK Battle Won against ${otherRoomName}! (${myScore} - ${otherScore})`, 3600);
        } else if (otherScore > myScore) {
          showRoomToast(`PK Battle Ended · ${otherRoomName} Won (${otherScore} - ${myScore})`, 3600);
        } else {
          showRoomToast(`PK Battle Ended in a Draw! (${myScore} - ${otherScore})`, 3200);
        }

        if (isCurrentRoomAdminRef.current) {
          void endPkBattleInFirestore(activePkBattle.id);
        } else {
          setTimeout(() => {
            void endPkBattleInFirestore(activePkBattle.id);
          }, 2600);
        }
      }
    };

    syncCountdown();
    const pkInterval = setInterval(syncCountdown, 1000);
    return () => clearInterval(pkInterval);
  }, [activePkBattle]);

  const triggerGiftComboBanner = (params: {
    eventId: string;
    sender: User;
    receiverName: string;
    giftIcon: string;
    giftName: string;
    addedCount: number;
    costPerUnit: number;
  }) => {
    const senderKey = params.sender.uid || params.sender.id || params.sender.displayName || params.sender.name;
    const comboKey = `${senderKey}::${params.receiverName}::${params.giftIcon}`;
    if (giftComboTimerRef.current) {
      clearTimeout(giftComboTimerRef.current);
    }
    setGiftComboBanner((prev) => {
      const nextComboCount =
        prev && prev.comboKey === comboKey
          ? prev.comboCount + params.addedCount
          : params.addedCount;
      return {
        comboKey,
        eventId: params.eventId,
        sender: params.sender,
        receiverName: params.receiverName,
        giftIcon: params.giftIcon,
        giftName: params.giftName,
        comboCount: nextComboCount,
        costPerUnit: params.costPerUnit,
      };
    });
    giftComboTimerRef.current = setTimeout(() => {
      setGiftComboBanner(null);
      giftComboTimerRef.current = null;
    }, 3800);
  };
  const activeJoinedRoomRef = useRef<string | null>(null);
  const adminClaimingSeatRef = useRef<{
    roomId: string;
    seatId: number;
    untilMs: number;
  } | null>(null);
  const adminIntentionallyLeftSeatRef = useRef<boolean>(false);
  const lastAdminAutoClaimAtMsRef = useRef<number>(0);
  const livePresenceUsersRef = useRef<User[]>([]);
  const livePresenceLoadedRef = useRef<boolean>(false);
  const liveSubSeatsRef = useRef<Map<number, HydratedRoomSeat>>(new Map());
  const liveDocSeatsRef = useRef<Seat[]>([]);
  const latestUserRef = useRef<User | null>(null);
  const latestActiveRoomRef = useRef<Chatroom | null>(null);
  const myActiveSeatRef = useRef<Seat | null>(null);
  const isCurrentRoomAdminRef = useRef<boolean>(false);
  const approvedSeatedInSessionRef = useRef<boolean>(false);
  const requestedSeatInSessionAtMsRef = useRef<number>(0);
  const roomEnteredAtMsRef = useRef<number>(0);
  const roomEnteredServerEstMsRef = useRef<number>(0);
  const effectiveIsMutedRef = useRef<boolean>(false);
  const lastSeenGiftEventIdRef = useRef<string | null>(null);
  const triggeredGiftIdsRef = useRef<Set<string>>(new Set());
  const giftSeqRef = useRef<number>(0);
  const sentMessageSeqRef = useRef<number>(0);
  const lastSentMessageGuardRef = useRef<{ sig: string; atMs: number }>({
    sig: '',
    atMs: 0,
  });
  const giftSendInFlightRef = useRef<boolean>(false);
  const lastSentGiftGuardRef = useRef<{ sig: string; atMs: number }>({
    sig: '',
    atMs: 0,
  });
  const sessionSentMessagesRef = useRef<
    Map<string, { roomId: string; seq: number; createdAtMs: number; msg: Message }>
  >(new Map());
  const frozenRoomMessagesRef = useRef<
    Map<string, { roomId: string; createdAtMs: number; msg: Message }>
  >(new Map());
  const stableMsgOrderRef = useRef<
    Map<string, { roomId: string; orderMs: number }>
  >(new Map());
  const deletedExpiredMsgIdsRef = useRef<Set<string>>(new Set());
  const serverCreatedMsgIdsRef = useRef<Set<string>>(new Set());
  const handledUrlInviteRef = useRef<boolean>(false);
  const [messages, setMessages] = useState<Message[]>([]);

  const normalizeRoomMessageBaseId = (id: string): string =>
    id.replace(/-r[12]$/, '');

  const buildImmutableRoomMessageUser = (sender: User, fallbackUid?: string | null): User => {
    const resolvedUid = sanitizeFirestoreId(
      fallbackUid || sender.uid || sender.id || 'user',
      'user'
    );
    const pub = toPublicRoomUser(sender, resolvedUid);
    return {
      ...sender,
      id: pub.id,
      uid: pub.uid,
      numericId: pub.numericId,
      name: pub.name,
      displayName: pub.name,
      avatar: pub.avatar,
      frontDP: pub.avatar,
      level: pub.level,
      role: pub.role,
      coins: pub.coins,
      equippedFrame: pub.equippedFrame || undefined,
      equippedBubble: pub.equippedBubble || undefined,
    };
  };

  const getNextMonotonicMsgOrderMs = (
    roomId: string,
    baseMsgId: string,
    candidateMs: number
  ): number => {
    const existing = stableMsgOrderRef.current.get(baseMsgId);
    if (existing && existing.roomId === roomId) {
      return existing.orderMs;
    }
    let roomMaxMs = 0;
    for (const entry of stableMsgOrderRef.current.values()) {
      if (entry.roomId === roomId && entry.orderMs > roomMaxMs) {
        roomMaxMs = entry.orderMs;
      }
    }
    const resolvedOrderMs = Math.max(candidateMs, roomMaxMs + 1);
    stableMsgOrderRef.current.set(baseMsgId, {
      roomId,
      orderMs: resolvedOrderMs,
    });
    return resolvedOrderMs;
  };

  const recordSessionRoomMessage = (roomId: string, msg: Message) => {
    const baseMsgId = normalizeRoomMessageBaseId(msg.id);
    const createdAtMs =
      typeof msg.createdAtMs === 'number' && Number.isFinite(msg.createdAtMs) && msg.createdAtMs > 0
        ? msg.createdAtMs
        : Date.now();
    const immutableMsg: Message =
      msg.user && msg.user.id !== 'sys' && !baseMsgId.startsWith('system-center')
        ? {
            ...msg,
            createdAtMs,
            user: buildImmutableRoomMessageUser(msg.user, msg.user.uid || msg.user.id),
          }
        : {
            ...msg,
            createdAtMs,
          };

    sentMessageSeqRef.current += 1;
    getNextMonotonicMsgOrderMs(roomId, baseMsgId, createdAtMs);
    if (!baseMsgId.startsWith('entry-')) {
      frozenRoomMessagesRef.current.set(baseMsgId, {
        roomId,
        createdAtMs,
        msg: immutableMsg,
      });
    }
    sessionSentMessagesRef.current.set(baseMsgId, {
      roomId,
      seq: sentMessageSeqRef.current,
      createdAtMs,
      msg: immutableMsg,
    });
    // Cap tracked pending/local session entries safely
    if (sessionSentMessagesRef.current.size > 400) {
      const oldestKey = sessionSentMessagesRef.current.keys().next().value;
      if (oldestKey) {
        sessionSentMessagesRef.current.delete(oldestKey);
      }
    }
    setMessages((prev) => {
      if (
        prev.some(
          (existing) => normalizeRoomMessageBaseId(existing.id) === baseMsgId
        )
      ) {
        return prev;
      }
      return [...prev, immutableMsg];
    });
  };

  const markSessionRoomMessageSent = (roomId: string, msgId: string) => {
    const baseMsgId = normalizeRoomMessageBaseId(msgId);
    const frozen = frozenRoomMessagesRef.current.get(baseMsgId);
    if (frozen && frozen.roomId === roomId && frozen.msg.isSending) {
      frozenRoomMessagesRef.current.set(baseMsgId, {
        ...frozen,
        msg: { ...frozen.msg, isSending: false },
      });
    }
    const sess = sessionSentMessagesRef.current.get(baseMsgId);
    if (sess && sess.roomId === roomId && sess.msg.isSending) {
      sessionSentMessagesRef.current.set(baseMsgId, {
        ...sess,
        msg: { ...sess.msg, isSending: false },
      });
    }
    if (activeJoinedRoomRef.current === roomId) {
      setMessages((prev) =>
        prev.map((existing) =>
          existing.id === msgId || normalizeRoomMessageBaseId(existing.id) === baseMsgId
            ? existing.isSending
              ? { ...existing, isSending: false }
              : existing
            : existing
        )
      );
    }
  };

  const removeSessionRoomMessage = (msgId: string) => {
    const baseMsgId = normalizeRoomMessageBaseId(msgId);
    sessionSentMessagesRef.current.delete(msgId);
    sessionSentMessagesRef.current.delete(baseMsgId);
    frozenRoomMessagesRef.current.delete(msgId);
    frozenRoomMessagesRef.current.delete(baseMsgId);
    stableMsgOrderRef.current.delete(msgId);
    stableMsgOrderRef.current.delete(baseMsgId);
    setMessages((prev) =>
      prev.filter(
        (existing) =>
          existing.id !== msgId &&
          normalizeRoomMessageBaseId(existing.id) !== baseMsgId
      )
    );
  };

  const clearSessionMessagesForRoom = (roomId?: string | null) => {
    if (!roomId) {
      sessionSentMessagesRef.current.clear();
      frozenRoomMessagesRef.current.clear();
      stableMsgOrderRef.current.clear();
      deletedExpiredMsgIdsRef.current.clear();
      serverCreatedMsgIdsRef.current.clear();
      return;
    }
    for (const [id, entry] of sessionSentMessagesRef.current.entries()) {
      if (entry.roomId === roomId) {
        sessionSentMessagesRef.current.delete(id);
      }
    }
    for (const [id, entry] of frozenRoomMessagesRef.current.entries()) {
      if (entry.roomId === roomId) {
        frozenRoomMessagesRef.current.delete(id);
      }
    }
    for (const [id, entry] of stableMsgOrderRef.current.entries()) {
      if (entry.roomId === roomId) {
        stableMsgOrderRef.current.delete(id);
      }
    }
  };

  // DM & Following State (100% real Firestore users, no mock seed contacts)
  const [conversations, setConversations] = useState<DMConversation[]>([]);
  const [followingUsers, setFollowingUsers] = useState<User[]>([]);
  const [dmBlockedUsers, setDmBlockedUsers] = useState<User[]>([]);
  const dmBlockedIdsRef = useRef<Set<string>>(new Set());
  const dmBlockedIdSet = useMemo(() => {
    const next = new Set<string>();
    for (const u of dmBlockedUsers) {
      if (u.uid) next.add(u.uid);
      if (u.id) next.add(u.id);
    }
    return next;
  }, [dmBlockedUsers]);
  dmBlockedIdsRef.current = dmBlockedIdSet;
  const [activeDMPartner, setActiveDMPartner] = useState<User | null>(null);
  const [dmMessages, setDmMessages] = useState<DirectMessage[]>([]);
  const dmMessagesRef = useRef<DirectMessage[]>([]);
  dmMessagesRef.current = dmMessages;
  const locallyMarkedReadDmIdsRef = useRef<Set<string>>(new Set());
  const [roomJoinToast, setRoomJoinToast] = useState<string | null>(null);
  const roomJoinToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showRoomToast = (message: string, durationMs = 2400) => {
    if (roomJoinToastTimerRef.current) {
      clearTimeout(roomJoinToastTimerRef.current);
    }
    setRoomJoinToast(message);
    roomJoinToastTimerRef.current = setTimeout(() => {
      setRoomJoinToast(null);
      roomJoinToastTimerRef.current = null;
    }, durationMs);
  };

  // Server-verified Daily Login Reward check once per authenticated session
  const dailyRewardCheckedUidRef = useRef<string | null>(null);
  useEffect(() => {
    if (!authUid) {
      dailyRewardCheckedUidRef.current = null;
      return;
    }
    if (dailyRewardCheckedUidRef.current === authUid) return;
    dailyRewardCheckedUidRef.current = authUid;

    let cancelled = false;
    void getDailyRewardServerStatusInFirestore(authUid)
      .then((status) => {
        if (cancelled) return;
        setUser((prev) => {
          if (!prev || prev.uid !== authUid) return prev;
          return {
            ...prev,
            ...(status.hasServerProfile ? { coins: status.coins } : {}),
            loginStreak: status.claimStreakDay,
            ...(status.alreadyClaimed ? { lastLoginDate: status.serverTodayKey } : {}),
          };
        });
        if (status.alreadyClaimed) {
          showRoomToast('Aaj ka reward le liya hai, kal aana');
        } else {
          setShowDailyLoginModal(true);
        }
      })
      .catch(() => {
        // Ignore transient offline errors; user can still open Daily Reward manually
      });

    return () => {
      cancelled = true;
    };
  }, [authUid]);

  // Live DM Blocklist Listener (/users/{authUid}/blockedUsers)
  useEffect(() => {
    if (!authUid) {
      setDmBlockedUsers([]);
      return;
    }
    const unsub = subscribeToUserDmBlockedListInFirestore(authUid, (blockedList) => {
      setDmBlockedUsers(blockedList);
    });
    return () => {
      unsub();
    };
  }, [authUid]);

  useEffect(() => {
    setConversations((prev) =>
      prev.map((c) => {
        const key = c.partnerUser.uid || c.partnerUser.id;
        if (key && dmBlockedIdSet.has(key) && c.unreadCount > 0) {
          return { ...c, unreadCount: 0 };
        }
        return c;
      })
    );
  }, [dmBlockedIdSet]);

  // Live 1-to-1 Direct Messages Listener (syncs sent & received DMs + room invite links in real time)
  useEffect(() => {
    if (!authUid) {
      locallyMarkedReadDmIdsRef.current.clear();
      return;
    }

    type ParsedDmRecord = {
      dm: DirectMessage;
      senderUser: User;
      receiverUser: User;
    };

    const sentMap = new Map<string, ParsedDmRecord>();
    const receivedMap = new Map<string, ParsedDmRecord>();

    const rebuildDmState = () => {
      const mergedMap = new Map<string, ParsedDmRecord>();
      sentMap.forEach((val, key) => mergedMap.set(key, val));
      receivedMap.forEach((val, key) => mergedMap.set(key, val));

      const sortedRecords: ParsedDmRecord[] = Array.from(mergedMap.values())
        .map((rec) => {
          const isLocallyRead =
            Boolean(rec.dm.isRead) ||
            locallyMarkedReadDmIdsRef.current.has(rec.dm.id) ||
            Boolean(
              rec.dm.firestoreDocId &&
                locallyMarkedReadDmIdsRef.current.has(rec.dm.firestoreDocId)
            );
          if (isLocallyRead === rec.dm.isRead) return rec;
          return {
            ...rec,
            dm: {
              ...rec.dm,
              isRead: true,
            },
          };
        })
        .sort((a, b) => a.dm.timestamp - b.dm.timestamp);

      setDmMessages(sortedRecords.map((rec) => rec.dm));

      const latestByPartner = new Map<
        string,
        {
          partner: User;
          lastMsg: string;
          lastTs: number;
          lastIsMine: boolean;
          lastIsRead: boolean;
          unread: number;
        }
      >();

      for (const rec of sortedRecords) {
        const isOutgoing: boolean = rec.dm.senderId === authUid;
        const partnerUserObj: User = isOutgoing ? rec.receiverUser : rec.senderUser;
        const partnerKey: string = partnerUserObj.uid || partnerUserObj.id;
        if (!partnerKey || partnerKey === authUid || isMockSeedUserId(partnerKey)) {
          continue;
        }

        const prevConv = latestByPartner.get(partnerKey);
        const isPartnerBlocked = dmBlockedIdsRef.current.has(partnerKey);
        const unreadInc = !isOutgoing && !rec.dm.isRead && !isPartnerBlocked ? 1 : 0;
        const previewText =
          rec.dm.type === 'gif'
            ? rec.dm.message === '🎞️ GIF' || rec.dm.message.startsWith('🎞️ ')
              ? rec.dm.message
              : `🎞️ ${rec.dm.message}`
            : rec.dm.type === 'photo' || rec.dm.imageUrl
              ? rec.dm.message === '📷 Photo' || rec.dm.message.startsWith('📷 ')
                ? rec.dm.message
                : `📷 ${rec.dm.message}`
              : (rec.dm.type === 'gift' || rec.dm.giftData) && rec.dm.giftData
                ? `🎁 Sent ${rec.dm.giftData.giftName} x${rec.dm.giftData.count}`
                : rec.dm.message;
        latestByPartner.set(partnerKey, {
          partner: partnerUserObj,
          lastMsg: previewText,
          lastTs: rec.dm.timestamp,
          lastIsMine: isOutgoing,
          lastIsRead: Boolean(rec.dm.isRead),
          unread: (prevConv?.unread || 0) + unreadInc,
        });
      }

      const orderedConversations: DMConversation[] = Array.from(
        latestByPartner.values()
      )
        .sort((a, b) => b.lastTs - a.lastTs)
        .map((info) => ({
          partnerUser: info.partner,
          lastMessage: info.lastMsg,
          lastMessageTime: new Date(info.lastTs).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
          lastMessageTimestamp: info.lastTs,
          lastMessageIsMine: info.lastIsMine,
          lastMessageIsRead: info.lastIsRead,
          unreadCount: info.unread,
        }));

      setConversations(orderedConversations);
    };

    const sentQuery = query(
      collection(db, 'directMessages'),
      where('senderUid', '==', authUid)
    );
    const receivedQuery = query(
      collection(db, 'directMessages'),
      where('receiverUid', '==', authUid)
    );

    const unsubSent = onSnapshot(
      sentQuery,
      (snap) => {
        sentMap.clear();
        for (const docSnap of snap.docs) {
          const parsed = parseFirestoreDirectMessageDoc(
            docSnap.data() as Record<string, unknown>,
            docSnap.id
          );
          if (parsed) sentMap.set(parsed.dm.id, parsed);
        }
        rebuildDmState();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'directMessages');
      }
    );

    const unsubReceived = onSnapshot(
      receivedQuery,
      (snap) => {
        receivedMap.clear();
        for (const docSnap of snap.docs) {
          const parsed = parseFirestoreDirectMessageDoc(
            docSnap.data() as Record<string, unknown>,
            docSnap.id
          );
          if (parsed) receivedMap.set(parsed.dm.id, parsed);
        }
        rebuildDmState();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'directMessages');
      }
    );

    return () => {
      unsubSent();
      unsubReceived();
    };
  }, [authUid]);

  // 1. Live Public Rooms List Listener (DiscoverPage real-time seat/online sync)
  useEffect(() => {
    if (!authUid) return;
    const roomsQuery = query(collection(db, 'rooms'), where('visibility', '==', 'public'));
    const unsub = onSnapshot(
      roomsQuery,
      (snapshot) => {
        if (snapshot.empty) return;
        const liveRooms: Chatroom[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          const cleanedSeats = normalizeSeatsFromFirestore(d.seats).map((s): Seat => {
            const occId = s.user?.uid || s.userId || s.user?.id || '';
            if (s.status === 'occupied' && isMockSeedUserId(occId)) {
              return {
                id: s.id,
                status: 'empty',
                userId: null,
                numericId: null,
                user: null,
                isSpeaking: false,
                isMuted: false,
                isLocked: false,
              };
            }
            return s;
          });
          return {
            ...(d as Partial<Chatroom>),
            id: docSnap.id,
            name: (d.name as string) || 'Live Room',
            category: (d.category as string) || 'Lounge',
            seats: cleanedSeats,
          } as Chatroom;
        });
        liveRooms.sort((a, b) => {
          if (a.id === 'room-101') return -1;
          if (b.id === 'room-101') return 1;
          if (a.id === 'room-102') return -1;
          if (b.id === 'room-102') return 1;
          return 0;
        });
        setRooms(liveRooms);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'rooms');
      }
    );
    return () => unsub();
  }, [authUid]);

  // 2. Active Room Real-Time Listener (onSnapshot on doc(db, "rooms", roomId) + seats + presence + messages)
  const liveSubscribedRoomId =
    (isInRoom || isRoomMinimized) && activeRoom?.id ? activeRoom.id : null;

  const verifiedSessionFbUser =
    authUid &&
    interactiveSessionUidRef.current === authUid &&
    auth.currentUser?.uid === authUid
      ? auth.currentUser
      : null;
  const currentUserId =
    verifiedSessionFbUser?.uid || authUid || user?.uid || user?.id || ''; // jo app chala raha hai
  const roomData = activeRoom;
  const isPrivateRoom = isPrivateCoupleRoom(roomData);
  const {
    isScreenCleared: isPrivateScreenCleared,
    restoreScreen: restorePrivateScreen,
  } = useScreenshotGuard(
    Boolean(isInRoom && activeRoom && isPrivateRoom && !isRoomMinimized && activePage === 'stage')
  );
  // Room ka data se Admin ka ID nikal + Check: Kya Admin abhi kisi bhi sit pe hai?
  const {
    adminId,
    isRoomLocked,
  } = getRoomLockState(roomData);

  useEffect(() => {
    if (!isPrivateRoom) return;
    setShowGiftMenu(false);
    setShowPKBattleModal(false);
    setSelectedGiftReceiver(null);
    setActiveGiftEvent(null);
    setGiftComboBanner(null);
    setGiftAnimationFor(null);
    setLastTreasureWinners(null);
    setShowLuckyWheelModal(false);
    setGiftTrainCount(0);
    if (luckyWheelAutoTimerRef.current) {
      clearTimeout(luckyWheelAutoTimerRef.current);
      luckyWheelAutoTimerRef.current = null;
    }
  }, [isPrivateRoom]);
  const matchingFbUser =
    authUid && auth.currentUser?.uid === authUid
      ? auth.currentUser
      : verifiedSessionFbUser;
  const isCurrentUserPrimaryAdmin = Boolean(
    authUid &&
      user &&
      (authUid === 'Clk11cT9GfYHFpJflA7adElb1k23' ||
        isPrimaryAdminIdentity(
          user.email || user.googleEmail || matchingFbUser?.email,
          matchingFbUser?.providerData
        ))
  );
  const isCurrentUserOfficialOwner = Boolean(
    isCurrentUserPrimaryAdmin || isAppOfficialUser(user)
  );

  // Live Coin Purchase Request Subscriptions (Buyer + Owner APP_OFFICIAL)
  useEffect(() => {
    if (!authUid) {
      setMyCoinRequests([]);
      seenMyCoinReqStatusRef.current.clear();
      isMyCoinReqInitialSnapRef.current = true;
      return;
    }

    isMyCoinReqInitialSnapRef.current = true;
    seenMyCoinReqStatusRef.current.clear();

    const unsub = subscribeToMyCoinRequestsInFirestore(authUid, (reqs) => {
      setMyCoinRequests(reqs);

      if (isMyCoinReqInitialSnapRef.current) {
        isMyCoinReqInitialSnapRef.current = false;
        reqs.forEach((r) => seenMyCoinReqStatusRef.current.set(r.id, r.status));
        return;
      }

      for (const req of reqs) {
        const prevStatus = seenMyCoinReqStatusRef.current.get(req.id);
        seenMyCoinReqStatusRef.current.set(req.id, req.status);
        if (prevStatus === 'PENDING' && req.status === 'APPROVED') {
          playSound('win');
          showRoomToast(`✅ ${req.coins} Coins Approved! Wallet me add ho gaye!`, 3500);
        } else if (prevStatus === 'PENDING' && req.status === 'REJECTED') {
          playSound('click');
          setRejectedCoinAlert(req);
          showRoomToast(`❌ ${req.coins} Coins request reject ho gaya`, 3500);
        }
      }
    });

    return () => {
      unsub();
    };
  }, [authUid]);

  useEffect(() => {
    if (!authUid || !isCurrentUserOfficialOwner || !user) {
      setOwnerPendingCoinRequests([]);
      seenOwnerPendingCoinReqIdsRef.current.clear();
      isOwnerCoinReqInitialSnapRef.current = true;
      return;
    }

    isOwnerCoinReqInitialSnapRef.current = true;
    seenOwnerPendingCoinReqIdsRef.current.clear();

    const unsub = subscribeToPendingCoinRequestsForOwnerInFirestore(user, (reqs) => {
      setOwnerPendingCoinRequests(reqs);

      if (isOwnerCoinReqInitialSnapRef.current) {
        isOwnerCoinReqInitialSnapRef.current = false;
        reqs.forEach((r) => seenOwnerPendingCoinReqIdsRef.current.add(r.id));
        return;
      }

      const newlyArrived = reqs.filter(
        (r) => !seenOwnerPendingCoinReqIdsRef.current.has(r.id)
      );
      reqs.forEach((r) => seenOwnerPendingCoinReqIdsRef.current.add(r.id));

      if (newlyArrived.length > 0) {
        const latestReq = newlyArrived[0];
        playSound('click');
        showRoomToast(
          `Naya Purchase Request Aaya Hai! (${latestReq.coins} Coins - ${latestReq.userName})`,
          3800
        );
      }
    });

    return () => {
      unsub();
    };
  }, [authUid, isCurrentUserOfficialOwner]);
  const isCurrentRoomAdmin = isUserRoomOwner(
    activeRoom,
    {
      id: user?.id,
      uid: currentUserId,
      authUid: auth.currentUser?.uid || authUid,
    },
    isCurrentUserPrimaryAdmin
  );
  const isCurrentRoomConfiguredAdmin = Boolean(
    user?.role === 'admin' ||
      (activeRoom &&
        ((currentUserId &&
          ((Array.isArray(activeRoom.admins) && activeRoom.admins.includes(currentUserId)) ||
            (Array.isArray(activeRoom.adminIds) && activeRoom.adminIds.includes(currentUserId)))) ||
          (authUid &&
            ((Array.isArray(activeRoom.admins) && activeRoom.admins.includes(authUid)) ||
              (Array.isArray(activeRoom.adminIds) && activeRoom.adminIds.includes(authUid))))))
  );
  const isCurrentUserCoHost = Boolean(
    !isCurrentRoomAdmin &&
      currentUserId &&
      roomCoHosts.some(
        (c) => c.uid === currentUserId || (authUid && c.uid === authUid)
      )
  );
  const canModerateRoom = Boolean(
    isCurrentRoomAdmin || isCurrentRoomConfiguredAdmin || isCurrentUserCoHost
  );

  useEffect(() => {
    if (!canModerateRoom) {
      setShowSeatRequestsModal(false);
    }
  }, [canModerateRoom]);

  const currentUserIdentityId = currentUserId;
  const myActiveSeat: Seat | null =
    activeRoom?.seats.find(
      (s) =>
        s.status === 'occupied' &&
        ((currentUserIdentityId &&
          (s.user?.id === currentUserIdentityId ||
            s.userId === currentUserIdentityId ||
            s.user?.uid === currentUserIdentityId)) ||
          (authUid && (s.user?.uid === authUid || s.userId === authUid)))
    ) || null;
  const effectiveIsSeated = Boolean(liveSubscribedRoomId && myActiveSeat);
  const effectiveIsMuted = myActiveSeat ? Boolean(myActiveSeat.isMuted) : isMuted;

  useEffect(() => {
    if (!myActiveSeat && !isCurrentRoomAdmin) {
      approvedSeatedInSessionRef.current = false;
    }
  }, [myActiveSeat, isCurrentRoomAdmin]);

  const activeSeatRequests = seatRequests.filter((req) => {
    const alreadySeatedAnywhere = activeRoom?.seats.some(
      (s) =>
        s.status === 'occupied' &&
        (s.userId === req.requesterUid ||
          s.user?.uid === req.requesterUid ||
          s.user?.id === req.requesterUid)
    );
    return !alreadySeatedAnywhere;
  });

  const myPendingSeatRequest = myActiveSeat
    ? null
    : activeSeatRequests.find(
        (r) =>
          (authUid && r.requesterUid === authUid) ||
          (currentUserIdentityId && r.requesterUid === currentUserIdentityId)
      ) || null;

  latestUserRef.current = user;
  latestActiveRoomRef.current = activeRoom;
  myActiveSeatRef.current = myActiveSeat;
  isCurrentRoomAdminRef.current = isCurrentRoomAdmin;
  effectiveIsMutedRef.current = effectiveIsMuted;

  const handleAutoAdvanceOrStopSongRef = useRef<() => void>(() => {});

  const dmContactsList = useMemo(
    () => conversations.map((c) => c.partnerUser),
    [conversations]
  );

  const eligibleGiftRecipients = useMemo(
    () => getEligibleGiftRecipients(activeRoom, user, currentUserId),
    [activeRoom, user, currentUserId]
  );

  const {
    isSpeakerMuted,
    toggleSpeakerMuted,
    needsAudioUnlock,
    unlockRoomAudio,
    requestLiveMicStream,
    playSong,
    stopSong,
    pauseSong,
    resumeSong,
    seekSong,
    getSongCurrentTimeSec,
    songCurrentTimeSec,
    songDurationSec,
    liveSpeakingUserIds,
    remoteMusicState,
  } = useRoomAudioEngine({
    roomId: liveSubscribedRoomId,
    authUid,
    isSeated: effectiveIsSeated,
    isMuted: effectiveIsMuted,
    seats: activeRoom?.seats || EMPTY_SEATS,
    onlineUsers: activeRoom?.onlineUsers || EMPTY_USERS,
    bgmAudioRef,
    isLocalBgmPlaying: isBgmPlaying,
    musicVolume,
    isMusicLoop,
    onMicPermissionGranted: () => {
      setHasMicPermission(true);
      localStorage.setItem('nugget_mic_permission', 'true');
    },
    onMicPermissionRevoked: () => {
      setHasMicPermission(false);
      localStorage.removeItem('nugget_mic_permission');
      setIsMuted(true);
      if (authUid && liveSubscribedRoomId && myActiveSeat) {
        void setSeatMutedInFirestore(liveSubscribedRoomId, myActiveSeat.id, authUid, true);
      }
    },
    onLocalSongNaturallyEnded: () => {
      handleAutoAdvanceOrStopSongRef.current();
    },
  });

  const effectiveSongTimeSec = isBgmPlaying ? songCurrentTimeSec : musicCurrentTime;
  const effectiveSongDurationSec = songDurationSec > 0 ? songDurationSec : musicDuration;

  const syncMusicToActiveRoom = (
    track: LocalMusicTrack | null,
    playing: boolean,
    overrides?: { positionSec?: number; volume?: number; isLoop?: boolean }
  ) => {
    if (!authUid || !liveSubscribedRoomId || !user) return;
    if (!track) {
      void stopRoomMusicIfOwnerInFirestore(liveSubscribedRoomId, authUid);
      return;
    }
    const pos =
      overrides?.positionSec !== undefined
        ? overrides.positionSec
        : getSongCurrentTimeSec();
    void upsertRoomMusicStateInFirestore({
      roomId: liveSubscribedRoomId,
      authUid,
      djName: user.displayName || 'Room DJ',
      trackId: track.id,
      title: track.title,
      artist: track.artist,
      isPlaying: playing,
      isLoop: overrides?.isLoop !== undefined ? overrides.isLoop : isMusicLoop,
      volume: overrides?.volume !== undefined ? overrides.volume : musicVolume,
      positionSec: pos,
    });
  };

  // Stop & unpublish ONLY musicTrack while leaving micTrack active
  const stopMusicTrackCompletely = (syncFirestore = true) => {
    stopSong();
    setIsBgmPlaying(false);
    setMusicCurrentTime(0);
    if (syncFirestore) {
      syncMusicToActiveRoom(null, false);
    }
  };

  // Gaana dabate hi: ExoPlayer / stream turant bajaye, poori list wait na kare
  const playMusicTrack = (track: LocalMusicTrack) => {
    void unlockRoomAudio();
    setCurrentTrackId(track.id);
    setMusicCurrentTime(0);
    setMusicDuration(track.durationMs > 0 ? track.durationMs / 1000 : 0);
    setIsBgmPlaying(true);
    void playSong(track, { loop: isMusicLoop }).then(({ ok, durationSec }) => {
      if (ok) {
        if (durationSec > 0) {
          setMusicDuration(durationSec);
        }
        setIsBgmPlaying(true);
        syncMusicToActiveRoom(track, true, { positionSec: 0 });
      } else {
        setIsBgmPlaying(false);
      }
    });
  };

  const handleTogglePlayPauseMusic = () => {
    void unlockRoomAudio();

    // If another DJ is currently broadcasting music in the room and we aren't playing locally, open Music Modal
    if (
      !isBgmPlaying &&
      remoteMusicState?.isPlaying &&
      remoteMusicState.djUid &&
      remoteMusicState.djUid !== authUid
    ) {
      const djUid = remoteMusicState.djUid;
      const isDjPresent =
        (activeRoom?.seats || []).some(
          (s) =>
            s.status === 'occupied' &&
            (s.userId === djUid || s.user?.uid === djUid || s.user?.id === djUid)
        ) ||
        (activeRoom?.onlineUsers || []).some((u) => u.uid === djUid || u.id === djUid);
      if (isDjPresent) {
        setShowMusicModal(true);
        return;
      }
    }

    const activeTrack =
      musicPlaylist.find((t) => t.id === currentTrackId) || musicPlaylist[0] || null;

    if (!activeTrack) {
      setShowMusicModal(true);
      return;
    }

    if (currentTrackId !== activeTrack.id) {
      playMusicTrack(activeTrack);
      return;
    }

    if (isBgmPlaying) {
      const pausedPos = pauseSong();
      setMusicCurrentTime(pausedPos);
      setIsBgmPlaying(false);
      syncMusicToActiveRoom(activeTrack, false, { positionSec: pausedPos });
    } else {
      const resumed = resumeSong();
      if (resumed) {
        const pos = getSongCurrentTimeSec();
        setIsBgmPlaying(true);
        syncMusicToActiveRoom(activeTrack, true, { positionSec: pos });
      } else {
        playMusicTrack(activeTrack);
      }
    }
  };

  const handleStepMusicTrack = (direction: -1 | 1) => {
    if (musicPlaylist.length === 0) return;
    const idx = musicPlaylist.findIndex((t) => t.id === currentTrackId);
    const nextIdx =
      idx < 0 ? 0 : (idx + direction + musicPlaylist.length) % musicPlaylist.length;
    playMusicTrack(musicPlaylist[nextIdx]);
  };

  handleAutoAdvanceOrStopSongRef.current = () => {
    if (!isMusicLoop) {
      if (musicPlaylist.length > 1) {
        handleStepMusicTrack(1);
      } else {
        stopMusicTrackCompletely(true);
      }
    }
  };

  const validRemoteMusicState = useMemo(() => {
    if (!remoteMusicState?.isPlaying || !remoteMusicState.djUid) return null;
    if (authUid && remoteMusicState.djUid === authUid) {
      // If local device is not actively playing a song, own Firestore playing=true is stale from a previous session
      return isBgmPlaying ? remoteMusicState : null;
    }
    const djUid = remoteMusicState.djUid;
    const isDjSeatedInRoom = (activeRoom?.seats || []).some(
      (s) =>
        s.status === 'occupied' &&
        (s.userId === djUid || s.user?.uid === djUid || s.user?.id === djUid)
    );
    const isDjOnlineInRoom = (activeRoom?.onlineUsers || []).some(
      (u) => u.uid === djUid || u.id === djUid
    );
    return isDjSeatedInRoom || isDjOnlineInRoom ? remoteMusicState : null;
  }, [remoteMusicState, authUid, isBgmPlaying, activeRoom?.seats, activeRoom?.onlineUsers]);

  // Automatically clear stale own DJ playing flag left behind in Firestore after reload/disconnect
  useEffect(() => {
    if (
      !isBgmPlaying &&
      authUid &&
      liveSubscribedRoomId &&
      remoteMusicState?.isPlaying &&
      remoteMusicState.djUid === authUid
    ) {
      void stopRoomMusicIfOwnerInFirestore(liveSubscribedRoomId, authUid);
    }
  }, [isBgmPlaying, authUid, liveSubscribedRoomId, remoteMusicState]);

  const isRoomMusicPlaying = isBgmPlaying || Boolean(validRemoteMusicState);
  const activeMusicDjUid = isBgmPlaying
    ? authUid || user?.uid || user?.id || null
    : validRemoteMusicState?.djUid || null;
  const activeLocalMusicTrack = musicPlaylist.find((t) => t.id === currentTrackId) || null;
  const nowPlayingLabel =
    isBgmPlaying && activeLocalMusicTrack
      ? `${activeLocalMusicTrack.title} • You`
      : validRemoteMusicState
        ? `${validRemoteMusicState.title} • DJ ${validRemoteMusicState.djName}`
        : null;

  const activeRoomXp = useMemo(() => {
    if (!activeRoom) return 0;
    const treasureVal = roomTreasureProgress[activeRoom.id] ?? activeRoom.treasureProgress ?? 0;
    let giftCoins = 0;
    let chatCount = 0;
    for (const m of messages) {
      if (m.giftData) {
        giftCoins +=
          Math.max(1, Number(m.giftData.count || 1)) *
          Math.max(1, Number(m.giftData.cost || 10));
      } else {
        chatCount += 1;
      }
    }
    return Math.max(treasureVal, giftCoins) + chatCount * 5;
  }, [activeRoom, roomTreasureProgress, messages]);

  const computeMergedEightSeats = (
    subMap: Map<number, HydratedRoomSeat>,
    docSeats: Seat[],
    presenceUsers: User[],
    myUid: string | null,
    isRoomAdminFlag: boolean,
    roomAdminUid?: string
  ): Seat[] => {
    const nowMs = Date.now();
    const activePresenceIds = new Set(
      presenceUsers
        .map((u) => u.uid || u.id)
        .filter((id): id is string => Boolean(id) && !isMockSeedUserId(id))
    );

    // If a single user momentarily appears in two subcollection slots while switching seats, keep the newest slot
    const preferredSlotForUser = new Map<string, { seatNum: number; updatedAtMs: number }>();
    const activeClaimTargetSeatId = adminClaimingSeatRef.current?.seatId || 0;
    for (const [seatNum, subSlot] of subMap.entries()) {
      if (subSlot.status === 'occupied' && subSlot.user) {
        const occId = subSlot.user.uid || subSlot.userId || subSlot.user.id;
        if (occId && !isMockSeedUserId(occId)) {
          const isSelfAdminOccupant = Boolean(
            isRoomAdminFlag &&
              ((myUid && occId === myUid) ||
                (latestUserRef.current?.id && occId === latestUserRef.current.id))
          );
          const ts = subSlot.updatedAtMs || 0;
          const prevBest = preferredSlotForUser.get(occId);
          // Ensure Seat 1 takes priority for Room Admin over stale seats 2..8 even if device clock is behind server time
          if (isSelfAdminOccupant && activeClaimTargetSeatId < 2) {
            if (!prevBest || seatNum === 1 || (prevBest.seatNum !== 1 && ts >= prevBest.updatedAtMs)) {
              preferredSlotForUser.set(occId, { seatNum, updatedAtMs: ts });
            }
          } else if (!prevBest || ts >= prevBest.updatedAtMs) {
            preferredSlotForUser.set(occId, { seatNum, updatedAtMs: ts });
          }
        }
      }
    }

    const assignedUserIds = new Set<string>();
    const activeRoomObj = latestActiveRoomRef.current;
    const claimingAdminSeat = adminClaimingSeatRef.current;
    const isActivelyClaimingAdminSeat = Boolean(
      isRoomAdminFlag &&
        claimingAdminSeat &&
        activeRoomObj?.id === claimingAdminSeat.roomId &&
        nowMs < claimingAdminSeat.untilMs &&
        latestUserRef.current
    );

    return Array.from({ length: 8 }, (_, idx): Seat => {
      const seatNum = idx + 1;
      const subSlot = subMap.get(seatNum);

      // Protect in-flight Admin Seat claim from stale pre-entry empty snapshots
      if (
        isActivelyClaimingAdminSeat &&
        claimingAdminSeat &&
        seatNum === claimingAdminSeat.seatId &&
        latestUserRef.current
      ) {
        const selfUser = latestUserRef.current;
        const selfUid = myUid || selfUser.uid || selfUser.id;
        if (subSlot && subSlot.status === 'occupied' && subSlot.user) {
          const subOccId = subSlot.user.uid || subSlot.userId || subSlot.user.id;
          const bestForSelf = subOccId ? preferredSlotForUser.get(subOccId) : undefined;
          const isConfirmedPreferredSelfSlot = Boolean(
            subOccId &&
              (subOccId === selfUid || subOccId === selfUser.id) &&
              (!bestForSelf || bestForSelf.seatNum === seatNum)
          );
          if (isConfirmedPreferredSelfSlot) {
            adminClaimingSeatRef.current = null;
          } else if (selfUid && !assignedUserIds.has(selfUid)) {
            assignedUserIds.add(selfUid);
            return {
              id: seatNum,
              status: 'occupied',
              userId: selfUid,
              numericId: getUserDisplayId(selfUser),
              user: selfUser,
              isSpeaking: !effectiveIsMutedRef.current,
              isMuted: effectiveIsMutedRef.current,
              isLocked: false,
            };
          }
        } else if (selfUid && !assignedUserIds.has(selfUid)) {
          assignedUserIds.add(selfUid);
          return {
            id: seatNum,
            status: 'occupied',
            userId: selfUid,
            numericId: getUserDisplayId(selfUser),
            user: selfUser,
            isSpeaking: !effectiveIsMutedRef.current,
            isMuted: effectiveIsMutedRef.current,
            isLocked: false,
          };
        }
      }

      if (subSlot) {
        if (subSlot.status === 'occupied' && subSlot.user) {
          const occId = subSlot.user.uid || subSlot.userId || subSlot.user.id;
          const isMock = isMockSeedUserId(occId);
          const isMe = Boolean(
            (myUid && occId === myUid) ||
              (latestUserRef.current?.id && occId === latestUserRef.current.id)
          );
          const isInLivePresence = Boolean(occId && activePresenceIds.has(occId));
          const hasValidTimestamp = Boolean(subSlot.updatedAtMs && subSlot.updatedAtMs > 0);
          const roomAdminIdsForSlot = getRoomAdminIds(activeRoomObj, roomAdminUid);
          const isAdminOrHostSlot = Boolean(
            seatNum === 1 || (occId && roomAdminIdsForSlot.includes(occId))
          );
          const isSelfActiveSeated = Boolean(
            isMe && (isRoomAdminFlag || approvedSeatedInSessionRef.current)
          );
          const isFresh = isSelfActiveSeated
            ? true
            : isAdminOrHostSlot && isInLivePresence
              ? true
              : hasValidTimestamp
                ? isTimestampFreshAgainstServerOrClient({
                    serverMs: subSlot.serverUpdatedAtMs,
                    clientMs: subSlot.clientUpdatedAtMs,
                    resolvedMs: subSlot.updatedAtMs,
                    staleWindowMs: isAdminOrHostSlot
                      ? 86_400_000
                      : LIVE_ROOM_STALE_MS,
                  })
                : Boolean(seatNum === 1 && isInLivePresence);
          const bestSlot = occId ? preferredSlotForUser.get(occId) : undefined;
          const isPreferredSlot = !bestSlot || bestSlot.seatNum === seatNum;

          // Non-admin self appears immediately on any seat assigned/accepted during this room session
          let isApprovedForCurrentSession = true;
          if (isMe && !isRoomAdminFlag) {
            if (!approvedSeatedInSessionRef.current) {
              const reqTs = requestedSeatInSessionAtMsRef.current;
              const enteredTs = roomEnteredAtMsRef.current;
              const enteredServerTs = roomEnteredServerEstMsRef.current;
              const slotClientOrResolvedTs =
                subSlot.clientUpdatedAtMs || subSlot.updatedAtMs || 0;
              const slotServerTs = subSlot.serverUpdatedAtMs || 0;
              const estReqServerTs =
                reqTs > 0 ? getEstimatedServerNowMs() - (nowMs - reqTs) : 0;
              const acceptedAfterRequest =
                seatNum >= 2 &&
                (isFresh ||
                  (reqTs > 0 &&
                    (slotClientOrResolvedTs >= reqTs - 60_000 ||
                      slotServerTs >= estReqServerTs - 60_000)) ||
                  (enteredTs > 0 &&
                    ((slotClientOrResolvedTs > 0 &&
                      slotClientOrResolvedTs >= enteredTs - 20_000) ||
                      (slotServerTs > 0 &&
                        slotServerTs >= enteredServerTs - 25_000))));
              if (acceptedAfterRequest) {
                approvedSeatedInSessionRef.current = true;
                isApprovedForCurrentSession = true;
              } else {
                isApprovedForCurrentSession = false;
              }
            }
          }

          // Non-admin seats (2..8) must also belong to a user currently online in room presence (with 25s grace on fresh acceptance; self is always online)
          const isOnlineOrJustAccepted =
            isMe ||
            seatNum === 1 ||
            !livePresenceLoadedRef.current ||
            isInLivePresence ||
            (hasValidTimestamp &&
              isTimestampFreshAgainstServerOrClient({
                serverMs: subSlot.serverUpdatedAtMs,
                clientMs: subSlot.clientUpdatedAtMs,
                resolvedMs: subSlot.updatedAtMs,
                staleWindowMs: 25_000,
              }));

          if (
            occId &&
            !isMock &&
            isPreferredSlot &&
            !assignedUserIds.has(occId) &&
            isFresh &&
            isApprovedForCurrentSession &&
            isOnlineOrJustAccepted
          ) {
            assignedUserIds.add(occId);
            const liveSelf = isMe ? latestUserRef.current : null;
            const resolvedSlotUser: User = liveSelf
              ? {
                  ...subSlot.user,
                  displayName: liveSelf.displayName || subSlot.user.displayName,
                  name: liveSelf.displayName || subSlot.user.name,
                  avatar: liveSelf.avatar || subSlot.user.avatar,
                  frontDP: liveSelf.frontDP || subSlot.user.frontDP,
                  equippedFrame:
                    liveSelf.equippedFrame !== undefined
                      ? liveSelf.equippedFrame
                      : subSlot.user.equippedFrame,
                  equippedBubble:
                    liveSelf.equippedBubble !== undefined
                      ? liveSelf.equippedBubble
                      : subSlot.user.equippedBubble,
                }
              : subSlot.user;
            return {
              id: seatNum,
              status: 'occupied',
              userId: occId,
              numericId: subSlot.numericId || resolvedSlotUser.numericId,
              user: resolvedSlotUser,
              isSpeaking: Boolean(subSlot.isSpeaking),
              isMuted: Boolean(subSlot.isMuted),
              isLocked: seatNum === 1 ? false : Boolean(subSlot.isLocked),
            };
          }
        }
        const safeSubLocked = seatNum === 1 ? false : Boolean(subSlot.isLocked);
        return {
          id: seatNum,
          status: safeSubLocked ? 'locked' : 'empty',
          userId: null,
          numericId: null,
          user: null,
          isSpeaking: false,
          isMuted: false,
          isLocked: safeSubLocked,
        };
      }

      // Never fall back to parent room summary docSeats for non-admin seats (2..8);
      // only allow Seat 1 Admin preview before subcollection snapshot arrives.
      const docSeat = docSeats.find((s) => s.id === seatNum) || docSeats[idx];
      if (
        seatNum === 1 &&
        subMap.size === 0 &&
        docSeat &&
        docSeat.status === 'occupied' &&
        docSeat.user
      ) {
        const occId = docSeat.user.uid || docSeat.userId || docSeat.user.id;
        const isMe = Boolean(
          (myUid && occId === myUid) ||
            (latestUserRef.current?.id && occId === latestUserRef.current.id)
        );
        const isInLivePresence = Boolean(occId && activePresenceIds.has(occId));
        const roomAdminIds = getRoomAdminIds(activeRoomObj, roomAdminUid);
        const matchesRoomAdmin = Boolean(
          occId && (roomAdminIds.includes(occId) || (isMe && isRoomAdminFlag))
        );
        if (
          occId &&
          !isMockSeedUserId(occId) &&
          matchesRoomAdmin &&
          !assignedUserIds.has(occId) &&
          ((isMe && isRoomAdminFlag) ||
            isInLivePresence ||
            !livePresenceLoadedRef.current ||
            activeRoomObj?.adminPresent === true)
        ) {
          assignedUserIds.add(occId);
          return {
            ...docSeat,
            isLocked: false,
          };
        }
      }

      const isLocked =
        seatNum === 1 ? false : Boolean(docSeat?.isLocked || docSeat?.status === 'locked');
      return {
        id: seatNum,
        status: isLocked ? 'locked' : 'empty',
        userId: null,
        numericId: null,
        user: null,
        isSpeaking: false,
        isMuted: false,
        isLocked,
      };
    });
  };

  const inferGiftVisualMeta = (
    giftName?: string,
    giftIcon?: string
  ): { cost: number; animationType: Gift['animationType'] } => {
    const key = `${giftName || ''} ${giftIcon || ''}`.toLowerCase();
    if (key.includes('dragon') || giftIcon === '🐉') return { cost: 5000, animationType: 'dragon' };
    if (key.includes('rocket') || key.includes('firework') || giftIcon === '🚀' || giftIcon === '🎆') {
      return { cost: key.includes('firework') ? 399 : 500, animationType: 'rocket' };
    }
    if (key.includes('krishna') || giftIcon === '🪈') return { cost: 103, animationType: 'crown' };
    if (key.includes('birthday crown') || giftIcon === '👑') {
      return { cost: key.includes('birthday') ? 888 : 199, animationType: 'crown' };
    }
    if (
      key.includes('ring') ||
      key.includes('sundae') ||
      key.includes('cake') ||
      key.includes('box') ||
      key.includes('drink') ||
      key.includes('popper') ||
      giftIcon === '💍' ||
      giftIcon === '🍧' ||
      giftIcon === '🎂'
    ) {
      return {
        cost: key.includes('ring') ? 2500 : key.includes('drink') ? 520 : key.includes('box') ? 199 : key.includes('cake') ? 99 : key.includes('sundae') ? 19 : 20,
        animationType: 'sparkle',
      };
    }
    if (key.includes('lips') || giftIcon === '💋' || key.includes('rose') || giftIcon === '🌹') {
      return { cost: 9, animationType: 'heart' };
    }
    if (key.includes('love') || giftIcon === '💖') return { cost: 45, animationType: 'heart' };
    return { cost: 10, animationType: 'heart' };
  };

  const triggerGiftVisualEffects = (
    giftMsg: Message,
    eventTimestampMs: number,
    mergedLiveSeats?: Seat[]
  ) => {
    const gd = giftMsg.giftData;
    if (!gd || isPrivateCoupleRoom(latestActiveRoomRef.current)) return;

    const msgId = giftMsg.id;
    const baseMsgId = normalizeRoomMessageBaseId(msgId);
    if (
      triggeredGiftIdsRef.current.has(msgId) ||
      triggeredGiftIdsRef.current.has(baseMsgId)
    ) {
      return;
    }
    triggeredGiftIdsRef.current.add(msgId);
    triggeredGiftIdsRef.current.add(baseMsgId);

    playSound('win');

    const seatsToSearch =
      mergedLiveSeats ||
      computeMergedEightSeats(
        liveSubSeatsRef.current,
        liveDocSeatsRef.current,
        livePresenceUsersRef.current,
        authUid,
        isCurrentRoomAdminRef.current,
        getRoomAdminId(latestActiveRoomRef.current)
      );

    const matchedSeat = gd.receiverId
      ? seatsToSearch.find(
          (s) =>
            s.status === 'occupied' &&
            (s.userId === gd.receiverId ||
              s.user?.uid === gd.receiverId ||
              s.user?.id === gd.receiverId)
        )
      : seatsToSearch.find(
          (s) =>
            s.status === 'occupied' &&
            (s.user?.displayName || s.user?.name) === gd.receiverName
        );

    const resolvedSeatId = matchedSeat?.id || gd.recipientSeatId;
    const resolvedReceiverId =
      gd.receiverId || matchedSeat?.userId || matchedSeat?.user?.id || undefined;
    const inferredMeta = inferGiftVisualMeta(gd.giftName, gd.giftIcon);
    const unitCost = gd.cost || inferredMeta.cost;
    const animType = gd.animationType || inferredMeta.animationType;

    const giftCountNum = Math.max(1, gd.count || 1);
    const giftTotalCoins = Math.max(0, Math.round(unitCost * giftCountNum));

    if (resolvedReceiverId) {
      if (giftAnimationTimerRef.current) {
        clearTimeout(giftAnimationTimerRef.current);
      }
      setGiftAnimationFor(resolvedReceiverId);
      giftAnimationTimerRef.current = setTimeout(() => {
        setGiftAnimationFor(null);
      }, giftTotalCoins >= 1000 || unitCost >= 1000 ? 3500 : 2500);
    }

    // 1. THRONE KING - Highest cumulative room gift sender
    const senderKey = giftMsg.user?.uid || giftMsg.user?.id || giftMsg.user?.displayName || giftMsg.user?.name || 'anon';
    const senderDisplayName = giftMsg.user?.displayName || giftMsg.user?.name || 'User';
    const nextSenderTotal =
      (roomGifterTotalsRef.current[senderKey]?.total || 0) + giftTotalCoins;
    roomGifterTotalsRef.current[senderKey] = {
      name: senderDisplayName,
      total: nextSenderTotal,
    };
    setThroneKing((prev) =>
      nextSenderTotal >= prev.total
        ? { name: senderDisplayName, total: nextSenderTotal, uid: senderKey }
        : prev
    );

    // 2. GIFT TRAIN - Increments on each gift & resets after 15s inactivity
    setGiftTrainCount((prev) => prev + giftCountNum);
    if (giftTrainTimerRef.current) {
      clearTimeout(giftTrainTimerRef.current);
    }
    giftTrainTimerRef.current = setTimeout(() => {
      setGiftTrainCount(0);
    }, 15000);

    // 3. GIFT JAR - Har 100 coin = 1%; at 100% triggers free coin bonus & resets
    const nextJarRaw = giftJarFillRef.current + giftTotalCoins / 100;
    if (nextJarRaw >= 100) {
      const wrappedJar = Number((nextJarRaw % 100).toFixed(2));
      giftJarFillRef.current = wrappedJar;
      setGiftJarFill(wrappedJar);
      const jarBonusCoins = 250;
      playSound('win');
      showRoomToast(`🎉 JAR FULL! Sabko Free Coins! (+${jarBonusCoins} 🪙)`, 3600);
      try {
        confetti({
          particleCount: 80,
          spread: 95,
          origin: { y: 0.48 },
          colors: ['#FF2E8A', '#FFD700', '#38BDF8', '#A855F7'],
          disableForReducedMotion: true,
        });
      } catch {}
      setUser((prevUser) => {
        if (!prevUser) return prevUser;
        const updatedUser = { ...prevUser, coins: (prevUser.coins ?? 0) + jarBonusCoins };
        latestUserRef.current = updatedUser;
        const liveUid = auth.currentUser?.uid || authUid || prevUser.uid || prevUser.id;
        if (liveUid && auth.currentUser) {
          void upsertUserProfileInFirestore(updatedUser, liveUid).catch(() => {});
        }
        return updatedUser;
      });
    } else {
      giftJarFillRef.current = nextJarRaw;
      setGiftJarFill(nextJarRaw);
    }

    // 4. LUCKY WHEEL - 5000+ Coin Gift unlocks a free spin for the sender
    const activeUserSnapshot = latestUserRef.current;
    if (
      giftTotalCoins >= 5000 &&
      activeUserSnapshot &&
      isSameUserIdentity(
        giftMsg.user,
        activeUserSnapshot,
        auth.currentUser?.uid || authUid
      )
    ) {
      setLuckyWheelSpins((prev) => prev + 1);
      showRoomToast('🎡 5000+ Gift Bonus! Lucky Wheel unlocked!', 3200);
      if (luckyWheelAutoTimerRef.current) {
        clearTimeout(luckyWheelAutoTimerRef.current);
      }
      luckyWheelAutoTimerRef.current = setTimeout(() => {
        if (!isPrivateCoupleRoom(latestActiveRoomRef.current)) {
          setShowLuckyWheelModal(true);
        }
      }, 3600);
    }

    setActiveGiftEvent({
      id: msgId,
      sender: giftMsg.user,
      receiverId: resolvedReceiverId,
      recipientSeatId: resolvedSeatId,
      receiverName: gd.receiverName,
      gift: {
        id: gd.giftId || `gift-${gd.giftName}`,
        name: gd.giftName,
        cost: unitCost,
        icon: gd.giftIcon,
        animationType: animType,
      },
      count: gd.count,
      timestamp: eventTimestampMs || Date.now(),
    });

    triggerGiftComboBanner({
      eventId: msgId,
      sender: giftMsg.user,
      receiverName: gd.receiverName,
      giftIcon: gd.giftIcon,
      giftName: gd.giftName,
      addedCount: gd.count,
      costPerUnit: unitCost,
    });
  };

  useEffect(() => {
    if (!authUid || !liveSubscribedRoomId) return;

    roomGifterTotalsRef.current = {};
    setThroneKing({ name: 'Koi Nahi', total: 0 });
    if (giftTrainTimerRef.current) {
      clearTimeout(giftTrainTimerRef.current);
      giftTrainTimerRef.current = null;
    }
    setGiftTrainCount(0);
    giftJarFillRef.current = 0;
    setGiftJarFill(0);

    livePresenceUsersRef.current = latestUserRef.current ? [latestUserRef.current] : [];
    livePresenceLoadedRef.current = false;
    liveSubSeatsRef.current = new Map();
    liveDocSeatsRef.current = [];
    triggeredGiftIdsRef.current = new Set();
    lastSeenGiftEventIdRef.current = null;
    const roomSubEnteredAtMs = Date.now();
    const roomRef = doc(db, 'rooms', liveSubscribedRoomId);
    let roomGiftFallbackTimer: ReturnType<typeof setTimeout> | null = null;

    let isInitialRoomSnap = true;
    const unsubRoom = onSnapshot(
      roomRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          const docSeats = normalizeSeatsFromFirestore(data.seats);
          liveDocSeatsRef.current = docSeats;
          const docAdminUid = getRoomAdminId(data as Partial<Chatroom>);
          const mergedSeats = computeMergedEightSeats(
            liveSubSeatsRef.current,
            docSeats,
            livePresenceUsersRef.current,
            authUid,
            isCurrentRoomAdminRef.current,
            docAdminUid
          );

          setActiveRoom((prev) => ({
            ...(prev || ({} as Chatroom)),
            ...(data as Partial<Chatroom>),
            id: snap.id,
            name: (data.name as string) || prev?.name || 'Live Room',
            category: (data.category as string) || prev?.category || 'Lounge',
            seats: mergedSeats,
            onlineUsers: livePresenceUsersRef.current,
          }));

          if (!isPrivateCoupleRoom(data as Partial<Chatroom>)) {
            if (typeof data.treasureProgress === 'number') {
              setRoomTreasureProgress((prev) => ({
                ...prev,
                [snap.id]: data.treasureProgress as number,
              }));
            }

            const eventId = (data.lastGiftEventId as string | null) || null;
            if (isInitialRoomSnap) {
              if (eventId) {
                lastSeenGiftEventIdRef.current = eventId;
                triggeredGiftIdsRef.current.add(eventId);
              }
            } else if (eventId && lastSeenGiftEventIdRef.current !== eventId) {
              lastSeenGiftEventIdRef.current = eventId;
              const baseEventId = normalizeRoomMessageBaseId(eventId);
              if (
                !triggeredGiftIdsRef.current.has(eventId) &&
                !triggeredGiftIdsRef.current.has(baseEventId)
              ) {
                if (roomGiftFallbackTimer) clearTimeout(roomGiftFallbackTimer);
                const snapshotGiftMeta = {
                  eventId,
                  receiverId: (data.lastGiftAnimationFor as string) || undefined,
                  senderName: (data.lastGiftSenderName as string) || 'Member',
                  receiverName: (data.lastGiftReceiverName as string) || 'Host',
                  giftIcon: (data.lastGiftIcon as string) || '🎁',
                  giftName: (data.lastGiftName as string) || 'Gift',
                  count:
                    typeof data.lastGiftCount === 'number' && data.lastGiftCount > 0
                      ? data.lastGiftCount
                      : 1,
                };
                roomGiftFallbackTimer = setTimeout(() => {
                  if (
                    triggeredGiftIdsRef.current.has(snapshotGiftMeta.eventId) ||
                    triggeredGiftIdsRef.current.has(normalizeRoomMessageBaseId(snapshotGiftMeta.eventId))
                  ) {
                    return;
                  }
                  const inferred = inferGiftVisualMeta(
                    snapshotGiftMeta.giftName,
                    snapshotGiftMeta.giftIcon
                  );
                  const fallbackGiftMsg: Message = {
                    id: snapshotGiftMeta.eventId,
                    user: {
                      id: 'room-gift',
                      uid: 'room-gift',
                      numericId: '0',
                      name: snapshotGiftMeta.senderName,
                      avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(snapshotGiftMeta.senderName)}`,
                      level: 1,
                      role: 'user',
                      coins: 0,
                    },
                    type: 'gift',
                    message: `Sent ${snapshotGiftMeta.receiverName} ${snapshotGiftMeta.giftIcon} x${snapshotGiftMeta.count}`,
                    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    createdAtMs: Date.now(),
                    giftData: {
                      giftName: snapshotGiftMeta.giftName,
                      giftIcon: snapshotGiftMeta.giftIcon,
                      count: snapshotGiftMeta.count,
                      receiverName: snapshotGiftMeta.receiverName,
                      receiverId: snapshotGiftMeta.receiverId,
                      cost: inferred.cost,
                      animationType: inferred.animationType,
                    },
                  };
                  triggerGiftVisualEffects(fallbackGiftMsg, Date.now());
                }, 900);
              }
            }
          }
          isInitialRoomSnap = false;
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `rooms/${liveSubscribedRoomId}`);
      }
    );

    const seatsQuery = query(
      collection(db, 'rooms', liveSubscribedRoomId, 'seats'),
      where('roomId', '==', liveSubscribedRoomId),
      where('visibility', '==', 'public')
    );
    const unsubSeats = onSnapshot(
      seatsQuery,
      (snap) => {
        const nextSubMap = new Map<number, HydratedRoomSeat>();
        for (const sDoc of snap.docs) {
          const parsed = normalizeSeatSubcollectionDoc(
            sDoc.data() as Record<string, unknown>,
            sDoc.metadata.hasPendingWrites
          );
          if (parsed) {
            nextSubMap.set(parsed.id, parsed);
          }
        }
        liveSubSeatsRef.current = nextSubMap;
        const mergedSeats = computeMergedEightSeats(
          nextSubMap,
          liveDocSeatsRef.current,
          livePresenceUsersRef.current,
          authUid,
          isCurrentRoomAdminRef.current,
          getRoomAdminId(latestActiveRoomRef.current)
        );
        setActiveRoom((prev) =>
          prev && prev.id === liveSubscribedRoomId
            ? {
                ...prev,
                seats: mergedSeats,
                onlineUsers: livePresenceUsersRef.current,
              }
            : prev
        );
      },
      (error) => {
        handleFirestoreError(
          error,
          OperationType.LIST,
          `rooms/${liveSubscribedRoomId}/seats`
        );
      }
    );

    const presenceQuery = query(
      collection(db, 'rooms', liveSubscribedRoomId, 'presence'),
      where('roomId', '==', liveSubscribedRoomId),
      where('visibility', '==', 'public')
    );
    const unsubPresence = onSnapshot(
      presenceQuery,
      (snap) => {
        const onlineList: User[] = [];
        for (const pDoc of snap.docs) {
          const p = pDoc.data();
          const uid = (p.uid as string) || (p.id as string) || pDoc.id;
          if (isMockSeedUserId(uid)) continue;
          const serverMs = p.updatedAt instanceof Timestamp ? p.updatedAt.toMillis() : 0;
          const clientMs = typeof p.updatedAtMs === 'number' ? p.updatedAtMs : 0;
          if (serverMs > 0 && clientMs > 0) {
            updateServerClockOffsetFromDoc(serverMs, clientMs, pDoc.metadata.hasPendingWrites);
          }
          const lastActiveMs = serverMs > 0 ? serverMs : clientMs;
          const presenceAdminIds = getRoomAdminIds(latestActiveRoomRef.current);
          const isRoomOwnerPresence = Boolean(
            uid &&
              presenceAdminIds.includes(uid) &&
              latestActiveRoomRef.current?.adminPresent === true
          );
          if (
            uid !== authUid &&
            lastActiveMs > 0 &&
            !isTimestampFreshAgainstServerOrClient({
              serverMs,
              clientMs,
              resolvedMs: lastActiveMs,
              staleWindowMs: isRoomOwnerPresence
                ? 86_400_000
                : LIVE_ROOM_STALE_MS,
            })
          ) {
            continue;
          }
          const pDisplayName =
            (typeof p.displayName === 'string' && p.displayName.trim()
              ? p.displayName
              : typeof p.name === 'string' && p.name.trim()
                ? p.name
                : 'User');
          const safeAvatar =
            (p.avatar as string) ||
            `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
              pDisplayName || 'U'
            )}`;
          onlineList.push({
            id: uid,
            uid,
            numericId:
              (p.numericId as string) || computeDeterministicNumericId(uid),
            name: pDisplayName,
            displayName: pDisplayName,
            avatar: safeAvatar,
            frontDP: safeAvatar,
            level: typeof p.level === 'number' ? p.level : 1,
            role: (p.role as User['role']) || 'user',
            coins: typeof p.coins === 'number' ? p.coins : 0,
            equippedFrame: (p.equippedFrame as string) || undefined,
            equippedBubble: (p.equippedBubble as string) || undefined,
          });
        }
        livePresenceUsersRef.current = onlineList;
        livePresenceLoadedRef.current = true;
        const mergedSeats = computeMergedEightSeats(
          liveSubSeatsRef.current,
          liveDocSeatsRef.current,
          onlineList,
          authUid,
          isCurrentRoomAdminRef.current,
          getRoomAdminId(latestActiveRoomRef.current)
        );
        setActiveRoom((prev) =>
          prev && prev.id === liveSubscribedRoomId
            ? { ...prev, onlineUsers: onlineList, seats: mergedSeats }
            : prev
        );
      },
      (error) => {
        handleFirestoreError(
          error,
          OperationType.LIST,
          `rooms/${liveSubscribedRoomId}/presence`
        );
      }
    );

    const messagesQuery = query(
      collection(db, 'rooms', liveSubscribedRoomId, 'messages'),
      where('roomId', '==', liveSubscribedRoomId),
      where('visibility', '==', 'public')
    );
    console.log('LISTENING ROOM:', liveSubscribedRoomId);
    let isInitialMessagesSnap = true;
    let initialBaselineServerMs = 0;
    const unsubMessages = onSnapshot(
      messagesQuery,
      (snap) => {
        let maxServerMs = 0;
        for (const mDoc of snap.docs) {
          if (mDoc.metadata.hasPendingWrites) continue;
          const rawData = mDoc.data();
          const rawCreatedAt = rawData.createdAt;
          if (rawCreatedAt instanceof Timestamp) {
            const ms = rawCreatedAt.toMillis();
            const cMs = typeof rawData.createdAtMs === 'number' ? rawData.createdAtMs : 0;
            if (ms > 0 && cMs > 0) {
              updateServerClockOffsetFromDoc(ms, cMs, mDoc.metadata.hasPendingWrites);
            }
            if (ms > maxServerMs) {
              maxServerMs = ms;
            }
          }
        }
        if (isInitialMessagesSnap && maxServerMs > initialBaselineServerMs) {
          initialBaselineServerMs = maxServerMs;
        }
        const clockCalibrated = hasCalibratedServerClock();
        const estServerNow = getEstimatedServerNowMs();
        const estClockOffsetMs = estServerNow - Date.now();
        const expiredFirestoreIdsToDelete: string[] = [];

        type HydratedRoomMsgEntry = {
          createdAtMs: number;
          serverCreatedMs: number;
          clientCreatedMs: number;
          fromPendingWrites: boolean;
          msg: Message;
        };

        const activeDocsWithTs: HydratedRoomMsgEntry[] = [];
        for (const mDoc of snap.docs) {
          const d = mDoc.data();
          const msgId = (d.id as string) || mDoc.id;
          const baseId = normalizeRoomMessageBaseId(msgId);
          if (
            mDoc.metadata.hasPendingWrites &&
            (sessionSentMessagesRef.current.has(baseId) ||
              d.type === 'gift' ||
              Boolean(d.giftData))
          ) {
            continue;
          }
          const rawTs = (d.createdAt ?? d.timestamp) as
            | { toMillis?: () => number; seconds?: number }
            | undefined;
          const serverCreatedMs =
            d.createdAt instanceof Timestamp
              ? d.createdAt.toMillis()
              : d.timestamp instanceof Timestamp
                ? d.timestamp.toMillis()
                : rawTs && typeof rawTs.toMillis === 'function'
                  ? rawTs.toMillis()
                  : rawTs && typeof rawTs.seconds === 'number'
                    ? rawTs.seconds * 1000
                    : 0;
          const clientCreatedMs = typeof d.createdAtMs === 'number' ? d.createdAtMs : 0;
          if (serverCreatedMs <= 0 && clientCreatedMs <= 0) continue;

          if (serverCreatedMs > 0) {
            serverCreatedMsgIdsRef.current.add(mDoc.id);
            serverCreatedMsgIdsRef.current.add(msgId);
          }

          // Strictly enforce 24-hour TTL: hide immediately at >=24h and delete from Firestore once clock is calibrated.
          // Never falsely expire a freshly sent/received session message before server clock calibration if device clock is skewed.
          const isFreshSessionDoc =
            !clockCalibrated &&
            (sessionSentMessagesRef.current.has(baseId) ||
              frozenRoomMessagesRef.current.has(baseId) ||
              (serverCreatedMs > 0 &&
                maxServerMs > 0 &&
                maxServerMs - serverCreatedMs < ROOM_MESSAGE_TTL_MS));
          const ageMs = isFreshSessionDoc
            ? 0
            : serverCreatedMs > 0 && clockCalibrated
              ? estServerNow - serverCreatedMs
              : serverCreatedMs > 0
                ? Date.now() - serverCreatedMs
                : !mDoc.metadata.hasPendingWrites && clientCreatedMs > 0
                  ? Date.now() - clientCreatedMs
                  : 0;

          if (ageMs >= ROOM_MESSAGE_TTL_MS) {
            frozenRoomMessagesRef.current.delete(baseId);
            sessionSentMessagesRef.current.delete(baseId);
            stableMsgOrderRef.current.delete(baseId);
            if (
              clockCalibrated &&
              !snap.metadata.fromCache &&
              !mDoc.metadata.hasPendingWrites &&
              serverCreatedMs > 0 &&
              estServerNow - serverCreatedMs >= ROOM_MESSAGE_TTL_MS + 30_000 &&
              !deletedExpiredMsgIdsRef.current.has(mDoc.id)
            ) {
              deletedExpiredMsgIdsRef.current.add(mDoc.id);
              expiredFirestoreIdsToDelete.push(mDoc.id);
            }
            continue;
          }

          const rawSender = (d.user || {}) as Partial<User>;
          const senderUid =
            rawSender.uid ||
            rawSender.id ||
            (d.senderUid as string) ||
            (d.senderId as string) ||
            'user';
          const isSelfSender = Boolean(
            (authUid && senderUid === authUid) ||
              (latestUserRef.current?.id && senderUid === latestUserRef.current.id)
          );
          const resolvedSenderName =
            (isSelfSender && latestUserRef.current?.displayName) ||
            rawSender.displayName ||
            rawSender.name ||
            (d.senderName as string) ||
            'User';
          const normalizedSender: User = {
            id: rawSender.id || senderUid,
            uid: rawSender.uid || senderUid,
            numericId:
              rawSender.numericId || computeDeterministicNumericId(senderUid),
            name: resolvedSenderName,
            displayName: resolvedSenderName,
            avatar:
              rawSender.avatar ||
              (d.senderPhoto as string) ||
              `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                resolvedSenderName || 'U'
              )}`,
            frontDP: rawSender.frontDP || rawSender.avatar || (d.senderPhoto as string),
            level: typeof rawSender.level === 'number' ? rawSender.level : 1,
            role: rawSender.role || 'user',
            coins: typeof rawSender.coins === 'number' ? rawSender.coins : 0,
            equippedFrame: rawSender.equippedFrame,
            equippedBubble: rawSender.equippedBubble,
          };

          const resolvedCreatedMs =
            serverCreatedMs > 0
              ? serverCreatedMs
              : stableMsgOrderRef.current.get(baseId)?.roomId === liveSubscribedRoomId
                ? stableMsgOrderRef.current.get(baseId)!.orderMs
                : clientCreatedMs > 0
                  ? getNextMonotonicMsgOrderMs(
                      liveSubscribedRoomId,
                      baseId,
                      clientCreatedMs + estClockOffsetMs
                    )
                  : getNextMonotonicMsgOrderMs(liveSubscribedRoomId, baseId, estServerNow);

          if (serverCreatedMs > 0 && !stableMsgOrderRef.current.has(baseId)) {
            stableMsgOrderRef.current.set(baseId, {
              roomId: liveSubscribedRoomId,
              orderMs: serverCreatedMs,
            });
          }

          const validAnimTypes = new Set(['sparkle', 'rocket', 'heart', 'crown', 'dragon']);
          const rawGift = d.giftData as Record<string, unknown> | undefined;
          const isTopLevelGift =
            d.type === 'gift' ||
            Boolean(d.giftId) ||
            Boolean(d.giftName);
          const parsedBaseGiftMatch =
            !rawGift &&
            !isTopLevelGift &&
            msgId.startsWith('gift-msg-') &&
            typeof d.message === 'string'
              ? /^Sent\s+(.+?)\s+(\S+)\s+x(\d+)$/.exec(d.message.trim())
              : null;
          const baseMatchedGiftMeta = parsedBaseGiftMatch
            ? inferGiftVisualMeta(undefined, parsedBaseGiftMatch[2])
            : null;
          const resolvedGiftRecord: Record<string, unknown> | undefined =
            rawGift ||
            (isTopLevelGift
              ? {
                  giftId: d.giftId,
                  giftName: d.giftName,
                  giftIcon: d.giftIcon,
                  giftImage: d.giftImage,
                  count: d.count,
                  receiverName: d.receiverName,
                  receiverId: d.receiverId,
                  recipientSeatId: d.recipientSeatId,
                  cost:
                    typeof d.cost === 'number'
                      ? d.cost
                      : typeof d.price === 'number'
                        ? d.price
                        : d.giftPrice,
                  animationType: d.animationType,
                  previewEmoji: d.previewEmoji,
                }
              : parsedBaseGiftMatch
                ? {
                    giftName:
                      latestActiveRoomRef.current?.lastGiftEventId === msgId &&
                      latestActiveRoomRef.current?.lastGiftName
                        ? latestActiveRoomRef.current.lastGiftName
                        : 'Gift',
                    giftIcon: parsedBaseGiftMatch[2] || '🎁',
                    count: Math.max(1, parseInt(parsedBaseGiftMatch[3], 10) || 1),
                    receiverName: parsedBaseGiftMatch[1] || 'Host',
                    cost: baseMatchedGiftMeta?.cost,
                    animationType: baseMatchedGiftMeta?.animationType,
                  }
                : undefined);

          const parsedMsg: Message = {
            id: msgId,
            user: normalizedSender,
            message:
              (d.message as string) ||
              (d.text as string) ||
              (resolvedGiftRecord
                ? `Sent ${
                    typeof resolvedGiftRecord.receiverName === 'string'
                      ? resolvedGiftRecord.receiverName
                      : 'Host'
                  } ${
                    typeof resolvedGiftRecord.giftName === 'string'
                      ? resolvedGiftRecord.giftName
                      : 'Gift'
                  }`
                : ''),
            time:
              (d.time as string) ||
              new Date(serverCreatedMs > 0 ? serverCreatedMs : resolvedCreatedMs).toLocaleTimeString(
                [],
                { hour: '2-digit', minute: '2-digit' }
              ),
            createdAtMs: serverCreatedMs > 0 ? serverCreatedMs : resolvedCreatedMs,
            type:
              (d.type as string) ||
              (resolvedGiftRecord
                ? 'gift'
                : typeof d.stickerUrl === 'string' && d.stickerUrl
                  ? 'sticker'
                  : undefined),
            stickerUrl: (d.stickerUrl as string) || undefined,
            text: (d.text as string) || undefined,
            giftData: resolvedGiftRecord
              ? {
                  giftId:
                    typeof resolvedGiftRecord.giftId === 'string' && resolvedGiftRecord.giftId
                      ? resolvedGiftRecord.giftId
                      : undefined,
                  giftName:
                    typeof resolvedGiftRecord.giftName === 'string' && resolvedGiftRecord.giftName
                      ? resolvedGiftRecord.giftName
                      : 'Gift',
                  giftIcon:
                    typeof resolvedGiftRecord.giftIcon === 'string' && resolvedGiftRecord.giftIcon
                      ? resolvedGiftRecord.giftIcon
                      : '🎁',
                  giftImage:
                    typeof resolvedGiftRecord.giftImage === 'string' && resolvedGiftRecord.giftImage
                      ? resolvedGiftRecord.giftImage
                      : undefined,
                  count:
                    typeof resolvedGiftRecord.count === 'number' && resolvedGiftRecord.count > 0
                      ? resolvedGiftRecord.count
                      : 1,
                  receiverName:
                    typeof resolvedGiftRecord.receiverName === 'string' &&
                    resolvedGiftRecord.receiverName
                      ? resolvedGiftRecord.receiverName
                      : 'Host',
                  receiverId:
                    typeof resolvedGiftRecord.receiverId === 'string' &&
                    resolvedGiftRecord.receiverId
                      ? resolvedGiftRecord.receiverId
                      : undefined,
                  recipientSeatId:
                    typeof resolvedGiftRecord.recipientSeatId === 'number' &&
                    resolvedGiftRecord.recipientSeatId >= 1 &&
                    resolvedGiftRecord.recipientSeatId <= 8
                      ? resolvedGiftRecord.recipientSeatId
                      : undefined,
                  cost:
                    typeof resolvedGiftRecord.cost === 'number' && resolvedGiftRecord.cost > 0
                      ? resolvedGiftRecord.cost
                      : undefined,
                  animationType:
                    typeof resolvedGiftRecord.animationType === 'string' &&
                    validAnimTypes.has(resolvedGiftRecord.animationType)
                      ? (resolvedGiftRecord.animationType as Gift['animationType'])
                      : undefined,
                  previewEmoji:
                    typeof resolvedGiftRecord.previewEmoji === 'string' &&
                    resolvedGiftRecord.previewEmoji
                      ? resolvedGiftRecord.previewEmoji
                      : undefined,
                }
              : undefined,
          };

          // Preserve exact frozen Message object so gift/simple comments never change or flicker once sent
          const cachedFrozen = frozenRoomMessagesRef.current.get(baseId);
          let stableMsg = parsedMsg;
          if (!baseId.startsWith('entry-') && !baseId.startsWith('system-')) {
            if (cachedFrozen && cachedFrozen.roomId === liveSubscribedRoomId) {
              stableMsg = cachedFrozen.msg.isSending
                ? { ...cachedFrozen.msg, isSending: false }
                : cachedFrozen.msg;
              if (cachedFrozen.msg.isSending) {
                frozenRoomMessagesRef.current.set(baseId, {
                  ...cachedFrozen,
                  msg: stableMsg,
                });
              }
            } else {
              frozenRoomMessagesRef.current.set(baseId, {
                roomId: liveSubscribedRoomId,
                createdAtMs: parsedMsg.createdAtMs || resolvedCreatedMs,
                msg: parsedMsg,
              });
            }
          }

          activeDocsWithTs.push({
            createdAtMs: resolvedCreatedMs,
            serverCreatedMs,
            clientCreatedMs,
            fromPendingWrites: mDoc.metadata.hasPendingWrites,
            msg: stableMsg,
          });
        }

        if (expiredFirestoreIdsToDelete.length > 0) {
          void deleteExpiredRoomMessagesInFirestore(
            liveSubscribedRoomId,
            expiredFirestoreIdsToDelete
          );
        }

        // Deduplicate Firestore docs by base ID (collapses any legacy -r1/-r2 retry docs cleanly)
        const dedupedByBaseId = new Map<string, HydratedRoomMsgEntry>();
        for (const item of activeDocsWithTs) {
          const baseId = normalizeRoomMessageBaseId(item.msg.id);
          const existing = dedupedByBaseId.get(baseId);
          const existingConfirmed = Boolean(
            existing && existing.serverCreatedMs > 0 && !existing.fromPendingWrites
          );
          const itemConfirmed = item.serverCreatedMs > 0 && !item.fromPendingWrites;
          if (
            !existing ||
            (!existingConfirmed && itemConfirmed) ||
            (existing.serverCreatedMs === 0 && item.serverCreatedMs > 0) ||
            (existingConfirmed === itemConfirmed &&
              existing.msg.id !== baseId &&
              item.msg.id === baseId)
          ) {
            dedupedByBaseId.set(baseId, item);
          }
        }

        // Prune session-sent entries ONLY after server confirmation (never on local pending snapshots) or >=24h expiry
        for (const [sessKey, entry] of sessionSentMessagesRef.current.entries()) {
          if (entry.roomId !== liveSubscribedRoomId) continue;
          const baseSessId = normalizeRoomMessageBaseId(entry.msg.id);
          const matchedDoc = dedupedByBaseId.get(baseSessId);
          if (matchedDoc) {
            if (matchedDoc.serverCreatedMs > 0 && !matchedDoc.fromPendingWrites) {
              sessionSentMessagesRef.current.delete(sessKey);
            }
            continue;
          }
          if (Date.now() - entry.createdAtMs >= ROOM_MESSAGE_TTL_MS) {
            sessionSentMessagesRef.current.delete(sessKey);
            frozenRoomMessagesRef.current.delete(baseSessId);
            stableMsgOrderRef.current.delete(baseSessId);
            continue;
          }
          const stablePendingMs = getNextMonotonicMsgOrderMs(
            liveSubscribedRoomId,
            baseSessId,
            entry.createdAtMs + estClockOffsetMs
          );
          dedupedByBaseId.set(baseSessId, {
            createdAtMs: stablePendingMs,
            serverCreatedMs: 0,
            clientCreatedMs: entry.createdAtMs,
            fromPendingWrites: true,
            msg: entry.msg,
          });
        }

        const mergedDocsWithTs = Array.from(dedupedByBaseId.values());
        mergedDocsWithTs.sort((a, b) => a.createdAtMs - b.createdAtMs);
        const recentSlice = mergedDocsWithTs;
        setMessages(recentSlice.map((item) => item.msg));

        if (isInitialMessagesSnap && !snap.metadata.fromCache) {
          const estJoinServerMs =
            roomSubEnteredAtMs + (clockCalibrated ? estClockOffsetMs : 0);
          for (const item of mergedDocsWithTs) {
            const isRecentOwnGift =
              Boolean(item.msg.giftData) &&
              Boolean(authUid) &&
              (item.msg.user?.uid === authUid || item.msg.user?.id === authUid) &&
              Date.now() - (item.clientCreatedMs || item.createdAtMs) < 30_000;
            const isLiveGiftAfterJoin =
              Boolean(item.msg.giftData) &&
              (isRecentOwnGift ||
                (item.serverCreatedMs > 0 &&
                  item.serverCreatedMs >= estJoinServerMs - 15_000) ||
                (item.clientCreatedMs > 0 &&
                  item.clientCreatedMs >= roomSubEnteredAtMs - 15_000));
            if (!isLiveGiftAfterJoin) {
              triggeredGiftIdsRef.current.add(item.msg.id);
              triggeredGiftIdsRef.current.add(normalizeRoomMessageBaseId(item.msg.id));
            }
          }
          isInitialMessagesSnap = false;
        }
        {
          if (isInitialMessagesSnap && snap.docs.length > 0) {
            for (const item of mergedDocsWithTs) {
              if (
                (item.serverCreatedMs > 0 &&
                  initialBaselineServerMs > 0 &&
                  item.serverCreatedMs <= initialBaselineServerMs) ||
                (item.serverCreatedMs === 0 && item.createdAtMs < roomSubEnteredAtMs - 8_000)
              ) {
                triggeredGiftIdsRef.current.add(item.msg.id);
                triggeredGiftIdsRef.current.add(normalizeRoomMessageBaseId(item.msg.id));
              }
            }
          }
          const isPrivRoom = isPrivateCoupleRoom(latestActiveRoomRef.current);
          const mergedLiveSeats = computeMergedEightSeats(
            liveSubSeatsRef.current,
            liveDocSeatsRef.current,
            livePresenceUsersRef.current,
            authUid,
            isCurrentRoomAdminRef.current,
            getRoomAdminId(latestActiveRoomRef.current)
          );

          for (const item of recentSlice) {
            const msgId = item.msg.id;
            const baseMsgId = normalizeRoomMessageBaseId(msgId);
            const alreadyTriggered =
              triggeredGiftIdsRef.current.has(msgId) ||
              triggeredGiftIdsRef.current.has(baseMsgId);

            // Real-time Birthday Wish Animation for all users in the room
            const isBirthdayWish =
              !alreadyTriggered &&
              Boolean(item.msg.message) &&
              /happy birthday/i.test(item.msg.message) &&
              /🎂|🎈|🎉|🥳/i.test(item.msg.message);

            if (isBirthdayWish && !isPrivRoom && !item.msg.giftData) {
              triggeredGiftIdsRef.current.add(msgId);
              triggeredGiftIdsRef.current.add(baseMsgId);
              const matchedCelebrant =
                (latestActiveRoomRef.current?.seats || [])
                  .find((s) => s.user && isUserBirthdayToday(s.user))?.user ||
                (latestActiveRoomRef.current?.onlineUsers || []).find((u) => isUserBirthdayToday(u)) ||
                (user && isUserBirthdayToday(user) ? user : null);

              if (matchedCelebrant) {
                setBirthdayConfettiData({
                  userName: matchedCelebrant.displayName || 'Member',
                  avatar:
                    matchedCelebrant.frontDP ||
                    matchedCelebrant.avatar ||
                    matchedCelebrant.photoURL ||
                    '',
                });
                try {
                  playSound('birthday');
                } catch {
                  // Audio policy safe
                }
              }
            }

            const gd = item.msg.giftData;
            if (!gd || isPrivRoom) {
              if (!alreadyTriggered) {
                triggeredGiftIdsRef.current.add(msgId);
                triggeredGiftIdsRef.current.add(baseMsgId);
              }
              continue;
            }

            // Skip historical gift messages older than the initial server baseline
            if (
              item.serverCreatedMs > 0 &&
              initialBaselineServerMs > 0 &&
              item.serverCreatedMs < initialBaselineServerMs - 8_000
            ) {
              triggeredGiftIdsRef.current.add(msgId);
              triggeredGiftIdsRef.current.add(baseMsgId);
              continue;
            }

            if (!alreadyTriggered) {
              triggerGiftVisualEffects(
                item.msg,
                item.createdAtMs || Date.now(),
                mergedLiveSeats
              );
            }
          }

          if (!snap.metadata.fromCache) {
            isInitialMessagesSnap = false;
          }
        }
      },
      (error) => {
        const errCode = (error as { code?: string } | null)?.code || 'unknown';
        console.error(
          `Messages listener error (rooms/${liveSubscribedRoomId}/messages):`,
          error
        );
        if (errCode === 'permission-denied') {
          showRoomToast('Room stream permission error — please rejoin room');
        }
      }
    );

    const seatRequestsQuery = query(
      collection(db, 'rooms', liveSubscribedRoomId, 'seatRequests'),
      where('roomId', '==', liveSubscribedRoomId),
      where('visibility', '==', 'public')
    );
    let isInitialRequestsSnap = true;
    const unsubSeatRequests = onSnapshot(
      seatRequestsQuery,
      (snap) => {
        const nowMs = getEstimatedServerNowMs();
        const nextRequests: SeatRequest[] = [];
        for (const reqDoc of snap.docs) {
          const rawData = reqDoc.data() as Record<string, unknown>;
          const parsed = normalizeSeatRequestDoc(rawData, reqDoc.id);
          if (!parsed) continue;
          const hasResolvedServerTs =
            !reqDoc.metadata.hasPendingWrites &&
            rawData.updatedAt instanceof Timestamp;
          const ageMs = nowMs - (parsed.updatedAtMs || parsed.createdAtMs);
          if (hasResolvedServerTs && ageMs > 60 * 60 * 1000) continue;
          nextRequests.push(parsed);
        }
        nextRequests.sort((a, b) => a.createdAtMs - b.createdAtMs);

        if (!isInitialRequestsSnap) {
          for (const req of nextRequests) {
            const key = `${req.requesterUid}:${req.seatNumber}`;
            if (!seenSeatRequestKeysRef.current.has(key) && req.requesterUid !== authUid) {
              playSound('click');
            }
          }
        }
        isInitialRequestsSnap = false;
        seenSeatRequestKeysRef.current = new Set(
          nextRequests.map((r) => `${r.requesterUid}:${r.seatNumber}`)
        );

        setSeatRequests(nextRequests);
        setPendingSeatRequests(nextRequests.map((r) => r.requesterUid));
      },
      (error) => {
        console.warn('Seat requests listener error:', error);
      }
    );

    const pkBattlesQuery = query(
      collection(db, 'pkBattles'),
      where('visibility', '==', 'public'),
      where('roomIds', 'array-contains', liveSubscribedRoomId)
    );
    let isInitialPkSnap = true;
    const unsubPkBattles = onSnapshot(
      pkBattlesQuery,
      (snap) => {
        const nowMs = Date.now();
        const parsedBattles: PkBattleSession[] = [];
        for (const bDoc of snap.docs) {
          const parsed = parsePkBattleDoc(
            bDoc.data() as Record<string, unknown>,
            bDoc.id
          );
          if (parsed) {
            parsedBattles.push(parsed);
          }
        }

        if (!isInitialPkSnap) {
          for (const b of parsedBattles) {
            const prevStatus = seenPkStatusesRef.current.get(b.id);
            if (prevStatus !== b.status) {
              if (
                prevStatus === 'pending' &&
                b.status === 'declined' &&
                b.challengerRoomId === liveSubscribedRoomId
              ) {
                showRoomToast(
                  `${b.targetRoomName} Admin declined the PK Battle request.`
                );
              } else if (prevStatus !== 'active' && b.status === 'active' && b.endsAtMs > nowMs) {
                playSound('win');
                setShowPKBattleModal(false);
                showRoomToast(
                  `⚔️ PK Battle Started! (${formatPkDurationLabel(b.durationSec)})`,
                  3000
                );
              } else if (
                !prevStatus &&
                b.status === 'pending' &&
                b.targetRoomId === liveSubscribedRoomId &&
                nowMs - b.createdAtMs <= 5 * 60 * 1000
              ) {
                playSound('click');
              }
            }
          }
        }

        isInitialPkSnap = false;
        const nextStatusMap = new Map<string, string>();
        for (const b of parsedBattles) {
          nextStatusMap.set(b.id, b.status);
        }
        seenPkStatusesRef.current = nextStatusMap;

        const activeList = parsedBattles
          .filter((b) => b.status === 'active' && b.endsAtMs > nowMs)
          .sort((a, b) => b.startedAtMs - a.startedAtMs);
        const latestActive = activeList[0] || null;

        const pendingFresh = parsedBattles
          .filter(
            (b) => b.status === 'pending' && nowMs - b.createdAtMs <= 5 * 60 * 1000
          )
          .sort((a, b) => b.createdAtMs - a.createdAtMs);

        const latestIncoming = latestActive
          ? null
          : pendingFresh.find((b) => b.targetRoomId === liveSubscribedRoomId) || null;
        const latestOutgoing = latestActive
          ? null
          : pendingFresh.find((b) => b.challengerRoomId === liveSubscribedRoomId) ||
            null;

        setActivePkBattle(latestActive);
        setIncomingPkRequest(latestIncoming);
        setOutgoingPkRequest(latestOutgoing);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'pkBattles');
      }
    );

    const coHostsQuery = query(
      collection(db, 'rooms', liveSubscribedRoomId, 'coHosts'),
      where('roomId', '==', liveSubscribedRoomId),
      where('visibility', '==', 'public')
    );
    const unsubCoHosts = onSnapshot(
      coHostsQuery,
      (snap) => {
        const nextCoHosts: RoomCoHost[] = [];
        for (const cDoc of snap.docs) {
          const parsed = normalizeRoomCoHostDoc(
            cDoc.data() as Record<string, unknown>,
            cDoc.id
          );
          if (parsed) nextCoHosts.push(parsed);
        }
        nextCoHosts.sort((a, b) => a.createdAtMs - b.createdAtMs);
        setRoomCoHosts(nextCoHosts);
      },
      (error) => {
        handleFirestoreError(
          error,
          OperationType.LIST,
          `rooms/${liveSubscribedRoomId}/coHosts`
        );
      }
    );

    const reportsQuery = query(
      collection(db, 'rooms', liveSubscribedRoomId, 'reports'),
      where('roomId', '==', liveSubscribedRoomId),
      where('visibility', '==', 'public')
    );
    const unsubReports = onSnapshot(
      reportsQuery,
      (snap) => {
        const nextReports: RoomUserReport[] = [];
        for (const rDoc of snap.docs) {
          const parsed = normalizeRoomUserReportDoc(
            rDoc.data() as Record<string, unknown>,
            rDoc.id
          );
          if (parsed) nextReports.push(parsed);
        }
        nextReports.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setRoomReports(nextReports);
      },
      (error) => {
        handleFirestoreError(
          error,
          OperationType.LIST,
          `rooms/${liveSubscribedRoomId}/reports`
        );
      }
    );

    const blockedUsersQuery = query(
      collection(db, 'rooms', liveSubscribedRoomId, 'blockedUsers'),
      where('roomId', '==', liveSubscribedRoomId),
      where('visibility', '==', 'public')
    );
    const unsubBlockedUsers = onSnapshot(
      blockedUsersQuery,
      (snap) => {
        const nextBlocked: RoomBlockedUser[] = [];
        for (const bDoc of snap.docs) {
          const parsed = normalizeRoomBlockedUserDoc(
            bDoc.data() as Record<string, unknown>,
            bDoc.id
          );
          if (parsed) nextBlocked.push(parsed);
        }
        nextBlocked.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setRoomBlockedUsers(nextBlocked);
      },
      (error) => {
        handleFirestoreError(
          error,
          OperationType.LIST,
          `rooms/${liveSubscribedRoomId}/blockedUsers`
        );
      }
    );

    return () => {
      if (roomGiftFallbackTimer) clearTimeout(roomGiftFallbackTimer);
      unsubRoom();
      unsubSeats();
      unsubPresence();
      unsubMessages();
      unsubSeatRequests();
      unsubPkBattles();
      unsubCoHosts();
      unsubReports();
      unsubBlockedUsers();
      deletedExpiredMsgIdsRef.current.clear();
      serverCreatedMsgIdsRef.current.clear();
      setMessages([]);
      setSeatRequests([]);
      setPendingSeatRequests([]);
      seenSeatRequestKeysRef.current = new Set();
      setActivePkBattle(null);
      setIncomingPkRequest(null);
      setOutgoingPkRequest(null);
      seenPkStatusesRef.current = new Map();
      setRoomCoHosts([]);
      setRoomReports([]);
      setRoomBlockedUsers([]);
    };
  }, [authUid, liveSubscribedRoomId]);

  // Automatic 24-Hour Comment Expiry Sweep (deletes & hides any gift or simple comment >= 24h old)
  useEffect(() => {
    if (!authUid || !liveSubscribedRoomId) return;
    const sweepExpiredRoomComments = () => {
      if (!hasCalibratedServerClock()) return;
      const estServerNow = getEstimatedServerNowMs();
      const expiredFirestoreIds: string[] = [];

      setMessages((prev) => {
        let removedAny = false;
        const next = prev.filter((m) => {
          const ts = typeof m.createdAtMs === 'number' && m.createdAtMs > 0 ? m.createdAtMs : 0;
          if (!ts) return true;
          const isExpired = estServerNow - ts >= ROOM_MESSAGE_TTL_MS;
          if (isExpired) {
            removedAny = true;
            const baseId = normalizeRoomMessageBaseId(m.id);
            frozenRoomMessagesRef.current.delete(baseId);
            sessionSentMessagesRef.current.delete(baseId);
            stableMsgOrderRef.current.delete(baseId);
            if (
              !baseId.startsWith('system-center') &&
              serverCreatedMsgIdsRef.current.has(m.id) &&
              estServerNow - ts >= ROOM_MESSAGE_TTL_MS + 30_000 &&
              !deletedExpiredMsgIdsRef.current.has(m.id)
            ) {
              deletedExpiredMsgIdsRef.current.add(m.id);
              expiredFirestoreIds.push(m.id);
            }
            return false;
          }
          return true;
        });
        return removedAny ? next : prev;
      });

      if (expiredFirestoreIds.length > 0) {
        void deleteExpiredRoomMessagesInFirestore(
          liveSubscribedRoomId,
          expiredFirestoreIds
        );
      }
    };

    const initialTimerId = window.setTimeout(sweepExpiredRoomComments, 2_500);
    const timerId = window.setInterval(sweepExpiredRoomComments, 30_000);
    return () => {
      window.clearTimeout(initialTimerId);
      window.clearInterval(timerId);
    };
  }, [authUid, liveSubscribedRoomId]);

  // Enforce real-time room block: eject non-admin user immediately if added to blockedUsers
  useEffect(() => {
    if (!liveSubscribedRoomId || isCurrentRoomAdmin) return;
    const isSelfBlocked = roomBlockedUsers.some(
      (b) =>
        (currentUserId && b.uid === currentUserId) ||
        (authUid && b.uid === authUid)
    );
    if (!isSelfBlocked) return;

    const blockedRoomId = liveSubscribedRoomId;
    if (authUid) {
      void stopRoomMusicIfOwnerInFirestore(blockedRoomId, authUid);
      void leaveRoomCompletelyInFirestore(blockedRoomId, authUid);
    }
    approvedSeatedInSessionRef.current = false;
    requestedSeatInSessionAtMsRef.current = 0;
    prevApprovedSeatIdRef.current = null;
    activeJoinedRoomRef.current = null;
    setShowOnlineUsersModal(false);
    setShowSeatRequestsModal(false);
    setAdminSheetUser(null);
    setSelectedUserForModal(null);
    setShowGiftMenu(false);
    setIsInRoom(false);
    setIsRoomMinimized(false);
    setActiveRoom(null);
    setActivePage('stage');
    showRoomToast('You have been blocked from this room by Admin');
  }, [authUid, currentUserId, isCurrentRoomAdmin, liveSubscribedRoomId, roomBlockedUsers]);

  useEffect(() => {
    if (!liveSubscribedRoomId) {
      prevApprovedSeatIdRef.current = null;
      return;
    }
    const currentSeatNum = myActiveSeat?.id ?? null;
    if (!isCurrentRoomAdmin && currentSeatNum !== null) {
      const liveSeatedUid = auth.currentUser?.uid || authUid;
      if (liveSeatedUid) {
        requestedSeatInSessionAtMsRef.current = 0;
        setSeatRequests((prev) =>
          prev.some((r) => r.requesterUid === liveSeatedUid)
            ? prev.filter((r) => r.requesterUid !== liveSeatedUid)
            : prev
        );
        setPendingSeatRequests((prev) =>
          prev.includes(liveSeatedUid) ? prev.filter((uid) => uid !== liveSeatedUid) : prev
        );
        void cancelSeatRequestInFirestore(liveSubscribedRoomId, liveSeatedUid);
      }
      if (prevApprovedSeatIdRef.current !== currentSeatNum) {
        playSound('join');
        showRoomToast(`🎉 Admin accepted your request! Joined Seat #${currentSeatNum}`);
        if (!myActiveSeat?.isMuted) {
          void requestLiveMicStream();
        }
      }
    }
    prevApprovedSeatIdRef.current = currentSeatNum;
  }, [
    liveSubscribedRoomId,
    myActiveSeat?.id,
    myActiveSeat?.isMuted,
    isCurrentRoomAdmin,
  ]);

  // 2b. Dedicated Room Online Presence & Occupied Seat Heartbeat (every 25s + tab focus)
  useEffect(() => {
    if (!authUid || !liveSubscribedRoomId) return;

    const pushHeartbeat = () => {
      const currentU = latestUserRef.current;
      if (!currentU) return;
      void upsertRoomPresenceInFirestore(liveSubscribedRoomId, currentU, authUid);
      const activeSeat = myActiveSeatRef.current;
      if (
        activeSeat &&
        (isCurrentRoomAdminRef.current || approvedSeatedInSessionRef.current)
      ) {
        void refreshOwnSeatHeartbeatInFirestore({
          roomId: liveSubscribedRoomId,
          seatNumber: activeSeat.id,
          user: currentU,
          authUid,
          isMuted: effectiveIsMutedRef.current,
        });
      }
    };

    pushHeartbeat();
    const intervalId = setInterval(pushHeartbeat, 25_000);
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        pushHeartbeat();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [authUid, liveSubscribedRoomId]);

  // Clean up room seat, music & presence if browser tab closes while inside a room
  useEffect(() => {
    if (!authUid || !liveSubscribedRoomId) return;
    const handleUnload = () => {
      void stopRoomMusicIfOwnerInFirestore(liveSubscribedRoomId, authUid);
      void leaveRoomCompletelyInFirestore(liveSubscribedRoomId, authUid);
    };
    window.addEventListener('beforeunload', handleUnload);
    return () => window.removeEventListener('beforeunload', handleUnload);
  }, [authUid, liveSubscribedRoomId]);

  const handleUpdateUser = (updated: Partial<User>) => {
    if (!user) return;
    const normalizedPatch: Partial<User> = { ...updated };

    const canonicalUpdatedDisplayName =
      typeof updated.displayName === 'string' && updated.displayName.length > 0
        ? updated.displayName
        : typeof updated.name === 'string' && updated.name.length > 0
          ? updated.name
          : undefined;

    if (canonicalUpdatedDisplayName !== undefined) {
      normalizedPatch.displayName = canonicalUpdatedDisplayName;
      normalizedPatch.name = canonicalUpdatedDisplayName;
    }

    if ('frontDP' in updated && updated.frontDP !== undefined && !('avatar' in updated)) {
      normalizedPatch.avatar =
        updated.frontDP ||
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
          canonicalUpdatedDisplayName || user.displayName || user.name || 'User'
        )}`;
    } else if ('avatar' in updated && updated.avatar !== undefined && !('frontDP' in updated)) {
      normalizedPatch.frontDP = updated.avatar;
    }

    if ('backDP' in updated && updated.backDP !== undefined && !('coverPhoto' in updated)) {
      normalizedPatch.coverPhoto = updated.backDP;
    } else if ('coverPhoto' in updated && updated.coverPhoto !== undefined && !('backDP' in updated)) {
      normalizedPatch.backDP = updated.coverPhoto;
    }

    const resolvedFinalDisplayName =
      canonicalUpdatedDisplayName ?? user.displayName ?? user.name;
    const nextUser: User = {
      ...user,
      ...normalizedPatch,
      displayName: resolvedFinalDisplayName,
      name: resolvedFinalDisplayName,
    };

    const myResolvedUid = auth.currentUser?.uid || authUid || user.uid || user.id;

    // Clear stale local cached name/profile immediately so refresh or re-reads never show old name
    try {
      localStorage.removeItem('nugget_current_user');
      if (myResolvedUid) {
        localStorage.removeItem(`nugget_user_profile_${myResolvedUid}`);
      }
      if (user.id && user.id !== myResolvedUid) {
        localStorage.removeItem(`nugget_user_profile_${user.id}`);
      }
    } catch {
      // Ignore storage restrictions
    }

    latestUserRef.current = nextUser;
    setUser(nextUser);
    if (authUid) {
      void upsertUserProfileInFirestore(nextUser, authUid);
      void syncUserDpInRoomsFirestore({
        user: nextUser,
        authUid,
        activeRoomId: activeRoom?.id || null,
      });
    }

    // Keep live refs & messages synced immediately without refresh
    for (const [sNum, sVal] of liveSubSeatsRef.current.entries()) {
      if (
        sVal.status === 'occupied' &&
        sVal.user &&
        (sVal.user.id === user.id ||
          sVal.user.uid === myResolvedUid ||
          sVal.userId === myResolvedUid ||
          sVal.userId === user.id)
      ) {
        liveSubSeatsRef.current.set(sNum, {
          ...sVal,
          user: { ...sVal.user, ...normalizedPatch },
        });
      }
    }
    livePresenceUsersRef.current = livePresenceUsersRef.current.map((u) =>
      u.id === user.id || u.uid === myResolvedUid
        ? { ...u, ...normalizedPatch }
        : u
    );
    setMessages((prev) =>
      prev.map((m) =>
        m.user &&
        (m.user.id === user.id ||
          m.user.uid === myResolvedUid ||
          m.user.id === myResolvedUid)
          ? { ...m, user: { ...m.user, ...normalizedPatch } }
          : m
      )
    );

    setRooms((prevRooms) =>
      prevRooms.map((r) => {
        const rAdminId = getRoomAdminId(r);
        const isMyRoom = Boolean(
          (rAdminId && (rAdminId === myResolvedUid || rAdminId === user.id)) ||
            r.hostUid === myResolvedUid ||
            r.hostId === user.id
        );
        return {
          ...r,
          adminName: isMyRoom && nextUser.displayName ? nextUser.displayName : r.adminName,
          adminPhoto: isMyRoom ? nextUser.avatar : r.adminPhoto,
          backgroundUrl:
            isMyRoom && nextUser.backDP !== undefined
              ? nextUser.backDP || r.backgroundUrl
              : r.backgroundUrl,
          seats: r.seats.map((seat) =>
            seat.user?.id === user.id ||
            seat.user?.uid === myResolvedUid ||
            seat.userId === myResolvedUid ||
            seat.userId === user.id
              ? { ...seat, user: { ...seat.user!, ...normalizedPatch } }
              : seat
          ),
        };
      })
    );

    if (activeRoom) {
      setActiveRoom((prevRoom) => {
        if (!prevRoom) return null;
        const prevRoomAdminId = getRoomAdminId(prevRoom);
        const isMyActiveRoom = Boolean(
          (prevRoomAdminId &&
            (prevRoomAdminId === myResolvedUid || prevRoomAdminId === user.id)) ||
            prevRoom.hostUid === myResolvedUid ||
            prevRoom.hostId === user.id
        );
        return {
          ...prevRoom,
          adminName:
            isMyActiveRoom && nextUser.displayName ? nextUser.displayName : prevRoom.adminName,
          adminPhoto: isMyActiveRoom ? nextUser.avatar : prevRoom.adminPhoto,
          backgroundUrl:
            isMyActiveRoom && nextUser.backDP !== undefined
              ? nextUser.backDP || prevRoom.backgroundUrl
              : prevRoom.backgroundUrl,
          onlineUsers: (prevRoom.onlineUsers || []).map((u) =>
            u.id === user.id || u.uid === myResolvedUid
              ? { ...u, ...normalizedPatch }
              : u
          ),
          seats: prevRoom.seats.map((seat) => {
            if (
              seat.user?.id === user.id ||
              seat.user?.uid === myResolvedUid ||
              seat.userId === myResolvedUid ||
              seat.userId === user.id
            ) {
              return {
                ...seat,
                user: { ...seat.user!, ...normalizedPatch },
              };
            }
            return seat;
          }),
        };
      });
    }
  };

  const handleGoogleLogin = (selectedAccount?: SelectedGoogleAccount) => {
    const activeFbUser = auth.currentUser;
    if (!activeFbUser || activeFbUser.isAnonymous || !activeFbUser.uid) {
      // Require genuine interactive Firebase Google authentication; never construct unauthenticated profiles
      interactiveSessionUidRef.current = null;
      setShowProfileSettingsModal(false);
      setAuthUid(null);
      setUser(null);
      return;
    }

    const resolvedUid = activeFbUser.uid;
    const providerDataSnapshot = activeFbUser.providerData;
    const resolvedEmail =
      activeFbUser.email ||
      providerDataSnapshot?.[0]?.email ||
      selectedAccount?.email ||
      '';
    const isPrimary = isPrimaryAdminIdentity(resolvedEmail, providerDataSnapshot);
    const resolvedNumericId = computeDeterministicNumericId(
      resolvedUid,
      resolvedEmail,
      providerDataSnapshot
    );

    // Persist authenticated UID in localStorage so closing & reopening the app keeps user signed in
    interactiveSessionUidRef.current = resolvedUid;
    markExplicitGoogleSessionUid(resolvedUid);
    try {
      localStorage.removeItem('nugget_current_user');
      localStorage.removeItem('nugget_credential_manager_authed');
      localStorage.removeItem(`nugget_user_profile_${resolvedUid}`);
    } catch {
      // Ignore storage restrictions
    }

    const primarySelectedDisplayName =
      activeFbUser.displayName ||
      selectedAccount?.name ||
      PRIMARY_GOOGLE_USER.displayName ||
      'Official Host';
    const memberSelectedDisplayName =
      activeFbUser.displayName || selectedAccount?.name || 'Google User';

    const authenticatedUser: User = isPrimary
      ? {
          ...PRIMARY_GOOGLE_USER,
          id: resolvedUid,
          uid: resolvedUid,
          numericId: '187959',
          name: primarySelectedDisplayName,
          displayName: primarySelectedDisplayName,
          avatar:
            activeFbUser.photoURL || selectedAccount?.avatar || PRIMARY_GOOGLE_USER.avatar,
          email: resolvedEmail,
          googleEmail: resolvedEmail,
          boundEmail: resolvedEmail,
          isGoogleUser: true,
        }
      : {
          id: resolvedUid,
          uid: resolvedUid,
          numericId: resolvedNumericId,
          name: memberSelectedDisplayName,
          displayName: memberSelectedDisplayName,
          role: 'user',
          level: 1,
          coins: 5000,
          avatar:
            activeFbUser.photoURL ||
            selectedAccount?.avatar ||
            `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
              activeFbUser.displayName || selectedAccount?.name || 'GU'
            )}`,
          coverPhoto:
            'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=1000&q=80',
          ownedFrames: [],
          ownedBubbles: ['default_purple'],
          equippedBubble: 'default_purple',
          loginStreak: 1,
          followers: [],
          following: [],
          bio: 'Living in the moment with Nugget Chat live rooms! 🎧',
          gender: 'secret',
          age: 22,
          country: 'India',
          countryFlag: '🇮🇳',
          language: 'Hindi (हिन्दी)',
          email: resolvedEmail,
          googleEmail: resolvedEmail,
          boundEmail: resolvedEmail,
          isGoogleUser: true,
        };

    setAuthUid(resolvedUid);
    setUser((prev) => (prev && prev.uid === resolvedUid ? prev : authenticatedUser));
    playSound('win');

    void ensureDefaultRoomsSeeded(resolvedUid, resolvedEmail, providerDataSnapshot);
    void fetchUserProfileFromFirestore(resolvedUid)
      .then((remoteProf) => {
        if (interactiveSessionUidRef.current !== resolvedUid) return;
        if (remoteProf) {
          setUser((prev) => {
            const base = prev && prev.uid === resolvedUid ? prev : authenticatedUser;
            return {
              ...base,
              ...remoteProf,
              id: resolvedUid,
              uid: resolvedUid,
              avatar: remoteProf.avatar || base.avatar,
              frontDP:
                remoteProf.frontDP !== undefined
                  ? remoteProf.frontDP
                  : base.frontDP || base.avatar,
              backDP:
                remoteProf.backDP !== undefined
                  ? remoteProf.backDP
                  : base.backDP ?? base.coverPhoto,
              coverPhoto:
                remoteProf.backDP !== undefined
                  ? remoteProf.backDP
                  : remoteProf.coverPhoto !== undefined
                    ? remoteProf.coverPhoto
                    : base.coverPhoto,
            };
          });
        } else {
          void upsertUserProfileInFirestore(authenticatedUser, resolvedUid);
        }
      })
      .catch(() => {
        // Live Firestore listener on users/{authUid} handles reconnection
      });

    void fetchFollowingUsersFromFirestore(resolvedUid)
      .then((followedUsers) => {
        if (interactiveSessionUidRef.current !== resolvedUid) return;
        setFollowingUsers(followedUsers);
        const followedIds = followedUsers
          .map((u) => u.uid || u.id)
          .filter(Boolean);
        setUser((prev) =>
          prev && prev.uid === resolvedUid ? { ...prev, following: followedIds } : prev
        );
      })
      .catch(() => {
        // Non-fatal offline fallback
      });
  };

  const handleLogout = async () => {
    playSound('click');
    const userEmail = user?.googleEmail || user?.email;
    const previousAuthUid = authUid;
    const previousRoomId = activeRoom?.id || activeJoinedRoomRef.current;
    interactiveSessionUidRef.current = null;

    // Close all modals, overlays, and room/music playback immediately
    stopMusicTrackCompletely(false);
    setShowProfileSettingsModal(false);
    setSelectedUserForModal(null);
    setAdminSheetUser(null);
    setSeatActionUser(null);
    setShowOnlineUsersModal(false);
    setShowGiftMenu(false);
    setSelectedGiftReceiver(null);
    setActiveGiftEvent(null);
    setShowWalletModal(false);
    setShowOwnerCoinRequestsModal(false);
    setMyCoinRequests([]);
    setOwnerPendingCoinRequests([]);
    setRejectedCoinAlert(null);
    seenMyCoinReqStatusRef.current.clear();
    seenOwnerPendingCoinReqIdsRef.current.clear();
    setShowDailyLoginModal(false);
    setShowRoomTasksModal(false);
    setShowHostHubModal(false);
    setShowFrameStoreModal(false);
    setShowCreateModal(false);
    setShowRoomExitModal(false);
    setShowMicPermissionModal(false);
    setPendingSeatIdForMic(null);
    setShowSeatRequestsModal(false);
    setShowMusicModal(false);
    setShowMediaPermissionModal(false);
    setShowPKBattleModal(false);
    setActivePkBattle(null);
    setActiveLiveReaction(null);
    setActiveStageEffect(null);
    setPendingDeepLinkRoomId(null);

    try {
      if (previousAuthUid && previousRoomId && (isInRoom || isRoomMinimized)) {
        await Promise.race([
          Promise.allSettled([
            stopRoomMusicIfOwnerInFirestore(previousRoomId, previousAuthUid),
            leaveRoomCompletelyInFirestore(previousRoomId, previousAuthUid),
          ]),
          new Promise<void>((resolve) => window.setTimeout(resolve, 1500)),
        ]);
      }

      // 1. Firebase se logout
      if (getApps().length > 0) {
        try {
          await signOut(auth);
        } catch {
          // Ignore if Firebase auth session is already signed out
        }
      }

      // 2. Google & Native Google Sign-In / Credential Manager se bhi logout & disconnect
      try {
        await cleanupGoogleIdentitySession(userEmail);
      } catch {
        // Ignore cleanup errors
      }

      try {
        if (typeof window !== 'undefined' && navigator.credentials?.preventSilentAccess) {
          await navigator.credentials.preventSilentAccess();
        }
      } catch {
        // Ignore in unsupported browsers
      }
    } finally {
      // 3. Phone/browser me save saari ID aur caches clear karo
      clearExplicitGoogleSession();

      // 4. Login screen pe bhejo aur peeche wali saari screen/state band karo
      clearSessionMessagesForRoom();
      setMessages([]);
      setPendingSeatRequests([]);
      setSeatRequests([]);
      setRoomCoHosts([]);
      setRoomReports([]);
      setRoomBlockedUsers([]);
      adminClaimingSeatRef.current = null;
      adminIntentionallyLeftSeatRef.current = false;
      activeJoinedRoomRef.current = null;
      setFollowingUsers([]);
      setDmBlockedUsers([]);
      setConversations([]);
      setDmMessages([]);
      setActiveDMPartner(null);
      setActiveRoom(null);
      setIsInRoom(false);
      setIsRoomMinimized(false);
      setShowSplash(false);
      setActivePage('stage');
      setAuthUid(null);
      setUser(null);
      setIsAuthChecking(false);

      if (typeof window !== 'undefined') {
        try {
          window.history.replaceState({}, '', '/');
        } catch {
          // Ignore history errors
        }
      }
    }
  };

  const checkAdminInRoom = async (
    targetRoomOverride?: Chatroom | null
  ): Promise<boolean> => {
    const targetRoom = targetRoomOverride || activeRoom;
    if (!targetRoom?.id) return false;

    // If current user IS this room's Admin and is already seated or actively claiming Seat 1, never strip them
    const targetAdminIds = getRoomAdminIds(targetRoom);
    const adminLiveOnSubSeat =
      activeRoom?.id === targetRoom.id &&
      Array.from(liveSubSeatsRef.current.values()).some((s) => {
        if (s.status !== 'occupied' || !s.userId || isMockSeedUserId(s.userId)) return false;
        return s.id === 1 || targetAdminIds.includes(s.userId);
      });
    if (
      isUserAdminOfRoom(targetRoom) &&
      activeRoom?.id === targetRoom.id &&
      (Boolean(myActiveSeatRef.current) ||
        adminLiveOnSubSeat ||
        Boolean(
          adminClaimingSeatRef.current &&
            adminClaimingSeatRef.current.roomId === targetRoom.id &&
            Date.now() < adminClaimingSeatRef.current.untilMs
        ))
    ) {
      return true;
    }

    try {
      const liveStillInRoom = await checkFirestoreAdminInRoom(targetRoom.id, targetRoom);
      if (!liveStillInRoom) {
        const stripAbsentAdmin = (rm: Chatroom): Chatroom => ({
          ...rm,
          adminPresent: false,
          seats: rm.seats.map((s) => {
            const occId = s.userId || s.user?.uid || s.user?.id || '';
            if (s.id === 1 || (occId && targetAdminIds.includes(occId))) {
              return {
                ...s,
                status: 'empty',
                userId: null,
                numericId: null,
                user: null,
                isSpeaking: false,
                isLocked: false,
              };
            }
            return s;
          }),
        });
        setActiveRoom((prev) =>
          prev && prev.id === targetRoom.id ? stripAbsentAdmin(prev) : prev
        );
        setRooms((prev) =>
          prev.map((r) => (r.id === targetRoom.id ? stripAbsentAdmin(r) : r))
        );
      }
      return liveStillInRoom;
    } catch {
      return Boolean(adminLiveOnSubSeat || !getRoomLockState(targetRoom).isRoomLocked);
    }
  };

  const executeTakeSeat = async (
    seatId: number,
    forceMuted?: boolean,
    skipFreshAdminCheck = false
  ) => {
    if (!activeRoom || !user) return;
    // Regular users NEVER directly occupy a seat; only Room Admin can directly take a seat.
    if (!isCurrentRoomAdmin) {
      return;
    }
    if (!skipFreshAdminCheck && seatId !== 1 && isRoomLocked) {
      showRoomToast('Tap Seat 1 first to unlock your room');
      return;
    }
    const seatMuted = forceMuted !== undefined ? forceMuted : !hasMicPermission ? true : isMuted;
    setIsMuted(seatMuted);
    void unlockRoomAudio();
    if (!seatMuted) {
      void requestLiveMicStream();
    }

    const targetRoomSnapshot = activeRoom;
    const targetRoomId = targetRoomSnapshot.id;
    const resolvedSelfUid = auth.currentUser?.uid || authUid || user.uid || user.id;

    adminIntentionallyLeftSeatRef.current = false;
    adminClaimingSeatRef.current = {
      roomId: targetRoomId,
      seatId,
      untilMs: Date.now() + 12_000,
    };

    const applyAdminSeatLocally = (rm: Chatroom): Chatroom => ({
      ...rm,
      adminPresent: true,
      seats: rm.seats.map((seat) => {
        if (seat.id === seatId) {
          return {
            ...seat,
            status: 'occupied',
            userId: resolvedSelfUid,
            numericId: getUserDisplayId(user),
            user,
            isSpeaking: !seatMuted,
            isMuted: seatMuted,
            isLocked: false,
          };
        }
        if (
          seat.user?.id === user.id ||
          seat.userId === user.id ||
          seat.userId === resolvedSelfUid ||
          seat.user?.uid === resolvedSelfUid
        ) {
          return {
            ...seat,
            status: 'empty',
            userId: null,
            numericId: null,
            user: null,
            isSpeaking: false,
            isMuted: false,
          };
        }
        return seat;
      }),
    });

    const nowSeatMs = Date.now();
    for (const [sNum, existingSub] of liveSubSeatsRef.current.entries()) {
      if (
        existingSub.userId === resolvedSelfUid ||
        existingSub.user?.uid === resolvedSelfUid ||
        existingSub.user?.id === user.id
      ) {
        liveSubSeatsRef.current.set(sNum, {
          ...existingSub,
          status: 'empty',
          userId: null,
          numericId: null,
          user: null,
          isSpeaking: false,
          isMuted: false,
          updatedAtMs: nowSeatMs,
          clientUpdatedAtMs: nowSeatMs,
        });
      }
    }
    liveSubSeatsRef.current.set(seatId, {
      id: seatId,
      status: 'occupied',
      userId: resolvedSelfUid,
      numericId: getUserDisplayId(user),
      user,
      isSpeaking: !seatMuted,
      isMuted: seatMuted,
      isLocked: false,
      updatedAtMs: nowSeatMs,
      clientUpdatedAtMs: nowSeatMs,
    });

    setActiveRoom((prev) => (prev ? applyAdminSeatLocally(prev) : null));
    setRooms((prev) =>
      prev.map((rm) => (rm.id === targetRoomId ? applyAdminSeatLocally(rm) : rm))
    );

    const msg: Message = {
      id: `msg-${Date.now()}-${user.id.slice(0, 6)}`,
      user: buildImmutableRoomMessageUser(user, resolvedSelfUid),
      message: `joined Seat ${seatId}! 🎙️`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAtMs: Date.now(),
    };

    const liveAuthUid = auth.currentUser?.uid || authUid;
    if (liveAuthUid) {
      const isAdminSeatSender = isUserAdminOfRoom(targetRoomSnapshot);
      void joinOrClaimSeatInFirestore({
        roomId: targetRoomId,
        roomFallback: targetRoomSnapshot,
        user,
        authUid: liveAuthUid,
        preferredSeatId: seatId,
        initialMuted: seatMuted,
      })
        .then((claimedSeatNum) => {
          if (claimedSeatNum !== null) {
            void sendRoomMessageInFirestore({
              roomId: targetRoomId,
              msg,
              senderUser: user,
              authUid: liveAuthUid,
              isPrivateRoom: isPrivateCoupleRoom(targetRoomSnapshot),
              roomFallback: targetRoomSnapshot,
              isRoomAdminHint: isAdminSeatSender,
            })
              .then((ok) => {
                if (ok && activeJoinedRoomRef.current === targetRoomId) {
                  recordSessionRoomMessage(targetRoomId, msg);
                }
              })
              .catch(() => {});
          } else if (adminClaimingSeatRef.current?.roomId === targetRoomId) {
            adminClaimingSeatRef.current = null;
          }
        })
        .catch(() => {
          if (adminClaimingSeatRef.current?.roomId === targetRoomId) {
            adminClaimingSeatRef.current = null;
          }
        });
    } else {
      recordSessionRoomMessage(targetRoomId, msg);
    }
  };

  // Self-healing Admin Seat 1 entry: if Room Admin is inside their room and unseated (unless they intentionally left seat),
  const isAdminSeated = Boolean(myActiveSeat);

  // Automatically claim Seat 1 and unlock the room.
  useEffect(() => {
    if (
      !authUid ||
      !liveSubscribedRoomId ||
      !activeRoom ||
      activeRoom.id !== liveSubscribedRoomId ||
      !user ||
      !isCurrentRoomAdmin ||
      isAdminSeated ||
      adminIntentionallyLeftSeatRef.current
    ) {
      return;
    }
    const claiming = adminClaimingSeatRef.current;
    if (claiming && claiming.roomId === liveSubscribedRoomId && Date.now() < claiming.untilMs) {
      return;
    }
    const elapsed = Date.now() - lastAdminAutoClaimAtMsRef.current;
    const delayMs = elapsed >= 3500 ? 150 : 3500 - elapsed;
    const timerId = window.setTimeout(() => {
      if (
        !auth.currentUser ||
        activeJoinedRoomRef.current !== liveSubscribedRoomId ||
        !isCurrentRoomAdminRef.current ||
        myActiveSeatRef.current ||
        adminIntentionallyLeftSeatRef.current
      ) {
        return;
      }
      lastAdminAutoClaimAtMsRef.current = Date.now();
      void executeTakeSeat(1, !hasMicPermission, true);
    }, delayMs);

    return () => window.clearTimeout(timerId);
  }, [
    authUid,
    liveSubscribedRoomId,
    activeRoom?.id,
    isCurrentRoomAdmin,
    isAdminSeated,
    user?.id,
    hasMicPermission,
  ]);

  const handleTakeSeat = async (seatId: number, micReadyOverride?: boolean) => {
    if (!activeRoom || !user) return;
    // Non-admin users can ONLY send a request via the active dynamic Request slot (Seats 2–8), and only when unseated
    if (!isCurrentRoomAdmin) {
      if (seatId < 2 || seatId > 8 || myActiveSeat) {
        return;
      }
    }
    void unlockRoomAudio();

    const effectiveMicReady =
      micReadyOverride !== undefined ? micReadyOverride : hasMicPermission;

    // Admin directly sits on Seat 1 (or chosen seat) immediately without ever blocking on mic modal
    if (isCurrentRoomAdmin) {
      const targetAdminSeatId = isRoomLocked ? 1 : seatId;
      const targetRoomId = activeRoom.id;
      void executeTakeSeat(targetAdminSeatId, !effectiveMicReady, true);

      // Acquire mic in background if not yet granted and unmute Seat 1 automatically on success
      if (!effectiveMicReady && micReadyOverride === undefined) {
        void requestLiveMicStream().then((granted) => {
          if (!granted || activeJoinedRoomRef.current !== targetRoomId) return;
          setHasMicPermission(true);
          localStorage.setItem('nugget_mic_permission', 'true');
          setIsMuted(false);
          setActiveRoom((prev) => {
            if (!prev || prev.id !== targetRoomId) return prev;
            return {
              ...prev,
              seats: prev.seats.map((s) =>
                s.id === targetAdminSeatId && s.status === 'occupied'
                  ? { ...s, isMuted: false, isSpeaking: true }
                  : s
              ),
            };
          });
          const liveAuthUid = auth.currentUser?.uid || authUid;
          if (liveAuthUid) {
            void setSeatMutedInFirestore(
              targetRoomId,
              targetAdminSeatId,
              liveAuthUid,
              false
            );
          }
        });
      }
      return;
    }

    // SOLE Regular User Seat Entry Point: Manual touch on dynamic Request slot -> Seat Request -> Admin Approval
    const clampedRequestSeat = Math.min(8, Math.max(2, Math.floor(seatId)));
    const liveAuthUid = auth.currentUser?.uid || authUid;
    if (!liveAuthUid) {
      showRoomToast('Please sign in again to send a seat request');
      return;
    }

    const nowMs = Date.now();
    const optimisticRequest: SeatRequest = {
      id: liveAuthUid,
      roomId: activeRoom.id,
      requesterUid: liveAuthUid,
      seatNumber: clampedRequestSeat,
      micReady: effectiveMicReady,
      user,
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
    };
    setSeatRequests((prev) => {
      const filtered = prev.filter((r) => r.requesterUid !== liveAuthUid);
      return [...filtered, optimisticRequest];
    });
    setPendingSeatRequests((prev) =>
      prev.includes(liveAuthUid) ? prev : [...prev, liveAuthUid]
    );

    if (requestedSeatInSessionAtMsRef.current === 0) {
      requestedSeatInSessionAtMsRef.current = Date.now();
    }
    try {
      await requestSeatInFirestore({
        roomId: activeRoom.id,
        seatNumber: clampedRequestSeat,
        user,
        authUid: liveAuthUid,
        micReady: effectiveMicReady,
      });
      if (micReadyOverride === undefined) {
        showRoomToast('✋ Request bhej di! Admin / Host accept karega');
      }
    } catch (err) {
      console.error('Seat request failed:', err);
      setSeatRequests((prev) => prev.filter((r) => r.requesterUid !== liveAuthUid));
      setPendingSeatRequests((prev) => prev.filter((uid) => uid !== liveAuthUid));
      requestedSeatInSessionAtMsRef.current = 0;
      showRoomToast('Seat request send nahi hui — please try again');
      return;
    }

    if (!hasMicPermission && micReadyOverride === undefined) {
      setPendingSeatIdForMic(seatId);
      setShowMicPermissionModal(true);
    }
  };

  const handleCancelMySeatRequest = async () => {
    if (!activeRoom || !authUid) return;
    requestedSeatInSessionAtMsRef.current = 0;
    setSeatRequests((prev) => prev.filter((r) => r.requesterUid !== authUid));
    setPendingSeatRequests((prev) => prev.filter((uid) => uid !== authUid));
    await cancelSeatRequestInFirestore(activeRoom.id, authUid);
    showRoomToast('Seat request cancelled', 1800);
  };

  const handleAcceptSeatRequest = async (req: SeatRequest) => {
    if (!activeRoom || !authUid || !user || !canModerateRoom) return;
    setProcessingSeatRequestUid(req.requesterUid);
    try {
      const assignedSeat = await acceptSeatRequestInFirestore({
        roomId: activeRoom.id,
        request: req,
        adminAuthUid: authUid,
      });
      if (assignedSeat === null) {
        showRoomToast('All audio seats (2–8) are currently full');
        return;
      }

      playSound('join');
      setSeatRequests((prev) => prev.filter((r) => r.requesterUid !== req.requesterUid));
      setPendingSeatRequests((prev) => prev.filter((uid) => uid !== req.requesterUid));

      const nowAcceptedMs = Date.now();
      for (const [sNum, existingSub] of liveSubSeatsRef.current.entries()) {
        if (
          existingSub.userId === req.requesterUid ||
          existingSub.user?.uid === req.requesterUid ||
          existingSub.user?.id === req.requesterUid
        ) {
          liveSubSeatsRef.current.set(sNum, {
            ...existingSub,
            status: 'empty',
            userId: null,
            numericId: null,
            user: null,
            isSpeaking: false,
            isMuted: false,
            updatedAtMs: nowAcceptedMs,
            clientUpdatedAtMs: nowAcceptedMs,
          });
        }
      }
      liveSubSeatsRef.current.set(assignedSeat, {
        id: assignedSeat,
        status: 'occupied',
        userId: req.requesterUid,
        numericId: getUserDisplayId(req.user),
        user: req.user,
        isSpeaking: req.micReady,
        isMuted: !req.micReady,
        isLocked: false,
        updatedAtMs: nowAcceptedMs,
        clientUpdatedAtMs: nowAcceptedMs,
      });

      setActiveRoom((prev) => {
        if (!prev || prev.id !== activeRoom.id) return prev;
        return {
          ...prev,
          seats: prev.seats.map((seat) => {
            if (seat.id === assignedSeat) {
              return {
                ...seat,
                status: 'occupied',
                userId: req.requesterUid,
                numericId: getUserDisplayId(req.user),
                user: req.user,
                isSpeaking: req.micReady,
                isMuted: !req.micReady,
                isLocked: false,
              };
            }
            if (
              seat.userId === req.requesterUid ||
              seat.user?.uid === req.requesterUid ||
              seat.user?.id === req.requesterUid
            ) {
              return {
                ...seat,
                status: 'empty',
                userId: null,
                numericId: null,
                user: null,
                isSpeaking: false,
                isMuted: false,
              };
            }
            return seat;
          }),
        };
      });

      showRoomToast(`✅ Accepted ${req.user.displayName} on Seat #${assignedSeat}`, 2000);
    } catch (err) {
      console.error('Accept seat request failed:', err);
      showRoomToast('Could not accept seat request — please try again');
    } finally {
      setProcessingSeatRequestUid(null);
    }
  };

  const handleDeclineSeatRequest = async (req: SeatRequest) => {
    if (!activeRoom || !canModerateRoom) return;
    setProcessingSeatRequestUid(req.requesterUid);
    try {
      setSeatRequests((prev) => prev.filter((r) => r.requesterUid !== req.requesterUid));
      setPendingSeatRequests((prev) => prev.filter((uid) => uid !== req.requesterUid));
      await declineSeatRequestInFirestore(activeRoom.id, req.requesterUid);
      showRoomToast(`Declined ${req.user.displayName}'s seat request`, 1800);
    } catch (err) {
      console.error('Decline seat request failed:', err);
      showRoomToast('Could not decline seat request — please try again');
    } finally {
      setProcessingSeatRequestUid(null);
    }
  };

  const handleGiveSeatToUser = async (
    targetUser: User,
    preferredSeatNumber?: number
  ) => {
    if (!activeRoom || !authUid || !user || !canModerateRoom) return;
    const targetUid = targetUser.uid || targetUser.id;
    if (!targetUid) return;

    const existingReq = activeSeatRequests.find((r) => r.requesterUid === targetUid);
    if (existingReq && !preferredSeatNumber) {
      await handleAcceptSeatRequest(existingReq);
      return;
    }

    setProcessingSeatRequestUid(targetUid);
    try {
      const assignedSeat = await assignUserToSeatInFirestore({
        roomId: activeRoom.id,
        targetUser,
        adminAuthUid: authUid,
        preferredSeatNumber,
      });
      if (assignedSeat === null) {
        showRoomToast('All audio seats (2–8) are currently full');
        return;
      }

      playSound('join');
      setSeatRequests((prev) => prev.filter((r) => r.requesterUid !== targetUid));
      setPendingSeatRequests((prev) => prev.filter((uid) => uid !== targetUid));

      const nowAssignedMs = Date.now();
      for (const [sNum, existingSub] of liveSubSeatsRef.current.entries()) {
        if (
          existingSub.userId === targetUid ||
          existingSub.user?.uid === targetUid ||
          existingSub.user?.id === targetUid
        ) {
          liveSubSeatsRef.current.set(sNum, {
            ...existingSub,
            status: 'empty',
            userId: null,
            numericId: null,
            user: null,
            isSpeaking: false,
            isMuted: false,
            updatedAtMs: nowAssignedMs,
            clientUpdatedAtMs: nowAssignedMs,
          });
        }
      }
      liveSubSeatsRef.current.set(assignedSeat, {
        id: assignedSeat,
        status: 'occupied',
        userId: targetUid,
        numericId: getUserDisplayId(targetUser),
        user: targetUser,
        isSpeaking: false,
        isMuted: true,
        isLocked: false,
        updatedAtMs: nowAssignedMs,
        clientUpdatedAtMs: nowAssignedMs,
      });

      setActiveRoom((prev) => {
        if (!prev || prev.id !== activeRoom.id) return prev;
        return {
          ...prev,
          seats: prev.seats.map((seat) => {
            if (seat.id === assignedSeat) {
              return {
                ...seat,
                status: 'occupied',
                userId: targetUid,
                numericId: getUserDisplayId(targetUser),
                user: targetUser,
                isSpeaking: false,
                isMuted: true,
                isLocked: false,
              };
            }
            if (
              seat.userId === targetUid ||
              seat.user?.uid === targetUid ||
              seat.user?.id === targetUid
            ) {
              return {
                ...seat,
                status: 'empty',
                userId: null,
                numericId: null,
                user: null,
                isSpeaking: false,
                isMuted: false,
              };
            }
            return seat;
          }),
        };
      });

      showRoomToast(`✅ Seated ${targetUser.displayName} on Seat #${assignedSeat}`, 2000);
    } finally {
      setProcessingSeatRequestUid(null);
    }
  };

  const handleRemoveUserFromSeat = async (targetUser: User) => {
    if (!activeRoom || !authUid || !canModerateRoom) return;
    const targetUid = targetUser.uid || targetUser.id;
    if (!targetUid) return;
    setProcessingSeatRequestUid(targetUid);
    try {
      const removedSeat = await removeUserFromSeatInFirestore({
        roomId: activeRoom.id,
        targetUid,
        moderatorAuthUid: authUid,
      });
      const nowRemovedMs = Date.now();
      for (const [sNum, existingSub] of liveSubSeatsRef.current.entries()) {
        if (
          sNum >= 2 &&
          (existingSub.userId === targetUid ||
            existingSub.user?.uid === targetUid ||
            existingSub.user?.id === targetUid)
        ) {
          liveSubSeatsRef.current.set(sNum, {
            ...existingSub,
            status: 'empty',
            userId: null,
            numericId: null,
            user: null,
            isSpeaking: false,
            isMuted: false,
            updatedAtMs: nowRemovedMs,
            clientUpdatedAtMs: nowRemovedMs,
          });
        }
      }
      setActiveRoom((prev) => {
        if (!prev || prev.id !== activeRoom.id) return prev;
        return {
          ...prev,
          seats: prev.seats.map((seat) => {
            if (
              seat.id >= 2 &&
              (seat.userId === targetUid ||
                seat.user?.uid === targetUid ||
                seat.user?.id === targetUid)
            ) {
              return {
                ...seat,
                status: 'empty',
                userId: null,
                numericId: null,
                user: null,
                isSpeaking: false,
                isMuted: false,
              };
            }
            return seat;
          }),
        };
      });
      if (removedSeat !== null) {
        showRoomToast(`Removed ${targetUser.displayName} from Seat #${removedSeat}`, 1800);
      }
    } finally {
      setProcessingSeatRequestUid(null);
    }
  };

  const handleMuteUserInSeat = async (targetUser: User, muted: boolean) => {
    if (!activeRoom || !authUid || !canModerateRoom) return;
    const targetUid = targetUser.uid || targetUser.id;
    if (!targetUid) return;
    setProcessingSeatRequestUid(targetUid);
    try {
      const affectedSeat = await muteUserSeatByModeratorInFirestore({
        roomId: activeRoom.id,
        targetUid,
        moderatorAuthUid: authUid,
        muted,
      });
      setActiveRoom((prev) => {
        if (!prev || prev.id !== activeRoom.id) return prev;
        return {
          ...prev,
          seats: prev.seats.map((seat) => {
            if (
              seat.id >= 2 &&
              seat.status === 'occupied' &&
              (seat.userId === targetUid ||
                seat.user?.uid === targetUid ||
                seat.user?.id === targetUid)
            ) {
              return {
                ...seat,
                isMuted: muted,
                isSpeaking: !muted,
              };
            }
            return seat;
          }),
        };
      });
      if (affectedSeat !== null) {
        showRoomToast(
          muted
            ? `🔇 Muted ${targetUser.displayName} on Seat #${affectedSeat}`
            : `🎙️ Unmuted ${targetUser.displayName} on Seat #${affectedSeat}`,
          1800
        );
      }
    } finally {
      setProcessingSeatRequestUid(null);
    }
  };

  const handleSendCpCard = async (targetUser: User) => {
    if (!activeRoom || !user) return;
    if (isSameUserIdentity(targetUser, user, currentUserId)) {
      showRoomToast('You cannot send a CP Card to yourself!');
      return;
    }
    if (isPrivateCoupleRoom(activeRoom)) {
      await handleSendMessage(`💑 Sent a CP Card to ${targetUser.displayName}`);
      showRoomToast(`💑 Sent CP Card to ${targetUser.displayName}`, 1800);
      return;
    }
    if (!isUserSeatedInRoom(activeRoom, targetUser)) {
      showRoomToast('Sirf audio seat par baithe user ko hi gift send hoga!');
      return;
    }
    const cpCardGift: Gift = {
      id: 'g-cp-card',
      name: 'CP Card',
      cost: 99,
      icon: '💑',
      category: 'popular',
      tag: 'CP Card',
      animationType: 'heart',
    };
    await handleSendGift(cpCardGift, 1, targetUser);
  };

  const handleProfileClick = (clickedUser: User) => {
    if (!clickedUser) return;
    const isSelf = isSameUserIdentity(clickedUser, currentUser, currentUserId);
    const inActiveRoom = Boolean((isInRoom || isRoomMinimized) && activeRoom);
    const isAdminViewer = Boolean(
      inActiveRoom &&
        (isCurrentRoomAdmin || isCurrentUserCoHost || isCurrentRoomConfiguredAdmin)
    );
    if (isAdminViewer) {
      setSelectedUserForModal(null);
      setSeatActionUser(null);
      setAdminSheetUser(clickedUser);
    } else if (isSelf && inActiveRoom) {
      setSelectedUserForModal(null);
      setAdminSheetUser(null);
      setSeatActionUser(clickedUser);
    } else {
      setAdminSheetUser(null);
      setSeatActionUser(null);
      setSelectedUserForModal(clickedUser);
    }
  };

  const handleSeatProfileClick = (clickedUser: User) => {
    if (!clickedUser) return;
    const isAdminViewer = Boolean(
      (isInRoom || isRoomMinimized) &&
        activeRoom &&
        (isCurrentRoomAdmin || isCurrentUserCoHost || isCurrentRoomConfiguredAdmin)
    );
    if (isAdminViewer) {
      setSelectedUserForModal(null);
      setSeatActionUser(null);
      setAdminSheetUser(clickedUser);
    } else {
      setSelectedUserForModal(null);
      setAdminSheetUser(null);
      setSeatActionUser(clickedUser);
    }
  };

  const handleToggleCoHost = async (targetUser: User, makeCoHost: boolean) => {
    if (!activeRoom || !authUid || !isCurrentRoomAdmin) return;
    const targetUid = targetUser.uid || targetUser.id;
    if (!targetUid) return;
    setProcessingSeatRequestUid(targetUid);
    try {
      if (makeCoHost) {
        await addRoomCoHostInFirestore({
          roomId: activeRoom.id,
          targetUser,
          adminAuthUid: authUid,
        });
        setRoomCoHosts((prev) => {
          if (prev.some((c) => c.uid === targetUid)) return prev;
          return [
            ...prev,
            {
              id: targetUid,
              roomId: activeRoom.id,
              uid: targetUid,
              addedByUid: authUid,
              user: { ...targetUser, role: 'co-host' },
              createdAtMs: Date.now(),
            },
          ];
        });

        const seat2 = activeRoom.seats.find((s) => s.id === 2);
        const isTargetOnSeat2 = Boolean(
          seat2 &&
            seat2.status === 'occupied' &&
            isSameUserIdentity(
              seat2.user || { id: seat2.userId || '' },
              targetUser,
              targetUid
            )
        );
        const isSeat2Open =
          !seat2 ||
          seat2.status !== 'occupied' ||
          isMockSeedUserId(seat2.userId || seat2.user?.uid || seat2.user?.id);
        const isTargetAlreadySeated = activeRoom.seats.some(
          (s) =>
            s.status === 'occupied' &&
            isSameUserIdentity(
              s.user || { id: s.userId || '' },
              targetUser,
              targetUid
            )
        );

        let seatedNumber: number | null = isTargetOnSeat2 ? 2 : null;
        if (!isTargetOnSeat2 && (isSeat2Open || !isTargetAlreadySeated)) {
          const assignedSeat = await assignUserToSeatInFirestore({
            roomId: activeRoom.id,
            targetUser: { ...targetUser, role: 'co-host' },
            adminAuthUid: authUid,
            preferredSeatNumber: 2,
          });
          if (assignedSeat !== null) {
            seatedNumber = assignedSeat;
            const targetNumericId = getUserDisplayId(targetUser);
            const targetSeatUser: User = {
              ...targetUser,
              role: 'co-host',
              numericId: targetNumericId,
            };
            setActiveRoom((prev) => {
              if (!prev || prev.id !== activeRoom.id) return prev;
              return {
                ...prev,
                seats: prev.seats.map((seat) => {
                  if (seat.id === assignedSeat) {
                    return {
                      ...seat,
                      status: 'occupied',
                      userId: targetUid,
                      numericId: targetNumericId,
                      user: targetSeatUser,
                      isSpeaking: false,
                      isMuted: true,
                      isLocked: false,
                    };
                  }
                  if (
                    seat.id >= 2 &&
                    (seat.userId === targetUid ||
                      seat.user?.uid === targetUid ||
                      seat.user?.id === targetUid)
                  ) {
                    return {
                      ...seat,
                      status: 'empty',
                      userId: null,
                      numericId: null,
                      user: null,
                      isSpeaking: false,
                      isMuted: false,
                    };
                  }
                  return seat;
                }),
              };
            });
          }
        }

        showRoomToast(
          seatedNumber === 2
            ? `👑 ${targetUser.displayName} is now Co-Host on Seat #2`
            : `✅ ${targetUser.displayName} is now Co-Host`,
          2200
        );
      } else {
        await removeRoomCoHostInFirestore({
          roomId: activeRoom.id,
          targetUid,
        });
        setRoomCoHosts((prev) => prev.filter((c) => c.uid !== targetUid));
        showRoomToast(`Removed ${targetUser.displayName} from Co-Host`, 1800);
      }
    } finally {
      setProcessingSeatRequestUid(null);
    }
  };

  const handleBlockUserInRoom = async (targetUser: User, reason?: string) => {
    if (!activeRoom || !authUid || !user || !canModerateRoom) return;
    const targetUid = targetUser.uid || targetUser.id;
    if (!targetUid || targetUid === adminId || targetUid === authUid) return;
    if (!isCurrentRoomAdmin && roomCoHosts.some((c) => c.uid === targetUid)) {
      showRoomToast('Only Room Admin can block a Co-Host');
      return;
    }

    setProcessingSeatRequestUid(targetUid);
    try {
      await blockUserInRoomInFirestore({
        roomId: activeRoom.id,
        targetUser,
        moderatorUser: user,
        moderatorAuthUid: authUid,
        reason,
      });
      setSeatRequests((prev) => prev.filter((r) => r.requesterUid !== targetUid));
      setPendingSeatRequests((prev) => prev.filter((uid) => uid !== targetUid));
      setActiveRoom((prev) => {
        if (!prev || prev.id !== activeRoom.id) return prev;
        return {
          ...prev,
          seats: prev.seats.map((seat) => {
            if (
              seat.id >= 2 &&
              (seat.userId === targetUid ||
                seat.user?.uid === targetUid ||
                seat.user?.id === targetUid)
            ) {
              return {
                ...seat,
                status: 'empty',
                userId: null,
                numericId: null,
                user: null,
                isSpeaking: false,
                isMuted: false,
              };
            }
            return seat;
          }),
          onlineUsers: (prev.onlineUsers || []).filter(
            (u) => (u.uid || u.id) !== targetUid
          ),
        };
      });
      showRoomToast(`🚫 Blocked ${targetUser.displayName} from room`, 2000);
    } finally {
      setProcessingSeatRequestUid(null);
    }
  };

  const handleUnblockUserInRoom = async (targetUid: string) => {
    if (!activeRoom || !canModerateRoom || !targetUid) return;
    setProcessingSeatRequestUid(targetUid);
    try {
      await unblockUserInRoomInFirestore({
        roomId: activeRoom.id,
        targetUid,
      });
      showRoomToast('✅ Unblocked user from room', 1800);
    } finally {
      setProcessingSeatRequestUid(null);
    }
  };

  const handleReportUserInRoom = async (targetUser: User, reason?: string) => {
    if (!activeRoom || !authUid || !user) return;
    const targetUid = targetUser.uid || targetUser.id;
    if (!targetUid || isSameUserIdentity(targetUser, user, authUid)) return;
    setProcessingSeatRequestUid(targetUid);
    try {
      await reportUserInRoomInFirestore({
        roomId: activeRoom.id,
        targetUser,
        reporterUser: user,
        reporterAuthUid: authUid,
        reason,
      });
      showRoomToast(`🚩 Reported ${targetUser.displayName}`, 2000);
    } finally {
      setProcessingSeatRequestUid(null);
    }
  };

  const handleDismissRoomReport = async (reportId: string) => {
    if (!activeRoom || !reportId) return;
    await dismissRoomReportInFirestore({
      roomId: activeRoom.id,
      reportId,
    });
    showRoomToast('Report dismissed', 1500);
  };

  const handleMicPermissionGranted = () => {
    setHasMicPermission(true);
    localStorage.setItem('nugget_mic_permission', 'true');
    setIsMuted(false);
    void unlockRoomAudio();
    void requestLiveMicStream();

    if (pendingSeatIdForMic !== null) {
      const targetSeatId = pendingSeatIdForMic;
      setPendingSeatIdForMic(null);
      if (myActiveSeat) {
        const seatedId = myActiveSeat.id;
        setActiveRoom((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            seats: prev.seats.map((seat) =>
              seat.id === seatedId
                ? { ...seat, isMuted: false, isSpeaking: true }
                : seat
            ),
          };
        });
        if (authUid && activeRoom) {
          void setSeatMutedInFirestore(activeRoom.id, seatedId, authUid, false);
        }
      } else {
        void handleTakeSeat(targetSeatId, true);
      }
    }
    setShowMicPermissionModal(false);
  };

  const handleJoinSeatMuted = () => {
    setIsMuted(true);
    void unlockRoomAudio();
    if (pendingSeatIdForMic !== null) {
      const targetSeatId = pendingSeatIdForMic;
      setPendingSeatIdForMic(null);
      if (myActiveSeat) {
        const seatedId = myActiveSeat.id;
        setActiveRoom((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            seats: prev.seats.map((seat) =>
              seat.id === seatedId
                ? { ...seat, isMuted: true, isSpeaking: false }
                : seat
            ),
          };
        });
        if (authUid && activeRoom) {
          void setSeatMutedInFirestore(activeRoom.id, seatedId, authUid, true);
        }
      } else {
        void handleTakeSeat(targetSeatId, false);
      }
    }
    setShowMicPermissionModal(false);
  };

  const handleLeaveSeat = (seatId: number) => {
    if (!activeRoom) return;
    adminClaimingSeatRef.current = null;
    if (isCurrentRoomAdmin) {
      adminIntentionallyLeftSeatRef.current = true;
    } else {
      approvedSeatedInSessionRef.current = false;
      requestedSeatInSessionAtMsRef.current = 0;
      prevApprovedSeatIdRef.current = null;
    }
    setActiveRoom((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        seats: prev.seats.map((seat) => {
          if (seat.id === seatId) {
            return {
              ...seat,
              status: 'empty',
              userId: null,
              numericId: null,
              user: null,
            };
          }
          return seat;
        }),
      };
    });
    if (authUid) {
      void leaveSeatInFirestore(activeRoom.id, seatId, authUid);
    }
  };

  const handleToggleMute = (seatId: number) => {
    void unlockRoomAudio();
    const targetSeat = activeRoom?.seats.find((s) => s.id === seatId);
    const currentlyMuted = targetSeat ? Boolean(targetSeat.isMuted) : effectiveIsMuted;
    const nextMuted = !currentlyMuted;

    if (!nextMuted && !hasMicPermission) {
      setPendingSeatIdForMic(seatId);
      setShowMicPermissionModal(true);
      return;
    }

    if (!nextMuted) {
      void requestLiveMicStream();
    }

    setIsMuted(nextMuted);
    setActiveRoom((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        seats: prev.seats.map((seat) => {
          if (seat.id === seatId) {
            return {
              ...seat,
              isMuted: nextMuted,
              isSpeaking: !nextMuted,
            };
          }
          return seat;
        }),
      };
    });
    if (authUid && activeRoom) {
      void setSeatMutedInFirestore(activeRoom.id, seatId, authUid, nextMuted);
    }
  };

  const handleSendMessage = async (
    payload: string | { type: 'sticker'; stickerUrl: string; text?: string }
  ): Promise<boolean> => {
    if (!user || !activeRoom) return false;
    const senderResolvedUid = auth.currentUser?.uid || authUid || currentUserId;
    const isRoomOwnerSender = isUserAdminOfRoom(activeRoom);
    const isAdminSender = Boolean(
      isRoomOwnerSender ||
        isCurrentUserPrimaryAdmin ||
        isCurrentUserCoHost ||
        user.role === 'admin' ||
        (senderResolvedUid &&
          ((Array.isArray(activeRoom.admins) &&
            activeRoom.admins.includes(senderResolvedUid)) ||
            (Array.isArray(activeRoom.adminIds) &&
              activeRoom.adminIds.includes(senderResolvedUid))))
    );
    const canSenderChat =
      isAdminSender ||
      canChatroomUserSendMessage({
        user,
        authUid: senderResolvedUid,
        room: activeRoom,
        isRoomLocked,
        isPrimaryAdmin: isCurrentUserPrimaryAdmin,
        coHosts: roomCoHosts,
        extraSeatedUids: myActiveSeat && senderResolvedUid ? [senderResolvedUid] : [],
      });
    if (!canSenderChat) {
      showRoomToast('Room is locked, request a seat to chat');
      return false;
    }

    const liveAuthUid = auth.currentUser?.uid || authUid;
    if (!liveAuthUid) {
      showRoomToast('Please sign in to chat');
      return false;
    }

    const targetRoom = activeRoom;
    const targetRoomId = targetRoom.id;
    const isSticker = typeof payload === 'object' && payload !== null && payload.type === 'sticker';
    const stickerUrl: string | undefined = isSticker ? payload.stickerUrl : undefined;
    const msgText: string = typeof payload === 'string' ? payload : (payload.text || '');
    const messagePayload: string = typeof payload === 'string' ? payload : (payload.stickerUrl || 'sticker');
    const trimmedMessage = messagePayload.trim();
    if (!trimmedMessage) return false;
    const messageSig = `${targetRoomId}::${isSticker ? 'sticker' : 'text'}::${trimmedMessage}::${msgText}`;
    const nowMs = Date.now();

    if (
      lastSentMessageGuardRef.current.sig === messageSig &&
      nowMs - lastSentMessageGuardRef.current.atMs < 350
    ) {
      return false;
    }

    lastSentMessageGuardRef.current = { sig: messageSig, atMs: nowMs };
    sentMessageSeqRef.current += 1;
    const sentAtMs = Date.now();
    const safeUserSuffix = sanitizeFirestoreId(user.id, 'u').slice(0, 6);
    const newMsg: Message = {
      id: `msg-${sentAtMs}-${sentMessageSeqRef.current}-${safeUserSuffix}`,
      user: buildImmutableRoomMessageUser(
        user,
        liveAuthUid || user.uid || user.id
      ),
      message: trimmedMessage,
      time: new Date(sentAtMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAtMs: sentAtMs,
      isSending: true,
      type: isSticker ? 'sticker' : 'text',
      stickerUrl: stickerUrl,
      text: msgText,
    };

    // 1. Show on screen immediately in 0ms with subtle sending state
    if (activeJoinedRoomRef.current === targetRoomId) {
      recordSessionRoomMessage(targetRoomId, newMsg);
    }

    try {
      // 2. Sync to Firestore in the background
      const result = await sendRoomMessageDetailedInFirestore({
        roomId: targetRoomId,
        msg: newMsg,
        senderUser: user,
        authUid: liveAuthUid,
        isPrivateRoom: isPrivateCoupleRoom(targetRoom),
        roomFallback: targetRoom,
        isRoomAdminHint: isAdminSender,
      });
      if (!result.ok) {
        if (activeJoinedRoomRef.current === targetRoomId) {
          removeSessionRoomMessage(newMsg.id);
        }
        lastSentMessageGuardRef.current = { sig: '', atMs: 0 };
        if (result.reason === 'locked') {
          void checkAdminInRoom(targetRoom);
        }
        if (result.reason === 'locked' && !isAdminSender) {
          showRoomToast('Room is locked, request a seat to chat');
        } else if (result.reason === 'blocked') {
          showRoomToast('You are blocked from chatting in this room');
        } else if (result.reason === 'auth') {
          showRoomToast('Session expired — please sign in again to chat');
        } else if (result.reason === 'network') {
          showRoomToast('Message not sent — check connection and try again');
        } else if (result.reason === 'private_gift') {
          showRoomToast('Gifts cannot be sent in Private rooms');
        } else if (result.reason === 'permission' || result.reason === 'locked') {
          showRoomToast('Message rejected — permission denied');
        } else {
          showRoomToast('Message not sent, please try again');
        }
        return false;
      }
      // 3. Confirmed on Firestore — clear subtle sending pulse cleanly
      markSessionRoomMessageSent(targetRoomId, newMsg.id);
      return true;
    } catch (err) {
      if (activeJoinedRoomRef.current === targetRoomId) {
        removeSessionRoomMessage(newMsg.id);
      }
      lastSentMessageGuardRef.current = { sig: '', atMs: 0 };
      const errStr = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
      void checkAdminInRoom(targetRoom);
      if (
        errStr.includes('permission') ||
        errStr.includes('missing or insufficient permissions')
      ) {
        showRoomToast(
          isAdminSender
            ? 'Message rejected — permission denied'
            : 'Room is locked, request a seat to chat'
        );
      } else {
        showRoomToast('Message not sent, please try again');
      }
      return false;
    }
  };

  // Check if any user currently in the room is celebrating their birthday today
  const roomBirthdayCelebrant = useMemo<User | null>(() => {
    if (!activeRoom) return null;
    if (user && isUserBirthdayToday(user)) {
      return user;
    }
    for (const seat of activeRoom.seats || []) {
      if (seat.status === 'occupied' && seat.user && isUserBirthdayToday(seat.user)) {
        return seat.user;
      }
    }
    for (const u of activeRoom.onlineUsers || []) {
      if (u && isUserBirthdayToday(u)) {
        return u;
      }
    }
    return null;
  }, [user, activeRoom?.seats, activeRoom?.onlineUsers]);

  // Handle tap on Birthday Header pill: triggers animation & broadcasts wish if tapping for another user
  const handleTriggerBirthdayCelebration = (targetCelebrant?: User | null) => {
    const celebrant = targetCelebrant || roomBirthdayCelebrant || user;
    if (!celebrant) return;

    try {
      playSound('birthday');
    } catch {
      // Audio policy safe
    }

    setBirthdayConfettiData({
      userName: celebrant.displayName || 'Member',
      avatar:
        celebrant.frontDP ||
        celebrant.avatar ||
        celebrant.photoURL ||
        '',
    });

    const isSelf =
      user &&
      (user.id === celebrant.id ||
        (user.uid && user.uid === celebrant.uid));

    if (!isSelf && activeRoom && user) {
      const wishMsg = `🎉 Wishing you a very Happy Birthday, ${celebrant.displayName}! 🎂🎈 Best wishes from ${user.displayName}! 🥳✨`;
      void handleSendMessage(wishMsg);
      showRoomToast(`Sent Birthday Wish to ${celebrant.displayName}! 🎂`);
    } else {
      showRoomToast(`🎂 Happy Birthday, ${celebrant.displayName}! 🎉`);
    }
  };

  const addCoinsToRoomTreasureBox = async (
    roomId: string,
    addedCoins: number,
    deductFromCurrentUser: boolean
  ) => {
    if (addedCoins <= 0 || !user) return;
    const targetCheckRoom =
      activeRoom && activeRoom.id === roomId
        ? activeRoom
        : rooms.find((r) => r.id === roomId);
    if (isPrivateCoupleRoom(targetCheckRoom)) return;
    if (deductFromCurrentUser) {
      if (isRoomLocked) {
        showRoomToast('Room locked, Host not available');
        return;
      }
      const adminStillInRoom = await checkAdminInRoom(); // firestore se fresh check
      if (!adminStillInRoom) {
        showRoomToast('Room locked, Host not available');
        return;
      }
      if (user.coins < addedCoins) {
        setShowWalletModal(true);
        return;
      }
    }

    let updatedDeductedUser: User | null = null;
    if (deductFromCurrentUser) {
      updatedDeductedUser = {
        ...user,
        coins: Math.max(0, user.coins - addedCoins),
      };
      setUser(updatedDeductedUser);
      if (authUid) {
        void upsertUserProfileInFirestore(updatedDeductedUser, authUid);
      }
    }

    const currentBoxVal = roomTreasureProgress[roomId] || 0;
    const updatedBoxVal = currentBoxVal + addedCoins;

    if (updatedBoxVal < TREASURE_OPEN_LIMIT) {
      setRoomTreasureProgress((prev) => ({
        ...prev,
        [roomId]: updatedBoxVal,
      }));
      if (deductFromCurrentUser && authUid) {
        void updateRoomGiftAndTreasureInFirestore({
          roomId,
          nextTreasureProgress: updatedBoxVal,
        });
      }
      return;
    }

    // Limit 1432 reached -> Reset box and reward ONLY users present in this room right now!
    setRoomTreasureProgress((prev) => ({
      ...prev,
      [roomId]: 0,
    }));
    if (deductFromCurrentUser && authUid) {
      void updateRoomGiftAndTreasureInFirestore({
        roomId,
        nextTreasureProgress: 0,
      });
    }

    const targetRoom =
      activeRoom && activeRoom.id === roomId
        ? activeRoom
        : rooms.find((r) => r.id === roomId);

    if (!targetRoom) return;

    const isCurrentUserPresentInThisRoom =
      isInRoom &&
      activeRoom?.id === roomId &&
      user.id !== 'guest-logged-out';

    const seatedRoomUsers = targetRoom.seats
      .filter((s) => s.status === 'occupied' && s.user)
      .map((s) => s.user as User);

    const rawPresentUsers: User[] = [
      ...(isCurrentUserPresentInThisRoom ? [user] : []),
      ...seatedRoomUsers,
      ...(targetRoom.onlineUsers || []),
    ];

    // Deduplicate present room users at the exact moment of opening
    const presentUsers = rawPresentUsers.filter(
      (u, idx, arr) =>
        u.id !== 'guest-logged-out' && arr.findIndex((x) => x.id === u.id) === idx
    );

    const frameOffset = treasureRoundRef.current * 3;
    treasureRoundRef.current += 1;

    // Map each present user to +143 coins and a DIFFERENT 24-hour frame per user
    const rewardExpiresAtMs = Date.now() + STORE_FRAME_DURATION_MS;
    const rewardMap = new Map<string, { frameId: string; frameToken: string; coinsWon: number }>();
    const winnersList: TreasureRewardWinner[] = presentUsers.map((u, idx) => {
      const uniqueFrameId =
        TREASURE_BOX_FRAME_POOL[(frameOffset + idx) % TREASURE_BOX_FRAME_POOL.length];
      const rewardToken = encodeStoreFrameToken(uniqueFrameId, rewardExpiresAtMs);
      const uScope = u.uid || u.id || `winner-${idx}`;
      rewardMap.set(u.id, {
        frameId: uniqueFrameId,
        frameToken: rewardToken,
        coinsWon: TREASURE_REWARD_COINS,
      });
      const updatedWinnerUser: User = {
        ...u,
        coins: (u.coins || 0) + TREASURE_REWARD_COINS,
        ownedFrames: mergeAndPruneOwnedFrames24h(u.ownedFrames || [], [rewardToken], uScope),
        equippedFrame: rewardToken,
      };
      return {
        user: updatedWinnerUser,
        coinsWon: TREASURE_REWARD_COINS,
        frameId: uniqueFrameId,
      };
    });

    // Reward user ONLY if they are currently inside this room at open time
    const myReward = rewardMap.get(user.id);
    if (isCurrentUserPresentInThisRoom && myReward) {
      const baseUserForReward = updatedDeductedUser || user;
      const myScope = authUid || baseUserForReward.uid || baseUserForReward.id;
      const rewardedMe: User = {
        ...baseUserForReward,
        coins: baseUserForReward.coins + myReward.coinsWon,
        ownedFrames: mergeAndPruneOwnedFrames24h(
          baseUserForReward.ownedFrames || [],
          [myReward.frameToken],
          myScope
        ),
        equippedFrame: myReward.frameToken,
      };
      setUser(rewardedMe);
      if (authUid) {
        void upsertUserProfileInFirestore(rewardedMe, authUid);
        void syncUserDpInRoomsFirestore({
          user: rewardedMe,
          authUid,
          activeRoomId: roomId,
        });
      }
    }

    const applyRoomUserRewards = (rm: Chatroom): Chatroom => {
      if (rm.id !== roomId) return rm;
      return {
        ...rm,
        seats: rm.seats.map((seat) => {
          if (seat.status === 'occupied' && seat.user && rewardMap.has(seat.user.id)) {
            const rw = rewardMap.get(seat.user.id)!;
            const seatScope = seat.user.uid || seat.user.id;
            return {
              ...seat,
              user: {
                ...seat.user,
                coins: (seat.user.coins || 0) + rw.coinsWon,
                ownedFrames: mergeAndPruneOwnedFrames24h(
                  seat.user.ownedFrames || [],
                  [rw.frameToken],
                  seatScope
                ),
                equippedFrame: rw.frameToken,
              },
            };
          }
          return seat;
        }),
        onlineUsers: rm.onlineUsers?.map((ou) => {
          if (rewardMap.has(ou.id)) {
            const rw = rewardMap.get(ou.id)!;
            const ouScope = ou.uid || ou.id;
            return {
              ...ou,
              coins: (ou.coins || 0) + rw.coinsWon,
              ownedFrames: mergeAndPruneOwnedFrames24h(
                ou.ownedFrames || [],
                [rw.frameToken],
                ouScope
              ),
              equippedFrame: rw.frameToken,
            };
          }
          return ou;
        }),
      };
    };

    setActiveRoom((prev) => (prev ? applyRoomUserRewards(prev) : null));
    setRooms((prev) => prev.map(applyRoomUserRewards));

    if (isCurrentUserPresentInThisRoom) {
      setLastTreasureWinners(winnersList);
    }

    const summaryNames = winnersList
      .map((w) => {
        const baseId = parseFrameToken(w.frameId)?.frameId || w.frameId;
        return `${w.user.displayName} (${FRAME_DEFINITIONS[baseId]?.badge || '✨'})`;
      })
      .join(', ');

    const announceAtMs = Date.now();
    const announce: Message = {
      id: `system-center-treasure-${announceAtMs}`,
      user: { id: 'sys', name: '', avatar: '', level: 1, role: 'user', coins: 0 },
      message: `🪔 1,432-Coin Magic Chirag AWAKENED! Aladdin Genie gifted ${winnersList.length} room users +${TREASURE_REWARD_COINS} Coins & Different 24h Frames: ${summaryNames}`,
      time: new Date(announceAtMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAtMs: announceAtMs,
    };
    recordSessionRoomMessage(roomId, announce);
  };

  const handleSendGift = async (
    gift: Gift,
    count: number,
    customReceiver?: User | null
  ): Promise<boolean> => {
    if (!user || !activeRoom) return false;
    if (isPrivateCoupleRoom(activeRoom)) {
      setShowGiftMenu(false);
      showRoomToast('Gifts are disabled in Private Couple rooms');
      return false;
    }

    const totalCost = Math.max(0, Math.round((gift.cost || 0) * (count || 0)));
    if (totalCost <= 0) return false;

    const currentCoins = latestUserRef.current?.coins ?? user.coins ?? 0;
    if (currentCoins < totalCost) {
      setShowGiftMenu(false);
      showRoomToast('Insufficient coins! Recharge to send gifts.');
      setShowWalletModal(true);
      return false;
    }

    const receiverSig = customReceiver?.uid || customReceiver?.id || 'auto';
    const giftSig = `${activeRoom.id}::${gift.id}::${count}::${receiverSig}`;
    const nowMs = Date.now();
    if (
      lastSentGiftGuardRef.current.sig === giftSig &&
      nowMs - lastSentGiftGuardRef.current.atMs < 240
    ) {
      return false;
    }

    const resetGiftGuardOnFailure = () => {
      lastSentGiftGuardRef.current = { sig: '', atMs: 0 };
    };

    lastSentGiftGuardRef.current = { sig: giftSig, atMs: nowMs };
    const senderResolvedUid = auth.currentUser?.uid || authUid || user.uid || user.id;

    // Strict Anti-Self-Gifting Guard: Block explicit self-selection immediately
    if (customReceiver && isSameUserIdentity(customReceiver, user, senderResolvedUid)) {
      resetGiftGuardOnFailure();
      setShowGiftMenu(false);
      showRoomToast('You cannot send a gift to yourself!');
      return false;
    }

    if (customReceiver && !isUserSeatedInRoom(activeRoom, customReceiver)) {
      resetGiftGuardOnFailure();
      setShowGiftMenu(false);
      showRoomToast('Sirf audio seat par baithe user ko hi gift send hoga!');
      return false;
    }

    const eligibleRecipients = getEligibleGiftRecipients(
      activeRoom,
      user,
      senderResolvedUid
    );

    const explicitReceiver =
      customReceiver &&
      !isSameUserIdentity(customReceiver, user, senderResolvedUid) &&
      !isMockSeedUserId(customReceiver.uid || customReceiver.id) &&
      isUserSeatedInRoom(activeRoom, customReceiver)
        ? customReceiver
        : selectedGiftReceiver &&
            !isSameUserIdentity(selectedGiftReceiver, user, senderResolvedUid) &&
            !isMockSeedUserId(selectedGiftReceiver.uid || selectedGiftReceiver.id) &&
            isUserSeatedInRoom(activeRoom, selectedGiftReceiver)
          ? selectedGiftReceiver
          : null;

    const resolvedReceiver = explicitReceiver || eligibleRecipients[0] || null;
    if (
      !resolvedReceiver ||
      isSameUserIdentity(resolvedReceiver, user, senderResolvedUid) ||
      !isUserSeatedInRoom(activeRoom, resolvedReceiver)
    ) {
      resetGiftGuardOnFailure();
      setShowGiftMenu(false);
      showRoomToast('Sirf audio seat par baithe user ko hi gift send hoga!');
      return false;
    }

    const rawReceiverId = (resolvedReceiver.uid || resolvedReceiver.id || '').trim();
    const receiverId = rawReceiverId ? sanitizeFirestoreId(rawReceiverId, '') : '';
    if (!receiverId || receiverId === senderResolvedUid) {
      resetGiftGuardOnFailure();
      setShowGiftMenu(false);
      showRoomToast('You cannot send a gift to yourself!');
      return false;
    }

    const liveSenderUid = auth.currentUser?.uid || authUid || user.uid || user.id;
    if (!liveSenderUid || !auth.currentUser) {
      resetGiftGuardOnFailure();
      showRoomToast('Please sign in again to send gifts');
      return false;
    }

    const receiverSeat = activeRoom.seats.find(
      (s) =>
        s.status === 'occupied' &&
        (s.userId === receiverId ||
          s.user?.uid === receiverId ||
          s.user?.id === resolvedReceiver.id)
    );
    const receiverName = resolvedReceiver.displayName || 'User';

    giftSeqRef.current += 1;
    const safeSenderSuffix = senderResolvedUid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 6) || 'u';
    const giftEventId = `gift-msg-${Date.now()}-${giftSeqRef.current}-${safeSenderSuffix}`;
    const giftSentAtMs = Date.now();
    const baseSender = latestUserRef.current || user;
    const frozenGiftSender = buildImmutableRoomMessageUser(
      baseSender,
      senderResolvedUid
    );
    const msg: Message = {
      id: giftEventId,
      user: frozenGiftSender,
      type: 'gift',
      text: `${frozenGiftSender.displayName} ne ${gift.name} bheja 🎁`,
      message: `Sent ${receiverName} ${gift.icon} x${count}`,
      time: new Date(giftSentAtMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAtMs: giftSentAtMs,
      isSending: true,
      giftData: {
        giftId: gift.id,
        giftName: gift.name,
        giftIcon: gift.icon,
        count,
        receiverName,
        receiverId,
        recipientSeatId: receiverSeat?.id,
        cost: gift.cost,
        animationType: gift.animationType,
      },
    };
    const giftRoomId = activeRoom.id;
    const roomSnapshotForWrite = activeRoom;
    const adminHintForWrite = isCurrentRoomAdmin;
    const pkBattleSnapshot = activePkBattle;
    const pkTimeLeftSnapshot = pkTimeLeftSec;

    // 1. Instant 0ms optimistic UI feedback: deduct coins, show gift bubble, animation & combo banner immediately
    const optimisticNextCoins = Math.max(0, currentCoins - totalCost);
    const optimisticSenderUser: User = { ...baseSender, coins: optimisticNextCoins };
    latestUserRef.current = optimisticSenderUser;
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, coins: Math.max(0, (prev.coins ?? 0) - totalCost) };
      latestUserRef.current = updated;
      return updated;
    });
    if (activeJoinedRoomRef.current === giftRoomId) {
      recordSessionRoomMessage(giftRoomId, msg);
    }
    triggerGiftVisualEffects(msg, giftSentAtMs);

    // 2. Sync to Firestore cleanly in the background (with rollback if rejected)
    void (async () => {
      let failsafeTimer: ReturnType<typeof setTimeout> | null = null;
      const rollbackOptimisticGift = () => {
        removeSessionRoomMessage(giftEventId);
        triggeredGiftIdsRef.current.delete(giftEventId);
        triggeredGiftIdsRef.current.delete(normalizeRoomMessageBaseId(giftEventId));
        setUser((prev) => {
          if (!prev) return prev;
          const refunded = { ...prev, coins: (prev.coins ?? 0) + totalCost };
          latestUserRef.current = refunded;
          return refunded;
        });
        resetGiftGuardOnFailure();
      };

      try {
        const res = await Promise.race([
          sendGiftMessageOnlyInFirestore({
            roomId: giftRoomId,
            msg,
            senderUser: baseSender,
            authUid: liveSenderUid,
            roomFallback: roomSnapshotForWrite,
            isRoomAdminHint: adminHintForWrite,
          }),
          new Promise<{ ok: false; code: string; detail: string }>((resolve) => {
            failsafeTimer = setTimeout(() => {
              resolve({
                ok: false,
                code: 'unavailable',
                detail: 'Gift send timed out waiting for server',
              });
            }, 14000);
          }),
        ]);
        if (res.ok) {
          markSessionRoomMessageSent(giftRoomId, giftEventId);
          const latestUserForSync = latestUserRef.current || optimisticSenderUser;
          void upsertUserProfileInFirestore(latestUserForSync, liveSenderUid).catch((err) => {
            console.warn('Gift coin balance sync warning:', err);
          });

          void addCoinsToRoomTreasureBox(giftRoomId, totalCost, false);

          const prevBoxVal = roomTreasureProgress[giftRoomId] || 0;
          const nextBoxVal = prevBoxVal + totalCost;
          const syncedBoxVal = nextBoxVal >= TREASURE_OPEN_LIMIT ? 0 : nextBoxVal;
          void updateRoomGiftAndTreasureInFirestore({
            roomId: giftRoomId,
            nextTreasureProgress: syncedBoxVal,
            giftEvent: {
              eventId: giftEventId,
              receiverId,
              senderName: frozenGiftSender.displayName || frozenGiftSender.name,
              receiverName,
              giftIcon: gift.icon,
              giftName: gift.name,
              count,
            },
          }).catch(() => {});

          if (
            pkBattleSnapshot &&
            pkBattleSnapshot.status === 'active' &&
            pkTimeLeftSnapshot > 0 &&
            (pkBattleSnapshot.challengerRoomId === giftRoomId ||
              pkBattleSnapshot.targetRoomId === giftRoomId)
          ) {
            void incrementPkBattleScoreInFirestore({
              battleId: pkBattleSnapshot.id,
              roomId: giftRoomId,
              addedCoins: totalCost,
            }).catch(() => {});
          }
        } else {
          rollbackOptimisticGift();
          if (res.code?.startsWith('auth/')) {
            showRoomToast('Please sign in again to send gifts');
          } else if (res.code === 'gift/private-room') {
            showRoomToast('Gifts are disabled in Private Couple rooms');
          } else if (res.code === 'gift/blocked-in-room') {
            showRoomToast('You are blocked from sending gifts in this room');
          } else if (res.code === 'permission-denied') {
            showRoomToast('Gift blocked (permission-denied) — please rejoin room');
          } else if (res.code === 'gift/invalid-receiver') {
            showRoomToast('Sirf audio seat par baithe user ko hi gift send hoga!');
          } else if (res.code === 'unavailable' || res.code === 'deadline-exceeded') {
            showRoomToast('Network slow/offline — gift could not reach server');
          } else {
            showRoomToast(`Gift not sent (${res.code || 'error'})`);
          }
        }
      } catch (error: unknown) {
        rollbackOptimisticGift();
        const errCode = (error as { code?: string } | null)?.code || 'unknown';
        showRoomToast(
          errCode === 'permission-denied'
            ? 'Gift blocked (permission-denied) — please rejoin room'
            : `Gift not sent (${errCode})`
        );
      } finally {
        if (failsafeTimer !== null) {
          clearTimeout(failsafeTimer);
        }
      }
    })();

    return true;
  };

  const ensureDMConversationExists = (partner: User, lastText?: string) => {
    const partnerKey = partner.uid || partner.id;
    if (!partnerKey) return;
    const nowMs = Date.now();
    const nowTime = new Date(nowMs).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    setConversations((prev) => {
      const idx = prev.findIndex(
        (c) => (c.partnerUser.uid || c.partnerUser.id) === partnerKey
      );
      if (idx >= 0) {
        if (!lastText) return prev;
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          partnerUser: partner,
          lastMessage: lastText,
          lastMessageTime: nowTime,
          lastMessageTimestamp: nowMs,
          lastMessageIsMine: true,
          lastMessageIsRead: false,
        };
        return updated;
      }
      return [
        {
          partnerUser: partner,
          lastMessage: lastText || 'Tap to chat',
          lastMessageTime: nowTime,
          lastMessageTimestamp: nowMs,
          ...(lastText ? { lastMessageIsMine: true, lastMessageIsRead: false } : {}),
          unreadCount: 0,
        },
        ...prev,
      ];
    });
  };

  const handleBlockDmUser = async (targetUser: User): Promise<void> => {
    if (!user) return;
    const targetUid = targetUser.uid || targetUser.id;
    const selfUid = authUid || user.uid || user.id;
    if (!targetUid || targetUid === selfUid) return;

    setDmBlockedUsers((prev) => {
      const exists = prev.some((u) => (u.uid || u.id) === targetUid);
      if (exists) return prev;
      return [{ ...targetUser, id: targetUid, uid: targetUid }, ...prev];
    });
    setConversations((prev) =>
      prev.map((c) =>
        (c.partnerUser.uid || c.partnerUser.id) === targetUid
          ? { ...c, unreadCount: 0 }
          : c
      )
    );

    if (authUid && !isMockSeedUserId(targetUid)) {
      await blockUserInDmInFirestore(authUid, targetUser);
    }
    showRoomToast(`Blocked ${targetUser.displayName}`);
  };

  const handleUnblockDmUser = async (targetUser: User): Promise<void> => {
    if (!user) return;
    const targetUid = targetUser.uid || targetUser.id;
    if (!targetUid) return;

    setDmBlockedUsers((prev) =>
      prev.filter((u) => u.uid !== targetUid && u.id !== targetUid)
    );

    if (authUid && !isMockSeedUserId(targetUid)) {
      await unblockUserInDmInFirestore(authUid, targetUid);
    }
    showRoomToast(`Unblocked ${targetUser.displayName}`);
  };

  const handleToggleDmBlock = async (
    targetUser: User,
    currentlyBlocked: boolean
  ): Promise<void> => {
    if (currentlyBlocked) {
      await handleUnblockDmUser(targetUser);
    } else {
      await handleBlockDmUser(targetUser);
    }
  };

  const handleMarkDmMessagesRead = async (dmIds: string[]): Promise<string[]> => {
    if (!dmIds.length) return [];
    const currentById = new Map<string, DirectMessage>();
    for (const m of dmMessagesRef.current) {
      currentById.set(m.id, m);
    }

    const docIdsToMark: string[] = [];
    const uiIdsByDocId = new Map<string, string[]>();
    for (const uiId of dmIds) {
      const dmRecord = currentById.get(uiId);
      const targetDocId = dmRecord?.firestoreDocId || uiId;
      docIdsToMark.push(targetDocId);
      const existingList = uiIdsByDocId.get(targetDocId) || [];
      existingList.push(uiId);
      uiIdsByDocId.set(targetDocId, existingList);
    }

    let confirmedUiIds: string[] = [];
    if (authUid) {
      try {
        const succeededDocIds = await markDirectMessagesReadInFirestore({
          dmIds: docIdsToMark,
          receiverAuthUid: authUid,
        });
        for (const docId of succeededDocIds) {
          locallyMarkedReadDmIdsRef.current.add(docId);
          const mappedUiIds = uiIdsByDocId.get(docId) || [docId];
          for (const uiId of mappedUiIds) {
            locallyMarkedReadDmIdsRef.current.add(uiId);
            confirmedUiIds.push(uiId);
          }
        }
      } catch {
        return [];
      }
    } else {
      confirmedUiIds = [...dmIds];
    }

    if (confirmedUiIds.length === 0) return [];

    const confirmedSet = new Set(confirmedUiIds);
    const nextMessages = dmMessagesRef.current.map((m) =>
      confirmedSet.has(m.id) && !m.isRead ? { ...m, isRead: true } : m
    );
    setDmMessages(nextMessages);

    const selfIds = new Set(
      [authUid, user?.uid, user?.id].filter((v): v is string => Boolean(v))
    );
    const unreadByPartner = new Map<string, number>();
    for (const m of nextMessages) {
      if (!selfIds.has(m.senderId) && !m.isRead && !dmBlockedIdsRef.current.has(m.senderId)) {
        unreadByPartner.set(m.senderId, (unreadByPartner.get(m.senderId) || 0) + 1);
      }
    }

    setConversations((prev) =>
      prev.map((c) => {
        const key = c.partnerUser.uid || c.partnerUser.id;
        const recalculated = unreadByPartner.get(key) ?? 0;
        return c.unreadCount !== recalculated ? { ...c, unreadCount: recalculated } : c;
      })
    );

    return confirmedUiIds;
  };

  const handleCreateCoinPurchaseRequest = async (pkg: {
    amount: number;
    priceLabel: string;
    paymentId: string;
  }): Promise<CoinPurchaseRequest> => {
    const liveUid = auth.currentUser?.uid || authUid;
    if (!user || !liveUid) {
      throw new Error('Please sign in with Google first to buy coins.');
    }
    const created = await createCoinPurchaseRequestInFirestore({
      buyerUser: user,
      authUid: liveUid,
      coins: pkg.amount,
      priceLabel: pkg.priceLabel,
      paymentId: pkg.paymentId,
    });
    showRoomToast(
      `Payment Successful ✅ ${pkg.amount} Coins - Pending for Approval ⏳`,
      3400
    );
    return created;
  };

  const handleApproveCoinPurchaseRequest = async (req: CoinPurchaseRequest) => {
    const liveUid = auth.currentUser?.uid || authUid;
    if (!user || !liveUid || !isCurrentUserOfficialOwner) {
      showRoomToast('Sirf App Official (Owner) hi accept kar sakta hai');
      return;
    }
    setProcessingCoinRequestId(req.id);
    try {
      await approveCoinPurchaseRequestInFirestore({
        request: req,
        approverUser: user,
        approverAuthUid: liveUid,
      });
      playSound('win');
      showRoomToast(`✅ Accepted ${req.coins} Coins for ${req.userName}`, 3000);
    } catch (err) {
      showRoomToast(
        err instanceof Error ? err.message : 'Coin accept nahi ho paya',
        3200
      );
    } finally {
      setProcessingCoinRequestId(null);
    }
  };

  const handleRejectCoinPurchaseRequest = async (
    req: CoinPurchaseRequest,
    reason: string
  ) => {
    const liveUid = auth.currentUser?.uid || authUid;
    if (!user || !liveUid || !isCurrentUserOfficialOwner) {
      showRoomToast('Sirf App Official (Owner) hi reject kar sakta hai');
      return;
    }
    setProcessingCoinRequestId(req.id);
    try {
      await rejectCoinPurchaseRequestInFirestore({
        requestId: req.id,
        reason,
        approverUser: user,
        approverAuthUid: liveUid,
      });
      showRoomToast(`❌ Rejected ${req.coins} Coins request`, 2600);
    } catch (err) {
      showRoomToast(
        err instanceof Error ? err.message : 'Coin reject nahi ho paya',
        3200
      );
    } finally {
      setProcessingCoinRequestId(null);
    }
  };

  const handleContactOwnerForRejectedRequest = async (
    req: CoinPurchaseRequest
  ) => {
    if (!user) return;
    setShowWalletModal(false);
    setRejectedCoinAlert(null);

    // DM sirf APP_OFFICIAL ko jayega — regular Room Admin ko nahi, chahe wo online ho
    const resolvedOwnerUid = OWNER_PRIMARY_UID;
    const myResolvedUid = authUid || user.uid || user.id;
    if (myResolvedUid === resolvedOwnerUid) {
      showRoomToast('Aap khud APP_OFFICIAL Owner hain!');
      return;
    }

    let fetchedOwner: Partial<User> | null = null;
    try {
      fetchedOwner = await fetchUserProfileFromFirestore(resolvedOwnerUid);
    } catch {
      fetchedOwner = null;
    }

    const resolvedOwnerName =
      fetchedOwner?.displayName ||
      fetchedOwner?.name ||
      PRIMARY_GOOGLE_USER.displayName ||
      'Official Host';
    const ownerPartner: User = {
      ...PRIMARY_GOOGLE_USER,
      ...(fetchedOwner || {}),
      id: resolvedOwnerUid,
      uid: resolvedOwnerUid,
      numericId: fetchedOwner?.numericId || PRIMARY_GOOGLE_USER.numericId || '187959',
      name: resolvedOwnerName,
      displayName: resolvedOwnerName,
      avatar:
        fetchedOwner?.frontDP ||
        fetchedOwner?.avatar ||
        PRIMARY_GOOGLE_USER.avatar,
      frontDP:
        fetchedOwner?.frontDP ||
        fetchedOwner?.avatar ||
        PRIMARY_GOOGLE_USER.avatar,
      role: 'APP_OFFICIAL',
      isOfficial: true,
    };

    if (!canReceiveOwnerSupportDM(ownerPartner)) {
      showRoomToast('DM sirf APP_OFFICIAL ko jayega — Admin ko DM blocked hai');
      return;
    }

    if (isInRoom) {
      setIsRoomMinimized(true);
      setIsInRoom(false);
    }
    setActiveDMPartner(ownerPartner);
    setActivePage('dms');

    const contactMsg = `Mera ${req.coins} Coins wala request reject hua, please check karo\nPayment: ${req.priceLabel} - ${req.coins} Coins`;
    handleSendDM(resolvedOwnerUid, contactMsg, ownerPartner);
    showRoomToast('Owner Official ko DM bhej diya gaya hai 👑', 2600);
  };

  const handleRecheckCoinRequestFromDM = async (
    partner: User,
    coinsHint?: number
  ) => {
    const liveUid = auth.currentUser?.uid || authUid;
    if (!user || !liveUid || !isCurrentUserOfficialOwner) {
      showRoomToast('Sirf App Official (Owner) hi request dobara check kar sakta hai');
      return;
    }

    const partnerUid = partner.uid || partner.id;
    if (!partnerUid) {
      setShowOwnerCoinRequestsModal(true);
      return;
    }

    setIsRecheckingCoinRequest(true);
    try {
      const partnerReqs = await fetchUserCoinRequestsForOwnerInFirestore(
        partnerUid,
        user
      );
      const targetReq =
        partnerReqs.find(
          (r) =>
            (r.status === 'REJECTED' || r.status === 'PENDING') &&
            (!coinsHint || r.coins === coinsHint)
        ) ||
        partnerReqs.find((r) => r.status === 'REJECTED' || r.status === 'PENDING');

      if (!targetReq) {
        const latestApproved = partnerReqs.find((r) => r.status === 'APPROVED');
        if (latestApproved) {
          showRoomToast(
            `✅ ${partner.displayName} ka ${latestApproved.coins} Coins request pehle hi approve ho chuka hai`,
            3000
          );
        } else {
          showRoomToast(`${partner.displayName} ka koi rejected/pending request nahi mila`, 2800);
        }
        setShowOwnerCoinRequestsModal(true);
        return;
      }

      if (targetReq.status === 'REJECTED') {
        await reopenCoinRequestForRecheckInFirestore({
          requestId: targetReq.id,
          approverUser: user,
          approverAuthUid: liveUid,
        });
        showRoomToast(
          `🔄 ${targetReq.coins} Coins request dobara check ke liye open ho gaya`,
          2800
        );
      }

      setShowOwnerCoinRequestsModal(true);
    } catch (err) {
      showRoomToast(
        err instanceof Error ? err.message : 'Request recheck nahi ho paya',
        3000
      );
    } finally {
      setIsRecheckingCoinRequest(false);
    }
  };

  const handleSendDM = (receiverId: string, text: string, receiverUser?: User) => {
    if (!user) return;
    if (dmBlockedIdSet.has(receiverId)) {
      showRoomToast('Unblock user to send a message');
      return;
    }
    const resolvedPartner =
      receiverUser ||
      activeDMPartner ||
      conversations.find(
        (c) => (c.partnerUser.uid || c.partnerUser.id) === receiverId
      )?.partnerUser ||
      null;

    // Coin-rejection / Owner-support DM sirf APP_OFFICIAL ko jayega (Admin ko block)
    if (
      /wala request reject hua/i.test(text) &&
      (!resolvedPartner || !canReceiveOwnerSupportDM(resolvedPartner))
    ) {
      showRoomToast('DM sirf APP_OFFICIAL ko jayega — Admin ko DM nahi jayega');
      return;
    }

    const senderUid = authUid || user.uid || user.id;
    const dmId = `dm-${Date.now()}-${senderUid.slice(0, 8)}`;
    const newDM: DirectMessage = {
      id: dmId,
      senderId: senderUid,
      receiverId,
      message: text,
      timestamp: Date.now(),
      isRead: false,
    };
    setDmMessages((prev) => [...prev, newDM]);

    if (resolvedPartner) {
      ensureDMConversationExists(resolvedPartner, text);
      if (authUid && !isMockSeedUserId(receiverId)) {
        void sendDirectMessageInFirestore({
          dmId,
          senderUser: user,
          receiverUser: resolvedPartner,
          text,
          authUid,
        });
      }
    }
  };

  const handleSendDMPhoto = async (
    receiverId: string,
    imageUrl: string,
    caption?: string,
    receiverUser?: User
  ): Promise<void> => {
    if (!user || !imageUrl) return;
    if (dmBlockedIdSet.has(receiverId)) {
      showRoomToast('Unblock user to send a photo');
      return;
    }
    const senderUid = authUid || user.uid || user.id;
    if (!senderUid || senderUid === receiverId) return;

    const cleanCaption = caption?.trim() || '';
    const displayMessage = cleanCaption ? `📷 ${cleanCaption}` : '📷 Photo';
    const dmId = `dm-photo-${Date.now()}-${senderUid.slice(0, 8)}`;

    const optimisticDM: DirectMessage = {
      id: dmId,
      senderId: senderUid,
      receiverId,
      message: displayMessage,
      timestamp: Date.now(),
      isRead: false,
      type: 'photo',
      imageUrl,
    };
    setDmMessages((prev) => [...prev, optimisticDM]);

    const resolvedPartner =
      receiverUser ||
      activeDMPartner ||
      conversations.find(
        (c) => (c.partnerUser.uid || c.partnerUser.id) === receiverId
      )?.partnerUser ||
      null;

    if (resolvedPartner) {
      ensureDMConversationExists(resolvedPartner, displayMessage);
      if (authUid && !isMockSeedUserId(receiverId)) {
        await sendDirectMessageInFirestore({
          dmId,
          senderUser: user,
          receiverUser: resolvedPartner,
          text: displayMessage,
          authUid,
          type: 'photo',
          imageUrl,
        });
      }
    }
  };

  const handleSendDMGif = async (
    receiverId: string,
    gifUrl: string,
    label?: string,
    receiverUser?: User
  ): Promise<void> => {
    if (!user || !gifUrl) return;
    if (dmBlockedIdSet.has(receiverId)) {
      showRoomToast('Unblock user to send a GIF');
      return;
    }
    const senderUid = authUid || user.uid || user.id;
    if (!senderUid || senderUid === receiverId) return;

    const cleanLabel = label?.trim() || '';
    const displayMessage =
      cleanLabel && cleanLabel !== 'GIF' ? `🎞️ ${cleanLabel}` : '🎞️ GIF';
    const dmId = `dm-gif-${Date.now()}-${senderUid.slice(0, 8)}`;

    const optimisticDM: DirectMessage = {
      id: dmId,
      senderId: senderUid,
      receiverId,
      message: displayMessage,
      timestamp: Date.now(),
      isRead: false,
      type: 'gif',
      imageUrl: gifUrl,
    };
    setDmMessages((prev) => [...prev, optimisticDM]);

    const resolvedPartner =
      receiverUser ||
      activeDMPartner ||
      conversations.find(
        (c) => (c.partnerUser.uid || c.partnerUser.id) === receiverId
      )?.partnerUser ||
      null;

    if (resolvedPartner) {
      ensureDMConversationExists(resolvedPartner, displayMessage);
      if (authUid && !isMockSeedUserId(receiverId)) {
        await sendDirectMessageInFirestore({
          dmId,
          senderUser: user,
          receiverUser: resolvedPartner,
          text: displayMessage,
          authUid,
          type: 'gif',
          imageUrl: gifUrl,
        });
      }
    }
  };

  const handleSendRoomInviteDM = async (
    targetUser: User,
    inviteText: string,
    invitedRoomId: string
  ): Promise<void> => {
    if (!user) return;
    const senderUid = authUid || user.uid || user.id;
    const receiverKey = targetUser.uid || targetUser.id;
    if (!receiverKey || receiverKey === senderUid) return;

    ensureDMConversationExists(targetUser, inviteText);

    if (authUid && !isMockSeedUserId(receiverKey)) {
      const saved = await sendRoomInviteDmInFirestore({
        senderUser: user,
        receiverUser: targetUser,
        inviteText,
        roomId: invitedRoomId,
        authUid,
      });
      if (saved) {
        setDmMessages((prev) => {
          if (prev.some((m) => m.id === saved.id)) return prev;
          return [...prev, saved];
        });
      }
    }
  };

  const resolveKnownUserById = (targetId: string): User | null => {
    if (
      selectedUserForModal &&
      (selectedUserForModal.uid === targetId || selectedUserForModal.id === targetId)
    ) {
      return selectedUserForModal;
    }
    const fromConv = conversations.find(
      (c) => c.partnerUser.uid === targetId || c.partnerUser.id === targetId
    )?.partnerUser;
    if (fromConv) return fromConv;

    const fromFollow = followingUsers.find(
      (u) => u.uid === targetId || u.id === targetId
    );
    if (fromFollow) return fromFollow;

    if (activeRoom) {
      for (const s of activeRoom.seats) {
        if (
          s.user &&
          (s.user.uid === targetId || s.user.id === targetId || s.userId === targetId)
        ) {
          return s.user;
        }
      }
      const fromOnline = (activeRoom.onlineUsers || []).find(
        (u) => u.uid === targetId || u.id === targetId
      );
      if (fromOnline) return fromOnline;
    }
    return null;
  };

  const handleToggleFollowUser = (targetUserId: string, explicitUser?: User | null) => {
    if (!user) return;
    const candidate = explicitUser || resolveKnownUserById(targetUserId);
    const canonicalId = candidate?.uid || candidate?.id || targetUserId;
    if (!canonicalId || canonicalId === (authUid || user.uid || user.id)) return;

    const currentlyFollowing = Boolean(
      user.following?.includes(canonicalId) || user.following?.includes(targetUserId)
    );

    setUser((prev) => {
      if (!prev) return null;
      const existing = prev.following ? [...prev.following] : [];
      const filtered = existing.filter(
        (id) => id !== canonicalId && id !== targetUserId
      );
      const nextFollowing = currentlyFollowing ? filtered : [...filtered, canonicalId];
      return { ...prev, following: nextFollowing };
    });

    if (currentlyFollowing) {
      setFollowingUsers((prev) =>
        prev.filter((u) => (u.uid || u.id) !== canonicalId && u.id !== targetUserId)
      );
      if (authUid) {
        void unfollowUserInFirestore(authUid, canonicalId);
      }
    } else if (candidate) {
      setFollowingUsers((prev) => {
        if (prev.some((u) => (u.uid || u.id) === canonicalId)) return prev;
        return [candidate, ...prev];
      });
      if (authUid) {
        void followUserInFirestore(authUid, candidate, user);
      }
    }
  };

  const handleEquipFrame = (frameId: string) => {
    if (!user) return;
    const nowMs = Date.now();
    const myScope = authUid || user.uid || user.id || 'self';
    const prunedOwned = mergeAndPruneOwnedFrames24h(
      user.ownedFrames || [],
      [],
      myScope,
      nowMs
    );

    if (frameId === DISABLED_FRAME_ID) {
      handleUpdateUser({
        ownedFrames: prunedOwned,
        equippedFrame: DISABLED_FRAME_ID,
      });
      showRoomToast('Avatar frame disabled');
      return;
    }

    if (frameId === 'enable_auto') {
      const bestToken = getBestEnableFrameToken(prunedOwned, myScope, nowMs);
      handleUpdateUser({
        ownedFrames: prunedOwned,
        equippedFrame: bestToken,
      });
      showRoomToast('Avatar frame enabled!');
      return;
    }

    const baseId = parseFrameToken(frameId)?.frameId || frameId;

    if (baseId === 'white_border' || baseId === 'admin_golden_crown') {
      handleUpdateUser({
        ownedFrames: prunedOwned,
        equippedFrame: 'white_border',
      });
      showRoomToast('Avatar frame enabled!');
      return;
    }

    const validExp = getOwnedFrameExpiresAtMs(prunedOwned, baseId, nowMs, myScope);
    if (!validExp || validExp <= nowMs) {
      showRoomToast('Store frame expired (24h limit). Buy again for 24 Hours!');
      handleUpdateUser({
        ownedFrames: prunedOwned,
        equippedFrame: 'white_border',
      });
      return;
    }

    const activeToken = `${baseId}__${Math.floor(validExp)}`;
    handleUpdateUser({
      ownedFrames: prunedOwned,
      equippedFrame: activeToken,
    });
    showRoomToast(`${FRAME_DEFINITIONS[baseId]?.name || 'Frame'} enabled!`);
  };

  const handleToggleFrameEnabled = (enable: boolean) => {
    handleEquipFrame(enable ? 'enable_auto' : DISABLED_FRAME_ID);
  };

  const handleBuyFrame = (frameId: string, cost: number) => {
    if (!user) return;
    const baseId = parseFrameToken(frameId)?.frameId || frameId;
    if (!isExpirableStoreFrameId(baseId)) {
      handleEquipFrame('white_border');
      return;
    }
    if (user.coins < cost) {
      showRoomToast('Coin khatam, recharge karo!');
      setShowWalletModal(true);
      return;
    }
    const nowMs = Date.now();
    const myScope = authUid || user.uid || user.id || 'self';
    const token24h = encodeStoreFrameToken(baseId, nowMs + STORE_FRAME_DURATION_MS);
    const nextOwned = mergeAndPruneOwnedFrames24h(
      user.ownedFrames || [],
      [token24h],
      myScope,
      nowMs
    );
    handleUpdateUser({
      coins: user.coins - cost,
      ownedFrames: nextOwned,
      equippedFrame: token24h,
    });
    showRoomToast(`${FRAME_DEFINITIONS[baseId]?.name || 'Frame'} equipped for 24 Hours!`);
  };

  const handleEquipBubble = (bubbleId: string) => {
    if (!user) return;
    const nextUser: User = { ...user, equippedBubble: bubbleId };
    setUser(nextUser);
    if (authUid) {
      void upsertUserProfileInFirestore(nextUser, authUid);
      void syncUserDpInRoomsFirestore({
        user: nextUser,
        authUid,
        activeRoomId: activeRoom?.id || null,
      });
    }
  };

  const handleBuyBubble = (bubbleId: string, cost: number) => {
    if (!user) return;
    if (user.coins < cost) {
      setShowWalletModal(true);
      return;
    }
    const nextUser: User = {
      ...user,
      coins: user.coins - cost,
      ownedBubbles: [...(user.ownedBubbles || []), bubbleId],
      equippedBubble: bubbleId,
    };
    setUser(nextUser);
    if (authUid) {
      void upsertUserProfileInFirestore(nextUser, authUid);
      void syncUserDpInRoomsFirestore({
        user: nextUser,
        authUid,
        activeRoomId: activeRoom?.id || null,
      });
    }
  };

  const applyThemeTokenToActiveRoomIfHost = (roomThemeToken: string | null) => {
    if (!activeRoom || !isCurrentRoomAdmin) return;
    setActiveRoom((prev) => (prev ? { ...prev, roomTheme: roomThemeToken } : prev));
    setRooms((prev) =>
      prev.map((r) => (r.id === activeRoom.id ? { ...r, roomTheme: roomThemeToken } : r))
    );
    if (authUid) {
      void updateRoomThemeInFirestore({
        roomId: activeRoom.id,
        authUid,
        roomThemeToken,
      });
    }
  };

  const handleEquipRoomTheme = (themeId: string) => {
    if (!user) return;
    const nowMs = Date.now();
    const myScope = authUid || user.uid || user.id || 'self';
    const prunedOwned = mergeAndPruneOwnedThemes24h(
      user.ownedThemes || [],
      [],
      myScope,
      nowMs
    );

    if (themeId === DISABLED_THEME_ID) {
      saveLocalUserThemeState(myScope, DISABLED_THEME_ID, prunedOwned);
      handleUpdateUser({
        ownedThemes: prunedOwned,
        equippedTheme: DISABLED_THEME_ID,
      });
      applyThemeTokenToActiveRoomIfHost(null);
      showRoomToast('Room theme disabled');
      return;
    }

    if (themeId === 'enable_auto') {
      const bestToken = getBestEnableThemeToken(prunedOwned, myScope, nowMs);
      saveLocalUserThemeState(myScope, bestToken, prunedOwned);
      handleUpdateUser({
        ownedThemes: prunedOwned,
        equippedTheme: bestToken,
      });
      const isStoreToken = bestToken !== DEFAULT_ROOM_THEME_ID;
      applyThemeTokenToActiveRoomIfHost(isStoreToken ? bestToken : null);
      showRoomToast('Room theme enabled!');
      return;
    }

    const baseId = parseThemeToken(themeId)?.themeId || themeId;

    if (baseId === DEFAULT_ROOM_THEME_ID) {
      saveLocalUserThemeState(myScope, DEFAULT_ROOM_THEME_ID, prunedOwned);
      handleUpdateUser({
        ownedThemes: prunedOwned,
        equippedTheme: DEFAULT_ROOM_THEME_ID,
      });
      applyThemeTokenToActiveRoomIfHost(null);
      showRoomToast('Default Night Velvet stage applied');
      return;
    }

    const validExp = getOwnedThemeExpiresAtMs(prunedOwned, baseId, nowMs, myScope);
    if (!validExp || validExp <= nowMs) {
      showRoomToast('Room theme expired (24h limit). Buy again for 24 Hours!');
      saveLocalUserThemeState(myScope, DEFAULT_ROOM_THEME_ID, prunedOwned);
      handleUpdateUser({
        ownedThemes: prunedOwned,
        equippedTheme: DEFAULT_ROOM_THEME_ID,
      });
      applyThemeTokenToActiveRoomIfHost(null);
      return;
    }

    const activeToken = `${baseId}__${Math.floor(validExp)}`;
    saveLocalUserThemeState(myScope, activeToken, prunedOwned);
    handleUpdateUser({
      ownedThemes: prunedOwned,
      equippedTheme: activeToken,
    });
    applyThemeTokenToActiveRoomIfHost(activeToken);
    showRoomToast(`${ROOM_THEME_DEFINITIONS[baseId]?.name || 'Room theme'} applied!`);
  };

  const handleBuyRoomTheme = (themeId: string, cost: number) => {
    if (!user) return;
    const baseId = parseThemeToken(themeId)?.themeId || themeId;
    if (!isExpirableStoreThemeId(baseId)) {
      handleEquipRoomTheme(DEFAULT_ROOM_THEME_ID);
      return;
    }
    if (user.coins < cost) {
      setShowWalletModal(true);
      return;
    }
    const nowMs = Date.now();
    const myScope = authUid || user.uid || user.id || 'self';
    const token24h = encodeStoreThemeToken(baseId, nowMs + STORE_THEME_DURATION_MS);
    const nextOwned = mergeAndPruneOwnedThemes24h(
      user.ownedThemes || [],
      [token24h],
      myScope,
      nowMs
    );
    saveLocalUserThemeState(myScope, token24h, nextOwned);
    handleUpdateUser({
      coins: user.coins - cost,
      ownedThemes: nextOwned,
      equippedTheme: token24h,
    });
    applyThemeTokenToActiveRoomIfHost(token24h);
    showRoomToast(
      `${ROOM_THEME_DEFINITIONS[baseId]?.name || 'Room Theme'} unlocked for 24 Hours!`
    );
  };

  const isUserAdminOfRoom = (targetRoom: Chatroom): boolean => {
    return isUserRoomOwner(
      targetRoom,
      {
        id: user?.id,
        uid: currentUserId,
        authUid: auth.currentUser?.uid || authUid,
      },
      isCurrentUserPrimaryAdmin
    );
  };

  const handleSendPkBattleRequest = async (
    targetRoom: Chatroom,
    durationSec: PkBattleDurationSec
  ): Promise<boolean> => {
    if (!user || !activeRoom) return false;
    if (!isCurrentRoomAdmin) {
      showRoomToast('Only Room Admin can start a PK Battle.');
      return false;
    }
    if (isRoomLocked) {
      showRoomToast('Take your Admin seat first to start a PK Battle!');
      return false;
    }
    const liveAuthUid = auth.currentUser?.uid || authUid;
    if (!liveAuthUid) return false;

    const result = await sendPkBattleRequestInFirestore({
      challengerRoom: activeRoom,
      challengerAdmin: user,
      challengerAuthUid: liveAuthUid,
      targetRoom,
      durationSec,
    });

    if (!result.ok) {
      if (result.reason === 'target_offline') {
        showRoomToast('Us room ka Admin abhi online active nahi hai!');
      } else if (result.reason === 'busy') {
        showRoomToast('Room is already in an active PK Battle!');
      } else {
        showRoomToast('Unable to send PK Battle request right now.');
      }
      return false;
    }

    showRoomToast(
      `Battle request (${formatPkDurationLabel(durationSec)}) sent to ${targetRoom.name}!`,
      2800
    );
    return true;
  };

  const handleToggleOpenToBattle = async (nextOpen: boolean): Promise<boolean> => {
    if (!user || !activeRoom) return false;
    if (!isCurrentRoomAdmin) {
      showRoomToast('Only Room Admin can change Open to Battle status.');
      return false;
    }
    if (isPrivateCoupleRoom(activeRoom)) {
      showRoomToast('Private rooms cannot enable PK Battle.');
      return false;
    }
    if (nextOpen && isRoomLocked) {
      showRoomToast('Take your Admin seat first to enable Open to Battle!');
      return false;
    }

    const roomId = activeRoom.id;
    const prevOpen = Boolean(activeRoom.openToBattle);

    setActiveRoom((prev) =>
      prev && prev.id === roomId ? { ...prev, openToBattle: nextOpen } : prev
    );
    setRooms((prev) =>
      prev.map((rm) => (rm.id === roomId ? { ...rm, openToBattle: nextOpen } : rm))
    );

    const saved = await setRoomOpenToBattleInFirestore(roomId, nextOpen);
    if (!saved) {
      setActiveRoom((prev) =>
        prev && prev.id === roomId ? { ...prev, openToBattle: prevOpen } : prev
      );
      setRooms((prev) =>
        prev.map((rm) => (rm.id === roomId ? { ...rm, openToBattle: prevOpen } : rm))
      );
      showRoomToast('Could not update Open to Battle status.');
      return false;
    }

    showRoomToast(
      nextOpen
        ? 'Room is now Open to Battle! Tap Find Match to auto-match.'
        : 'Open to Battle turned off.',
      2500
    );
    return true;
  };

  const handleFindPkAutoMatch = async (
    durationSec: PkBattleDurationSec
  ): Promise<boolean> => {
    if (!user || !activeRoom) return false;
    if (!isCurrentRoomAdmin) {
      showRoomToast('Only Room Admin can start a PK Battle.');
      return false;
    }
    if (isRoomLocked) {
      showRoomToast('Take your Admin seat first to start a PK Battle!');
      return false;
    }
    if (!activeRoom.openToBattle) {
      showRoomToast('Turn on Open to Battle first to use Find Match.');
      return false;
    }
    const liveAuthUid = auth.currentUser?.uid || authUid;
    if (!liveAuthUid) return false;

    const result = await findAndAutoMatchPkBattleInFirestore({
      challengerRoom: activeRoom,
      challengerAdmin: user,
      challengerAuthUid: liveAuthUid,
      candidateRooms: rooms,
      durationSec,
    });

    if (!result.ok) {
      if (result.reason === 'busy') {
        showRoomToast('Open rooms are currently busy in another PK Battle.');
      } else {
        showRoomToast('No other Open to Battle rooms with an active Admin right now.');
      }
      return false;
    }

    showRoomToast(
      `Auto-matched with ${result.matchedRoomName}! Battle request (${formatPkDurationLabel(durationSec)}) sent.`,
      3000
    );
    return true;
  };

  const handleAcceptIncomingPkRequest = async (battle: PkBattleSession) => {
    if (!user) return;
    setIsProcessingIncomingPk(true);
    try {
      const accepted = await acceptPkBattleRequestInFirestore(battle, user);
      if (accepted) {
        playSound('win');
        setIncomingPkRequest(null);
      } else {
        showRoomToast('Could not accept PK Battle request.');
      }
    } finally {
      setIsProcessingIncomingPk(false);
    }
  };

  const handleDeclineIncomingPkRequest = async (battleId: string) => {
    setIsProcessingIncomingPk(true);
    try {
      await declinePkBattleRequestInFirestore(battleId);
      setIncomingPkRequest(null);
      showRoomToast('PK Battle request declined.');
    } finally {
      setIsProcessingIncomingPk(false);
    }
  };

  const handleCancelOutgoingPkRequest = async (battleId: string) => {
    await cancelPkBattleRequestInFirestore(battleId);
    setOutgoingPkRequest(null);
    showRoomToast('PK Battle request cancelled.');
  };

  const handleEndActivePkBattle = async (battleId: string) => {
    await endPkBattleInFirestore(battleId);
    setActivePkBattle(null);
    showRoomToast('PK Battle ended.');
  };

  const enterUnlockedOrAdminRoom = (
    room: Chatroom,
    adminAvailableHint?: boolean
  ) => {
    if (!user) return;
    void unlockRoomAudio();
    const prevJoinedRoomId = activeJoinedRoomRef.current;
    const alreadyJoinedThisRoom =
      prevJoinedRoomId === room.id && (isInRoom || isRoomMinimized);

    // Returning from minimized state: restore stage view (and reclaim Seat 1 if Admin's room was locked)
    if (alreadyJoinedThisRoom) {
      setIsInRoom(true);
      setIsRoomMinimized(false);
      setActivePage('stage');
      if (isUserBirthdayToday(currentUser)) {
        setBirthdayConfettiData({
          userName: currentUser.displayName || 'Member',
          avatar: currentUser.frontDP || currentUser.avatar || currentUser.photoURL || '',
        });
      }
      const liveRestoreUid = auth.currentUser?.uid || authUid;
      if (liveRestoreUid) {
        void upsertRoomPresenceInFirestore(room.id, user, liveRestoreUid);
        if (isUserAdminOfRoom(room) && !myActiveSeatRef.current && isRoomLocked) {
          void handleTakeSeat(1);
        }
      }
      return;
    }

    if (authUid && prevJoinedRoomId && prevJoinedRoomId !== room.id) {
      void stopRoomMusicIfOwnerInFirestore(prevJoinedRoomId, authUid);
      void leaveRoomCompletelyInFirestore(prevJoinedRoomId, authUid);
    }
    if (prevJoinedRoomId && prevJoinedRoomId !== room.id) {
      clearSessionMessagesForRoom(prevJoinedRoomId);
      stopMusicTrackCompletely(false);
    }

    if (giftAnimationTimerRef.current) {
      clearTimeout(giftAnimationTimerRef.current);
    }
    if (giftComboTimerRef.current) {
      clearTimeout(giftComboTimerRef.current);
    }
    setActiveGiftEvent(null);
    setGiftComboBanner(null);
    setGiftAnimationFor(null);
    setSelectedGiftReceiver(null);
    setShowGiftMenu(false);
    setShowPKBattleModal(false);
    setShowMusicModal(false);
    setShowSeatRequestsModal(false);
    lastSeenGiftEventIdRef.current = null;

    const roomAdminEntry = isUserAdminOfRoom(room);
    const initialAdminPresent = roomAdminEntry
      ? true
      : adminAvailableHint !== undefined
        ? adminAvailableHint
        : Boolean(room.adminPresent);
    isCurrentRoomAdminRef.current = roomAdminEntry;
    approvedSeatedInSessionRef.current = roomAdminEntry;
    requestedSeatInSessionAtMsRef.current = 0;
    roomEnteredAtMsRef.current = Date.now();
    roomEnteredServerEstMsRef.current = getEstimatedServerNowMs();
    prevApprovedSeatIdRef.current = roomAdminEntry ? 1 : null;
    adminIntentionallyLeftSeatRef.current = false;

    const selfResolvedUid = auth.currentUser?.uid || authUid || user.uid || user.id;
    const initialRoomMuted = roomAdminEntry ? !hasMicPermission : true;

    if (roomAdminEntry) {
      lastAdminAutoClaimAtMsRef.current = Date.now();
      adminClaimingSeatRef.current = {
        roomId: room.id,
        seatId: 1,
        untilMs: Date.now() + 12_000,
      };
    } else {
      adminClaimingSeatRef.current = null;
    }

    const baseNormalizedSeats =
      Array.isArray(room.seats) && room.seats.length === 8
        ? room.seats
        : normalizeSeatsFromFirestore(room.seats);

    const initialSanitizedRoom: Chatroom = {
      ...room,
      adminPresent: initialAdminPresent,
      seats: baseNormalizedSeats.map((s, idx): Seat => {
        const seatIdNum = s.id || idx + 1;
        if (roomAdminEntry && seatIdNum === 1) {
          return {
            id: 1,
            status: 'occupied',
            userId: selfResolvedUid,
            numericId: getUserDisplayId(user),
            user,
            isSpeaking: !initialRoomMuted,
            isMuted: initialRoomMuted,
            isLocked: false,
          };
        }
        const occId = s.user?.uid || s.userId || s.user?.id || '';
        const isSelfOnAnySeat = Boolean(
          occId && (occId === selfResolvedUid || occId === user.id)
        );
        // Non-admin seats (2..8) always start empty until live Firestore seats load;
        // stale Seat 1 is also cleared when entering a locked room without an active Admin
        if (
          s.status === 'occupied' &&
          (isMockSeedUserId(occId) ||
            seatIdNum >= 2 ||
            (!roomAdminEntry && (isSelfOnAnySeat || (!initialAdminPresent && seatIdNum === 1))))
        ) {
          const safeLocked = seatIdNum === 1 ? false : Boolean(s.isLocked);
          return {
            id: seatIdNum,
            status: safeLocked ? 'locked' : 'empty',
            userId: null,
            numericId: null,
            user: null,
            isSpeaking: false,
            isMuted: false,
            isLocked: safeLocked,
          };
        }
        return seatIdNum === 1 ? { ...s, isLocked: false } : s;
      }),
      onlineUsers: [
        user,
        ...(room.onlineUsers || []).filter(
          (u) => !isMockSeedUserId(u.uid || u.id) && (u.uid || u.id) !== (user.uid || user.id)
        ),
      ],
    };

    setActiveRoom(initialSanitizedRoom);
    if (roomAdminEntry) {
      setRooms((prev) =>
        prev.map((rm) => (rm.id === room.id ? initialSanitizedRoom : rm))
      );
    }
    setIsInRoom(true);
    setIsRoomMinimized(false);
    setActivePage('stage');

    if (!roomAdminEntry && !initialAdminPresent) {
      showRoomToast('Listener Mode — Seats & comments unlock when Admin joins', 2800);
    }

    // Trigger celebratory birthday confetti when entering room on user's birthday
    if (isUserBirthdayToday(currentUser)) {
      setBirthdayConfettiData({
        userName: currentUser.displayName || 'Member',
        avatar: currentUser.frontDP || currentUser.avatar || currentUser.photoURL || '',
      });
    }

    // Room join hote hi mic on for seated Admin (acquires & publishes micTrack immediately)
    setIsMuted(initialRoomMuted);
    activeJoinedRoomRef.current = room.id;

    if (roomAdminEntry) {
      void requestLiveMicStream().then((granted) => {
        if (!granted || activeJoinedRoomRef.current !== room.id) return;
        setHasMicPermission(true);
        localStorage.setItem('nugget_mic_permission', 'true');
        setIsMuted(false);
        setActiveRoom((prev) => {
          if (!prev || prev.id !== room.id) return prev;
          return {
            ...prev,
            seats: prev.seats.map((s) =>
              s.id === 1 && s.status === 'occupied'
                ? { ...s, isMuted: false, isSpeaking: true }
                : s
            ),
          };
        });
        const liveUid = auth.currentUser?.uid || authUid;
        if (liveUid) {
          void setSeatMutedInFirestore(room.id, 1, liveUid, false);
        }
      });
    }

    const canAnnounceEntryInChat = roomAdminEntry || initialAdminPresent;
    const entryAtMs = Date.now();
    const safeEntryRoomSuffix = sanitizeFirestoreId(room.id, 'room').slice(0, 32);
    const safeEntryUserSuffix = sanitizeFirestoreId(user.id, 'u').slice(0, 12);
    const entryRoomTitle = (room.name || 'the Room').trim();
    const entryMsg: Message = {
      id: `entry-${safeEntryRoomSuffix}-${safeEntryUserSuffix}-${entryAtMs}`,
      user: buildImmutableRoomMessageUser(user, selfResolvedUid),
      message: `Welcome to ${entryRoomTitle} ✨`,
      time: new Date(entryAtMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAtMs: entryAtMs,
    };

    if (prevJoinedRoomId && prevJoinedRoomId !== room.id) {
      setMessages([]);
    }

    const liveEntryUid = auth.currentUser?.uid || authUid;
    if (liveEntryUid) {
      // Listener presence + room entry greeting ONLY when unlocked; non-admin visitors enter in Listen-Only Mode
      void upsertRoomPresenceInFirestore(room.id, user, liveEntryUid);
      if (canAnnounceEntryInChat) {
        void sendRoomMessageInFirestore({
          roomId: room.id,
          msg: entryMsg,
          senderUser: user,
          authUid: liveEntryUid,
          isPrivateRoom: isPrivateCoupleRoom(room),
          roomFallback: room,
          isRoomAdminHint: roomAdminEntry,
        })
          .then((ok) => {
            if (ok && activeJoinedRoomRef.current === room.id) {
              for (const [id, entry] of sessionSentMessagesRef.current.entries()) {
                if (
                  entry.roomId === room.id &&
                  !entry.msg.giftData &&
                  entry.msg.user?.id === user.id &&
                  entry.msg.id.startsWith('entry-')
                ) {
                  sessionSentMessagesRef.current.delete(id);
                }
              }
              recordSessionRoomMessage(room.id, entryMsg);
            }
          })
          .catch(() => {});
      }

      if (roomAdminEntry) {
        void joinOrClaimSeatInFirestore({
          roomId: room.id,
          roomFallback: room,
          user,
          authUid: liveEntryUid,
          preferredSeatId: 1,
          autoAssignIfUnseated: true,
          initialMuted: initialRoomMuted,
        })
          .then((claimedSeatNum) => {
            if (claimedSeatNum !== null && activeJoinedRoomRef.current === room.id) {
              const currentMuted = effectiveIsMutedRef.current;
              setActiveRoom((prev) => {
                if (!prev || prev.id !== room.id) return prev;
                return {
                  ...prev,
                  adminPresent: true,
                  seats: prev.seats.map((s) =>
                    s.id === claimedSeatNum
                      ? {
                          ...s,
                          status: 'occupied',
                          userId: liveEntryUid,
                          numericId: getUserDisplayId(user),
                          user,
                          isSpeaking: !currentMuted,
                          isMuted: currentMuted,
                          isLocked: false,
                        }
                      : s
                  ),
                };
              });
            } else if (
              claimedSeatNum === null &&
              adminClaimingSeatRef.current?.roomId === room.id
            ) {
              adminClaimingSeatRef.current = null;
            }
          })
          .catch(() => {
            if (adminClaimingSeatRef.current?.roomId === room.id) {
              adminClaimingSeatRef.current = null;
            }
          });
      } else {
        // Clear any leftover seat from a prior session so non-admin users must manually touch a seat via handleTakeSeat
        void clearOwnSeatsOnRoomEntryInFirestore(room.id, liveEntryUid);
      }
    }
  };

  const handleSelectRoom = async (room: Chatroom) => {
    if (!user) return;
    void unlockRoomAudio();
    const alreadyJoinedThisRoom =
      activeJoinedRoomRef.current === room.id && (isInRoom || isRoomMinimized);

    // Room Admin can always enter their own room to sit on Seat 1 and unlock it
    if (alreadyJoinedThisRoom || isUserAdminOfRoom(room)) {
      enterUnlockedOrAdminRoom(room);
      return;
    }

    const selfUid = auth.currentUser?.uid || authUid || currentUserId;
    if (selfUid) {
      const isBlocked = await checkIsUserBlockedInRoomInFirestore(room.id, selfUid);
      if (isBlocked) {
        showRoomToast('You are blocked from entering this room');
        return;
      }
    }

    const adminStillInRoom = await checkAdminInRoom(room); // firestore se fresh check
    enterUnlockedOrAdminRoom(room, adminStillInRoom);
  };

  const handleRoomLinkClick = async (rawRoomId: string) => {
    if (!user || !rawRoomId) return;

    // 1. Close keyboard if open
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    playSound('click');
    console.log('Joining room via DM link:', rawRoomId);
    setRoomJoinToast('Joining room...');

    try {
      // 2. Resolve room from live rooms list or Firestore
      let targetRoom: Chatroom | null = findMatchingRoomInList(rawRoomId, rooms);
      if (!targetRoom) {
        targetRoom = await fetchRoomByIdFromFirestore(rawRoomId);
      }

      // If someone shared a brand-new valid custom roomId not yet in Firestore, create & open it
      if (!targetRoom && authUid) {
        const cleanId = rawRoomId.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
        if (cleanId) {
          const normalizedNewId = cleanId.toLowerCase().startsWith('room-')
            ? cleanId
            : `room-${cleanId}`;
          targetRoom = await createRoomInFirestore({
            roomId: normalizedNewId,
            name: formatFallbackRoomTitle(cleanId),
            category: 'Party',
            hostUser: user,
            authUid,
          });
        }
      }

      if (!targetRoom) {
        showRoomToast('Room not found', 1800);
        return;
      }

      // Check block status & Admin availability (visitors can still enter in Listen-Only Mode when Admin is absent)
      let adminAvailableHint: boolean | undefined = undefined;
      const isInviteRoomAdmin = isUserAdminOfRoom(targetRoom);
      if (!isInviteRoomAdmin) {
        const selfUid = auth.currentUser?.uid || authUid || currentUserId;
        if (selfUid) {
          const isBlocked = await checkIsUserBlockedInRoomInFirestore(targetRoom.id, selfUid);
          if (isBlocked) {
            showRoomToast('You are blocked from entering this room');
            return;
          }
        }
        adminAvailableHint = await checkAdminInRoom(targetRoom); // firestore se fresh check
      }

      // 3. Leave current room cleanly if already in a different room
      const currentRoomId = activeJoinedRoomRef.current;
      if (authUid && currentRoomId && currentRoomId !== targetRoom.id) {
        await stopRoomMusicIfOwnerInFirestore(currentRoomId, authUid);
        await leaveRoomCompletelyInFirestore(currentRoomId, authUid);
        activeJoinedRoomRef.current = null;
      }

      // 4. Close overlays/DM view and enter target room screen directly
      setSelectedUserForModal(null);
      setShowOnlineUsersModal(false);
      setShowGiftMenu(false);
      setShowProfileSettingsModal(false);
      setActiveDMPartner(null);

      enterUnlockedOrAdminRoom(targetRoom, adminAvailableHint);
      if (isInviteRoomAdmin || adminAvailableHint !== false) {
        showRoomToast(`Joined ${targetRoom.name}! 🎙️`, 1600);
      }
    } catch {
      showRoomToast('Could not join room. Check connection.', 2000);
    }
  };

  const [pendingDeepLinkRoomId, setPendingDeepLinkRoomId] = useState<string | null>(null);
  const [webApkInviteRoomId, setWebApkInviteRoomId] = useState<string | null>(() => {
    if (typeof window === 'undefined' || Capacitor.isNativePlatform()) return null;
    const params = new URLSearchParams(window.location.search);
    if (params.get('d') === 'n') {
      return extractRoomId(window.location.href);
    }
    return null;
  });

  // Listen for Android/iOS APK App Links (https://nuggetparty.app/room/xxx?d=n) & Deep Links (nuggetparty://room/xxx)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let active = true;

    void CapacitorApp.getLaunchUrl()
      .then((launch) => {
        if (active && launch?.url) {
          const rid = extractRoomId(launch.url);
          if (rid) setPendingDeepLinkRoomId(rid);
        }
      })
      .catch(() => {
        // Ignore if no launch URL
      });

    const listenerPromise = CapacitorApp.addListener('appUrlOpen', (event) => {
      const rid = extractRoomId(event.url);
      if (rid) {
        setPendingDeepLinkRoomId(rid);
      }
    });

    return () => {
      active = false;
      void listenerPromise.then((handle) => handle.remove());
    };
  }, []);

  // Join room automatically when APK deep link or web Continue-on-Web triggers
  useEffect(() => {
    if (!pendingDeepLinkRoomId || !authUid || !user) return;
    const targetId = pendingDeepLinkRoomId;
    setPendingDeepLinkRoomId(null);
    void handleRoomLinkClick(targetId);
  }, [pendingDeepLinkRoomId, authUid, user]);

  // Auto-open shared invite link (?room=101, /room/101, /chatroom/101, or nuggetparty://room/101) once authenticated
  useEffect(() => {
    if (!authUid || !user || handledUrlInviteRef.current || rooms.length === 0) return;
    const fullHref = window.location.href;
    const params = new URLSearchParams(window.location.search);
    const isExternalTrackingShare =
      !Capacitor.isNativePlatform() && params.get('d') === 'n';
    const invitedRoomParam = params.get('room') || extractRoomId(fullHref);

    if (!invitedRoomParam) {
      handledUrlInviteRef.current = true;
      return;
    }

    handledUrlInviteRef.current = true;
    if (
      window.location.pathname.startsWith('/room/') ||
      window.location.pathname.startsWith('/chatroom/') ||
      window.location.search.includes('room=') ||
      window.location.search.includes('d=n')
    ) {
      window.history.replaceState({}, '', '/');
    }

    // If opened externally on web with ?d=n, ApkRoomDownloadModal handles prompt first
    if (isExternalTrackingShare) {
      return;
    }

    void handleRoomLinkClick(invitedRoomParam);
  }, [authUid, user, rooms]);

  const handleSuccessGoogleLoginAtRoot = (selectedAccount?: SelectedGoogleAccount) => {
    handleGoogleLogin(selectedAccount);
    // Show the main app lobby after user explicitly chooses a Google account
    setIsInRoom(false);
    setIsRoomMinimized(false);
    setActivePage('stage');
  };

  if (isAuthChecking) {
    return (
      <div className="flex flex-col items-center justify-center h-screen w-screen bg-[#0a0214] text-white font-sans">
        <div className="w-8 h-8 border-2 border-purple-500 border-t-pink-400 rounded-full animate-spin" />
      </div>
    );
  }

  // Global Auth Guard: Block Rooms, Messages, Store, and Me tabs completely when logged out
  if (!user) {
    return (
      <div className="flex flex-col h-screen w-screen bg-[#0a0214] text-white overflow-hidden relative font-sans">
        {webApkInviteRoomId && (
          <ApkRoomDownloadModal
            roomId={webApkInviteRoomId}
            rooms={rooms}
            onContinueOnWeb={() => {
              const rid = webApkInviteRoomId;
              setWebApkInviteRoomId(null);
              setPendingDeepLinkRoomId(rid);
            }}
            onClose={() => setWebApkInviteRoomId(null)}
          />
        )}
        <GoogleAuthGateModal
          isOpen={true}
          blocking={true}
          pendingRoom={null}
          onSuccessLoginAndEnter={handleSuccessGoogleLoginAtRoot}
        />
      </div>
    );
  }

  const currentUser: User = user;

  return (
    <div className="flex flex-col h-[100dvh] w-screen bg-[#0a0214] text-white overflow-hidden relative font-sans">
      <div className="flex flex-col flex-1 min-h-0 h-[100dvh] w-full overflow-hidden relative">
      {/* Web Fallback for Shared Room Invite Links (?d=n): Download APK to Join */}
      {webApkInviteRoomId && (
        <ApkRoomDownloadModal
          roomId={webApkInviteRoomId}
          rooms={rooms}
          onContinueOnWeb={() => {
            const rid = webApkInviteRoomId;
            setWebApkInviteRoomId(null);
            void handleRoomLinkClick(rid);
          }}
          onClose={() => setWebApkInviteRoomId(null)}
        />
      )}

      {/* 9:16 Portrait Splash Screen with Golden Mascot, Sound Waves & Loading Dots */}
      <AnimatePresence>
        {showSplash && (
          <SplashScreen onFinish={() => setShowSplash(false)} />
        )}
      </AnimatePresence>

      {/* Gift Animation Overlay */}
      <GiftAnimationOverlay
        giftEvent={isPrivateRoom ? null : activeGiftEvent}
        onComplete={() => setActiveGiftEvent(null)}
      />

      {/* Room Link Join & Lock Status Toast */}
      {roomJoinToast && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[100] px-4 py-2 rounded-full bg-[#0d1f42]/95 border border-[#1E90FF] text-white text-xs font-bold shadow-2xl backdrop-blur-md flex items-center gap-2 pointer-events-none">
          <span className="w-2 h-2 rounded-full bg-[#1E90FF] animate-ping" />
          <span>{renderUnicodeText(roomJoinToast)}</span>
        </div>
      )}

      {/* Rare Native Scheme Fallback HTML5 Audio Element (standard tracks play via Web Audio BufferSourceAudioTrack) */}
      <audio
        ref={bgmAudioRef}
        loop={isMusicLoop}
        onTimeUpdate={(e) => setMusicCurrentTime(e.currentTarget.currentTime || 0)}
        onLoadedMetadata={(e) =>
          setMusicDuration(
            Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0
          )
        }
        onEnded={() => {
          handleAutoAdvanceOrStopSongRef.current();
        }}
        className="hidden"
      />

      {/* Immediate Screen Content Clear / Blur Guard on Capacitor inactive/background transitions */}
      {isPrivateScreenCleared && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-label="Private room screen cleared"
          className="fixed inset-0 z-[120] bg-[#070110]/96 backdrop-blur-2xl flex flex-col items-center justify-center px-6 text-center select-none"
        >
          <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-400/40 flex items-center justify-center mb-3.5 shadow-[0_12px_32px_rgba(244,63,94,0.28)]">
            <EyeOff className="w-6 h-6 text-rose-200" />
          </div>
          <p className="text-base font-semibold text-white tracking-wide">
            Private Room Protected
          </p>
          <p className="text-xs text-rose-100/75 mt-1.5 max-w-[270px] leading-relaxed">
            Stage content was cleared while the app moved to inactive or background mode.
          </p>
          <button
            type="button"
            onClick={() => {
              playSound('click');
              restorePrivateScreen();
            }}
            className="mt-5 min-h-[40px] px-5 rounded-xl bg-white/12 hover:bg-white/20 active:scale-95 border border-rose-300/30 text-xs font-semibold text-white transition-all cursor-pointer"
          >
            Resume Stage
          </button>
        </div>
      )}

      {/* Main View: In-Room Active Stage vs Page View */}
      {isInRoom && activeRoom && !isRoomMinimized && activePage === 'stage' ? (
        <div
          className={`flex-1 min-h-0 flex flex-col h-[100dvh] overflow-hidden relative isolate pb-0 bg-[#0e031b] ${
            isPrivateRoom ? 'private-stage-protected select-none' : ''
          } ${isPrivateScreenCleared ? 'blur-2xl opacity-0 pointer-events-none' : ''}`}
          aria-hidden={isPrivateScreenCleared || undefined}
          onContextMenu={isPrivateRoom ? (e) => e.preventDefault() : undefined}
        >
          {/* Active 24h Room Stage Theme Backdrop (Birthday Specials & Luxury Lounges) */}
          {(() => {
            const scope = authUid || currentUser.uid || currentUser.id || 'self';
            const nowMs = Date.now();
            const userDisabled = isThemeDisabled(currentUser.equippedTheme);
            const userThemeId = userDisabled
              ? DISABLED_THEME_ID
              : resolveActiveEquippedThemeId(
                  currentUser.equippedTheme,
                  currentUser.ownedThemes,
                  nowMs,
                  scope
                );
            const roomTheme = resolveActiveRoomThemeToken(activeRoom.roomTheme, nowMs);
            const stageThemeId = userDisabled
              ? DEFAULT_ROOM_THEME_ID
              : userThemeId && isExpirableStoreThemeId(userThemeId)
                ? userThemeId
                : roomTheme?.themeId || DEFAULT_ROOM_THEME_ID;
            return <RoomThemeStageBackdrop themeId={stageThemeId} />;
          })()}

          {/* Confetti Particle Animation on Birthday Room Entry (Full Screen Falling Confetti) */}
          <BirthdayConfettiOverlay
            show={Boolean(birthdayConfettiData)}
            onComplete={() => setBirthdayConfettiData(null)}
          />

          {/* Special Animated Stage Particle Overlay (Full Room Stage so bottom drawers never clip it) */}
          <SpecialStageEffectOverlay
            effect={activeStageEffect}
            onComplete={() => setActiveStageEffect(null)}
          />

          {/* Floating VIP Live Reaction Pill (Shown for unseated audience members; seated users react directly in front of their seat DP) */}
          {activeLiveReaction && (() => {
            const candidateIds = [
              activeLiveReaction.userId,
              ...(activeLiveReaction.altUserIds || []),
            ].filter(Boolean);
            const isReactingUserSeated = activeRoom.seats.some(
              (seat) =>
                seat.status === 'occupied' &&
                seat.user &&
                candidateIds.some(
                  (cid) =>
                    cid === seat.user?.id ||
                    cid === seat.user?.uid ||
                    cid === seat.userId
                )
            );
            if (isReactingUserSeated) return null;
            return (
              <LiveAnimatedReactionOverlay
                key={activeLiveReaction.id}
                reaction={activeLiveReaction}
                variant="floating"
                onComplete={() =>
                  setActiveLiveReaction((prev) =>
                    prev?.id === activeLiveReaction.id ? null : prev
                  )
                }
              />
            );
          })()}

          {/* Top Fish Tank Area: Header + 8 Seats Grid */}
          <div className="relative w-full shrink-0" style={{ borderRadius: 0 }}>
            <AudioStageFishTankBackdrop />

            {/* Room Header */}
            <ChatroomHeader
              room={activeRoom}
              roomXp={activeRoomXp}
              messages={messages}
              currentUser={currentUser}
              onSelectUser={handleProfileClick}
              onLeaveRoom={() => setShowRoomExitModal(true)}
              onMinimize={() => setIsRoomMinimized(true)}
              isBgmPlaying={isRoomMusicPlaying}
              onToggleBgm={handleTogglePlayPauseMusic}
              onOpenMusicModal={() => setShowMusicModal(true)}
              isSpeakerMuted={isSpeakerMuted}
              onToggleSpeaker={toggleSpeakerMuted}
              needsAudioUnlock={needsAudioUnlock}
              onUnlockAudio={() => void unlockRoomAudio()}
              nowPlayingLabel={nowPlayingLabel}
              onOpenOnlineUsers={() => setShowOnlineUsersModal(true)}
              dmContacts={dmContactsList}
              dmConversations={conversations}
              followingContacts={followingUsers}
              isBirthdayToday={Boolean(roomBirthdayCelebrant)}
              birthdayCelebrantName={roomBirthdayCelebrant?.displayName?.split(' ')[0] || 'Bday'}
              isSelfBirthday={Boolean(
                roomBirthdayCelebrant &&
                  currentUser &&
                  (currentUser.id === roomBirthdayCelebrant.id ||
                    (currentUser.uid && currentUser.uid === roomBirthdayCelebrant.uid))
              )}
              onTriggerBirthdayConfetti={() => handleTriggerBirthdayCelebration(roomBirthdayCelebrant)}
              onOpenRoomThemes={() => {
                setFrameStoreSection('themes');
                setShowFrameStoreModal(true);
              }}
              onInviteUserViaDM={handleSendRoomInviteDM}
            />

            {/* Private Room Security Layer: Watermark, Blur Veil & Privacy Warning Banner */}
            <PrivateRoomSecurityOverlay
              isPrivateRoom={isPrivateRoom}
              roomId={activeRoom.id}
              viewerNumericId={currentUser.numericId}
              viewerName={currentUser.displayName}
            />

            {/* 8 Seats Grid */}
            <RoomSeats
              seats={activeRoom.seats}
              roomData={activeRoom}
              currentUserId={currentUserId || currentUser.id}
              adminId={adminId}
              isRoomAdmin={isCurrentRoomAdmin}
              canModerateSeats={canModerateRoom}
              coHosts={roomCoHosts}
              seatRequests={activeSeatRequests}
              liveSpeakingUserIds={liveSpeakingUserIds}
              activeMusicDjUid={activeMusicDjUid}
              giftAnimationFor={isPrivateRoom ? null : giftAnimationFor}
              liveReaction={activeLiveReaction}
              onTakeSeat={handleTakeSeat}
              onLeaveSeat={handleLeaveSeat}
              onToggleMute={handleToggleMute}
              onToggleFrameEnabled={handleToggleFrameEnabled}
              onSelectUser={handleProfileClick}
              onSelectSeatUser={handleSeatProfileClick}
              onCancelMySeatRequest={() => void handleCancelMySeatRequest()}
              onAdminOpenSeatRequests={() => setShowSeatRequestsModal(true)}
            />
          </div>

          {/* Live Quick Approval Banner for Room Admin / Co-Host when users request seats */}
          {canModerateRoom && activeSeatRequests.length > 0 && (
            <SeatRequestQuickBanner
              requests={activeSeatRequests}
              processingUid={processingSeatRequestUid}
              onAccept={handleAcceptSeatRequest}
              onDecline={handleDeclineSeatRequest}
              onOpenAll={() => setShowSeatRequestsModal(true)}
            />
          )}

          {/* PK Battle Bar (Shown ONLY when an accepted Cross-Room PK Battle is live) */}
          {!isPrivateRoom &&
            activePkBattle &&
            activePkBattle.status === 'active' &&
            pkTimeLeftSec > 0 &&
            (() => {
              const isChallengerSide =
                activePkBattle.challengerRoomId === activeRoom.id;
              const homeScore = isChallengerSide
                ? activePkBattle.challengerScore
                : activePkBattle.targetScore;
              const rivalScore = isChallengerSide
                ? activePkBattle.targetScore
                : activePkBattle.challengerScore;
              const seatedHomeAdmin =
                activeRoom.seats.find(
                  (s) => s.id === 1 && s.status === 'occupied' && s.user
                )?.user || null;
              const homeAvatarUrl =
                seatedHomeAdmin?.frontDP ||
                seatedHomeAdmin?.avatar ||
                (isChallengerSide
                  ? activePkBattle.challengerAdminPhoto
                  : activePkBattle.targetAdminPhoto) ||
                activeRoom.adminPhoto ||
                '';
              const homeDisplayName =
                seatedHomeAdmin?.displayName ||
                (isChallengerSide
                  ? activePkBattle.challengerAdminName
                  : activePkBattle.targetAdminName) ||
                activeRoom.adminName ||
                'Host';
              const rivalAvatarUrl = isChallengerSide
                ? activePkBattle.targetAdminPhoto
                : activePkBattle.challengerAdminPhoto;
              const rivalDisplayName = isChallengerSide
                ? activePkBattle.targetAdminName
                : activePkBattle.challengerAdminName;

              return (
                <PKBattleBar
                  homeScore={homeScore}
                  rivalScore={rivalScore}
                  timeLeftSec={pkTimeLeftSec}
                  homeAvatar={homeAvatarUrl}
                  homeName={homeDisplayName}
                  rivalAvatar={rivalAvatarUrl}
                  rivalName={rivalDisplayName}
                  onOpenBattleModal={() => setShowPKBattleModal(true)}
                />
              );
            })()}

          {/* Chat & Floating Widgets Container */}
          <div className="flex-1 relative flex flex-col min-h-0 overflow-hidden">
            {/* Celebratory Birthday Entrance Animation Banner (Positioned right below 8 seats in the red area track) */}
            <BirthdayAnnouncementBanner
              show={Boolean(birthdayConfettiData)}
              userName={birthdayConfettiData?.userName || currentUser.displayName}
              userAvatar={
                birthdayConfettiData?.avatar ||
                currentUser.frontDP ||
                currentUser.avatar ||
                currentUser.photoURL
              }
              onComplete={() => setBirthdayConfettiData(null)}
            />

            {/* Next-Level Top Horizontal Gift Combo Banner */}
            {!isPrivateRoom && <GiftComboBanner banner={giftComboBanner} />}

            {/* Room Gift Gamification Strip: Throne King, Gift Jar, Gift Train & Lucky Wheel */}
            {!isPrivateRoom && (
              <RoomGiftGamificationBar
                throneKing={throneKing}
                trainCount={giftTrainCount}
                jarFill={giftJarFill}
                wheelSpins={luckyWheelSpins}
                onOpenWheel={() => setShowLuckyWheelModal(true)}
              />
            )}

            {/* Chat Messages */}
            <ChatMessages
              messages={messages}
              onSelectUser={handleProfileClick}
              rooms={rooms}
              onJoinRoomLink={handleRoomLinkClick}
              isPrivateRoom={isPrivateRoom}
              roomName={activeRoom.name}
            />

            {/* Floating Right Widgets (Treasure Box & Active PK Battle Widget) */}
            {!isPrivateRoom && (() => {
              const isLiveBattleActive = Boolean(
                activePkBattle &&
                  activePkBattle.status === 'active' &&
                  pkTimeLeftSec > 0
              );
              const isChallengerSide =
                activePkBattle?.challengerRoomId === activeRoom.id;
              const homeScore = activePkBattle
                ? isChallengerSide
                  ? activePkBattle.challengerScore
                  : activePkBattle.targetScore
                : 0;
              const rivalScore = activePkBattle
                ? isChallengerSide
                  ? activePkBattle.targetScore
                  : activePkBattle.challengerScore
                : 0;

              const seatedHomeAdmin =
                activeRoom.seats.find(
                  (s) => s.id === 1 && s.status === 'occupied' && s.user
                )?.user || null;

              const homeBattleUser: User =
                seatedHomeAdmin || {
                  id:
                    (isChallengerSide
                      ? activePkBattle?.challengerAdminUid
                      : activePkBattle?.targetAdminUid) ||
                    activeRoom.adminId ||
                    'room-host',
                  name:
                    (isChallengerSide
                      ? activePkBattle?.challengerAdminName
                      : activePkBattle?.targetAdminName) ||
                    activeRoom.adminName ||
                    'Host',
                  avatar:
                    (isChallengerSide
                      ? activePkBattle?.challengerAdminPhoto
                      : activePkBattle?.targetAdminPhoto) ||
                    activeRoom.adminPhoto ||
                    currentUser.avatar,
                  level: 1,
                  role: 'admin',
                  coins: 0,
                };

              const rivalBattleUser: User | null = activePkBattle
                ? {
                    id: isChallengerSide
                      ? activePkBattle.targetAdminUid
                      : activePkBattle.challengerAdminUid,
                    name: isChallengerSide
                      ? activePkBattle.targetAdminName
                      : activePkBattle.challengerAdminName,
                    avatar: isChallengerSide
                      ? activePkBattle.targetAdminPhoto
                      : activePkBattle.challengerAdminPhoto,
                    level: 1,
                    role: 'admin',
                    coins: 0,
                  }
                : null;

              return (
                <>
                <div
                  style={{
                    position: 'absolute',
                    right: '10px',
                    width: '50px',
                    bottom: isLiveBattleActive ? '60px' : '12px',
                    zIndex: 40,
                  }}
                  className="flex flex-col items-center gap-2.5 pointer-events-auto"
                >
                  {/* Top: Daily Task / Floating Clipboard Checklist Button (no yellow box/border) */}
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setShowRoomTasksModal(true);
                    }}
                    className="w-[48px] h-[48px] flex items-center justify-center bg-transparent border-0 p-0 cursor-pointer hover:scale-105 active:scale-95 transition-transform focus:outline-none"
                    title="Daily Tasks & Rewards"
                    aria-label="Daily Tasks & Rewards"
                  >
                    <svg
                      viewBox="0 0 48 52"
                      className="w-[48px] h-[48px] drop-shadow-[0_4px_8px_rgba(0,0,0,0.48)]"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <defs>
                        <linearGradient id="task-board-orange" x1="10" y1="8" x2="42" y2="48" gradientUnits="userSpaceOnUse">
                          <stop offset="0%" stopColor="#FFA23A" />
                          <stop offset="55%" stopColor="#FF7A1A" />
                          <stop offset="100%" stopColor="#E65300" />
                        </linearGradient>
                        <linearGradient id="task-paper-white" x1="8" y1="10" x2="38" y2="44" gradientUnits="userSpaceOnUse">
                          <stop offset="0%" stopColor="#FFFFFF" />
                          <stop offset="80%" stopColor="#F8FAFC" />
                          <stop offset="100%" stopColor="#E2E8F0" />
                        </linearGradient>
                        <linearGradient id="task-clip-metal" x1="16" y1="5" x2="31" y2="13" gradientUnits="userSpaceOnUse">
                          <stop offset="0%" stopColor="#F1F5F9" />
                          <stop offset="55%" stopColor="#CBD5E1" />
                          <stop offset="100%" stopColor="#94A3B8" />
                        </linearGradient>
                      </defs>

                      {/* 3D Orange Clipboard Backing (visible on right & bottom) */}
                      <rect x="11" y="10" width="30" height="36" rx="4" fill="url(#task-board-orange)" />

                      {/* Subtle dark shadow under the curled bottom-left paper lip */}
                      <path
                        d="M7 43.2 C10 45.2, 22 45.6, 36 44.5 L36 42 L9 41.5 Z"
                        fill="#C2410C"
                        opacity="0.45"
                      />

                      {/* White Checklist Paper with subtle curled bottom-left corner */}
                      <path
                        d="M9.5 10 H35.5 C37.2 10 38.5 11.3 38.5 13 V40.5 C38.5 42.2 37.2 43.5 35.5 43.5 H11.5 C9.2 43.5 7.4 43.9 6.6 42.8 C7.6 41.5 8.5 39.8 8.5 37.5 V13 C8.5 11.3 8.8 10 9.5 10 Z"
                        fill="url(#task-paper-white)"
                      />

                      {/* Soft shadow right beneath the top clip */}
                      <rect x="15.5" y="12.2" width="16" height="2" rx="1" fill="#CBD5E1" opacity="0.7" />

                      {/* Top Metal Clipboard Clip */}
                      <rect x="20" y="4.5" width="7" height="4.5" rx="2" fill="#94A3B8" />
                      <rect x="21.5" y="5.6" width="4" height="2" rx="1" fill="#E2E8F0" />
                      <rect x="15.5" y="7" width="16" height="5.5" rx="2.4" fill="url(#task-clip-metal)" />
                      <rect x="17" y="7.8" width="13" height="1.3" rx="0.65" fill="#FFFFFF" opacity="0.7" />

                      {/* Row 1: Dark line + Sky-blue checkmark */}
                      <line x1="13.5" y1="20.5" x2="25" y2="20.5" stroke="#334155" strokeWidth="2.4" strokeLinecap="round" />
                      <path d="M27.8 20.6 L29.7 22.5 L33.6 18.2" stroke="#29B6F6" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />

                      {/* Row 2: Dark line + Sky-blue checkmark */}
                      <line x1="13.5" y1="27.5" x2="25" y2="27.5" stroke="#334155" strokeWidth="2.4" strokeLinecap="round" />
                      <path d="M27.8 27.6 L29.7 29.5 L33.6 25.2" stroke="#29B6F6" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />

                      {/* Row 3: Dark line + Sky-blue checkmark */}
                      <line x1="13.5" y1="34.5" x2="25" y2="34.5" stroke="#334155" strokeWidth="2.4" strokeLinecap="round" />
                      <path d="M27.8 34.6 L29.7 36.5 L33.6 32.2" stroke="#29B6F6" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>

                  {/* Middle: 1,432-Coin Room Treasure Box */}
                  <TreasureBox
                    onlineCount={activeRoom.activeUsersCount || 31}
                    currentProgress={roomTreasureProgress[activeRoom.id] || 0}
                    currentUserCoins={currentUser.coins}
                    presentUsersCount={
                      Array.from(
                        new Set([
                          ...(isInRoom && currentUser.id !== 'guest-logged-out'
                            ? [currentUser.id]
                            : []),
                          ...activeRoom.seats
                            .filter((s) => s.status === 'occupied' && s.user)
                            .map((s) => s.user!.id),
                          ...(activeRoom.onlineUsers || []).map((u) => u.id),
                        ])
                      ).length
                    }
                    lastWinners={lastTreasureWinners}
                    onClearLastWinners={() => setLastTreasureWinners(null)}
                    onContributeCoins={(amount) =>
                      addCoinsToRoomTreasureBox(activeRoom.id, amount, true)
                    }
                  />

                </div>

                {/* Bottom-Right Mini PK Battle Window (right 10px, bottom 8px, size 72x44) */}
                {isLiveBattleActive && (
                  <div
                    style={{
                      position: 'absolute',
                      right: '10px',
                      bottom: '8px',
                      zIndex: 40,
                    }}
                    className="pointer-events-auto"
                  >
                    <FloatingPKBattleWidget
                      homeUser={homeBattleUser}
                      rivalUser={rivalBattleUser}
                      homeScore={homeScore}
                      rivalScore={rivalScore}
                      onClick={() => setShowPKBattleModal(true)}
                    />
                  </div>
                )}
                </>
              );
            })()}
          </div>

          {/* Room Main Footer Container */}
          <RoomBottomBar
            currentUser={currentUser}
            room={activeRoom}
            isRoomAdmin={canModerateRoom || isCurrentUserPrimaryAdmin || currentUser.role === 'admin'}
            isRoomOwner={isCurrentRoomAdmin}
            canBypassChatLock={Boolean(
              isCurrentRoomAdmin ||
                isCurrentUserPrimaryAdmin ||
                isCurrentUserCoHost ||
                currentUser.role === 'admin' ||
                (currentUserId &&
                  ((Array.isArray(activeRoom.admins) &&
                    activeRoom.admins.includes(currentUserId)) ||
                    (Array.isArray(activeRoom.adminIds) &&
                      activeRoom.adminIds.includes(currentUserId))))
            )}
            onLockedChatAttempt={() => showRoomToast('Room is locked, request a seat to chat')}
            pendingSeatRequests={
              canModerateRoom ? activeSeatRequests.map((r) => r.requesterUid) : []
            }
            onOpenSeatRequests={
              canModerateRoom ? () => setShowSeatRequestsModal(true) : undefined
            }
            hasMyPendingSeatRequest={Boolean(!myActiveSeat && myPendingSeatRequest)}
            onSendMessage={handleSendMessage}
            onSendQuickGift={async (gift, chosenReceiver): Promise<boolean> => {
              const eligibleQuickRecipients = getEligibleGiftRecipients(
                activeRoom,
                currentUser,
                currentUserId
              );
              const targetReceiver =
                (chosenReceiver &&
                  !isSameUserIdentity(chosenReceiver, currentUser, currentUserId) &&
                  !isMockSeedUserId(chosenReceiver.uid || chosenReceiver.id) &&
                  isUserSeatedInRoom(activeRoom, chosenReceiver)
                  ? chosenReceiver
                  : null) ||
                eligibleQuickRecipients[0] ||
                null;
              if (!targetReceiver || !isUserSeatedInRoom(activeRoom, targetReceiver)) {
                showRoomToast('Sirf audio seat par baithe user ko hi gift send hoga!');
                return false;
              }
              return await handleSendGift(gift, 1, targetReceiver);
            }}
            onOpenGiftMenu={() => {
              setSelectedGiftReceiver(null);
              setShowGiftMenu(true);
            }}
            onToggleSeat={() => {
              if (myActiveSeat) {
                handleLeaveSeat(myActiveSeat.id);
                return;
              }
              if (isCurrentRoomAdmin) {
                const adminSeat =
                  activeRoom.seats.find(
                    (s) => s.id === 1 && s.status !== 'occupied'
                  ) ||
                  activeRoom.seats.find(
                    (s) => s.status !== 'occupied' && !s.isLocked
                  ) ||
                  activeRoom.seats[0];
                if (adminSeat) {
                  void handleTakeSeat(adminSeat.id);
                }
                return;
              }
              if (myPendingSeatRequest) {
                void handleCancelMySeatRequest();
                return;
              }
              const openGuestSeat = activeRoom.seats.find(
                (s) => s.id >= 2 && s.status !== 'occupied' && !s.isLocked
              );
              if (openGuestSeat) {
                void handleTakeSeat(openGuestSeat.id);
              } else {
                showRoomToast('All audio seats (2–8) are currently full');
              }
            }}
            onOpenPkBattle={() => setShowPKBattleModal(true)}
            hasActivePkBattle={Boolean(
              activePkBattle &&
                activePkBattle.status === 'active' &&
                pkTimeLeftSec > 0
            )}
            hasPendingPkRequest={Boolean(outgoingPkRequest || incomingPkRequest)}
            onToggleMusic={() => void onMusicClick()}
            isBgmPlaying={isRoomMusicPlaying}
            onOpenTimer={() => setShowDailyLoginModal(true)}
            onOpenMore={() => setShowOnlineUsersModal(true)}
            onSelectAdminMenuOption={(opt) => {
              if (opt === 'Create Event') {
                setShowCreateModal(true);
              }
            }}
            treasureProgressRatio={
              ((roomTreasureProgress[activeRoom.id] ?? 0) / TREASURE_OPEN_LIMIT)
            }
            hasSeatedSelf={Boolean(myActiveSeat)}
            isMuted={effectiveIsMuted}
            isLocalSpeaking={Boolean(
              (authUid && liveSpeakingUserIds.has(authUid)) ||
                liveSpeakingUserIds.has(currentUser.id)
            )}
            onToggleMic={() => {
              if (myActiveSeat) {
                handleToggleMute(myActiveSeat.id);
                return;
              }
              if (isCurrentRoomAdmin) {
                const adminSeat =
                  activeRoom.seats.find(
                    (s) => s.id === 1 && s.status !== 'occupied'
                  ) ||
                  activeRoom.seats.find(
                    (s) => s.status !== 'occupied' && !s.isLocked
                  ) ||
                  activeRoom.seats[0];
                if (adminSeat) {
                  void handleTakeSeat(adminSeat.id);
                }
                return;
              }
              if (myPendingSeatRequest) {
                void handleCancelMySeatRequest();
                return;
              }
              const openGuestSeat = activeRoom.seats.find(
                (s) => s.id >= 2 && s.status !== 'occupied' && !s.isLocked
              );
              if (openGuestSeat) {
                void handleTakeSeat(openGuestSeat.id);
              } else {
                showRoomToast('All audio seats (2–8) are currently full');
              }
            }}
            onTriggerLiveReaction={handleTriggerLiveReaction}
            onTriggerStageEffect={handleTriggerStageEffect}
          />
        </div>
      ) : (
        /* APP PAGES VIEW (Discover, Store, DMs, Profile) */
        <div className="flex-1 flex flex-col h-full overflow-hidden relative">
          {activePage === 'stage' && (
            <DiscoverPage
              rooms={rooms}
              currentUserId={currentUserId}
              currentUserAvatar={currentUser?.frontDP || currentUser?.avatar}
              isPrimaryAdmin={isCurrentUserOfficialOwner}
              onSelectRoom={handleSelectRoom}
              onCreateRoom={() => setShowCreateModal(true)}
              onOpenDailyLogin={() => setShowDailyLoginModal(true)}
              onOpenFrameStore={() => setActivePage('store')}
              onOpenWallet={() => setShowWalletModal(true)}
              pendingCoinRequestsCount={ownerPendingCoinRequests.length}
              onOpenOwnerCoinRequests={() => setShowOwnerCoinRequestsModal(true)}
            />
          )}

          {activePage === 'store' && (
            <StorePage
              currentUser={currentUser}
              onBack={() => setActivePage('stage')}
              onEquipFrame={handleEquipFrame}
              onBuyFrame={handleBuyFrame}
              onEquipBubble={handleEquipBubble}
              onBuyBubble={handleBuyBubble}
              onEquipTheme={handleEquipRoomTheme}
              onBuyTheme={handleBuyRoomTheme}
              onOpenWallet={() => setShowWalletModal(true)}
              onOpenDailyLogin={() => setShowDailyLoginModal(true)}
            />
          )}

          {activePage === 'dms' && (
            <DirectMessagesPage
              currentUser={currentUser}
              conversations={conversations}
              activePartner={activeDMPartner}
              onSelectPartner={setActiveDMPartner}
              messages={dmMessages}
              onSendMessage={handleSendDM}
              onSendPhoto={handleSendDMPhoto}
              onSendGif={handleSendDMGif}
              rooms={rooms}
              activeRoom={activeRoom}
              onJoinRoomLink={handleRoomLinkClick}
              blockedUserIds={Array.from(dmBlockedIdSet)}
              onOpenPartnerProfile={(partner) => {
                setSelectedUserForModal(partner);
              }}
              onBlockDmUser={handleBlockDmUser}
              onUnblockDmUser={handleUnblockDmUser}
              onMarkMessagesRead={handleMarkDmMessagesRead}
              onRecheckCoinRequest={
                isCurrentUserOfficialOwner ? handleRecheckCoinRequestFromDM : undefined
              }
              isRecheckingCoinRequest={isRecheckingCoinRequest}
            />
          )}

          {activePage === 'profile' && (
            <div className="flex-1 overflow-y-auto select-none pb-28 bg-black text-white">
              <SocialProfileView
                currentUser={currentUser}
                profileUser={currentUser}
                authUid={authUid}
                isOwnProfile={true}
                followingUsersList={followingUsers}
                layout="page"
                onBack={() => {
                  setActivePage('stage');
                }}
                onOpenSettings={(tab) => {
                  setProfileSettingsTab(tab || 'edit');
                  setShowProfileSettingsModal(true);
                }}
                onOpenWallet={() => {
                  setShowWalletModal(true);
                }}
                onOpenMessages={() => {
                  setActivePage('dms');
                }}
                onLogout={handleLogout}
                onSelectUser={(targetUser) => {
                  setSelectedUserForModal(targetUser);
                }}
                onUpdateUser={handleUpdateUser}
                onNotify={showRoomToast}
              />
            </div>
          )}

          {/* Mini Room Floating Player (when chatroom is minimized) */}
          {isRoomMinimized && activeRoom && (
            <MiniRoomPlayer
              room={activeRoom}
              onMaximize={() => {
                setIsRoomMinimized(false);
                setIsInRoom(true);
                setActivePage('stage');
              }}
              onClose={() => {
                if (authUid && activeRoom?.id) {
                  void stopRoomMusicIfOwnerInFirestore(activeRoom.id, authUid);
                  void leaveRoomCompletelyInFirestore(activeRoom.id, authUid);
                }
                clearSessionMessagesForRoom(activeRoom?.id);
                setMessages([]);
                stopMusicTrackCompletely(false);
                approvedSeatedInSessionRef.current = false;
                requestedSeatInSessionAtMsRef.current = 0;
                prevApprovedSeatIdRef.current = null;
                adminClaimingSeatRef.current = null;
                adminIntentionallyLeftSeatRef.current = false;
                activeJoinedRoomRef.current = null;
                setIsRoomMinimized(false);
                setIsInRoom(false);
              }}
            />
          )}

          {/* Bottom Navigation Bar */}
          {!showGiftMenu && (
            <SpecialRoomsNavigationBar
              activePage={activePage}
              onNavigate={(page) => {
                setActivePage(page as 'stage' | 'dms' | 'store' | 'profile');
              }}
              unreadDMCount={conversations.reduce(
                (sum, c) => sum + (c.unreadCount || 0),
                0
              )}
            />
          )}
        </div>
      )}

      {/* ==================== GLOBAL MODALS ==================== */}

      {/* Room Exit vs Minimize Bottom Sheet Modal */}
      <RoomExitModal
        isOpen={showRoomExitModal}
        roomName={activeRoom?.name || 'Chatroom'}
        onMinimize={() => {
          setShowRoomExitModal(false);
          setIsRoomMinimized(true);
        }}
        onExitRoom={() => {
          if (authUid && activeRoom?.id) {
            void stopRoomMusicIfOwnerInFirestore(activeRoom.id, authUid);
            void leaveRoomCompletelyInFirestore(activeRoom.id, authUid);
          }
          clearSessionMessagesForRoom(activeRoom?.id);
          setMessages([]);
          stopMusicTrackCompletely(false);
          approvedSeatedInSessionRef.current = false;
          requestedSeatInSessionAtMsRef.current = 0;
          prevApprovedSeatIdRef.current = null;
          adminClaimingSeatRef.current = null;
          adminIntentionallyLeftSeatRef.current = false;
          activeJoinedRoomRef.current = null;
          setRoomCoHosts([]);
          setRoomReports([]);
          setRoomBlockedUsers([]);
          setAdminSheetUser(null);
          setSeatActionUser(null);
          setSelectedUserForModal(null);
          setShowRoomExitModal(false);
          setIsInRoom(false);
        }}
        onCancel={() => setShowRoomExitModal(false)}
      />

      {/* Avatar Frame, Room Theme & Chat Bubble Store Modal */}
      <FrameStoreModal
        isOpen={showFrameStoreModal}
        onClose={() => setShowFrameStoreModal(false)}
        currentUser={currentUser}
        initialSection={frameStoreSection}
        onEquipFrame={handleEquipFrame}
        onBuyFrame={handleBuyFrame}
        onEquipBubble={handleEquipBubble}
        onBuyBubble={handleBuyBubble}
        onEquipTheme={handleEquipRoomTheme}
        onBuyTheme={handleBuyRoomTheme}
      />

      {/* Wallet Modal (Pending Approval Workflow — never credits coins directly) */}
      <WalletModal
        isOpen={showWalletModal}
        onClose={() => setShowWalletModal(false)}
        coins={currentUser.coins}
        isAppOfficial={isCurrentUserOfficialOwner}
        myRequests={myCoinRequests}
        ownerPendingRequestsCount={ownerPendingCoinRequests.length}
        onPurchasePackage={handleCreateCoinPurchaseRequest}
        onContactOwnerRejected={(req) => {
          void handleContactOwnerForRejectedRequest(req);
        }}
        onOpenOwnerRequests={() => setShowOwnerCoinRequestsModal(true)}
      />

      {/* Owner Only (APP_OFFICIAL) Coin Purchase Approval Modal */}
      <OwnerCoinRequestsModal
        isOpen={showOwnerCoinRequestsModal}
        onClose={() => setShowOwnerCoinRequestsModal(false)}
        currentUser={currentUser}
        requests={ownerPendingCoinRequests}
        processingRequestId={processingCoinRequestId}
        onApprove={handleApproveCoinPurchaseRequest}
        onReject={handleRejectCoinPurchaseRequest}
      />

      {/* Live Rejected Coin Request Popup Alert with Contact Owner Action */}
      {rejectedCoinAlert && (
        <div
          onClick={() => setRejectedCoinAlert(null)}
          className="fixed inset-0 z-[75] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 select-none"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#2b091c] to-[#120419] border-2 border-rose-400/60 p-5 shadow-2xl space-y-3.5"
          >
            <div className="text-sm font-black text-rose-300">
              ❌ Request Rejected
            </div>
            <p className="text-xs font-semibold text-white leading-relaxed">
              {rejectedCoinAlert.coins} Coins - {rejectedCoinAlert.priceLabel} wala
              request Owner ne reject kar diya hai.
            </p>
            <div className="p-3 rounded-2xl bg-black/45 border border-rose-400/30 text-xs text-rose-200">
              Reason: {rejectedCoinAlert.rejectionReason || 'Payment verify nahi hua'}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setRejectedCoinAlert(null)}
                className="px-4 py-2.5 rounded-xl bg-white/10 text-xs font-bold text-purple-100 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  void handleContactOwnerForRejectedRequest(rejectedCoinAlert);
                }}
                className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-500 via-pink-600 to-purple-600 text-xs font-black text-white shadow cursor-pointer"
              >
                👑 Owner Official Se DM Karo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Daily Login Modal */}
      <DailyLoginModal
        isOpen={showDailyLoginModal}
        onClose={() => setShowDailyLoginModal(false)}
        authUid={authUid}
        currentUser={currentUser}
        onRewardStateSynced={({ coins, lastLoginDate, loginStreak }) => {
          setUser((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              coins,
              loginStreak,
              ...(lastLoginDate ? { lastLoginDate } : {}),
            };
          });
        }}
        onShowToast={(msg) => showRoomToast(msg)}
      />

      {/* Room Tasks & Winners Bottom Sheet */}
      {activeRoom && (
        <>
          <RoomTasksModal
            isOpen={showRoomTasksModal}
            onClose={() => setShowRoomTasksModal(false)}
            room={activeRoom}
            messages={messages}
            onSelectUser={handleProfileClick}
          />
          <RoomPerformanceModal
            isOpen={showHostHubModal}
            onClose={() => setShowHostHubModal(false)}
            room={activeRoom}
            roomXp={activeRoomXp}
            messages={messages}
            onSelectUser={handleProfileClick}
          />
        </>
      )}

      {/* Create Room Modal */}
      <CreateRoomModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        hasExistingPublicRoom={
          hasUserCreatedPublicRoom(
            rooms,
            auth.currentUser?.uid || authUid || currentUser.uid || currentUser.id
          ) || hasUserCreatedPublicRoom(rooms, currentUser.id)
        }
        onCreateRoom={(name, category, isPrivate = false) => {
          const newRoomId = `room-${Date.now()}`;
          const creatorUid =
            auth.currentUser?.uid || authUid || currentUser.uid || currentUser.id;
          const alreadyHasPublicRoom =
            hasUserCreatedPublicRoom(rooms, creatorUid) ||
            (currentUser.id !== creatorUid &&
              hasUserCreatedPublicRoom(rooms, currentUser.id));
          const privateMode = Boolean(isPrivate) || alreadyHasPublicRoom;
          if (!isPrivate && alreadyHasPublicRoom) {
            showRoomToast('1 Public Room limit reached — created as Private Room 💕');
          }
          const newRoom: Chatroom = {
            id: newRoomId,
            name,
            roomType: privateMode ? 'private' : 'treasure',
            isPrivate: privateMode,
            category: privateMode ? 'Private Couple' : category,
            adminName: currentUser.displayName || currentUser.name,
            adminPhoto: currentUser.avatar,
            adminId: creatorUid,
            hostId: creatorUid,
            hostUid: creatorUid,
            createdBy: creatorUid,
            visibility: 'public',
            activeUsersCount: 1,
            adminPresent: true,
            treasureProgress: 0,
            seats: [
              {
                id: 1,
                status: 'occupied',
                userId: creatorUid,
                numericId: getUserDisplayId(currentUser),
                user: currentUser,
                isSpeaking: true,
                isLocked: false,
              },
              ...Array.from({ length: 7 }, (_, i) => ({
                id: i + 2,
                status: 'empty' as const,
                userId: null,
                numericId: null,
                user: null,
              })),
            ],
          };
          const liveAuthUid = auth.currentUser?.uid || authUid;
          setRooms((prev) => [newRoom, ...prev]);
          if (liveAuthUid) {
            const prevJoinedRoomId = activeJoinedRoomRef.current;
            if (prevJoinedRoomId && prevJoinedRoomId !== newRoomId) {
              void stopRoomMusicIfOwnerInFirestore(prevJoinedRoomId, liveAuthUid);
              void leaveRoomCompletelyInFirestore(prevJoinedRoomId, liveAuthUid);
            }
            void unlockRoomAudio();
            setIsMuted(false);
            void requestLiveMicStream();
            adminIntentionallyLeftSeatRef.current = false;
            lastAdminAutoClaimAtMsRef.current = Date.now();
            adminClaimingSeatRef.current = {
              roomId: newRoomId,
              seatId: 1,
              untilMs: Date.now() + 12_000,
            };
            void createRoomInFirestore({
              roomId: newRoomId,
              name,
              category,
              isPrivate: privateMode,
              hostUser: currentUser,
              authUid: liveAuthUid,
            })
              .then((createdRoom) => {
                if (!privateMode && createdRoom.isPrivate) {
                  showRoomToast('1 Public Room limit reached — created as Private Room 💕');
                }
                setRooms((prev) =>
                  prev.map((r) => (r.id === newRoomId ? createdRoom : r))
                );
                isCurrentRoomAdminRef.current = true;
                approvedSeatedInSessionRef.current = true;
                requestedSeatInSessionAtMsRef.current = 0;
                prevApprovedSeatIdRef.current = 1;
                adminClaimingSeatRef.current = {
                  roomId: createdRoom.id,
                  seatId: 1,
                  untilMs: Date.now() + 8_000,
                };
                activeJoinedRoomRef.current = createdRoom.id;
                setActiveRoom(createdRoom);
                setIsInRoom(true);
                setIsRoomMinimized(false);
                setActivePage('stage');
              })
              .catch(() => {
                if (adminClaimingSeatRef.current?.roomId === newRoomId) {
                  adminClaimingSeatRef.current = null;
                }
                setRooms((prev) => prev.filter((r) => r.id !== newRoomId));
                showRoomToast('Could not create room. Please try again.');
              });
          } else {
            handleSelectRoom(newRoom);
          }
        }}
      />

      {/* User Profile Modal */}
      <UserProfileModal
        user={selectedUserForModal}
        currentUser={currentUser}
        activeRoom={isInRoom || isRoomMinimized ? activeRoom : null}
        isRoomAdmin={isCurrentRoomAdmin}
        isCoHostModerator={isCurrentUserCoHost}
        coHosts={roomCoHosts}
        blockedUsers={roomBlockedUsers}
        seatRequests={activeSeatRequests}
        processingUid={processingSeatRequestUid}
        onClose={() => setSelectedUserForModal(null)}
        onUpdateUser={handleUpdateUser}
        onOpenSettings={(tab) => {
          setSelectedUserForModal(null);
          setProfileSettingsTab(tab || 'edit');
          setShowProfileSettingsModal(true);
        }}
        onSendDM={(targetUser) => {
          setSelectedUserForModal(null);
          ensureDMConversationExists(targetUser);
          setActiveDMPartner(targetUser);
          setActivePage('dms');
          setIsInRoom(false);
          setIsRoomMinimized(true);
        }}
        onOpenGiftMenu={
          (isInRoom || isRoomMinimized) && isPrivateRoom
            ? undefined
            : selectedUserForModal &&
                activeRoom &&
                isUserSeatedInRoom(activeRoom, selectedUserForModal) &&
                !isSameUserIdentity(selectedUserForModal, currentUser, currentUserId)
              ? () => {
                  setSelectedGiftReceiver(selectedUserForModal);
                  setSelectedUserForModal(null);
                  setShowGiftMenu(true);
                }
              : undefined
        }
        onToggleFollow={(targetUserId) => {
          handleToggleFollowUser(targetUserId, selectedUserForModal);
        }}
        isFollowing={Boolean(
          selectedUserForModal &&
            (currentUser.following?.includes(selectedUserForModal.id) ||
              (selectedUserForModal.uid &&
                currentUser.following?.includes(selectedUserForModal.uid)))
        )}
        isDmBlocked={Boolean(
          selectedUserForModal &&
            ((selectedUserForModal.uid &&
              dmBlockedIdSet.has(selectedUserForModal.uid)) ||
              (selectedUserForModal.id &&
                dmBlockedIdSet.has(selectedUserForModal.id)))
        )}
        onToggleDmBlock={handleToggleDmBlock}
        onSelectUser={(targetUser) => {
          setSelectedUserForModal(targetUser);
        }}
        onNotify={showRoomToast}
        onGiveSeat={handleGiveSeatToUser}
        onRemoveFromSeat={handleRemoveUserFromSeat}
        onAcceptSeatRequest={handleAcceptSeatRequest}
        onDeclineSeatRequest={handleDeclineSeatRequest}
        onToggleCoHost={handleToggleCoHost}
        onBlockUser={handleBlockUserInRoom}
        onUnblockUser={handleUnblockUserInRoom}
        onReportUser={handleReportUserInRoom}
      />

      {/* Admin Action Sheet (Opened when Admin / Co-Host clicks a user in chatroom; fixed dark colors) */}
      <AdminUserActionSheet
        user={adminSheetUser}
        currentUser={currentUser}
        room={isInRoom || isRoomMinimized ? activeRoom : null}
        messages={messages}
        isRoomAdmin={isCurrentRoomAdmin}
        isCoHostModerator={isCurrentUserCoHost || isCurrentRoomConfiguredAdmin}
        coHosts={roomCoHosts}
        blockedUsers={roomBlockedUsers}
        seatRequests={activeSeatRequests}
        isFollowing={Boolean(
          adminSheetUser &&
            (currentUser.following?.includes(adminSheetUser.id) ||
              (adminSheetUser.uid &&
                currentUser.following?.includes(adminSheetUser.uid)))
        )}
        processingUid={processingSeatRequestUid}
        onClose={() => setAdminSheetUser(null)}
        onSendCpCard={handleSendCpCard}
        onSendGift={(targetUser) => {
          if (isPrivateRoom) {
            showRoomToast('Gifts are disabled in Private Couple Rooms');
            return;
          }
          if (!activeRoom || !isUserSeatedInRoom(activeRoom, targetUser)) {
            showRoomToast('Sirf audio seat par baithe user ko hi gift send hoga!');
            return;
          }
          setAdminSheetUser(null);
          setSelectedGiftReceiver(targetUser);
          setShowGiftMenu(true);
        }}
        onViewProfile={(targetUser) => {
          setAdminSheetUser(null);
          setSelectedUserForModal(targetUser);
        }}
        onToggleFollow={(targetUserId) => {
          handleToggleFollowUser(targetUserId, adminSheetUser);
        }}
        onMuteUser={handleMuteUserInSeat}
        onGiveSeat={handleGiveSeatToUser}
        onRemoveFromSeat={handleRemoveUserFromSeat}
        onAcceptSeatRequest={handleAcceptSeatRequest}
        onToggleCoHost={handleToggleCoHost}
        onReportUser={handleReportUserInRoom}
        onBlockUser={handleBlockUserInRoom}
        onUnblockUser={handleUnblockUserInRoom}
        onOpenHostHub={() => setShowHostHubModal(true)}
        onToggleOwnMute={() => {
          if (myActiveSeat) {
            handleToggleMute(myActiveSeat.id);
          } else {
            showRoomToast('Take an audio seat first to use your microphone');
          }
        }}
        onLeaveOwnSeat={() => {
          if (myActiveSeat) {
            handleLeaveSeat(myActiveSeat.id);
          }
        }}
      />

      {/* Seat User Action Sheet (Profile, Follow, Report, Gift when clicking a seated user's profile) */}
      <SeatUserActionSheet
        user={seatActionUser}
        currentUser={currentUser}
        room={isInRoom || isRoomMinimized ? activeRoom : null}
        messages={messages}
        coHosts={roomCoHosts}
        isPrivateRoom={isPrivateRoom}
        isFollowing={Boolean(
          seatActionUser &&
            (currentUser.following?.includes(seatActionUser.id) ||
              (seatActionUser.uid &&
                currentUser.following?.includes(seatActionUser.uid)))
        )}
        processingUid={processingSeatRequestUid}
        onClose={() => setSeatActionUser(null)}
        onSendCpCard={handleSendCpCard}
        onViewProfile={(targetUser) => {
          setSeatActionUser(null);
          setSelectedUserForModal(targetUser);
        }}
        onToggleFollow={(targetUser) => {
          handleToggleFollowUser(targetUser.uid || targetUser.id, targetUser);
        }}
        onReportUser={handleReportUserInRoom}
        onSendGift={(targetUser) => {
          if (isPrivateRoom) {
            showRoomToast('Gifts are disabled in Private Couple Rooms');
            return;
          }
          setSeatActionUser(null);
          setSelectedGiftReceiver(targetUser);
          setShowGiftMenu(true);
        }}
        onOpenHostHub={() => setShowHostHubModal(true)}
        onToggleOwnMute={() => {
          if (myActiveSeat) {
            handleToggleMute(myActiveSeat.id);
          } else {
            showRoomToast('Take an audio seat first to use your microphone');
          }
        }}
        onLeaveOwnSeat={() => {
          if (myActiveSeat) {
            handleLeaveSeat(myActiveSeat.id);
          }
        }}
      />

      {/* Profile Settings Modal */}
      <ProfileSettingsModal
        isOpen={showProfileSettingsModal}
        user={currentUser}
        onClose={() => setShowProfileSettingsModal(false)}
        onUpdateUser={handleUpdateUser}
        onLoginGoogle={handleGoogleLogin}
        onLogout={handleLogout}
        initialTab={profileSettingsTab}
        blockedUsers={dmBlockedUsers}
        onUnblockUser={async (targetUser) => {
          await handleToggleDmBlock(targetUser, true);
        }}
        onNavigateAppPage={(page) => {
          setShowProfileSettingsModal(false);
          setActivePage(page);
        }}
      />

      {/* Live Online Users Modal */}
      {activeRoom && (
        <LiveOnlineUsersModal
          isOpen={showOnlineUsersModal}
          onClose={() => setShowOnlineUsersModal(false)}
          room={activeRoom}
          currentUser={currentUser}
          messages={messages}
          isRoomAdmin={isCurrentRoomAdmin}
          isCoHostModerator={isCurrentUserCoHost || isCurrentRoomConfiguredAdmin}
          coHosts={roomCoHosts}
          reports={roomReports}
          blockedUsers={roomBlockedUsers}
          seatRequests={activeSeatRequests}
          processingUid={processingSeatRequestUid}
          onSelectUser={(u) => {
            setShowOnlineUsersModal(false);
            handleProfileClick(u);
          }}
          onSendDM={(targetUser) => {
            setShowOnlineUsersModal(false);
            ensureDMConversationExists(targetUser);
            setActiveDMPartner(targetUser);
            setActivePage('dms');
            setIsInRoom(false);
            setIsRoomMinimized(true);
          }}
          onOpenGiftMenu={
            isPrivateRoom
              ? undefined
              : (targetUser) => {
                  if (
                    targetUser &&
                    isSameUserIdentity(targetUser, currentUser, currentUserId)
                  ) {
                    showRoomToast('You cannot send a gift to yourself!');
                    return;
                  }
                  if (targetUser && !isUserSeatedInRoom(activeRoom, targetUser)) {
                    showRoomToast('Sirf audio seat par baithe user ko hi gift send hoga!');
                    return;
                  }
                  setShowOnlineUsersModal(false);
                  setSelectedGiftReceiver(targetUser || null);
                  setShowGiftMenu(true);
                }
          }
          onToggleFollow={(targetUserId) => {
            handleToggleFollowUser(targetUserId);
          }}
          onGiveSeat={handleGiveSeatToUser}
          onRemoveFromSeat={handleRemoveUserFromSeat}
          onAcceptSeatRequest={handleAcceptSeatRequest}
          onDeclineSeatRequest={handleDeclineSeatRequest}
          onToggleCoHost={handleToggleCoHost}
          onBlockUser={handleBlockUserInRoom}
          onUnblockUser={handleUnblockUserInRoom}
          onReportUser={handleReportUserInRoom}
          onDismissReport={handleDismissRoomReport}
        />
      )}

      {/* Gift Menu Panel */}
      <GiftMenu
        isOpen={showGiftMenu && !isPrivateRoom}
        currentUser={currentUser}
        targetUser={selectedGiftReceiver}
        recipients={eligibleGiftRecipients}
        roomAdminId={adminId}
        onClose={() => {
          setShowGiftMenu(false);
          setSelectedGiftReceiver(null);
        }}
        onSendGift={handleSendGift}
        onValidationError={(msg) => showRoomToast(msg)}
        onOpenWallet={() => {
          setShowGiftMenu(false);
          setShowWalletModal(true);
        }}
      />

      {/* PK Battle Challenge, Pending & Live Status Modal + Target Admin Incoming Popup */}
      {activeRoom && !isPrivateRoom && (() => {
        const isLiveBattleActive = Boolean(
          activePkBattle &&
            activePkBattle.status === 'active' &&
            pkTimeLeftSec > 0
        );
        const isChallengerSide =
          activePkBattle?.challengerRoomId === activeRoom.id;
        const homeScore = activePkBattle
          ? isChallengerSide
            ? activePkBattle.challengerScore
            : activePkBattle.targetScore
          : 0;
        const rivalScore = activePkBattle
          ? isChallengerSide
            ? activePkBattle.targetScore
            : activePkBattle.challengerScore
          : 0;

        const homeRoomName = activePkBattle
          ? isChallengerSide
            ? activePkBattle.challengerRoomName
            : activePkBattle.targetRoomName
          : activeRoom.name;
        const rivalRoomName = activePkBattle
          ? isChallengerSide
            ? activePkBattle.targetRoomName
            : activePkBattle.challengerRoomName
          : 'Rival Room';

        const seatedHomeAdmin =
          activeRoom.seats.find(
            (s) => s.id === 1 && s.status === 'occupied' && s.user
          )?.user || null;

        const homeBattleUser: User =
          seatedHomeAdmin || {
            id:
              (isChallengerSide
                ? activePkBattle?.challengerAdminUid
                : activePkBattle?.targetAdminUid) ||
              activeRoom.adminId ||
              'room-host',
            name:
              (isChallengerSide
                ? activePkBattle?.challengerAdminName
                : activePkBattle?.targetAdminName) ||
              activeRoom.adminName ||
              'Host',
            avatar:
              (isChallengerSide
                ? activePkBattle?.challengerAdminPhoto
                : activePkBattle?.targetAdminPhoto) ||
              activeRoom.adminPhoto ||
              currentUser.avatar,
            level: 1,
            role: 'admin',
            coins: 0,
          };

        const rivalBattleUser: User | null = activePkBattle
          ? {
              id: isChallengerSide
                ? activePkBattle.targetAdminUid
                : activePkBattle.challengerAdminUid,
              name: isChallengerSide
                ? activePkBattle.targetAdminName
                : activePkBattle.challengerAdminName,
              avatar: isChallengerSide
                ? activePkBattle.targetAdminPhoto
                : activePkBattle.challengerAdminPhoto,
              level: 1,
              role: 'admin',
              coins: 0,
            }
          : null;

        const mins = Math.floor(pkTimeLeftSec / 60);
        const secs = pkTimeLeftSec % 60;
        const formattedTimer = `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;

        return (
          <>
            <PKBattleModal
              isOpen={showPKBattleModal}
              onClose={() => setShowPKBattleModal(false)}
              currentRoom={activeRoom}
              otherRooms={rooms}
              isRoomAdmin={isCurrentRoomAdmin}
              isOpenToBattle={Boolean(activeRoom.openToBattle)}
              activeBattle={isLiveBattleActive ? activePkBattle : null}
              outgoingRequest={!isLiveBattleActive ? outgoingPkRequest : null}
              homeUser={homeBattleUser}
              rivalUser={rivalBattleUser}
              homeRoomName={homeRoomName}
              rivalRoomName={rivalRoomName}
              homeScore={homeScore}
              rivalScore={rivalScore}
              timeLeftFormatted={formattedTimer}
              onToggleOpenToBattle={handleToggleOpenToBattle}
              onFindAutoMatch={handleFindPkAutoMatch}
              onSendBattleRequest={handleSendPkBattleRequest}
              onCancelOutgoingRequest={handleCancelOutgoingPkRequest}
              onEndActiveBattle={handleEndActivePkBattle}
              onSendSupportGift={() => {
                if (isRoomLocked) {
                  showRoomToast('Room locked, Host not available');
                  return;
                }
                const eligible = getEligibleGiftRecipients(
                  activeRoom,
                  currentUser,
                  currentUserId
                );
                const supportTarget =
                  !isSameUserIdentity(homeBattleUser, currentUser, currentUserId) &&
                  !isMockSeedUserId(homeBattleUser.uid || homeBattleUser.id) &&
                  homeBattleUser.id !== 'room-host' &&
                  isUserSeatedInRoom(activeRoom, homeBattleUser)
                    ? homeBattleUser
                    : eligible[0] || null;
                if (!supportTarget || !isUserSeatedInRoom(activeRoom, supportTarget)) {
                  showRoomToast('Sirf audio seat par baithe user ko hi gift send hoga!');
                  return;
                }
                setSelectedGiftReceiver(supportTarget);
                setShowGiftMenu(true);
              }}
            />

            <PKBattleIncomingModal
              request={
                isInRoom &&
                !isRoomMinimized &&
                isCurrentRoomAdmin &&
                !isLiveBattleActive
                  ? incomingPkRequest
                  : null
              }
              isProcessing={isProcessingIncomingPk}
              onAccept={handleAcceptIncomingPkRequest}
              onDecline={handleDeclineIncomingPkRequest}
            />
          </>
        );
      })()}

      {/* Interactive Lucky Wheel Modal */}
      {currentUser && (
        <LuckyWheelModal
          isOpen={showLuckyWheelModal && !isPrivateRoom}
          onClose={() => setShowLuckyWheelModal(false)}
          userCoins={currentUser.coins ?? 0}
          freeSpins={luckyWheelSpins}
          onLockedNotice={(msg) => showRoomToast(msg, 3000)}
          onClaimPrize={(prize) => {
            setLuckyWheelSpins((prev) => Math.max(0, prev - 1));
            if (prize.rewardType === 'coins' && prize.coins > 0) {
              setUser((prevUser) => {
                if (!prevUser) return prevUser;
                const updatedUser = {
                  ...prevUser,
                  coins: (prevUser.coins ?? 0) + prize.coins,
                };
                latestUserRef.current = updatedUser;
                const liveUid =
                  auth.currentUser?.uid || authUid || prevUser.uid || prevUser.id;
                if (liveUid && auth.currentUser) {
                  void upsertUserProfileInFirestore(updatedUser, liveUid).catch(() => {});
                }
                return updatedUser;
              });
            } else if (prize.rewardType === 'vip_frame') {
              const vipPool =
                TREASURE_BOX_FRAME_POOL.length > 0
                  ? TREASURE_BOX_FRAME_POOL
                  : ['royal', 'crown'];
              const pickedFrameId =
                vipPool[Math.floor(Math.random() * vipPool.length)] || 'royal';
              const frameToken = encodeStoreFrameToken(
                pickedFrameId,
                Date.now() + STORE_FRAME_DURATION_MS
              );
              setUser((prevUser) => {
                if (!prevUser) return prevUser;
                const uScope =
                  auth.currentUser?.uid || authUid || prevUser.uid || prevUser.id;
                const nextOwned = mergeAndPruneOwnedFrames24h(
                  prevUser.ownedFrames || [],
                  [frameToken],
                  uScope
                );
                const updatedUser: User = {
                  ...prevUser,
                  ownedFrames: nextOwned,
                  equippedFrame: frameToken,
                };
                latestUserRef.current = updatedUser;
                if (uScope && auth.currentUser) {
                  void upsertUserProfileInFirestore(updatedUser, uScope).catch(() => {});
                }
                return updatedUser;
              });
            } else if (prize.rewardType === 'special_entry') {
              handleTriggerStageEffect('vip-sparkle');
            }
            showRoomToast(`🎡 Wheel Ghuma... Tu Jeeta: ${prize.label}`, 3400);
          }}
        />
      )}

      {/* Room Admin Seat Requests Approval Modal (Strictly Admin / Co-Host only) */}
      <SeatRequestsModal
        isOpen={showSeatRequestsModal && canModerateRoom}
        onClose={() => setShowSeatRequestsModal(false)}
        requests={activeSeatRequests}
        processingUid={processingSeatRequestUid}
        onAccept={handleAcceptSeatRequest}
        onDecline={handleDeclineSeatRequest}
        onBlock={(req) => handleBlockUserInRoom(req.user, 'Blocked from seat request')}
      />

      {/* Microphone Permission Modal (Accompanist permission flow for voice chat) */}
      <MicrophonePermissionModal
        isOpen={showMicPermissionModal}
        onClose={() => {
          setShowMicPermissionModal(false);
          setPendingSeatIdForMic(null);
        }}
        targetSeatId={pendingSeatIdForMic}
        onPermissionGranted={handleMicPermissionGranted}
        onJoinMuted={handleJoinSeatMuted}
      />

      {/* Files & Media Permission Popup (browser fallback or permanently-denied App Settings rescue) */}
      <MediaFilesPermissionModal
        isOpen={showMediaPermissionModal}
        onClose={() => setShowMediaPermissionModal(false)}
        onDecline={() => {
          showRoomToast('Bhai Allow karega tabhi phone ke gaane dikhenge', 3200);
        }}
        onPermissionGranted={(songs) => {
          setShowMediaPermissionModal(false);
          if (songs.length > 0) {
            setMusicPlaylist(songs);
            setCurrentTrackId((prev) => prev || songs[0].id);
          }
          openMusicPlayer();
        }}
      />

      {/* Device Music Library & Player Modal (MediaStore IS_MUSIC != 0 flow) */}
      <RoomMusicModal
        isOpen={showMusicModal}
        onClose={() => setShowMusicModal(false)}
        onPermissionRequired={() => {
          if (isAndroidNativeMediaBridgeAvailable()) {
            void AudioSongs.requestPermission().then((res) => {
              if (!res.granted && res.suppressedByOs) {
                setShowMediaPermissionModal(true);
              }
            });
          } else {
            setShowMediaPermissionModal(true);
          }
        }}
        playlist={musicPlaylist}
        currentTrackId={currentTrackId}
        isPlaying={isBgmPlaying}
        currentTimeSec={effectiveSongTimeSec}
        durationSec={effectiveSongDurationSec}
        volume={musicVolume}
        isLoop={isMusicLoop}
        remoteRoomMusic={validRemoteMusicState}
        currentUserUid={authUid || currentUser.id}
        onSelectTrack={(track) => playMusicTrack(track)}
        onTogglePlayPause={handleTogglePlayPauseMusic}
        onStopTrack={() => stopMusicTrackCompletely(true)}
        onPrevTrack={() => handleStepMusicTrack(-1)}
        onNextTrack={() => handleStepMusicTrack(1)}
        onSeek={(timeSec) => {
          const nextPos = seekSong(timeSec);
          setMusicCurrentTime(nextPos);
          if (isBgmPlaying && activeLocalMusicTrack) {
            syncMusicToActiveRoom(activeLocalMusicTrack, true, { positionSec: nextPos });
          }
        }}
        onVolumeChange={(vol) => {
          setMusicVolume(vol);
          if (isBgmPlaying && activeLocalMusicTrack) {
            syncMusicToActiveRoom(activeLocalMusicTrack, true, { volume: vol });
          }
        }}
        onToggleLoop={() => {
          const next = !isMusicLoop;
          setIsMusicLoop(next);
          if (isBgmPlaying && activeLocalMusicTrack) {
            syncMusicToActiveRoom(activeLocalMusicTrack, true, { isLoop: next });
          }
        }}
        onAddTracks={(newTracks) => {
          setMusicPlaylist((prev) => {
            const map = new Map<string, LocalMusicTrack>();
            prev.forEach((t) => map.set(t.id, t));
            newTracks.forEach((t) => map.set(t.id, t));
            return Array.from(map.values()).sort(
              (a, b) => (b.dateAdded || 0) - (a.dateAdded || 0)
            );
          });
          if (!currentTrackId && newTracks.length > 0) {
            setCurrentTrackId(newTracks[0].id);
          }
        }}
        onReplacePlaylist={(refreshedSongs) => {
          setMusicPlaylist(refreshedSongs);
          if (!currentTrackId && refreshedSongs.length > 0) {
            setCurrentTrackId(refreshedSongs[0].id);
          }
        }}
        onRemoveTrack={(trackId) => {
          removeSavedDeviceMusic(trackId);
          setMusicPlaylist((prev) => prev.filter((t) => t.id !== trackId));
          if (currentTrackId === trackId) {
            stopMusicTrackCompletely(true);
            setCurrentTrackId(null);
            setMusicDuration(0);
          }
        }}
      />
      </div>
    </div>
  );
};

export default App;
