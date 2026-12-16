import React from 'react';
import { Download } from 'lucide-react';
import { CurrencyCode, TimelineEventRecord } from '../../../types/platformTransactionPhase4';

export interface Phase4DeepLink {
  section:
    | 'phase4_dashboard'
    | 'phase4_orders'
    | 'phase4_bookings'
    | 'phase4_payments'
    | 'phase4_cancellations'
    | 'phase4_refunds'
    | 'phase4_settlements';
  entityId?: string;
}

export function formatTxMoney(amount: number, currency: CurrencyCode): string {
  if (currency === 'KHR') {
    return `${Math.round(amount).toLocaleString()} KHR`;
  }
  return `$${amount.toFixed(2)}`;
}

export function sumByCurrency<T>(
  items: T[],
  getAmount: (item: T) => number,
  getCurrency: (item: T) => CurrencyCode
): { usd: number; khr: number } {
  let usd = 0;
  let khr = 0;
  for (const item of items) {
    if (getCurrency(item) === 'KHR') khr += getAmount(item);
    else usd += getAmount(item);
  }
  return {
    usd: Math.round(usd * 100) / 100,
    khr: Math.round(khr),
  };
}

export const CurrencyTotalsDisplay: React.FC<{
  totals: { usd: number; khr: number };
  primaryClassName?: string;
}> = ({ totals, primaryClassName = 'text-xl font-display font-bold text-slate-900 tabular-nums' }) => (
  <div>
    <p className={primaryClassName}>{formatTxMoney(totals.usd, 'USD')}</p>
    {totals.khr > 0 && (
      <p className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
        + {formatTxMoney(totals.khr, 'KHR')} (KHR)
      </p>
    )}
  </div>
);

export const TxStatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const green = new Set([
    'Completed',
    'Paid',
    'Approved',
    'Delivered / Collected',
    'Confirmed',
    'Active',
    'Eligible (Full)',
  ]);
  const orange = new Set([
    'Pending',
    'Processing',
    'Accepted',
    'Preparing',
    'Packed',
    'Ready',
    'Shipped / Ready for Pickup',
    'In Progress',
    'Checked In',
    'Requested',
    'Under Review',
    'Pending Review',
    'Partially Refunded',
    'Eligible (Partial)',
    'Pending Assessment',
  ]);
  const red = new Set([
    'Failed',
    'Rejected',
    'Cancelled',
    'Cancelled / Completed',
    'Expired',
    'Returned',
    'No-show',
    'Non-Refundable',
  ]);

  let style = 'bg-slate-100 text-slate-600 border-slate-200';
  if (green.has(status)) {
    style = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  } else if (orange.has(status)) {
    style = 'bg-amber-50 text-amber-800 border-amber-200';
  } else if (red.has(status)) {
    style = 'bg-rose-50 text-rose-700 border-rose-200';
  }

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap ${style}`}
    >
      {status}
    </span>
  );
};

export const TxTimelineList: React.FC<{
  title?: string;
  events: TimelineEventRecord[];
}> = ({ title = 'Status Timeline', events }) => (
  <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
    <h3 className="font-display font-bold text-slate-900 text-sm border-b border-slate-200 pb-2.5">
      {title} ({events.length})
    </h3>
    {events.length === 0 ? (
      <p className="text-xs text-slate-500 py-2">No timeline events recorded yet.</p>
    ) : (
      <ol className="space-y-3">
        {[...events].reverse().map((ev) => (
          <li
            key={ev.id}
            className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 pb-3 border-b border-slate-100 last:border-b-0 last:pb-0 text-xs"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <TxStatusBadge status={ev.status} />
                <span className="font-semibold text-slate-800">{ev.updatedBy}</span>
              </div>
              <p className="text-slate-600">{ev.notes}</p>
            </div>
            <span className="font-mono text-[11px] text-slate-500 tabular-nums whitespace-nowrap shrink-0">
              {ev.timestamp}
            </span>
          </li>
        ))}
      </ol>
    )}
  </div>
);

export function downloadMockCsv(
  filename: string,
  headers: string[],
  rows: (string | number)[][]
) {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join(
    '\n'
  );
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const MockCsvExportButton: React.FC<{
  label?: string;
  onExport: () => void;
}> = ({ label = 'Export CSV', onExport }) => (
  <button
    type="button"
    onClick={onExport}
    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
  >
    <Download className="w-3.5 h-3.5 text-slate-500" />
    <span>{label}</span>
  </button>
);
