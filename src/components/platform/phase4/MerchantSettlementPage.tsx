import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileText,
  Plus,
  Search,
  Sliders,
  X,
} from 'lucide-react';
import { usePhase1Config } from '../../../context/PlatformConfigPhase1Context';
import { usePhase4Transactions } from '../../../context/PlatformTransactionPhase4Context';
import {
  CommissionModelType,
  CommissionRuleMock,
  CurrencyCode,
  MerchantSettlementRecord,
  SettlementPeriodType,
  SettlementStatus,
} from '../../../types/platformTransactionPhase4';
import { Phase1PageHeader } from '../phase1/Phase1SharedUi';
import { PlatformConfirmDialog, PlatformEmptyState, PlatformPagination } from '../PlatformUi';
import {
  CurrencyTotalsDisplay,
  downloadMockCsv,
  formatTxMoney,
  MockCsvExportButton,
  Phase4DeepLink,
  sumByCurrency,
  TxStatusBadge,
  TxTimelineList,
} from './Phase4SharedUi';

type SettlementTab = 'list' | 'dashboard' | 'generate' | 'rules';

const PERIOD_TYPES: SettlementPeriodType[] = [
  'Daily',
  'Weekly',
  'Biweekly',
  'Monthly',
  'Custom Date Range',
];

const SETTLEMENT_STATUSES: SettlementStatus[] = [
  'Draft',
  'Pending Review',
  'Approved',
  'Processing',
  'Completed',
  'Failed',
  'On Hold',
];

export const MerchantSettlementPage: React.FC<{
  initialSelectedId?: string;
  onConsumeInitialId?: () => void;
  onNavigateDeepLink: (target: Phase4DeepLink) => void;
}> = ({ initialSelectedId, onConsumeInitialId, onNavigateDeepLink }) => {
  const { verticals, merchants, shops } = usePhase1Config();
  const {
    settlements,
    commissionRules,
    orders,
    bookings,
    getActiveSettledTransactionIds,
    getCompletedSettledTransactionIds,
    getEligibleTransactionsForSettlement,
    generateSettlementRecord,
    updateSettlementStatus,
    updateCommissionRule,
  } = usePhase4Transactions();

  const [activeTab, setActiveTab] = useState<SettlementTab>('list');
  const [selectedSettlementId, setSelectedSettlementId] = useState<string | null>(null);
  const [statementPreviewSettlement, setStatementPreviewSettlement] =
    useState<MerchantSettlementRecord | null>(null);

  // List filters
  const [searchQuery, setSearchQuery] = useState('');
  const [merchantFilter, setMerchantFilter] = useState('ALL');
  const [verticalFilter, setVerticalFilter] = useState('ALL');
  const [periodFilter, setPeriodFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  // Detail & Workflow state
  const [workflowNote, setWorkflowNote] = useState('');
  const [bannerMsg, setBannerMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmCompleteOpen, setConfirmCompleteOpen] = useState(false);

  // Commission rule editing modal
  const [editingRule, setEditingRule] = useState<CommissionRuleMock | null>(null);
  const [ruleModel, setRuleModel] = useState<CommissionModelType>('Percentage-based');
  const [ruleRatePercent, setRuleRatePercent] = useState('15');
  const [ruleFixedAmount, setRuleFixedAmount] = useState('0');
  const [ruleNotes, setRuleNotes] = useState('');

  // Generate Settlement Form State
  const [genMerchantId, setGenMerchantId] = useState('MRC-1002');
  const [genShopId, setGenShopId] = useState('SHP-2002');
  const [genVerticalId, setGenVerticalId] = useState('vert_drinks');
  const [genCurrency, setGenCurrency] = useState<CurrencyCode>('USD');
  const [genPeriodType, setGenPeriodType] = useState<SettlementPeriodType>('Weekly');
  const [genPeriodStart, setGenPeriodStart] = useState('2026-12-08');
  const [genPeriodEnd, setGenPeriodEnd] = useState('2026-12-14');
  const [genPeriodLabel, setGenPeriodLabel] = useState('Dec 08 – Dec 14, 2026');
  const [genAccountMasked, setGenAccountMasked] = useState('ABA Bank · **** 7742 (Kofi Specialty)');
  const [genOtherDeductions, setGenOtherDeductions] = useState('0');
  const [genMerchantAdjustments, setGenMerchantAdjustments] = useState('0');
  const [genNotes, setGenNotes] = useState('');
  const [genSelectedTxIds, setGenSelectedTxIds] = useState<string[]>([]);

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedSettlementId(initialSelectedId);
      setActiveTab('list');
      onConsumeInitialId?.();
    }
  }, [initialSelectedId, onConsumeInitialId]);

  const verticalMap = useMemo(
    () => new Map(verticals.map((v) => [v.id, v.name.en])),
    [verticals]
  );
  const merchantMap = useMemo(
    () => new Map(merchants.map((m) => [m.id, m.merchantName])),
    [merchants]
  );
  const shopMap = useMemo(
    () => new Map(shops.map((s) => [s.id, s.name.en])),
    [shops]
  );

  const activeSettledIds = useMemo(() => getActiveSettledTransactionIds(), [settlements]);
  const completedSettledIds = useMemo(() => getCompletedSettledTransactionIds(), [settlements]);

  // Dashboard summaries (strictly separated USD / KHR via sumByCurrency)
  const dashboardStats = useMemo(() => {
    const gross = sumByCurrency(
      settlements,
      (s) => s.grossTransactionAmount,
      (s) => s.currency
    );
    const commission = sumByCurrency(
      settlements,
      (s) => s.platformCommission,
      (s) => s.currency
    );
    const net = sumByCurrency(
      settlements,
      (s) => s.netSettlementAmount,
      (s) => s.currency
    );
    const pending = sumByCurrency(
      settlements.filter((s) =>
        ['Draft', 'Pending Review', 'Approved', 'On Hold'].includes(s.settlementStatus)
      ),
      (s) => s.netSettlementAmount,
      (s) => s.currency
    );
    const processing = sumByCurrency(
      settlements.filter((s) => s.settlementStatus === 'Processing'),
      (s) => s.netSettlementAmount,
      (s) => s.currency
    );
    const completed = sumByCurrency(
      settlements.filter((s) => s.settlementStatus === 'Completed'),
      (s) => s.netSettlementAmount,
      (s) => s.currency
    );
    const refundsDed = sumByCurrency(
      settlements,
      (s) => s.refundDeduction,
      (s) => s.currency
    );
    return { gross, commission, net, pending, processing, completed, refundsDed };
  }, [settlements]);

  const chartByVertical = useMemo(() => {
    return verticals
      .map((v) => {
        const subset = settlements.filter((s) => s.verticalId === v.id);
        const usdNet = subset
          .filter((s) => s.currency === 'USD')
          .reduce((acc, s) => acc + s.netSettlementAmount, 0);
        const khrNet = subset
          .filter((s) => s.currency === 'KHR')
          .reduce((acc, s) => acc + s.netSettlementAmount, 0);
        return {
          id: v.id,
          label: v.name.en,
          count: subset.length,
          usdNet: Math.round(usdNet * 100) / 100,
          khrNet: Math.round(khrNet),
        };
      })
      .filter((r) => r.count > 0 || r.usdNet > 0 || r.khrNet > 0);
  }, [settlements, verticals]);

  const chartByMerchant = useMemo(() => {
    return merchants
      .map((m) => {
        const subset = settlements.filter((s) => s.merchantId === m.id);
        const usdNet = subset
          .filter((s) => s.currency === 'USD')
          .reduce((acc, s) => acc + s.netSettlementAmount, 0);
        const khrNet = subset
          .filter((s) => s.currency === 'KHR')
          .reduce((acc, s) => acc + s.netSettlementAmount, 0);
        return {
          id: m.id,
          label: m.merchantName,
          count: subset.length,
          usdNet: Math.round(usdNet * 100) / 100,
          khrNet: Math.round(khrNet),
        };
      })
      .filter((r) => r.count > 0 || r.usdNet > 0 || r.khrNet > 0);
  }, [settlements, merchants]);

  const monthlyTrendData = useMemo(() => {
    const months = [
      { key: '2026-10', label: 'Oct 2026', usdGross: 195, usdNet: 168.4 },
      { key: '2026-11', label: 'Nov 2026', usdGross: 248, usdNet: 214.1 },
      {
        key: '2026-12',
        label: 'Dec 2026',
        usdGross: dashboardStats.gross.usd,
        usdNet: dashboardStats.net.usd,
      },
    ];
    return months;
  }, [dashboardStats]);

  // Filtered settlement list
  const filteredSettlements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return settlements.filter((s) => {
      if (merchantFilter !== 'ALL' && s.merchantId !== merchantFilter) return false;
      if (verticalFilter !== 'ALL' && s.verticalId !== verticalFilter) return false;
      if (periodFilter !== 'ALL' && s.periodType !== periodFilter) return false;
      if (statusFilter !== 'ALL' && s.settlementStatus !== statusFilter) return false;
      if (dateFrom && s.settlementDate < dateFrom) return false;
      if (dateTo && s.settlementDate > dateTo) return false;
      if (q) {
        const mName = (merchantMap.get(s.merchantId) ?? '').toLowerCase();
        if (
          !s.id.toLowerCase().includes(q) &&
          !s.merchantId.toLowerCase().includes(q) &&
          !mName.includes(q) &&
          !s.periodLabel.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [
    settlements,
    merchantFilter,
    verticalFilter,
    periodFilter,
    statusFilter,
    dateFrom,
    dateTo,
    searchQuery,
    merchantMap,
  ]);

  const pageSize = 8;
  const pagedSettlements = filteredSettlements.slice((page - 1) * pageSize, page * pageSize);

  const selectedSettlement = useMemo(
    () => settlements.find((s) => s.id === selectedSettlementId) ?? null,
    [settlements, selectedSettlementId]
  );

  // Generation candidates & excluded counts
  const eligibleCandidates = useMemo(
    () =>
      getEligibleTransactionsForSettlement({
        merchantId: genMerchantId,
        verticalId: genVerticalId,
        periodStart: genPeriodStart,
        periodEnd: genPeriodEnd,
        currency: genCurrency,
      }),
    [genMerchantId, genVerticalId, genPeriodStart, genPeriodEnd, genCurrency, settlements, commissionRules]
  );

  const alreadySettledCountInScope = useMemo(() => {
    const orderMatches = orders.filter(
      (o) =>
        o.merchantId === genMerchantId &&
        o.verticalId === genVerticalId &&
        o.currency === genCurrency &&
        o.orderDate >= genPeriodStart &&
        o.orderDate <= genPeriodEnd &&
        activeSettledIds.has(o.id)
    ).length;
    const bookingMatches = bookings.filter(
      (b) =>
        b.merchantId === genMerchantId &&
        b.verticalId === genVerticalId &&
        b.currency === genCurrency &&
        b.bookingDate >= genPeriodStart &&
        b.bookingDate <= genPeriodEnd &&
        activeSettledIds.has(b.id)
    ).length;
    return orderMatches + bookingMatches;
  }, [
    orders,
    bookings,
    genMerchantId,
    genVerticalId,
    genCurrency,
    genPeriodStart,
    genPeriodEnd,
    activeSettledIds,
  ]);

  useEffect(() => {
    setGenSelectedTxIds(eligibleCandidates.map((c) => c.transactionId));
  }, [eligibleCandidates]);

  const genMerchantShops = useMemo(
    () => shops.filter((s) => s.merchantId === genMerchantId),
    [shops, genMerchantId]
  );

  const handleMerchantChangeForGen = (mId: string) => {
    setGenMerchantId(mId);
    const mShops = shops.filter((s) => s.merchantId === mId);
    if (mShops[0]) {
      setGenShopId(mShops[0].id);
      if (mShops[0].verticalId) {
        setGenVerticalId(mShops[0].verticalId);
      }
    }
    const mName = merchantMap.get(mId) ?? mId;
    setGenAccountMasked(`ABA Bank · **** ${mId.slice(-4)} (${mName})`);
  };

  const genPreviewTotals = useMemo(() => {
    const picked = eligibleCandidates.filter((c) => genSelectedTxIds.includes(c.transactionId));
    const gross = picked.reduce((a, c) => a + c.grossAmount, 0);
    const commissionable = picked.reduce((a, c) => a + c.commissionableAmount, 0);
    const discountContrib = picked.reduce((a, c) => a + c.discountContribution, 0);
    const refundDed = picked.reduce((a, c) => a + c.refundAmount, 0);
    const commission = picked.reduce((a, c) => a + c.commissionAmount, 0);
    const otherDed = Math.max(0, Number(genOtherDeductions) || 0);
    const adj = Number(genMerchantAdjustments) || 0;
    const net = gross - refundDed - commission - otherDed + adj;
    return {
      count: picked.length,
      gross,
      commissionable,
      discountContrib,
      refundDed,
      commission,
      otherDed,
      adj,
      net,
    };
  }, [eligibleCandidates, genSelectedTxIds, genOtherDeductions, genMerchantAdjustments]);

  const handleGenerateSettlement = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setBannerMsg('');
    const res = generateSettlementRecord({
      merchantId: genMerchantId,
      shopId: genShopId,
      verticalId: genVerticalId,
      periodType: genPeriodType,
      periodLabel: genPeriodLabel,
      periodStart: genPeriodStart,
      periodEnd: genPeriodEnd,
      settlementAccountMasked: genAccountMasked,
      currency: genCurrency,
      otherDeductions: Number(genOtherDeductions) || 0,
      merchantAdjustments: Number(genMerchantAdjustments) || 0,
      notes: genNotes,
      selectedTransactionIds: genSelectedTxIds,
    });
    if (!res.ok || !res.data) {
      setErrorMsg(res.error ?? 'Failed to generate settlement batch.');
      return;
    }
    setBannerMsg(`Generated settlement ${res.data.id} (${res.data.settlementStatus}) covering ${res.data.includedTransactions.length} transactions.`);
    setSelectedSettlementId(res.data.id);
    setActiveTab('list');
  };

  const handleSettlementTransition = (nextStatus: SettlementStatus) => {
    if (!selectedSettlement) return;
    setErrorMsg('');
    setBannerMsg('');
    const res = updateSettlementStatus(selectedSettlement.id, nextStatus, workflowNote);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Failed to update settlement status.');
      return;
    }
    setWorkflowNote('');
    setBannerMsg(
      nextStatus === 'Completed'
        ? `Settlement ${selectedSettlement.id} marked Completed (simulated payout recorded; included transactions locked).`
        : `Settlement ${selectedSettlement.id} moved to ${nextStatus}.`
    );
  };

  const handleExportListCsv = () => {
    downloadMockCsv(
      'topgo-merchant-settlements.csv',
      [
        'Settlement ID',
        'Merchant',
        'Merchant ID',
        'Vertical',
        'Period',
        'Currency',
        'Gross Amount',
        'Discount Contribution',
        'Refund Deduction',
        'Platform Commission',
        'Other Deductions',
        'Merchant Adjustments',
        'Net Settlement Amount',
        'Status',
        'Created At',
      ],
      filteredSettlements.map((s) => [
        s.id,
        merchantMap.get(s.merchantId) ?? s.merchantId,
        s.merchantId,
        verticalMap.get(s.verticalId) ?? s.verticalId,
        s.periodLabel,
        s.currency,
        s.grossTransactionAmount,
        s.discountContribution,
        s.refundDeduction,
        s.platformCommission,
        s.otherDeductions,
        s.merchantAdjustments,
        s.netSettlementAmount,
        s.settlementStatus,
        s.createdAt,
      ])
    );
  };

  const handleExportStatementCsv = (s: MerchantSettlementRecord) => {
    downloadMockCsv(
      `settlement-statement-${s.id}.csv`,
      [
        'Settlement ID',
        'Transaction ID',
        'Type',
        'Date',
        'Vertical',
        'Currency',
        'Gross Amount',
        'Commissionable Amount',
        'Discount Contribution',
        'Refund Deduction',
        'Platform Commission',
        'Net Transaction Amount',
      ],
      s.includedTransactions.map((tx) => [
        s.id,
        tx.transactionId,
        tx.transactionType,
        tx.transactionDate,
        verticalMap.get(tx.verticalId) ?? tx.verticalId,
        tx.currency,
        tx.grossAmount,
        tx.commissionableAmount,
        tx.discountContribution,
        tx.refundAmount,
        tx.commissionAmount,
        tx.netAmount,
      ])
    );
  };

  const openEditRule = (r: CommissionRuleMock) => {
    setEditingRule(r);
    setRuleModel(r.model);
    setRuleRatePercent(String(r.ratePercent));
    setRuleFixedAmount(String(r.fixedAmountPerTx));
    setRuleNotes(r.notes);
  };

  const handleSaveRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRule) return;
    const res = updateCommissionRule(editingRule.id, {
      model: ruleModel,
      ratePercent: Number(ruleRatePercent) || 0,
      fixedAmountPerTx: Number(ruleFixedAmount) || 0,
      notes: ruleNotes,
    });
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Invalid commission rule settings.');
      return;
    }
    setBannerMsg(`Updated mock commission rule ${editingRule.id}.`);
    setEditingRule(null);
  };

  // DETAIL VIEW
  if (selectedSettlement && activeTab === 'list') {
    const s = selectedSettlement;
    const otherAdjDisplay = s.merchantAdjustments - s.otherDeductions;
    const isCompleted = s.settlementStatus === 'Completed';

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedSettlementId(null);
                setErrorMsg('');
                setBannerMsg('');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Settlements</span>
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display font-bold text-slate-900 text-lg">{s.id}</h1>
                <TxStatusBadge status={s.settlementStatus} />
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-semibold">
                  {s.periodType}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {merchantMap.get(s.merchantId) ?? s.merchantId} • {verticalMap.get(s.verticalId) ?? s.verticalId} • Created {s.createdAt}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setStatementPreviewSettlement(s)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-orange-600" />
              <span>Statement Preview</span>
            </button>
            <MockCsvExportButton
              label="Statement CSV"
              onExport={() => handleExportStatementCsv(s)}
            />
          </div>
        </div>

        {bannerMsg && (
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{bannerMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left 2 cols: Sections A, B, C, D */}
          <div className="lg:col-span-2 space-y-5">
            {/* A & B: Merchant Info + Period */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2.5">
                <h3 className="font-display font-bold text-slate-900 text-sm border-b border-slate-200 pb-2">
                  A. Merchant Information
                </h3>
                <div className="text-xs space-y-1.5">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Merchant</span>
                    <span className="font-semibold text-slate-900">
                      {merchantMap.get(s.merchantId) ?? s.merchantId} ({s.merchantId})
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Shop</span>
                    <span className="font-medium text-slate-800">
                      {shopMap.get(s.shopId) ?? s.shopId} ({s.shopId})
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Vertical</span>
                    <span className="font-medium text-slate-800">
                      {verticalMap.get(s.verticalId) ?? s.verticalId}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Payout Account (Masked)</span>
                    <span className="font-mono text-slate-800">{s.settlementAccountMasked}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2.5">
                <h3 className="font-display font-bold text-slate-900 text-sm border-b border-slate-200 pb-2">
                  B. Settlement Period & Model
                </h3>
                <div className="text-xs space-y-1.5">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Period Type</span>
                    <span className="font-semibold text-slate-900">{s.periodType}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Period Range</span>
                    <span className="font-mono text-slate-800">
                      {s.periodStart} to {s.periodEnd}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Settlement Date</span>
                    <span className="font-mono text-slate-800">{s.settlementDate}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Commission Rule</span>
                    <span className="font-medium text-orange-700">{s.commissionRateOrFixedLabel}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* C. Financial Breakdown */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <h3 className="font-display font-bold text-slate-900 text-sm">
                  C. Financial Breakdown ({s.currency})
                </h3>
                <span className="text-[11px] font-mono text-slate-500">
                  Net = Gross − Refund − Commission − Other Deductions + Adjustments
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-slate-500">Gross Transaction</p>
                  <p className="text-base font-display font-bold text-slate-900 tabular-nums mt-0.5">
                    {formatTxMoney(s.grossTransactionAmount, s.currency)}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-slate-500">Eligible Commissionable</p>
                  <p className="text-base font-display font-bold text-slate-900 tabular-nums mt-0.5">
                    {formatTxMoney(s.eligibleCommissionableAmount, s.currency)}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-slate-500">Discount Contribution</p>
                  <p className="text-base font-display font-bold text-slate-700 tabular-nums mt-0.5">
                    {formatTxMoney(s.discountContribution, s.currency)}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-rose-50/60 border border-rose-200">
                  <p className="text-rose-700">Refund Deduction</p>
                  <p className="text-base font-display font-bold text-rose-700 tabular-nums mt-0.5">
                    -{formatTxMoney(s.refundDeduction, s.currency)}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-200">
                  <p className="text-amber-800">Platform Commission</p>
                  <p className="text-base font-display font-bold text-amber-800 tabular-nums mt-0.5">
                    -{formatTxMoney(s.platformCommission, s.currency)}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-slate-500">Other Deductions</p>
                  <p className="text-base font-display font-bold text-slate-800 tabular-nums mt-0.5">
                    -{formatTxMoney(s.otherDeductions, s.currency)}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-slate-500">Merchant Adjustments</p>
                  <p className="text-base font-display font-bold text-emerald-700 tabular-nums mt-0.5">
                    +{formatTxMoney(s.merchantAdjustments, s.currency)}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-300">
                  <p className="text-emerald-800 font-semibold">Net Settlement</p>
                  <p className="text-lg font-display font-bold text-emerald-800 tabular-nums mt-0.5">
                    {formatTxMoney(s.netSettlementAmount, s.currency)}
                  </p>
                </div>
              </div>

              {s.notes && (
                <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-3 border border-slate-200">
                  <span className="font-semibold text-slate-800">Batch Notes:</span> {s.notes}
                </p>
              )}
              <p className="text-[11px] text-slate-500">
                Net Adjustment Impact: {otherAdjDisplay >= 0 ? '+' : ''}
                {formatTxMoney(otherAdjDisplay, s.currency)} (Adjustments minus Other Deductions)
              </p>
            </div>

            {/* D. Included Transactions */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <h3 className="font-display font-bold text-slate-900 text-sm">
                  D. Included Transactions ({s.includedTransactions.length})
                </h3>
                <span className="text-[11px] text-slate-500">
                  {completedSettledIds.has(s.includedTransactions[0]?.transactionId ?? '')
                    ? 'Locked against duplicate settlement'
                    : 'Assigned to this settlement batch'}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-2.5 px-4 font-semibold">Transaction ID</th>
                      <th className="py-2.5 px-4 font-semibold">Type</th>
                      <th className="py-2.5 px-4 font-semibold">Date</th>
                      <th className="py-2.5 px-4 font-semibold">Gross</th>
                      <th className="py-2.5 px-4 font-semibold">Commissionable</th>
                      <th className="py-2.5 px-4 font-semibold">Refund</th>
                      <th className="py-2.5 px-4 font-semibold">Commission</th>
                      <th className="py-2.5 px-4 font-semibold">Net</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {s.includedTransactions.map((tx) => (
                      <tr key={tx.transactionId} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-mono font-semibold">
                          <button
                            type="button"
                            onClick={() =>
                              onNavigateDeepLink({
                                section:
                                  tx.transactionType === 'Order'
                                    ? 'phase4_orders'
                                    : 'phase4_bookings',
                                entityId: tx.transactionId,
                              })
                            }
                            className="text-orange-600 hover:text-orange-700 underline cursor-pointer"
                          >
                            {tx.transactionId}
                          </button>
                        </td>
                        <td className="py-2.5 px-4 text-slate-700">{tx.transactionType}</td>
                        <td className="py-2.5 px-4 font-mono text-slate-600">{tx.transactionDate}</td>
                        <td className="py-2.5 px-4 tabular-nums font-medium">
                          {formatTxMoney(tx.grossAmount, tx.currency)}
                        </td>
                        <td className="py-2.5 px-4 tabular-nums text-slate-700">
                          {formatTxMoney(tx.commissionableAmount, tx.currency)}
                        </td>
                        <td className="py-2.5 px-4 tabular-nums text-rose-600">
                          {tx.refundAmount > 0 ? `-${formatTxMoney(tx.refundAmount, tx.currency)}` : '—'}
                        </td>
                        <td className="py-2.5 px-4 tabular-nums text-amber-700">
                          -{formatTxMoney(tx.commissionAmount, tx.currency)}
                        </td>
                        <td className="py-2.5 px-4 tabular-nums font-bold text-slate-900">
                          {formatTxMoney(tx.netAmount, tx.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Col: Workflow Actions + E. History */}
          <div className="space-y-5">
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <h3 className="font-display font-bold text-slate-900 text-sm border-b border-slate-200 pb-2">
                Settlement Workflow (Simulated)
              </h3>
              {isCompleted ? (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                  This settlement batch is <strong>Completed</strong> and locked. No real bank transfer occurs in this UI prototype.
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Workflow / Review Notes
                    </label>
                    <textarea
                      rows={2}
                      value={workflowNote}
                      onChange={(e) => setWorkflowNote(e.target.value)}
                      placeholder="Optional approval or payout batch reference..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {s.settlementStatus === 'Draft' && (
                      <button
                        type="button"
                        onClick={() => handleSettlementTransition('Pending Review')}
                        className="w-full py-2 px-3 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Submit for Pending Review
                      </button>
                    )}
                    {['Draft', 'Pending Review', 'On Hold'].includes(s.settlementStatus) && (
                      <button
                        type="button"
                        onClick={() => handleSettlementTransition('Approved')}
                        className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        Approve Settlement
                      </button>
                    )}
                    {['Approved', 'Failed'].includes(s.settlementStatus) && (
                      <button
                        type="button"
                        onClick={() => handleSettlementTransition('Processing')}
                        className="w-full py-2 px-3 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Mark as Processing
                      </button>
                    )}
                    {['Approved', 'Processing'].includes(s.settlementStatus) && (
                      <button
                        type="button"
                        onClick={() => setConfirmCompleteOpen(true)}
                        className="w-full py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        Mark as Completed (Simulate Payout)
                      </button>
                    )}
                    {s.settlementStatus !== 'On Hold' && s.settlementStatus !== 'Failed' && (
                      <button
                        type="button"
                        onClick={() => handleSettlementTransition('On Hold')}
                        className="w-full py-2 px-3 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold cursor-pointer"
                      >
                        Put On Hold
                      </button>
                    )}
                    {['Processing', 'Pending Review'].includes(s.settlementStatus) && (
                      <button
                        type="button"
                        onClick={() => handleSettlementTransition('Failed')}
                        className="w-full py-2 px-3 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                      >
                        Mark as Failed
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>

            <TxTimelineList title="E. Settlement History" events={s.history} />
          </div>
        </div>

        <PlatformConfirmDialog
          open={confirmCompleteOpen}
          title="Complete Simulated Settlement?"
          description={`Marking ${s.id} as Completed locks all ${s.includedTransactions.length} included transactions against duplicate settlement. Net payout: ${formatTxMoney(s.netSettlementAmount, s.currency)}.`}
          confirmLabel="Mark Completed"
          onConfirm={() => {
            setConfirmCompleteOpen(false);
            handleSettlementTransition('Completed');
          }}
          onCancel={() => setConfirmCompleteOpen(false)}
        />

        {statementPreviewSettlement && (
          <StatementPreviewModal
            settlement={statementPreviewSettlement}
            merchantName={merchantMap.get(statementPreviewSettlement.merchantId) ?? statementPreviewSettlement.merchantId}
            shopName={shopMap.get(statementPreviewSettlement.shopId) ?? statementPreviewSettlement.shopId}
            verticalName={verticalMap.get(statementPreviewSettlement.verticalId) ?? statementPreviewSettlement.verticalId}
            onClose={() => setStatementPreviewSettlement(null)}
            onDownloadCsv={() => handleExportStatementCsv(statementPreviewSettlement)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Phase1PageHeader
        title="Merchant Settlement"
        subtitle="Manage merchant payout batches, configurable mock commission rules, eligible unsettled transactions, and settlement statements."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <MockCsvExportButton label="Export Settlements" onExport={handleExportListCsv} />
            <button
              type="button"
              onClick={() => {
                setActiveTab('generate');
                setSelectedSettlementId(null);
                setErrorMsg('');
                setBannerMsg('');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Generate Settlement</span>
            </button>
          </div>
        }
      />

      {/* Sub-navigation Tabs */}
      <div className="bg-white rounded-xl border border-slate-200 p-1.5 inline-flex flex-wrap gap-1">
        {(
          [
            { id: 'list', label: `Settlement List (${settlements.length})` },
            { id: 'dashboard', label: 'Settlement Dashboard' },
            { id: 'generate', label: 'Generate Settlement' },
            { id: 'rules', label: `Commission Rules (${commissionRules.length})` },
          ] as { id: SettlementTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setActiveTab(tab.id);
              setErrorMsg('');
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-orange-500 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {bannerMsg && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{bannerMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* TAB 1: SETTLEMENT DASHBOARD */}
      {activeTab === 'dashboard' && (
        <div className="space-y-5">
          {/* 7 Required Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-500">Total Gross Transaction Amount</p>
              <div className="mt-1">
                <CurrencyTotalsDisplay totals={dashboardStats.gross} />
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-500">Total Platform Commission</p>
              <div className="mt-1">
                <CurrencyTotalsDisplay totals={dashboardStats.commission} />
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-500">Total Merchant Net Amount</p>
              <div className="mt-1">
                <CurrencyTotalsDisplay totals={dashboardStats.net} />
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-500">Total Refund Deduction</p>
              <div className="mt-1">
                <CurrencyTotalsDisplay
                  totals={dashboardStats.refundsDed}
                  primaryClassName="text-xl font-display font-bold text-rose-600 tabular-nums"
                />
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-500">Pending Settlement</p>
              <div className="mt-1">
                <CurrencyTotalsDisplay
                  totals={dashboardStats.pending}
                  primaryClassName="text-xl font-display font-bold text-amber-700 tabular-nums"
                />
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-500">Processing Settlement</p>
              <div className="mt-1">
                <CurrencyTotalsDisplay totals={dashboardStats.processing} />
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-500">Completed Settlement</p>
              <div className="mt-1">
                <CurrencyTotalsDisplay
                  totals={dashboardStats.completed}
                  primaryClassName="text-xl font-display font-bold text-emerald-700 tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* 3 Settlement Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Chart 1: Settlement by Vertical */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <h3 className="font-display font-bold text-slate-900 text-sm">
                Settlement by Vertical (Net USD)
              </h3>
              {chartByVertical.length === 0 ? (
                <p className="text-xs text-slate-500">No settlement data available.</p>
              ) : (
                <div className="space-y-3">
                  {chartByVertical.map((row) => {
                    const maxUsd = Math.max(1, ...chartByVertical.map((x) => x.usdNet));
                    const pct = Math.round((row.usdNet / maxUsd) * 100);
                    return (
                      <div key={row.id} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-slate-700">{row.label}</span>
                          <span className="font-mono text-slate-900 tabular-nums">
                            {formatTxMoney(row.usdNet, 'USD')}
                            {row.khrNet > 0 ? ` + ${formatTxMoney(row.khrNet, 'KHR')}` : ''}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-orange-500 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Chart 2: Settlement by Merchant */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <h3 className="font-display font-bold text-slate-900 text-sm">
                Settlement by Merchant
              </h3>
              <div className="space-y-3">
                {chartByMerchant.map((row) => {
                  const maxUsd = Math.max(1, ...chartByMerchant.map((x) => x.usdNet));
                  const pct = Math.round((row.usdNet / maxUsd) * 100);
                  return (
                    <div key={row.id} className="space-y-1">
                      <div className="flex justify-between text-xs gap-2">
                        <span className="font-semibold text-slate-700 truncate">{row.label}</span>
                        <span className="font-mono text-slate-900 tabular-nums shrink-0">
                          {formatTxMoney(row.usdNet, 'USD')}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Chart 3: Monthly Settlement Trend */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <h3 className="font-display font-bold text-slate-900 text-sm">
                Monthly Settlement Trend (USD)
              </h3>
              <div className="space-y-3 pt-1">
                {monthlyTrendData.map((m) => {
                  const maxGross = Math.max(1, ...monthlyTrendData.map((x) => x.usdGross));
                  const grossPct = Math.round((m.usdGross / maxGross) * 100);
                  const netPct = Math.round((m.usdNet / maxGross) * 100);
                  return (
                    <div key={m.key} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-slate-700">{m.label}</span>
                        <span className="font-mono text-slate-600 tabular-nums">
                          Gross {formatTxMoney(m.usdGross, 'USD')} • Net {formatTxMoney(m.usdNet, 'USD')}
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden flex">
                        <div
                          className="h-full bg-emerald-500"
                          style={{ width: `${netPct}%` }}
                          title="Net Payout"
                        />
                        <div
                          className="h-full bg-orange-400"
                          style={{ width: `${Math.max(0, grossPct - netPct)}%` }}
                          title="Commission & Deductions"
                        />
                      </div>
                    </div>
                  );
                })}
                <div className="flex items-center gap-4 pt-2 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Net Settlement
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-orange-400" /> Commission & Deductions
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: COMMISSION RULES */}
      {activeTab === 'rules' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Configurable Mock Commission Rules
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Supports percentage-based commission on Eligible Commissionable Amount or fixed platform fee per transaction.
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3 px-4 font-semibold">Rule ID</th>
                  <th className="py-3 px-4 font-semibold">Merchant</th>
                  <th className="py-3 px-4 font-semibold">Vertical</th>
                  <th className="py-3 px-4 font-semibold">Commission Model</th>
                  <th className="py-3 px-4 font-semibold">Rate / Fixed Fee</th>
                  <th className="py-3 px-4 font-semibold">Notes</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {commissionRules.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono font-semibold text-slate-700">{r.id}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {merchantMap.get(r.merchantId) ?? r.merchantId}
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {verticalMap.get(r.verticalId) ?? r.verticalId}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                        {r.model}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-orange-700 tabular-nums">
                      {r.model === 'Percentage-based'
                        ? `${r.ratePercent}%`
                        : `${formatTxMoney(r.fixedAmountPerTx, r.currency)} / tx`}
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs">{r.notes}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openEditRule(r)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: GENERATE SETTLEMENT */}
      {activeTab === 'generate' && (
        <form onSubmit={handleGenerateSettlement} className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-5">
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <h2 className="font-display font-bold text-slate-900 text-sm">
                  1. Settlement Batch Parameters
                </h2>
                <span className="text-[11px] text-slate-500">Frontend Simulation Only</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Merchant</label>
                  <select
                    value={genMerchantId}
                    onChange={(e) => handleMerchantChangeForGen(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                  >
                    {merchants.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.merchantName} ({m.id})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Shop</label>
                  <select
                    value={genShopId}
                    onChange={(e) => setGenShopId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                  >
                    {genMerchantShops.map((sh) => (
                      <option key={sh.id} value={sh.id}>
                        {sh.name.en} ({sh.id})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Business Vertical</label>
                  <select
                    value={genVerticalId}
                    onChange={(e) => setGenVerticalId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                  >
                    {verticals.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name.en}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Settlement Currency</label>
                  <select
                    value={genCurrency}
                    onChange={(e) => setGenCurrency(e.target.value as CurrencyCode)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="KHR">KHR (Riel)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Period Type</label>
                  <select
                    value={genPeriodType}
                    onChange={(e) => setGenPeriodType(e.target.value as SettlementPeriodType)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                  >
                    {PERIOD_TYPES.map((pt) => (
                      <option key={pt} value={pt}>
                        {pt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Period Label</label>
                  <input
                    type="text"
                    value={genPeriodLabel}
                    onChange={(e) => setGenPeriodLabel(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Period Start</label>
                  <input
                    type="date"
                    value={genPeriodStart}
                    onChange={(e) => setGenPeriodStart(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Period End</label>
                  <input
                    type="date"
                    value={genPeriodEnd}
                    onChange={(e) => setGenPeriodEnd(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Masked Payout Account Reference
                  </label>
                  <input
                    type="text"
                    value={genAccountMasked}
                    onChange={(e) => setGenAccountMasked(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Eligible Unsettled Transactions */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display font-bold text-slate-900 text-sm">
                    2. Eligible Unsettled Transactions ({eligibleCandidates.length})
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Only completed/delivered/confirmed paid transactions not already assigned to another settlement batch appear here.
                  </p>
                </div>
                {alreadySettledCountInScope > 0 && (
                  <span className="px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800">
                    {alreadySettledCountInScope} already-settled tx excluded (duplicate protection)
                  </span>
                )}
              </div>

              {eligibleCandidates.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No eligible unsettled transactions match the selected Merchant / Vertical / Currency / Period. Try selecting another merchant (e.g., Kofi Coffee Roasters / Drinks, or Mekong Hospitality / SPA, or Angkor Peak / Tours or Sports) or widening the date range.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="py-2.5 px-4 font-semibold">Include</th>
                        <th className="py-2.5 px-4 font-semibold">Transaction ID</th>
                        <th className="py-2.5 px-4 font-semibold">Type</th>
                        <th className="py-2.5 px-4 font-semibold">Date</th>
                        <th className="py-2.5 px-4 font-semibold">Gross</th>
                        <th className="py-2.5 px-4 font-semibold">Commissionable</th>
                        <th className="py-2.5 px-4 font-semibold">Commission</th>
                        <th className="py-2.5 px-4 font-semibold">Line Net</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {eligibleCandidates.map((tx) => {
                        const checked = genSelectedTxIds.includes(tx.transactionId);
                        return (
                          <tr key={tx.transactionId} className="hover:bg-slate-50">
                            <td className="py-2.5 px-4">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setGenSelectedTxIds((prev) => [...prev, tx.transactionId]);
                                  } else {
                                    setGenSelectedTxIds((prev) =>
                                      prev.filter((id) => id !== tx.transactionId)
                                    );
                                  }
                                }}
                                className="rounded border-slate-300 text-orange-500 focus:ring-orange-500"
                              />
                            </td>
                            <td className="py-2.5 px-4 font-mono font-semibold text-slate-900">
                              {tx.transactionId}
                            </td>
                            <td className="py-2.5 px-4 text-slate-600">{tx.transactionType}</td>
                            <td className="py-2.5 px-4 font-mono text-slate-600">
                              {tx.transactionDate}
                            </td>
                            <td className="py-2.5 px-4 tabular-nums">
                              {formatTxMoney(tx.grossAmount, tx.currency)}
                            </td>
                            <td className="py-2.5 px-4 tabular-nums">
                              {formatTxMoney(tx.commissionableAmount, tx.currency)}
                            </td>
                            <td className="py-2.5 px-4 tabular-nums text-amber-700">
                              -{formatTxMoney(tx.commissionAmount, tx.currency)}
                            </td>
                            <td className="py-2.5 px-4 tabular-nums font-semibold text-emerald-700">
                              {formatTxMoney(tx.netAmount, tx.currency)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Live Calculation Summary */}
          <div className="space-y-5">
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <h3 className="font-display font-bold text-slate-900 text-sm border-b border-slate-200 pb-2">
                3. Adjustments & Live Net Preview
              </h3>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Other Deductions ({genCurrency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={genOtherDeductions}
                    onChange={(e) => setGenOtherDeductions(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Merchant Adjustments ({genCurrency})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={genMerchantAdjustments}
                    onChange={(e) => setGenMerchantAdjustments(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Batch Notes</label>
                  <textarea
                    rows={2}
                    value={genNotes}
                    onChange={(e) => setGenNotes(e.target.value)}
                    placeholder="Reason for adjustments or payout instructions..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Selected Transactions</span>
                  <span className="font-semibold text-slate-900">{genPreviewTotals.count}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Gross Amount</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {formatTxMoney(genPreviewTotals.gross, genCurrency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Refund Deduction</span>
                  <span className="font-mono text-rose-600">
                    -{formatTxMoney(genPreviewTotals.refundDed, genCurrency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Platform Commission</span>
                  <span className="font-mono text-amber-700">
                    -{formatTxMoney(genPreviewTotals.commission, genCurrency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Other Deductions</span>
                  <span className="font-mono text-slate-700">
                    -{formatTxMoney(genPreviewTotals.otherDed, genCurrency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Merchant Adjustments</span>
                  <span className="font-mono text-emerald-700">
                    +{formatTxMoney(genPreviewTotals.adj, genCurrency)}
                  </span>
                </div>
                <div className="border-t border-slate-200 pt-2 flex justify-between items-center">
                  <span className="font-bold text-slate-900">Net Settlement</span>
                  <span className="text-base font-display font-bold text-emerald-700 tabular-nums">
                    {formatTxMoney(genPreviewTotals.net, genCurrency)}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={genPreviewTotals.count === 0}
                className="w-full py-2.5 px-4 rounded-lg bg-orange-500 hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer"
              >
                Generate Draft Settlement Batch
              </button>
            </div>
          </div>
        </form>
      )}

      {/* TAB 4: SETTLEMENT LIST */}
      {activeTab === 'list' && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
            <div className="lg:col-span-2 relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search Settlement ID, Merchant, Period..."
                className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              />
            </div>

            <select
              value={merchantFilter}
              onChange={(e) => {
                setMerchantFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 px-3 py-2 bg-white"
            >
              <option value="ALL">All Merchants</option>
              {merchants.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.merchantName}
                </option>
              ))}
            </select>

            <select
              value={verticalFilter}
              onChange={(e) => {
                setVerticalFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 px-3 py-2 bg-white"
            >
              <option value="ALL">All Verticals</option>
              {verticals.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name.en}
                </option>
              ))}
            </select>

            <select
              value={periodFilter}
              onChange={(e) => {
                setPeriodFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 px-3 py-2 bg-white"
            >
              <option value="ALL">All Periods</option>
              {PERIOD_TYPES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 px-3 py-2 bg-white"
            >
              <option value="ALL">All Statuses</option>
              {SETTLEMENT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center gap-2">
              <span className="text-slate-500 font-medium">Settlement Date:</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
              />
              <span className="text-slate-400">to</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
              />
              {(searchQuery ||
                merchantFilter !== 'ALL' ||
                verticalFilter !== 'ALL' ||
                periodFilter !== 'ALL' ||
                statusFilter !== 'ALL' ||
                dateFrom ||
                dateTo) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setMerchantFilter('ALL');
                    setVerticalFilter('ALL');
                    setPeriodFilter('ALL');
                    setStatusFilter('ALL');
                    setDateFrom('');
                    setDateTo('');
                    setPage(1);
                  }}
                  className="text-orange-600 hover:text-orange-700 font-semibold ml-2 cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>

          {pagedSettlements.length === 0 ? (
            <PlatformEmptyState
              title="No merchant settlements match your filters"
              description="Adjust filters above or generate a new simulated settlement batch."
            />
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Settlement ID</th>
                      <th className="py-3 px-4 font-semibold">Merchant</th>
                      <th className="py-3 px-4 font-semibold">Merchant ID</th>
                      <th className="py-3 px-4 font-semibold">Vertical</th>
                      <th className="py-3 px-4 font-semibold">Period</th>
                      <th className="py-3 px-4 font-semibold">Gross Amount</th>
                      <th className="py-3 px-4 font-semibold">Discount Contrib.</th>
                      <th className="py-3 px-4 font-semibold">Refund Ded.</th>
                      <th className="py-3 px-4 font-semibold">Commission</th>
                      <th className="py-3 px-4 font-semibold">Other Adj.</th>
                      <th className="py-3 px-4 font-semibold">Net Settlement</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold">Created At</th>
                      <th className="py-3 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pagedSettlements.map((s) => {
                      const adjNet = s.merchantAdjustments - s.otherDeductions;
                      return (
                        <tr key={s.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                            {s.id}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                            {merchantMap.get(s.merchantId) ?? s.merchantId}
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-600">{s.merchantId}</td>
                          <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                            {verticalMap.get(s.verticalId) ?? s.verticalId}
                          </td>
                          <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                            <span className="font-semibold">{s.periodType}</span>
                            <div className="text-[11px] text-slate-500">{s.periodLabel}</div>
                          </td>
                          <td className="py-3 px-4 tabular-nums font-medium">
                            {formatTxMoney(s.grossTransactionAmount, s.currency)}
                          </td>
                          <td className="py-3 px-4 tabular-nums text-slate-600">
                            {formatTxMoney(s.discountContribution, s.currency)}
                          </td>
                          <td className="py-3 px-4 tabular-nums text-rose-600">
                            {s.refundDeduction > 0
                              ? `-${formatTxMoney(s.refundDeduction, s.currency)}`
                              : '—'}
                          </td>
                          <td className="py-3 px-4 tabular-nums text-amber-700">
                            -{formatTxMoney(s.platformCommission, s.currency)}
                          </td>
                          <td className="py-3 px-4 tabular-nums text-slate-700">
                            {adjNet === 0
                              ? '—'
                              : `${adjNet > 0 ? '+' : ''}${formatTxMoney(adjNet, s.currency)}`}
                          </td>
                          <td className="py-3 px-4 tabular-nums font-bold text-emerald-700">
                            {formatTxMoney(s.netSettlementAmount, s.currency)}
                          </td>
                          <td className="py-3 px-4">
                            <TxStatusBadge status={s.settlementStatus} />
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                            {s.createdAt}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedSettlementId(s.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setStatementPreviewSettlement(s)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5 text-orange-600" />
                              <span>Statement</span>
                            </button>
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
                total={filteredSettlements.length}
                onPageChange={setPage}
              />
            </div>
          )}
        </div>
      )}

      {/* Commission Rule Edit Modal */}
      {editingRule && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-orange-500" />
                <h3 className="font-display font-bold text-slate-900 text-sm">
                  Edit Commission Rule ({editingRule.id})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingRule(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveRule} className="space-y-3 text-xs">
              <div>
                <p className="font-semibold text-slate-900">
                  {merchantMap.get(editingRule.merchantId) ?? editingRule.merchantId} •{' '}
                  {verticalMap.get(editingRule.verticalId) ?? editingRule.verticalId}
                </p>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Commission Model</label>
                <select
                  value={ruleModel}
                  onChange={(e) => setRuleModel(e.target.value as CommissionModelType)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                >
                  <option value="Percentage-based">Percentage-based</option>
                  <option value="Fixed Amount per Transaction">Fixed Amount per Transaction</option>
                </select>
              </div>
              {ruleModel === 'Percentage-based' ? (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Rate Percentage (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={ruleRatePercent}
                    onChange={(e) => setRuleRatePercent(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                  />
                </div>
              ) : (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Fixed Fee per Transaction ({editingRule.currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.25"
                    value={ruleFixedAmount}
                    onChange={(e) => setRuleFixedAmount(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                  />
                </div>
              )}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Rule Notes</label>
                <textarea
                  rows={2}
                  value={ruleNotes}
                  onChange={(e) => setRuleNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingRule(null)}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                >
                  Save Commission Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Statement Preview Modal */}
      {statementPreviewSettlement && (
        <StatementPreviewModal
          settlement={statementPreviewSettlement}
          merchantName={
            merchantMap.get(statementPreviewSettlement.merchantId) ??
            statementPreviewSettlement.merchantId
          }
          shopName={
            shopMap.get(statementPreviewSettlement.shopId) ?? statementPreviewSettlement.shopId
          }
          verticalName={
            verticalMap.get(statementPreviewSettlement.verticalId) ??
            statementPreviewSettlement.verticalId
          }
          onClose={() => setStatementPreviewSettlement(null)}
          onDownloadCsv={() => handleExportStatementCsv(statementPreviewSettlement)}
        />
      )}
    </div>
  );
};

const StatementPreviewModal: React.FC<{
  settlement: MerchantSettlementRecord;
  merchantName: string;
  shopName: string;
  verticalName: string;
  onClose: () => void;
  onDownloadCsv: () => void;
}> = ({ settlement: s, merchantName, shopName, verticalName, onClose, onDownloadCsv }) => (
  <div className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4 overflow-y-auto">
    <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-3xl w-full p-6 space-y-5 my-8">
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600">
            TopGo Platform Settlement Statement (Simulated Preview)
          </span>
          <h2 className="font-display font-bold text-slate-900 text-xl mt-0.5">{s.id}</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Period: {s.periodType} ({s.periodLabel}) • Statement Date: {s.settlementDate}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onDownloadCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 rounded-xl p-4 border border-slate-200">
        <div className="space-y-1">
          <p className="text-slate-500">Payable Merchant</p>
          <p className="font-bold text-slate-900 text-sm">
            {merchantName} ({s.merchantId})
          </p>
          <p className="text-slate-600">
            {shopName} • Vertical: {verticalName}
          </p>
        </div>
        <div className="space-y-1 sm:text-right">
          <p className="text-slate-500">Settlement Account (Masked)</p>
          <p className="font-mono font-semibold text-slate-900">{s.settlementAccountMasked}</p>
          <div className="pt-1">
            <TxStatusBadge status={s.settlementStatus} />
          </div>
        </div>
      </div>

      <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 font-semibold text-slate-700">
          Itemized Financial Formula Summary ({s.currency})
        </div>
        <div className="p-4 space-y-2">
          <div className="flex justify-between">
            <span className="text-slate-600">Gross Transaction Amount</span>
            <span className="font-mono font-semibold text-slate-900">
              {formatTxMoney(s.grossTransactionAmount, s.currency)}
            </span>
          </div>
          <div className="flex justify-between text-slate-500">
            <span>Eligible Commissionable Base (excluding pass-through delivery/taxes)</span>
            <span className="font-mono">
              {formatTxMoney(s.eligibleCommissionableAmount, s.currency)}
            </span>
          </div>
          <div className="flex justify-between text-slate-500">
            <span>Discounts / Promo Contribution Recorded</span>
            <span className="font-mono">
              {formatTxMoney(s.discountContribution, s.currency)}
            </span>
          </div>
          <div className="flex justify-between text-rose-700">
            <span>Less: Refund Deduction</span>
            <span className="font-mono">-{formatTxMoney(s.refundDeduction, s.currency)}</span>
          </div>
          <div className="flex justify-between text-amber-800">
            <span>Less: Platform Commission ({s.commissionRateOrFixedLabel})</span>
            <span className="font-mono">-{formatTxMoney(s.platformCommission, s.currency)}</span>
          </div>
          <div className="flex justify-between text-slate-700">
            <span>Less: Other Deductions</span>
            <span className="font-mono">-{formatTxMoney(s.otherDeductions, s.currency)}</span>
          </div>
          <div className="flex justify-between text-emerald-700">
            <span>Plus: Merchant Adjustments</span>
            <span className="font-mono">+{formatTxMoney(s.merchantAdjustments, s.currency)}</span>
          </div>
          <div className="border-t border-slate-200 pt-2.5 flex justify-between items-center text-sm font-bold text-slate-900">
            <span>Net Settlement Amount</span>
            <span className="font-mono text-emerald-700 text-base">
              {formatTxMoney(s.netSettlementAmount, s.currency)}
            </span>
          </div>
        </div>
      </div>

      <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 font-semibold text-slate-700">
          Included Transactions ({s.includedTransactions.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50/60 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-2 px-3 font-semibold">Transaction</th>
                <th className="py-2 px-3 font-semibold">Date</th>
                <th className="py-2 px-3 font-semibold">Gross</th>
                <th className="py-2 px-3 font-semibold">Commissionable</th>
                <th className="py-2 px-3 font-semibold">Refund</th>
                <th className="py-2 px-3 font-semibold">Commission</th>
                <th className="py-2 px-3 font-semibold text-right">Net</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {s.includedTransactions.map((tx) => (
                <tr key={tx.transactionId}>
                  <td className="py-2 px-3 font-mono font-semibold text-slate-800">
                    {tx.transactionId} ({tx.transactionType})
                  </td>
                  <td className="py-2 px-3 font-mono text-slate-600">{tx.transactionDate}</td>
                  <td className="py-2 px-3 tabular-nums">
                    {formatTxMoney(tx.grossAmount, tx.currency)}
                  </td>
                  <td className="py-2 px-3 tabular-nums">
                    {formatTxMoney(tx.commissionableAmount, tx.currency)}
                  </td>
                  <td className="py-2 px-3 tabular-nums text-rose-600">
                    {tx.refundAmount > 0 ? `-${formatTxMoney(tx.refundAmount, tx.currency)}` : '—'}
                  </td>
                  <td className="py-2 px-3 tabular-nums text-amber-700">
                    -{formatTxMoney(tx.commissionAmount, tx.currency)}
                  </td>
                  <td className="py-2 px-3 tabular-nums text-right font-semibold text-slate-900">
                    {formatTxMoney(tx.netAmount, tx.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-[11px] text-slate-500 text-center">
        UI Prototype Statement Preview — No real bank payout or accounting ledger entry is triggered.
      </p>
    </div>
  </div>
);
