import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Camera,
  Heart,
  ImagePlus,
  Loader2,
  MessageCircle,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { User, UserPost } from '../types';
import {
  auth,
  createUserPostInFirestore,
  deleteUserPostInFirestore,
  subscribeToUserPostsInFirestore,
  toggleLikeUserPostInFirestore,
} from '../lib/firebase';
import { AvatarWithFrame } from './AvatarWithFrame';
import { PostCommentsSection } from './PostCommentsSection';
import { renderUnicodeText } from '../lib/userUtils';
import { DisplayName } from './DisplayName';
import { playSound } from '../lib/sounds';

interface UserPostsSectionProps {
  currentUser: User;
  profileUser: User;
  authUid: string | null;
  isOwnProfile: boolean;
  theme?: 'light' | 'dark' | 'social-dark';
  viewMode?: 'feed' | 'grid';
  compactModal?: boolean;
  onPostsCountChange?: (count: number) => void;
  onSelectUser?: (targetUser: User) => void;
  onNotify?: (message: string) => void;
}

interface HeartBurstParticle {
  id: string;
  dx: number;
  dy: number;
  rotate: number;
  scale: number;
  delay: number;
}

const HEART_BURST_PARTICLES: readonly HeartBurstParticle[] = [
  { id: 'nw', dx: -34, dy: -36, rotate: -22, scale: 0.72, delay: 0.03 },
  { id: 'ne', dx: 36, dy: -32, rotate: 24, scale: 0.78, delay: 0.05 },
  { id: 'w', dx: -44, dy: -4, rotate: -30, scale: 0.62, delay: 0.07 },
  { id: 'e', dx: 44, dy: -6, rotate: 28, scale: 0.65, delay: 0.06 },
  { id: 'sw', dx: -26, dy: 28, rotate: -16, scale: 0.58, delay: 0.09 },
  { id: 'se', dx: 28, dy: 26, rotate: 18, scale: 0.6, delay: 0.08 },
];

const PostHeartBurstOverlay: React.FC<{
  burstToken?: number;
  size?: 'card' | 'modal';
}> = ({ burstToken, size = 'card' }) => {
  const isModal = size === 'modal';
  const distanceMultiplier = isModal ? 1.45 : 1;

  return (
    <AnimatePresence>
      {burstToken ? (
        <motion.div
          key={`heart-burst-${burstToken}`}
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-hidden"
        >
          {/* Radial Micro-Hearts */}
          {HEART_BURST_PARTICLES.map((particle) => (
            <motion.span
              key={`particle-${burstToken}-${particle.id}`}
              initial={{ opacity: 0, scale: 0.2, x: 0, y: 0, rotate: 0 }}
              animate={{
                opacity: [0, 0.95, 0],
                scale: [0.2, particle.scale, particle.scale * 0.55],
                x: [0, particle.dx * distanceMultiplier],
                y: [0, particle.dy * distanceMultiplier - 10],
                rotate: [0, particle.rotate],
              }}
              transition={{
                duration: 0.66,
                delay: particle.delay,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="absolute flex items-center justify-center"
            >
              <Heart
                className={
                  isModal
                    ? 'w-5 h-5 fill-pink-400 text-pink-400 drop-shadow-md'
                    : 'w-3.5 h-3.5 fill-pink-400 text-pink-400 drop-shadow'
                }
              />
            </motion.span>
          ))}

          {/* Center Popping Heart */}
          <motion.span
            initial={{ opacity: 0, scale: 0.25, rotate: -14, y: 8 }}
            animate={{
              opacity: [0, 1, 1, 0],
              scale: [0.25, 1.26, 0.98, 1.12],
              rotate: [-14, 8, -3, 0],
              y: [8, 0, -4, -18],
            }}
            transition={{
              duration: 0.72,
              times: [0, 0.28, 0.58, 1],
              ease: [0.16, 1, 0.3, 1],
            }}
            className="relative flex items-center justify-center"
          >
            <Heart
              className={
                isModal
                  ? 'w-20 h-20 fill-rose-500 text-rose-500 drop-shadow-[0_8px_20px_rgba(244,63,94,0.65)]'
                  : 'w-12 h-12 fill-rose-500 text-rose-500 drop-shadow-[0_6px_16px_rgba(244,63,94,0.65)]'
              }
            />
          </motion.span>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};

function formatRelativeTime(createdAtMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - createdAtMs) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  const date = new Date(createdAtMs);
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export const UserPostsSection: React.FC<UserPostsSectionProps> = ({
  currentUser,
  profileUser,
  authUid,
  isOwnProfile,
  theme = 'social-dark',
  viewMode = 'grid',
  compactModal = false,
  onPostsCountChange,
  onSelectUser,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const burstSequenceRef = useRef<number>(0);
  const burstTimersRef = useRef<Record<string, number>>({});
  const onPostsCountChangeRef = useRef(onPostsCountChange);
  onPostsCountChangeRef.current = onPostsCountChange;

  const targetAuthorUid = isOwnProfile
    ? auth.currentUser?.uid || authUid || profileUser.uid || profileUser.id
    : profileUser.uid || profileUser.id;

  const activeViewerUid = auth.currentUser?.uid || authUid || '';

  const [posts, setPosts] = useState<UserPost[]>([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState<boolean>(true);
  const [failedImageIds, setFailedImageIds] = useState<Record<string, boolean>>({});
  const [likingPostIds, setLikingPostIds] = useState<Record<string, boolean>>({});
  const [heartBurstsByPostId, setHeartBurstsByPostId] = useState<
    Record<string, number>
  >({});
  const [commentCountsByPostId, setCommentCountsByPostId] = useState<
    Record<string, number>
  >({});
  const [collapsedCommentsByPostId, setCollapsedCommentsByPostId] = useState<
    Record<string, boolean>
  >({});
  const [confirmFeedDeleteId, setConfirmFeedDeleteId] = useState<string | null>(
    null
  );

  const handleCommentCountChange = useCallback(
    (postId: string, count: number) => {
      setCommentCountsByPostId((prev) =>
        prev[postId] === count ? prev : { ...prev, [postId]: count }
      );
    },
    []
  );

  // Upload composer state
  const [showComposerModal, setShowComposerModal] = useState<boolean>(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [captionInput, setCaptionInput] = useState<string>('');
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [composerError, setComposerError] = useState<string>('');

  // Selected post lightbox state
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const activePost = activePostId
    ? posts.find((p) => p.id === activePostId) || null
    : null;

  useEffect(() => {
    onPostsCountChangeRef.current?.(posts.length);
  }, [posts.length]);

  const triggerHeartBurst = useCallback((postId: string) => {
    burstSequenceRef.current += 1;
    const token = burstSequenceRef.current;

    if (burstTimersRef.current[postId]) {
      window.clearTimeout(burstTimersRef.current[postId]);
    }

    setHeartBurstsByPostId((prev) => ({
      ...prev,
      [postId]: token,
    }));

    burstTimersRef.current[postId] = window.setTimeout(() => {
      setHeartBurstsByPostId((prev) => {
        if (prev[postId] !== token) return prev;
        const next = { ...prev };
        delete next[postId];
        return next;
      });
      delete burstTimersRef.current[postId];
    }, 800);
  }, []);

  useEffect(() => {
    return () => {
      for (const timerId of Object.values(burstTimersRef.current)) {
        window.clearTimeout(timerId);
      }
      burstTimersRef.current = {};
    };
  }, []);

  useEffect(() => {
    setIsLoadingPosts(true);
    if (!targetAuthorUid || !auth.currentUser) {
      setPosts([]);
      setIsLoadingPosts(false);
      return;
    }

    const unsubscribe = subscribeToUserPostsInFirestore(
      targetAuthorUid,
      (livePosts) => {
        setPosts(livePosts);
      },
      () => {
        setIsLoadingPosts(false);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [targetAuthorUid, activeViewerUid]);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const isPostLikedByViewer = useCallback(
    (post: UserPost): boolean => {
      if (!activeViewerUid) return false;
      return Array.isArray(post.likes) && post.likes.includes(activeViewerUid);
    },
    [activeViewerUid]
  );

  const getPostLikesCount = useCallback((post: UserPost): number => {
    if (Array.isArray(post.likes) && post.likes.length > 0) {
      return post.likes.length;
    }
    return Math.max(0, post.likesCount || 0);
  }, []);

  const resetComposer = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl('');
    setCaptionInput('');
    setComposerError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleOpenComposer = () => {
    playSound('click');
    setComposerError('');
    setShowComposerModal(true);
  };

  const handleCloseComposer = () => {
    if (isUploading) return;
    resetComposer();
    setShowComposerModal(false);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setComposerError('Please select a valid photo file (JPG, PNG, or WebP).');
      return;
    }
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setComposerError('');
  };

  const handlePublishPost = async () => {
    if (isUploading) return;
    if (!selectedFile && !captionInput.trim()) {
      setComposerError('Please choose a photo or write a caption first.');
      return;
    }
    if (!auth.currentUser) {
      setComposerError('Please sign in with Google to upload your post.');
      return;
    }

    setIsUploading(true);
    setComposerError('');

    try {
      const created = await createUserPostInFirestore({
        authorUser: currentUser,
        authUid: auth.currentUser.uid,
        imageFile: selectedFile,
        caption: captionInput,
      });

      setPosts((prev) => {
        if (prev.some((p) => p.id === created.id)) return prev;
        return [created, ...prev];
      });
      playSound('click');
      resetComposer();
      setShowComposerModal(false);
      onNotify?.('Post uploaded to your profile');
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : 'Could not upload post.';
      setComposerError(
        rawMsg.startsWith('{')
          ? 'Could not upload post right now. Please try again.'
          : rawMsg
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleToggleLike = async (
    post: UserPost,
    e?: React.MouseEvent,
    options?: { likeOnly?: boolean }
  ) => {
    e?.stopPropagation();
    const viewerUid = auth.currentUser?.uid || activeViewerUid;
    if (!viewerUid || !auth.currentUser) {
      onNotify?.('Please sign in to like posts.');
      return;
    }

    const prevLikes = Array.isArray(post.likes) ? post.likes : [];
    const prevLikesCount = post.likesCount;
    const prevLiked = prevLikes.includes(viewerUid);

    if (options?.likeOnly && prevLiked) {
      playSound('click');
      triggerHeartBurst(post.id);
      return;
    }

    if (likingPostIds[post.id]) return;

    playSound('click');
    const optimisticLiked = !prevLiked;
    const optimisticLikes = optimisticLiked
      ? [...prevLikes, viewerUid]
      : prevLikes.filter((uid) => uid !== viewerUid);
    const optimisticCount = optimisticLikes.length;

    if (optimisticLiked) {
      triggerHeartBurst(post.id);
    }

    setLikingPostIds((prev) => ({ ...prev, [post.id]: true }));
    setPosts((prev) =>
      prev.map((item) =>
        item.id === post.id
          ? { ...item, likes: optimisticLikes, likesCount: optimisticCount }
          : item
      )
    );

    try {
      const res = await toggleLikeUserPostInFirestore({
        postId: post.id,
        likerUid: viewerUid,
      });
      setPosts((prev) =>
        prev.map((item) =>
          item.id === post.id
            ? {
                ...item,
                likes: res.likes,
                likesCount: res.likesCount,
              }
            : item
        )
      );
    } catch {
      setPosts((prev) =>
        prev.map((item) =>
          item.id === post.id
            ? {
                ...item,
                likes: prevLikes,
                likesCount: prevLikesCount,
              }
            : item
        )
      );
      onNotify?.('Could not update like right now.');
    } finally {
      setLikingPostIds((prev) => ({ ...prev, [post.id]: false }));
    }
  };

  const handleDeletePost = async (post: UserPost) => {
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      await deleteUserPostInFirestore({
        postId: post.id,
        imageUrl: post.imageUrl,
      });
      setPosts((prev) => prev.filter((item) => item.id !== post.id));
      setConfirmDeleteId(null);
      setActivePostId(null);
      playSound('click');
      onNotify?.('Post deleted');
    } catch {
      onNotify?.('Could not delete post. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  const isSocialDark = theme === 'social-dark';
  const isDark = theme === 'dark' || isSocialDark;

  return (
    <section
      className={
        isSocialDark
          ? 'w-full pt-3.5 pb-4'
          : isDark
            ? 'w-full mt-3 pt-3 border-t border-purple-500/25'
            : 'px-4 pt-4 pb-4 relative z-10 max-w-4xl mx-auto w-full'
      }
    >
      {/* Header Row */}
      <div
        className={`flex items-center justify-between gap-3 ${
          isSocialDark ? 'px-4 mb-3' : 'mb-3'
        }`}
      >
        <div className="flex items-baseline gap-2 min-w-0">
          <h2
            className={
              isSocialDark
                ? 'text-base font-bold text-white tracking-tight'
                : isDark
                  ? 'text-xs font-bold text-white tracking-tight'
                  : 'text-base font-bold text-slate-900 tracking-tight'
            }
          >
            Posts
          </h2>
          {!isSocialDark && (
            <span
              className={
                isDark
                  ? 'text-[11px] text-purple-300/80 tabular-nums'
                  : 'text-xs text-slate-500 tabular-nums'
              }
            >
              <span aria-hidden="true">· </span>
              {posts.length} {posts.length === 1 ? 'post' : 'posts'}
            </span>
          )}
        </div>

        {isOwnProfile && (
          <button
            type="button"
            onClick={handleOpenComposer}
            className={
              isSocialDark
                ? 'min-h-[44px] px-4 py-2 rounded-full bg-[#c21875] hover:bg-[#d61f84] text-white font-semibold text-xs flex items-center gap-1.5 shadow-[0_4px_14px_rgba(194,24,117,0.35)] active:scale-[0.98] transition-transform whitespace-nowrap shrink-0 cursor-pointer'
                : isDark
                  ? 'min-h-[44px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm active:scale-[0.98] transition-transform whitespace-nowrap shrink-0 cursor-pointer'
                  : 'min-h-[44px] px-4 py-2 rounded-xl bg-[#4f75ff] hover:bg-[#3b62f0] text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm active:scale-[0.98] transition-transform whitespace-nowrap shrink-0 cursor-pointer'
            }
          >
            <Plus className="w-4 h-4" />
            <span>Upload Post</span>
          </button>
        )}
      </div>

      {/* Content Area */}
      {isLoadingPosts ? (
        <div
          className={
            isSocialDark
              ? 'grid grid-cols-3 gap-1 px-1'
              : isDark
                ? 'grid grid-cols-3 gap-2'
                : 'grid grid-cols-2 sm:grid-cols-3 gap-3'
          }
        >
          {['skeleton-1', 'skeleton-2', 'skeleton-3'].map((skKey) => (
            <div
              key={skKey}
              className={
                isSocialDark
                  ? 'aspect-square bg-zinc-900 animate-pulse'
                  : isDark
                    ? 'aspect-square rounded-xl bg-white/5 border border-purple-500/15 animate-pulse'
                    : 'aspect-square rounded-2xl bg-slate-200/70 animate-pulse'
              }
            />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div
          className={
            isSocialDark
              ? 'mx-4 rounded-2xl bg-zinc-950 border border-white/10 px-4 py-6 text-center'
              : isDark
                ? 'rounded-2xl bg-black/35 border border-purple-500/20 px-4 py-5 text-center'
                : 'rounded-2xl bg-white border border-slate-200/90 p-7 text-center shadow-sm'
          }
        >
          <div
            className={
              isSocialDark
                ? 'w-11 h-11 rounded-full bg-[#c21875]/15 border border-[#c21875]/35 flex items-center justify-center mx-auto mb-2.5'
                : isDark
                  ? 'w-10 h-10 rounded-2xl bg-purple-500/15 border border-purple-400/25 flex items-center justify-center mx-auto mb-2.5'
                  : 'w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200/70 flex items-center justify-center mx-auto mb-3'
            }
          >
            <Camera
              className={
                isSocialDark
                  ? 'w-5 h-5 text-[#e11d84]'
                  : isDark
                    ? 'w-5 h-5 text-purple-300'
                    : 'w-5 h-5 text-[#4f75ff]'
              }
            />
          </div>

          <p
            className={
              isDark
                ? 'text-xs font-semibold text-white'
                : 'text-sm font-bold text-slate-900'
            }
          >
            {isOwnProfile ? 'Share your first post' : 'No posts yet'}
          </p>
          <p
            className={
              isSocialDark
                ? 'text-xs text-zinc-400 mt-1 max-w-xs mx-auto'
                : isDark
                  ? 'text-[11px] text-purple-300/70 mt-1'
                  : 'text-xs text-slate-500 mt-1 max-w-xs mx-auto'
            }
          >
            {isOwnProfile
              ? 'Upload photos and moments to showcase on your profile.'
              : 'This user has not uploaded any posts yet.'}
          </p>

          {isOwnProfile && !compactModal && (
            <button
              type="button"
              onClick={handleOpenComposer}
              className={
                isSocialDark
                  ? 'mt-4 min-h-[44px] px-5 py-2.5 rounded-full bg-[#c21875] hover:bg-[#d61f84] text-white font-semibold text-xs inline-flex items-center gap-2 shadow-[0_4px_14px_rgba(194,24,117,0.35)] active:scale-[0.98] transition-transform whitespace-nowrap cursor-pointer'
                  : 'mt-4 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#4f75ff] hover:bg-[#3b62f0] text-white font-semibold text-xs inline-flex items-center gap-2 shadow-sm active:scale-[0.98] transition-transform whitespace-nowrap cursor-pointer'
              }
            >
              <ImagePlus className="w-4 h-4" />
              <span>Upload Photo Post</span>
            </button>
          )}
        </div>
      ) : viewMode === 'feed' ? (
        <div
          className={`space-y-4 ${
            isSocialDark ? 'px-3 sm:px-4' : ''
          }`}
        >
          {posts.map((post) => {
            const hasImage = Boolean(post.imageUrl && !failedImageIds[post.id]);
            const isLiked = isPostLikedByViewer(post);
            const postLikesCount = getPostLikesCount(post);
            const burstToken = heartBurstsByPostId[post.id];
            const commentsCount = commentCountsByPostId[post.id] ?? 0;
            const isCommentsExpanded = !collapsedCommentsByPostId[post.id];
            const canDeletePost = Boolean(
              isOwnProfile ||
                (activeViewerUid && post.authorUid === activeViewerUid)
            );

            return (
              <article
                key={post.id}
                className="rounded-2xl bg-zinc-950 border border-white/12 overflow-hidden shadow-lg"
              >
                {/* Feed Post Header */}
                <div className="px-4 py-3 flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AvatarWithFrame user={post.authorUser} size="sm" />
                    <div className="overflow-visible">
                      <DisplayName
                        as="p"
                        name={post.authorUser.displayName}
                        className="text-sm text-white"
                      />
                      <p className="text-[11px] text-zinc-400">
                        {formatRelativeTime(post.createdAtMs)}
                      </p>
                    </div>
                  </div>

                  {canDeletePost && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      {confirmFeedDeleteId === post.id ? (
                        <>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmFeedDeleteId(null)}
                            className="min-h-[34px] px-2.5 rounded-full bg-zinc-900 border border-white/15 text-xs font-medium text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => {
                              setConfirmFeedDeleteId(null);
                              void handleDeletePost(post);
                            }}
                            className="min-h-[34px] px-3 rounded-full bg-rose-600 hover:bg-rose-700 text-xs font-semibold text-white flex items-center gap-1 cursor-pointer"
                          >
                            {isDeleting ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                            <span>Delete</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmFeedDeleteId(post.id)}
                          aria-label="Delete post"
                          className="min-w-[36px] min-h-[36px] rounded-full hover:bg-white/10 text-zinc-400 hover:text-rose-400 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Feed Post Media + Double-Tap Like Heart Burst */}
                {hasImage && (
                  <div
                    onDoubleClick={(e) =>
                      void handleToggleLike(post, e, { likeOnly: true })
                    }
                    className="relative bg-black flex items-center justify-center overflow-hidden select-none cursor-pointer"
                  >
                    <PostHeartBurstOverlay
                      burstToken={burstToken}
                      size="modal"
                    />
                    <img
                      src={post.imageUrl}
                      alt={post.caption || `${profileUser.displayName} post`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImageIds((prev) => ({
                          ...prev,
                          [post.id]: true,
                        }))
                      }
                      className="w-full max-h-[460px] object-contain"
                    />
                  </div>
                )}

                {/* Caption (or Text-Only Post Body with Heart Burst) */}
                {post.caption && (
                  <div
                    onDoubleClick={
                      !hasImage
                        ? (e) =>
                            void handleToggleLike(post, e, { likeOnly: true })
                        : undefined
                    }
                    className={`relative px-4 ${
                      hasImage
                        ? 'pt-3 pb-2'
                        : 'py-5 bg-gradient-to-br from-zinc-900 via-[#1f0716] to-black'
                    }`}
                  >
                    {!hasImage && (
                      <PostHeartBurstOverlay
                        burstToken={burstToken}
                        size="card"
                      />
                    )}
                    <p className="text-sm text-zinc-100 whitespace-pre-wrap leading-relaxed select-text">
                      {renderUnicodeText(post.caption)}
                    </p>
                  </div>
                )}

                {/* Feed Action Bar: Like Button + Comment Toggle */}
                <div className="px-4 py-2.5 border-t border-white/10 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={(e) => void handleToggleLike(post, e)}
                    disabled={Boolean(likingPostIds[post.id])}
                    aria-pressed={isLiked}
                    className={`min-h-[40px] px-3.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      isLiked
                        ? 'bg-[#c21875]/20 border-[#e11d84]/50 text-pink-300'
                        : 'bg-zinc-900 border-white/12 text-zinc-200 hover:bg-zinc-800'
                    }`}
                  >
                    <motion.span
                      key={
                        isLiked
                          ? `feed-liked-${burstToken || 1}`
                          : 'feed-unliked'
                      }
                      initial={isLiked ? { scale: 0.72 } : false}
                      animate={{ scale: 1 }}
                      transition={{
                        type: 'spring',
                        stiffness: 520,
                        damping: 18,
                      }}
                      className="inline-flex items-center justify-center"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isLiked
                            ? 'fill-[#e11d84] text-[#e11d84]'
                            : 'text-zinc-300'
                        }`}
                      />
                    </motion.span>
                    <span className="tabular-nums">
                      {postLikesCount}{' '}
                      {postLikesCount === 1 ? 'Like' : 'Likes'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setCollapsedCommentsByPostId((prev) => ({
                        ...prev,
                        [post.id]: !prev[post.id],
                      }));
                    }}
                    aria-expanded={isCommentsExpanded}
                    className={`min-h-[40px] px-3.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      isCommentsExpanded
                        ? 'bg-zinc-800 border-white/20 text-white'
                        : 'bg-zinc-900 border-white/12 text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    <MessageCircle className="w-4 h-4 text-[#e11d84]" />
                    <span className="tabular-nums">
                      {commentsCount}{' '}
                      {commentsCount === 1 ? 'Comment' : 'Comments'}
                    </span>
                  </button>
                </div>

                {/* Real-Time Comment Section for Each Post */}
                <PostCommentsSection
                  post={post}
                  currentUser={currentUser}
                  authUid={authUid}
                  isExpanded={isCommentsExpanded}
                  onCountChange={handleCommentCountChange}
                  onSelectUser={onSelectUser}
                  onNotify={onNotify}
                />
              </article>
            );
          })}
        </div>
      ) : (
        <div
          className={
            isSocialDark
              ? `grid grid-cols-3 gap-1 px-1 ${
                  compactModal ? 'max-h-56 overflow-y-auto' : ''
                }`
              : isDark
                ? 'grid grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-0.5'
                : 'grid grid-cols-2 sm:grid-cols-3 gap-3'
          }
        >
          {posts.map((post) => {
            const hasImage = Boolean(post.imageUrl && !failedImageIds[post.id]);
            const isLiked = isPostLikedByViewer(post);
            const postLikesCount = getPostLikesCount(post);
            const burstToken = heartBurstsByPostId[post.id];

            return (
              <div
                key={post.id}
                onClick={() => {
                  playSound('click');
                  setConfirmDeleteId(null);
                  setActivePostId(post.id);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setConfirmDeleteId(null);
                    setActivePostId(post.id);
                  }
                }}
                className={
                  isSocialDark
                    ? 'group relative aspect-square overflow-hidden bg-zinc-950 cursor-pointer select-none'
                    : isDark
                      ? 'group relative aspect-square rounded-xl overflow-hidden bg-[#1b0b30] border border-purple-500/25 cursor-pointer select-none'
                      : 'group relative aspect-square rounded-2xl overflow-hidden bg-white border border-slate-200/90 shadow-sm cursor-pointer select-none'
                }
              >
                {hasImage ? (
                  <img
                    src={post.imageUrl}
                    alt={post.caption || `${profileUser.displayName} post`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImageIds((prev) => ({ ...prev, [post.id]: true }))
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    className={
                      isSocialDark
                        ? 'w-full h-full p-2.5 flex items-center justify-center text-center bg-gradient-to-br from-zinc-900 via-[#1f0716] to-black'
                        : isDark
                          ? 'w-full h-full p-2.5 flex items-center justify-center text-center bg-gradient-to-br from-[#281147] to-[#130624]'
                          : 'w-full h-full p-4 flex items-center justify-center text-center bg-gradient-to-br from-slate-100 to-blue-50/70'
                    }
                  >
                    <p
                      className={
                        isDark
                          ? 'text-[11px] font-medium text-zinc-100 line-clamp-4'
                          : 'text-xs font-medium text-slate-800 line-clamp-5 leading-relaxed'
                      }
                    >
                      {renderUnicodeText(post.caption || 'Post')}
                    </p>
                  </div>
                )}

                {/* Animated Heart Burst Effect on Post Item */}
                <PostHeartBurstOverlay burstToken={burstToken} size="card" />

                {/* Measured Scrim Overlay + Accessible Like Button */}
                <div className="absolute inset-x-0 bottom-0 z-10 pt-7 pb-1 px-2 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex items-end justify-between gap-1">
                  <span className="text-[10px] text-white/90 truncate min-w-0 pb-1">
                    {post.caption
                      ? renderUnicodeText(post.caption)
                      : formatRelativeTime(post.createdAtMs)}
                  </span>

                  <button
                    type="button"
                    onClick={(e) => void handleToggleLike(post, e)}
                    disabled={Boolean(likingPostIds[post.id])}
                    aria-pressed={isLiked}
                    aria-label={isLiked ? 'Unlike post' : 'Like post'}
                    className="min-w-[44px] min-h-[44px] -mr-1.5 -mb-1 px-2 flex items-center justify-end gap-1 text-white text-xs font-semibold tabular-nums shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400 rounded-xl"
                  >
                    <motion.span
                      key={isLiked ? `liked-${burstToken || 1}` : 'unliked'}
                      initial={isLiked ? { scale: 0.75 } : false}
                      animate={{ scale: 1 }}
                      transition={{
                        type: 'spring',
                        stiffness: 520,
                        damping: 18,
                      }}
                      className="inline-flex items-center justify-center"
                    >
                      <Heart
                        className={`w-4 h-4 transition-colors ${
                          isLiked
                            ? 'fill-[#e11d84] text-[#e11d84] drop-shadow-[0_2px_6px_rgba(225,29,132,0.65)]'
                            : 'text-white group-hover:text-pink-200'
                        }`}
                      />
                    </motion.span>
                    <span>{postLikesCount}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Upload Post Composer Modal */}
      <AnimatePresence>
        {showComposerModal && (
          <div
            onClick={handleCloseComposer}
            className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 select-none"
          >
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 28 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-zinc-950 text-white border border-white/15 shadow-2xl overflow-hidden"
            >
              {/* Drag handle on mobile */}
              <div className="w-10 h-1.5 bg-zinc-700 rounded-full mx-auto mt-3 sm:hidden" />

              <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
                <h3 className="text-base font-bold text-white">
                  New Profile Post
                </h3>
                <button
                  type="button"
                  onClick={handleCloseComposer}
                  disabled={isUploading}
                  aria-label="Close post composer"
                  className="min-w-[44px] min-h-[44px] -mr-2 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 space-y-4 max-h-[78vh] overflow-y-auto">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {previewUrl ? (
                  <div className="relative rounded-2xl overflow-hidden bg-black border border-white/15">
                    <img
                      src={previewUrl}
                      alt="Selected post preview"
                      referrerPolicy="no-referrer"
                      className="w-full max-h-72 object-contain mx-auto"
                    />
                    <div className="absolute top-2.5 right-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploading}
                        className="min-h-[44px] px-3.5 rounded-xl bg-black/75 hover:bg-black/90 text-white text-xs font-semibold border border-white/15 backdrop-blur-md transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Change Photo
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (previewUrl.startsWith('blob:')) {
                            URL.revokeObjectURL(previewUrl);
                          }
                          setSelectedFile(null);
                          setPreviewUrl('');
                          if (fileInputRef.current) {
                            fileInputRef.current.value = '';
                          }
                        }}
                        disabled={isUploading}
                        aria-label="Remove selected photo"
                        className="min-w-[44px] min-h-[44px] rounded-xl bg-black/75 hover:bg-black/90 text-white border border-white/15 flex items-center justify-center backdrop-blur-md transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="w-full min-h-[168px] rounded-2xl border-2 border-dashed border-zinc-700 hover:border-[#c21875] bg-zinc-900/60 hover:bg-[#c21875]/10 flex flex-col items-center justify-center gap-2 p-5 transition-colors cursor-pointer"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-zinc-900 border border-white/10 flex items-center justify-center shadow-sm">
                      <ImagePlus className="w-5 h-5 text-[#e11d84]" />
                    </div>
                    <span className="text-sm font-semibold text-white">
                      Tap to select a photo
                    </span>
                    <span className="text-xs text-zinc-400">
                      JPG, PNG, or WebP from your gallery
                    </span>
                  </button>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="profile-post-caption"
                      className="text-xs font-semibold text-zinc-300"
                    >
                      Caption
                    </label>
                    <span className="text-xs text-zinc-500 tabular-nums">
                      {captionInput.length}/500
                    </span>
                  </div>
                  <textarea
                    id="profile-post-caption"
                    rows={3}
                    maxLength={500}
                    value={captionInput}
                    onChange={(e) => setCaptionInput(e.target.value)}
                    disabled={isUploading}
                    placeholder="Write something about your post..."
                    className="w-full rounded-xl border border-white/15 bg-zinc-900 focus:border-[#c21875] focus:outline-none px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 resize-none transition-colors"
                  />
                </div>

                {composerError && (
                  <p className="text-xs font-medium text-rose-300 bg-rose-950/60 border border-rose-500/35 rounded-xl px-3.5 py-2.5">
                    {composerError}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => void handlePublishPost()}
                  disabled={
                    isUploading || (!selectedFile && !captionInput.trim())
                  }
                  className="w-full min-h-[48px] rounded-full bg-[#c21875] hover:bg-[#d61f84] disabled:bg-zinc-800 disabled:text-zinc-500 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-[0_4px_16px_rgba(194,24,117,0.35)] active:scale-[0.99] transition-all cursor-pointer disabled:cursor-not-allowed"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Uploading Post...</span>
                    </>
                  ) : (
                    <span>Post Now</span>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Post Detail Lightbox Modal */}
      <AnimatePresence>
        {activePost && (
          <div
            onClick={() => {
              setConfirmDeleteId(null);
              setActivePostId(null);
            }}
            className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 select-none"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl bg-zinc-950 text-white border border-white/15 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
            >
              {/* Author Header */}
              <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <AvatarWithFrame user={activePost.authorUser} size="sm" />
                  <div className="min-w-0">
                    <DisplayName
                      as="p"
                      name={activePost.authorUser.displayName}
                      className="text-sm text-white"
                    />
                    <p className="text-xs text-zinc-400">
                      {formatRelativeTime(activePost.createdAtMs)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteId(null);
                    setActivePostId(null);
                  }}
                  aria-label="Close post view"
                  className="min-w-[44px] min-h-[44px] -mr-2 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable Media + Caption (supports double-click/double-tap to like) */}
              <div
                onDoubleClick={(e) =>
                  void handleToggleLike(activePost, e, { likeOnly: true })
                }
                className="relative overflow-y-auto flex-1"
              >
                <PostHeartBurstOverlay
                  burstToken={heartBurstsByPostId[activePost.id]}
                  size="modal"
                />

                {activePost.imageUrl && !failedImageIds[activePost.id] && (
                  <div className="bg-black flex items-center justify-center">
                    <img
                      src={activePost.imageUrl}
                      alt={activePost.caption || 'Profile post'}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImageIds((prev) => ({
                          ...prev,
                          [activePost.id]: true,
                        }))
                      }
                      className="w-full max-h-[54vh] object-contain"
                    />
                  </div>
                )}

                {activePost.caption && (
                  <div className="px-4 py-3.5">
                    <p className="text-sm text-zinc-100 whitespace-pre-wrap leading-relaxed">
                      {renderUnicodeText(activePost.caption)}
                    </p>
                  </div>
                )}

                <PostCommentsSection
                  post={activePost}
                  currentUser={currentUser}
                  authUid={authUid}
                  alwaysOpen
                  onCountChange={handleCommentCountChange}
                  onSelectUser={onSelectUser}
                  onNotify={onNotify}
                />
              </div>

              {/* Action Footer */}
              <div className="px-4 py-3 border-t border-white/10 flex items-center justify-between gap-3 shrink-0 bg-black/60">
                <button
                  type="button"
                  onClick={(e) => void handleToggleLike(activePost, e)}
                  disabled={Boolean(likingPostIds[activePost.id])}
                  aria-pressed={isPostLikedByViewer(activePost)}
                  className={`min-h-[44px] px-4 rounded-full border text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                    isPostLikedByViewer(activePost)
                      ? 'bg-[#c21875]/20 border-[#e11d84]/50 text-pink-300'
                      : 'bg-zinc-900 border-white/15 text-zinc-200 hover:bg-zinc-800'
                  }`}
                >
                  <motion.span
                    key={
                      isPostLikedByViewer(activePost)
                        ? `modal-liked-${heartBurstsByPostId[activePost.id] || 1}`
                        : 'modal-unliked'
                    }
                    initial={
                      isPostLikedByViewer(activePost) ? { scale: 0.72 } : false
                    }
                    animate={{ scale: 1 }}
                    transition={{
                      type: 'spring',
                      stiffness: 520,
                      damping: 18,
                    }}
                    className="inline-flex items-center justify-center"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        isPostLikedByViewer(activePost)
                          ? 'fill-[#e11d84] text-[#e11d84]'
                          : 'text-zinc-300'
                      }`}
                    />
                  </motion.span>
                  <span className="tabular-nums">
                    {getPostLikesCount(activePost)}{' '}
                    {getPostLikesCount(activePost) === 1 ? 'Like' : 'Likes'}
                  </span>
                </button>

                {(isOwnProfile ||
                  (activeViewerUid &&
                    activePost.authorUid === activeViewerUid)) && (
                  <div className="flex items-center gap-2">
                    {confirmDeleteId === activePost.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          disabled={isDeleting}
                          className="min-h-[44px] px-3 rounded-full border border-white/15 bg-zinc-900 text-zinc-300 text-xs font-semibold hover:bg-zinc-800 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeletePost(activePost)}
                          disabled={isDeleting}
                          className="min-h-[44px] px-4 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {isDeleting ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                          <span>Confirm Delete</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(activePost.id)}
                        aria-label="Delete post"
                        className="min-h-[44px] px-3.5 rounded-full border border-white/15 bg-zinc-900 hover:bg-rose-950/60 hover:border-rose-500/40 text-zinc-300 hover:text-rose-300 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
};
