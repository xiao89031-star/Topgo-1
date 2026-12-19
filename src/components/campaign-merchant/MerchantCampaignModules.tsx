import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Flame,
  Gift,
  Lock,
  Plus,
  QrCode,
  Save,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  Store,
  Ticket,
  Trash2,
  Trophy,
} from 'lucide-react';
import { useCampaignRewards } from '../../context/CampaignRewardsContext';
import { CAMPAIGN_IMAGES } from '../../data/campaignRewardsSeed';
import { Campaign, PrizeTier, RewardType } from '../../types/campaignRewards';
import { SafeImage, StatusLabel } from '../shared/TopGoBrand';

export type MerchantCampaignSectionId =
  | 'camp_dashboard'
  | 'camp_my_campaigns'
  | 'camp_create'
  | 'camp_winners'
  | 'camp_redemption'
  | 'camp_store_settings';

const COVER_CHOICES = [
  { label: 'Coffee Drops', url: CAMPAIGN_IMAGES.coffeeFestival },
  { label: 'Sunset Dining', url: CAMPAIGN_IMAGES.sunsetDining },
  { label: 'Botanical Spa', url: CAMPAIGN_IMAGES.luxurySpa },
  { label: 'Iced Latte', url: CAMPAIGN_IMAGES.icedLatte },
  { label: 'Pastry Box', url: CAMPAIGN_IMAGES.pastryBox },
  { label: 'Khmer Dish', url: CAMPAIGN_IMAGES.khmerDish },
];

// ============================================================================
// 1. MERCHANT CAMPAIGN DASHBOARD
// ============================================================================

const MerchantCampaignDashboardView: React.FC<{
  onNavigate: (id: MerchantCampaignSectionId) => void;
}> = ({ onNavigate }) => {
  const {
    activeMerchant,
    campaigns,
    participations,
    winners,
    coupons,
    couponSettings,
  } = useCampaignRewards();

  const myCampaigns = campaigns.filter((c) => c.merchantId === activeMerchant.id);
  const myIds = new Set(myCampaigns.map((c) => c.id));
  const myParticipations = participations.filter((p) => myIds.has(p.campaignId)).length;
  const myWinners = winners.filter((w) => w.merchantId === activeMerchant.id).length;
  const myCoupons = coupons.filter((c) => c.merchantId === activeMerchant.id);
  const redeemedCount = myCoupons.filter((c) => c.status === 'redeemed').length;
  const isApproved = activeMerchant.status === 'active';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Campaign Console — {activeMerchant.name}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage store campaigns, rank &amp; random draw prizes, winner coupons, and counter redemption.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('camp_create')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 self-start cursor-pointer ${
            isApproved
              ? 'bg-orange-500 hover:bg-orange-600 text-white'
              : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
          }`}
        >
          {isApproved ? <Plus className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
          <span>{isApproved ? 'Create Campaign (4 Steps)' : 'Campaign Creation Locked'}</span>
        </button>
      </div>

      {/* Approval Status Banner */}
      {!isApproved && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-xs text-amber-900">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">
              Platform Admin Approval Required ({activeMerchant.status.toUpperCase()})
            </p>
            <p className="text-amber-800 mt-0.5 leading-relaxed">
              Only Platform Admin-approved merchants can create campaigns. Ask Platform Admin in{' '}
              <strong>Platform CMS → Campaign &amp; Rewards → Merchant Approval</strong> to approve{' '}
              <strong>{activeMerchant.name}</strong>, or switch to an approved store in the top Ecosystem Switcher.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-slate-500">Store Campaigns</p>
          <p className="font-display font-extrabold text-2xl text-slate-900 tabular-nums mt-1">
            {myCampaigns.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {myCampaigns.filter((c) => c.status === 'active').length} live now
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-slate-500">Participants Joined</p>
          <p className="font-display font-extrabold text-2xl text-orange-600 tabular-nums mt-1">
            {myParticipations}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Active leaderboard entries</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-slate-500">Winners Awarded</p>
          <p className="font-display font-extrabold text-2xl text-slate-900 tabular-nums mt-1">
            {myWinners}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Rank &amp; Random Draw</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-slate-500">Coupons Redeemed</p>
          <p className="font-display font-extrabold text-2xl text-emerald-700 tabular-nums mt-1">
            {redeemedCount} / {myCoupons.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Global validity: {couponSettings.defaultValidityDays}d
          </p>
        </div>
      </div>

      {/* Quick Console Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <button
          type="button"
          onClick={() => onNavigate('camp_my_campaigns')}
          className="bg-white rounded-xl border border-slate-200 p-4 text-left hover:border-orange-400 cursor-pointer space-y-1.5"
        >
          <p className="font-display font-bold text-sm text-slate-900 flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-orange-500" />
            <span>My Campaigns</span>
          </p>
          <p className="text-slate-500">
            Track live, pending review, paused, and draft store campaigns.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('camp_winners')}
          className="bg-white rounded-xl border border-slate-200 p-4 text-left hover:border-orange-400 cursor-pointer space-y-1.5"
        >
          <p className="font-display font-bold text-sm text-slate-900 flex items-center gap-1.5">
            <Award className="w-4 h-4 text-orange-500" />
            <span>Winners &amp; Rewards</span>
          </p>
          <p className="text-slate-500">
            Run draws and dispatch winner coupons with platform validity.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('camp_redemption')}
          className="bg-white rounded-xl border border-slate-200 p-4 text-left hover:border-orange-400 cursor-pointer space-y-1.5"
        >
          <p className="font-display font-bold text-sm text-slate-900 flex items-center gap-1.5">
            <QrCode className="w-4 h-4 text-orange-500" />
            <span>Coupon Redemption</span>
          </p>
          <p className="text-slate-500">
            Verify customer codes in-store and sync directly with User App.
          </p>
        </button>
      </div>
    </div>
  );
};

// ============================================================================
// 2. MY CAMPAIGNS
// ============================================================================

const MerchantMyCampaignsListView: React.FC<{
  onNavigate: (id: MerchantCampaignSectionId) => void;
}> = ({ onNavigate }) => {
  const {
    activeMerchant,
    campaigns,
    participations,
    updateCampaignStatusByMerchant,
  } = useCampaignRewards();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const list = campaigns.filter((c) => {
    if (c.merchantId !== activeMerchant.id) return false;
    if (statusFilter !== 'all' && c.status !== statusFilter) return false;
    if (search.trim()) {
      return c.title.toLowerCase().includes(search.toLowerCase());
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            My Campaigns ({list.length})
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            All submitted campaigns require Platform Admin review before appearing in TopGo User App.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('camp_create')}
          className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Create Campaign</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search store campaigns..."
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
          <option value="rejected">Rejected</option>
          <option value="ended">Ended</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Campaign</th>
                <th className="px-4 py-3 font-semibold">Dates</th>
                <th className="px-4 py-3 font-semibold text-right">Rank / Draw Tiers</th>
                <th className="px-4 py-3 font-semibold text-right">Joined</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No campaigns found for {activeMerchant.name}.
                  </td>
                </tr>
              ) : (
                list.map((c) => {
                  const joined = participations.filter((p) => p.campaignId === c.id).length;
                  const rankCount = c.prizeTiers.filter((t) => !t.isRandomReward).length;
                  const drawCount = c.prizeTiers.filter((t) => t.isRandomReward).length;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{c.title}</p>
                        <p className="text-[11px] text-slate-500">
                          {c.shopDetails?.location || c.storeLocation}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-600 tabular-nums">
                        {c.startDate} – {c.endDate}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {rankCount} rank / {drawCount} draw
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{joined}</td>
                      <td className="px-4 py-3">
                        <StatusLabel
                          status={c.status === 'pending_review' ? 'pending' : c.status}
                        />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {c.status === 'draft' && (
                          <button
                            type="button"
                            onClick={() => updateCampaignStatusByMerchant(c.id, 'pending_review')}
                            className="px-2.5 py-1 rounded bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                          >
                            Submit for Review
                          </button>
                        )}
                        {c.status === 'active' && (
                          <button
                            type="button"
                            onClick={() => updateCampaignStatusByMerchant(c.id, 'paused')}
                            className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                          >
                            Pause
                          </button>
                        )}
                        {c.status === 'paused' && (
                          <button
                            type="button"
                            onClick={() => updateCampaignStatusByMerchant(c.id, 'active')}
                            className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer"
                          >
                            Resume
                          </button>
                        )}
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

// ============================================================================
// 3. CREATE CAMPAIGN — EXACT 4-STEP FLOW (GATED BY ADMIN APPROVAL)
// ============================================================================

function makeBlankRankTier(idx: number): PrizeTier {
  return {
    id: `rank_${Date.now()}_${idx}`,
    rewardType: 'Free Reward',
    rankFrom: idx === 0 ? 1 : idx * 20 + 1,
    rankTo: idx === 0 ? 20 : (idx + 1) * 20,
    prizeQuantity: 10,
    prizeName: '',
    prizeImage: CAMPAIGN_IMAGES.icedLatte,
    discountPercentage: 25,
    isRandomReward: false,
  };
}

function makeBlankRandomTier(idx: number): PrizeTier {
  return {
    id: `rnd_${Date.now()}_${idx}`,
    rewardType: 'Random Draw',
    rankFrom: 1,
    rankTo: 9999,
    prizeQuantity: 20,
    prizeName: '',
    prizeImage: CAMPAIGN_IMAGES.pastryBox,
    isRandomReward: true,
    randomWinnersCount: 20,
  };
}

const MerchantCreateFourStepWizard: React.FC<{
  onCompleted: () => void;
}> = ({ onCompleted }) => {
  const { activeMerchant, couponSettings, createMerchantCampaign } = useCampaignRewards();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [errorMsg, setErrorMsg] = useState('');

  // Step 1: Shop Details
  const [shopName, setShopName] = useState(activeMerchant.name);
  const [shopLocation, setShopLocation] = useState(activeMerchant.location);
  const [contactPhone, setContactPhone] = useState(activeMerchant.contactPhone);
  const [branchNotes, setBranchNotes] = useState('Redeemable during opening hours');

  // Step 2: Campaign Item
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Campaign['category']>('Coffee');
  const [startDate, setStartDate] = useState('2026-12-20');
  const [endDate, setEndDate] = useState('2027-01-20');
  const [entryScoreCost, setEntryScoreCost] = useState('20');
  const [coverImage, setCoverImage] = useState(COVER_CHOICES[0].url);

  // Step 3: Rank Rewards
  const [rankTiers, setRankTiers] = useState<PrizeTier[]>([makeBlankRankTier(0)]);

  // Step 4: Random Draw
  const [randomDraws, setRandomDraws] = useState<PrizeTier[]>([makeBlankRandomTier(0)]);

  // Confirmed Business Rule 1: Unapproved merchants cannot access campaign creation
  if (activeMerchant.status !== 'active') {
    return (
      <div className="max-w-2xl bg-white rounded-xl border border-amber-200 p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <div>
          <h1 className="font-display font-bold text-slate-900 text-lg">
            Campaign Creation Unavailable — Approval Required
          </h1>
          <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
            <strong>{activeMerchant.name}</strong> currently has status{' '}
            <span className="font-bold uppercase text-amber-700">{activeMerchant.status}</span>.
            Only Platform Admin-approved merchants can create and submit campaigns.
          </p>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 text-left">
          <p className="font-semibold text-slate-800">How to unlock:</p>
          <p className="mt-0.5">
            Switch to <strong>Platform CMS → Campaign &amp; Rewards → Merchant Approval</strong> and approve{' '}
            <strong>{activeMerchant.name}</strong>, or choose an approved store from the top Ecosystem Switcher.
          </p>
        </div>
      </div>
    );
  }

  const validateAndNext = () => {
    setErrorMsg('');
    if (step === 1) {
      if (!shopName.trim() || !shopLocation.trim() || !contactPhone.trim()) {
        setErrorMsg('Please complete all Shop Details fields.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!title.trim() || !description.trim()) {
        setErrorMsg('Please enter Campaign Item title and description.');
        return;
      }
      if (!startDate || !endDate || endDate < startDate) {
        setErrorMsg('End Date must be on or after Start Date.');
        return;
      }
      setStep(3);
    } else if (step === 3) {
      if (rankTiers.length === 0) {
        setErrorMsg('Configure at least one Rank Reward tier.');
        return;
      }
      for (let i = 0; i < rankTiers.length; i += 1) {
        const t = rankTiers[i];
        if (!t.prizeName.trim()) {
          setErrorMsg(`Rank Tier ${i + 1}: Prize Name is required.`);
          return;
        }
        if (t.rankTo < t.rankFrom) {
          setErrorMsg(`Rank Tier ${i + 1}: Rank To must be >= Rank From.`);
          return;
        }
      }
      setStep(4);
    }
  };

  const handleSubmitCampaign = (submitForReview: boolean) => {
    const validRandoms = randomDraws.filter((r) => r.prizeName.trim().length > 0);
    createMerchantCampaign(
      {
        title: title.trim(),
        description: description.trim(),
        coverImage,
        category,
        startDate,
        endDate,
        storeLocation: shopLocation.trim(),
        shopDetails: {
          shopName: shopName.trim(),
          location: shopLocation.trim(),
          contactPhone: contactPhone.trim(),
          branchNotes: branchNotes.trim(),
        },
        entryScoreCost: Math.max(0, Number(entryScoreCost) || 0),
        prizeTiers: [...rankTiers, ...validRandoms],
      },
      submitForReview
    );
    onCompleted();
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-display font-bold text-slate-900 text-xl">
          Create Campaign — {activeMerchant.name}
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          4-step workflow: Shop Details, Campaign Item, Rank Rewards, and Random Draw. Submitted campaigns require Platform Admin review before going live.
        </p>
      </div>

      {/* Exact 4-Step Progress Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { num: 1 as const, label: '1. Shop Details' },
          { num: 2 as const, label: '2. Campaign Item' },
          { num: 3 as const, label: '3. Rank Rewards' },
          { num: 4 as const, label: '4. Random Draw' },
        ].map((item) => {
          const active = step === item.num;
          const done = step > item.num;
          return (
            <button
              key={item.num}
              type="button"
              onClick={() => {
                if (item.num < step) setStep(item.num);
              }}
              className={`p-3 rounded-xl border text-left text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-orange-500 text-white border-orange-500'
                  : done
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-white text-slate-500 border-slate-200'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      {/* STEP 1: SHOP DETAILS */}
      {step === 1 && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 text-xs">
          <h2 className="font-display font-bold text-sm text-slate-900">
            Step 1: Shop Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Shop Name *</label>
              <input
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Contact Phone *</label>
              <input
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="font-semibold text-slate-700 block mb-1">Redemption Store Location *</label>
              <input
                type="text"
                value={shopLocation}
                onChange={(e) => setShopLocation(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="font-semibold text-slate-700 block mb-1">Counter Instructions</label>
              <input
                type="text"
                value={branchNotes}
                onChange={(e) => setBranchNotes(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-slate-700">
              <Lock className="w-4 h-4 text-orange-500 shrink-0" />
              <span>
                <strong>Global Coupon Validity Policy:</strong> Winner coupons stay valid for{' '}
                <strong>{couponSettings.defaultValidityDays} days</strong> from issue (set globally by Platform Admin; cannot be overridden).
              </span>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: CAMPAIGN ITEM */}
      {step === 2 && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 text-xs">
          <h2 className="font-display font-bold text-sm text-slate-900">
            Step 2: Campaign Item &amp; Schedule
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="font-semibold text-slate-700 block mb-1">Campaign Title *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Weekend Signature Coffee & Croissant Drop"
                className="w-full h-10 px-3 rounded-lg border border-slate-200"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="font-semibold text-slate-700 block mb-1">Description *</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain prizes and how TopGo users compete..."
                className="w-full p-3 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Campaign['category'])}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white"
              >
                <option value="Coffee">Coffee</option>
                <option value="Dining">Dining</option>
                <option value="SPA & Wellness">SPA &amp; Wellness</option>
                <option value="Hotel">Hotel</option>
                <option value="Shopping">Shopping</option>
                <option value="Sports">Sports</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Entry Score Cost</label>
              <input
                type="number"
                min={0}
                value={entryScoreCost}
                onChange={(e) => setEntryScoreCost(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Start Date *</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">End Date *</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono"
              />
            </div>
            <div className="sm:col-span-2 space-y-2">
              <label className="font-semibold text-slate-700 block">Campaign Cover Image</label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {COVER_CHOICES.map((img) => (
                  <button
                    key={img.url}
                    type="button"
                    onClick={() => setCoverImage(img.url)}
                    className={`rounded-xl overflow-hidden border-2 aspect-[4/3] cursor-pointer ${
                      coverImage === img.url ? 'border-orange-500' : 'border-slate-200'
                    }`}
                  >
                    <SafeImage src={img.url} alt={img.label} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: RANK REWARDS */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Step 3: Rank Rewards ({rankTiers.length})
              </h2>
              <p className="text-xs text-slate-500">
                Define leaderboard rank ranges, reward types, and prize quantities.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRankTiers((p) => [...p, makeBlankRankTier(p.length)])}
              className="px-3.5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Rank Tier</span>
            </button>
          </div>

          {rankTiers.map((tier, idx) => (
            <div
              key={tier.id}
              className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="font-bold text-slate-900">Rank Tier #{idx + 1}</span>
                {rankTiers.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setRankTiers((p) => p.filter((t) => t.id !== tier.id))}
                    className="text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="font-semibold text-slate-700 block mb-1">Prize Name *</label>
                  <input
                    type="text"
                    value={tier.prizeName}
                    onChange={(e) =>
                      setRankTiers((p) =>
                        p.map((t) => (t.id === tier.id ? { ...t, prizeName: e.target.value } : t))
                      )
                    }
                    placeholder="e.g. Free Single-Origin Latte & Croissant"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Reward Type</label>
                  <select
                    value={tier.rewardType}
                    onChange={(e) =>
                      setRankTiers((p) =>
                        p.map((t) =>
                          t.id === tier.id
                            ? { ...t, rewardType: e.target.value as RewardType }
                            : t
                        )
                      )
                    }
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="Free Reward">Free Reward</option>
                    <option value="Percentage Discount">Percentage Discount</option>
                    <option value="Fixed Voucher">Fixed Voucher</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Prize Quantity</label>
                  <input
                    type="number"
                    min={1}
                    value={tier.prizeQuantity}
                    onChange={(e) =>
                      setRankTiers((p) =>
                        p.map((t) =>
                          t.id === tier.id
                            ? { ...t, prizeQuantity: Math.max(1, Number(e.target.value) || 1) }
                            : t
                        )
                      )
                    }
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Rank From</label>
                  <input
                    type="number"
                    min={1}
                    value={tier.rankFrom}
                    onChange={(e) =>
                      setRankTiers((p) =>
                        p.map((t) =>
                          t.id === tier.id
                            ? { ...t, rankFrom: Math.max(1, Number(e.target.value) || 1) }
                            : t
                        )
                      )
                    }
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Rank To</label>
                  <input
                    type="number"
                    min={1}
                    value={tier.rankTo}
                    onChange={(e) =>
                      setRankTiers((p) =>
                        p.map((t) =>
                          t.id === tier.id
                            ? { ...t, rankTo: Math.max(1, Number(e.target.value) || 1) }
                            : t
                        )
                      )
                    }
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* STEP 4: RANDOM DRAW & REVIEW SUBMIT */}
      {step === 4 && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Step 4: Random Draw &amp; Submit for Approval
              </h2>
              <p className="text-xs text-slate-500">
                Add optional lucky draw prizes for remaining eligible participants, review coupon validity, and submit.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRandomDraws((p) => [...p, makeBlankRandomTier(p.length)])}
              className="px-3.5 py-2 rounded-lg border border-orange-300 bg-orange-50 text-orange-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Random Draw Pool</span>
            </button>
          </div>

          {randomDraws.map((rnd, idx) => (
            <div
              key={rnd.id}
              className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="font-bold text-slate-900">Random Draw Pool #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => setRandomDraws((p) => p.filter((r) => r.id !== rnd.id))}
                  className="text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="font-semibold text-slate-700 block mb-1">
                    Random Draw Prize Name
                  </label>
                  <input
                    type="text"
                    value={rnd.prizeName}
                    onChange={(e) =>
                      setRandomDraws((p) =>
                        p.map((r) => (r.id === rnd.id ? { ...r, prizeName: e.target.value } : r))
                      )
                    }
                    placeholder="e.g. Lucky Iced Coffee Coupon (leave empty to skip)"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Number of Random Winners
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={rnd.randomWinnersCount ?? rnd.prizeQuantity}
                    onChange={(e) => {
                      const val = Math.max(1, Number(e.target.value) || 1);
                      setRandomDraws((p) =>
                        p.map((r) =>
                          r.id === rnd.id
                            ? { ...r, prizeQuantity: val, randomWinnersCount: val }
                            : r
                        )
                      );
                    }}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
                  />
                </div>
              </div>
            </div>
          ))}

          {/* Submission Summary + Green Mobile App Card Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2.5 text-xs">
              <p className="font-display font-bold text-sm text-slate-900">
                Platform Submission Checklist
              </p>
              <p className="text-slate-600">
                <strong>Shop:</strong> {shopName} · {shopLocation}
              </p>
              <p className="text-slate-600">
                <strong>Campaign:</strong> {title} ({startDate} to {endDate})
              </p>
              <p className="text-slate-600">
                <strong>Rank Tiers:</strong> {rankTiers.length} configured
              </p>
              <p className="text-slate-600">
                <strong>Random Draws:</strong>{' '}
                {randomDraws.filter((r) => r.prizeName.trim()).length} configured
              </p>
              <div className="p-3 rounded-lg bg-orange-50 border border-orange-200 text-orange-900 mt-2">
                <p className="font-semibold">
                  Mandatory Review &amp; Global Coupon Policy
                </p>
                <p className="mt-0.5 text-[11px]">
                  This campaign will enter <strong>Pending Review</strong> for Platform Admin approval before going live. All issued winner coupons inherit{' '}
                  <strong>{couponSettings.defaultValidityDays}-day</strong> Platform Admin expiration.
                </p>
              </div>
            </div>

            <div className="bg-slate-100 rounded-xl border border-slate-200 p-5 flex flex-col items-center justify-center">
              <p className="text-[11px] font-semibold text-slate-500 mb-2">
                TopGo Green User App Preview
              </p>
              <div className="w-full max-w-[300px] bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="relative h-32 bg-slate-100">
                  <SafeImage src={coverImage} alt={title} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-green-600 text-white text-[10px] font-bold">
                    {category}
                  </span>
                  <p className="absolute bottom-2.5 left-3 right-3 text-white font-display font-bold text-sm truncate">
                    {title || 'Campaign Title'}
                  </p>
                </div>
                <div className="p-3 flex items-center justify-between text-xs">
                  <span className="text-slate-600 font-semibold truncate">{shopName}</span>
                  <span className="px-3 py-1 rounded-xl bg-green-600 text-white font-bold shrink-0">
                    Get Free
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Footer */}
      <div className="flex items-center justify-between gap-3 pt-2">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => (s === 4 ? 3 : s === 3 ? 2 : 1))}
            className="px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>
        ) : (
          <div />
        )}

        {step < 4 ? (
          <button
            type="button"
            onClick={validateAndNext}
            className="px-5 py-2.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Continue</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleSubmitCampaign(false)}
              className="px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Save Draft
            </button>
            <button
              type="button"
              onClick={() => handleSubmitCampaign(true)}
              className="px-5 py-2.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Submit for Admin Review</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 4. WINNERS & REWARDS
// ============================================================================

const MerchantWinnersRewardsView: React.FC = () => {
  const {
    activeMerchant,
    campaigns,
    winners,
    couponSettings,
    runSimulatedDraw,
    updateWinnerDeliveryStatus,
  } = useCampaignRewards();

  const myCamps = campaigns.filter((c) => c.merchantId === activeMerchant.id);
  const [drawCampaignId, setDrawCampaignId] = useState(myCamps[0]?.id ?? campaigns[0]?.id ?? '');
  const storeWinners = winners.filter((w) => w.merchantId === activeMerchant.id);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Winners &amp; Rewards
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Run campaign draws and dispatch winner coupons (valid {couponSettings.defaultValidityDays} days per Platform Policy).
          </p>
        </div>

        {myCamps.length > 0 && (
          <div className="flex items-center gap-2">
            <select
              value={drawCampaignId}
              onChange={(e) => setDrawCampaignId(e.target.value)}
              className="h-9 px-3 rounded-lg border border-slate-200 text-xs bg-white"
            >
              {myCamps.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => runSimulatedDraw(drawCampaignId)}
              className="h-9 px-3.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Run Winner Draw</span>
            </button>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Winner</th>
                <th className="px-4 py-3 font-semibold">Campaign</th>
                <th className="px-4 py-3 font-semibold">Prize</th>
                <th className="px-4 py-3 font-semibold">Mode</th>
                <th className="px-4 py-3 font-semibold">Delivery Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {storeWinners.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No winners recorded for {activeMerchant.name} yet. Run a draw above!
                  </td>
                </tr>
              ) : (
                storeWinners.map((w) => (
                  <tr key={w.id}>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      {w.userName} {w.rank ? `(#${w.rank})` : ''}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{w.campaignTitle}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{w.prizeName}</td>
                    <td className="px-4 py-3 text-slate-600">{w.selectionMode}</td>
                    <td className="px-4 py-3">
                      <select
                        value={w.deliveryStatus}
                        onChange={(e) =>
                          updateWinnerDeliveryStatus(
                            w.id,
                            e.target.value as typeof w.deliveryStatus
                          )
                        }
                        className="h-8 px-2 rounded-lg border border-slate-200 text-xs bg-white"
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

// ============================================================================
// 5. COUPON REDEMPTION
// ============================================================================

const MerchantCouponVerifyView: React.FC = () => {
  const { activeMerchant, coupons, couponSettings, staffMembers, redeemCouponCode } =
    useCampaignRewards();
  const [codeInput, setCodeInput] = useState('');
  const storeStaff = staffMembers.filter(
    (s) => s.merchantId === activeMerchant.id && s.status === 'Active'
  );
  const [staffName, setStaffName] = useState(storeStaff[0]?.name ?? activeMerchant.name);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const storeCoupons = coupons.filter((c) => c.merchantId === activeMerchant.id);

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    const res = redeemCouponCode(codeInput, staffName);
    setResult({ ok: res.ok, msg: res.message });
    if (res.ok) setCodeInput('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-slate-900 text-xl">
          Coupon Redemption — {activeMerchant.name}
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Verify customer coupons in-store under Platform Admin’s{' '}
          <strong>{couponSettings.defaultValidityDays}-day</strong> validity &amp; one-time use rules.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleVerify}
          className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 text-xs"
        >
          <h2 className="font-display font-bold text-sm text-slate-900">
            Verify Customer Coupon Code
          </h2>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Coupon Code</label>
            <input
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder={`e.g. ${storeCoupons[0]?.code ?? 'TG-BRW-9412'}`}
              className="w-full h-11 px-3 rounded-lg border border-slate-200 font-mono font-bold uppercase"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Verifying Staff</label>
            <input
              type="text"
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-200"
            />
          </div>
          {result && (
            <div
              className={`p-3 rounded-lg font-semibold ${
                result.ok
                  ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border border-rose-200 text-rose-700'
              }`}
            >
              {result.msg}
            </div>
          )}
          <button
            type="submit"
            className="w-full h-11 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
          >
            Redeem Coupon
          </button>
        </form>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-xs">
          <h2 className="font-display font-bold text-sm text-slate-900">
            Store Issued Coupons ({storeCoupons.length})
          </h2>
          <div className="divide-y divide-slate-100">
            {storeCoupons.length === 0 ? (
              <p className="py-6 text-center text-slate-500">
                No coupons issued for {activeMerchant.name} yet.
              </p>
            ) : (
              storeCoupons.map((c) => (
                <div key={c.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono font-bold text-slate-900">{c.code}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {c.userName} · {c.prizeName}
                    </p>
                    <p className="text-[10px] text-slate-400 tabular-nums">
                      Expires {c.expiresAt}
                    </p>
                  </div>
                  {c.status === 'available' ? (
                    <button
                      type="button"
                      onClick={() => setCodeInput(c.code)}
                      className="px-2.5 py-1 rounded bg-orange-50 text-orange-700 border border-orange-200 font-semibold cursor-pointer shrink-0"
                    >
                      Select Code
                    </button>
                  ) : (
                    <StatusLabel status={c.status} />
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 6. STORE SETTINGS (WITH READ-ONLY PLATFORM COUPON POLICY)
// ============================================================================

const MerchantCampaignStoreSettingsView: React.FC = () => {
  const { activeMerchant, couponSettings, updateMerchantProfile } = useCampaignRewards();
  const [name, setName] = useState(activeMerchant.name);
  const [location, setLocation] = useState(activeMerchant.location);
  const [phone, setPhone] = useState(activeMerchant.contactPhone);
  const [email, setEmail] = useState(activeMerchant.contactEmail);
  const [description, setDescription] = useState(activeMerchant.description);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateMerchantProfile(activeMerchant.id, {
      name,
      location,
      contactPhone: phone,
      contactEmail: email,
      description,
    });
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display font-bold text-slate-900 text-xl">
          Store Settings — {activeMerchant.name}
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Manage store campaign contact information and review locked Platform Admin policies.
        </p>
      </div>

      {/* Global Policy Notice */}
      <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5 text-xs">
        <p className="font-bold text-slate-900 flex items-center gap-1.5">
          <Lock className="w-4 h-4 text-orange-500" />
          <span>Platform-Controlled Campaign &amp; Coupon Policies (Read-Only)</span>
        </p>
        <p className="text-slate-600">
          Coupon Expiration Period: <strong>{couponSettings.defaultValidityDays} days</strong> ({couponSettings.expiryBehavior}) · One-time redemption: <strong>{couponSettings.oneTimeRedemptionOnly ? 'Enforced' : 'Off'}</strong>. Merchants cannot override global coupon validity.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 text-xs"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Store Display Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Approval Status</label>
            <div className="h-10 px-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center">
              <StatusLabel status={activeMerchant.status} />
            </div>
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Phone</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Contact Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-200"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold text-slate-700 block mb-1">Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-200"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold text-slate-700 block mb-1">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 rounded-lg border border-slate-200"
            />
          </div>
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Save Store Settings</span>
        </button>
      </form>
    </div>
  );
};

// ============================================================================
// MAIN EXPORT
// ============================================================================

export const MerchantCampaignModules: React.FC<{
  section: MerchantCampaignSectionId;
  onNavigate: (id: MerchantCampaignSectionId) => void;
}> = ({ section, onNavigate }) => {
  const { activeMerchant } = useCampaignRewards();

  switch (section) {
    case 'camp_dashboard':
      return <MerchantCampaignDashboardView key={activeMerchant.id} onNavigate={onNavigate} />;
    case 'camp_my_campaigns':
      return <MerchantMyCampaignsListView key={activeMerchant.id} onNavigate={onNavigate} />;
    case 'camp_create':
      return (
        <MerchantCreateFourStepWizard
          key={activeMerchant.id}
          onCompleted={() => onNavigate('camp_my_campaigns')}
        />
      );
    case 'camp_winners':
      return <MerchantWinnersRewardsView key={activeMerchant.id} />;
    case 'camp_redemption':
      return <MerchantCouponVerifyView key={activeMerchant.id} />;
    case 'camp_store_settings':
      return <MerchantCampaignStoreSettingsView key={activeMerchant.id} />;
    default:
      return null;
  }
};
