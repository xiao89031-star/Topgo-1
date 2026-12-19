import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Flame,
  Plus,
  QrCode,
  Save,
  Search,
  Ticket,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useCampaignRewards } from '../../context/CampaignRewardsContext';
import { MerchantStaffMember, WinnerDeliveryStatus } from '../../types/campaignRewards';
import { StatusLabel } from '../shared/TopGoBrand';
import { MerchantConsoleSection } from './MerchantCampaignConsole';

export const MerchantDashboardSection: React.FC<{
  onNavigate: (sec: MerchantConsoleSection) => void;
}> = ({ onNavigate }) => {
  const { activeMerchant, campaigns, participations, coupons, winners } =
    useCampaignRewards();

  const myCampaigns = campaigns.filter((c) => c.merchantId === activeMerchant.id);
  const myIds = new Set(myCampaigns.map((c) => c.id));
  const myParticipants = participations.filter((p) => myIds.has(p.campaignId)).length;
  const myCoupons = coupons.filter((c) => c.merchantId === activeMerchant.id);
  const redeemedCount = myCoupons.filter((c) => c.status === 'redeemed').length;
  const pendingWinners = winners.filter(
    (w) => w.merchantId === activeMerchant.id && w.deliveryStatus !== 'Delivered / Claimed'
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-2xl">
            Merchant Dashboard — {activeMerchant.name}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {activeMerchant.category} · {activeMerchant.location}
          </p>
        </div>
        <div className="flex items-center gap-2 self-start">
          <button
            type="button"
            onClick={() => onNavigate('redemption')}
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <QrCode className="w-3.5 h-3.5 text-orange-500" />
            <span>Redeem Coupon</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('create_campaign')}
            className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Campaign</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>My Campaigns</span>
            <Flame className="w-4 h-4 text-orange-500" />
          </div>
          <p className="font-display font-bold text-2xl text-slate-900 mt-2 tabular-nums">
            {myCampaigns.length}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Participants</span>
            <Users className="w-4 h-4 text-orange-500" />
          </div>
          <p className="font-display font-bold text-2xl text-slate-900 mt-2 tabular-nums">
            {myParticipants}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Coupons Redeemed</span>
            <Ticket className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-display font-bold text-2xl text-emerald-600 mt-2 tabular-nums">
            {redeemedCount} / {myCoupons.length}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Pending Deliveries</span>
            <Award className="w-4 h-4 text-orange-500" />
          </div>
          <p className="font-display font-bold text-2xl text-slate-900 mt-2 tabular-nums">
            {pendingWinners}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display font-bold text-slate-900 text-sm">
            Campaign Performance
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('campaigns')}
            className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
          >
            Manage All
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Campaign</th>
                <th className="px-4 py-3 font-semibold">Dates</th>
                <th className="px-4 py-3 font-semibold text-right">Prize Tiers</th>
                <th className="px-4 py-3 font-semibold text-right">Participants</th>
                <th className="px-4 py-3 font-semibold text-right">Total Score Invested</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {myCampaigns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No campaigns created for {activeMerchant.name} yet. Click &ldquo;Create Campaign&rdquo; to launch one!
                  </td>
                </tr>
              ) : (
                myCampaigns.map((c) => {
                  const parts = participations.filter((p) => p.campaignId === c.id);
                  const totalScore = parts.reduce((s, p) => s + p.scoreInvested, 0);
                  return (
                    <tr key={c.id}>
                      <td className="px-4 py-3 font-bold text-slate-900">{c.title}</td>
                      <td className="px-4 py-3 text-slate-500 tabular-nums">
                        {c.startDate} – {c.endDate}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {c.prizeTiers.length}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {parts.length}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-orange-600 tabular-nums">
                        {totalScore}
                      </td>
                      <td className="px-4 py-3">
                        <StatusLabel
                          status={c.status === 'pending_review' ? 'pending' : c.status}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const MerchantMyCampaignsSection: React.FC<{
  onNavigate: (sec: MerchantConsoleSection) => void;
}> = ({ onNavigate }) => {
  const {
    activeMerchant,
    campaigns,
    participations,
    updateCampaignStatusByMerchant,
  } = useCampaignRewards();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const myCampaigns = campaigns.filter((c) => {
    if (c.merchantId !== activeMerchant.id) return false;
    if (statusFilter !== 'all' && c.status !== statusFilter) return false;
    if (search.trim() && !c.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            My Campaigns — {activeMerchant.name}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track campaign status, prize tier counts, and participant performance.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('create_campaign')}
          className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Campaign</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search campaigns..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 px-3 rounded-lg border border-slate-200 text-xs bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="pending_review">Pending Review</option>
          <option value="draft">Draft</option>
          <option value="paused">Paused</option>
          <option value="ended">Ended</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Campaign</th>
                <th className="px-4 py-3 font-semibold">Schedule</th>
                <th className="px-4 py-3 font-semibold text-right">Prize Tiers</th>
                <th className="px-4 py-3 font-semibold text-right">Participants</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {myCampaigns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No campaigns match your filter.
                  </td>
                </tr>
              ) : (
                myCampaigns.map((camp) => {
                  const parts = participations.filter((p) => p.campaignId === camp.id).length;
                  return (
                    <tr key={camp.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{camp.title}</p>
                        <p className="text-[11px] text-slate-500">{camp.storeLocation}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600 tabular-nums">
                        {camp.startDate} – {camp.endDate}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {camp.prizeTiers.length}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{parts}</td>
                      <td className="px-4 py-3">
                        <StatusLabel
                          status={camp.status === 'pending_review' ? 'pending' : camp.status}
                        />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onNavigate('prize_config')}
                            className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                          >
                            Edit Prizes
                          </button>
                          {camp.status === 'draft' && (
                            <button
                              type="button"
                              onClick={() =>
                                updateCampaignStatusByMerchant(camp.id, 'pending_review')
                              }
                              className="px-2.5 py-1 rounded bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                            >
                              Submit for Review
                            </button>
                          )}
                          {camp.status === 'active' && (
                            <button
                              type="button"
                              onClick={() => updateCampaignStatusByMerchant(camp.id, 'paused')}
                              className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                            >
                              Pause
                            </button>
                          )}
                          {camp.status === 'paused' && (
                            <button
                              type="button"
                              onClick={() => updateCampaignStatusByMerchant(camp.id, 'active')}
                              className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer"
                            >
                              Resume
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const MerchantParticipantsLeaderboardSection: React.FC = () => {
  const { activeMerchant, campaigns, getCampaignLeaderboard } = useCampaignRewards();
  const pool = campaigns.filter((c) => c.merchantId === activeMerchant.id);
  const availableCamps = pool.length > 0 ? pool : campaigns;
  const [selectedId, setSelectedId] = useState(availableCamps[0]?.id ?? '');
  const [search, setSearch] = useState('');

  const camp = availableCamps.find((c) => c.id === selectedId) ?? availableCamps[0];
  const entries = useMemo(() => {
    if (!camp) return [];
    return getCampaignLeaderboard(camp.id).filter(
      (e) =>
        !search.trim() ||
        e.userName.toLowerCase().includes(search.toLowerCase()) ||
        e.city.toLowerCase().includes(search.toLowerCase())
    );
  }, [camp, getCampaignLeaderboard, search]);

  if (!camp) return null;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-bold text-slate-900 text-xl">
          Participants &amp; Leaderboard
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Real-time participant ranking, Score invested, and matched dynamic prize tiers.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap gap-3">
        <select
          value={camp.id}
          onChange={(e) => setSelectedId(e.target.value)}
          className="h-9 px-3 rounded-lg border border-slate-200 text-xs font-semibold bg-white min-w-[240px]"
        >
          {availableCamps.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search participant name or city..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-xs"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Rank</th>
                <th className="px-4 py-3 font-semibold">Participant</th>
                <th className="px-4 py-3 font-semibold">City</th>
                <th className="px-4 py-3 font-semibold text-right">Score Invested</th>
                <th className="px-4 py-3 font-semibold text-right">Comments</th>
                <th className="px-4 py-3 font-semibold">Eligible Prize Tier</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No participants yet in this campaign.
                  </td>
                </tr>
              ) : (
                entries.map((entry) => (
                  <tr key={entry.userId}>
                    <td className="px-4 py-3 font-mono font-bold text-slate-900 tabular-nums">
                      #{entry.rank}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{entry.userName}</td>
                    <td className="px-4 py-3 text-slate-600">{entry.city}</td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-orange-600 tabular-nums">
                      {entry.scoreInvested}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {entry.commentsCount}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {entry.matchingTier ? entry.matchingTier.prizeName : 'No tier matched'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const MerchantWinnerManagementSection: React.FC = () => {
  const {
    activeMerchant,
    campaigns,
    winners,
    updateWinnerDeliveryStatus,
    runSimulatedDraw,
  } = useCampaignRewards();

  const myCamps = campaigns.filter((c) => c.merchantId === activeMerchant.id);
  const [statusFilter, setStatusFilter] = useState('all');
  const [drawCampaignId, setDrawCampaignId] = useState(
    myCamps[0]?.id ?? campaigns[0]?.id ?? ''
  );

  const relevantWinners = winners.filter((w) => {
    if (w.merchantId !== activeMerchant.id) return false;
    if (statusFilter !== 'all' && w.deliveryStatus !== statusFilter) return false;
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Winner Management — {activeMerchant.name}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track ranked &amp; random draw winners and update reward delivery status.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={drawCampaignId}
            onChange={(e) => setDrawCampaignId(e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-200 text-xs bg-white max-w-[220px]"
          >
            {(myCamps.length > 0 ? myCamps : campaigns).map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => runSimulatedDraw(drawCampaignId)}
            className="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Trophy className="w-3.5 h-3.5 text-orange-400" />
            <span>Generate Winners</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 px-3 rounded-lg border border-slate-200 text-xs bg-white"
        >
          <option value="all">All Delivery Statuses</option>
          <option value="Pending Dispatch">Pending Dispatch</option>
          <option value="Coupon Issued">Coupon Issued</option>
          <option value="Delivered / Claimed">Delivered / Claimed</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Winner</th>
                <th className="px-4 py-3 font-semibold">Campaign</th>
                <th className="px-4 py-3 font-semibold">Prize Won</th>
                <th className="px-4 py-3 font-semibold">Selection</th>
                <th className="px-4 py-3 font-semibold">Delivery Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {relevantWinners.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No winners recorded yet. Click &ldquo;Generate Winners&rdquo; to simulate prize allocation.
                  </td>
                </tr>
              ) : (
                relevantWinners.map((w) => (
                  <tr key={w.id}>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      {w.userName} {w.rank ? `(#${w.rank})` : ''}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{w.campaignTitle}</td>
                    <td className="px-4 py-3 font-medium text-slate-800">{w.prizeName}</td>
                    <td className="px-4 py-3 text-slate-600">{w.selectionMode}</td>
                    <td className="px-4 py-3">
                      <select
                        value={w.deliveryStatus}
                        onChange={(e) =>
                          updateWinnerDeliveryStatus(
                            w.id,
                            e.target.value as WinnerDeliveryStatus
                          )
                        }
                        className="h-8 px-2.5 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                      >
                        <option value="Pending Dispatch">Pending Dispatch</option>
                        <option value="Coupon Issued">Coupon Issued</option>
                        <option value="Delivered / Claimed">Delivered / Claimed</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const MerchantCouponRedemptionSection: React.FC = () => {
  const { activeMerchant, coupons, staffMembers, couponSettings, redeemCouponCode } =
    useCampaignRewards();
  const [codeInput, setCodeInput] = useState('');
  const storeStaff = staffMembers.filter(
    (s) => s.merchantId === activeMerchant.id && s.status === 'Active'
  );
  const [staffName, setStaffName] = useState(storeStaff[0]?.name ?? activeMerchant.name);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const storeCoupons = coupons.filter((c) => c.merchantId === activeMerchant.id);
  const availableCodes = storeCoupons.filter((c) => c.status === 'available');

  const handleRedeem = (e: React.FormEvent) => {
    e.preventDefault();
    const res = redeemCouponCode(codeInput, staffName);
    setFeedback({ ok: res.ok, msg: res.message });
    if (res.ok) setCodeInput('');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-bold text-slate-900 text-xl">
          Coupon Redemption — {activeMerchant.name}
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Verify customer coupon codes at counter checkout. Enforces Platform CMS{' '}
          {couponSettings.oneTimeRedemptionOnly ? 'One-Time Redemption' : 'Multi-Use'} policy.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 max-w-2xl">
        <form onSubmit={handleRedeem} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="sm:col-span-2 relative">
              <QrCode className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="Enter coupon code (e.g. TG-BRW-9412)..."
                className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 font-mono text-xs uppercase"
              />
            </div>
            <select
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              aria-label="Verifying staff member"
              className="h-10 px-3 rounded-lg border border-slate-200 text-xs bg-white"
            >
              <option value={activeMerchant.name}>{activeMerchant.name} (Owner)</option>
              {storeStaff.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name} ({s.role})
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="h-10 px-5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Verify &amp; Redeem Coupon</span>
          </button>
        </form>

        {availableCodes.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-slate-500 font-medium">Available Quick Codes:</span>
            {availableCodes.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCodeInput(c.code)}
                className="px-2 py-0.5 rounded bg-slate-100 hover:bg-orange-50 hover:text-orange-700 font-mono font-semibold text-slate-700 cursor-pointer"
              >
                {c.code}
              </button>
            ))}
          </div>
        )}

        {feedback && (
          <div
            className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold ${
              feedback.ok
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border border-rose-200 text-rose-700'
            }`}
          >
            {feedback.msg}
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h2 className="font-display font-bold text-slate-900 text-sm">
            Store Coupons ({storeCoupons.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Code</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Prize</th>
                <th className="px-4 py-3 font-semibold">Expires</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Verified By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {storeCoupons.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-mono font-bold text-slate-900">{c.code}</td>
                  <td className="px-4 py-3 font-medium text-slate-800">{c.userName}</td>
                  <td className="px-4 py-3 text-slate-600">{c.prizeName}</td>
                  <td className="px-4 py-3 font-mono text-slate-500 tabular-nums">{c.expiresAt}</td>
                  <td className="px-4 py-3">
                    <StatusLabel status={c.status === 'available' ? 'active' : c.status} />
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {c.redeemedByStaff ? `${c.redeemedByStaff} (${c.redeemedAt})` : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const MerchantStaffManagementSection: React.FC = () => {
  const {
    activeMerchant,
    staffMembers,
    addMerchantStaff,
    updateMerchantStaffRole,
    toggleMerchantStaffStatus,
  } = useCampaignRewards();

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<MerchantStaffMember['role']>('Counter Staff');
  const [branch, setBranch] = useState(activeMerchant.location);

  const list = staffMembers.filter((s) => s.merchantId === activeMerchant.id);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    addMerchantStaff({
      merchantId: activeMerchant.id,
      name: name.trim(),
      email: email.trim(),
      role,
      branch: branch.trim() || activeMerchant.location,
      status: 'Active',
    });
    setName('');
    setEmail('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Staff Management — {activeMerchant.name}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage store counter staff, campaign editors, and coupon verification permissions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add Staff</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Staff Member</th>
                <th className="px-4 py-3 font-semibold">Branch</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No staff members added for {activeMerchant.name}.
                  </td>
                </tr>
              ) : (
                list.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{s.name}</p>
                      <p className="text-[11px] text-slate-500">{s.email}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{s.branch}</td>
                    <td className="px-4 py-3">
                      <select
                        value={s.role}
                        onChange={(e) =>
                          updateMerchantStaffRole(
                            s.id,
                            e.target.value as MerchantStaffMember['role']
                          )
                        }
                        className="h-8 px-2.5 rounded-lg border border-slate-200 text-xs bg-white"
                      >
                        <option value="Store Manager">Store Manager</option>
                        <option value="Counter Staff">Counter Staff</option>
                        <option value="Campaign Editor">Campaign Editor</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <StatusLabel status={s.status === 'Active' ? 'active' : 'inactive'} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleMerchantStaffStatus(s.id)}
                        className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                      >
                        {s.status === 'Active' ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleAdd}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 space-y-3.5 shadow-xl text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-slate-900 text-base">
                Add Staff Member
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as MerchantStaffMember['role'])}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white"
              >
                <option value="Counter Staff">Counter Staff</option>
                <option value="Store Manager">Store Manager</option>
                <option value="Campaign Editor">Campaign Editor</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Branch</label>
              <input
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
              >
                Add Staff
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const MerchantStoreSettingsSection: React.FC = () => {
  const { activeMerchant, updateMerchantProfile } = useCampaignRewards();
  const [name, setName] = useState(activeMerchant.name);
  const [category, setCategory] = useState(activeMerchant.category);
  const [location, setLocation] = useState(activeMerchant.location);
  const [contactEmail, setContactEmail] = useState(activeMerchant.contactEmail);
  const [contactPhone, setContactPhone] = useState(activeMerchant.contactPhone);
  const [description, setDescription] = useState(activeMerchant.description);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateMerchantProfile(activeMerchant.id, {
      name: name.trim(),
      category: category.trim(),
      location: location.trim(),
      contactEmail: contactEmail.trim(),
      contactPhone: contactPhone.trim(),
      description: description.trim(),
    });
  };

  return (
    <form onSubmit={handleSave} className="space-y-5 max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Store Settings — {activeMerchant.name}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Update store location, contact details, and public brand description.
          </p>
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Save Store Settings</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Store Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Category</label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-200"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold text-slate-700 block mb-1">Store Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Contact Email</label>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Contact Phone</label>
            <input
              type="text"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-200"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold text-slate-700 block mb-1">Store Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 rounded-lg border border-slate-200"
            />
          </div>
        </div>
      </div>
    </form>
  );
};
