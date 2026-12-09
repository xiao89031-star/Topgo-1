import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Film,
  Flag,
  Heart,
  Image as ImageIcon,
  Loader2,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Play,
  Plus,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useLoyaltyPrototype } from '../../context/LoyaltyPrototypeContext';
import {
  FIXED_OTHER_REPORT_REASON,
  useReportPrototype,
} from '../../context/ReportPrototypeContext';
import { useTopGo } from '../../context/TopGoContext';
import { IMG } from '../../data/seed';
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

interface FeedCommentPrototype {
  id: string;
  authorName: string;
  authorAvatar: string;
  createdAt: string;
  originalText: string;
  translatedText: { en: string; zh: string; km: string };
}

interface FeedRichPost extends CommunityPost {
  authorAvatar: string;
  savedCount: number;
  savedByCurrentUser?: boolean;
  followedAuthor?: boolean;
  relativeTime?: string;
  seedComments?: FeedCommentPrototype[];
}

// Prototype visual showcase posts supplementing live backend posts (UI Prototype Only)
const PROTOTYPE_FEED_SHOWCASE: FeedRichPost[] = [
  {
    id: 'feed_p_01',
    authorType: 'user',
    authorId: 'u_xiaoling',
    authorName: 'Xiao Ling',
    authorAvatar: IMG.roastery,
    merchantId: 'm_malis',
    title: 'Great food, relaxed atmosphere',
    content:
      'We shared a few dishes at The Genz & Malis Courtyard. The food was fresh and well seasoned, and the staff were friendly. A lovely place for a relaxed dinner with friends.',
    topic: 'Food & Dining',
    visitRating: 5,
    media: [
      { id: 'fp_m1', type: 'image', url: IMG.bannerDining, caption: 'BBQ & grill platter' },
      { id: 'fp_m2', type: 'image', url: IMG.malis, caption: 'Courtyard signature dishes' },
      { id: 'fp_m3', type: 'image', url: IMG.hotel, caption: 'Evening seating' },
      { id: 'fp_m4', type: 'image', url: IMG.roastery, caption: 'Dessert & coffee' },
      { id: 'fp_m5', type: 'image', url: IMG.spa, caption: 'Night ambiance' },
    ],
    likesCount: 128,
    commentsCount: 5,
    savedCount: 24,
    likedByCurrentUser: false,
    savedByCurrentUser: false,
    status: 'published',
    statusHistory: [],
    createdAt: '2026-12-06 19:30',
    updatedAt: '2026-12-06 19:30',
    relativeTime: 'A month ago',
    seedComments: [
      {
        id: 'fc_1',
        authorName: 'Sreymom P.',
        authorAvatar: IMG.spa,
        createdAt: '18 Nov 2026',
        originalText: 'ជ្រូកអាំងឆ្ងាញ់ណាស់ តម្លៃសមរម្យ។ បុគ្គលិករួសរាយ។',
        translatedText: {
          en: 'The grilled pork is delicious and reasonably priced. Friendly staff too.',
          zh: '烤肉非常美味，价格实惠，服务员也很热情。',
          km: 'ជ្រូកអាំងឆ្ងាញ់ណាស់ តម្លៃសមរម្យ។ បុគ្គលិករួសរាយ។',
        },
      },
      {
        id: 'fc_2',
        authorName: 'Chun Ming',
        authorAvatar: IMG.hotel,
        createdAt: '18 Nov 2026',
        originalText: '味道不错，就是晚上七点后要等位。',
        translatedText: {
          en: 'Tastes great, though you may need to wait for a table after 7 PM.',
          zh: '味道不错，就是晚上七点后要等位。',
          km: 'រសជាតិឆ្ងាញ់ គ្រាន់តែក្រោយម៉ោង ៧ យប់ត្រូវរង់ចាំតុបន្តិច។',
        },
      },
    ],
  },
  {
    id: 'feed_p_02',
    authorType: 'user',
    authorId: 'u_kang',
    authorName: 'Kang',
    authorAvatar: IMG.mall,
    merchantId: 'm_brown',
    title: 'Weekend brunch & iced latte reel',
    content:
      'Stopped by for morning iced coffee and pastries with friends — super bright courtyard and quiet tables.',
    topic: 'Specialty Coffee',
    visitRating: 5,
    media: [
      {
        id: 'fp_m6',
        type: 'video',
        url: IMG.roastery,
        thumbnailUrl: IMG.roastery,
        durationSec: 22,
        caption: 'Brunch & coffee video',
      },
      { id: 'fp_m7', type: 'image', url: IMG.bannerDining, caption: 'Brunch spread' },
    ],
    likesCount: 18,
    commentsCount: 3,
    savedCount: 9,
    likedByCurrentUser: false,
    savedByCurrentUser: false,
    status: 'published',
    statusHistory: [],
    createdAt: '2026-12-05 11:15',
    updatedAt: '2026-12-05 11:15',
    relativeTime: '2 days ago',
    seedComments: [
      {
        id: 'fc_3',
        authorName: 'Sreymom P.',
        authorAvatar: IMG.spa,
        createdAt: '05 Dec 2026',
        originalText: 'កាហ្វេទឹកដោះគោត្រជាក់ឆ្ងាញ់ខ្លាំងណាស់!',
        translatedText: {
          en: 'Their iced milk coffee is super refreshing!',
          zh: '他们家的冰拿铁非常清爽好喝！',
          km: 'កាហ្វេទឹកដោះគោត្រជាក់ឆ្ងាញ់ខ្លាំងណាស់!',
        },
      },
    ],
  },
  {
    id: 'feed_p_03',
    authorType: 'user',
    authorId: 'u_sokkheng',
    authorName: 'Sokkheng',
    authorAvatar: IMG.hotel,
    merchantId: 'm_bodia',
    title: 'Blueberry pancakes & herbal tea afternoon',
    content:
      'Perfect rainy afternoon treat before a spa session. Soft pancakes with warm honey syrup.',
    topic: 'Weekend Spots',
    visitRating: 4,
    media: [
      {
        id: 'fp_m8',
        type: 'video',
        url: IMG.spa,
        thumbnailUrl: IMG.spa,
        durationSec: 18,
        caption: 'Afternoon cafe clip',
      },
    ],
    likesCount: 18,
    commentsCount: 2,
    savedCount: 14,
    likedByCurrentUser: false,
    savedByCurrentUser: true,
    status: 'published',
    statusHistory: [],
    createdAt: '2026-12-04 16:40',
    updatedAt: '2026-12-04 16:40',
    relativeTime: '3 days ago',
  },
  {
    id: 'feed_p_04',
    authorType: 'user',
    authorId: 'u_chunming',
    authorName: 'Chunming',
    authorAvatar: IMG.bannerDining,
    merchantId: 'm_malis',
    title: 'Fresh oysters & Kampot lime sauce',
    content:
      'Ordered the chilled oyster platter for sharing. Super fresh and pairs well with crispy sourdough.',
    topic: 'Food & Dining',
    visitRating: 5,
    media: [
      { id: 'fp_m9', type: 'image', url: IMG.malis, caption: 'Chilled seafood platter' },
      { id: 'fp_m10', type: 'image', url: IMG.bannerDining, caption: 'Table spread' },
    ],
    likesCount: 54,
    commentsCount: 4,
    savedCount: 17,
    likedByCurrentUser: false,
    savedByCurrentUser: false,
    status: 'published',
    statusHistory: [],
    createdAt: '2026-12-03 20:10',
    updatedAt: '2026-12-03 20:10',
    relativeTime: '4 days ago',
  },
];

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
  const { activeLoyaltyUser } = useLoyaltyPrototype();
  const { enabledReportReasons, submitPrototypeReport } = useReportPrototype();

  // Feed Header Tabs (Nearby | Popular | New post) & Filter Chips (All reviews | Photos | Videos | Saved | My posts)
  const [feedTab, setFeedTab] = useState<'nearby' | 'popular' | 'new'>('popular');
  const [mediaFilter, setMediaFilter] = useState<
    'all' | 'photos' | 'videos' | 'saved' | 'my_posts'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Local Prototype Interaction State (Likes, Saved, Following, Local Comments, Translations)
  const [likedOverrides, setLikedOverrides] = useState<Record<string, boolean>>({});
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({
    feed_p_03: true,
  });
  const [followedAuthors, setFollowedAuthors] = useState<Record<string, boolean>>({});
  const [localCommentsByPost, setLocalCommentsByPost] = useState<
    Record<string, FeedCommentPrototype[]>
  >({});
  const [translatedCommentIds, setTranslatedCommentIds] = useState<Record<string, boolean>>({});

  // Immersive Full-Screen View (Screenshot 2) & Full Post Detail View (Screenshot 3 & 4)
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const [detailMode, setDetailMode] = useState<'immersive' | 'detail'>('immersive');
  const [mediaSlideIdx, setMediaSlideIdx] = useState(0);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  // Comment input (on immersive & full detail bar)
  const [inlineCommentText, setInlineCommentText] = useState('');
  const [apiCommentsList, setApiCommentsList] = useState<CommunityComment[]>([]);
  const [apiCommentsLoading, setApiCommentsLoading] = useState(false);

  // Author public profile sheet
  const [authorProfile, setAuthorProfile] = useState<PublicAuthorProfile | null>(null);
  const [authorLoading, setAuthorLoading] = useState(false);

  // Report Post Bottom Sheet (Screenshot 4 — Frames 373, 374, 375)
  const [reportPost, setReportPost] = useState<FeedRichPost | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportAdditionalDescription, setReportAdditionalDescription] = useState('');
  const [reportError, setReportError] = useState('');
  const [reportSubmittedSuccess, setReportSubmittedSuccess] = useState(false);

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

  // Merge backend published posts + showcase prototype posts so Feed always renders rich 2-column grid
  const allFeedPosts = useMemo<FeedRichPost[]>(() => {
    const liveEnriched: FeedRichPost[] = communityFeedPosts.map((p, idx) => ({
      ...p,
      authorAvatar:
        p.authorType === 'merchant'
          ? (() => {
              const merchant = state.merchants.find((m) => m.id === p.merchantId);
              return (
                merchant?.photos.find((ph) => ph.id === merchant.coverPhotoId)?.url ??
                merchant?.photos[0]?.url ??
                IMG.malis
              );
            })()
          : idx % 2 === 0
          ? IMG.roastery
          : IMG.spa,
      visitRating: p.visitRating ?? 5,
      savedCount: 12 + idx * 4,
      relativeTime: p.createdAt,
    }));

    const existingIds = new Set(liveEnriched.map((p) => p.id));
    const combined = [
      ...PROTOTYPE_FEED_SHOWCASE.filter((p) => !existingIds.has(p.id)),
      ...liveEnriched,
    ];

    return combined.map((p) => {
      const overrideLiked = likedOverrides[p.id];
      const baseLiked = Boolean(p.likedByCurrentUser);
      const isLiked = overrideLiked !== undefined ? overrideLiked : baseLiked;
      const likeDelta =
        overrideLiked !== undefined && overrideLiked !== baseLiked
          ? overrideLiked
            ? 1
            : -1
          : 0;

      const isSaved =
        savedIds[p.id] !== undefined ? savedIds[p.id] : Boolean(p.savedByCurrentUser);
      const saveDelta =
        savedIds[p.id] !== undefined && savedIds[p.id] !== Boolean(p.savedByCurrentUser)
          ? savedIds[p.id]
            ? 1
            : -1
          : 0;

      const extraComments = localCommentsByPost[p.id]?.length ?? 0;

      return {
        ...p,
        likedByCurrentUser: isLiked,
        likesCount: Math.max(0, p.likesCount + likeDelta),
        savedByCurrentUser: isSaved,
        savedCount: Math.max(0, p.savedCount + saveDelta),
        commentsCount: p.commentsCount + extraComments,
        followedAuthor: Boolean(followedAuthors[p.authorId]),
      };
    });
  }, [
    communityFeedPosts,
    state.merchants,
    likedOverrides,
    savedIds,
    followedAuthors,
    localCommentsByPost,
  ]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allFeedPosts.filter((p) => {
      if (mediaFilter === 'photos' && !p.media.some((m) => m.type === 'image')) {
        return false;
      }
      if (mediaFilter === 'videos' && !p.media.some((m) => m.type === 'video')) {
        return false;
      }
      if (mediaFilter === 'saved' && !p.savedByCurrentUser) {
        return false;
      }
      if (!q) return true;
      const shop = p.merchantId
        ? state.merchants.find((m) => m.id === p.merchantId)?.name ?? ''
        : '';
      return `${p.title} ${p.content} ${p.authorName} ${p.topic ?? ''} ${shop}`
        .toLowerCase()
        .includes(q);
    });

    if (feedTab === 'popular') {
      return [...list].sort(
        (a, b) => b.likesCount + b.commentsCount - (a.likesCount + a.commentsCount)
      );
    }
    if (feedTab === 'nearby') {
      return [...list].sort((a, b) => {
        const mA = a.merchantId
          ? state.merchants.find((m) => m.id === a.merchantId)
          : undefined;
        const mB = b.merchantId
          ? state.merchants.find((m) => m.id === b.merchantId)
          : undefined;
        const dA = mA ? getMerchantDistanceKm(mA, userCoordinates) : 999;
        const dB = mB ? getMerchantDistanceKm(mB, userCoordinates) : 999;
        return dA - dB;
      });
    }
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [allFeedPosts, mediaFilter, searchQuery, feedTab, state.merchants, userCoordinates]);

  const activePost = useMemo(
    () => (activePostId ? allFeedPosts.find((p) => p.id === activePostId) ?? null : null),
    [allFeedPosts, activePostId]
  );

  const myPosts = userMeData?.myCommunityPosts ?? [];
  const activeUser =
    userSession?.user ??
    state.users.find((u) => u.id === state.currentUserId) ??
    state.users[0];
  const userPointsDisplay = activeLoyaltyUser?.availablePoints ?? 470;

  // --------------------------------------------------------------------------
  // Interactions
  // --------------------------------------------------------------------------

  const handleToggleLike = async (post: FeedRichPost) => {
    const nextLiked = !post.likedByCurrentUser;
    setLikedOverrides((prev) => ({ ...prev, [post.id]: nextLiked }));

    if (!post.id.startsWith('feed_p_') && userSession) {
      const res = await userApiRequest(`/api/app/community/posts/${post.id}/like`, {
        method: 'POST',
      });
      if (res.ok) {
        await Promise.all([refreshCommunityFeed(), refreshUserMe()]);
      }
    }
  };

  const handleToggleSave = (post: FeedRichPost) => {
    const next = !post.savedByCurrentUser;
    setSavedIds((prev) => ({ ...prev, [post.id]: next }));
    showToast(next ? 'Saved to your Feed bookmarks.' : 'Removed from Saved.');
  };

  const handleToggleFollow = (authorId: string, authorName: string) => {
    const next = !followedAuthors[authorId];
    setFollowedAuthors((prev) => ({ ...prev, [authorId]: next }));
    showToast(next ? `Following ${authorName}` : `Unfollowed ${authorName}`);
  };

  const openPostViewer = async (post: FeedRichPost, mode: 'immersive' | 'detail') => {
    setActivePostId(post.id);
    setDetailMode(mode);
    setMediaSlideIdx(0);
    setMoreMenuOpen(false);
    setInlineCommentText('');

    if (!post.id.startsWith('feed_p_')) {
      setApiCommentsLoading(true);
      const res = await userApiRequest<{ comments: CommunityComment[] }>(
        `/api/app/community/posts/${post.id}/comments`
      );
      setApiCommentsLoading(false);
      setApiCommentsList(res.ok && res.data ? res.data.comments : []);
    } else {
      setApiCommentsList([]);
    }
  };

  const handleInlineCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePost || !inlineCommentText.trim()) return;
    const text = inlineCommentText.trim();

    if (!activePost.id.startsWith('feed_p_') && userSession) {
      const res = await userApiRequest<{ comment: CommunityComment }>(
        `/api/app/community/posts/${activePost.id}/comments`,
        { method: 'POST', body: { content: text } }
      );
      if (res.ok) {
        setInlineCommentText('');
        await openPostViewer(activePost, detailMode);
        await refreshCommunityFeed();
        return;
      }
    }

    const newComment: FeedCommentPrototype = {
      id: `fc_local_${Date.now()}`,
      authorName: activeUser?.name || 'Dara Sok',
      authorAvatar: IMG.roastery,
      createdAt: 'Just now',
      originalText: text,
      translatedText: {
        en: text,
        zh: text,
        km: text,
      },
    };
    setLocalCommentsByPost((prev) => ({
      ...prev,
      [activePost.id]: [newComment, ...(prev[activePost.id] ?? [])],
    }));
    setInlineCommentText('');
    showToast('Comment added.');
  };

  const handleOpenAuthor = async (post: FeedRichPost) => {
    if (post.authorType === 'merchant' && post.merchantId) {
      setActivePostId(null);
      onOpenMerchant(post.merchantId);
      return;
    }
    if (post.id.startsWith('feed_p_')) {
      setAuthorProfile({
        id: post.authorId,
        name: post.authorName,
        city: 'Phnom Penh',
        joinedAt: '2026-04',
        profileVisibility: 'public',
        posts: allFeedPosts.filter((p) => p.authorId === post.authorId),
      });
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

  const handleShare = async (post: FeedRichPost) => {
    const shareText = `${post.title} — on TopGo Feed`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: post.title, text: shareText });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    void navigator.clipboard?.writeText(shareText);
    showToast('Post link copied to clipboard.');
  };

  const openReportModal = (post: FeedRichPost) => {
    setMoreMenuOpen(false);
    setReportPost(post);
    // Start unselected to match Frame 373 (disabled Submit report until user chooses a reason)
    setReportReason('');
    setReportAdditionalDescription('');
    setReportError('');
    setReportSubmittedSuccess(false);
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportPost || !reportReason) return;
    setReportError('');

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

    // Transition to Frame 375 ("Report sent")
    setReportSubmittedSuccess(true);
  };

  // Composer Handlers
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
            setComposerError(
              `Video "${file.name}" is ${Math.ceil(durationSec)}s (must be under 60s).`
            );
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
      setComposerError(res.error ?? 'Failed to save Feed post.');
      return;
    }

    setComposerOpen(false);
    await Promise.all([refreshCommunityFeed(), refreshUserMe()]);
    if (saveAsDraft) {
      setMediaFilter('my_posts');
      showToast('Saved to My Drafts.');
    } else if (res.data.post.status === 'pending_review') {
      setMediaFilter('my_posts');
      showToast('Submitted for Platform moderation review.');
    } else {
      setMediaFilter('all');
      showToast('Published to TopGo Feed!');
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

  // Gather comments for the currently open detail post
  const activePostComments = useMemo<FeedCommentPrototype[]>(() => {
    if (!activePost) return [];
    const local = localCommentsByPost[activePost.id] ?? [];
    const seeded = activePost.seedComments ?? [];
    const apiMapped: FeedCommentPrototype[] = apiCommentsList.map((c) => ({
      id: c.id,
      authorName: c.authorName,
      authorAvatar: IMG.roastery,
      createdAt: c.createdAt,
      originalText: c.content,
      translatedText: { en: c.content, zh: c.content, km: c.content },
    }));
    return [...local, ...seeded, ...apiMapped];
  }, [activePost, localCommentsByPost, apiCommentsList]);

  return (
    <div className="bg-slate-50 min-h-full relative">
      {/* =====================================================================
          SCREEN 1: FEED DISCOVERY HEADER (Green Gradient + Search + Points + Tabs)
         ===================================================================== */}
      <div className="bg-gradient-to-br from-[#1b7a37] via-[#1f803c] to-[#268c44] rounded-b-[26px] px-3.5 pt-3.5 pb-2.5 text-white shadow-sm">
        {/* Search Bar + User Points Pill */}
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Khmer BBQ, coffee, dining..."
              aria-label="Search Feed posts"
              className="w-full h-10 pl-9 pr-3 rounded-full bg-white text-slate-900 placeholder:text-slate-400 text-xs font-medium shadow-xs focus:outline-none focus:ring-2 focus:ring-white/60"
            />
          </div>

          <div
            className="h-10 pl-1 pr-2.5 rounded-full bg-white text-slate-900 flex items-center gap-1.5 shadow-xs shrink-0"
            title="Your Loyalty Points"
          >
            <div className="w-7 h-7 rounded-full overflow-hidden bg-slate-200 border border-slate-100 shrink-0">
              <SafeImage
                src={IMG.roastery}
                alt={activeUser?.name || 'Member'}
                className="w-full h-full object-cover"
              />
            </div>
            <span className="font-display font-bold text-xs text-slate-900 tabular-nums">
              {userPointsDisplay}
            </span>
            <span className="w-4 h-4 rounded-full bg-amber-400 text-white flex items-center justify-center shrink-0">
              <Star className="w-2.5 h-2.5 fill-white" />
            </span>
          </div>
        </div>

        {/* 3 Top Feed Tabs: Nearby | Popular | New post */}
        <div
          role="tablist"
          aria-label="Feed sort tabs"
          className="grid grid-cols-3 text-center pt-3"
        >
          {(
            [
              { id: 'nearby', label: 'Nearby' },
              { id: 'popular', label: 'Popular' },
              { id: 'new', label: 'New post' },
            ] as const
          ).map((tab) => {
            const active = feedTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setFeedTab(tab.id);
                  if (mediaFilter === 'my_posts') setMediaFilter('all');
                }}
                className={`pb-1 text-xs transition-opacity cursor-pointer ${
                  active ? 'font-bold text-white' : 'font-medium text-white/75 hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`block h-0.5 w-8 mx-auto mt-1.5 rounded-full transition-opacity ${
                    active ? 'bg-white opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter Pills Strip (All reviews | Photos | Videos | Saved | My posts) */}
      <div className="px-3.5 py-2.5 bg-white border-b border-slate-100 flex items-center gap-2 overflow-x-auto no-scrollbar">
        {(
          [
            { id: 'all', label: 'All reviews' },
            { id: 'photos', label: 'Photos' },
            { id: 'videos', label: 'Videos' },
            { id: 'saved', label: 'Saved' },
            { id: 'my_posts', label: `My posts (${myPosts.length})` },
          ] as const
        ).map((chip) => {
          const active = mediaFilter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => setMediaFilter(chip.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs whitespace-nowrap border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#1f7a38] border-[#1f7a38] text-white font-semibold'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 font-medium'
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* =====================================================================
          2-COLUMN VISUAL FEED GRID (Screenshot 1) OR MY POSTS VIEW
         ===================================================================== */}
      {mediaFilter === 'my_posts' ? (
        <div className="p-3.5 space-y-3">
          {moderationMode !== 'auto_publish_with_reports' && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
              Platform Feed Policy:{' '}
              {moderationMode === 'pending_decision'
                ? 'Normal-user posts enter moderation review queue while Platform Admin finalizes auto-publish policy.'
                : 'Manual review enabled before public listing.'}
            </div>
          )}

          {myPosts.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-3">
              <p className="text-xs text-slate-500">
                You have not created any Feed posts or drafts yet.
              </p>
              <button
                type="button"
                onClick={openNewComposer}
                className="px-4 py-2 rounded-full bg-[#1f7a38] text-white text-xs font-bold cursor-pointer"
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
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Updated {post.updatedAt}
                    </p>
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
      ) : filteredPosts.length === 0 ? (
        <div className="p-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-xs text-slate-500">
            No Feed posts match your filter yet.
          </div>
        </div>
      ) : (
        <div className="px-3 py-3 grid grid-cols-2 gap-2.5">
          {filteredPosts.map((post) => {
            const cover = post.media[0];
            const isVideo = post.media.some((m) => m.type === 'video');
            const coverUrl = cover?.thumbnailUrl || cover?.url || IMG.bannerDining;
            return (
              <div
                key={post.id}
                role="button"
                tabIndex={0}
                onClick={() => void openPostViewer(post, 'immersive')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    void openPostViewer(post, 'immersive');
                  }
                }}
                className="relative rounded-2xl overflow-hidden aspect-[3/4] bg-slate-900 shadow-xs cursor-pointer group"
              >
                <SafeImage
                  src={coverUrl}
                  alt={post.title}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />

                {/* Video Center Play Badge */}
                {isVideo && (
                  <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="w-9 h-9 rounded-full bg-black/45 backdrop-blur-xs border border-white/30 flex items-center justify-center text-white">
                      <Play className="w-4 h-4 fill-white ml-0.5" />
                    </span>
                  </span>
                )}

                {/* Multi-media badge */}
                {post.media.length > 1 && !isVideo && (
                  <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-black/45 text-white text-[10px] font-semibold tabular-nums">
                    1/{post.media.length}
                  </span>
                )}

                {/* Bottom Gradient Overlay */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-2.5 pt-10 text-white">
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <div className="w-5 h-5 rounded-full overflow-hidden border border-white/60 shrink-0 bg-slate-700">
                        <SafeImage
                          src={post.authorAvatar}
                          alt={post.authorName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="text-[11px] font-semibold truncate">
                        {post.authorName}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleToggleLike(post);
                      }}
                      aria-label={`Like ${post.title}`}
                      className="inline-flex items-center gap-1 text-[11px] font-medium shrink-0 cursor-pointer"
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${
                          post.likedByCurrentUser
                            ? 'fill-rose-500 text-rose-500'
                            : 'text-white'
                        }`}
                      />
                      <span className="tabular-nums">{post.likesCount}</span>
                    </button>
                  </div>

                  <p className="text-[10px] text-white/85 truncate mt-1">
                    {post.content || post.title}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Floating Green '+' Create Post Button (Screenshot 1) */}
      <button
        type="button"
        onClick={openNewComposer}
        aria-label={t(language, 'createPost')}
        className="fixed bottom-20 right-4 sm:right-[calc(50%-206px)] z-30 w-12 h-12 rounded-full bg-[#1f7a38] hover:bg-green-700 text-white shadow-lg flex items-center justify-center cursor-pointer transition-transform active:scale-95"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* =====================================================================
          SCREEN 2 & 3: IMMERSIVE POST VIEW / FULL POST DETAIL VIEW
         ===================================================================== */}
      {activePost && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/75 flex justify-center"
          role="dialog"
          aria-modal="true"
          aria-label={activePost.title}
        >
          <div className="w-full max-w-md h-full bg-white flex flex-col relative overflow-hidden">
            {detailMode === 'immersive' ? (
              /* ---------------- SCREENSHOT 2: IMMERSIVE MEDIA VIEW ---------------- */
              <div className="relative flex-1 bg-slate-950 flex flex-col overflow-hidden">
                {/* Full-bleed Media */}
                <div className="relative flex-1 overflow-hidden">
                  {(() => {
                    const currentMedia =
                      activePost.media[mediaSlideIdx] ?? activePost.media[0];
                    const mediaSrc =
                      currentMedia?.thumbnailUrl || currentMedia?.url || IMG.bannerDining;
                    return (
                      <>
                        {currentMedia?.type === 'video' &&
                        (currentMedia.url.startsWith('data:video/') ||
                          currentMedia.url.endsWith('.mp4')) ? (
                          <video
                            src={currentMedia.url}
                            controls
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <SafeImage
                            src={mediaSrc}
                            alt={activePost.title}
                            className="w-full h-full object-cover"
                          />
                        )}
                        {currentMedia?.type === 'video' && (
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <div className="w-14 h-14 rounded-full bg-black/45 border border-white/40 flex items-center justify-center text-white">
                              <Play className="w-6 h-6 fill-white ml-0.5" />
                            </div>
                          </div>
                        )}
                      </>
                    );
                  })()}

                  {/* Top Floating Controls (< Back, ··· More, Share) */}
                  <div className="absolute top-3 inset-x-3 flex items-center justify-between z-10">
                    <button
                      type="button"
                      onClick={() => setActivePostId(null)}
                      aria-label="Back to Feed"
                      className="w-9 h-9 rounded-full bg-black/40 backdrop-blur-sm text-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>

                    <div className="flex items-center gap-2 relative">
                      <button
                        type="button"
                        onClick={() => setMoreMenuOpen((v) => !v)}
                        aria-label="Post options"
                        className="w-9 h-9 rounded-full bg-black/40 backdrop-blur-sm text-white flex items-center justify-center cursor-pointer"
                      >
                        <MoreHorizontal className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleShare(activePost)}
                        aria-label="Share post"
                        className="w-9 h-9 rounded-full bg-black/40 backdrop-blur-sm text-white flex items-center justify-center cursor-pointer"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>

                      {moreMenuOpen && (
                        <div className="absolute right-0 top-11 w-44 rounded-2xl bg-white shadow-xl border border-slate-200 py-1.5 text-xs text-slate-800 z-20">
                          <button
                            type="button"
                            onClick={() => {
                              setMoreMenuOpen(false);
                              setDetailMode('detail');
                            }}
                            className="w-full px-3.5 py-2 text-left hover:bg-slate-50 font-medium cursor-pointer"
                          >
                            View full post & comments
                          </button>
                          <button
                            type="button"
                            onClick={() => openReportModal(activePost)}
                            className="w-full px-3.5 py-2 text-left hover:bg-rose-50 text-rose-600 font-semibold flex items-center gap-2 cursor-pointer"
                          >
                            <Flag className="w-3.5 h-3.5" />
                            <span>Report post</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Media carousel arrows if multiple */}
                  {activePost.media.length > 1 && (
                    <div className="absolute inset-x-3 top-1/2 -translate-y-1/2 flex justify-between pointer-events-none">
                      <button
                        type="button"
                        onClick={() =>
                          setMediaSlideIdx((i) =>
                            i === 0 ? activePost.media.length - 1 : i - 1
                          )
                        }
                        aria-label="Previous media"
                        className="pointer-events-auto w-8 h-8 rounded-full bg-black/35 text-white flex items-center justify-center cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setMediaSlideIdx((i) => (i + 1) % activePost.media.length)
                        }
                        aria-label="Next media"
                        className="pointer-events-auto w-8 h-8 rounded-full bg-black/35 text-white flex items-center justify-center cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* Bottom Author + Follow + Caption ...More Overlay */}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-4 pt-16 text-white space-y-2">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => void handleOpenAuthor(activePost)}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <div className="w-9 h-9 rounded-full overflow-hidden border border-white/70 bg-slate-700 shrink-0">
                          <SafeImage
                            src={activePost.authorAvatar}
                            alt={activePost.authorName}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <span className="font-display font-bold text-sm text-white">
                          {activePost.authorName}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleToggleFollow(activePost.authorId, activePost.authorName)
                        }
                        className={`px-3.5 py-1 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                          activePost.followedAuthor
                            ? 'bg-white/25 text-white'
                            : 'bg-[#1f7a38] hover:bg-green-700 text-white'
                        }`}
                      >
                        {activePost.followedAuthor ? 'Following' : 'Follow'}
                      </button>
                    </div>

                    <div className="flex items-end gap-1 text-xs text-white/95">
                      <p className="line-clamp-1 flex-1">{activePost.content}</p>
                      <button
                        type="button"
                        onClick={() => setDetailMode('detail')}
                        className="font-bold text-white shrink-0 hover:underline cursor-pointer"
                      >
                        More
                      </button>
                    </div>
                  </div>
                </div>

                {/* Bottom Dark Bar (Add a comment... + Heart + Comment + Bookmark) */}
                <form
                  onSubmit={(e) => void handleInlineCommentSubmit(e)}
                  className="bg-slate-900/95 px-3 py-2.5 flex items-center gap-2.5 text-white border-t border-white/10"
                >
                  <button
                    type="button"
                    onClick={() => setDetailMode('detail')}
                    aria-label="Open full post details"
                    className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4 text-white/90" />
                  </button>

                  <input
                    type="text"
                    value={inlineCommentText}
                    onChange={(e) => setInlineCommentText(e.target.value)}
                    placeholder="Add a comment..."
                    className="flex-1 h-9 px-3.5 rounded-full bg-white/20 text-xs text-white placeholder:text-white/70 focus:outline-none focus:bg-white/25"
                  />

                  <button
                    type="button"
                    onClick={() => void handleToggleLike(activePost)}
                    aria-label="Like post"
                    className="flex flex-col items-center text-[10px] tabular-nums cursor-pointer"
                  >
                    <Heart
                      className={`w-5 h-5 ${
                        activePost.likedByCurrentUser
                          ? 'fill-rose-500 text-rose-500'
                          : 'text-white'
                      }`}
                    />
                    <span>{activePost.likesCount}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDetailMode('detail')}
                    aria-label="View comments"
                    className="flex flex-col items-center text-[10px] tabular-nums cursor-pointer"
                  >
                    <MessageCircle className="w-5 h-5 text-white" />
                    <span>{activePost.commentsCount}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleSave(activePost)}
                    aria-label="Save post"
                    className="flex flex-col items-center text-[10px] tabular-nums cursor-pointer"
                  >
                    <Bookmark
                      className={`w-5 h-5 ${
                        activePost.savedByCurrentUser
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-white'
                      }`}
                    />
                    <span>{activePost.savedCount}</span>
                  </button>
                </form>
              </div>
            ) : (
              /* ---------------- SCREENSHOT 3 & 4: FULL POST DETAIL VIEW ---------------- */
              <>
                <div className="flex-1 overflow-y-auto bg-white">
                  {/* Top Media Carousel with Dots & 1 / N Counter */}
                  <div className="relative h-72 bg-slate-900 overflow-hidden">
                    {(() => {
                      const currentMedia =
                        activePost.media[mediaSlideIdx] ?? activePost.media[0];
                      const mediaSrc =
                        currentMedia?.thumbnailUrl ||
                        currentMedia?.url ||
                        IMG.bannerDining;
                      return (
                        <SafeImage
                          src={mediaSrc}
                          alt={activePost.title}
                          className="w-full h-full object-cover"
                        />
                      );
                    })()}

                    {/* Top Floating Controls */}
                    <div className="absolute top-3 inset-x-3 flex items-center justify-between z-10">
                      <button
                        type="button"
                        onClick={() => setActivePostId(null)}
                        aria-label="Back to Feed"
                        className="w-9 h-9 rounded-full bg-black/40 backdrop-blur-sm text-white flex items-center justify-center cursor-pointer"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>

                      <div className="flex items-center gap-2 relative">
                        <button
                          type="button"
                          onClick={() => setMoreMenuOpen((v) => !v)}
                          aria-label="More post options"
                          className="w-9 h-9 rounded-full bg-black/40 backdrop-blur-sm text-white flex items-center justify-center cursor-pointer"
                        >
                          <MoreHorizontal className="w-5 h-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleShare(activePost)}
                          aria-label="Share post"
                          className="w-9 h-9 rounded-full bg-black/40 backdrop-blur-sm text-white flex items-center justify-center cursor-pointer"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>

                        {moreMenuOpen && (
                          <div className="absolute right-0 top-11 w-44 rounded-2xl bg-white shadow-xl border border-slate-200 py-1.5 text-xs text-slate-800 z-20">
                            <button
                              type="button"
                              onClick={() => openReportModal(activePost)}
                              className="w-full px-3.5 py-2 text-left hover:bg-rose-50 text-rose-600 font-semibold flex items-center gap-2 cursor-pointer"
                            >
                              <Flag className="w-3.5 h-3.5" />
                              <span>Report post</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setMoreMenuOpen(false);
                                setDetailMode('immersive');
                              }}
                              className="w-full px-3.5 py-2 text-left hover:bg-slate-50 font-medium cursor-pointer"
                            >
                              Full-screen media
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Slide Arrows */}
                    {activePost.media.length > 1 && (
                      <div className="absolute inset-x-3 top-1/2 -translate-y-1/2 flex justify-between">
                        <button
                          type="button"
                          onClick={() =>
                            setMediaSlideIdx((i) =>
                              i === 0 ? activePost.media.length - 1 : i - 1
                            )
                          }
                          aria-label="Previous photo"
                          className="w-8 h-8 rounded-full bg-black/35 text-white flex items-center justify-center cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setMediaSlideIdx((i) => (i + 1) % activePost.media.length)
                          }
                          aria-label="Next photo"
                          className="w-8 h-8 rounded-full bg-black/35 text-white flex items-center justify-center cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    {/* Bottom Dots + 1 / N Counter */}
                    <div className="absolute bottom-3 inset-x-0 flex items-center justify-center gap-2">
                      <div className="flex items-center gap-1">
                        {activePost.media.map((m, idx) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setMediaSlideIdx(idx)}
                            aria-label={`Slide ${idx + 1}`}
                            className={`h-1.5 rounded-full transition-all cursor-pointer ${
                              idx === mediaSlideIdx
                                ? 'w-4 bg-white'
                                : 'w-1.5 bg-white/55'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] font-semibold text-white bg-black/45 px-2 py-0.5 rounded-full tabular-nums">
                        {mediaSlideIdx + 1} / {activePost.media.length}
                      </span>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-4 space-y-4">
                    {/* Author Header + Profile Button */}
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-200 shrink-0">
                          <SafeImage
                            src={activePost.authorAvatar}
                            alt={activePost.authorName}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-display font-bold text-sm text-slate-900 truncate">
                            {activePost.authorName}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {activePost.relativeTime || activePost.createdAt}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleOpenAuthor(activePost)}
                        className="px-4 py-1.5 rounded-full border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer shrink-0"
                      >
                        Profile
                      </button>
                    </div>

                    {/* Green Star Rating + Title + Full Caption */}
                    <div className="space-y-1.5">
                      <div className="inline-flex items-center gap-1 text-[#1f7a38] font-display font-bold text-sm tabular-nums">
                        <Star className="w-4 h-4 fill-[#1f7a38] text-[#1f7a38]" />
                        <span>{(activePost.visitRating ?? 5).toFixed(1)}</span>
                      </div>

                      <h2 className="font-display font-bold text-base text-slate-900">
                        {activePost.title}
                      </h2>

                      <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                        {activePost.content}
                      </p>
                    </div>

                    {/* Linked Shop / Location Card (Screenshot 3 & 4) */}
                    {(() => {
                      const shop = activePost.merchantId
                        ? state.merchants.find((m) => m.id === activePost.merchantId)
                        : undefined;
                      if (!shop) {
                        return (
                          <div className="rounded-2xl bg-slate-100/80 px-4 py-3 flex items-center justify-between text-xs text-slate-700">
                            <span className="inline-flex items-center gap-2 font-medium">
                              <MapPin className="w-4 h-4 text-slate-500" />
                              <span>Post location</span>
                            </span>
                            <ChevronRight className="w-4 h-4 text-slate-400" />
                          </div>
                        );
                      }
                      const distKm = getMerchantDistanceKm(shop, userCoordinates);
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            setActivePostId(null);
                            onOpenMerchant(shop.id);
                          }}
                          className="w-full rounded-2xl bg-slate-100/90 hover:bg-slate-200/70 p-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-11 h-11 rounded-xl overflow-hidden bg-slate-200 shrink-0">
                              <SafeImage
                                src={
                                  shop.photos.find((ph) => ph.id === shop.coverPhotoId)?.url ??
                                  shop.photos[0]?.url ??
                                  IMG.malis
                                }
                                alt={shop.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="font-display font-bold text-xs text-slate-900 truncate">
                                {shop.name}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate tabular-nums mt-0.5">
                                {shop.rating.toFixed(1)} ({shop.reviewCount}) ·{' '}
                                {Math.round(distKm * 1000)} m · {shop.district}
                              </p>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-[#1f7a38] shrink-0" />
                        </button>
                      );
                    })()}

                    {/* Comments List with Translate / See Original Toggle (Screenshot 3) */}
                    <div className="space-y-2.5 pt-1">
                      {apiCommentsLoading ? (
                        <div className="py-4 flex justify-center">
                          <Loader2 className="w-4 h-4 animate-spin text-green-600" />
                        </div>
                      ) : activePostComments.length === 0 ? (
                        <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 text-center text-xs text-slate-500">
                          No comments yet. Share your thoughts below!
                        </div>
                      ) : (
                        activePostComments.map((c) => {
                          const isTranslated = Boolean(translatedCommentIds[c.id]);
                          const displayText = isTranslated
                            ? c.translatedText[language] || c.translatedText.en
                            : c.originalText;
                          const canTranslate =
                            c.originalText !==
                            (c.translatedText[language] || c.translatedText.en);
                          return (
                            <div
                              key={c.id}
                              className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2"
                            >
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-full overflow-hidden bg-slate-200 shrink-0">
                                  <SafeImage
                                    src={c.authorAvatar}
                                    alt={c.authorName}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div>
                                  <p className="font-display font-bold text-xs text-slate-900">
                                    {c.authorName}
                                  </p>
                                  <p className="text-[11px] text-slate-400">
                                    {c.createdAt}
                                  </p>
                                </div>
                              </div>

                              <p className="text-xs text-slate-800 leading-relaxed">
                                {displayText}
                              </p>

                              {canTranslate && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setTranslatedCommentIds((prev) => ({
                                      ...prev,
                                      [c.id]: !prev[c.id],
                                    }))
                                  }
                                  className="text-xs font-semibold text-[#1f7a38] hover:underline cursor-pointer"
                                >
                                  {isTranslated ? 'See original' : 'Translate'}
                                </button>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>

                {/* Sticky Bottom Bar (Gallery + Add a comment... + Heart + Bookmark) */}
                <form
                  onSubmit={(e) => void handleInlineCommentSubmit(e)}
                  className="px-3.5 py-2.5 border-t border-slate-200 bg-white flex items-center gap-2.5 shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => openReportModal(activePost)}
                    aria-label="Report post"
                    title="Report post"
                    className="w-9 h-9 rounded-full bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Flag className="w-4 h-4" />
                  </button>

                  <div className="flex-1 relative flex items-center">
                    <input
                      type="text"
                      value={inlineCommentText}
                      onChange={(e) => setInlineCommentText(e.target.value)}
                      placeholder="Add a comment..."
                      className="w-full h-9 pl-3.5 pr-9 rounded-full bg-slate-100 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1f7a38]"
                    />
                    {inlineCommentText.trim() && (
                      <button
                        type="submit"
                        aria-label="Send comment"
                        className="absolute right-1.5 w-7 h-7 rounded-full bg-[#1f7a38] text-white flex items-center justify-center cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleToggleLike(activePost)}
                    aria-label="Like post"
                    className="flex flex-col items-center text-[10px] text-slate-700 tabular-nums cursor-pointer"
                  >
                    <Heart
                      className={`w-5 h-5 ${
                        activePost.likedByCurrentUser
                          ? 'fill-rose-500 text-rose-500'
                          : 'text-slate-700'
                      }`}
                    />
                    <span>{activePost.likesCount}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleSave(activePost)}
                    aria-label="Save post"
                    className="flex flex-col items-center text-[10px] text-slate-700 tabular-nums cursor-pointer"
                  >
                    <Bookmark
                      className={`w-5 h-5 ${
                        activePost.savedByCurrentUser
                          ? 'fill-[#1f7a38] text-[#1f7a38]'
                          : 'text-slate-700'
                      }`}
                    />
                    <span>{activePost.savedCount}</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          SCREEN 4: REPORT POST BOTTOM SHEET (Frames 373 -> 374 -> 375)
         ===================================================================== */}
      {reportPost && (
        <div
          className="fixed inset-0 z-[60] bg-slate-900/55 flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Report post"
        >
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 border border-slate-200 max-h-[90vh] overflow-y-auto shadow-2xl">
            {reportSubmittedSuccess ? (
              /* ---------------- FRAME 375: REPORT SENT CONFIRMATION ---------------- */
              <div className="space-y-6 pb-2">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-base text-slate-900">
                    Report post
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setReportPost(null);
                      setReportSubmittedSuccess(false);
                    }}
                    aria-label="Close report confirmation"
                    className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="py-6 flex flex-col items-center text-center space-y-3">
                  <div className="w-14 h-14 rounded-full bg-green-50 text-[#1f7a38] flex items-center justify-center">
                    <ShieldCheck className="w-7 h-7" />
                  </div>
                  <h3 className="font-display font-bold text-lg text-slate-900">
                    Report sent
                  </h3>
                  <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
                    Thanks for letting us know. We'll review this post.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setReportPost(null);
                    setReportSubmittedSuccess(false);
                  }}
                  className="w-full py-3 rounded-full bg-[#1f7a38] hover:bg-green-700 text-white text-xs font-bold cursor-pointer"
                >
                  Back to post
                </button>
              </div>
            ) : (
              /* ---------------- FRAMES 373 & 374: REASON SELECTION ---------------- */
              <form onSubmit={handleReportSubmit} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-base text-slate-900">
                    Report post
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
                  Why are you reporting this post?
                </p>

                <div
                  className="divide-y divide-slate-100"
                  role="radiogroup"
                  aria-label="Report reasons"
                >
                  {enabledReportReasons.map((reasonObj) => {
                    const selected = reportReason === reasonObj.nameEn;
                    const localizedLabel =
                      language === 'zh'
                        ? reasonObj.nameZh || reasonObj.nameEn
                        : language === 'km'
                        ? reasonObj.nameKm || reasonObj.nameEn
                        : reasonObj.nameEn;
                    return (
                      <label
                        key={reasonObj.id}
                        className="flex items-center justify-between py-3.5 text-xs cursor-pointer"
                      >
                        <span
                          className={
                            selected
                              ? 'font-semibold text-slate-900'
                              : 'font-medium text-slate-800'
                          }
                        >
                          {localizedLabel}
                        </span>
                        <input
                          type="radio"
                          name="feed_report_reason"
                          value={reasonObj.nameEn}
                          checked={selected}
                          onChange={() => {
                            setReportReason(reasonObj.nameEn);
                            setReportError('');
                          }}
                          className="sr-only"
                        />
                        <span
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                            selected
                              ? 'border-[#1f7a38] bg-[#1f7a38]'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {selected && (
                            <span className="w-2 h-2 rounded-full bg-white" />
                          )}
                        </span>
                      </label>
                    );
                  })}

                  {/* Fixed "Something else" option */}
                  {(() => {
                    const selected = reportReason === FIXED_OTHER_REPORT_REASON.value;
                    const otherLabel =
                      language === 'zh'
                        ? FIXED_OTHER_REPORT_REASON.nameZh
                        : language === 'km'
                        ? FIXED_OTHER_REPORT_REASON.nameKm
                        : FIXED_OTHER_REPORT_REASON.nameEn;
                    return (
                      <label className="flex items-center justify-between py-3.5 text-xs cursor-pointer">
                        <span
                          className={
                            selected
                              ? 'font-semibold text-slate-900'
                              : 'font-medium text-slate-800'
                          }
                        >
                          {otherLabel}
                        </span>
                        <input
                          type="radio"
                          name="feed_report_reason"
                          value={FIXED_OTHER_REPORT_REASON.value}
                          checked={selected}
                          onChange={() => {
                            setReportReason(FIXED_OTHER_REPORT_REASON.value);
                            setReportError('');
                          }}
                          className="sr-only"
                        />
                        <span
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                            selected
                              ? 'border-[#1f7a38] bg-[#1f7a38]'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {selected && (
                            <span className="w-2 h-2 rounded-full bg-white" />
                          )}
                        </span>
                      </label>
                    );
                  })()}
                </div>

                {reportReason && (
                  <div className="space-y-1">
                    <label
                      htmlFor="feed-report-notes"
                      className="block text-[11px] font-semibold text-slate-600"
                    >
                      Additional details (Optional)
                    </label>
                    <textarea
                      id="feed-report-notes"
                      rows={2}
                      value={reportAdditionalDescription}
                      onChange={(e) => setReportAdditionalDescription(e.target.value)}
                      placeholder="Share any extra context for our moderation team..."
                      className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#1f7a38]"
                    />
                  </div>
                )}

                {reportError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                    {reportError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!reportReason}
                  className={`w-full py-3 rounded-full text-xs font-bold transition-colors ${
                    reportReason
                      ? 'bg-[#1f7a38] hover:bg-green-700 text-white cursor-pointer'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  Submit report
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          POST COMPOSER / DRAFT EDITOR MODAL
         ===================================================================== */}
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
                className="flex-1 py-2.5 rounded-xl bg-[#1f7a38] text-white text-xs font-bold cursor-pointer"
              >
                {composerSaving ? 'Submitting...' : t(language, 'publishPost')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          AUTHOR PUBLIC PROFILE SHEET
         ===================================================================== */}
      {(authorProfile || authorLoading) && (
        <div
          className="fixed inset-0 z-[60] bg-slate-900/50 flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Feed Member Profile"
        >
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 border border-slate-200 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-slate-900">
                Member Profile
              </h2>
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
                      <div
                        key={p.id}
                        className="p-3 rounded-xl border border-slate-200 space-y-1"
                      >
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
    </div>
  );
};
