import { useCallback, useState, type FormEvent } from 'react';
import {
  Check,
  Edit3,
  Flag,
  Globe,
  Heart,
  Loader2,
  Lock,
  MessageCircle,
  MoreHorizontal,
  Reply,
  Send,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Surface } from '../ui/Surface';
import { Button } from '../ui/Button';
import { Textarea } from '../ui/Input';
import { Select } from '../ui/Select';
import { AuthenticatedMediaImage } from '../gallery/AuthenticatedMediaImage';
import { ReportUserModal } from '../social/ProfileDetailModal';
import { useAuth } from '../../auth/AuthProvider';
import { useRouter } from '../../router/RouterProvider';
import { useToast } from '../ui/Toast';
import {
  FEED_AUDIENCE_LABELS,
  MAX_COMMENT_LENGTH,
  MAX_POST_CAPTION_LENGTH,
  deduplicateOrderedItems,
  validateCommentBody,
  validatePostCaption,
  type FeedAudience,
} from '../../lib/feed';
import { getPhotoboothLayout } from '../../lib/photobooth/layouts';
import type { PhotoboothLayoutId } from '../../lib/photobooth/types';
import {
  getVirtualEnvironment,
  isValidVirtualEnvironmentId,
} from '../../lib/virtual-studio/catalog';
import { formatRelativeTime, type FeedCommentItem, type FeedPostItem } from './types';

interface FeedPostCardProps {
  post: FeedPostItem;
  highlighted?: boolean;
  onPostUpdated: (updated: FeedPostItem) => void;
  onPostDeleted: (postId: string) => void;
  onAuthorBlocked?: (authorUserId: string) => void;
}

function AudienceIcon({ audience }: { audience: FeedAudience }) {
  if (audience === 'everyone') return <Globe className="w-3.5 h-3.5" aria-hidden="true" />;
  if (audience === 'only_me') return <Lock className="w-3.5 h-3.5" aria-hidden="true" />;
  return <Users className="w-3.5 h-3.5" aria-hidden="true" />;
}

export function FeedPostCard({
  post,
  highlighted = false,
  onPostUpdated,
  onPostDeleted,
  onAuthorBlocked,
}: FeedPostCardProps) {
  const { apiFetch, accountBundle } = useAuth();
  const { navigate } = useRouter();
  const { pushToast } = useToast();

  // Menu & post edit/delete state
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingPost, setEditingPost] = useState(false);
  const [editCaption, setEditCaption] = useState(post.caption);
  const [editAudience, setEditAudience] = useState<FeedAudience>(post.audience);
  const [savingPost, setSavingPost] = useState(false);
  const [deletingPost, setDeletingPost] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  // Like state (server-reconciled)
  const [liking, setLiking] = useState(false);

  // Comments state
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<FeedCommentItem[]>([]);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsCursor, setCommentsCursor] = useState<string | null>(null);
  const [commentsHasMore, setCommentsHasMore] = useState(false);
  const [commentDraft, setCommentDraft] = useState('');
  const [replyToComment, setReplyToComment] = useState<FeedCommentItem | null>(null);
  const [postingComment, setPostingComment] = useState(false);
  const [commentError, setCommentError] = useState('');

  // Inline comment edit
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentBody, setEditingCommentBody] = useState('');
  const [savingCommentEdit, setSavingCommentEdit] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null);

  // Safety reporting modal state (post or comment)
  const [reportTarget, setReportTarget] = useState<{
    username: string;
    displayName: string;
    targetType: 'feed_post' | 'post_comment';
    postId: string;
    commentId: string | null;
    authorUserId: string;
  } | null>(null);

  const isHiddenProfile = accountBundle?.privacy.profileVisibility === 'hidden';
  const layoutInfo = getPhotoboothLayout(post.layoutId as PhotoboothLayoutId);
  const studioEnv = isValidVirtualEnvironmentId(post.studioEnvironmentId)
    ? getVirtualEnvironment(post.studioEnvironmentId)
    : null;

  const metaParts: string[] = [
    layoutInfo?.name ?? 'Photobooth Strip',
    ...(studioEnv ? [studioEnv.name] : []),
    post.captureMode === 'dual' ? 'Dual Capture' : 'Solo Capture',
  ];

  const loadComments = useCallback(
    async (cursor?: string | null) => {
      setCommentsLoading(true);
      setCommentError('');
      try {
        const qs = new URLSearchParams({ limit: '20' });
        if (cursor) qs.set('cursor', cursor);
        const res = await apiFetch<{
          comments: FeedCommentItem[];
          nextCursor: string | null;
          hasMore: boolean;
        }>(`/api/feed/posts/${encodeURIComponent(post.id)}/comments?${qs.toString()}`);

        setComments((prev) =>
          cursor ? deduplicateOrderedItems(prev, res.comments) : res.comments
        );
        setCommentsCursor(res.nextCursor);
        setCommentsHasMore(res.hasMore);
        setCommentsLoaded(true);
      } catch (err) {
        setCommentError(err instanceof Error ? err.message : 'Unable to load comments.');
      } finally {
        setCommentsLoading(false);
      }
    },
    [apiFetch, post.id]
  );

  const handleToggleComments = () => {
    const next = !commentsOpen;
    setCommentsOpen(next);
    if (next && !commentsLoaded) {
      void loadComments(null);
    }
  };

  const handleToggleLike = async () => {
    if (liking) return;
    setLiking(true);
    try {
      const method = post.viewerHasLiked ? 'DELETE' : 'POST';
      const res = await apiFetch<{
        postId: string;
        likeCount: number;
        viewerHasLiked: boolean;
      }>(`/api/feed/posts/${encodeURIComponent(post.id)}/like`, { method });
      onPostUpdated({
        ...post,
        likeCount: res.likeCount,
        viewerHasLiked: res.viewerHasLiked,
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not update reaction',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setLiking(false);
    }
  };

  const handleSavePostEdit = async (e: FormEvent) => {
    e.preventDefault();
    const check = validatePostCaption(editCaption);
    if (!check.valid) {
      pushToast({ tone: 'error', title: 'Invalid caption', description: check.error });
      return;
    }
    setSavingPost(true);
    try {
      const res = await apiFetch<{ post: FeedPostItem }>(
        `/api/feed/posts/${encodeURIComponent(post.id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            caption: check.value,
            audience: editAudience,
          }),
        }
      );
      onPostUpdated(res.post);
      setEditingPost(false);
      pushToast({ tone: 'success', title: 'Post updated' });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not update post',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSavingPost(false);
    }
  };

  const handleDeletePost = async () => {
    setDeletingPost(true);
    try {
      await apiFetch(`/api/feed/posts/${encodeURIComponent(post.id)}`, {
        method: 'DELETE',
      });
      setConfirmDeleteOpen(false);
      onPostDeleted(post.id);
      pushToast({ tone: 'info', title: 'Post removed from feed' });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not delete post',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setDeletingPost(false);
    }
  };

  const handleCreateComment = async (e: FormEvent) => {
    e.preventDefault();
    setCommentError('');
    const check = validateCommentBody(commentDraft);
    if (!check.valid) {
      setCommentError(check.error ?? 'Write a comment first.');
      return;
    }
    setPostingComment(true);
    try {
      const res = await apiFetch<{
        comment: FeedCommentItem;
        commentCount: number;
      }>(`/api/feed/posts/${encodeURIComponent(post.id)}/comments`, {
        method: 'POST',
        body: JSON.stringify({
          bodyText: check.value,
          ...(replyToComment ? { parentCommentId: replyToComment.id } : {}),
        }),
      });
      setComments((prev) => deduplicateOrderedItems(prev, [res.comment]));
      setCommentsLoaded(true);
      setCommentDraft('');
      setReplyToComment(null);
      onPostUpdated({ ...post, commentCount: res.commentCount });
    } catch (err) {
      setCommentError(err instanceof Error ? err.message : 'Unable to post comment.');
    } finally {
      setPostingComment(false);
    }
  };

  const handleSaveCommentEdit = async (commentId: string) => {
    const check = validateCommentBody(editingCommentBody);
    if (!check.valid) {
      setCommentError(check.error ?? 'Invalid comment.');
      return;
    }
    setSavingCommentEdit(true);
    try {
      const res = await apiFetch<{ comment: FeedCommentItem }>(
        `/api/feed/comments/${encodeURIComponent(commentId)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ bodyText: check.value }),
        }
      );
      setComments((prev) => prev.map((c) => (c.id === commentId ? res.comment : c)));
      setEditingCommentId(null);
      setEditingCommentBody('');
    } catch (err) {
      setCommentError(err instanceof Error ? err.message : 'Unable to update comment.');
    } finally {
      setSavingCommentEdit(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    setDeletingCommentId(commentId);
    try {
      const res = await apiFetch<{ deleted: boolean; commentCount: number }>(
        `/api/feed/comments/${encodeURIComponent(commentId)}`,
        { method: 'DELETE' }
      );
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      onPostUpdated({ ...post, commentCount: res.commentCount });
      pushToast({ tone: 'info', title: 'Comment deleted' });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not delete comment',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setDeletingCommentId(null);
    }
  };

  const initials = (post.author.displayName || post.author.username || '?')
    .slice(0, 1)
    .toUpperCase();

  return (
    <article
      id={`feed-post-${post.id}`}
      className={highlighted ? 'ring-2 ring-shutter/40 rounded-2xl transition-shadow' : undefined}
    >
      <Surface padding="none" className="overflow-hidden">
        {/* Editorial Post Header */}
        <header className="px-4 sm:px-5 pt-4 pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate(post.isOwnPost ? '/profile' : `/u/${post.author.username}`)}
              aria-label={`Open ${post.author.displayName}'s profile`}
              className="w-10 h-10 rounded-full overflow-hidden bg-subtle border border-hairline shrink-0 flex items-center justify-center font-display font-semibold text-sm text-ink cursor-pointer"
            >
              {post.author.avatarUrl ? (
                <img
                  src={post.author.avatarUrl}
                  alt={post.author.displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                initials
              )}
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() =>
                    navigate(post.isOwnPost ? '/profile' : `/u/${post.author.username}`)
                  }
                  className="text-sm font-semibold text-ink hover:underline truncate cursor-pointer"
                >
                  {post.author.displayName}
                </button>
                <span className="text-xs font-mono text-muted truncate">
                  @{post.author.username}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted mt-0.5">
                <time dateTime={post.createdAt} className="tabular-nums">
                  {formatRelativeTime(post.createdAt)}
                </time>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <AudienceIcon audience={post.audience} />
                  <span>{FEED_AUDIENCE_LABELS[post.audience]}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Overflow actions menu */}
          <div className="relative">
            <button
              type="button"
              aria-label={`More actions for post by @${post.author.username}`}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
              className="w-8 h-8 rounded-lg text-muted hover:text-ink hover:bg-subtle flex items-center justify-center transition-colors cursor-pointer"
            >
              <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
            </button>

            {menuOpen ? (
              <div className="absolute right-0 mt-1 w-44 rounded-xl border border-hairline bg-surface shadow-lg py-1 z-20">
                {post.isOwnPost ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setEditCaption(post.caption);
                        setEditAudience(post.audience);
                        setEditingPost(true);
                      }}
                      className="w-full px-3 py-2 text-left text-xs font-medium text-ink hover:bg-subtle flex items-center gap-2 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
                      <span>Edit caption &amp; audience</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setConfirmDeleteOpen(true);
                      }}
                      className="w-full px-3 py-2 text-left text-xs font-medium text-danger hover:bg-danger-tint/40 flex items-center gap-2 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete post</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setReportTarget({
                        username: post.author.username,
                        displayName: post.author.displayName,
                        targetType: 'feed_post',
                        postId: post.id,
                        commentId: null,
                        authorUserId: post.author.userId,
                      });
                    }}
                    className="w-full px-3 py-2 text-left text-xs font-medium text-danger hover:bg-danger-tint/40 flex items-center gap-2 cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Report post</span>
                  </button>
                )}
              </div>
            ) : null}
          </div>
        </header>

        {/* Inline Delete Confirmation */}
        {confirmDeleteOpen ? (
          <div className="mx-4 sm:mx-5 mb-3 p-3 rounded-xl border border-danger/30 bg-danger-tint/25 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-ink">
              Remove this post from the feed? Your original photo stays safely in your Private Gallery.
            </p>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                disabled={deletingPost}
                onClick={() => setConfirmDeleteOpen(false)}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                variant="destructive"
                loading={deletingPost}
                onClick={() => void handleDeletePost()}
              >
                Delete Post
              </Button>
            </div>
          </div>
        ) : null}

        {/* Authenticated Photobooth Frame */}
        <div className="bg-subtle/60 border-y border-hairline flex items-center justify-center">
          <AuthenticatedMediaImage
            assetId={post.primaryAssetId}
            alt={post.caption || `Photobooth strip by @${post.author.username}`}
            className="w-full max-h-[560px] object-contain"
          />
        </div>

        {/* Metadata, Caption & Actions */}
        <div className="px-4 sm:px-5 py-4 space-y-3">
          {/* Unboxed studio/layout metadata line */}
          <p className="text-xs font-mono text-muted">
            {metaParts.join(' · ')}
          </p>

          {/* Caption or inline edit form */}
          {editingPost ? (
            <form onSubmit={handleSavePostEdit} className="space-y-3 pt-1">
              <Textarea
                label="Edit caption"
                value={editCaption}
                onChange={(e) => setEditCaption(e.target.value)}
                maxLength={MAX_POST_CAPTION_LENGTH}
                rows={2}
                disabled={savingPost}
              />
              <Select
                label="Audience"
                value={editAudience}
                disabled={savingPost}
                onChange={(e) => setEditAudience(e.target.value as FeedAudience)}
                options={[
                  { value: 'connections_only', label: 'Connections only' },
                  ...(!isHiddenProfile ? [{ value: 'everyone', label: 'Everyone (eligible members)' }] : []),
                  { value: 'only_me', label: 'Only me (private)' },
                ]}
              />
              <div className="flex justify-end gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={savingPost}
                  onClick={() => setEditingPost(false)}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  type="submit"
                  variant="primary"
                  loading={savingPost}
                  icon={<Check className="w-3.5 h-3.5" />}
                >
                  Save Changes
                </Button>
              </div>
            </form>
          ) : post.caption ? (
            <p className="text-sm text-ink leading-relaxed whitespace-pre-wrap break-words">
              {post.caption}
            </p>
          ) : null}

          {/* Action Row */}
          <div className="pt-2 border-t border-hairline flex items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <button
                type="button"
                disabled={liking}
                aria-pressed={post.viewerHasLiked}
                aria-label={post.viewerHasLiked ? `Unlike post by @${post.author.username}` : `Like post by @${post.author.username}`}
                onClick={() => void handleToggleLike()}
                className={[
                  'inline-flex items-center gap-1.5 text-sm font-medium transition-colors cursor-pointer disabled:opacity-60',
                  post.viewerHasLiked ? 'text-shutter' : 'text-ink-secondary hover:text-ink',
                ].join(' ')}
              >
                <Heart
                  className={['w-4 h-4', post.viewerHasLiked ? 'fill-shutter' : ''].join(' ')}
                  aria-hidden="true"
                />
                <span className="tabular-nums">{post.likeCount}</span>
              </button>

              <button
                type="button"
                aria-expanded={commentsOpen}
                aria-label={`Comments on post by @${post.author.username} (${post.commentCount})`}
                onClick={handleToggleComments}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink transition-colors cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span className="tabular-nums">{post.commentCount}</span>
                <span className="text-xs text-muted hidden sm:inline">
                  {post.commentCount === 1 ? 'Comment' : 'Comments'}
                </span>
              </button>
            </div>
          </div>

          {/* Expandable Comments Thread */}
          {commentsOpen ? (
            <section
              aria-label={`Comments for post by @${post.author.username}`}
              className="pt-3 border-t border-hairline space-y-3"
            >
              {commentError ? (
                <p className="text-xs text-danger" role="alert">
                  {commentError}
                </p>
              ) : null}

              {commentsLoading && !commentsLoaded ? (
                <div className="py-4 flex items-center gap-2 text-xs text-muted">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>Loading comments...</span>
                </div>
              ) : comments.length === 0 ? (
                <p className="text-xs text-muted py-1">
                  No comments yet. Start the conversation below.
                </p>
              ) : (
                <ul className="space-y-3">
                  {comments.map((comment) => {
                    const isEditingThis = editingCommentId === comment.id;
                    return (
                      <li
                        key={comment.id}
                        className={[
                          'text-sm space-y-1',
                          comment.parentCommentId ? 'pl-4 border-l border-hairline' : '',
                        ].join(' ')}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <div className="flex flex-wrap items-baseline gap-x-1.5 min-w-0">
                            <button
                              type="button"
                              onClick={() =>
                                navigate(
                                  comment.isOwnComment ? '/profile' : `/u/${comment.author.username}`
                                )
                              }
                              className="text-xs font-semibold text-ink hover:underline cursor-pointer"
                            >
                              {comment.author.displayName}
                            </button>
                            <span className="text-[11px] font-mono text-muted">
                              @{comment.author.username}
                            </span>
                            <span className="text-[11px] text-muted" aria-hidden="true">
                              ·
                            </span>
                            <time
                              dateTime={comment.createdAt}
                              className="text-[11px] text-muted tabular-nums"
                            >
                              {formatRelativeTime(comment.createdAt)}
                            </time>
                            {comment.editedAt ? (
                              <span className="text-[11px] text-muted">· Edited</span>
                            ) : null}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              aria-label={`Reply to @${comment.author.username}`}
                              onClick={() => setReplyToComment(comment)}
                              className="text-[11px] text-muted hover:text-ink inline-flex items-center gap-0.5 cursor-pointer"
                            >
                              <Reply className="w-3 h-3" aria-hidden="true" />
                              <span>Reply</span>
                            </button>
                            {comment.canEdit ? (
                              <button
                                type="button"
                                aria-label="Edit comment"
                                onClick={() => {
                                  setEditingCommentId(comment.id);
                                  setEditingCommentBody(comment.bodyText);
                                }}
                                className="text-[11px] text-muted hover:text-ink cursor-pointer"
                              >
                                Edit
                              </button>
                            ) : null}
                            {comment.canDelete ? (
                              <button
                                type="button"
                                disabled={deletingCommentId === comment.id}
                                aria-label="Delete comment"
                                onClick={() => void handleDeleteComment(comment.id)}
                                className="text-[11px] text-muted hover:text-danger cursor-pointer disabled:opacity-50"
                              >
                                Delete
                              </button>
                            ) : null}
                            {!comment.isOwnComment ? (
                              <button
                                type="button"
                                aria-label={`Report comment by @${comment.author.username}`}
                                onClick={() =>
                                  setReportTarget({
                                    username: comment.author.username,
                                    displayName: comment.author.displayName,
                                    targetType: 'post_comment',
                                    postId: post.id,
                                    commentId: comment.id,
                                    authorUserId: comment.author.userId,
                                  })
                                }
                                className="text-[11px] text-muted hover:text-danger cursor-pointer"
                              >
                                Report
                              </button>
                            ) : null}
                          </div>
                        </div>

                        {isEditingThis ? (
                          <div className="space-y-2 pt-1">
                            <Textarea
                              label="Edit comment"
                              value={editingCommentBody}
                              onChange={(e) => setEditingCommentBody(e.target.value)}
                              maxLength={MAX_COMMENT_LENGTH}
                              rows={2}
                              disabled={savingCommentEdit}
                            />
                            <div className="flex justify-end gap-2">
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={savingCommentEdit}
                                onClick={() => setEditingCommentId(null)}
                              >
                                Cancel
                              </Button>
                              <Button
                                size="sm"
                                variant="primary"
                                loading={savingCommentEdit}
                                onClick={() => void handleSaveCommentEdit(comment.id)}
                              >
                                Save
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-sm text-ink-secondary whitespace-pre-wrap break-words leading-relaxed">
                            {comment.bodyText}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}

              {commentsHasMore && commentsCursor ? (
                <Button
                  size="sm"
                  variant="ghost"
                  loading={commentsLoading}
                  onClick={() => void loadComments(commentsCursor)}
                >
                  Load more comments
                </Button>
              ) : null}

              {/* New Comment Form */}
              <form onSubmit={handleCreateComment} className="space-y-2 pt-1">
                {replyToComment ? (
                  <div className="flex items-center justify-between gap-2 text-xs text-muted bg-subtle px-3 py-1.5 rounded-lg">
                    <span>
                      Replying to <span className="font-mono text-ink">@{replyToComment.author.username}</span>
                    </span>
                    <button
                      type="button"
                      aria-label="Cancel reply"
                      onClick={() => setReplyToComment(null)}
                      className="text-muted hover:text-ink cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ) : null}

                <div className="flex items-end gap-2">
                  <div className="flex-1 min-w-0">
                    <label htmlFor={`comment-input-${post.id}`} className="sr-only">
                      Write a comment
                    </label>
                    <textarea
                      id={`comment-input-${post.id}`}
                      value={commentDraft}
                      onChange={(e) => setCommentDraft(e.target.value)}
                      placeholder="Write a plain-text comment..."
                      maxLength={MAX_COMMENT_LENGTH}
                      rows={1}
                      disabled={postingComment}
                      className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-shutter resize-none"
                    />
                  </div>
                  <Button
                    type="submit"
                    size="sm"
                    variant="primary"
                    loading={postingComment}
                    disabled={!commentDraft.trim()}
                    icon={<Send className="w-3.5 h-3.5" />}
                  >
                    Post
                  </Button>
                </div>
              </form>
            </section>
          ) : null}
        </div>
      </Surface>

      {reportTarget ? (
        <ReportUserModal
          open={Boolean(reportTarget)}
          targetUsername={reportTarget.username}
          targetDisplayName={reportTarget.displayName}
          targetType={reportTarget.targetType}
          postId={reportTarget.postId}
          commentId={reportTarget.commentId}
          onClose={() => setReportTarget(null)}
          onSubmitted={(blocked) => {
            if (blocked && reportTarget.targetType === 'feed_post') {
              onAuthorBlocked?.(reportTarget.authorUserId);
            } else if (blocked && reportTarget.commentId) {
              setComments((prev) => prev.filter((c) => c.author.userId !== reportTarget.authorUserId));
            }
          }}
        />
      ) : null}
    </article>
  );
}
