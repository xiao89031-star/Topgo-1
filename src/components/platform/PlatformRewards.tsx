import React, { useCallback, useEffect, useState } from 'react';
import { Award, CalendarDays, Coins, Gift, Plus, Users } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { apiRequest } from '../../services/platformApi';
import type {
  ActiveStatus,
  DailyCheckinConfig,
  MembershipLevel,
  PointsRule,
  PointsTransaction,
  ReferralConfig,
  ReferralRecord,
  RewardItem,
} from '../../types/topgo';
import { StatusLabel } from '../shared/TopGoBrand';
import {
  PlatformErrorState,
  PlatformLoadingState,
  PlatformPermissionDenied,
} from './PlatformUi';

interface RewardsPayload {
  membershipLevels: MembershipLevel[];
  pointsRules: PointsRule[];
  pointsTransactions: PointsTransaction[];
  dailyCheckinConfig: DailyCheckinConfig;
  rewardsCatalog: RewardItem[];
  referralConfig: ReferralConfig;
  referralRecords: ReferralRecord[];
}

export const PlatformRewards: React.FC = () => {
  const { state, hasAdminPermission, refreshFromBackend, showToast } = useTopGo();
  const [data, setData] = useState<RewardsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'membership' | 'points' | 'checkin' | 'catalog' | 'referral'>('membership');

  // Manual points adjustment
  const [adjUserId, setAdjUserId] = useState('');
  const [adjDelta, setAdjDelta] = useState('');
  const [adjReason, setAdjReason] = useState('');
  const [adjBusy, setAdjBusy] = useState(false);

  // Rule inline editing drafts
  const [ruleDrafts, setRuleDrafts] = useState<Record<string, string>>({});

  // Checkin draft
  const [checkinDraft, setCheckinDraft] = useState<DailyCheckinConfig | null>(null);

  // Referral draft
  const [referralDraft, setReferralDraft] = useState<ReferralConfig | null>(null);

  // New Reward form
  const [rewTitle, setRewTitle] = useState('');
  const [rewDesc, setRewDesc] = useState('');
  const [rewPts, setRewPts] = useState('');
  const [rewStock, setRewStock] = useState('');

  // Tier editing draft
  const [tierDrafts, setTierDrafts] = useState<Record<string, { minPoints: string; status: ActiveStatus }>>({});

  const canManage = hasAdminPermission('rewards.manage');
  const canAdjustPoints = hasAdminPermission('rewards.adjust_points');

  const loadRewards = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await apiRequest<RewardsPayload>('/api/platform/rewards');
    if (res.ok && res.data) {
      setData(res.data);
      setCheckinDraft(res.data.dailyCheckinConfig);
      setReferralDraft(res.data.referralConfig);
      const rDrafts: Record<string, string> = {};
      res.data.pointsRules.forEach((r) => {
        rDrafts[r.id] = r.pointsAmount === null ? '' : String(r.pointsAmount);
      });
      setRuleDrafts(rDrafts);
      const tDrafts: Record<string, { minPoints: string; status: ActiveStatus }> = {};
      res.data.membershipLevels.forEach((t) => {
        tDrafts[t.id] = {
          minPoints: t.minPointsRequired === null ? '' : String(t.minPointsRequired),
          status: t.status,
        };
      });
      setTierDrafts(tDrafts);
      if (!adjUserId && state.users[0]) {
        setAdjUserId(state.users[0].id);
      }
    } else {
      setError(res.error || 'Failed to load membership and rewards configuration.');
    }
    setLoading(false);
  }, [adjUserId, state.users]);

  useEffect(() => {
    if (hasAdminPermission('rewards.read')) {
      void loadRewards();
    } else {
      setLoading(false);
    }
  }, [hasAdminPermission, loadRewards]);

  if (!hasAdminPermission('rewards.read')) {
    return <PlatformPermissionDenied moduleName="Membership & Rewards" requiredPermission="rewards.read" />;
  }

  if (loading) return <PlatformLoadingState label="Loading membership, points, and rewards config..." />;
  if (error || !data || !checkinDraft || !referralDraft) {
    return <PlatformErrorState message={error || 'Unable to load rewards data.'} onRetry={loadRewards} />;
  }

  const saveTier = async (tier: MembershipLevel) => {
    const draft = tierDrafts[tier.id];
    const parsed = draft?.minPoints.trim() === '' ? null : Number(draft?.minPoints);
    const res = await apiRequest('/api/platform/rewards/membership-levels', {
      method: 'POST',
      body: {
        ...tier,
        minPointsRequired: parsed !== null && Number.isFinite(parsed) ? parsed : null,
        status: draft?.status ?? tier.status,
      },
    });
    if (!res.ok) {
      showToast(res.error || 'Failed to save membership tier.');
      return;
    }
    showToast(`Membership tier "${tier.name.en}" saved.`);
    await loadRewards();
    await refreshFromBackend();
  };

  const savePointsRule = async (rule: PointsRule, toggleStatus?: ActiveStatus) => {
    const raw = ruleDrafts[rule.id] ?? '';
    const parsed = raw.trim() === '' ? null : Number(raw);
    const res = await apiRequest(`/api/platform/rewards/points-rules/${rule.id}`, {
      method: 'PUT',
      body: {
        pointsAmount: parsed !== null && Number.isFinite(parsed) ? parsed : null,
        status: toggleStatus ?? rule.status,
      },
    });
    if (!res.ok) {
      showToast(res.error || 'Failed to save points rule.');
      return;
    }
    showToast(`Points rule "${rule.label}" updated.`);
    await loadRewards();
    await refreshFromBackend();
  };

  const handleManualAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericDelta = Number(adjDelta);
    if (!adjUserId || !Number.isFinite(numericDelta) || numericDelta === 0) {
      showToast('Enter a valid non-zero points delta.');
      return;
    }
    if (adjReason.trim().length < 3) {
      showToast('Provide an audit reason (min 3 characters).');
      return;
    }
    setAdjBusy(true);
    const res = await apiRequest('/api/platform/rewards/points-adjust', {
      method: 'POST',
      body: { userId: adjUserId, delta: numericDelta, reason: adjReason.trim() },
    });
    setAdjBusy(false);
    if (!res.ok) {
      showToast(res.error || 'Points adjustment failed.');
      return;
    }
    showToast('Points adjustment recorded in ledger and audit log.');
    setAdjDelta('');
    setAdjReason('');
    await loadRewards();
    await refreshFromBackend();
  };

  const saveCheckin = async () => {
    const res = await apiRequest('/api/platform/rewards/checkin', {
      method: 'PUT',
      body: checkinDraft,
    });
    if (!res.ok) {
      showToast(res.error || 'Failed to update check-in configuration.');
      return;
    }
    showToast('Daily check-in configuration saved.');
    await loadRewards();
    await refreshFromBackend();
  };

  const addRewardItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rewTitle.trim()) return;
    const res = await apiRequest('/api/platform/rewards/catalog', {
      method: 'POST',
      body: {
        title: rewTitle.trim(),
        description: rewDesc.trim(),
        pointsRequired: rewPts.trim() === '' ? null : Number(rewPts),
        stock: rewStock.trim() === '' ? null : Number(rewStock),
        status: rewPts.trim() !== '' ? 'active' : 'inactive',
      },
    });
    if (!res.ok) {
      showToast(res.error || 'Failed to save reward item.');
      return;
    }
    showToast('Reward catalog item added.');
    setRewTitle('');
    setRewDesc('');
    setRewPts('');
    setRewStock('');
    await loadRewards();
    await refreshFromBackend();
  };

  const saveReferral = async () => {
    const res = await apiRequest('/api/platform/rewards/referral', {
      method: 'PUT',
      body: referralDraft,
    });
    if (!res.ok) {
      showToast(res.error || 'Failed to save referral settings.');
      return;
    }
    showToast('Referral configuration saved.');
    await loadRewards();
    await refreshFromBackend();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-bold text-slate-900 text-xl">Membership, Points & Rewards</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Configure membership tiers, points earning/deduction rules, daily check-in, rewards catalog, and referrals.
          Unconfirmed numeric rules remain marked as Pending Configuration until explicitly set by an administrator.
        </p>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-1.5 bg-slate-200/80 p-1 rounded-lg text-xs">
        {(
          [
            { id: 'membership', label: 'Membership Tiers', icon: <Award className="w-3.5 h-3.5" /> },
            { id: 'points', label: 'Points & Ledger', icon: <Coins className="w-3.5 h-3.5" /> },
            { id: 'checkin', label: 'Daily Check-In', icon: <CalendarDays className="w-3.5 h-3.5" /> },
            { id: 'catalog', label: 'Rewards Catalog', icon: <Gift className="w-3.5 h-3.5" /> },
            { id: 'referral', label: 'Referral Program', icon: <Users className="w-3.5 h-3.5" /> },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-md font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              tab === t.id ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: MEMBERSHIP TIERS */}
      {tab === 'membership' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Tier Name (EN / ZH / KM)</th>
                  <th className="px-4 py-3 font-semibold">Config State</th>
                  <th className="px-4 py-3 font-semibold">Min Points Required</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Save</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.membershipLevels.map((tier) => {
                  const draft = tierDrafts[tier.id] ?? { minPoints: '', status: tier.status };
                  return (
                    <tr key={tier.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{tier.name.en}</p>
                        <p className="text-[11px] text-slate-500">{tier.name.zh} · {tier.name.km}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            tier.configurationStatus === 'configured'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {tier.configurationStatus === 'configured' ? 'Configured' : 'Pending Configuration'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min={0}
                          disabled={!canManage}
                          placeholder="Not set"
                          value={draft.minPoints}
                          onChange={(e) =>
                            setTierDrafts((prev) => ({
                              ...prev,
                              [tier.id]: { ...draft, minPoints: e.target.value },
                            }))
                          }
                          className="w-28 px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <select
                          disabled={!canManage}
                          value={draft.status}
                          onChange={(e) =>
                            setTierDrafts((prev) => ({
                              ...prev,
                              [tier.id]: { ...draft, status: e.target.value as ActiveStatus },
                            }))
                          }
                          className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-xs"
                        >
                          <option value="active">Active</option>
                          <option value="inactive">Inactive</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => void saveTier(tier)}
                            className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                          >
                            Save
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

      {/* TAB 2: POINTS RULES & MANUAL ADJUSTMENT */}
      {tab === 'points' && (
        <div className="space-y-5">
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200">
              <h2 className="font-display font-bold text-slate-900 text-sm">Points Earning & Deduction Rules</h2>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {data.pointsRules.map((rule) => (
                <div key={rule.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{rule.label}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          rule.configurationStatus === 'configured'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {rule.configurationStatus === 'configured' ? 'Configured' : 'Pending Configuration'}
                      </span>
                    </div>
                    <p className="text-slate-500 mt-0.5">{rule.description}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="number"
                      disabled={!canManage}
                      placeholder="Points"
                      value={ruleDrafts[rule.id] ?? ''}
                      onChange={(e) => setRuleDrafts((prev) => ({ ...prev, [rule.id]: e.target.value }))}
                      className="w-24 px-2.5 py-1.5 border border-slate-200 rounded-lg"
                    />
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => void savePointsRule(rule, 'active')}
                        className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                      >
                        Save & Enable
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {canAdjustPoints && (
              <form
                onSubmit={handleManualAdjust}
                className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-xs"
              >
                <h2 className="font-display font-bold text-slate-900 text-sm">Manual Points Adjustment</h2>
                <p className="text-slate-500">Every manual credit or deduction requires an audit reason.</p>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">User Account</label>
                  <select
                    value={adjUserId}
                    onChange={(e) => setAdjUserId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    {state.users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({(u.pointsBalance ?? 0).toLocaleString()} pts)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Points Delta (e.g. 50 or -20)</label>
                  <input
                    type="number"
                    required
                    value={adjDelta}
                    onChange={(e) => setAdjDelta(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Audit Reason *</label>
                  <input
                    type="text"
                    required
                    value={adjReason}
                    onChange={(e) => setAdjReason(e.target.value)}
                    placeholder="e.g. Service recovery compensation"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  disabled={adjBusy}
                  className="w-full py-2 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-lg cursor-pointer"
                >
                  {adjBusy ? 'Applying...' : 'Apply Points Adjustment'}
                </button>
              </form>
            )}

            <div className={`${canAdjustPoints ? 'lg:col-span-7' : 'lg:col-span-12'} bg-white rounded-xl border border-slate-200 overflow-hidden`}>
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h2 className="font-display font-bold text-slate-900 text-sm">
                  Points Ledger ({data.pointsTransactions.length})
                </h2>
              </div>
              <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto text-xs">
                {data.pointsTransactions.length === 0 ? (
                  <p className="p-6 text-center text-slate-500">No points transactions recorded yet.</p>
                ) : (
                  data.pointsTransactions.map((tx) => (
                    <div key={tx.id} className="px-5 py-3 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900">
                          {tx.userName} · <span className="font-normal text-slate-600">{tx.reason}</span>
                        </p>
                        <p className="text-[11px] text-slate-500">
                          By {tx.actor} · {tx.createdAt} · Balance after: {tx.balanceAfter}
                        </p>
                      </div>
                      <span
                        className={`font-mono font-bold tabular-nums ${
                          tx.delta >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {tx.delta >= 0 ? `+${tx.delta}` : tx.delta} pts
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DAILY CHECK-IN */}
      {tab === 'checkin' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 text-xs max-w-2xl">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-slate-900 text-sm">Daily Check-In Rules</h2>
              <p className="text-slate-500 mt-0.5">
                Status:{' '}
                <strong className={checkinDraft.configurationStatus === 'configured' ? 'text-emerald-700' : 'text-amber-700'}>
                  {checkinDraft.configurationStatus === 'configured' ? 'Configured' : 'Pending Configuration'}
                </strong>
              </p>
            </div>
            <label className="inline-flex items-center gap-2 font-semibold text-slate-700">
              <input
                type="checkbox"
                disabled={!canManage}
                checked={checkinDraft.enabled}
                onChange={(e) => setCheckinDraft({ ...checkinDraft, enabled: e.target.checked })}
              />
              Enable Daily Check-In
            </label>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Base Daily Check-In Reward (Points)</label>
            <input
              type="number"
              min={0}
              disabled={!canManage}
              placeholder="Pending configuration"
              value={checkinDraft.baseRewardPoints ?? ''}
              onChange={(e) =>
                setCheckinDraft({
                  ...checkinDraft,
                  baseRewardPoints: e.target.value === '' ? null : Number(e.target.value),
                })
              }
              className="w-48 px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
          {canManage && (
            <button
              type="button"
              onClick={() => void saveCheckin()}
              className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-lg cursor-pointer"
            >
              Save Check-In Configuration
            </button>
          )}
        </div>
      )}

      {/* TAB 4: REWARDS CATALOG */}
      {tab === 'catalog' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {canManage && (
            <form
              onSubmit={addRewardItem}
              className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-xs self-start"
            >
              <h2 className="font-display font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-orange-500" />
                Add Reward Item
              </h2>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reward Title *</label>
                <input
                  type="text"
                  required
                  value={rewTitle}
                  onChange={(e) => setRewTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={rewDesc}
                  onChange={(e) => setRewDesc(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Points Required</label>
                  <input
                    type="number"
                    min={0}
                    value={rewPts}
                    onChange={(e) => setRewPts(e.target.value)}
                    placeholder="Pending"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Stock</label>
                  <input
                    type="number"
                    min={0}
                    value={rewStock}
                    onChange={(e) => setRewStock(e.target.value)}
                    placeholder="Unlimited"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-lg cursor-pointer"
              >
                Save Reward Item
              </button>
            </form>
          )}
          <div className={`${canManage ? 'lg:col-span-8' : 'lg:col-span-12'} bg-white rounded-xl border border-slate-200 overflow-hidden`}>
            <div className="divide-y divide-slate-100 text-xs">
              {data.rewardsCatalog.map((r) => (
                <div key={r.id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-900">{r.title}</p>
                    <p className="text-slate-500 mt-0.5">{r.description}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-orange-600">
                      {r.pointsRequired === null ? 'Pending Configuration' : `${r.pointsRequired} pts`}
                    </p>
                    <StatusLabel status={r.status} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: REFERRAL */}
      {tab === 'referral' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 text-xs max-w-2xl">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-slate-900 text-sm">Referral Program Rules</h2>
              <p className="text-slate-500 mt-0.5">
                Status:{' '}
                <strong className={referralDraft.configurationStatus === 'configured' ? 'text-emerald-700' : 'text-amber-700'}>
                  {referralDraft.configurationStatus === 'configured' ? 'Configured' : 'Pending Configuration'}
                </strong>
              </p>
            </div>
            <label className="inline-flex items-center gap-2 font-semibold text-slate-700">
              <input
                type="checkbox"
                disabled={!canManage}
                checked={referralDraft.enabled}
                onChange={(e) => setReferralDraft({ ...referralDraft, enabled: e.target.checked })}
              />
              Enable Referrals
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Referrer Reward (Points)</label>
              <input
                type="number"
                min={0}
                disabled={!canManage}
                placeholder="Pending"
                value={referralDraft.referrerPoints ?? ''}
                onChange={(e) =>
                  setReferralDraft({
                    ...referralDraft,
                    referrerPoints: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Referee Reward (Points)</label>
              <input
                type="number"
                min={0}
                disabled={!canManage}
                placeholder="Pending"
                value={referralDraft.refereePoints ?? ''}
                onChange={(e) =>
                  setReferralDraft({
                    ...referralDraft,
                    refereePoints: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Qualification Rule</label>
            <input
              type="text"
              disabled={!canManage}
              value={referralDraft.qualificationRule}
              onChange={(e) => setReferralDraft({ ...referralDraft, qualificationRule: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
          {canManage && (
            <button
              type="button"
              onClick={() => void saveReferral()}
              className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-lg cursor-pointer"
            >
              Save Referral Settings
            </button>
          )}
        </div>
      )}
    </div>
  );
};
