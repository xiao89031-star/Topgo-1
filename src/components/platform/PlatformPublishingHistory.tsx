import React, { useMemo, useState } from 'react';
import {
  Clock,
  Eye,
  History,
  Layers,
  RotateCcw,
  Search,
  Smartphone,
  X,
} from 'lucide-react';
import { useLoyaltyPrototype } from '../../context/LoyaltyPrototypeContext';
import { useVisualHomepageBuilder } from '../../context/VisualHomepageBuilderContext';
import {
  HomepagePublishStatus,
  HomepageVersionSnapshot,
} from '../../types/visualHomepageBuilder';
import { PreviewComponentRenderer } from './visual-builder/LivePreviewCanvas';

export const PlatformPublishingHistory: React.FC<{
  onNavigateToBuilder: () => void;
}> = ({ onNavigateToBuilder }) => {
  const {
    publishingHistory,
    restoreVersionSnapshot,
    resolveComponentItems,
  } = useVisualHomepageBuilder();
  const { activeLoyaltyUser } = useLoyaltyPrototype();

  const [statusFilter, setStatusFilter] = useState<'all' | HomepagePublishStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewSnapshot, setPreviewSnapshot] = useState<HomepageVersionSnapshot | null>(null);

  const filteredVersions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishingHistory.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (q) {
        return (
          item.version.toLowerCase().includes(q) ||
          item.homepageName.toLowerCase().includes(q) ||
          item.updatedBy.toLowerCase().includes(q) ||
          item.note.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [publishingHistory, statusFilter, searchQuery]);

  const statusBadge = (status: HomepagePublishStatus) => {
    if (status === 'published') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
          Published
        </span>
      );
    }
    if (status === 'scheduled') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded bg-amber-50 text-amber-800 text-[11px] font-semibold">
          Scheduled
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-semibold">
        Draft
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">Publishing History</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track mock published, scheduled, and draft homepage snapshots created in Visual Homepage Builder.
          </p>
        </div>

        <button
          type="button"
          onClick={onNavigateToBuilder}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold self-start cursor-pointer"
        >
          <Layers className="w-4 h-4" />
          <span>Open Homepage Builder</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `All Versions (${publishingHistory.length})` },
              { id: 'published', label: 'Published' },
              { id: 'scheduled', label: 'Scheduled' },
              { id: 'draft', label: 'Draft' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-orange-500 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search versions..."
            aria-label="Search publishing history"
            className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
      </div>

      {/* Publishing History Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {filteredVersions.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <History className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-800">No matching homepage versions</p>
            <p className="text-xs text-slate-500">
              Save a draft or publish a layout in Homepage Builder to add new snapshots here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3 px-4">Version</th>
                  <th className="py-3 px-4">Homepage Name</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Updated By</th>
                  <th className="py-3 px-4">Updated Date</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredVersions.map((snap) => (
                  <tr key={snap.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                      {snap.version}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{snap.homepageName}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                        {snap.components.filter((c) => c.content.visibility === 'enabled').length}{' '}
                        enabled blocks · {snap.note}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">{statusBadge(snap.status)}</td>
                    <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                      {snap.updatedBy}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 tabular-nums whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {snap.updatedDate}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewSnapshot(snap)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Preview</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            restoreVersionSnapshot(snap.id);
                            onNavigateToBuilder();
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-orange-200 bg-orange-50 hover:bg-orange-100 text-xs font-semibold text-orange-800 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Load in Editor</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Version Mobile Preview Modal */}
      {previewSnapshot && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Version Preview: ${previewSnapshot.version}`}
        >
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <Smartphone className="w-4 h-4 text-orange-600 shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display font-bold text-slate-900 text-sm truncate">
                      {previewSnapshot.version} · {previewSnapshot.homepageName}
                    </h2>
                    {statusBadge(previewSnapshot.status)}
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">
                    Updated {previewSnapshot.updatedDate} by {previewSnapshot.updatedBy}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewSnapshot(null)}
                aria-label="Close version preview"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 bg-slate-100 flex justify-center">
              <div className="w-[340px] rounded-[2rem] border-[6px] border-slate-900 bg-slate-50 shadow-xl overflow-hidden flex flex-col">
                <div className="bg-white px-4 py-1.5 flex items-center justify-between text-[10px] font-bold text-slate-700 border-b border-slate-100 shrink-0">
                  <span>9:41 AM</span>
                  <span>Snapshot Preview</span>
                  <span>100%</span>
                </div>
                <div className="flex-1 overflow-y-auto max-h-[500px]">
                  {previewSnapshot.components
                    .filter((c) => c.content.visibility === 'enabled' && c.lockedPosition !== 'bottom')
                    .map((comp) => (
                      <PreviewComponentRenderer
                        key={comp.id}
                        comp={comp}
                        items={resolveComponentItems(comp)}
                        generalSettings={previewSnapshot.generalSettings}
                        userPoints={activeLoyaltyUser.availablePoints}
                        streakDays={activeLoyaltyUser.consecutiveDays}
                        checkedInToday={activeLoyaltyUser.checkedInToday}
                      />
                    ))}
                </div>
                {previewSnapshot.generalSettings.showBottomNavPreview &&
                  previewSnapshot.components
                    .filter((c) => c.lockedPosition === 'bottom' && c.content.visibility === 'enabled')
                    .map((comp) => (
                      <PreviewComponentRenderer
                        key={comp.id}
                        comp={comp}
                        items={[]}
                        generalSettings={previewSnapshot.generalSettings}
                        userPoints={activeLoyaltyUser.availablePoints}
                        streakDays={activeLoyaltyUser.consecutiveDays}
                        checkedInToday={activeLoyaltyUser.checkedInToday}
                      />
                    ))}
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 bg-white flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPreviewSnapshot(null)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = previewSnapshot.id;
                  setPreviewSnapshot(null);
                  restoreVersionSnapshot(id);
                  onNavigateToBuilder();
                }}
                className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore to Homepage Builder</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
