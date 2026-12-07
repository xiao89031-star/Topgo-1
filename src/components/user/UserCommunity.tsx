import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Edit3,
  Film,
  Flag,
  Heart,
  Image as ImageIcon,
  Loader2,
  MapPin,
  MessageCircle,
  Plus,
  Search,
  Send,
  Share2,
  Sparkles,
  Star,
  Store,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useReportPrototype } from '../../context/ReportPrototypeContext';
import { useTopGo } from '../../context/TopGoContext';
import { t } from '../../logic/i18n';
import { computeWordCount, getMerchantDistanceKm } from '../../logic/topgoEngine';
import { apiRequest, userApiRequest } from '../../services/platformApi';
import { CommunityComment, CommunityMediaItem, CommunityPost } from '../../types/topgo';
import { SafeImage, StatusLabel } from '../shared/TopGoBrand';

const COMMUNITY_TOPICS = [
  'Food & Dining',
  'Specialty Coffee',
  'Deals & Savings',
  'Wellness & Spa',
  'Weekend Spots',
  'Hidden Gems',
];

const MAX_MEDIA = 9;
const MAX_MEDIA_BYTES = 20 * 1024 * 1024;
const MAX_VIDEO_SEC = 60;

type LocalMediaDraft = CommunityMediaItem & { sizeBytes?: number };

interface PublicAuthorProfile {
  id: string;
  name: string;
  city: string;
  joinedAt: string;
  profileVisibility: 'public' | 'friends_only' | 'private';
  savedCount?: number;
  postsCount?: number;
  posts: CommunityPost[];
}

export const UserCommunity: React.FC<{
  onOpenMerchant: (merchantId: string) => void;
}> = ({ onOpenMerchant }) => {
  const {
    state,
    language,
    userCoordinates,
    userSession,
    userMeData,
    communityFeedPosts,
    refreshCommunityFeed,
    refreshUserMe,
    showToast,
  } = useTopGo();
  const { enabledReportReasons, submitPrototypeReport } = useReportPrototype();

  const [feedTab, setFeedTab] = useState<'new' | 'nearby' | 'top'>('new');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'feed' | 'my_posts'>('feed');

  // Comments modal
  const [commentsPost, setCommentsPost] = useState<CommunityPost | null>(null);
  const [commentsList, setCommentsList] = useState<CommunityComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState<CommunityComment | null>(null);

  // Author public profile sheet
  const [authorProfile, setAuthorProfile] = useState<PublicAuthorProfile | null>(null);
  const [authorLoading, setAuthorLoading] = useState(false);

  // Report modal (UI Prototype — Enabled Report Reasons in CMS Display Order)
  const [reportPost, setReportPost] = useState<CommunityPost | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportAdditionalDescription, setReportAdditionalDescription] = useState('');
  const [reportError, setReportError] = useState('');

  // Composer / Draft Editor modal
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [draftTopic, setDraftTopic] = useState(COMMUNITY_TOPICS[0]);
  const [draftMerchantId, setDraftMerchantId] = useState('');
  const [draftVisitRating, setDraftVisitRating] = useState<number>(5);
  const [draftMedia, setDraftMedia] = useState<LocalMediaDraft[]>([]);
  const [composerError, setComposerError] = useState<string | null>(null);
  const [composerSaving, setComposerSaving] = useState(false);
  const [aiHelpLoading, setAiHelpLoading] = useState(false);
  const [aiHelpError, setAiHelpError] = useState<string | null>(null);

  const moderationMode =
    state.platformSettings.searchConfig?.userCommunityModerationMode ?? 'pending_decision';
  const activeMerchants = useMemo(
    () => state.merchants.filter((m) => m.status === 'active'),
    [state.merchants]
  );

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = communityFeedPosts.filter((p) => {
      if (!q) return true;
      const shop = p.merchantId ? state.merchants.find((m) => m.id === p.merchantId)?.name ?? '' : '';
      return `${p.title} ${p.content} ${p.authorName} ${p.topic ?? ''} ${shop}`
        .toLowerCase()
        .includes(q);
    });

    if (feedTab === 'top') {
      return [...list].sort(
        (a, b) => b.likesCount + b.commentsCount - (a.likesCount + a.commentsCount)
      );
    }
    if (feedTab === 'nearby') {
      return [...list].sort((a, b) => {
        const mA = a.merchantId ? state.merchants.find((m) => m.id === a.merchantId) : undefined;
        const mB = b.merchantId ? state.merchants.find((m) => m.id === b.merchantId) : undefined;
        const dA = mA ? getMerchantDistanceKm(mA, userCoordinates) : 999;
        const dB = mB ? getMerchantDistanceKm(mB, userCoordinates) : 999;
        return dA - dB;
      });
    }
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [communityFeedPosts, searchQuery, feedTab, state.merchants, userCoordinates]);

  const myPosts = userMeData?.myCommunityPosts ?? [];

  const handleToggleLike = async (post: CommunityPost) => {
    if (!userSession) {
      showToast('Please sign in to like community posts.');
      return;
    }
    const res = await userApiRequest(`/api/app/community/posts/${post.id}/like`, {
      method: 'POST',
    });
    if (!res.ok) {
      showToast(res.error ?? 'Could not update like.');
      return;
    }
    await Promise.all([refreshCommunityFeed(), refreshUserMe()]);
  };

  const openCommentsSheet = async (post: CommunityPost) => {
    setCommentsPost(post);
    setCommentsLoading(true);
    setReplyTo(null);
    const res = await userApiRequest<{ comments: CommunityComment[] }>(
      `/api/app/community/posts/${post.id}/comments`
    );
    setCommentsLoading(false);
    setCommentsList(res.ok && res.data ? res.data.comments : []);
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentsPost || !commentText.trim()) return;
    if (!userSession) {
      showToast('Please sign in to post comments.');
      return;
    }
    const res = await userApiRequest<{ comment: CommunityComment }>(
      `/api/app/community/posts/${commentsPost.id}/comments`,
      {
        method: 'POST',
        body: {
          content: commentText.trim(),
          parentCommentId: replyTo?.id,
        },
      }
    );
    if (!res.ok) {
      showToast(res.error ?? 'Could not add comment.');
      return;
    }
    setCommentText('');
    setReplyTo(null);
    await Promise.all([openCommentsSheet(commentsPost), refreshCommunityFeed()]);
  };

  const handleOpenAuthor = async (post: CommunityPost) => {
    if (post.authorType === 'merchant' && post.merchantId) {
      onOpenMerchant(post.merchantId);
      return;
    }
    setAuthorLoading(true);
    const res = await apiRequest<{ profile: PublicAuthorProfile }>(
      `/api/app/community/users/${post.authorId}`
    );
    setAuthorLoading(false);
    if (res.ok && res.data?.profile) {
      setAuthorProfile(res.data.profile);
    } else {
      showToast(res.error ?? 'Profile not available.');
    }
  };

  const handleShare = async (post: CommunityPost) => {
    const shareText = `${post.title} — on TopGo Community`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: post.title, text: shareText });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    void navigator.clipboard?.writeText(shareText);
    showToast('Post link summary copied to clipboard.');
  };

  const openReportModal = (post: CommunityPost) => {
    setReportPost(post);
    setReportReason(enabledReportReasons[0]?.name ?? '');
    setReportAdditionalDescription('');
    setReportError('');
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportPost) return;
    setReportError('');

    const activeUser =
      userSession?.user ??
      state.users.find((u) => u.id === state.currentUserId) ??
      state.users[0];
    const reporterName = activeUser?.name || 'Dara Sok';
    const reporterHandle = `@${reporterName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
    const ownerHandle = `@${reportPost.authorName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;

    const res = submitPrototypeReport({
      postId: reportPost.id,
      postTitle: reportPost.title,
      postDescription: reportPost.content,
      postMediaUrl: reportPost.media[0]?.thumbnailUrl || reportPost.media[0]?.url,
      postOwnerId: reportPost.authorId,
      postOwnerName: reportPost.authorName,
      postOwnerUsername: ownerHandle,
      reporterId: activeUser?.id || 'u_user',
      reporterName,
      reporterUsername: reporterHandle,
      reason: reportReason,
      additionalDescription: reportAdditionalDescription,
    });

    if (!res.ok) {
      setReportError(res.error ?? 'Failed to submit report.');
      return;
    }

    setReportPost(null);
    setReportReason('');
    setReportAdditionalDescription('');
    setReportError('');
  };

  const openNewComposer = () => {
    setEditingPostId(null);
    setDraftTitle('');
    setDraftContent('');
    setDraftTopic(COMMUNITY_TOPICS[0]);
    setDraftMerchantId('');
    setDraftVisitRating(5);
    setDraftMedia([]);
    setComposerError(null);
    setAiHelpError(null);
    setComposerOpen(true);
  };

  const openEditDraft = (post: CommunityPost) => {
    setEditingPostId(post.id);
    setDraftTitle(post.title === 'Untitled Draft' ? '' : post.title);
    setDraftContent(post.content);
    setDraftTopic(post.topic || COMMUNITY_TOPICS[0]);
    setDraftMerchantId(post.merchantId || '');
    setDraftVisitRating(post.visitRating ?? 5);
    setDraftMedia(post.media);
    setComposerError(null);
    setAiHelpError(null);
    setComposerOpen(true);
  };

  const readFileAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read media file.'));
      reader.readAsDataURL(file);
    });

  const getVideoDurationSec = (file: File): Promise<number> =>
    new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const vid = document.createElement('video');
      vid.preload = 'metadata';
      vid.onloadedmetadata = () => {
        const dur = vid.duration;
        URL.revokeObjectURL(url);
        resolve(dur);
      };
      vid.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Unable to read video duration metadata.'));
      };
      vid.src = url;
    });

  const handleSelectMediaFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setComposerError(null);
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    if (draftMedia.length + files.length > MAX_MEDIA) {
      setComposerError(`Maximum ${MAX_MEDIA} images and videos combined per post.`);
      return;
    }

    const added: LocalMediaDraft[] = [];
    for (const file of files) {
      if (file.size >= MAX_MEDIA_BYTES) {
        setComposerError(`"${file.name}" exceeds the 20 MB per-file limit.`);
        return;
      }
      const isVideo = file.type.startsWith('video/');
      const isImage = file.type.startsWith('image/');
      if (!isVideo && !isImage) {
        setComposerError(`Unsupported file type "${file.name}". Choose an image or video.`);
        return;
      }
      let durationSec: number | undefined;
      if (isVideo) {
        try {
          durationSec = await getVideoDurationSec(file);
          if (durationSec > MAX_VIDEO_SEC) {
            setComposerError(`Video "${file.name}" is ${Math.ceil(durationSec)}s (must be under 60s).`);
            return;
          }
        } catch (err) {
          setComposerError(err instanceof Error ? err.message : 'Invalid video file.');
          return;
        }
      }
      const dataUrl = await readFileAsDataUrl(file);
      added.push({
        id: `cm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: isVideo ? 'video' : 'image',
        url: dataUrl,
        caption: file.name,
        durationSec: durationSec ? Math.round(durationSec) : undefined,
        sizeBytes: file.size,
      });
    }
    setDraftMedia((prev) => [...prev, ...added]);
  };

  const handleAiHelpWrite = async () => {
    setAiHelpError(null);
    if (!draftTitle.trim() && !draftContent.trim()) {
      setAiHelpError('Type a few words or a draft title first so AI can polish it.');
      return;
    }
    setAiHelpLoading(true);
    const res = await userApiRequest<{
      suggestedTitle: string;
      suggestedContent: string;
      suggestedTopic: string;
      model: string;
    }>('/api/app/ai/help-write', {
      method: 'POST',
      body: {
        title: draftTitle,
        content: draftContent,
        language,
        topic: draftTopic,
        merchantId: draftMerchantId || undefined,
      },
    });
    setAiHelpLoading(false);
    if (!res.ok || !res.data) {
      setAiHelpError(res.error ?? 'AI writing assistant is unavailable.');
      return;
    }
    if (res.data.suggestedTitle) setDraftTitle(res.data.suggestedTitle.slice(0, 60));
    if (res.data.suggestedContent) setDraftContent(res.data.suggestedContent);
    if (res.data.suggestedTopic) setDraftTopic(res.data.suggestedTopic);
    showToast(`Polished with ${res.data.model}.`);
  };

  const handleSaveOrPublishPost = async (saveAsDraft: boolean) => {
    setComposerError(null);
    if (!userSession) {
      setComposerError('Please sign in to create posts.');
      return;
    }
    if (draftTitle.trim().length > 60) {
      setComposerError('Title must be 60 characters or fewer.');
      return;
    }
    if (!saveAsDraft && (!draftTitle.trim() || !draftContent.trim())) {
      setComposerError('Title and content are required before posting.');
      return;
    }

    setComposerSaving(true);
    const payload = {
      title: draftTitle.trim(),
      content: draftContent.trim(),
      topic: draftTopic,
      merchantId: draftMerchantId || undefined,
      visitRating: draftVisitRating,
      media: draftMedia,
      saveAsDraft,
    };

    const res = editingPostId
      ? await userApiRequest<{ post: CommunityPost }>(
          `/api/app/community/posts/${editingPostId}`,
          { method: 'PATCH', body: payload }
        )
      : await userApiRequest<{ post: CommunityPost }>('/api/app/community/posts', {
          method: 'POST',
          body: payload,
        });
    setComposerSaving(false);

    if (!res.ok || !res.data?.post) {
      setComposerError(res.error ?? 'Failed to save community post.');
      return;
    }

    setComposerOpen(false);
    await Promise.all([refreshCommunityFeed(), refreshUserMe()]);
    if (saveAsDraft) {
      setViewMode('my_posts');
      showToast('Saved to My Drafts.');
    } else if (res.data.post.status === 'pending_review') {
      setViewMode('my_posts');
      showToast('Submitted for Platform moderation review.');
    } else {
      setViewMode('feed');
      showToast('Published to TopGo Community!');
    }
  };

  const handleDeleteDraft = async (postId: string) => {
    const res = await userApiRequest(`/api/app/community/posts/${postId}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      showToast(res.error ?? 'Failed to delete draft.');
      return;
    }
    await refreshUserMe();
    showToast('Draft deleted.');
  };

  const wordCount = computeWordCount(draftContent);

  return (
    <div className="px-3.5 pt-3 space-y-3.5">
      {/* Top Action Strip */}
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex p-1 rounded-xl bg-slate-200/80">
          <button
            type="button"
            onClick={() => setViewMode('feed')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              viewMode === 'feed' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            {t(language, 'community')}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('my_posts')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              viewMode === 'my_posts' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            {t(language, 'myPosts')} ({myPosts.length})
          </button>
        </div>

        <button
          type="button"
          onClick={openNewComposer}
          className="h-9 px-3 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t(language, 'createPost')}</span>
        </button>
      </div>

      {viewMode === 'feed' && (
        <>
          {/* Search + Feed Tabs (New / Nearby / Top Posts) */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search posts, topics, or shops..."
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
              />
            </div>

            <div className="grid grid-cols-3 gap-1.5 bg-slate-200/70 p-1 rounded-xl">
              {(
                [
                  { id: 'new', label: t(language, 'newPosts') },
                  { id: 'nearby', label: t(language, 'nearbyPosts') },
                  { id: 'top', label: t(language, 'topPosts') },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFeedTab(tab.id)}
                  className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    feedTab === tab.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Community Posts Feed */}
          {filteredPosts.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-xs text-slate-500">
              No published community posts match your filter.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPosts.map((post) => {
                const relatedShop = post.merchantId
                  ? state.merchants.find((m) => m.id === post.merchantId)
                  : undefined;
                return (
                  <article
                    key={post.id}
                    className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs p-3.5 space-y-3"
                  >
                    {/* Author Header */}
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => void handleOpenAuthor(post)}
                        className="flex items-center gap-2.5 text-left cursor-pointer min-w-0"
                      >
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                            post.authorType === 'merchant'
                              ? 'bg-green-100 text-green-700'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {post.authorType === 'merchant' ? (
                            <Store className="w-4 h-4" />
                          ) : (
                            <UserIcon className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-slate-900 truncate">
                              {post.authorName}
                            </span>
                            {post.authorType === 'merchant' && (
                              <span className="px-1.5 py-0.5 rounded-md bg-green-600 text-white text-[10px] font-bold">
                                {t(language, 'merchantOfficial')}
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-400">{post.createdAt}</p>
                        </div>
                      </button>

                      {post.visitRating && (
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700 text-xs font-bold tabular-nums shrink-0">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          {post.visitRating}
                        </span>
                      )}
                    </div>

                    {/* Title, Content & Topic */}
                    <div className="space-y-1.5">
                      <h3 className="font-display font-bold text-sm text-slate-900">
                        {post.title}
                      </h3>
                      <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                        {post.content}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {post.topic && (
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-semibold text-slate-600">
                            #{post.topic}
                          </span>
                        )}
                        {relatedShop && (
                          <button
                            type="button"
                            onClick={() => onOpenMerchant(relatedShop.id)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-green-50 text-[10px] font-semibold text-green-700 cursor-pointer"
                          >
                            <MapPin className="w-3 h-3" />
                            <span>{relatedShop.name}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Media Gallery */}
                    {post.media.length > 0 && (
                      <div
                        className={`grid gap-1.5 ${
                          post.media.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                        }`}
                      >
                        {post.media.slice(0, 4).map((m, idx) => (
                          <div
                            key={m.id}
                            className={`relative rounded-xl overflow-hidden bg-slate-100 ${
                              post.media.length === 1 ? 'h-48' : 'h-32'
                            }`}
                          >
                            {m.type === 'video' ? (
                              m.url.startsWith('data:video/') || m.url.endsWith('.mp4') ? (
                                <video
                                  src={m.url}
                                  controls
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full relative">
                                  <SafeImage src={m.thumbnailUrl || m.url} alt={m.caption || post.title} />
                                  <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/75 text-white text-[10px] font-bold inline-flex items-center gap-1">
                                    <Film className="w-3 h-3" />
                                    {m.durationSec ? `${m.durationSec}s` : 'Video'}
                                  </span>
                                </div>
                              )
                            ) : (
                              <SafeImage src={m.url} alt={m.caption || post.title} />
                            )}
                            {idx === 3 && post.media.length > 4 && (
                              <div className="absolute inset-0 bg-black/50 text-white font-bold text-sm flex items-center justify-center">
                                +{post.media.length - 4}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Action Bar: Like, Comment, Share, Report */}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => void handleToggleLike(post)}
                          className={`inline-flex items-center gap-1 font-semibold cursor-pointer ${
                            post.likedByCurrentUser ? 'text-rose-600' : 'text-slate-600'
                          }`}
                        >
                          <Heart
                            className={`w-4 h-4 ${
                              post.likedByCurrentUser ? 'fill-rose-500 text-rose-500' : ''
                            }`}
                          />
                          <span className="tabular-nums">{post.likesCount}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void openCommentsSheet(post)}
                          className="inline-flex items-center gap-1 font-semibold text-slate-600 cursor-pointer"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span className="tabular-nums">{post.commentsCount}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleShare(post)}
                          aria-label={t(language, 'share')}
                          className="inline-flex items-center gap-1 font-semibold text-slate-600 cursor-pointer"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => openReportModal(post)}
                        aria-label={t(language, 'report')}
                        className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        <span>{t(language, 'report')}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* MY POSTS & DRAFTS */}
      {viewMode === 'my_posts' && (
        <div className="space-y-3">
          {moderationMode !== 'auto_publish_with_reports' && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
              Platform Community Policy:{' '}
              {moderationMode === 'pending_decision'
                ? 'Normal-user posts enter moderation review queue while Platform Admin finalizes auto-publish policy.'
                : 'Manual review enabled before public listing.'}
            </div>
          )}

          {myPosts.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-3">
              <p className="text-xs text-slate-500">You have not created any community posts or drafts yet.</p>
              <button
                type="button"
                onClick={openNewComposer}
                className="px-4 py-2 rounded-xl bg-green-600 text-white text-xs font-bold cursor-pointer"
              >
                {t(language, 'createPost')}
              </button>
            </div>
          ) : (
            myPosts.map((post) => (
              <div
                key={post.id}
                className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display font-bold text-sm text-slate-900">
                      {post.title}
                    </h3>
                    <p className="text-[10px] text-slate-400 mt-0.5">Updated {post.updatedAt}</p>
                  </div>
                  <StatusLabel status={post.status} />
                </div>

                {post.content && (
                  <p className="text-xs text-slate-600 line-clamp-2">{post.content}</p>
                )}

                {post.rejectionReason && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                    Rejection note: {post.rejectionReason}
                  </div>
                )}

                {(post.status === 'draft' || post.status === 'rejected') && (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openEditDraft(post)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    {post.status === 'draft' && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteDraft(post.id)}
                        className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* POST COMPOSER / DRAFT EDITOR */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label={t(language, 'createPost')}
        >
          <div className="bg-white w-full max-w-md h-[90vh] sm:h-[85vh] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-slate-900">
                {editingPostId ? 'Edit Draft / Post' : t(language, 'createPost')}
              </h2>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="Close composer"
                className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 flex-1 overflow-y-auto space-y-3.5">
              {composerError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {composerError}
                </div>
              )}

              {/* Title <= 60 chars */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>Title</span>
                  <span className="tabular-nums text-[11px] text-slate-400">
                    {draftTitle.length}/60
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={60}
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder="Share a quick headline..."
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              {/* Shop + Topic */}
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs font-semibold text-slate-700 space-y-1">
                  <span>Related Shop (Optional)</span>
                  <select
                    value={draftMerchantId}
                    onChange={(e) => setDraftMerchantId(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-xl border border-slate-300 text-xs bg-white"
                  >
                    <option value="">None</option>
                    {activeMerchants.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-xs font-semibold text-slate-700 space-y-1">
                  <span>Topic</span>
                  <select
                    value={draftTopic}
                    onChange={(e) => setDraftTopic(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-xl border border-slate-300 text-xs bg-white"
                  >
                    {COMMUNITY_TOPICS.map((tp) => (
                      <option key={tp} value={tp}>
                        {tp}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Visit Rating */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">Visit Rating</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setDraftVisitRating(n)}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          draftVisitRating >= n
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Content + AI Help Me Write */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    Story ({wordCount} words)
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleAiHelpWrite()}
                    disabled={aiHelpLoading}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    {aiHelpLoading ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Sparkles className="w-3 h-3 text-green-400" />
                    )}
                    <span>{t(language, 'aiHelpWrite')}</span>
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={draftContent}
                  onChange={(e) => setDraftContent(e.target.value)}
                  placeholder="Write about your experience, food, service, or deal tips..."
                  className="w-full p-3 rounded-xl border border-slate-300 text-xs"
                />
                {aiHelpError && (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
                    {aiHelpError}
                  </div>
                )}
              </div>

              {/* Media Upload (<= 9 combined, < 20 MB, videos < 60s) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    Photos & Videos ({draftMedia.length}/{MAX_MEDIA})
                  </span>
                  <label className="px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 cursor-pointer">
                    <ImageIcon className="w-3.5 h-3.5 text-green-700" />
                    <span>Add Media</span>
                    <input
                      type="file"
                      accept="image/*,video/*"
                      multiple
                      onChange={(e) => void handleSelectMediaFiles(e)}
                      className="hidden"
                    />
                  </label>
                </div>
                <p className="text-[10px] text-slate-400">
                  Up to 9 photos & videos combined · Max 20 MB each · Videos under 60s
                </p>

                {draftMedia.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {draftMedia.map((m) => (
                      <div
                        key={m.id}
                        className="relative h-20 rounded-xl overflow-hidden bg-slate-100 border border-slate-200"
                      >
                        {m.type === 'video' ? (
                          <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-white text-[10px]">
                            <Film className="w-4 h-4 mb-0.5" />
                            <span>{m.durationSec ?? '?'}s</span>
                          </div>
                        ) : (
                          <SafeImage src={m.url} alt={m.caption || 'Media preview'} />
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setDraftMedia((prev) => prev.filter((item) => item.id !== m.id))
                          }
                          aria-label="Remove media"
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="px-4 py-3 border-t border-slate-200 flex gap-2 bg-slate-50">
              <button
                type="button"
                disabled={composerSaving}
                onClick={() => void handleSaveOrPublishPost(true)}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 cursor-pointer"
              >
                {t(language, 'saveDraft')}
              </button>
              <button
                type="button"
                disabled={composerSaving}
                onClick={() => void handleSaveOrPublishPost(false)}
                className="flex-1 py-2.5 rounded-xl bg-green-600 text-white text-xs font-bold cursor-pointer"
              >
                {composerSaving ? 'Submitting...' : t(language, 'publishPost')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* COMMENTS & REPLIES SHEET */}
      {commentsPost && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label={t(language, 'comments')}
        >
          <div className="bg-white w-full max-w-md h-[78vh] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-sm text-slate-900 truncate pr-4">
                {t(language, 'comments')} · {commentsPost.title}
              </h2>
              <button
                type="button"
                onClick={() => setCommentsPost(null)}
                className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 flex-1 overflow-y-auto space-y-3">
              {commentsLoading ? (
                <div className="py-10 flex justify-center">
                  <Loader2 className="w-5 h-5 animate-spin text-green-600" />
                </div>
              ) : commentsList.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500">
                  No comments yet. Start the conversation!
                </p>
              ) : (
                commentsList
                  .filter((c) => !c.parentCommentId)
                  .map((c) => {
                    const replies = commentsList.filter((r) => r.parentCommentId === c.id);
                    return (
                      <div key={c.id} className="space-y-2">
                        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-slate-900">{c.authorName}</span>
                            <span className="text-slate-400">{c.createdAt}</span>
                          </div>
                          <p className="text-xs text-slate-700">{c.content}</p>
                          <button
                            type="button"
                            onClick={() => setReplyTo(c)}
                            className="text-[11px] font-semibold text-green-700 cursor-pointer"
                          >
                            {t(language, 'reply')}
                          </button>
                        </div>

                        {replies.length > 0 && (
                          <div className="pl-5 space-y-1.5">
                            {replies.map((rep) => (
                              <div
                                key={rep.id}
                                className="rounded-xl bg-white border border-slate-200 p-2.5 space-y-0.5"
                              >
                                <div className="flex items-center justify-between text-[10px]">
                                  <span className="font-bold text-slate-800">{rep.authorName}</span>
                                  <span className="text-slate-400">{rep.createdAt}</span>
                                </div>
                                <p className="text-xs text-slate-700">{rep.content}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
              )}
            </div>

            <form
              onSubmit={(e) => void handlePostComment(e)}
              className="p-3 border-t border-slate-200 bg-white space-y-1.5"
            >
              {replyTo && (
                <div className="flex items-center justify-between text-[11px] text-green-700 bg-green-50 px-2.5 py-1 rounded-lg">
                  <span>Replying to {replyTo.authorName}</span>
                  <button
                    type="button"
                    onClick={() => setReplyTo(null)}
                    className="font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a comment..."
                  className="flex-1 h-10 px-3 rounded-xl border border-slate-300 text-xs"
                />
                <button
                  type="submit"
                  disabled={!commentText.trim()}
                  aria-label="Send comment"
                  className="w-10 h-10 rounded-xl bg-green-600 disabled:bg-slate-300 text-white flex items-center justify-center cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AUTHOR PUBLIC PROFILE SHEET */}
      {(authorProfile || authorLoading) && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Community Member Profile"
        >
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 border border-slate-200 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-slate-900">Member Profile</h2>
              <button
                type="button"
                onClick={() => setAuthorProfile(null)}
                className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {authorLoading ? (
              <div className="py-8 flex justify-center">
                <Loader2 className="w-5 h-5 animate-spin text-green-600" />
              </div>
            ) : authorProfile ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-green-100 text-green-700 font-display font-bold flex items-center justify-center text-base">
                    {authorProfile.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-display font-bold text-sm text-slate-900">
                      {authorProfile.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {authorProfile.city} · Joined {authorProfile.joinedAt}
                    </p>
                  </div>
                </div>
                {authorProfile.profileVisibility === 'private' ? (
                  <p className="p-3 rounded-xl bg-slate-50 text-xs text-slate-500">
                    This member has set their profile activity to private.
                  </p>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-500">
                      Published Posts ({authorProfile.posts.length})
                    </p>
                    {authorProfile.posts.map((p) => (
                      <div key={p.id} className="p-3 rounded-xl border border-slate-200 space-y-1">
                        <p className="text-xs font-bold text-slate-900">{p.title}</p>
                        <p className="text-xs text-slate-600 line-clamp-2">{p.content}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* REPORT POST MODAL */}
      {reportPost && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Report Community Post"
        >
          <form
            onSubmit={handleReportSubmit}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-3.5 border border-slate-200 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-slate-900 inline-flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>Report Post</span>
              </h2>
              <button
                type="button"
                onClick={() => setReportPost(null)}
                aria-label="Close report modal"
                className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Reporting <strong className="text-slate-800">"{reportPost.title}"</strong>
            </p>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700">
                Select a reason
              </p>
              {enabledReportReasons.length === 0 ? (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  No report reasons are currently available. Please try again later.
                </div>
              ) : (
                <div className="space-y-1.5" role="radiogroup" aria-label="Report reasons">
                  {enabledReportReasons.map((reasonObj) => {
                    const selected = reportReason === reasonObj.name;
                    return (
                      <label
                        key={reasonObj.id}
                        className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                          selected
                            ? 'border-green-600 bg-green-50/70 text-slate-900 font-semibold'
                            : 'border-slate-200 hover:border-slate-300 text-slate-700'
                        }`}
                      >
                        <input
                          type="radio"
                          name="community_report_reason"
                          value={reasonObj.name}
                          checked={selected}
                          onChange={() => {
                            setReportReason(reasonObj.name);
                            setReportError('');
                          }}
                          className="accent-green-600"
                        />
                        <span>{reasonObj.name}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label
                htmlFor="community-report-notes"
                className="block text-xs font-semibold text-slate-700"
              >
                Additional details (Optional)
              </label>
              <textarea
                id="community-report-notes"
                rows={2}
                value={reportAdditionalDescription}
                onChange={(e) => setReportAdditionalDescription(e.target.value)}
                placeholder="Share any extra context for our moderation team..."
                className="w-full p-3 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-green-600"
              />
            </div>

            {reportError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                {reportError}
              </div>
            )}

            <button
              type="submit"
              disabled={enabledReportReasons.length === 0 || !reportReason}
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-bold cursor-pointer"
            >
              Submit Report
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
