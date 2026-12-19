import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useCampaignRewards } from '../../context/CampaignRewardsContext';
import { CAMPAIGN_IMAGES } from '../../data/campaignRewardsSeed';
import { Campaign, PrizeTier, RewardType } from '../../types/campaignRewards';
import { SafeImage } from '../shared/TopGoBrand';

const IMAGE_CHOICES = [
  { label: 'Coffee Festival', url: CAMPAIGN_IMAGES.coffeeFestival },
  { label: 'Sunset Dining', url: CAMPAIGN_IMAGES.sunsetDining },
  { label: 'Botanical Spa', url: CAMPAIGN_IMAGES.luxurySpa },
  { label: 'Iced Latte', url: CAMPAIGN_IMAGES.icedLatte },
  { label: 'Pastry Box', url: CAMPAIGN_IMAGES.pastryBox },
  { label: 'Khmer Dish', url: CAMPAIGN_IMAGES.khmerDish },
  { label: 'Herbal Compress', url: CAMPAIGN_IMAGES.spaCompress },
];

function createBlankTier(index: number): PrizeTier {
  return {
    id: `tier_${Date.now()}_${index}`,
    rewardType: 'Free Reward',
    rankFrom: index === 0 ? 1 : index * 20 + 1,
    rankTo: index === 0 ? 20 : (index + 1) * 20,
    prizeQuantity: 10,
    prizeName: '',
    prizeImage: CAMPAIGN_IMAGES.icedLatte,
    discountPercentage: 20,
    isRandomReward: false,
    randomWinnersCount: 10,
  };
}

const DynamicPrizeTierEditor: React.FC<{
  tiers: PrizeTier[];
  onChange: (next: PrizeTier[]) => void;
}> = ({ tiers, onChange }) => {
  const addTier = () => {
    onChange([...tiers, createBlankTier(tiers.length)]);
  };

  const removeTier = (id: string) => {
    onChange(tiers.filter((t) => t.id !== id));
  };

  const updateTier = (id: string, patch: Partial<PrizeTier>) => {
    onChange(tiers.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const insertSampleTiers = () => {
    onChange([
      {
        id: `tier_tpl_${Date.now()}_1`,
        rewardType: 'Free Reward',
        rankFrom: 1,
        rankTo: 20,
        prizeQuantity: 20,
        prizeName: 'Free Signature Beverage & Pastry Set',
        prizeImage: CAMPAIGN_IMAGES.icedLatte,
        isRandomReward: false,
      },
      {
        id: `tier_tpl_${Date.now()}_2`,
        rewardType: 'Percentage Discount',
        rankFrom: 21,
        rankTo: 100,
        prizeQuantity: 80,
        prizeName: '30% OFF Storewide Reward Voucher',
        prizeImage: CAMPAIGN_IMAGES.pastryBox,
        discountPercentage: 30,
        isRandomReward: false,
      },
      {
        id: `tier_tpl_${Date.now()}_3`,
        rewardType: 'Random Draw',
        rankFrom: 101,
        rankTo: 9999,
        prizeQuantity: 40,
        prizeName: 'Lucky Participant Bonus Coupon',
        prizeImage: CAMPAIGN_IMAGES.luxurySpa,
        isRandomReward: true,
        randomWinnersCount: 40,
      },
    ]);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-slate-900 text-sm">
            Dynamic Prize Tiers ({tiers.length})
          </h3>
          <p className="text-xs text-slate-500">
            Configure any number of ranked tiers or random draw rewards with custom quantities.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {tiers.length === 0 && (
            <button
              type="button"
              onClick={insertSampleTiers}
              className="px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Load Sample Tiers
            </button>
          )}
          <button
            type="button"
            onClick={addTier}
            className="px-3.5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Prize Tier</span>
          </button>
        </div>
      </div>

      {tiers.length === 0 ? (
        <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-8 text-center space-y-2">
          <Award className="w-7 h-7 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-900">No prize tiers added yet</p>
          <p className="text-xs text-slate-500">
            Click &ldquo;Add Prize Tier&rdquo; to define rank-based rewards or random lucky draw prizes.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {tiers.map((tier, idx) => (
            <div
              key={tier.id}
              className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <span className="font-display font-bold text-slate-900">
                  Tier {idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => removeTier(tier.id)}
                  className="px-2.5 py-1 rounded-md text-rose-600 hover:bg-rose-50 font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Prize Tier</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="font-semibold text-slate-700 block mb-1">
                    Prize Name *
                  </label>
                  <input
                    type="text"
                    value={tier.prizeName}
                    onChange={(e) => updateTier(tier.id, { prizeName: e.target.value })}
                    placeholder="e.g. Free Iced Latte or 30% OFF Pass"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Reward Type
                  </label>
                  <select
                    value={tier.rewardType}
                    onChange={(e) => {
                      const nextType = e.target.value as RewardType;
                      updateTier(tier.id, {
                        rewardType: nextType,
                        isRandomReward: nextType === 'Random Draw' ? true : tier.isRandomReward,
                      });
                    }}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="Free Reward">Free Reward</option>
                    <option value="Percentage Discount">Percentage Discount</option>
                    <option value="Fixed Voucher">Fixed Voucher</option>
                    <option value="Random Draw">Random Draw</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Prize Image
                  </label>
                  <select
                    value={tier.prizeImage}
                    onChange={(e) => updateTier(tier.id, { prizeImage: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white"
                  >
                    {IMAGE_CHOICES.map((img) => (
                      <option key={img.url} value={img.url}>
                        {img.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Rank From
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={tier.rankFrom}
                    onChange={(e) =>
                      updateTier(tier.id, { rankFrom: Math.max(1, Number(e.target.value) || 1) })
                    }
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Rank To
                  </label>
                  <input
                    type="number"
                    min={tier.rankFrom}
                    value={tier.rankTo}
                    onChange={(e) =>
                      updateTier(tier.id, {
                        rankTo: Math.max(tier.rankFrom, Number(e.target.value) || tier.rankFrom),
                      })
                    }
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Prize Quantity
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={tier.prizeQuantity}
                    onChange={(e) =>
                      updateTier(tier.id, {
                        prizeQuantity: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
                  />
                </div>

                {(tier.rewardType === 'Percentage Discount' ||
                  tier.rewardType === 'Fixed Voucher') && (
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Discount Percentage (%)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={tier.discountPercentage ?? 20}
                      onChange={(e) =>
                        updateTier(tier.id, {
                          discountPercentage: Math.min(
                            100,
                            Math.max(1, Number(e.target.value) || 1)
                          ),
                        })
                      }
                      className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
                    />
                  </div>
                )}

                <div className="sm:col-span-2 flex flex-wrap items-center gap-4 pt-1">
                  <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tier.isRandomReward}
                      onChange={(e) =>
                        updateTier(tier.id, { isRandomReward: e.target.checked })
                      }
                      className="rounded border-slate-300 text-orange-500 focus:ring-orange-500"
                    />
                    <span>Random Reward Draw</span>
                  </label>

                  {tier.isRandomReward && (
                    <div className="flex items-center gap-2">
                      <label className="font-semibold text-slate-700">
                        Number of Random Winners:
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={tier.randomWinnersCount ?? tier.prizeQuantity}
                        onChange={(e) =>
                          updateTier(tier.id, {
                            randomWinnersCount: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="w-24 h-8 px-2.5 rounded-lg border border-slate-200 font-mono"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const MerchantCreateCampaignWizard: React.FC<{
  onCompleted: () => void;
}> = ({ onCompleted }) => {
  const { activeMerchant, createMerchantCampaign } = useCampaignRewards();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Basic Info
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [coverImage, setCoverImage] = useState(IMAGE_CHOICES[0].url);
  const [category, setCategory] = useState<Campaign['category']>('Coffee');
  const [startDate, setStartDate] = useState('2026-12-20');
  const [endDate, setEndDate] = useState('2027-01-20');
  const [storeLocation, setStoreLocation] = useState(activeMerchant.location);
  const [entryScoreCost, setEntryScoreCost] = useState('20');

  // Step 2: Dynamic Prize Tiers (starts empty — never hardcoded!)
  const [prizeTiers, setPrizeTiers] = useState<PrizeTier[]>([createBlankTier(0)]);
  const [validationError, setValidationError] = useState('');

  const validateStep1 = () => {
    if (!title.trim()) return 'Please enter a Campaign Name.';
    if (!description.trim()) return 'Please enter a Campaign Description.';
    if (!startDate || !endDate || endDate < startDate) {
      return 'End Date must be on or after Start Date.';
    }
    if (!storeLocation.trim()) return 'Please specify the Store Location.';
    return '';
  };

  const validateStep2 = () => {
    if (prizeTiers.length === 0) return 'Add at least one Prize Tier before continuing.';
    for (let i = 0; i < prizeTiers.length; i += 1) {
      const t = prizeTiers[i];
      if (!t.prizeName.trim()) return `Tier ${i + 1}: Prize Name is required.`;
      if (t.rankTo < t.rankFrom) return `Tier ${i + 1}: Rank To must be >= Rank From.`;
      if (t.prizeQuantity < 1) return `Tier ${i + 1}: Prize Quantity must be at least 1.`;
    }
    return '';
  };

  const goNext = () => {
    setValidationError('');
    if (step === 1) {
      const err = validateStep1();
      if (err) {
        setValidationError(err);
        return;
      }
      setStep(2);
    } else if (step === 2) {
      const err = validateStep2();
      if (err) {
        setValidationError(err);
        return;
      }
      setStep(3);
    }
  };

  const handleFinish = (submitForReview: boolean) => {
    createMerchantCampaign(
      {
        title: title.trim(),
        description: description.trim(),
        coverImage,
        category,
        startDate,
        endDate,
        storeLocation: storeLocation.trim(),
        entryScoreCost: Math.max(0, Number(entryScoreCost) || 0),
        prizeTiers,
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
          3-step wizard to configure campaign details, custom dynamic prize tiers, and submit for Platform CMS approval.
        </p>
      </div>

      {/* Stepper Header */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { num: 1 as const, label: 'Step 1: Basic Information' },
          { num: 2 as const, label: 'Step 2: Prize Configuration' },
          { num: 3 as const, label: 'Step 3: Review & Submit' },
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

      {validationError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-xs font-semibold">
          {validationError}
        </div>
      )}

      {/* Step 1: Basic Information */}
      {step === 1 && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="font-semibold text-slate-700 block mb-1">
                Campaign Name *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Weekend Matcha & Croissant Leaderboard"
                className="w-full h-10 px-3 rounded-lg border border-slate-200"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="font-semibold text-slate-700 block mb-1">
                Description *
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe how users earn rewards in this campaign..."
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
              <label className="font-semibold text-slate-700 block mb-1">
                Entry Score Cost
              </label>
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

            <div className="sm:col-span-2">
              <label className="font-semibold text-slate-700 block mb-1">
                Store Location *
              </label>
              <input
                type="text"
                value={storeLocation}
                onChange={(e) => setStoreLocation(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200"
              />
            </div>

            <div className="sm:col-span-2 space-y-2">
              <label className="font-semibold text-slate-700 block">Cover Image</label>
              <div className="grid grid-cols-3 sm:grid-cols-7 gap-2">
                {IMAGE_CHOICES.map((img) => (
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

      {/* Step 2: Dynamic Prize Configuration */}
      {step === 2 && (
        <DynamicPrizeTierEditor tiers={prizeTiers} onChange={setPrizeTiers} />
      )}

      {/* Step 3: Review & Submit */}
      {step === 3 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 text-xs">
            <h2 className="font-display font-bold text-slate-900 text-sm">
              Campaign &amp; Prize Summary
            </h2>
            <div className="space-y-2">
              <p>
                <span className="text-slate-500">Campaign:</span>{' '}
                <strong className="text-slate-900">{title}</strong>
              </p>
              <p>
                <span className="text-slate-500">Dates:</span>{' '}
                <span className="font-mono tabular-nums">
                  {startDate} to {endDate}
                </span>
              </p>
              <p>
                <span className="text-slate-500">Location:</span> {storeLocation}
              </p>
              <p>
                <span className="text-slate-500">Entry Cost:</span>{' '}
                <span className="font-mono font-bold text-orange-600 tabular-nums">
                  {entryScoreCost} Score
                </span>
              </p>
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-2">
              <p className="font-bold text-slate-900">
                Configured Prize Tiers ({prizeTiers.length})
              </p>
              {prizeTiers.map((t, i) => (
                <div
                  key={t.id}
                  className="p-2.5 rounded-lg bg-slate-50 flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      #{i + 1} · {t.prizeName}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {t.rewardType} ·{' '}
                      {t.isRandomReward
                        ? `Random Draw (${t.randomWinnersCount ?? t.prizeQuantity} winners)`
                        : `Rank ${t.rankFrom}–${t.rankTo} (${t.prizeQuantity} qty)`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Live User App Card Preview */}
          <div className="bg-slate-100 rounded-xl border border-slate-200 p-5 flex flex-col items-center justify-center">
            <p className="text-[11px] font-semibold text-slate-500 mb-3">
              User App Mobile Preview
            </p>
            <div className="w-full max-w-[320px] bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="relative h-36 bg-slate-100">
                <SafeImage src={coverImage} alt={title} />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <p className="text-[11px] text-orange-200">
                    {activeMerchant.name} · {category}
                  </p>
                  <p className="font-display font-bold text-sm truncate">{title}</p>
                </div>
              </div>
              <div className="p-3.5 space-y-2 text-xs">
                <p className="text-slate-600 line-clamp-2">{description}</p>
                <div className="flex items-center justify-between pt-1">
                  <span className="font-mono text-slate-700 tabular-nums">
                    {prizeTiers.length} tiers
                  </span>
                  <span className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold">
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
            onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
            className="px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>
        ) : (
          <div />
        )}

        {step < 3 ? (
          <button
            type="button"
            onClick={goNext}
            className="px-5 py-2.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Continue</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleFinish(false)}
              className="px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Save Draft
            </button>
            <button
              type="button"
              onClick={() => handleFinish(true)}
              className="px-5 py-2.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Submit for Review</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export const MerchantPrizeConfigurationSection: React.FC = () => {
  const { activeMerchant, campaigns, updateCampaignPrizeTiers } = useCampaignRewards();
  const merchantCampaigns = campaigns.filter((c) => c.merchantId === activeMerchant.id);
  const [selectedId, setSelectedId] = useState(merchantCampaigns[0]?.id ?? campaigns[0]?.id ?? '');

  const currentCamp =
    merchantCampaigns.find((c) => c.id === selectedId) ??
    merchantCampaigns[0] ??
    campaigns[0];

  const [tiersDraft, setTiersDraft] = useState<PrizeTier[]>(currentCamp?.prizeTiers ?? []);
  const [editingCampId, setEditingCampId] = useState<string>(currentCamp?.id ?? '');

  const handleSelectCampaign = (nextId: string) => {
    setSelectedId(nextId);
    setEditingCampId(nextId);
    const match = campaigns.find((c) => c.id === nextId);
    setTiersDraft(match?.prizeTiers ?? []);
  };

  if (!currentCamp) return null;

  const activeTiers =
    editingCampId === currentCamp.id ? tiersDraft : currentCamp.prizeTiers;

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Prize Configuration — {activeMerchant.name}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Dynamically add, edit, or remove reward tiers for your store’s campaigns. Changes sync immediately to User App &amp; Platform CMS.
          </p>
        </div>
        <button
          type="button"
          onClick={() => updateCampaignPrizeTiers(currentCamp.id, activeTiers)}
          className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Save Prize Tiers</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <label className="text-xs font-semibold text-slate-700 block mb-1.5">
          Select Campaign to Configure
        </label>
        <select
          value={currentCamp.id}
          onChange={(e) => handleSelectCampaign(e.target.value)}
          className="w-full max-w-md h-10 px-3 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
        >
          {(merchantCampaigns.length > 0 ? merchantCampaigns : campaigns).map((c) => (
            <option key={c.id} value={c.id}>
              {c.title} ({c.status.replace('_', ' ')})
            </option>
          ))}
        </select>
      </div>

      <DynamicPrizeTierEditor
        tiers={activeTiers}
        onChange={(next) => {
          setEditingCampId(currentCamp.id);
          setTiersDraft(next);
        }}
      />
    </div>
  );
};
