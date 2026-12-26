import React, { useRef, useState, useEffect } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  CircleHelp,
  Copy,
  Crop,
  Edit3,
  Image as ImageIcon,
  Menu,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { User } from '../types';
import {
  auth,
  compressImageFileBeforeUpload,
  removeUserDpFromStorage,
} from '../lib/firebase';
import { getUserDisplayId, isAppOfficialUser, renderUnicodeText } from '../lib/userUtils';
import { DisplayName } from './DisplayName';
import { OfficialBlueTick, OfficialGoldenFrameOverlay, UserRoleBadge } from './RoleBadges';
import { playSound } from '../lib/sounds';
import { SimpleDpCropModal } from './SimpleDpCropModal';

export interface ProfileAttachedDpHeaderProps {
  user: User;
  editable?: boolean;
  variant?: 'full' | 'card' | 'compact' | 'social';
  socialCompact?: boolean;
  showQuickActions?: boolean;
  leftSlot?: React.ReactNode;
  rightSlot?: React.ReactNode;
  besideAvatarSlot?: React.ReactNode;
  onBack?: () => void;
  onMenuClick?: () => void;
  onStarClick?: () => void;
  onEditProfile?: () => void;
  onCoinsClick?: () => void;
  onUpdateUser?: (updated: Partial<User>) => void;
  onNotify?: (message: string) => void;
}

const DP_HOWTO_STORAGE_KEY = 'nugget_dp_howto_seen_v1';

function readBlobAsDataUrl(blobOrFile: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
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
}

function formatCompactStat(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(value);
}

function buildUserHandle(user: User): string {
  const cleanUsername = (user.username ?? user.handle ?? '').replace(/^@+/, '');
  return `@${cleanUsername || 'user'}`;
}

export const ProfileAttachedDpHeader: React.FC<ProfileAttachedDpHeaderProps> = ({
  user,
  editable = false,
  variant = 'full',
  socialCompact = false,
  showQuickActions = false,
  leftSlot,
  rightSlot,
  besideAvatarSlot,
  onBack,
  onMenuClick,
  onStarClick,
  onEditProfile,
  onCoinsClick,
  onUpdateUser,
  onNotify,
}) => {
  const frontInputRef = useRef<HTMLInputElement>(null);
  const backInputRef = useRef<HTMLInputElement>(null);
  const backImgRef = useRef<HTMLImageElement>(null);
  const frontProbeImgRef = useRef<HTMLImageElement>(null);

  const isInstantLocalUrl = (url: string): boolean =>
    !url || url.startsWith('data:') || url.startsWith('blob:');

  const defaultInitialsAvatar = user.photoURL || '/default-avatar.png';

  const resolvedBackDp =
    user.backDP !== undefined
      ? user.backDP
      : user.coverPhoto !== undefined
        ? user.coverPhoto
        : '';

  const resolvedFrontDp = user.frontDP || user.avatar || defaultInitialsAvatar;

  const [localBackDp, setLocalBackDp] = useState<string>(resolvedBackDp);
  const [localFrontDp, setLocalFrontDp] = useState<string>(resolvedFrontDp);
  const [backLoadFailed, setBackLoadFailed] = useState<boolean>(false);
  const [isBackLoaded, setIsBackLoaded] = useState<boolean>(() =>
    isInstantLocalUrl(resolvedBackDp)
  );
  const [isFrontLoaded, setIsFrontLoaded] = useState<boolean>(() =>
    isInstantLocalUrl(resolvedFrontDp)
  );
  const [copiedId, setCopiedId] = useState<boolean>(false);
  const [localToast, setLocalToast] = useState<string | null>(null);

  const [showHowTo, setShowHowTo] = useState<boolean>(() => {
    if (!editable) return false;
    try {
      return window.localStorage.getItem(DP_HOWTO_STORAGE_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [manualHowToOpen, setManualHowToOpen] = useState<boolean>(false);
  const [cropState, setCropState] = useState<{
    isOpen: boolean;
    mode: 'back' | 'front';
    imageSrc: string | null;
  }>({
    isOpen: false,
    mode: 'back',
    imageSrc: null,
  });

  useEffect(() => {
    if (!editable) {
      setShowHowTo(false);
      setManualHowToOpen(false);
    }
  }, [editable]);

  useEffect(() => {
    if (!editable || !showHowTo || manualHowToOpen) return;
    const timer = window.setTimeout(() => {
      setShowHowTo(false);
      try {
        window.localStorage.setItem(DP_HOWTO_STORAGE_KEY, '1');
      } catch {
        // Ignore storage write errors in restricted browsing modes
      }
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [editable, showHowTo, manualHowToOpen]);

  const dismissHowTo = () => {
    setShowHowTo(false);
    setManualHowToOpen(false);
    try {
      window.localStorage.setItem(DP_HOWTO_STORAGE_KEY, '1');
    } catch {
      // Ignore storage write errors
    }
  };

  const toggleHowTo = (e: React.MouseEvent) => {
    e.stopPropagation();
    playSound('click');
    if (showHowTo) {
      dismissHowTo();
    } else {
      setManualHowToOpen(true);
      setShowHowTo(true);
    }
  };

  useEffect(() => {
    if (!cropState.isOpen) {
      setLocalBackDp(resolvedBackDp);
      setBackLoadFailed(false);
    }
  }, [resolvedBackDp, cropState.isOpen]);

  useEffect(() => {
    if (!cropState.isOpen) {
      setLocalFrontDp(resolvedFrontDp);
    }
  }, [resolvedFrontDp, cropState.isOpen]);

  // Track remote Back DP loading state for skeleton + blur-up reveal
  useEffect(() => {
    if (isInstantLocalUrl(localBackDp) || backLoadFailed) {
      setIsBackLoaded(true);
      return;
    }
    const imgEl = backImgRef.current;
    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
      setIsBackLoaded(true);
      return;
    }
    setIsBackLoaded(false);
    const fallbackTimer = window.setTimeout(() => {
      setIsBackLoaded(true);
    }, 6000);
    return () => window.clearTimeout(fallbackTimer);
  }, [localBackDp, backLoadFailed]);

  // Track remote Front DP loading state for skeleton + blur-up reveal
  useEffect(() => {
    if (isInstantLocalUrl(localFrontDp)) {
      setIsFrontLoaded(true);
      return;
    }
    const probeEl = frontProbeImgRef.current;
    if (probeEl && probeEl.complete && probeEl.naturalWidth > 0) {
      setIsFrontLoaded(true);
      return;
    }
    setIsFrontLoaded(false);
    const fallbackTimer = window.setTimeout(() => {
      setIsFrontLoaded(true);
    }, 6000);
    return () => window.clearTimeout(fallbackTimer);
  }, [localFrontDp]);

  const notify = (msg: string) => {
    if (onNotify) {
      onNotify(msg);
      return;
    }
    setLocalToast(msg);
    window.setTimeout(() => {
      setLocalToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const openPicker = (mode: 'front' | 'back') => {
    if (!editable) return;
    dismissHowTo();
    playSound('click');
    if (mode === 'back') {
      backInputRef.current?.click();
    } else {
      frontInputRef.current?.click();
    }
  };

  const handleFileSelected = async (
    e: React.ChangeEvent<HTMLInputElement>,
    mode: 'front' | 'back'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!auth.currentUser) {
      notify('Please sign in with Google before changing your DP.');
      return;
    }

    try {
      const compressed = await compressImageFileBeforeUpload(file, 1080);
      const dataUrl = await readBlobAsDataUrl(compressed);
      setCropState({
        isOpen: true,
        mode,
        imageSrc: dataUrl,
      });
    } catch {
      notify('Could not open selected image. Please try another photo.');
    }
  };

  const handleUploadSuccess = (downloadUrl: string, uploadedMode: 'back' | 'front') => {
    setCropState({ isOpen: false, mode: uploadedMode, imageSrc: null });
    playSound('win');

    if (uploadedMode === 'back') {
      setBackLoadFailed(false);
      setLocalBackDp(downloadUrl);
      onUpdateUser?.({ backDP: downloadUrl, coverPhoto: downloadUrl });
      notify('Back DP Updated!');
    } else {
      setLocalFrontDp(downloadUrl);
      onUpdateUser?.({ frontDP: downloadUrl, avatar: downloadUrl });
      notify('Front DP Updated!');
    }
  };

  const handleRemoveBackDp = () => {
    if (!editable) return;
    playSound('click');
    const targetUserId = auth.currentUser?.uid || user.uid || user.id;
    const prevUrl = localBackDp;
    setLocalBackDp('');
    onUpdateUser?.({ backDP: '', coverPhoto: '' });
    void removeUserDpFromStorage({
      userId: targetUserId,
      kind: 'back',
      currentUrl: prevUrl,
    });
    notify('Back DP removed');
  };

  const handleRemoveFrontDp = () => {
    if (!editable) return;
    playSound('click');
    const targetUserId = auth.currentUser?.uid || user.uid || user.id;
    const prevUrl = localFrontDp;
    setLocalFrontDp(defaultInitialsAvatar);
    onUpdateUser?.({ frontDP: '', avatar: defaultInitialsAvatar });
    void removeUserDpFromStorage({
      userId: targetUserId,
      kind: 'front',
      currentUrl: prevUrl,
    });
    notify('Front DP removed');
  };

  const previewUser: User = {
    ...user,
    frontDP: localFrontDp,
    avatar: localFrontDp,
    backDP: localBackDp,
    coverPhoto: localBackDp,
  };

  const handleString = buildUserHandle(user);
  const followersCount = user.followers?.length ?? 42;
  const followingCount = user.following?.length ?? 18;
  const hasValidBackImage = Boolean(localBackDp && !backLoadFailed);

  const handleCopyHandle = (e: React.MouseEvent) => {
    e.stopPropagation();
    void navigator.clipboard.writeText(handleString);
    playSound('click');
    setCopiedId(true);
    notify(`${handleString} copied`);
    window.setTimeout(() => setCopiedId(false), 2000);
  };

  // ============================================================================
  // FULL PROFILE SCREEN LAYOUT (Matches Social Cover + Left DP + Inline Stats)
  // ============================================================================
  if (variant === 'full') {
    return (
      <div className="w-full select-none relative bg-white text-slate-900">
        {/* Inline Toast Feedback */}
        {localToast && (
          <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[85] px-4 py-2 rounded-xl bg-slate-900/95 text-white text-xs font-semibold shadow-xl flex items-center gap-1.5 pointer-events-none whitespace-nowrap">
            <Check className="w-3.5 h-3.5 text-emerald-400" />
            <span>{localToast}</span>
          </div>
        )}

        {/* Hidden File Inputs for 1-Click Direct Crop */}
        {editable && (
          <>
            <input
              ref={backInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleFileSelected(e, 'back')}
              className="hidden"
            />
            <input
              ref={frontInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleFileSelected(e, 'front')}
              className="hidden"
            />
          </>
        )}

        {/* Full-Bleed Back DP Cover Banner */}
        <div
          onClick={() => {
            if (editable) openPicker('back');
          }}
          role={editable ? 'button' : undefined}
          tabIndex={editable ? 0 : undefined}
          onKeyDown={(e) => {
            if (editable && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              openPicker('back');
            }
          }}
          title={editable ? 'Click to crop & change Back DP (16:9)' : undefined}
          className={`relative h-56 sm:h-64 w-full overflow-hidden bg-gradient-to-br from-slate-200 via-indigo-100 to-amber-50 ${
            editable ? 'cursor-pointer group' : ''
          }`}
        >
          {hasValidBackImage ? (
            <>
              {/* Shimmering Skeleton while loading remote Back DP */}
              <div
                aria-hidden="true"
                className={`absolute inset-0 bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 motion-safe:animate-pulse flex items-center justify-center transition-opacity duration-500 pointer-events-none ${
                  isBackLoaded ? 'opacity-0' : 'opacity-100'
                }`}
              >
                <ImageIcon className="w-7 h-7 text-slate-400/60" />
              </div>

              <img
                ref={backImgRef}
                src={localBackDp}
                alt="Back DP Cover"
                referrerPolicy="no-referrer"
                onLoad={() => setIsBackLoaded(true)}
                onError={() => {
                  setBackLoadFailed(true);
                  setIsBackLoaded(true);
                }}
                className={`w-full h-full object-cover transition-all duration-500 ease-out motion-reduce:transition-none group-hover:scale-[1.01] ${
                  isBackLoaded
                    ? 'opacity-100 blur-0 scale-100'
                    : 'opacity-0 blur-md scale-105'
                }`}
              />
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 gap-1.5 bg-gradient-to-br from-slate-200 via-blue-50 to-amber-50">
              <ImageIcon className="w-7 h-7 text-slate-400" />
              {editable && (
                <span className="text-xs font-medium text-slate-600">
                  Tap to add Back DP (16:9)
                </span>
              )}
            </div>
          )}

          {/* Subtle Top Contrast Scrim so Top Icons Remain Legible on Bright Photos */}
          <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/40 via-black/15 to-transparent pointer-events-none" />

          {/* Top Overlay Controls (Back Arrow Left · Star Pill + Plus + Hamburger Menu Right) */}
          <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between z-10 pointer-events-none">
            <div className="pointer-events-auto flex items-center">
              {onBack && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    playSound('click');
                    onBack();
                  }}
                  aria-label="Go back"
                  className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-white drop-shadow hover:bg-black/20 active:scale-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <ArrowLeft className="w-6 h-6 stroke-[2.5]" />
                </button>
              )}
            </div>

            <div
              onClick={(e) => e.stopPropagation()}
              className="pointer-events-auto flex items-center gap-1.5"
            >
              {/* Star / Level Badge Capsule */}
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  onStarClick?.();
                }}
                aria-label={`Level ${user.level ?? 0}`}
                className="min-h-[44px] px-1 flex items-center cursor-pointer focus-visible:outline-none"
              >
                <span className="h-8 rounded-full bg-black/40 backdrop-blur-md pl-0.5 pr-3 flex items-center gap-1.5 shadow-sm border border-white/15">
                  <span className="w-7 h-7 rounded-full bg-white flex items-center justify-center shadow-sm">
                    <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                  </span>
                  <span className="text-sm font-bold text-amber-300 tabular-nums leading-none">
                    {user.level ?? 0}
                  </span>
                </span>
              </button>

              {/* White Circular Plus Button (Quick Back DP Upload & Crop) */}
              {editable && (
                <button
                  type="button"
                  onClick={() => openPicker('back')}
                  aria-label="Upload and crop Back DP"
                  title="Change Back DP (16:9)"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer focus-visible:outline-none"
                >
                  <span
                    className={`w-8 h-8 rounded-full bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-800 shadow-md flex items-center justify-center transition-transform active:scale-95 ${
                      showHowTo ? 'ring-2 ring-blue-400 motion-safe:animate-pulse' : ''
                    }`}
                  >
                    <Plus className="w-5 h-5 stroke-[2.5]" />
                  </span>
                </button>
              )}

              {/* Top-Right Menu Button (3 Horizontal Bars -> Opens Profile Settings) */}
              {onMenuClick ? (
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    onMenuClick();
                  }}
                  aria-label="Open profile menu and settings"
                  title="Settings"
                  className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-white drop-shadow hover:bg-black/20 active:scale-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <Menu className="w-7 h-7 stroke-[2.5]" />
                </button>
              ) : (
                rightSlot
              )}
            </div>
          </div>

          {/* Subtle Hover Crop Cue on Back DP Banner */}
          {editable && hasValidBackImage && (
            <div className="absolute bottom-2.5 right-3 z-10 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200 pointer-events-none flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/50 text-[11px] font-medium text-white backdrop-blur-sm">
              <Crop className="w-3 h-3 text-blue-300" />
              <span>Click to crop 16:9</span>
            </div>
          )}
        </div>

        {/* Attached White Profile Info Sheet */}
        <div className="px-4 pb-4 bg-white relative z-10 border-b border-slate-100">
          <div className="flex items-start gap-4">
            {/* Left-Aligned Overlapping Circular Front DP (70x70px + /frames/white_border_frame_512.png overlay) */}
            <div className="relative -mt-[35px] shrink-0">
              <div
                onClick={(e) => {
                  if (!editable) return;
                  e.stopPropagation();
                  openPicker('front');
                }}
                role={editable ? 'button' : undefined}
                tabIndex={editable ? 0 : undefined}
                onKeyDown={(e) => {
                  if (editable && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    e.stopPropagation();
                    openPicker('front');
                  }
                }}
                title={editable ? 'Click to crop & change Front DP (1:1)' : undefined}
                className={`relative w-[70px] h-[70px] rounded-full shadow-[0_0_8px_rgba(0,0,0,0.3)] transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  editable ? 'cursor-pointer group' : ''
                } ${
                  editable && showHowTo
                    ? 'ring-2 ring-blue-500 ring-offset-2 ring-offset-white motion-safe:animate-pulse'
                    : ''
                }`}
              >
                {/* Circular Skeleton Overlay while Remote Front DP Loads */}
                <div
                  aria-hidden="true"
                  className={`absolute inset-0 rounded-full bg-gradient-to-tr from-slate-200 via-slate-100 to-slate-200 motion-safe:animate-pulse pointer-events-none z-[5] transition-opacity duration-400 ${
                    isFrontLoaded ? 'opacity-0' : 'opacity-95'
                  }`}
                />

                <div className="relative w-full h-full rounded-full overflow-hidden">
                  <img
                    ref={frontProbeImgRef}
                    src={localFrontDp}
                    alt={user.displayName || 'User'}
                    referrerPolicy="no-referrer"
                    onLoad={() => setIsFrontLoaded(true)}
                    onError={() => {
                      if (localFrontDp !== defaultInitialsAvatar) {
                        setLocalFrontDp(defaultInitialsAvatar);
                      }
                      setIsFrontLoaded(true);
                    }}
                    className={`w-full h-full rounded-full object-cover transition-all duration-500 ease-out motion-reduce:transition-none ${
                      isFrontLoaded
                        ? 'opacity-100 blur-0 scale-100'
                        : 'opacity-45 blur-sm scale-95'
                    }`}
                  />
                </div>

                {/* Hover Crop Overlay on Front DP */}
                {editable && (
                  <div className="absolute inset-[2px] rounded-full bg-black/50 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200 flex flex-col items-center justify-center gap-0.5 pointer-events-none z-20">
                    <Crop className="w-3.5 h-3.5 text-white" />
                    <span className="text-[9px] font-semibold text-white">
                      Crop 1:1
                    </span>
                  </div>
                )}

                {/* Official Golden Frame + Blue Tick (Strictly APP_OFFICIAL only) */}
                {isAppOfficialUser(user) && <OfficialGoldenFrameOverlay />}
                {isAppOfficialUser(user) && !editable && (
                  <OfficialBlueTick
                    size="xl"
                    className="absolute bottom-[1px] right-[1px] z-30 pointer-events-none"
                  />
                )}

                {/* Blue Circular Camera Badge at Bottom-Right of Front DP */}
                {editable && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openPicker('front');
                    }}
                    aria-label="Change Front DP"
                    className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#4f75ff] hover:bg-[#3b62f0] text-white shadow-md border-[1.5px] border-white flex items-center justify-center transition-transform active:scale-95 cursor-pointer z-30"
                  >
                    {showHowTo && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-blue-400/50 motion-safe:animate-ping pointer-events-none"
                      />
                    )}
                    <Camera className="w-3 h-3 relative z-10" />
                  </button>
                )}
              </div>
            </div>

            {/* Right-Side @Handle + Copy Icon + 3 Inline Stat Columns */}
            <div className="flex-1 min-w-0 pt-2.5">
              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={handleCopyHandle}
                  title="Tap to copy handle"
                  className="inline-flex items-center gap-1.5 min-w-0 max-w-full text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md py-0.5"
                >
                  <span className="text-base sm:text-lg font-semibold text-slate-800 truncate tracking-tight">
                    {handleString}
                  </span>
                  {copiedId ? (
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <Copy className="w-4 h-4 text-slate-400 group-hover:text-slate-700 shrink-0 transition-colors" />
                  )}
                </button>

                {editable && (
                  <button
                    type="button"
                    onClick={toggleHowTo}
                    aria-label="How to crop and update DP"
                    aria-expanded={showHowTo}
                    title="How to crop & update DP"
                    className={`min-w-[32px] min-h-[32px] rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                      showHowTo
                        ? 'bg-blue-50 text-blue-600'
                        : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <CircleHelp className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* 3 Left-Aligned Stats Columns (Followers · Following · Coins) */}
              <div className="grid grid-cols-3 gap-2 mt-2.5">
                <div className="text-left">
                  <span className="block text-base sm:text-lg font-bold text-slate-900 tabular-nums leading-tight">
                    {formatCompactStat(followersCount)}
                  </span>
                  <span className="block text-xs text-slate-500 mt-0.5">
                    Followers
                  </span>
                </div>

                <div className="text-left">
                  <span className="block text-base sm:text-lg font-bold text-slate-900 tabular-nums leading-tight">
                    {formatCompactStat(followingCount)}
                  </span>
                  <span className="block text-xs text-slate-500 mt-0.5">
                    Following
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (!onCoinsClick) return;
                    playSound('click');
                    onCoinsClick();
                  }}
                  className={`text-left ${
                    onCoinsClick ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''
                  }`}
                >
                  <span className="block text-base sm:text-lg font-bold text-slate-900 tabular-nums leading-tight">
                    {formatCompactStat(user.coins ?? 0)}
                  </span>
                  <span className="block text-xs text-slate-500 mt-0.5">
                    Coins
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* How-To Tooltip Hint Callout Pointing Up to Left Front DP */}
          {editable && showHowTo && (
            <div
              role="status"
              aria-live="polite"
              onClick={(e) => e.stopPropagation()}
              className="relative mt-3 max-w-xs rounded-xl bg-slate-900 text-white px-3.5 py-2.5 shadow-lg z-20"
            >
              <div
                aria-hidden="true"
                className="absolute -top-1.5 left-[29px] w-3 h-3 rotate-45 bg-slate-900"
              />
              <div className="relative flex items-start gap-2.5">
                <Crop className="w-4 h-4 text-blue-400 shrink-0 mt-0.5 motion-safe:animate-bounce" />
                <div className="flex-1 min-w-0 text-left">
                  <p className="text-xs font-semibold text-white leading-snug">
                    Tap your DP or Back DP to crop &amp; update
                  </p>
                  <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                    <span>Front DP 1:1</span>
                    <span aria-hidden="true" className="mx-1.5 text-slate-500">
                      ·
                    </span>
                    <span>Back DP 16:9</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    playSound('click');
                    dismissHowTo();
                  }}
                  aria-label="Dismiss how-to hint"
                  className="min-w-[28px] min-h-[28px] -mr-1 -mt-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Left-Aligned Display Name, Bio & Unboxed Metadata Below DP */}
          <div className="mt-3.5 text-left overflow-visible">
            <div className="flex items-center gap-2 flex-wrap overflow-visible">
              <DisplayName
                as="h2"
                name={user.displayName}
                className="text-slate-900"
                style={{
                  fontSize: '22px',
                  overflow: 'visible',
                  whiteSpace: 'nowrap',
                  paddingTop: '10px',
                  paddingBottom: '10px',
                }}
              />
              <UserRoleBadge user={user} compact />
              {onEditProfile && (
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    onEditProfile();
                  }}
                  aria-label="Edit profile name and bio"
                  title="Edit Profile"
                  className="min-w-[32px] min-h-[32px] rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {user.bio && (
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                {renderUnicodeText(user.bio)}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 mt-1.5">
              <span>🇮🇳 India</span>
              <span aria-hidden="true">·</span>
              <span>{user.language || 'Hindi (हिन्दी)'}</span>
              <span aria-hidden="true">·</span>
              <span>
                {user.gender === 'female'
                  ? 'Female'
                  : user.gender === 'male'
                    ? 'Male'
                    : 'Secret'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{user.age || 26} yrs</span>
            </div>
          </div>
        </div>

        {/* Simple Crop Modal (16:9 for Back DP, 1:1 for Front DP) */}
        <SimpleDpCropModal
          isOpen={cropState.isOpen}
          mode={cropState.mode}
          imageSrc={cropState.imageSrc}
          user={user}
          onCancel={() =>
            setCropState((prev) => ({ ...prev, isOpen: false, imageSrc: null }))
          }
          onUploadSuccess={handleUploadSuccess}
        />
      </div>
    );
  }

  // ============================================================================
  // CARD & COMPACT MODAL VARIANTS (Settings DP Tab & Room UserProfileModal)
  // ============================================================================
  const isSocialDark = variant === 'social';
  const bannerHeightClass =
    variant === 'compact'
      ? 'h-32 w-full'
      : isSocialDark
        ? 'h-[180px] w-full'
        : 'aspect-video w-full';

  const avatarOverlapClass = isSocialDark
    ? '-mt-[45px]'
    : '-mt-[35px]';

  return (
    <div className="w-full select-none relative">
      {/* Inline Toast Feedback when standalone */}
      {localToast && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[85] px-4 py-2 rounded-xl bg-emerald-600/95 border border-emerald-300/40 text-white text-xs font-bold shadow-2xl flex items-center gap-1.5 pointer-events-none whitespace-nowrap">
          <Check className="w-3.5 h-3.5" />
          <span>{localToast}</span>
        </div>
      )}

      {/* Hidden File Inputs for 1-Click Direct Crop */}
      {editable && (
        <>
          <input
            ref={backInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => void handleFileSelected(e, 'back')}
            className="hidden"
          />
          <input
            ref={frontInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => void handleFileSelected(e, 'front')}
            className="hidden"
          />
        </>
      )}

      {/* Attached Back DP Banner */}
      <div
        onClick={() => {
          if (editable) openPicker('back');
        }}
        role={editable ? 'button' : undefined}
        tabIndex={editable ? 0 : undefined}
        onKeyDown={(e) => {
          if (editable && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            openPicker('back');
          }
        }}
        title={editable ? 'Click to crop & change Back DP' : undefined}
        className={`relative ${bannerHeightClass} overflow-hidden ${
          isSocialDark
            ? 'bg-gradient-to-br from-[#2a091d] via-[#12040d] to-black border-b border-white/10'
            : 'bg-gradient-to-br from-[#2b124c] via-[#190933] to-[#0e041f]'
        } ${
          variant === 'card' ? 'rounded-t-2xl border-b border-purple-500/20' : ''
        } ${editable ? 'cursor-pointer group' : ''}`}
      >
        {hasValidBackImage ? (
          <>
            <div
              aria-hidden="true"
              className={`absolute inset-0 bg-gradient-to-r from-zinc-900 via-zinc-800 to-zinc-900 motion-safe:animate-pulse flex items-center justify-center transition-opacity duration-500 pointer-events-none ${
                isBackLoaded ? 'opacity-0' : 'opacity-100'
              }`}
            >
              <ImageIcon className="w-6 h-6 text-white/30" />
            </div>

            <img
              ref={backImgRef}
              src={localBackDp}
              alt="Back DP Banner"
              referrerPolicy="no-referrer"
              onLoad={() => setIsBackLoaded(true)}
              onError={() => {
                setBackLoadFailed(true);
                setIsBackLoaded(true);
              }}
              className={`w-full h-full object-cover transition-all duration-500 ease-out motion-reduce:transition-none group-hover:scale-[1.01] ${
                isBackLoaded
                  ? 'opacity-100 blur-0 scale-100'
                  : 'opacity-0 blur-md scale-105'
              }`}
            />
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center pb-5 text-white/55 gap-1">
            <ImageIcon className="w-6 h-6 text-pink-400/60" />
            {editable && (
              <span className="text-[11px] font-medium text-zinc-300/80">
                Tap to add Back DP (16:9)
              </span>
            )}
          </div>
        )}

        <div
          className={`absolute inset-0 pointer-events-none ${
            isSocialDark
              ? 'bg-gradient-to-b from-black/50 via-transparent to-black/20'
              : 'bg-gradient-to-t from-[#0d041a]/85 via-black/20 to-black/35'
          }`}
        />

        <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-10 pointer-events-none">
          <div
            onClick={(e) => e.stopPropagation()}
            className="pointer-events-auto flex items-center gap-1.5"
          >
            {leftSlot}
            {editable && !isSocialDark && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openPicker('back');
                  }}
                  className={`min-h-[40px] px-3 py-1.5 rounded-xl bg-black/65 hover:bg-black/85 text-white border backdrop-blur-md text-xs font-semibold flex items-center gap-1.5 shadow-lg transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400 ${
                    showHowTo
                      ? 'border-pink-400/70 ring-2 ring-pink-400/40 motion-safe:animate-pulse'
                      : 'border-white/20'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5 text-pink-400" />
                  <span>Back DP</span>
                </button>

                <button
                  type="button"
                  onClick={toggleHowTo}
                  aria-label="How to crop and update DP"
                  aria-expanded={showHowTo}
                  title="How to crop & update DP"
                  className={`min-w-[40px] min-h-[40px] rounded-xl backdrop-blur-md border flex items-center justify-center shadow-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400 ${
                    showHowTo
                      ? 'bg-pink-600/80 border-pink-300/60 text-white'
                      : 'bg-black/60 hover:bg-black/80 border-white/20 text-purple-200 hover:text-white'
                  }`}
                >
                  <CircleHelp className="w-4 h-4" />
                </button>
              </>
            )}
          </div>

          {rightSlot && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="pointer-events-auto flex items-center"
            >
              {rightSlot}
            </div>
          )}
        </div>

        {editable && hasValidBackImage && (
          <div className="absolute bottom-2.5 right-3 z-10 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200 pointer-events-none flex items-center gap-1 text-[11px] font-medium text-white/90 drop-shadow">
            <Crop className="w-3 h-3 text-pink-300" />
            <span>Click to crop 16:9</span>
          </div>
        )}
      </div>

      {/* Attached Overlapping Front DP Circle */}
      {isSocialDark ? (
        <div className="max-w-2xl mx-auto w-full relative z-10">
          <div className="flex items-start gap-3.5 pr-4">
            <div className={`relative ${avatarOverlapClass} ml-4 shrink-0`}>
              <div
                onClick={(e) => {
                  if (!editable) return;
                  e.stopPropagation();
                  openPicker('front');
                }}
                role={editable ? 'button' : undefined}
                tabIndex={editable ? 0 : undefined}
                onKeyDown={(e) => {
                  if (editable && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    e.stopPropagation();
                    openPicker('front');
                  }
                }}
                title={editable ? 'Click to crop & change Front DP' : undefined}
                className={`relative w-[90px] h-[90px] rounded-full shadow-[0_4px_18px_rgba(0,0,0,0.8)] transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 ${
                  editable ? 'cursor-pointer group' : ''
                }`}
              >
                <div
                  aria-hidden="true"
                  className={`absolute inset-0 rounded-full bg-gradient-to-tr from-[#240e42] via-[#451f78] to-[#240e42] motion-safe:animate-pulse pointer-events-none z-[5] transition-opacity duration-400 ${
                    isFrontLoaded ? 'opacity-0' : 'opacity-95'
                  }`}
                />

                <div className="relative w-full h-full rounded-full overflow-hidden bg-zinc-900">
                  <img
                    ref={frontProbeImgRef}
                    src={localFrontDp}
                    alt={user.displayName || 'User'}
                    referrerPolicy="no-referrer"
                    onLoad={() => setIsFrontLoaded(true)}
                    onError={() => {
                      if (localFrontDp !== defaultInitialsAvatar) {
                        setLocalFrontDp(defaultInitialsAvatar);
                      }
                      setIsFrontLoaded(true);
                    }}
                    className={`w-full h-full rounded-full object-cover transition-all duration-500 ease-out motion-reduce:transition-none ${
                      isFrontLoaded
                        ? 'opacity-100 blur-0 scale-100'
                        : 'opacity-45 blur-sm scale-95'
                    }`}
                  />
                </div>

                {editable && (
                  <div className="absolute inset-[2px] rounded-full bg-black/60 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200 flex flex-col items-center justify-center gap-0.5 pointer-events-none z-20">
                    <Crop className="w-3.5 h-3.5 text-pink-300" />
                    <span className="text-[9px] font-semibold text-white tracking-wide">
                      Crop 1:1
                    </span>
                  </div>
                )}

                {isAppOfficialUser(user) && <OfficialGoldenFrameOverlay />}
                {isAppOfficialUser(user) && !editable && (
                  <OfficialBlueTick
                    size="xl"
                    className="absolute bottom-[2px] right-[2px] z-30 pointer-events-none"
                  />
                )}

                {editable && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openPicker('front');
                    }}
                    aria-label="Change Front DP"
                    className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-[#c21875] hover:bg-[#d61f84] text-white shadow-lg border-2 border-white flex items-center justify-center transition-transform active:scale-95 cursor-pointer z-30"
                  >
                    <Camera className="w-3.5 h-3.5 relative z-10" />
                  </button>
                )}
              </div>
            </div>

            {besideAvatarSlot && (
              <div className="flex-1 min-w-0 pt-2.5 overflow-visible">{besideAvatarSlot}</div>
            )}
          </div>
        </div>
      ) : (
      <div className={`relative ${avatarOverlapClass} z-10 flex flex-col items-center`}>
        <div
          onClick={(e) => {
            if (!editable) return;
            e.stopPropagation();
            openPicker('front');
          }}
          role={editable ? 'button' : undefined}
          tabIndex={editable ? 0 : undefined}
          onKeyDown={(e) => {
            if (editable && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              e.stopPropagation();
              openPicker('front');
            }
          }}
          title={editable ? 'Click to crop & change Front DP' : undefined}
          className={`relative w-[70px] h-[70px] rounded-full shadow-[0_0_12px_rgba(0,0,0,0.65)] transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 ${
            editable ? 'cursor-pointer group' : ''
          } ${
            editable && showHowTo
              ? 'ring-2 ring-pink-500/75 ring-offset-2 ring-offset-black motion-safe:animate-pulse'
              : ''
          }`}
        >
          <div
            aria-hidden="true"
            className={`absolute inset-0 rounded-full bg-gradient-to-tr from-[#240e42] via-[#451f78] to-[#240e42] motion-safe:animate-pulse pointer-events-none z-[5] transition-opacity duration-400 ${
              isFrontLoaded ? 'opacity-0' : 'opacity-95'
            }`}
          />

          <div className="relative w-full h-full rounded-full overflow-hidden">
            <img
              ref={frontProbeImgRef}
              src={localFrontDp}
              alt={user.displayName || 'User'}
              referrerPolicy="no-referrer"
              onLoad={() => setIsFrontLoaded(true)}
              onError={() => {
                if (localFrontDp !== defaultInitialsAvatar) {
                  setLocalFrontDp(defaultInitialsAvatar);
                }
                setIsFrontLoaded(true);
              }}
              className={`w-full h-full rounded-full object-cover transition-all duration-500 ease-out motion-reduce:transition-none ${
                isFrontLoaded
                  ? 'opacity-100 blur-0 scale-100'
                  : 'opacity-45 blur-sm scale-95'
              }`}
            />
          </div>

          {editable && (
            <div className="absolute inset-[2px] rounded-full bg-black/60 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200 flex flex-col items-center justify-center gap-0.5 pointer-events-none z-20">
              <Crop className="w-3.5 h-3.5 text-pink-300" />
              <span className="text-[9px] font-semibold text-white tracking-wide">
                Crop 1:1
              </span>
            </div>
          )}

          {isAppOfficialUser(user) && <OfficialGoldenFrameOverlay />}
          {isAppOfficialUser(user) && !editable && (
            <OfficialBlueTick
              size="xl"
              className="absolute bottom-[1px] right-[1px] z-30 pointer-events-none"
            />
          )}

          {editable && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openPicker('front');
              }}
              aria-label="Change Front DP"
              className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#4f75ff] hover:bg-[#3b62f0] text-white shadow-md border-[1.5px] border-white flex items-center justify-center transition-transform active:scale-95 cursor-pointer z-30"
            >
              {showHowTo && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-blue-400/50 motion-safe:animate-ping pointer-events-none"
                />
              )}
              <Camera className="w-3 h-3 relative z-10" />
            </button>
          )}
        </div>

        {editable && showHowTo && (
          <div
            role="status"
            aria-live="polite"
            onClick={(e) => e.stopPropagation()}
            className="relative mt-2.5 mx-4 max-w-[290px] rounded-xl bg-[#1b0c33]/95 border border-purple-400/35 px-3.5 py-2.5 shadow-xl backdrop-blur-md z-20"
          >
            <div
              aria-hidden="true"
              className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rotate-45 bg-[#1b0c33] border-l border-t border-purple-400/35"
            />

            <div className="relative flex items-start gap-2.5">
              <Crop className="w-4 h-4 text-pink-300 shrink-0 mt-0.5 motion-safe:animate-bounce" />
              <div className="flex-1 min-w-0 text-left">
                <p className="text-xs font-semibold text-white leading-snug">
                  Tap your DP or Back DP to crop &amp; update
                </p>
                <p className="text-[11px] text-purple-200/80 mt-0.5 leading-snug">
                  <span>Front DP 1:1</span>
                  <span aria-hidden="true" className="mx-1.5 text-purple-400/70">
                    ·
                  </span>
                  <span>Back DP 16:9</span>
                </p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playSound('click');
                  dismissHowTo();
                }}
                aria-label="Dismiss how-to hint"
                className="min-w-[28px] min-h-[28px] -mr-1 -mt-1 rounded-lg text-purple-300/75 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {editable && showQuickActions && (
          <div className="w-full px-4 pt-3 pb-4 flex flex-col items-center gap-3">
            <p className="text-xs text-purple-200/80 text-center">
              Tap directly on <span className="text-white font-semibold">Back DP</span> or{' '}
              <span className="text-white font-semibold">Front DP</span> above to crop &amp; update
            </p>

            <div className="grid grid-cols-2 gap-2.5 w-full">
              <button
                type="button"
                onClick={() => openPicker('front')}
                className="min-h-[44px] px-3 rounded-xl bg-purple-600/35 hover:bg-purple-600/50 border border-purple-400/40 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Camera className="w-3.5 h-3.5 text-pink-300" />
                <span>Change Front DP</span>
              </button>

              <button
                type="button"
                onClick={() => openPicker('back')}
                className="min-h-[44px] px-3 rounded-xl bg-purple-600/35 hover:bg-purple-600/50 border border-purple-400/40 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ImageIcon className="w-3.5 h-3.5 text-purple-300" />
                <span>Change Back DP</span>
              </button>
            </div>

            {(Boolean(localBackDp) || Boolean(user.frontDP)) && (
              <div className="flex items-center justify-center gap-4 pt-0.5">
                {Boolean(user.frontDP) && (
                  <button
                    type="button"
                    onClick={handleRemoveFrontDp}
                    className="min-h-[36px] px-2.5 text-xs text-rose-300/85 hover:text-rose-200 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Front DP</span>
                  </button>
                )}
                {Boolean(localBackDp) && (
                  <button
                    type="button"
                    onClick={handleRemoveBackDp}
                    className="min-h-[36px] px-2.5 text-xs text-rose-300/85 hover:text-rose-200 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Back DP</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
      )}

      <SimpleDpCropModal
        isOpen={cropState.isOpen}
        mode={cropState.mode}
        imageSrc={cropState.imageSrc}
        user={user}
        onCancel={() =>
          setCropState((prev) => ({ ...prev, isOpen: false, imageSrc: null }))
        }
        onUploadSuccess={handleUploadSuccess}
      />
    </div>
  );
};
