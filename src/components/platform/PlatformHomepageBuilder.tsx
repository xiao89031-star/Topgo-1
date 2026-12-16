import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Edit3,
  Eye,
  Monitor,
  Rocket,
  Save,
  Smartphone,
  Tablet,
  Trash2,
  X,
} from 'lucide-react';
import { useVisualHomepageBuilder } from '../../context/VisualHomepageBuilderContext';
import {
  BuilderComponentType,
  BuilderViewport,
  HomepagePublishStatus,
  VisualHomepageComponent,
} from '../../types/visualHomepageBuilder';
import { ComponentLibraryPanel } from './visual-builder/ComponentLibraryPanel';
import { ComponentSettingsPanel } from './visual-builder/ComponentSettingsPanel';
import { LivePreviewCanvas } from './visual-builder/LivePreviewCanvas';

export const PlatformHomepageBuilder: React.FC<{
  onExitBuilder: () => void;
}> = ({ onExitBuilder }) => {
  const {
    generalSettings,
    isPreviewMode,
    previewViewport,
    hasUnsavedChanges,
    setPreviewMode,
    setPreviewViewport,
    updateGeneralSettings,
    deleteComponent,
    saveDraft,
    publishHomepage,
    discardChanges,
  } = useVisualHomepageBuilder();

  const [draggingNewType, setDraggingNewType] = useState<BuilderComponentType | null>(null);
  const [editingPageName, setEditingPageName] = useState(false);
  const [pageNameInput, setPageNameInput] = useState(generalSettings.homepageName);

  // Modals
  const [unsavedConfirmOpen, setUnsavedConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<VisualHomepageComponent | null>(null);
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [publishMode, setPublishMode] = useState<HomepagePublishStatus>('published');
  const [schedStart, setSchedStart] = useState(generalSettings.startDate || '2026-12-09');
  const [schedEnd, setSchedEnd] = useState(generalSettings.endDate || '2026-12-31');
  const [publishNote, setPublishNote] = useState('');

  const handleBackRequest = () => {
    if (hasUnsavedChanges) {
      setUnsavedConfirmOpen(true);
    } else {
      onExitBuilder();
    }
  };

  const handleSaveAndClose = () => {
    saveDraft('Saved & closed from Visual Homepage Builder.');
    onExitBuilder();
  };

  const commitPageName = () => {
    const trimmed = pageNameInput.trim();
    if (trimmed) {
      updateGeneralSettings({ homepageName: trimmed });
    } else {
      setPageNameInput(generalSettings.homepageName);
    }
    setEditingPageName(false);
  };

  return (
    <div className="h-[calc(100vh-44px)] flex flex-col bg-slate-100 overflow-hidden">
      {/* ========================================================================
         Full-Width Top Editor Toolbar
         ======================================================================== */}
      <header className="h-14 bg-white border-b border-slate-200 px-3 sm:px-5 flex items-center justify-between gap-3 shrink-0 z-20">
        {/* Left: Back + Inline Editable Page Name + Unsaved Indicator */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={handleBackRequest}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>

          <div className="h-5 w-px bg-slate-200 hidden sm:block shrink-0" />

          {editingPageName ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                commitPageName();
              }}
              className="flex items-center gap-1"
            >
              <input
                type="text"
                autoFocus
                value={pageNameInput}
                onChange={(e) => setPageNameInput(e.target.value)}
                onBlur={commitPageName}
                className="px-2.5 py-1 rounded-lg border border-orange-400 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <button
                type="submit"
                aria-label="Save page name"
                className="p-1 rounded-md bg-orange-500 text-white cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setPageNameInput(generalSettings.homepageName);
                setEditingPageName(true);
              }}
              className="group flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-slate-100 min-w-0 cursor-pointer"
              title="Click to rename homepage"
            >
              <span className="font-display font-bold text-slate-900 text-sm truncate">
                {generalSettings.homepageName}
              </span>
              <Edit3 className="w-3.5 h-3.5 text-slate-400 group-hover:text-orange-600 shrink-0" />
            </button>
          )}

          <span
            className={`hidden md:inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold capitalize whitespace-nowrap shrink-0 ${
              generalSettings.status === 'published'
                ? 'bg-emerald-50 text-emerald-700'
                : generalSettings.status === 'scheduled'
                ? 'bg-amber-50 text-amber-800'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {generalSettings.status}
          </span>

          {hasUnsavedChanges && (
            <span className="inline-flex items-center px-2 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200 text-[11px] font-semibold whitespace-nowrap shrink-0">
              Unsaved changes
            </span>
          )}
        </div>

        {/* Center: Responsive Preview Mode Switcher (Desktop / Tablet / Mobile) */}
        <div className="hidden xl:flex items-center gap-1 p-1 rounded-lg bg-slate-100 shrink-0">
          {(
            [
              { id: 'mobile', label: 'Mobile', icon: <Smartphone className="w-3.5 h-3.5" /> },
              { id: 'tablet', label: 'Tablet', icon: <Tablet className="w-3.5 h-3.5" /> },
              { id: 'desktop', label: 'Desktop', icon: <Monitor className="w-3.5 h-3.5" /> },
            ] as { id: BuilderViewport; label: string; icon: React.ReactNode }[]
          ).map((vp) => (
            <button
              key={vp.id}
              type="button"
              onClick={() => setPreviewViewport(vp.id)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                previewViewport === vp.id
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {vp.icon}
              <span>{vp.label}</span>
            </button>
          ))}
        </div>

        {/* Right: Preview | Save Draft | Publish | Save & Close */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setPreviewMode(!isPreviewMode)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              isPreviewMode
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{isPreviewMode ? 'Editing Off (Preview)' : 'Preview'}</span>
          </button>

          <button
            type="button"
            onClick={() => saveDraft()}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Draft</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPublishMode(
                generalSettings.status === 'scheduled' ? 'scheduled' : 'published'
              );
              setPublishModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Rocket className="w-3.5 h-3.5 text-orange-400" />
            <span>Publish</span>
          </button>

          <button
            type="button"
            onClick={handleSaveAndClose}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold shadow-2xs whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Save & Close</span>
          </button>
        </div>
      </header>

      {/* ========================================================================
         Three-Panel Visual Editor Body
         ======================================================================== */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {!isPreviewMode && (
          <ComponentLibraryPanel
            onDragStartType={(t) => setDraggingNewType(t)}
            onDragEndAll={() => setDraggingNewType(null)}
          />
        )}

        <LivePreviewCanvas
          draggingNewType={draggingNewType}
          onRequestDelete={(comp) => setDeleteTarget(comp)}
        />

        {!isPreviewMode && <ComponentSettingsPanel />}
      </div>

      {/* ========================================================================
         Publish Confirmation Modal
         ======================================================================== */}
      {publishModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Publish Homepage"
        >
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Rocket className="w-4 h-4 text-orange-600" />
                <h2 className="font-display font-bold text-slate-900 text-base">
                  Publish Homepage Layout
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPublishModalOpen(false)}
                aria-label="Close publish modal"
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <p className="text-slate-600">
                Publishing updates the live prototype state for{' '}
                <strong className="text-slate-900">{generalSettings.homepageName}</strong> and
                records a snapshot in Publishing History.
              </p>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPublishMode('published')}
                  className={`py-2.5 px-3 rounded-xl border text-left cursor-pointer ${
                    publishMode === 'published'
                      ? 'border-orange-500 bg-orange-50 text-orange-900'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  <p className="font-bold">Publish Now</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Active immediately in preview</p>
                </button>
                <button
                  type="button"
                  onClick={() => setPublishMode('scheduled')}
                  className={`py-2.5 px-3 rounded-xl border text-left cursor-pointer ${
                    publishMode === 'scheduled'
                      ? 'border-orange-500 bg-orange-50 text-orange-900'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  <p className="font-bold">Schedule Window</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Optional Start & End Date</p>
                </button>
              </div>

              {publishMode === 'scheduled' && (
                <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <label className="block font-semibold text-slate-700">
                    Start Date
                    <input
                      type="date"
                      value={schedStart}
                      onChange={(e) => setSchedStart(e.target.value)}
                      className="mt-1 w-full px-2 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                    />
                  </label>
                  <label className="block font-semibold text-slate-700">
                    End Date
                    <input
                      type="date"
                      value={schedEnd}
                      onChange={(e) => setSchedEnd(e.target.value)}
                      className="mt-1 w-full px-2 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                    />
                  </label>
                </div>
              )}

              <label className="block font-semibold text-slate-700">
                Version Note (Optional)
                <input
                  type="text"
                  value={publishNote}
                  onChange={(e) => setPublishNote(e.target.value)}
                  placeholder="e.g., Added weekend Mekong Dining banner and BKK1 coffee picks"
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </label>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPublishModalOpen(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  publishHomepage({
                    status: publishMode,
                    startDate: publishMode === 'scheduled' ? schedStart : generalSettings.startDate,
                    endDate: publishMode === 'scheduled' ? schedEnd : generalSettings.endDate,
                    note: publishNote.trim() || undefined,
                  });
                  setPublishNote('');
                  setPublishModalOpen(false);
                }}
                className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
              >
                {publishMode === 'scheduled' ? 'Confirm Schedule' : 'Confirm & Publish'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================
         Delete Component Confirmation Modal
         ======================================================================== */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Delete Component Confirmation"
        >
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display font-bold text-slate-900 text-base">
                  Remove &ldquo;{deleteTarget.content.sectionName}&rdquo;?
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Only this homepage section instance will be removed. All underlying shops,
                  products, group deals, and events remain intact.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteComponent(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                Delete Component
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================
         Unsaved Changes Confirmation Modal
         ======================================================================== */}
      {unsavedConfirmOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Unsaved Changes Confirmation"
        >
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-slate-200 p-5 space-y-4">
            <h2 className="font-display font-bold text-slate-900 text-base">
              You have unsaved homepage edits
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Save your visual layout changes as a draft before returning to Platform CMS, or
              discard changes made since your last save.
            </p>
            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setUnsavedConfirmOpen(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Keep Editing
              </button>
              <button
                type="button"
                onClick={() => {
                  discardChanges();
                  setUnsavedConfirmOpen(false);
                  onExitBuilder();
                }}
                className="px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                Discard & Exit
              </button>
              <button
                type="button"
                onClick={() => {
                  saveDraft('Saved before leaving Visual Homepage Builder.');
                  setUnsavedConfirmOpen(false);
                  onExitBuilder();
                }}
                className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
              >
                Save Draft & Exit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
