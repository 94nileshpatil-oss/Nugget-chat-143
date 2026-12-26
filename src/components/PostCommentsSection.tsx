import React, { useEffect, useRef, useState } from 'react';
import { Loader2, MessageCircle, Send, Sparkles, Trash2 } from 'lucide-react';
import { User, UserPost, UserPostComment } from '../types';
import {
  addCommentToUserPostInFirestore,
  auth,
  deleteCommentFromUserPostInFirestore,
  subscribeToPostCommentsInFirestore,
  upsertUserProfileInFirestore,
} from '../lib/firebase';
import { AvatarWithFrame } from './AvatarWithFrame';
import { UserStyledBubbleBox } from './UserStyledBubbleBox';
import { BUBBLE_DEFINITIONS, getBubbleDefinition } from '../lib/bubbleAssets';
import { getUnicodeFontClass, renderUnicodeText } from '../lib/userUtils';
import { DisplayName } from './DisplayName';
import { playSound } from '../lib/sounds';
import {
  parseRoomStickerToken,
  resolveStickerItem,
  RoomStickerArt,
} from './RoomStickerDrawer';

interface PostCommentsSectionProps {
  post: UserPost;
  currentUser: User;
  authUid: string | null;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  alwaysOpen?: boolean;
  onCountChange?: (postId: string, count: number) => void;
  onSelectUser?: (targetUser: User) => void;
  onNotify?: (message: string) => void;
}

function formatCommentTime(createdAtMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - createdAtMs) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d`;
  return new Date(createdAtMs).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export const PostCommentsSection: React.FC<PostCommentsSectionProps> = ({
  post,
  currentUser,
  authUid,
  isExpanded = true,
  alwaysOpen = false,
  onCountChange,
  onSelectUser,
  onNotify,
}) => {
  const viewerUid = auth.currentUser?.uid || authUid || '';
  const onCountChangeRef = useRef(onCountChange);
  onCountChangeRef.current = onCountChange;
  const [comments, setComments] = useState<UserPostComment[]>([]);
  const [commentText, setCommentText] = useState<string>('');
  const [selectedBubbleId, setSelectedBubbleId] = useState<string>(
    currentUser.equippedBubble || 'default_purple'
  );
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [deletingIds, setDeletingIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (currentUser.equippedBubble) {
      setSelectedBubbleId(currentUser.equippedBubble);
    }
  }, [currentUser.equippedBubble]);

  useEffect(() => {
    if (!post.id || !auth.currentUser) {
      setComments([]);
      return;
    }
    const unsub = subscribeToPostCommentsInFirestore(post.id, (liveComments) => {
      setComments(liveComments);
    });
    return () => {
      unsub();
    };
  }, [post.id, viewerUid]);

  useEffect(() => {
    onCountChangeRef.current?.(post.id, comments.length);
  }, [post.id, comments.length]);

  const showBody = alwaysOpen || isExpanded;
  if (!showBody) {
    return null;
  }

  const availableBubbles = Object.values(BUBBLE_DEFINITIONS).filter(
    (b) => b.cost === 0 || Boolean(currentUser.ownedBubbles?.includes(b.id))
  );

  const handlePickBubbleStyle = (bubbleId: string) => {
    playSound('click');
    setSelectedBubbleId(bubbleId);
    const activeUid = auth.currentUser?.uid || viewerUid;
    if (activeUid && auth.currentUser) {
      void upsertUserProfileInFirestore(
        { ...currentUser, equippedBubble: bubbleId },
        activeUid
      );
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed || isSubmitting) return;

    const activeUid = auth.currentUser?.uid || viewerUid;
    if (!activeUid || !auth.currentUser) {
      onNotify?.('Please sign in to comment on posts.');
      return;
    }

    setIsSubmitting(true);
    playSound('message');

    try {
      const authorWithBubble: User = {
        ...currentUser,
        equippedBubble: selectedBubbleId || currentUser.equippedBubble || 'default_purple',
      };
      const created = await addCommentToUserPostInFirestore({
        postId: post.id,
        authorUser: authorWithBubble,
        authUid: activeUid,
        text: trimmed,
      });
      setCommentText('');
      setComments((prev) =>
        prev.some((c) => c.id === created.id) ? prev : [...prev, created]
      );
    } catch (err) {
      const msg =
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Could not post comment right now.';
      onNotify?.(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteComment = async (comment: UserPostComment) => {
    if (deletingIds[comment.id]) return;
    setDeletingIds((prev) => ({ ...prev, [comment.id]: true }));
    playSound('click');

    try {
      await deleteCommentFromUserPostInFirestore({
        postId: post.id,
        commentId: comment.id,
      });
      setComments((prev) => prev.filter((item) => item.id !== comment.id));
    } catch {
      onNotify?.('Could not delete comment.');
    } finally {
      setDeletingIds((prev) => {
        const next = { ...prev };
        delete next[comment.id];
        return next;
      });
    }
  };

  return (
    <div className="border-t border-white/10 bg-zinc-950/80 px-4 py-3 space-y-3">
      {/* Comments List */}
      {comments.length === 0 ? (
        <div className="py-1.5 flex items-center gap-2 text-xs text-zinc-500">
          <MessageCircle className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
          <span>No comments yet. Pick a bubble style &amp; start the conversation!</span>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
          {comments.map((comment) => {
            const canDelete = Boolean(
              viewerUid &&
                (comment.authorUid === viewerUid ||
                  post.authorUid === viewerUid)
            );
            const authorBubbleDef = getBubbleDefinition(
              comment.authorUser.equippedBubble
            );
            const stickerItem =
              parseRoomStickerToken(comment.text) ||
              resolveStickerItem(comment.text);
            return (
              <div
                key={comment.id}
                className="flex items-start justify-between gap-2.5 group"
              >
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (!onSelectUser) return;
                      playSound('click');
                      onSelectUser(comment.authorUser);
                    }}
                    className={`shrink-0 mt-0.5 focus-visible:outline-none ${
                      onSelectUser ? 'cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    <AvatarWithFrame user={comment.authorUser} size="sm" />
                  </button>

                  <UserStyledBubbleBox
                    bubbleId={comment.authorUser.equippedBubble}
                    variant="comment"
                    className="min-w-0 flex-1"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <DisplayName
                        name={comment.authorUser.displayName}
                        className={`text-xs ${
                          authorBubbleDef.bubbleBgColor || authorBubbleDef.isLightSurface
                            ? authorBubbleDef.textColor
                            : authorBubbleDef.nameColor || 'text-white'
                        }`}
                      />
                      <span
                        className={`text-[10px] tabular-nums shrink-0 ${
                          authorBubbleDef.bubbleBgColor || authorBubbleDef.isLightSurface
                            ? 'opacity-65'
                            : 'text-white/55'
                        }`}
                      >
                        {formatCommentTime(comment.createdAtMs)}
                      </span>
                    </div>
                    {stickerItem ? (
                      <div className="w-20 h-20 my-1 flex items-center justify-center">
                        <RoomStickerArt sticker={stickerItem} />
                      </div>
                    ) : (
                      <p
                        className={`${getUnicodeFontClass(
                          comment.text
                        )} mt-0.5 text-xs leading-relaxed break-words select-text`}
                      >
                        {renderUnicodeText(comment.text)}
                      </p>
                    )}
                  </UserStyledBubbleBox>
                </div>

                {canDelete && (
                  <button
                    type="button"
                    disabled={Boolean(deletingIds[comment.id])}
                    onClick={() => void handleDeleteComment(comment)}
                    aria-label="Delete comment"
                    className="min-w-[32px] min-h-[32px] mt-1 rounded-full text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                  >
                    {deletingIds[comment.id] ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Per-User Comment Bubble Quick-Selector */}
      <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden pt-0.5">
        <span className="text-[10px] font-semibold text-zinc-400 shrink-0 inline-flex items-center gap-1 pr-0.5">
          <Sparkles className="w-3 h-3 text-pink-400" />
          Bubble:
        </span>
        {availableBubbles.map((bubble) => {
          const isSelected = selectedBubbleId === bubble.id;
          return (
            <button
              key={bubble.id}
              type="button"
              onClick={() => handlePickBubbleStyle(bubble.id)}
              className={`min-h-[28px] px-2.5 py-1 rounded-xl text-[10px] font-semibold shrink-0 border bg-gradient-to-r ${bubble.gradient} ${
                isSelected
                  ? 'border-pink-400 ring-1 ring-pink-400/60 text-white'
                  : `${bubble.border} text-white/80 opacity-80 hover:opacity-100`
              } transition-all cursor-pointer flex items-center gap-1`}
            >
              {bubble.badge && <span>{bubble.badge}</span>}
              <span>{bubble.name.split(' ')[0]}</span>
            </button>
          );
        })}
      </div>

      {/* Add Comment Form */}
      <form
        onSubmit={(e) => void handleSubmitComment(e)}
        className="flex items-center gap-2 pt-0.5"
      >
        <input
          type="text"
          value={commentText}
          maxLength={450}
          disabled={isSubmitting}
          onChange={(e) => setCommentText(e.target.value)}
          placeholder="Add a comment in your bubble..."
          className={`${getUnicodeFontClass(
            commentText
          )} flex-1 min-h-[40px] px-3.5 py-2 rounded-full bg-zinc-900 border border-white/15 focus:border-[#c21875] focus:outline-none text-xs text-white placeholder:text-zinc-500 select-text`}
        />
        <button
          type="submit"
          disabled={!commentText.trim() || isSubmitting}
          aria-label="Post comment"
          className="min-w-[40px] min-h-[40px] rounded-full bg-[#c21875] hover:bg-[#d61f84] disabled:bg-zinc-800 disabled:text-zinc-500 text-white flex items-center justify-center active:scale-95 transition-all shrink-0 cursor-pointer disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
        </button>
      </form>
    </div>
  );
};
