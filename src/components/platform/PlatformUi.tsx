import React from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Loader2,
  RefreshCw,
  ShieldAlert,
  X,
} from 'lucide-react';

export const PlatformLoadingState: React.FC<{ label?: string }> = ({
  label = 'Loading platform data from backend...',
}) => (
  <div
    role="status"
    aria-live="polite"
    className="bg-white rounded-xl border border-slate-200 p-10 flex flex-col items-center justify-center text-center gap-3"
  >
    <Loader2 className="w-6 h-6 text-orange-500 animate-spin" />
    <p className="text-xs font-medium text-slate-500">{label}</p>
  </div>
);

export const PlatformEmptyState: React.FC<{
  title: string;
  description?: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="bg-white rounded-xl border border-slate-200 p-10 flex flex-col items-center justify-center text-center gap-2">
    <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
      <Inbox className="w-5 h-5" />
    </div>
    <p className="text-sm font-semibold text-slate-900">{title}</p>
    {description && <p className="text-xs text-slate-500 max-w-md">{description}</p>}
    {action && <div className="mt-2">{action}</div>}
  </div>
);

export const PlatformErrorState: React.FC<{
  message: string;
  onRetry?: () => void;
}> = ({ message, onRetry }) => (
  <div
    role="alert"
    className="bg-rose-50 border border-rose-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
  >
    <div className="flex items-start gap-2.5">
      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
      <div className="text-xs">
        <p className="font-semibold text-rose-900">Action or data request failed</p>
        <p className="text-rose-700 mt-0.5">{message}</p>
      </div>
    </div>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-rose-200 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-lg self-start cursor-pointer"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        <span>Retry</span>
      </button>
    )}
  </div>
);

export const PlatformPermissionDenied: React.FC<{
  moduleName: string;
  requiredPermission?: string;
}> = ({ moduleName, requiredPermission }) => (
  <div
    role="alert"
    className="bg-white rounded-xl border border-amber-200 p-10 flex flex-col items-center justify-center text-center gap-3"
  >
    <div className="w-11 h-11 rounded-full bg-amber-50 flex items-center justify-center text-amber-600">
      <ShieldAlert className="w-5 h-5" />
    </div>
    <div>
      <h2 className="font-display font-bold text-slate-900 text-base">
        Permission Denied — {moduleName}
      </h2>
      <p className="text-xs text-slate-600 mt-1 max-w-md">
        Your current admin role does not have permission to access or modify this module.
        {requiredPermission ? ` Required permission: ${requiredPermission}.` : ''}
      </p>
    </div>
  </div>
);

export const PlatformPagination: React.FC<{
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (next: number) => void;
}> = ({ page, pageSize, total, onPageChange }) => {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);

  return (
    <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
      <span className="tabular-nums">
        Showing <strong className="text-slate-900">{start}–{end}</strong> of{' '}
        <strong className="text-slate-900">{total}</strong> records
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
          className="px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Prev</span>
        </button>
        <span className="px-2 font-mono tabular-nums text-slate-700">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
          className="px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 cursor-pointer"
        >
          <span>Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export const PlatformConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  tone?: 'orange' | 'danger';
  requireReason?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  tone = 'orange',
  requireReason = false,
  reasonLabel = 'Reason',
  reasonPlaceholder = 'Enter reason for audit record...',
  busy = false,
  onCancel,
  onConfirm,
}) => {
  const [reason, setReason] = React.useState('');
  const [validationError, setValidationError] = React.useState('');

  React.useEffect(() => {
    if (open) {
      setReason('');
      setValidationError('');
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (requireReason && reason.trim().length < 3) {
      setValidationError('Please enter a clear reason (at least 3 characters).');
      return;
    }
    onConfirm(reason.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display font-bold text-slate-900 text-sm">{title}</h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">{description}</p>
          {requireReason && (
            <label className="block text-xs font-medium text-slate-700">
              {reasonLabel} *
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  setValidationError('');
                }}
                placeholder={reasonPlaceholder}
                className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </label>
          )}
          {validationError && <p className="text-xs text-rose-600 font-medium">{validationError}</p>}
        </div>
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="px-3.5 py-2 border border-slate-300 bg-white hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className={`px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer disabled:opacity-50 ${
              tone === 'danger'
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-orange-500 hover:bg-orange-600'
            }`}
          >
            {busy ? 'Saving...' : confirmLabel}
          </button>
        </div>
      </form>
    </div>
  );
};
