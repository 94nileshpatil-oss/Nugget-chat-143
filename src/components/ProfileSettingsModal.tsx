import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  User as UserIcon,
  Shield,
  Check,
  LogOut,
  Save,
  Lock,
  Sparkles,
  AtSign,
  Megaphone,
  Star,
  Cake,
  Globe,
  Users,
  UserPlus,
  UserCheck,
  Ban,
  ChevronRight,
  Radio,
  MessageSquare,
  ShoppingBag,
} from 'lucide-react';
import { User, PrivacySettings } from '../types';
import {
  auth,
  compressImageFileBeforeUpload,
  removeUserDpFromStorage,
} from '../lib/firebase';
import { playSound } from '../lib/sounds';
import { getUnicodeFontClass, isAppOfficialUser, maskEmail, renderUnicodeText } from '../lib/userUtils';
import { OfficialBatchBadge, SmallAdminBadge } from './RoleBadges';
import { DisplayName, hasFancyNameChars } from './DisplayName';
import { SimpleDpCropModal } from './SimpleDpCropModal';
import { ProfileAttachedDpHeader } from './ProfileAttachedDpHeader';
import {
  GenderAvatarIllustration,
  ZODIAC_SIGNS,
  ZodiacGlyphIcon,
  ZodiacSignId,
} from './ProfileEditVisuals';

function cleanUsernameInput(raw: string): string {
  return raw.replace(/^@+/, '').replace(/\s+/g, '_');
}

function readLocalProfileExtras(uid: string): { handle?: string; starSign?: string } {
  if (!uid || typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(`nugget_profile_extras_${uid}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as { handle?: string; starSign?: string };
    return {
      handle: typeof parsed.handle === 'string' ? parsed.handle : undefined,
      starSign: typeof parsed.starSign === 'string' ? parsed.starSign : undefined,
    };
  } catch {
    return {};
  }
}

function saveLocalProfileExtras(
  uid: string,
  extras: { handle: string; starSign: string }
): void {
  if (!uid || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`nugget_profile_extras_${uid}`, JSON.stringify(extras));
  } catch {
    // Ignore storage quota issues
  }
}

function readLocalPrivacySettings(uid: string): Partial<PrivacySettings> {
  if (!uid || typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(`nugget_privacy_settings_${uid}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<PrivacySettings>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveLocalPrivacySettings(uid: string, settings: PrivacySettings): void {
  if (!uid || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`nugget_privacy_settings_${uid}`, JSON.stringify(settings));
  } catch {
    // Ignore storage quota issues
  }
}

const AdsBadgeIcon: React.FC<{ className?: string }> = ({ className = 'w-[20px] h-[20px]' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.9}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect x="2.5" y="5" width="19" height="14" rx="3.5" />
    <path d="M6.5 14.5 8.5 9.5l2 5" />
    <path d="M7.1 13h2.8" />
    <path d="M13 14.5v-5h1.6a2.3 2.3 0 0 1 2.4 2.5 2.3 2.3 0 0 1-2.4 2.5H13Z" />
  </svg>
);

interface ProfileSettingsModalProps {
  isOpen: boolean;
  user: User;
  onClose: () => void;
  onUpdateUser: (updated: Partial<User>) => void;
  onLoginGoogle?: () => void;
  onLogout?: () => void;
  initialTab?: 'edit' | 'dp' | 'privacy' | 'account';
  blockedUsers?: User[];
  onUnblockUser?: (targetUser: User) => void | Promise<void>;
  onNavigateAppPage?: (page: 'stage' | 'dms' | 'store' | 'profile') => void;
}

const PRESET_COVERS = [
  {
    id: 'cyber-neon',
    name: 'Cyber Neon',
    url: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=1000&q=80',
  },
  {
    id: 'gold-luxury',
    name: 'Royal Gold',
    url: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1000&q=80',
  },
  {
    id: 'aurora-borealis',
    name: 'Cosmic Aurora',
    url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1000&q=80',
  },
  {
    id: 'sakura-blossom',
    name: 'Sakura Night',
    url: 'https://images.unsplash.com/photo-1522383225653-ed111181a951?auto=format&fit=crop&w=1000&q=80',
  },
  {
    id: 'sunset-vibes',
    name: 'Sunset Beats',
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1000&q=80',
  },
  {
    id: 'dark-vip',
    name: 'Velvet VIP',
    url: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=1000&q=80',
  },
];

const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=300&q=80',
  'https://api.dicebear.com/7.x/bottts/svg?seed=VIPStar',
  'https://api.dicebear.com/7.x/initials/svg?seed=NuggetUser',
];

const INDIAN_LANGUAGES = [
  { code: 'hi', name: 'Hindi', native: 'हिन्दी' },
  { code: 'mr', name: 'Marathi', native: 'मराठी' },
  { code: 'en-in', name: 'English (India)', native: 'English' },
  { code: 'gu', name: 'Gujarati', native: 'गुजराती' },
  { code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം' },
  { code: 'or', name: 'Odia', native: 'ଓଡ଼ିଆ' },
  { code: 'as', name: 'Assamese', native: 'অসমীয়া' },
  { code: 'ur', name: 'Urdu', native: 'اردو' },
  { code: 'bho', name: 'Bhojpuri', native: 'भोजपुरी' },
  { code: 'raj', name: 'Rajasthani', native: 'राजस्थानी' },
  { code: 'bgc', name: 'Haryanvi', native: 'हरियाणवी' },
  { code: 'mai', name: 'Maithili', native: 'मैथिली' },
  { code: 'kok', name: 'Konkani', native: 'कोंकणी' },
  { code: 'sd', name: 'Sindhi', native: 'सिन्धी' },
  { code: 'ks', name: 'Kashmiri', native: 'कॉशुर' },
  { code: 'ne', name: 'Nepali', native: 'नेपाली' },
  { code: 'mni', name: 'Manipuri', native: 'মৈতৈলোন্' },
  { code: 'sat', name: 'Santali', native: 'ᱥᱟᱱᱛᱟᱲᱤ' },
  { code: 'sa', name: 'Sanskrit', native: 'संस्कृतम्' },
];

export const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({
  isOpen,
  user,
  onClose,
  onUpdateUser,
  onLoginGoogle,
  onLogout,
  initialTab = 'edit',
  blockedUsers = [],
  onUnblockUser,
  onNavigateAppPage,
}) => {
  const [activeTab, setActiveTab] = useState<'edit' | 'privacy' | 'account'>(
    initialTab === 'dp' ? 'edit' : initialTab
  );
  const [saveToast, setSaveToast] = useState<string | null>(null);

  // Edit Tab State
  const profileExtrasKey = user.uid || user.id || 'self';
  const [displayName, setDisplayName] = useState(user.displayName ?? user.name ?? '');
  const [username, setUsername] = useState<string>(
    () => (user.username ?? user.handle ?? readLocalProfileExtras(profileExtrasKey).handle ?? '').replace(/^@+/, '')
  );
  const initialDisplayNameRef = useRef<string>(user.displayName ?? user.name ?? '');
  const initialUsernameRef = useRef<string>(
    (user.username ?? user.handle ?? readLocalProfileExtras(profileExtrasKey).handle ?? '').replace(/^@+/, '')
  );
  const [bio, setBio] = useState(user.bio || '');
  const [gender, setGender] = useState<'male' | 'female' | 'secret'>(user.gender || 'male');
  const [starSign, setStarSign] = useState<ZodiacSignId>(() => {
    const saved = (user.starSign || readLocalProfileExtras(profileExtrasKey).starSign || 'leo') as ZodiacSignId;
    return ZODIAC_SIGNS.some((z) => z.id === saved) ? saved : 'leo';
  });
  const [age, setAge] = useState<number>(user.age || 26);
  const [birthday, setBirthday] = useState<string>(user.birthday || '');
  const [language, setLanguage] = useState<string>(user.language || 'Hindi (हिन्दी)');
  const [langSearch, setLangSearch] = useState<string>('');

  // DP Tab State
  const defaultInitialsAvatar = user.photoURL || '/default-avatar.png';
  const [previewAvatar, setPreviewAvatar] = useState(
    user.frontDP || user.avatar || defaultInitialsAvatar
  );
  const [previewCover, setPreviewCover] = useState(
    user.backDP !== undefined
      ? user.backDP
      : user.coverPhoto !== undefined
        ? user.coverPhoto
        : 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=1000&q=80'
  );
  const [cropModalState, setCropModalState] = useState<{
    isOpen: boolean;
    mode: 'back' | 'front';
    imageSrc: string | null;
  }>({
    isOpen: false,
    mode: 'back',
    imageSrc: null,
  });
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const wasOpenRef = useRef<boolean>(false);

  // Privacy Tab State
  const [privacy, setPrivacy] = useState<PrivacySettings>(() => {
    const localSaved = readLocalPrivacySettings(profileExtrasKey);
    return {
      privateAccount: user.privacy?.privateAccount ?? localSaved.privateAccount ?? true,
      personalizedAds: user.privacy?.personalizedAds ?? localSaved.personalizedAds ?? false,
      hideOnlineStatus: user.privacy?.hideOnlineStatus ?? localSaved.hideOnlineStatus ?? false,
      hideVisitors: user.privacy?.hideVisitors ?? localSaved.hideVisitors ?? false,
      hideWealthLevel: user.privacy?.hideWealthLevel ?? localSaved.hideWealthLevel ?? false,
      allowDirectMessages:
        user.privacy?.allowDirectMessages ?? localSaved.allowDirectMessages ?? 'everyone',
      allowRoomInvites:
        user.privacy?.allowRoomInvites ?? localSaved.allowRoomInvites ?? 'everyone',
      allowMentions: user.privacy?.allowMentions ?? localSaved.allowMentions ?? 'everyone',
    };
  });
  const [expandedPrivacyPanel, setExpandedPrivacyPanel] = useState<
    'requests' | 'visibility' | 'blocked' | 'mentions' | null
  >(null);
  const [unblockingUid, setUnblockingUid] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      wasOpenRef.current = true;
      const uidKey = user.uid || user.id || 'self';
      const extras = readLocalProfileExtras(uidKey);
      const localSavedPrivacy = readLocalPrivacySettings(uidKey);
      setActiveTab(initialTab === 'dp' ? 'edit' : initialTab);
      const nextDisplayName = user.displayName ?? user.name ?? '';
      const nextUsername = (user.username ?? user.handle ?? extras.handle ?? '').replace(/^@+/, '');
      setDisplayName(nextDisplayName);
      setUsername(nextUsername);
      initialDisplayNameRef.current = nextDisplayName;
      initialUsernameRef.current = nextUsername;
      setBio(user.bio || '');
      setGender(user.gender || 'male');
      const resolvedSign = (user.starSign || extras.starSign || 'leo') as ZodiacSignId;
      setStarSign(ZODIAC_SIGNS.some((z) => z.id === resolvedSign) ? resolvedSign : 'leo');
      setAge(user.age || 26);
      setBirthday(user.birthday || '');
      setLanguage(user.language || 'Hindi (हिन्दी)');
      setLangSearch('');
      setPreviewAvatar(
        user.frontDP ||
          user.avatar ||
          `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
            user.displayName || user.name || 'User'
          )}`
      );
      setPreviewCover(
        user.backDP !== undefined
          ? user.backDP
          : user.coverPhoto !== undefined
            ? user.coverPhoto
            : 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=1000&q=80'
      );
      setCropModalState({ isOpen: false, mode: 'back', imageSrc: null });
      setExpandedPrivacyPanel(null);
      setPrivacy({
        privateAccount: user.privacy?.privateAccount ?? localSavedPrivacy.privateAccount ?? true,
        personalizedAds: user.privacy?.personalizedAds ?? localSavedPrivacy.personalizedAds ?? false,
        hideOnlineStatus:
          user.privacy?.hideOnlineStatus ?? localSavedPrivacy.hideOnlineStatus ?? false,
        hideVisitors: user.privacy?.hideVisitors ?? localSavedPrivacy.hideVisitors ?? false,
        hideWealthLevel:
          user.privacy?.hideWealthLevel ?? localSavedPrivacy.hideWealthLevel ?? false,
        allowDirectMessages:
          user.privacy?.allowDirectMessages ??
          localSavedPrivacy.allowDirectMessages ??
          'everyone',
        allowRoomInvites:
          user.privacy?.allowRoomInvites ?? localSavedPrivacy.allowRoomInvites ?? 'everyone',
        allowMentions:
          user.privacy?.allowMentions ?? localSavedPrivacy.allowMentions ?? 'everyone',
      });
    } else if (!isOpen && wasOpenRef.current) {
      wasOpenRef.current = false;
      setCropModalState({ isOpen: false, mode: 'back', imageSrc: null });
    }
  }, [isOpen, initialTab, user]);

  // Keep preview DPs synced if updated externally while crop modal is closed
  useEffect(() => {
    if (!isOpen || cropModalState.isOpen) return;
    if (user.frontDP || user.avatar) {
      setPreviewAvatar(
        user.frontDP ||
          user.avatar ||
          `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
            user.displayName || user.name || 'User'
          )}`
      );
    }
    if (user.backDP !== undefined || user.coverPhoto !== undefined) {
      setPreviewCover(
        user.backDP !== undefined
          ? user.backDP
          : user.coverPhoto !== undefined
            ? user.coverPhoto
            : ''
      );
    }
  }, [
    isOpen,
    cropModalState.isOpen,
    user.frontDP,
    user.avatar,
    user.backDP,
    user.coverPhoto,
    user.displayName,
    user.name,
  ]);

  const showNotification = (msg: string) => {
    setSaveToast(msg);
    setTimeout(() => setSaveToast(null), 2500);
  };

  const readFileAsDataUrl = (blobOrFile: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (typeof event.target?.result === 'string') {
          resolve(event.target.result);
        } else {
          reject(new Error('Could not read selected image.'));
        }
      };
      reader.onerror = () => reject(new Error('Could not read selected image.'));
      reader.readAsDataURL(blobOrFile);
    });

  const prepareFileAndOpenCropModal = async (file: File, mode: 'front' | 'back') => {
    if (!file) return;
    if (!auth.currentUser) {
      showNotification('Please sign in with Google before uploading your DP.');
      return;
    }

    try {
      const compressedFile = await compressImageFileBeforeUpload(file, 1080);
      const dataUrl = await readFileAsDataUrl(compressedFile);
      setCropModalState({
        isOpen: true,
        mode,
        imageSrc: dataUrl,
      });
    } catch {
      showNotification('Could not process selected photo. Please try another image.');
    }
  };

  // Step 1 (Front DP): Compress photo (<= 500KB, <= 1080px) -> Open Crop Modal (1:1)
  const handleAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    void prepareFileAndOpenCropModal(file, 'front');
  };

  // Step 1 (Back DP): Compress photo (<= 500KB, <= 1080px) -> Open Crop Modal (16:9)
  const handleCoverFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    void prepareFileAndOpenCropModal(file, 'back');
  };

  // Step 2: Resumable upload & Firestore update completed inside SimpleDpCropModal
  const handleDpUploadSuccess = (downloadUrl: string, uploadedMode: 'back' | 'front') => {
    setCropModalState({ isOpen: false, mode: uploadedMode, imageSrc: null });
    playSound('win');

    if (uploadedMode === 'back') {
      setPreviewCover(downloadUrl);
      onUpdateUser({ backDP: downloadUrl, coverPhoto: downloadUrl });
      showNotification('Back DP Updated!');
    } else {
      setPreviewAvatar(downloadUrl);
      onUpdateUser({ frontDP: downloadUrl, avatar: downloadUrl });
      showNotification('Front DP Updated!');
    }
  };

  const handleRemoveBackDp = () => {
    playSound('click');
    const targetUserId = auth.currentUser?.uid || user.uid || user.id;
    const previousUrl = previewCover;
    setPreviewCover('');
    onUpdateUser({ backDP: '', coverPhoto: '' });
    void removeUserDpFromStorage({
      userId: targetUserId,
      kind: 'back',
      currentUrl: previousUrl,
    });
    showNotification('Back DP removed');
  };

  const handleRemoveFrontDp = () => {
    playSound('click');
    const targetUserId = auth.currentUser?.uid || user.uid || user.id;
    const previousUrl = previewAvatar;
    const fallbackUrl = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
      user.displayName || user.name || 'User'
    )}`;
    setPreviewAvatar(fallbackUrl);
    onUpdateUser({ frontDP: '', avatar: fallbackUrl });
    void removeUserDpFromStorage({
      userId: targetUserId,
      kind: 'front',
      currentUrl: previousUrl,
    });
    showNotification('Front DP removed');
  };

  const handleSaveProfileInfo = () => {
    if (displayName.length === 0 || /^[\s\u00A0]+$/.test(displayName)) {
      showNotification('Please enter a name');
      return;
    }
    playSound('win');
    const cleanUsername = cleanUsernameInput(username).trim();
    const displayNameChanged = displayName !== initialDisplayNameRef.current;
    const usernameChanged = cleanUsername !== initialUsernameRef.current;

    const existingExtras = readLocalProfileExtras(profileExtrasKey);
    saveLocalProfileExtras(profileExtrasKey, {
      handle: usernameChanged ? cleanUsername : (existingExtras.handle || ''),
      starSign,
    });

    const profilePatch: Partial<User> = {
      starSign,
      bio: bio.trim(),
      gender,
      age: Number(age) || 18,
      birthday: birthday.trim(),
      country: 'India',
      countryFlag: '🇮🇳',
      language,
    };

    if (displayNameChanged || user.displayName !== user.name) {
      profilePatch.displayName = displayName;
      profilePatch.name = displayName;
      initialDisplayNameRef.current = displayName;
    }
    if (usernameChanged) {
      profilePatch.username = cleanUsername;
      initialUsernameRef.current = cleanUsername;
    }

    onUpdateUser(profilePatch);
    showNotification('Profile information saved!');
  };

  const handleSavePrivacy = () => {
    playSound('win');
    saveLocalPrivacySettings(profileExtrasKey, privacy);
    onUpdateUser({
      privacy,
    });
    showNotification('Privacy settings saved!');
  };

  const updatePrivacySetting = (updater: (prev: PrivacySettings) => PrivacySettings) => {
    setPrivacy((prev) => {
      const next = updater(prev);
      saveLocalPrivacySettings(profileExtrasKey, next);
      onUpdateUser({ privacy: next });
      return next;
    });
  };

  if (!isOpen) return null;

  const isGuest = user.id === 'guest-logged-out';
  const selectedZodiacMeta =
    ZODIAC_SIGNS.find((z) => z.id === starSign) || ZODIAC_SIGNS[4];

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex justify-center items-start sm:items-center overflow-y-auto p-3 select-none"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          onClick={(e) => e.stopPropagation()}
          className={`my-auto relative w-full max-w-lg border rounded-3xl shadow-2xl overflow-y-auto overscroll-contain flex flex-col max-h-[90vh] ${
            activeTab === 'privacy'
              ? 'bg-[#120826] border-[#2c1a4d]'
              : 'bg-[#1a1030] border-[#3a2a60]'
          }`}
        >
          {/* Header with Top Close Button X */}
          <div
            className={`sticky top-0 z-20 shrink-0 flex items-center justify-between gap-2 px-4 pt-3.5 pb-3 border-b backdrop-blur-md ${
              activeTab === 'privacy'
                ? 'border-[#261645] bg-[#120826]/95'
                : 'border-[#3a2a60] bg-[#1a1030]/95'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600 to-violet-500 flex items-center justify-center text-white shadow shrink-0">
                {activeTab === 'privacy' ? (
                  <Lock className="w-4 h-4" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-white leading-tight truncate">
                  {activeTab === 'edit'
                    ? 'Edit Profile'
                    : activeTab === 'privacy'
                      ? 'Privacy'
                      : 'Profile Settings'}
                </h3>
                <p className="text-[10px] text-purple-300/80 truncate">
                  {activeTab === 'privacy'
                    ? 'Account visibility, requests & preferences'
                    : 'Customize your profile & account'}
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                playSound('click');
                onClose();
              }}
              className="min-w-[36px] min-h-[36px] rounded-full bg-white/5 hover:bg-white/10 active:scale-95 text-white/80 hover:text-white flex items-center justify-center transition-all cursor-pointer border border-[#3a2a60] shrink-0"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Toast Notification */}
          <AnimatePresence>
            {saveToast && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mx-4 mt-2 p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/50 flex items-center gap-2 text-emerald-300 text-xs font-semibold"
              >
                <Check className="w-4 h-4 flex-shrink-0" />
                <span>{saveToast}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation Tabs */}
          <div className="shrink-0 flex items-center gap-1 px-4 pt-3 pb-1 border-b border-purple-500/20 overflow-x-auto no-scrollbar">
            <button
              onClick={() => {
                playSound('click');
                setActiveTab('edit');
              }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'edit'
                  ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-[0_0_12px_rgba(236,72,153,0.5)]'
                  : 'text-purple-300/70 hover:text-white hover:bg-white/5'
              }`}
            >
              <UserIcon className="w-3.5 h-3.5" />
              <span>Edit Info</span>
            </button>

            <button
              onClick={() => {
                playSound('click');
                setActiveTab('privacy');
              }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'privacy'
                  ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-[0_0_12px_rgba(236,72,153,0.5)]'
                  : 'text-purple-300/70 hover:text-white hover:bg-white/5'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Privacy</span>
            </button>

            <button
              onClick={() => {
                playSound('click');
                setActiveTab('account');
              }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'account'
                  ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-[0_0_12px_rgba(236,72,153,0.5)]'
                  : 'text-purple-300/70 hover:text-white hover:bg-white/5'
              }`}
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Google Account</span>
            </button>
          </div>

          {/* Tab Content Body */}
          <div className={`p-4 ${activeTab === 'edit' ? 'pb-4' : 'pb-6'} space-y-4`}>
            {/* 1. EDIT INFO TAB */}
            {activeTab === 'edit' && (
              <div className="space-y-4">
                {/* Attached Back DP + Front DP Preview (Click either to crop & change) */}
                <div className="rounded-2xl bg-[#140a26] border border-[#3a2a60] overflow-hidden pb-2.5">
                  <ProfileAttachedDpHeader
                    user={{
                      ...user,
                      displayName: displayName || user.displayName,
                      name: displayName || user.displayName || user.name,
                      username: username || user.username,
                      frontDP: previewAvatar,
                      avatar: previewAvatar,
                      backDP: previewCover,
                      coverPhoto: previewCover,
                    }}
                    editable={true}
                    variant="compact"
                    onUpdateUser={(updated) => {
                      if (updated.backDP !== undefined) setPreviewCover(updated.backDP);
                      if (updated.frontDP !== undefined) {
                        setPreviewAvatar(updated.avatar || updated.frontDP || defaultInitialsAvatar);
                      }
                      onUpdateUser(updated);
                    }}
                    onNotify={showNotification}
                  />
                  <p className="text-[10.5px] text-purple-300/75 text-center mt-1.5 px-3">
                    Tap Back DP or Front DP directly to crop &amp; change
                  </p>
                </div>

                {/* Row 1: Full Name (Left 36px Person Icon + Right Field) */}
                <div className="flex items-start gap-[12px]">
                  <div className="w-[36px] shrink-0 pt-5 flex justify-center">
                    <div className="w-[36px] h-[36px] rounded-xl bg-[#251644] border border-purple-500/30 flex items-center justify-center text-purple-200">
                      <UserIcon className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <label className="block text-[11px] font-semibold text-purple-200/85 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      maxLength={100}
                      placeholder="Enter Full Name"
                      className={`${
                        hasFancyNameChars(displayName) ? 'fancy-name' : ''
                      } w-full px-3.5 py-2.5 rounded-xl bg-[#130824] border border-purple-500/30 text-white placeholder-purple-400/40 focus:outline-none focus:border-[#ff5da2] transition-colors select-text`}
                      style={
                        hasFancyNameChars(displayName)
                          ? {
                              fontSize: '18px',
                              lineHeight: '1.9',
                              fontWeight: 400,
                              overflow: 'visible',
                            }
                          : {
                              fontSize: '18px',
                              lineHeight: '1.4',
                              fontWeight: 600,
                              letterSpacing: '0',
                            }
                      }
                    />
                  </div>
                </div>

                {/* Row 2: Username (Left 36px @ Icon + Right @username Field) */}
                <div className="flex items-start gap-[12px]">
                  <div className="w-[36px] shrink-0 pt-5 flex justify-center">
                    <div className="w-[36px] h-[36px] rounded-xl bg-[#251644] border border-purple-500/30 flex items-center justify-center text-[#ff5da2]">
                      <AtSign className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <label className="block text-[11px] font-semibold text-purple-200/85 mb-1">
                      Username
                    </label>
                    <div className="flex items-center rounded-xl bg-[#130824] border border-purple-500/30 focus-within:border-[#ff5da2] transition-colors px-3">
                      <span className="text-sm font-bold text-[#ff5da2] select-none mr-1">@</span>
                      <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(cleanUsernameInput(e.target.value))}
                        maxLength={40}
                        placeholder="username"
                        className="w-full py-2.5 bg-transparent text-white placeholder-purple-400/40 text-sm focus:outline-none select-text"
                      />
                    </div>
                  </div>
                </div>

                {/* Row 3: Gender — Mister / Miss 72px Avatar Cards */}
                <div className="flex items-start gap-[12px]">
                  <div className="w-[36px] shrink-0 pt-6 flex justify-center">
                    <div className="w-[36px] h-[36px] rounded-xl bg-[#251644] border border-purple-500/30 flex items-center justify-center text-sky-300">
                      <Users className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-[11px] font-semibold text-purple-200/85">
                        Gender
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setGender((prev) => (prev === 'secret' ? 'male' : 'secret'));
                        }}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-all cursor-pointer ${
                          gender === 'secret'
                            ? 'bg-purple-500/25 border-purple-400 text-purple-100'
                            : 'bg-white/5 border-white/10 text-purple-300/65 hover:text-white'
                        }`}
                      >
                        {gender === 'secret' ? '🔒 Secret Active' : 'Keep Secret'}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setGender('male');
                        }}
                        className={`rounded-2xl p-3 flex flex-col items-center justify-center gap-2.5 border transition-all cursor-pointer active:scale-97 ${
                          gender === 'male'
                            ? 'bg-[#171236] border-[#3b82f6]/60 shadow-[0_0_16px_rgba(59,130,246,0.22)]'
                            : 'bg-[#130824] border-purple-500/20 hover:border-purple-400/40'
                        }`}
                      >
                        <GenderAvatarIllustration
                          variant="mister"
                          selected={gender === 'male'}
                        />
                        <span
                          className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold transition-all ${
                            gender === 'male'
                              ? 'bg-[#2f80ed] text-white shadow-[0_2px_10px_rgba(47,128,237,0.45)]'
                              : 'bg-[#261c3d] text-[#9b91b8]'
                          }`}
                        >
                          {gender === 'male' && (
                            <span className="w-4 h-4 rounded-full bg-white text-[#2f80ed] flex items-center justify-center shrink-0">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          )}
                          <span>Mister</span>
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setGender('female');
                        }}
                        className={`rounded-2xl p-3 flex flex-col items-center justify-center gap-2.5 border transition-all cursor-pointer active:scale-97 ${
                          gender === 'female'
                            ? 'bg-[#1f1030] border-[#3b82f6]/60 shadow-[0_0_16px_rgba(59,130,246,0.22)]'
                            : 'bg-[#130824] border-purple-500/20 hover:border-purple-400/40'
                        }`}
                      >
                        <GenderAvatarIllustration
                          variant="miss"
                          selected={gender === 'female'}
                        />
                        <span
                          className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold transition-all ${
                            gender === 'female'
                              ? 'bg-[#2f80ed] text-white shadow-[0_2px_10px_rgba(47,128,237,0.45)]'
                              : 'bg-[#261c3d] text-[#9b91b8]'
                          }`}
                        >
                          {gender === 'female' && (
                            <span className="w-4 h-4 rounded-full bg-white text-[#2f80ed] flex items-center justify-center shrink-0">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          )}
                          <span>Miss</span>
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Row 4: Clean Editable Bio with Left Speaker Icon */}
                <div className="flex items-start gap-[12px]">
                  <div className="w-[36px] shrink-0 pt-5 flex justify-center">
                    <div className="w-[36px] h-[36px] rounded-xl bg-[#251644] border border-purple-500/30 flex items-center justify-center text-pink-300">
                      <Megaphone className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-semibold text-purple-200/85">
                        Bio
                      </label>
                      <span className="text-[10px] text-purple-300/60 tabular-nums">
                        {bio.length}/180
                      </span>
                    </div>

                    <textarea
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      rows={2}
                      maxLength={180}
                      placeholder="Write your bio..."
                      className={`${getUnicodeFontClass(
                        bio
                      )} w-full px-3.5 py-2.5 rounded-xl bg-[#130824] border border-purple-500/30 text-white placeholder-purple-400/40 text-sm focus:outline-none focus:border-[#ff5da2] transition-colors resize-none select-text`}
                    />
                  </div>
                </div>

                {/* Row 5: Star Sign 4x3 Grid (12 Circular 56px Zodiac Buttons) */}
                <div className="flex items-start gap-[12px]">
                  <div className="w-[36px] shrink-0 pt-5 flex justify-center">
                    <div className="w-[36px] h-[36px] rounded-xl bg-[#251644] border border-purple-500/30 flex items-center justify-center text-amber-300">
                      <Star className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-[11px] font-semibold text-purple-200/85">
                        Star Sign
                      </label>
                      <span className="text-[10.5px] font-bold text-[#ff5da2] truncate">
                        {selectedZodiacMeta.name} · {selectedZodiacMeta.dates}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      {ZODIAC_SIGNS.map((sign) => {
                        const isSelected = starSign === sign.id;
                        return (
                          <button
                            key={sign.id}
                            type="button"
                            onClick={() => {
                              playSound('click');
                              setStarSign(sign.id);
                            }}
                            className="flex flex-col items-center gap-1 cursor-pointer group"
                          >
                            <span
                              className={`w-[56px] h-[56px] rounded-full bg-[#170b2d] flex items-center justify-center transition-all group-active:scale-95 ${
                                isSelected
                                  ? 'border-2 border-[#ff5da2] shadow-[0_0_16px_rgba(255,93,162,0.55)] bg-[#ff5da2]/15'
                                  : 'border border-white/10 hover:border-purple-400/50'
                              }`}
                            >
                              <ZodiacGlyphIcon
                                signId={sign.id}
                                className="w-[34px] h-[34px] text-white"
                              />
                            </span>
                            <span
                              className={`text-[10px] font-semibold truncate max-w-full ${
                                isSelected ? 'text-[#ff5da2]' : 'text-purple-300/75'
                              }`}
                            >
                              {sign.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Row 6: Age & Birthday with Cake Icon */}
                <div className="flex items-start gap-[12px]">
                  <div className="w-[36px] shrink-0 pt-5 flex justify-center">
                    <div className="w-[36px] h-[36px] rounded-xl bg-[#251644] border border-purple-500/30 flex items-center justify-center text-pink-300">
                      <Cake className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0 grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-purple-200/85 mb-1">
                        Age
                      </label>
                      <input
                        type="number"
                        min={13}
                        max={99}
                        value={age}
                        onChange={(e) => setAge(parseInt(e.target.value) || 18)}
                        className="w-full px-3 py-2 rounded-xl bg-[#130824] border border-purple-500/30 text-white text-sm focus:outline-none focus:border-[#ff5da2]"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-semibold text-purple-200/85">
                          Birthday
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            const today = new Date();
                            const y = today.getFullYear();
                            const m = String(today.getMonth() + 1).padStart(2, '0');
                            const d = String(today.getDate()).padStart(2, '0');
                            setBirthday(`${y}-${m}-${d}`);
                          }}
                          className="text-[10px] text-[#ff5da2] hover:text-white underline cursor-pointer"
                        >
                          Today
                        </button>
                      </div>
                      <input
                        type="date"
                        value={birthday}
                        onChange={(e) => setBirthday(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl bg-[#130824] border border-purple-500/30 text-white text-xs focus:outline-none focus:border-[#ff5da2]"
                      />
                    </div>
                  </div>
                </div>

                {/* Row 7: Indian Language */}
                <div className="flex items-start gap-[12px]">
                  <div className="w-[36px] shrink-0 pt-5 flex justify-center">
                    <div className="w-[36px] h-[36px] rounded-xl bg-[#251644] border border-purple-500/30 flex items-center justify-center text-cyan-300">
                      <Globe className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1.5 gap-2">
                      <label className="text-[11px] font-semibold text-purple-200/85 truncate">
                        🇮🇳 Language (भारतीय भाषा)
                      </label>
                      <span className="text-[10px] font-bold text-[#ff5da2] truncate">
                        {language}
                      </span>
                    </div>

                    <input
                      type="text"
                      value={langSearch}
                      onChange={(e) => setLangSearch(e.target.value)}
                      placeholder="Search Indian language..."
                      className="w-full mb-2 px-3 py-1.5 rounded-xl bg-[#130824] border border-purple-500/30 text-white placeholder-purple-400/40 text-xs focus:outline-none focus:border-[#ff5da2] transition-colors"
                    />

                    <div className="grid grid-cols-3 gap-1.5 max-h-36 overflow-y-auto pr-1">
                      {INDIAN_LANGUAGES.filter((item) => {
                        const q = langSearch.trim().toLowerCase();
                        if (!q) return true;
                        return (
                          item.name.toLowerCase().includes(q) ||
                          item.native.toLowerCase().includes(q)
                        );
                      }).map((item) => {
                        const formattedValue = `${item.name} (${item.native})`;
                        const isSelected =
                          language === formattedValue || language === item.name;
                        return (
                          <button
                            key={item.code}
                            type="button"
                            onClick={() => {
                              playSound('click');
                              setLanguage(formattedValue);
                            }}
                            className={`p-1.5 rounded-xl text-xs flex flex-col items-center justify-center gap-0.5 border transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-purple-600/45 border-[#ff5da2] text-white shadow-[0_0_10px_rgba(255,93,162,0.3)]'
                                : 'bg-[#130824] border-purple-500/20 text-purple-300 hover:bg-purple-900/30'
                            }`}
                          >
                            <span className="text-[11px] font-bold text-white truncate max-w-full">
                              {item.native}
                            </span>
                            <span className="text-[9.5px] font-medium text-purple-200/75 truncate max-w-full">
                              {item.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 3. PRIVACY SETTINGS TAB (Dark Theme #120826, Cards #1e1235, 14px Radius, 20px Left Icons) */}
            {activeTab === 'privacy' && (
              <div className="space-y-2.5">
                {/* 1. Private Account Card (#1e1235, radius 14px, lock 20px, blue ON toggle) */}
                <div className="bg-[#1e1235] rounded-[14px] px-3.5 py-3 border border-white/[0.06] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Lock className="w-[20px] h-[20px] text-[#3b82f6] shrink-0" />
                    <div className="min-w-0">
                      <span className="text-[13px] font-bold text-white block leading-tight">
                        Private Account
                      </span>
                      <span className="text-[11px] text-[#9b8ec0] block truncate mt-0.5">
                        Only approved followers can view private activity
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(privacy.privateAccount)}
                    aria-label="Private Account"
                    onClick={() => {
                      playSound('click');
                      updatePrivacySetting((prev) => ({
                        ...prev,
                        privateAccount: !prev.privateAccount,
                      }));
                    }}
                    className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0 flex items-center ${
                      privacy.privateAccount ? 'bg-[#2f80ed]' : 'bg-[#4b4263]'
                    }`}
                  >
                    <motion.span
                      animate={{ x: privacy.privateAccount ? 22 : 2 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                      className="w-5 h-5 rounded-full bg-white shadow-md block"
                    />
                  </button>
                </div>

                {/* 2. Follow Requests Card (gradient #5a5cff -> #a855f7, radius 14px, people-plus 20px, red dot top right) */}
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setExpandedPrivacyPanel((prev) =>
                        prev === 'requests' ? null : 'requests'
                      );
                    }}
                    className="relative w-full text-left rounded-[14px] px-3.5 py-3.5 bg-gradient-to-r from-[#5a5cff] to-[#a855f7] shadow-[0_8px_24px_rgba(90,92,255,0.28)] flex items-center justify-between gap-3 cursor-pointer active:scale-[0.99] transition-transform"
                  >
                    {/* Red dot indicator top right */}
                    <span
                      aria-hidden="true"
                      className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-[#ff3b5c] ring-2 ring-[#a855f7]"
                    />
                    <div className="flex items-center gap-3 min-w-0 pr-4">
                      <UserPlus className="w-[20px] h-[20px] text-white shrink-0" />
                      <div className="min-w-0">
                        <span className="text-[13.5px] font-extrabold text-white block leading-tight">
                          Follow Requests
                        </span>
                        <span className="text-[11px] text-white/85 block truncate mt-0.5">
                          Review &amp; approve follower requests
                        </span>
                      </div>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 text-white/90 shrink-0 transition-transform ${
                        expandedPrivacyPanel === 'requests' ? 'rotate-90' : ''
                      }`}
                    />
                  </button>

                  {expandedPrivacyPanel === 'requests' && (
                    <div className="mt-1.5 bg-[#1e1235] rounded-[14px] p-3 border border-white/[0.06] text-xs text-[#b8add6]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-white">Pending Requests</span>
                        <span className="text-[11px] text-[#9b8ec0] tabular-nums">0 pending</span>
                      </div>
                      <p className="text-[11px] text-[#9b8ec0] mt-1">
                        {privacy.privateAccount
                          ? 'New followers require your approval while Private Account is ON.'
                          : 'Private Account is OFF — anyone can follow you immediately.'}
                      </p>
                    </div>
                  )}
                </div>

                {/* 3. Visibility & Activity Card (#1e1235, radius 14px, people-check 20px) */}
                <div className="bg-[#1e1235] rounded-[14px] border border-white/[0.06] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setExpandedPrivacyPanel((prev) =>
                        prev === 'visibility' ? null : 'visibility'
                      );
                    }}
                    className="w-full px-3.5 py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <UserCheck className="w-[20px] h-[20px] text-[#38bdf8] shrink-0" />
                      <div className="min-w-0">
                        <span className="text-[13px] font-bold text-white block leading-tight">
                          Activity &amp; Visibility
                        </span>
                        <span className="text-[11px] text-[#9b8ec0] block truncate mt-0.5">
                          Online status, profile visits &amp; wealth badge
                        </span>
                      </div>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 text-[#8c7eb3] shrink-0 transition-transform ${
                        expandedPrivacyPanel === 'visibility' ? 'rotate-90' : ''
                      }`}
                    />
                  </button>

                  {expandedPrivacyPanel === 'visibility' && (
                    <div className="px-3.5 pb-3 pt-1 border-t border-white/[0.06] space-y-2.5">
                      <div className="flex items-center justify-between gap-3 pt-1.5">
                        <div className="min-w-0">
                          <span className="text-xs font-semibold text-white block">
                            Hide Online Status
                          </span>
                          <span className="text-[10.5px] text-[#9b8ec0] block">
                            Hide green active dot in rooms &amp; DMs
                          </span>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={privacy.hideOnlineStatus}
                          onClick={() => {
                            playSound('click');
                            updatePrivacySetting((prev) => ({
                              ...prev,
                              hideOnlineStatus: !prev.hideOnlineStatus,
                            }));
                          }}
                          className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0 flex items-center ${
                            privacy.hideOnlineStatus ? 'bg-[#2f80ed]' : 'bg-[#4b4263]'
                          }`}
                        >
                          <motion.span
                            animate={{ x: privacy.hideOnlineStatus ? 22 : 2 }}
                            transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                            className="w-5 h-5 rounded-full bg-white shadow-md block"
                          />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <span className="text-xs font-semibold text-white block">
                            Incognito Profile Visits
                          </span>
                          <span className="text-[10.5px] text-[#9b8ec0] block">
                            Visit profiles without leaving visitor footprints
                          </span>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={privacy.hideVisitors}
                          onClick={() => {
                            playSound('click');
                            updatePrivacySetting((prev) => ({
                              ...prev,
                              hideVisitors: !prev.hideVisitors,
                            }));
                          }}
                          className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0 flex items-center ${
                            privacy.hideVisitors ? 'bg-[#2f80ed]' : 'bg-[#4b4263]'
                          }`}
                        >
                          <motion.span
                            animate={{ x: privacy.hideVisitors ? 22 : 2 }}
                            transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                            className="w-5 h-5 rounded-full bg-white shadow-md block"
                          />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <span className="text-xs font-semibold text-white block">
                            Hide Wealth &amp; Level
                          </span>
                          <span className="text-[10.5px] text-[#9b8ec0] block">
                            Keep coin level badge subtle in room lists
                          </span>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={privacy.hideWealthLevel}
                          onClick={() => {
                            playSound('click');
                            updatePrivacySetting((prev) => ({
                              ...prev,
                              hideWealthLevel: !prev.hideWealthLevel,
                            }));
                          }}
                          className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0 flex items-center ${
                            privacy.hideWealthLevel ? 'bg-[#2f80ed]' : 'bg-[#4b4263]'
                          }`}
                        >
                          <motion.span
                            animate={{ x: privacy.hideWealthLevel ? 22 : 2 }}
                            transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                            className="w-5 h-5 rounded-full bg-white shadow-md block"
                          />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* 4. Blocked Accounts Card (#1e1235, radius 14px, block 20px) */}
                <div className="bg-[#1e1235] rounded-[14px] border border-white/[0.06] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setExpandedPrivacyPanel((prev) =>
                        prev === 'blocked' ? null : 'blocked'
                      );
                    }}
                    className="w-full px-3.5 py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Ban className="w-[20px] h-[20px] text-[#fb7185] shrink-0" />
                      <div className="min-w-0">
                        <span className="text-[13px] font-bold text-white block leading-tight">
                          Blocked Accounts
                        </span>
                        <span className="text-[11px] text-[#9b8ec0] block truncate mt-0.5 tabular-nums">
                          {blockedUsers.length === 0
                            ? 'No blocked accounts'
                            : `${blockedUsers.length} blocked user${blockedUsers.length === 1 ? '' : 's'}`}
                        </span>
                      </div>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 text-[#8c7eb3] shrink-0 transition-transform ${
                        expandedPrivacyPanel === 'blocked' ? 'rotate-90' : ''
                      }`}
                    />
                  </button>

                  {expandedPrivacyPanel === 'blocked' && (
                    <div className="px-3.5 pb-3 pt-2 border-t border-white/[0.06] space-y-2">
                      {blockedUsers.length === 0 ? (
                        <p className="text-[11px] text-[#9b8ec0]">
                          You have not blocked any users.
                        </p>
                      ) : (
                        blockedUsers.map((blockedUser) => {
                          const bUid = blockedUser.uid || blockedUser.id;
                          return (
                            <div
                              key={bUid}
                              className="flex items-center justify-between gap-2 py-1"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <img
                                  src={
                                    blockedUser.frontDP ||
                                    blockedUser.avatar ||
                                    '/default-avatar.png'
                                  }
                                  alt={blockedUser.name}
                                  referrerPolicy="no-referrer"
                                  className="w-7 h-7 rounded-full object-cover shrink-0 bg-[#120826]"
                                />
                                <span className="text-xs font-semibold text-white truncate">
                                  {renderUnicodeText(blockedUser.name)}
                                </span>
                              </div>
                              {onUnblockUser && (
                                <button
                                  type="button"
                                  disabled={unblockingUid === bUid}
                                  onClick={async () => {
                                    playSound('click');
                                    setUnblockingUid(bUid);
                                    try {
                                      await onUnblockUser(blockedUser);
                                    } finally {
                                      setUnblockingUid(null);
                                    }
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-[#2a1b45] hover:bg-[#372459] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50 shrink-0"
                                >
                                  {unblockingUid === bUid ? 'Unblocking...' : 'Unblock'}
                                </button>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>

                {/* 5. Mentions, DMs & Invites Card (#1e1235, radius 14px, @ 20px) */}
                <div className="bg-[#1e1235] rounded-[14px] border border-white/[0.06] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setExpandedPrivacyPanel((prev) =>
                        prev === 'mentions' ? null : 'mentions'
                      );
                    }}
                    className="w-full px-3.5 py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <AtSign className="w-[20px] h-[20px] text-[#c084fc] shrink-0" />
                      <div className="min-w-0">
                        <span className="text-[13px] font-bold text-white block leading-tight">
                          Mentions, Messages &amp; Invites
                        </span>
                        <span className="text-[11px] text-[#9b8ec0] block truncate mt-0.5 capitalize">
                          Mentions: {privacy.allowMentions || 'everyone'} · DMs:{' '}
                          {privacy.allowDirectMessages}
                        </span>
                      </div>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 text-[#8c7eb3] shrink-0 transition-transform ${
                        expandedPrivacyPanel === 'mentions' ? 'rotate-90' : ''
                      }`}
                    />
                  </button>

                  {expandedPrivacyPanel === 'mentions' && (
                    <div className="px-3.5 pb-3 pt-2 border-t border-white/[0.06] space-y-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#c5b9e6] mb-1.5">
                          Who Can @Mention You
                        </label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(['everyone', 'following', 'nobody'] as const).map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                playSound('click');
                                updatePrivacySetting((prev) => ({
                                  ...prev,
                                  allowMentions: opt,
                                }));
                              }}
                              className={`py-1.5 rounded-lg text-[11px] font-bold capitalize transition-colors border cursor-pointer ${
                                (privacy.allowMentions || 'everyone') === opt
                                  ? 'bg-[#2f80ed] border-[#60a5fa] text-white'
                                  : 'bg-[#120826] border-white/10 text-[#9b8ec0] hover:text-white'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-[#c5b9e6] mb-1.5">
                          Who Can Send Direct Messages
                        </label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(['everyone', 'following', 'nobody'] as const).map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                playSound('click');
                                updatePrivacySetting((prev) => ({
                                  ...prev,
                                  allowDirectMessages: opt,
                                }));
                              }}
                              className={`py-1.5 rounded-lg text-[11px] font-bold capitalize transition-colors border cursor-pointer ${
                                privacy.allowDirectMessages === opt
                                  ? 'bg-[#2f80ed] border-[#60a5fa] text-white'
                                  : 'bg-[#120826] border-white/10 text-[#9b8ec0] hover:text-white'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-[#c5b9e6] mb-1.5">
                          Who Can Send Room Invites
                        </label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(['everyone', 'following', 'nobody'] as const).map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                playSound('click');
                                updatePrivacySetting((prev) => ({
                                  ...prev,
                                  allowRoomInvites: opt,
                                }));
                              }}
                              className={`py-1.5 rounded-lg text-[11px] font-bold capitalize transition-colors border cursor-pointer ${
                                privacy.allowRoomInvites === opt
                                  ? 'bg-[#2f80ed] border-[#60a5fa] text-white'
                                  : 'bg-[#120826] border-white/10 text-[#9b8ec0] hover:text-white'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* 6. Personalized Ads Card (#1e1235, radius 14px, ads-badge 20px, grey OFF toggle) */}
                <div className="bg-[#1e1235] rounded-[14px] px-3.5 py-3 border border-white/[0.06] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <AdsBadgeIcon className="w-[20px] h-[20px] text-[#a599c8] shrink-0" />
                    <div className="min-w-0">
                      <span className="text-[13px] font-bold text-white block leading-tight">
                        Personalized Ads
                      </span>
                      <span className="text-[11px] text-[#9b8ec0] block truncate mt-0.5">
                        {privacy.personalizedAds
                          ? 'Tailored sponsor promotions enabled'
                          : 'Off · Personalized ad tracking disabled'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(privacy.personalizedAds)}
                    aria-label="Personalized Ads"
                    onClick={() => {
                      playSound('click');
                      updatePrivacySetting((prev) => ({
                        ...prev,
                        personalizedAds: !prev.personalizedAds,
                      }));
                    }}
                    className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0 flex items-center ${
                      privacy.personalizedAds ? 'bg-[#2f80ed]' : 'bg-[#4b4263]'
                    }`}
                  >
                    <motion.span
                      animate={{ x: privacy.personalizedAds ? 22 : 2 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                      className="w-5 h-5 rounded-full bg-white shadow-md block"
                    />
                  </button>
                </div>
              </div>
            )}

            {/* 4. GOOGLE ACCOUNT TAB */}
            {activeTab === 'account' && (
              <div className="space-y-4">
                {/* Verified Google Account Banner */}
                <div className="p-3 rounded-xl bg-purple-950/40 border border-purple-500/30 flex items-start gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-white">Verified Google Account</h5>
                    <p className="text-[10px] text-purple-300/80 leading-relaxed mt-0.5">
                      Your profile, ID, and coin wallet are linked directly to your Google account.
                    </p>
                  </div>
                </div>

                {!isGuest ? (
                  /* Logged In Google User Card */
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-950/50 via-purple-900/20 to-black/60 border border-purple-500/30 space-y-3.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center p-1 shadow">
                          <svg className="w-4 h-4" viewBox="0 0 24 24">
                            <path
                              fill="#4285F4"
                              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                            />
                            <path
                              fill="#34A853"
                              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                            />
                            <path
                              fill="#FBBC05"
                              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                            />
                            <path
                              fill="#EA4335"
                              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                            />
                          </svg>
                        </div>
                        <div>
                          <span className="text-xs font-bold text-white block">
                            Google Verified User
                          </span>
                          <span className="text-[10px] text-emerald-400 font-mono flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            Connected &amp; Active
                          </span>
                        </div>
                      </div>

                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-bold text-emerald-300">
                        Verified
                      </span>
                    </div>

                    {/* Account Details Box */}
                    <div className="bg-black/40 rounded-xl p-3 border border-white/5 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-purple-300/70">Google Email:</span>
                        <span className="font-mono font-bold text-purple-100">
                          {maskEmail(user.googleEmail || user.email)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-purple-300/70">Linked Nickname:</span>
                        <DisplayName
                          name={user.displayName || user.name}
                          className="text-white"
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-purple-300/70">Account Role:</span>
                        <span className="font-bold text-amber-300 capitalize inline-flex items-center">
                          {isAppOfficialUser(user) ? (
                            <OfficialBatchBadge compact />
                          ) : user.role === 'admin' ? (
                            <SmallAdminBadge compact />
                          ) : user.role === 'co-host' ? (
                            '🎙️ Co-Host'
                          ) : (
                            'Member'
                          )}
                        </span>
                      </div>
                    </div>

                    {/* Direct Logout Button */}
                    <button
                      type="button"
                      onClick={() => {
                        onLogout?.();
                      }}
                      className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 border border-rose-400/40 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-98 shadow-[0_0_12px_rgba(225,29,72,0.35)]"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                ) : (
                  /* Logged Out State - Login With Google */
                  <div className="p-5 rounded-2xl bg-purple-950/30 border border-purple-500/20 text-center space-y-4">
                    <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center mx-auto shadow-lg">
                      <svg className="w-7 h-7" viewBox="0 0 24 24">
                        <path
                          fill="#4285F4"
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                        />
                      </svg>
                    </div>

                    <div>
                      <h4 className="text-sm font-bold text-white">Sign In with Google</h4>
                      <p className="text-xs text-purple-300/70 mt-1 max-w-xs mx-auto">
                        Sign in to access VIP rooms, voice seats, and persistent coin wallet.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onLoginGoogle?.();
                      }}
                      className="w-full py-3 px-4 rounded-xl bg-white hover:bg-gray-100 text-gray-900 font-bold text-sm flex items-center justify-center gap-3 shadow-lg active:scale-98 transition-all cursor-pointer"
                    >
                      <svg className="w-5 h-5" viewBox="0 0 24 24">
                        <path
                          fill="#4285F4"
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                        />
                      </svg>
                      <span>Continue with Google</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sticky Slim Bottom Save Changes & Quick Icon Nav (Active on Edit Info Tab) */}
          {activeTab === 'edit' && (
            <div className="sticky bottom-0 z-20 shrink-0 bg-[#140a26]/95 backdrop-blur-md border-t border-[#3a2a60] px-4 pt-2 pb-2.5 space-y-1.5">
              <button
                type="button"
                onClick={handleSaveProfileInfo}
                className="w-full py-2 rounded-2xl bg-gradient-to-r from-[#ff5da2] to-purple-600 hover:brightness-110 text-white font-extrabold text-xs uppercase tracking-wider shadow-[0_0_16px_rgba(255,93,162,0.38)] active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center">
                  <Check className="w-3 h-3 text-white stroke-[3]" />
                </span>
                <span>SAVE CHANGES</span>
              </button>

              <div className="flex items-center justify-around pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setActiveTab('edit');
                  }}
                  className="p-2 rounded-xl text-[#ff5da2] bg-[#ff5da2]/15 cursor-pointer"
                  aria-label="Edit Info"
                  title="Edit Info"
                >
                  <UserIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setActiveTab('privacy');
                  }}
                  className="p-2 rounded-xl text-[#8a7aa8] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                  aria-label="Privacy"
                  title="Privacy"
                >
                  <Shield className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setActiveTab('account');
                  }}
                  className="p-2 rounded-xl text-[#8a7aa8] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                  aria-label="Google Account"
                  title="Google Account"
                >
                  <Lock className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Sticky Bottom Save + App Bottom Nav with Store Pink Active (Privacy Tab) */}
          {activeTab === 'privacy' && (
            <div className="sticky bottom-0 z-20 shrink-0 bg-[#120826]/95 backdrop-blur-md border-t border-[#261645] px-4 pt-2 pb-2 space-y-1.5">
              <button
                type="button"
                onClick={handleSavePrivacy}
                className="w-full py-2 rounded-[14px] bg-[#1e1235] hover:bg-[#271846] border border-white/10 text-white font-bold text-xs shadow-sm active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5 text-[#3b82f6]" />
                <span>Save Privacy Settings</span>
              </button>

              <div className="flex items-center justify-around pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    if (onNavigateAppPage) {
                      onNavigateAppPage('stage');
                    } else {
                      onClose();
                    }
                  }}
                  className="flex-1 py-1 flex flex-col items-center justify-center text-[#8a7aa8] hover:text-white transition-colors cursor-pointer"
                  aria-label="Rooms"
                >
                  <Radio className="w-5 h-5" />
                  <span className="text-[10px] mt-0.5 font-medium">Rooms</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    if (onNavigateAppPage) {
                      onNavigateAppPage('dms');
                    } else {
                      onClose();
                    }
                  }}
                  className="flex-1 py-1 flex flex-col items-center justify-center text-[#8a7aa8] hover:text-white transition-colors cursor-pointer"
                  aria-label="Messages"
                >
                  <MessageSquare className="w-5 h-5" />
                  <span className="text-[10px] mt-0.5 font-medium">Messages</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    if (onNavigateAppPage) {
                      onNavigateAppPage('store');
                    } else {
                      onClose();
                    }
                  }}
                  className="flex-1 py-1 flex flex-col items-center justify-center text-[#ff5da2] font-bold cursor-pointer"
                  aria-label="Store"
                >
                  <ShoppingBag className="w-5 h-5 drop-shadow-[0_0_8px_rgba(255,93,162,0.75)]" />
                  <span className="text-[10px] mt-0.5 font-bold">Store</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    if (onNavigateAppPage) {
                      onNavigateAppPage('profile');
                    } else {
                      onClose();
                    }
                  }}
                  className="flex-1 py-1 flex flex-col items-center justify-center text-[#8a7aa8] hover:text-white transition-colors cursor-pointer"
                  aria-label="Me"
                >
                  <UserIcon className="w-5 h-5" />
                  <span className="text-[10px] mt-0.5 font-medium">Me</span>
                </button>
              </div>
            </div>
          )}
        </motion.div>

        {/* Centered Simple 2-Step Crop Modal */}
        <SimpleDpCropModal
          isOpen={cropModalState.isOpen}
          mode={cropModalState.mode}
          imageSrc={cropModalState.imageSrc}
          user={user}
          onCancel={() =>
            setCropModalState((prev) => ({ ...prev, isOpen: false, imageSrc: null }))
          }
          onUploadSuccess={handleDpUploadSuccess}
        />
      </div>
    </AnimatePresence>
  );
};
