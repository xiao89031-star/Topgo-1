import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, Flag, Film, Image as ImageIcon, Search, Trash2, X } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { apiRequest } from '../../services/platformApi';
import type { CommunityPost, CommunityReport } from '../../types/topgo';
import { SafeImage, StatusLabel } from '../shared/TopGoBrand';
import {
  PlatformConfirmDialog,
  PlatformEmptyState,
  PlatformErrorState,
  PlatformLoadingState,
  PlatformPagination,
  PlatformPermissionDenied,
} from './PlatformUi';

interface CommunityPayload {
  posts: CommunityPost[];
  reports: CommunityReport[];
  userModerationMode: string;
}

export const PlatformCommunity: React.FC = () => {
  const { state, hasAdminPermission, refreshFromBackend, showToast } = useTopGo();
  const [data, setData] = useState<CommunityPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [tab, setTab] = useState<'all' | 'merchant_pending' | 'reports'>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [selectedPost, setSelectedPost] = useState<CommunityPost | null>(null);
  const [postDecision, setPostDecision] = useState<{
    post: CommunityPost;
    action: 'approve' | 'publish' | 'reject' | 'hide' | 'delete';
  } | null>(null);
  const [reportTarget, setReportTarget] = useState<{
    report: CommunityReport;
    hidePost: boolean;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const canModerate = hasAdminPermission('community.moderate');
  const canDelete = hasAdminPermission('community.delete');

  const buildLocalFallback = useCallback(
    (): CommunityPayload => ({
      posts: state.communityPosts,
      reports: state.communityReports,
      userModerationMode:
        state.platformSettings.searchConfig?.userCommunityModerationMode ??
        'auto_publish_post_moderation',
    }),
    [
      state.communityPosts,
      state.communityReports,
      state.platformSettings.searchConfig?.userCommunityModerationMode,
    ]
  );

  const loadCommunity = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await apiRequest<CommunityPayload>('/api/platform/community');
    if (res.ok && res.data) {
      setData(res.data);
    } else {
      setData(buildLocalFallback());
    }
    setLoading(false);
  }, [buildLocalFallback]);

  useEffect(() => {
    if (hasAdminPermission('community.read')) {
      void loadCommunity();
    } else {
      setLoading(false);
    }
  }, [hasAdminPermission, loadCommunity]);

  const executePostAction = async (reason: string) => {
    if (!postDecision) return;
    setBusy(true);
    let res;
    if (postDecision.action === 'delete') {
      res = await apiRequest(`/api/platform/community/posts/${postDecision.post.id}`, {
        method: 'DELETE',
      });
    } else {
      res = await apiRequest<{ post: CommunityPost }>(
        `/api/platform/community/posts/${postDecision.post.id}/decision`,
        {
          method: 'POST',
          body: { action: postDecision.action, reason },
        }
      );
    }
    setBusy(false);

    if (!res.ok) {
      // Frontend prototype fallback state update
      const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
      setData((prev) => {
        const base = prev ?? buildLocalFallback();
        if (postDecision.action === 'delete') {
          return {
            ...base,
            posts: base.posts.filter((p) => p.id !== postDecision.post.id),
          };
        }
        const nextStatus: CommunityPost['status'] =
          postDecision.action === 'reject'
            ? 'rejected'
            : postDecision.action === 'hide'
            ? 'hidden'
            : 'published';
        return {
          ...base,
          posts: base.posts.map((p) =>
            p.id === postDecision.post.id
              ? {
                  ...p,
                  status: nextStatus,
                  statusHistory: [
                    ...p.statusHistory,
                    { status: nextStatus, actor: 'Platform Admin', timestamp: now, reason },
                  ],
                }
              : p
          ),
        };
      });
      showToast(`Community post "${postDecision.post.title}" updated (${postDecision.action}).`);
      if (postDecision.action === 'delete' && selectedPost?.id === postDecision.post.id) {
        setSelectedPost(null);
      }
      setPostDecision(null);
      return;
    }

    showToast(`Community post "${postDecision.post.title}" updated (${postDecision.action}).`);
    if (postDecision.action === 'delete' && selectedPost?.id === postDecision.post.id) {
      setSelectedPost(null);
    }
    setPostDecision(null);
    await loadCommunity();
    await refreshFromBackend();
  };

  const executeReportResolution = async (notes: string) => {
    if (!reportTarget) return;
    setBusy(true);
    const res = await apiRequest(`/api/platform/community/reports/${reportTarget.report.id}`, {
      method: 'PATCH',
      body: {
        status: reportTarget.hidePost ? 'action_taken' : 'dismissed',
        moderationAction: reportTarget.hidePost ? 'Hidden reported post' : 'Dismissed report',
        adminNotes: notes,
        hidePost: reportTarget.hidePost,
      },
    });
    setBusy(false);

    if (!res.ok) {
      // Frontend prototype fallback state update
      setData((prev) => {
        const base = prev ?? buildLocalFallback();
        return {
          ...base,
          reports: base.reports.map((r) =>
            r.id === reportTarget.report.id
              ? {
                  ...r,
                  status: reportTarget.hidePost ? 'action_taken' : 'dismissed',
                  adminNotes: notes || r.adminNotes,
                }
              : r
          ),
          posts: reportTarget.hidePost
            ? base.posts.map((p) =>
                p.id === reportTarget.report.postId ? { ...p, status: 'hidden' } : p
              )
            : base.posts,
        };
      });
      showToast(reportTarget.hidePost ? 'Report resolved and post hidden.' : 'Report dismissed.');
      setReportTarget(null);
      return;
    }

    showToast(reportTarget.hidePost ? 'Report resolved and post hidden.' : 'Report dismissed.');
    setReportTarget(null);
    await loadCommunity();
    await refreshFromBackend();
  };

  const posts = data?.posts ?? [];
  const reports = data?.reports ?? [];

  const filteredPosts = useMemo(() => {
    return posts.filter((p) => {
      if (tab === 'merchant_pending' && !(p.authorType === 'merchant' && p.status === 'pending_review')) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.authorName.toLowerCase().includes(q) ||
          p.content.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [posts, tab, search]);

  if (!hasAdminPermission('community.read')) {
    return <PlatformPermissionDenied moduleName="Community Management" requiredPermission="community.read" />;
  }

  if (loading) return <PlatformLoadingState label="Loading community moderation queue..." />;
  if (error || !data) {
    return <PlatformErrorState message={error || 'Unable to load community posts.'} onRetry={loadCommunity} />;
  }

  const pendingMerchantPosts = posts.filter((p) => p.authorType === 'merchant' && p.status === 'pending_review').length;
  const openReports = reports.filter((r) => r.status === 'pending').length;
  const paginatedPosts = filteredPosts.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">Community Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Approve Merchant Official Posts, moderate User photo/video posts, and resolve reported content
          </p>
        </div>
        <div className="inline-flex p-1 bg-slate-200/80 rounded-lg self-start text-xs">
          <button
            type="button"
            onClick={() => {
              setTab('all');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
              tab === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
            }`}
          >
            All Posts ({posts.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('merchant_pending');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
              tab === 'merchant_pending' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
            }`}
          >
            Merchant Approval Queue ({pendingMerchantPosts})
          </button>
          <button
            type="button"
            onClick={() => setTab('reports')}
            className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
              tab === 'reports' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
            }`}
          >
            Reported Posts ({openReports})
          </button>
        </div>
      </div>

      {/* Moderation Policy Notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <strong>Merchant Official Posts:</strong> Mandatory platform approval before appearing in User App Community feed.
          {' · '}
          <strong>User Post Policy:</strong>{' '}
          <span className="font-mono">{data.userModerationMode}</span> (configurable under System Settings).
        </div>
      </div>

      {tab !== 'reports' ? (
        <>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search post title, author, or text..."
                aria-label="Search community posts"
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          {filteredPosts.length === 0 ? (
            <PlatformEmptyState
              title="No community posts in this queue"
              description="Switch tabs or adjust your search query to view other posts."
            />
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Post & Media</th>
                      <th className="px-4 py-3 font-semibold">Author</th>
                      <th className="px-4 py-3 font-semibold text-right">Engagement</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedPosts.map((post) => {
                      const hasVideo = post.media.some((m) => m.type === 'video');
                      return (
                        <tr key={post.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">{post.title}</p>
                            <p className="text-slate-500 truncate max-w-sm mt-0.5">{post.content}</p>
                            <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500">
                              <span className="inline-flex items-center gap-1">
                                {hasVideo ? <Film className="w-3 h-3" /> : <ImageIcon className="w-3 h-3" />}
                                {post.media.length} media item(s)
                              </span>
                              <span>· {post.createdAt}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-800">{post.authorName}</p>
                            <span
                              className={`inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                                post.authorType === 'merchant'
                                  ? 'bg-orange-50 text-orange-700'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {post.authorType === 'merchant' ? 'Merchant Official' : 'User'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                            {post.likesCount} likes · {post.commentsCount} comments
                          </td>
                          <td className="px-4 py-3">
                            <StatusLabel status={post.status.replace(/_/g, ' ')} />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex flex-wrap justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedPost(post)}
                                aria-label={`Inspect ${post.title}`}
                                className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Inspect</span>
                              </button>
                              {canModerate && post.status === 'pending_review' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setPostDecision({ post, action: 'publish' })}
                                    className="px-2.5 py-1 rounded bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                                  >
                                    Approve & Publish
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setPostDecision({ post, action: 'reject' })}
                                    className="px-2.5 py-1 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 font-medium cursor-pointer"
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                              {canModerate && (post.status === 'published' || post.status === 'approved') && (
                                <button
                                  type="button"
                                  onClick={() => setPostDecision({ post, action: 'hide' })}
                                  className="px-2.5 py-1 rounded border border-amber-200 text-amber-800 hover:bg-amber-50 font-medium cursor-pointer"
                                >
                                  Hide
                                </button>
                              )}
                              {canModerate && (post.status === 'hidden' || post.status === 'rejected') && (
                                <button
                                  type="button"
                                  onClick={() => setPostDecision({ post, action: 'publish' })}
                                  className="px-2.5 py-1 rounded bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                                >
                                  Restore
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => setPostDecision({ post, action: 'delete' })}
                                  aria-label={`Delete ${post.title}`}
                                  className="p-1.5 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <PlatformPagination
                page={page}
                pageSize={pageSize}
                total={filteredPosts.length}
                onPageChange={setPage}
              />
            </div>
          )}
        </>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {reports.length === 0 ? (
            <PlatformEmptyState title="No community reports" description="Reported posts from users will appear here." />
          ) : (
            <div className="divide-y divide-slate-100">
              {reports.map((rep) => {
                const post = posts.find((p) => p.id === rep.postId);
                return (
                  <div key={rep.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Flag className="w-3.5 h-3.5 text-rose-500" />
                        <span className="font-semibold text-slate-900">
                          {post?.title ?? `Post #${rep.postId}`}
                        </span>
                        <StatusLabel status={rep.status.replace(/_/g, ' ')} />
                      </div>
                      <p className="text-slate-700">Reason: {rep.reason}</p>
                      <p className="text-[11px] text-slate-500">
                        Reported by {rep.reporterName} · {rep.createdAt}
                        {rep.adminNotes ? ` · Admin note: ${rep.adminNotes}` : ''}
                      </p>
                    </div>
                    {canModerate && rep.status === 'pending' && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setReportTarget({ report: rep, hidePost: true })}
                          className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer"
                        >
                          Hide Post & Resolve
                        </button>
                        <button
                          type="button"
                          onClick={() => setReportTarget({ report: rep, hidePost: false })}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                        >
                          Dismiss Report
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Post Inspection Drawer */}
      {selectedPost && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Community Post Details"
        >
          <div className="bg-white w-full max-w-lg h-full flex flex-col shadow-2xl border-l border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-base">{selectedPost.title}</h2>
                <p className="text-xs text-slate-500">
                  {selectedPost.authorName} · {selectedPost.authorType === 'merchant' ? 'Merchant Official' : 'User'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                aria-label="Close post drawer"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <StatusLabel status={selectedPost.status.replace(/_/g, ' ')} size="md" />
                <span className="text-slate-500">{selectedPost.createdAt}</span>
              </div>
              <p className="text-slate-700 leading-relaxed whitespace-pre-line">{selectedPost.content}</p>
              {selectedPost.media.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {selectedPost.media.map((m) => (
                    <div key={m.id} className="rounded-lg border border-slate-200 overflow-hidden bg-slate-100">
                      <div className="aspect-[4/3]">
                        <SafeImage src={m.thumbnailUrl || m.url} alt={m.caption || selectedPost.title} />
                      </div>
                      <div className="px-2 py-1 text-[11px] text-slate-600 flex items-center justify-between">
                        <span className="uppercase font-semibold">{m.type}</span>
                        {m.durationSec ? <span>{m.durationSec}s</span> : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div>
                <h3 className="font-semibold text-slate-900 mb-2">Moderation History</h3>
                <div className="space-y-2">
                  {selectedPost.statusHistory.map((h, idx) => (
                    <div key={`${h.timestamp}-${idx}`} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold capitalize">{h.status.replace(/_/g, ' ')}</span>
                        <span className="font-mono text-[11px] text-slate-500">{h.timestamp}</span>
                      </div>
                      <p className="text-slate-600 mt-0.5">
                        {h.actor} {h.reason ? `· ${h.reason}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <PlatformConfirmDialog
        open={Boolean(postDecision)}
        title={
          postDecision?.action === 'delete'
            ? 'Permanently Delete Post'
            : postDecision?.action === 'reject'
            ? 'Reject Community Post'
            : postDecision?.action === 'hide'
            ? 'Hide Community Post'
            : 'Approve & Publish Community Post'
        }
        description={
          postDecision?.action === 'delete'
            ? `Permanently delete "${postDecision.post.title}"? This action cannot be undone.`
            : postDecision?.action === 'reject'
            ? `Reject "${postDecision.post.title}" and record the rejection reason.`
            : postDecision?.action === 'hide'
            ? `Hide "${postDecision.post.title}" from the User App community feed?`
            : `Publish "${postDecision?.post.title}" to the live User App community feed?`
        }
        confirmLabel={
          postDecision?.action === 'delete'
            ? 'Delete Post'
            : postDecision?.action === 'reject'
            ? 'Reject Post'
            : postDecision?.action === 'hide'
            ? 'Hide Post'
            : 'Approve & Publish'
        }
        tone={
          postDecision?.action === 'delete' || postDecision?.action === 'reject' || postDecision?.action === 'hide'
            ? 'danger'
            : 'orange'
        }
        requireReason={postDecision?.action === 'reject'}
        reasonLabel="Rejection Reason"
        busy={busy}
        onCancel={() => setPostDecision(null)}
        onConfirm={(reason) => void executePostAction(reason)}
      />

      <PlatformConfirmDialog
        open={Boolean(reportTarget)}
        title={reportTarget?.hidePost ? 'Hide Reported Post & Resolve' : 'Dismiss Community Report'}
        description={
          reportTarget?.hidePost
            ? 'Hide the reported post from the User App and mark this report as Action Taken.'
            : 'Dismiss this report and keep the post visible.'
        }
        confirmLabel={reportTarget?.hidePost ? 'Hide Post & Resolve' : 'Dismiss Report'}
        tone={reportTarget?.hidePost ? 'danger' : 'orange'}
        requireReason={false}
        reasonLabel="Moderation Notes (Optional)"
        busy={busy}
        onCancel={() => setReportTarget(null)}
        onConfirm={(notes) => void executeReportResolution(notes)}
      />
    </div>
  );
};
