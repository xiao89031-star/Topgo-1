import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, DollarSign, Percent, RotateCcw } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { apiRequest } from '../../services/platformApi';
import type { RefundRecord, SettlementRecord, TransactionRecord } from '../../types/topgo';
import { StatusLabel } from '../shared/TopGoBrand';
import {
  PlatformErrorState,
  PlatformLoadingState,
  PlatformPermissionDenied,
} from './PlatformUi';

interface FinancePayload {
  transactions: TransactionRecord[];
  settlements: SettlementRecord[];
  refunds: RefundRecord[];
  commissionRatePercent: number;
  summary: {
    grossVolume: number;
    platformRevenue: number;
    merchantNetPayable: number;
    refundedVolume: number;
    paidSettlements: number;
  };
}

export const PlatformFinance: React.FC<{
  initialTab?: 'transactions' | 'settlements' | 'commission' | 'refunds';
}> = ({ initialTab = 'transactions' }) => {
  const { state, hasAdminPermission, refreshFromBackend, showToast } = useTopGo();
  const [tab, setTab] = useState<'transactions' | 'settlements' | 'commission' | 'refunds'>(initialTab);
  const [data, setData] = useState<FinancePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [commissionDraft, setCommissionDraft] = useState<string>('10');
  const [busyId, setBusyId] = useState<string | null>(null);

  const canManage = hasAdminPermission('finance.manage');
  const canManageSettings = hasAdminPermission('settings.manage');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadFinance = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await apiRequest<FinancePayload>('/api/platform/finance');
    if (res.ok && res.data) {
      setData(res.data);
      setCommissionDraft(String(res.data.commissionRatePercent));
    } else {
      setError(res.error || 'Failed to load finance data.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (hasAdminPermission('finance.read')) {
      void loadFinance();
    } else {
      setLoading(false);
    }
  }, [hasAdminPermission, loadFinance]);

  if (!hasAdminPermission('finance.read')) {
    return <PlatformPermissionDenied moduleName="Finance & Settlements" requiredPermission="finance.read" />;
  }

  if (loading) return <PlatformLoadingState label="Loading financial ledger and settlements..." />;
  if (error || !data) {
    return <PlatformErrorState message={error || 'Unable to load finance data.'} onRetry={loadFinance} />;
  }

  const paySettlement = async (id: string) => {
    setBusyId(id);
    const res = await apiRequest(`/api/platform/finance/settlements/${id}/pay`, { method: 'POST' });
    setBusyId(null);
    if (!res.ok) {
      showToast(res.error || 'Failed to mark settlement paid.');
      return;
    }
    showToast('Settlement marked as paid and logged in audit trail.');
    await loadFinance();
    await refreshFromBackend();
  };

  const decideRefund = async (id: string, decision: 'approved' | 'rejected') => {
    setBusyId(id);
    const res = await apiRequest(`/api/platform/finance/refunds/${id}/decision`, {
      method: 'POST',
      body: { decision },
    });
    setBusyId(null);
    if (!res.ok) {
      showToast(res.error || 'Failed to process refund decision.');
      return;
    }
    showToast(`Refund #${id} ${decision}.`);
    await loadFinance();
    await refreshFromBackend();
  };

  const saveCommission = async () => {
    const rate = Number(commissionDraft);
    if (!Number.isFinite(rate) || rate < 0 || rate > 50) {
      showToast('Enter a valid commission rate between 0% and 50%.');
      return;
    }
    const res = await apiRequest('/api/platform/settings', {
      method: 'PATCH',
      body: { commissionRatePercent: rate },
    });
    if (!res.ok) {
      showToast(res.error || 'Failed to update commission rate.');
      return;
    }
    showToast(`Platform commission rate updated to ${rate}%.`);
    await loadFinance();
    await refreshFromBackend();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">Finance & Settlements</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track gross volume, platform commission revenue, merchant payouts, and refund decisions
          </p>
        </div>
        <div className="inline-flex p-1 bg-slate-200/80 rounded-lg self-start text-xs">
          {(
            [
              { id: 'transactions', label: `Transactions (${data.transactions.length})` },
              { id: 'settlements', label: `Settlements (${data.settlements.length})` },
              { id: 'commission', label: 'Commission' },
              { id: 'refunds', label: `Refunds (${data.refunds.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                tab === t.id ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 font-medium">Gross Volume (Completed)</p>
          <p className="font-display font-bold text-2xl text-slate-900 mt-1 tabular-nums">
            ${data.summary.grossVolume.toFixed(2)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 font-medium">Platform Commission Revenue</p>
          <p className="font-display font-bold text-2xl text-orange-600 mt-1 tabular-nums">
            ${data.summary.platformRevenue.toFixed(2)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 font-medium">Paid Settlements</p>
          <p className="font-display font-bold text-2xl text-emerald-600 mt-1 tabular-nums">
            ${data.summary.paidSettlements.toFixed(2)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 font-medium">Refunded Volume</p>
          <p className="font-display font-bold text-2xl text-rose-600 mt-1 tabular-nums">
            ${data.summary.refundedVolume.toFixed(2)}
          </p>
        </div>
      </div>

      {tab === 'transactions' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Reference & Type</th>
                  <th className="px-4 py-3 font-semibold">Merchant</th>
                  <th className="px-4 py-3 font-semibold text-right">Amount</th>
                  <th className="px-4 py-3 font-semibold text-right">Commission</th>
                  <th className="px-4 py-3 font-semibold text-right">Net Merchant</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.transactions.map((tx) => {
                  const shop = state.merchants.find((m) => m.id === tx.merchantId);
                  return (
                    <tr key={tx.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-mono font-semibold text-slate-900">{tx.reference}</p>
                        <p className="text-[11px] text-slate-500 capitalize">
                          {tx.type.replace(/_/g, ' ')} · {tx.createdAt}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-700 font-medium">{shop?.name ?? tx.merchantId}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">${tx.amount.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right text-orange-600 font-semibold tabular-nums">
                        ${tx.commission.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-700 tabular-nums">${tx.netAmount.toFixed(2)}</td>
                      <td className="px-4 py-3">
                        <StatusLabel status={tx.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'settlements' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Merchant & Period</th>
                  <th className="px-4 py-3 font-semibold text-right">Gross</th>
                  <th className="px-4 py-3 font-semibold text-right">Fee</th>
                  <th className="px-4 py-3 font-semibold text-right">Payout</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.settlements.map((st) => {
                  const shop = state.merchants.find((m) => m.id === st.merchantId);
                  return (
                    <tr key={st.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{shop?.name ?? st.merchantId}</p>
                        <p className="text-[11px] text-slate-500">{st.period}</p>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">${st.grossAmount.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-500">${st.commissionFee.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums text-slate-900">
                        ${st.payoutAmount.toFixed(2)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusLabel status={st.status} />
                        {st.paidAt && <span className="ml-1.5 text-[11px] text-slate-400">{st.paidAt}</span>}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {canManage && st.status !== 'paid' && (
                          <button
                            type="button"
                            disabled={busyId === st.id}
                            onClick={() => void paySettlement(st.id)}
                            className="px-3 py-1 rounded bg-orange-500 hover:bg-orange-600 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Mark Paid</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'commission' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 max-w-xl text-xs">
          <div className="flex items-center gap-2">
            <Percent className="w-4 h-4 text-orange-500" />
            <h2 className="font-display font-bold text-slate-900 text-sm">Platform Commission Policy</h2>
          </div>
          <p className="text-slate-600">
            Standard platform commission percentage applied across merchant deal purchases and settlement payouts.
          </p>
          <div className="flex items-center gap-3">
            <input
              type="number"
              min={0}
              max={50}
              step={0.5}
              disabled={!canManageSettings}
              value={commissionDraft}
              onChange={(e) => setCommissionDraft(e.target.value)}
              className="w-28 px-3 py-2 border border-slate-200 rounded-lg font-semibold"
            />
            <span className="font-semibold text-slate-700">%</span>
            {canManageSettings && (
              <button
                type="button"
                onClick={() => void saveCommission()}
                className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-lg cursor-pointer"
              >
                Save Rate
              </button>
            )}
          </div>
        </div>
      )}

      {tab === 'refunds' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="divide-y divide-slate-100 text-xs">
            {data.refunds.map((rf) => {
              const shop = state.merchants.find((m) => m.id === rf.merchantId);
              return (
                <div key={rf.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <RotateCcw className="w-3.5 h-3.5 text-orange-500" />
                      <span className="font-semibold text-slate-900">
                        {rf.userName} · ${rf.amount.toFixed(2)}
                      </span>
                      <StatusLabel status={rf.status} />
                    </div>
                    <p className="text-slate-600">
                      {shop?.name ?? rf.merchantId} · Reason: {rf.reason}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Tx #{rf.transactionId} · Requested {rf.requestedAt}
                    </p>
                  </div>
                  {canManage && rf.status === 'pending' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === rf.id}
                        onClick={() => void decideRefund(rf.id, 'approved')}
                        className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                      >
                        Approve Refund
                      </button>
                      <button
                        type="button"
                        disabled={busyId === rf.id}
                        onClick={() => void decideRefund(rf.id, 'rejected')}
                        className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 font-medium cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
