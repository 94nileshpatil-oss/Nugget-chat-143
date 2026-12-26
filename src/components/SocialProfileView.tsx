import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  Check,
  Copy,
  Gift,
  Grid,
  LayoutList,
  MessageSquare,
  MoreVertical,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { User } from '../types';
import {
  auth,
  subscribeToUserFollowersInFirestore,
  subscribeToUserFollowingInFirestore,
} from '../lib/firebase';
import { ProfileAttachedDpHeader } from './ProfileAttachedDpHeader';
import { UserRoleBadge } from './RoleBadges';
import { UserPostsSection } from './UserPostsSection';
import { getUserDisplayId, renderUnicodeText } from '../lib/userUtils';
import { DisplayName } from './DisplayName';
import { playSound } from '../lib/sounds';

interface SocialProfileViewProps {
  currentUser: User;
  profileUser: User;
  authUid: string | null;
  isOwnProfile: boolean;
  isFollowing?: boolean;
  isDmBlocked?: boolean;
  followingUsersList?: User[];
  layout?: 'page' | 'modal';
  onBack?: () => void;
  onCloseModal?: () => void;
  onOpenSettings?: (tab?: 'edit' | 'dp' | 'privacy' | 'account') => void;
  onOpenWallet?: () => void;
  onOpenMessages?: () => void;
  onLogout?: () => void;
  onSendDM?: (targetUser: User) => void;
  onToggleFollow?: (targetUserId: string) => void;
  onToggleDmBlock?: (
    targetUser: User,
    currentlyBlocked: boolean
  ) => void | Promise<void>;
  onOpenGiftMenu?: () => void;
  onSelectUser?: (targetUser: User) => void;
  onUpdateUser?: (updated: Partial<User>) => void;
  onNotify?: (message: string) => void;
}

function formatCompactCount(count: number): string {
  if (count >= 1_000_000) {
    return `${(count / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (count >= 1_000) {
    return `${(count / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(Math.max(0, count));
}

function buildHandle(user: User): string {
  const cleanUsername = (user.username ?? user.handle ?? '').replace(/^@+/, '');
  return `@${cleanUsername || 'user'}`;
}

export const SocialProfileView: React.FC<SocialProfileViewProps> = ({
  currentUser,
  profileUser,
  authUid,
  isOwnProfile,
  isFollowing = false,
  isDmBlocked = false,
  followingUsersList = [],
  layout = 'page',
  onBack,
  onCloseModal,
  onOpenSettings,
  onOpenMessages,
  onSendDM,
  onToggleFollow,
  onToggleDmBlock,
  onOpenGiftMenu,
  onSelectUser,
  onUpdateUser,
  onNotify,
}) => {
  const isModal = layout === 'modal';
  const targetUid = isOwnProfile
    ? auth.currentUser?.uid || authUid || profileUser.uid || profileUser.id
    : profileUser.uid || profileUser.id;

  const [postsCount, setPostsCount] = useState<number>(0);
  const [profileContentTab, setProfileContentTab] = useState<'posts' | 'grid'>(
    'posts'
  );
  const postsTabAnchorRef = useRef<HTMLDivElement>(null);
  const followingUsersListRef = useRef<User[]>(followingUsersList);
  followingUsersListRef.current = followingUsersList;
  const followingUsersKey = followingUsersList.map((u) => u.uid || u.id).join('|');
  const [followers, setFollowers] = useState<User[]>([]);
  const [liveFollowing, setLiveFollowing] = useState<User[]>(followingUsersList);
  const [activePeopleTab, setActivePeopleTab] = useState<'followers' | 'following'>(
    'followers'
  );
  const [failedAvatarIds, setFailedAvatarIds] = useState<Record<string, boolean>>({});
  const [copiedHandle, setCopiedHandle] = useState<boolean>(false);
  const [localToast, setLocalToast] = useState<string | null>(null);
  const [showProfileMoreMenu, setShowProfileMoreMenu] = useState<boolean>(false);
  const [isBlockBusy, setIsBlockBusy] = useState<boolean>(false);

  const emitToast = (msg: string) => {
    if (onNotify) {
      onNotify(msg);
      return;
    }
    setLocalToast(msg);
    window.setTimeout(() => {
      setLocalToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  useEffect(() => {
    setActivePeopleTab('followers');
    setShowProfileMoreMenu(false);
  }, [targetUid]);

  // Live stream of real Followers from /users/{targetUid}/followers
  useEffect(() => {
    if (!targetUid || !auth.currentUser) {
      setFollowers([]);
      return;
    }
    const unsub = subscribeToUserFollowersInFirestore(targetUid, (list) => {
      setFollowers(list);
    });
    return () => {
      unsub();
    };
  }, [targetUid]);

  // Live stream of Following when viewing own profile
  useEffect(() => {
    if (!isOwnProfile) {
      setLiveFollowing([]);
      return;
    }
    const ownerUid = auth.currentUser?.uid || authUid || '';
    if (!ownerUid || !auth.currentUser) {
      setLiveFollowing(followingUsersListRef.current);
      return;
    }
    const unsub = subscribeToUserFollowingInFirestore(ownerUid, (list) => {
      setLiveFollowing(list);
    });
    return () => {
      unsub();
    };
  }, [isOwnProfile, authUid, followingUsersKey]);

  const followersCount = followers.length;
  const followingCount = isOwnProfile
    ? Math.max(liveFollowing.length, profileUser.following?.length || 0)
    : profileUser.following?.length || 0;

  const handleText = buildHandle(profileUser);
  const displayNameText = profileUser.displayName || '';
  const displayId = getUserDisplayId(profileUser);

  const handleShareProfile = async () => {
    playSound('click');
    const shareTitle = `${displayNameText} (${handleText}) on Nugget Chat`;
    const shareUrl = window.location.origin;
    const shareText = `Check out ${displayNameText} (${handleText} · ID ${displayId}) on Nugget Chat!`;

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or share blocked in iframe; fall back to clipboard copy
      }
    }

    try {
      await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
      emitToast('Profile link copied');
    } catch {
      emitToast(`${handleText} · ID ${displayId}`);
    }
  };

  const handleCopyUserHandle = () => {
    playSound('click');
    void navigator.clipboard.writeText(handleText);
    setCopiedHandle(true);
    emitToast(`${handleText} copied`);
    window.setTimeout(() => setCopiedHandle(false), 2000);
  };

  const displayedPeople =
    activePeopleTab === 'following' && isOwnProfile ? liveFollowing : followers;

  return (
    <div className="w-full bg-black text-white select-none relative">
      {localToast && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[90] px-4 py-2 rounded-full bg-zinc-900 border border-[#c21875]/60 text-white text-xs font-semibold shadow-2xl flex items-center gap-1.5 pointer-events-none whitespace-nowrap">
          <Check className="w-3.5 h-3.5 text-[#e11d84]" />
          <span>{localToast}</span>
        </div>
      )}

      {/* Top Cover + Left-Aligned Overlapping Circular Avatar (Preserves 1-Click Front/Back DP Crop) */}
      <ProfileAttachedDpHeader
        user={profileUser}
        editable={Boolean(isOwnProfile && onUpdateUser)}
        variant="social"
        socialCompact={isModal}
        onUpdateUser={onUpdateUser}
        onNotify={onNotify}
        besideAvatarSlot={
          <div className="flex flex-col items-start text-left w-full overflow-visible">
            <button
              type="button"
              onClick={handleCopyUserHandle}
              className="inline-flex items-center gap-1.5 text-white hover:text-zinc-200 transition-colors cursor-pointer max-w-full"
              style={{
                fontSize: '19px',
                fontWeight: 600,
                lineHeight: '1.4',
                letterSpacing: '0',
              }}
            >
              <span>{profileUser.username ? `@${profileUser.username.replace(/^@+/, '')}` : handleText}</span>
              {copiedHandle ? (
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              )}
            </button>

            {/* 3 Columns Row: Followers · Following · Posts */}
            <div className="grid grid-cols-3 gap-2 mt-2.5 w-full text-center">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setActivePeopleTab('followers');
                }}
                className="py-0.5 cursor-pointer focus-visible:outline-none text-left"
              >
                <span
                  className="block font-bold text-white tabular-nums leading-tight"
                  style={{ fontSize: '16px' }}
                >
                  {formatCompactCount(followersCount)}
                </span>
                <span
                  className={`block mt-0.5 leading-tight transition-colors ${
                    activePeopleTab === 'followers' ? 'text-zinc-300' : 'text-zinc-400'
                  }`}
                  style={{ fontSize: '13px' }}
                >
                  Followers
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!isOwnProfile) return;
                  playSound('click');
                  setActivePeopleTab('following');
                }}
                className={`py-0.5 focus-visible:outline-none text-left ${
                  isOwnProfile ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                <span
                  className="block font-bold text-white tabular-nums leading-tight"
                  style={{ fontSize: '16px' }}
                >
                  {formatCompactCount(followingCount)}
                </span>
                <span
                  className={`block mt-0.5 leading-tight transition-colors ${
                    activePeopleTab === 'following' && isOwnProfile
                      ? 'text-zinc-300'
                      : 'text-zinc-400'
                  }`}
                  style={{ fontSize: '13px' }}
                >
                  Following
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setProfileContentTab('posts');
                  postsTabAnchorRef.current?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                  });
                }}
                className="py-0.5 cursor-pointer focus-visible:outline-none text-left"
              >
                <span
                  className="block font-bold text-white tabular-nums leading-tight"
                  style={{ fontSize: '16px' }}
                >
                  {formatCompactCount(postsCount)}
                </span>
                <span
                  className={`block mt-0.5 leading-tight transition-colors ${
                    profileContentTab === 'posts' ? 'text-zinc-300' : 'text-zinc-400'
                  }`}
                  style={{ fontSize: '13px' }}
                >
                  Posts
                </span>
              </button>
            </div>
          </div>
        }
        leftSlot={
          !isModal && onBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="min-w-[44px] min-h-[44px] -ml-1 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/15 backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : undefined
        }
        rightSlot={
          isModal && onCloseModal ? (
            <div className="flex items-center gap-1.5 relative">
              {!isOwnProfile && onOpenGiftMenu && (
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    onCloseModal();
                    onOpenGiftMenu();
                  }}
                  aria-label="Send gift"
                  title="Send Gift"
                  className="min-w-[40px] min-h-[40px] rounded-full bg-[#c21875]/85 hover:bg-[#d61f84] text-white border border-pink-300/30 backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Gift className="w-4 h-4" />
                </button>
              )}
              {!isOwnProfile && onToggleDmBlock && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setShowProfileMoreMenu((prev) => !prev);
                    }}
                    aria-label="Profile options"
                    title="More options"
                    className="min-w-[40px] min-h-[40px] rounded-full bg-black/65 hover:bg-black/85 text-zinc-200 border border-white/15 backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>

                  {showProfileMoreMenu && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setShowProfileMoreMenu(false)}
                      />
                      <div className="absolute right-0 top-full mt-1.5 z-50 w-44 rounded-2xl bg-[#140826] border border-purple-500/40 shadow-2xl overflow-hidden py-1">
                        <button
                          type="button"
                          disabled={isBlockBusy}
                          onClick={async () => {
                            if (isBlockBusy) return;
                            playSound('click');
                            setIsBlockBusy(true);
                            try {
                              await onToggleDmBlock(profileUser, Boolean(isDmBlocked));
                              setShowProfileMoreMenu(false);
                            } finally {
                              setIsBlockBusy(false);
                            }
                          }}
                          className={`w-full px-3.5 py-2.5 text-left text-xs font-bold flex items-center gap-2.5 transition-colors cursor-pointer disabled:opacity-50 ${
                            isDmBlocked
                              ? 'text-emerald-300 hover:bg-emerald-500/15'
                              : 'text-rose-300 hover:bg-rose-500/15'
                          }`}
                        >
                          {isDmBlocked ? (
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
                      </div>
                    </>
                  )}
                </div>
              )}
              <button
                type="button"
                onClick={onCloseModal}
                aria-label="Close profile"
                className="min-w-[40px] min-h-[40px] rounded-full bg-black/65 hover:bg-black/85 text-zinc-200 border border-white/15 backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : undefined
        }
      />

      {/* Display Name, Bio, Badges, Actions, Followers & Posts */}
      <div className="max-w-2xl mx-auto w-full">
        {/* 4. Display Name (Fancy Name) - Below photo row, full width, left aligned */}
        <div
          className="text-left"
          style={{
            marginLeft: '16px',
            marginRight: '16px',
            marginTop: '12px',
            overflow: 'visible',
          }}
        >
          <DisplayName
            as="h2"
            name={profileUser.displayName}
            className="text-white text-left"
            style={{
              fontSize: '18px',
              overflow: 'visible',
              whiteSpace: 'nowrap',
              paddingTop: '8px',
              paddingBottom: '4px',
            }}
          />
        </div>

        {/* 5. Bio text - Below display name, left aligned */}
        {profileUser.bio && (
          <div
            className="text-left"
            style={{
              marginLeft: '16px',
              marginRight: '16px',
              marginTop: '2px',
              overflow: 'visible',
            }}
          >
            <p
              className="fancy-name text-zinc-300 text-left"
              style={{
                fontSize: '15px',
                lineHeight: '1.7',
                fontWeight: 400,
                overflow: 'visible',
                whiteSpace: 'pre-wrap',
                paddingTop: 0,
                paddingBottom: 0,
              }}
            >
              {renderUnicodeText(profileUser.bio)}
            </p>
          </div>
        )}

        {/* 6a. Badges row below bio */}
        <div
          className="flex flex-wrap items-center gap-2 text-left"
          style={{
            marginLeft: '16px',
            marginRight: '16px',
            marginTop: '8px',
          }}
        >
          <UserRoleBadge user={profileUser} compact />
          <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-zinc-200 tabular-nums">
            Lv.{profileUser.level || 1}
          </span>
          {!isOwnProfile && isDmBlocked && (
            <span className="px-1.5 py-0.5 rounded-md bg-rose-500/20 border border-rose-400/40 text-[9px] font-bold text-rose-300 shrink-0">
              Blocked
            </span>
          )}
        </div>

        {/* 6b. Actions Row: [ Message Icon ]  [ Magenta Edit Profile / Follow Pill ]  [ Share Icon ] */}
        <div className="flex items-center justify-center gap-7 sm:gap-10 px-6 py-3.5">
          {/* Left: Magenta Message / Chat Outline Button */}
          <button
            type="button"
            onClick={() => {
              playSound('click');
              if (!isOwnProfile && onSendDM) {
                onCloseModal?.();
                onSendDM(profileUser);
              } else if (onOpenMessages) {
                onCloseModal?.();
                onOpenMessages();
              }
            }}
            aria-label={isOwnProfile ? 'Open messages' : `Message ${displayNameText}`}
            className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[#c21875]/15 flex items-center justify-center text-[#c81e78] hover:text-[#e11d84] active:scale-95 transition-all cursor-pointer"
          >
            <MessageSquare className="w-6 h-6 stroke-[2]" />
          </button>

          {/* Center: Wide Solid Magenta Pill Button */}
          {!isOwnProfile ? (
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onToggleFollow?.(profileUser.uid || profileUser.id);
              }}
              className={`min-h-[44px] min-w-[164px] px-9 rounded-full text-sm font-semibold flex items-center justify-center transition-all active:scale-[0.98] whitespace-nowrap cursor-pointer ${
                isFollowing
                  ? 'bg-zinc-900 border border-[#c81e78]/70 text-pink-200 hover:bg-zinc-800'
                  : 'bg-[#c21875] hover:bg-[#d61f84] text-white shadow-[0_4px_20px_rgba(194,24,117,0.4)]'
              }`}
            >
              <span>{isFollowing ? 'Following' : 'Follow'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onCloseModal?.();
                onOpenSettings?.('edit');
              }}
              className="min-h-[44px] min-w-[164px] px-9 rounded-full bg-[#c21875] hover:bg-[#d61f84] text-white text-sm font-semibold flex items-center justify-center shadow-[0_4px_20px_rgba(194,24,117,0.4)] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
            >
              <span>Edit Profile</span>
            </button>
          )}

          {/* Right: Magenta Share Network Icon Button */}
          <button
            type="button"
            onClick={() => void handleShareProfile()}
            aria-label="Share profile"
            className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[#c21875]/15 flex items-center justify-center text-[#c81e78] hover:text-[#e11d84] active:scale-95 transition-all cursor-pointer"
          >
            <Share2 className="w-6 h-6 stroke-[2]" />
          </button>
        </div>

        {/* Hairline Horizontal Divider */}
        <div className="border-t border-white/20 mx-3" />

        {/* Followers (or Following) Horizontal Circular Avatar Strip */}
        <div className="px-4 py-3.5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-base font-bold text-white tracking-tight">
              {activePeopleTab === 'following' && isOwnProfile
                ? 'Following'
                : 'Followers'}
            </h2>
            {isOwnProfile && activePeopleTab === 'following' && (
              <button
                type="button"
                onClick={() => setActivePeopleTab('followers')}
                className="text-xs text-[#e11d84] hover:text-pink-300 font-medium cursor-pointer"
              >
                Show Followers
              </button>
            )}
          </div>

          {displayedPeople.length === 0 ? (
            <p className="text-xs text-zinc-500 py-2">
              {activePeopleTab === 'following' && isOwnProfile
                ? 'Users you follow will appear here.'
                : 'Followers will appear here once someone follows this profile.'}
            </p>
          ) : (
            <div className="flex items-start gap-4 overflow-x-auto pb-1">
              {displayedPeople.map((person) => {
                const personKey = person.uid || person.id;
                const fallbackAvatar = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                  person.name || 'User'
                )}`;
                const avatarSrc = failedAvatarIds[personKey]
                  ? fallbackAvatar
                  : person.frontDP || person.avatar || fallbackAvatar;

                return (
                  <button
                    key={personKey}
                    type="button"
                    onClick={() => {
                      if (!onSelectUser) return;
                      playSound('click');
                      onSelectUser(person);
                    }}
                    className="flex flex-col items-center shrink-0 w-16 group cursor-pointer focus-visible:outline-none"
                  >
                    <div className="w-14 h-14 rounded-full overflow-hidden bg-zinc-900 ring-1 ring-white/15 group-hover:ring-[#e11d84] transition-all">
                      <img
                        src={avatarSrc}
                        alt={person.displayName}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedAvatarIds((prev) => ({
                            ...prev,
                            [personKey]: true,
                          }))
                        }
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <DisplayName
                      name={person.displayName}
                      className="mt-1.5 text-xs text-zinc-200 group-hover:text-white w-full text-center"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Profile Content Tabs: Posts Feed | Photo Grid */}
        <div
          ref={postsTabAnchorRef}
          className="border-t border-b border-white/15 mx-3 flex items-center"
        >
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setProfileContentTab('posts');
            }}
            className={`flex-1 min-h-[44px] flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
              profileContentTab === 'posts'
                ? 'border-[#e11d84] text-white'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <LayoutList className="w-4 h-4" />
            <span>Posts</span>
            <span className="text-xs text-zinc-400 tabular-nums">
              ({formatCompactCount(postsCount)})
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('click');
              setProfileContentTab('grid');
            }}
            className={`flex-1 min-h-[44px] flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
              profileContentTab === 'grid'
                ? 'border-[#e11d84] text-white'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Grid className="w-4 h-4" />
            <span>Grid</span>
          </button>
        </div>

        {/* Posts Feed Tab & 3-Column Grid (with Like Button, Heart Burst & Comments) */}
        <UserPostsSection
          currentUser={currentUser}
          profileUser={profileUser}
          authUid={authUid}
          isOwnProfile={isOwnProfile}
          theme="social-dark"
          viewMode={profileContentTab === 'posts' ? 'feed' : 'grid'}
          compactModal={isModal}
          onPostsCountChange={setPostsCount}
          onSelectUser={onSelectUser}
          onNotify={onNotify}
        />
      </div>
    </div>
  );
};
