import React, { useState } from 'react';
import {
  Award,
  Clock,
  Coins,
  History,
  MessageSquare,
  Plus,
  RotateCcw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Tag,
  Trash2,
  Trophy,
} from 'lucide-react';
import { useCampaignRewards } from '../../context/CampaignRewardsContext';
import {
  PlatformCommentSettings,
  PlatformCooldownSettings,
  PlatformCouponSettings,
  PlatformRankingDrawSettings,
  PlatformScoreRuleSettings,
  PlatformSystemSettings,
} from '../../types/campaignRewards';
import { SafeImage } from '../shared/TopGoBrand';

function SwitchControl({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
        checked ? 'bg-orange-500' : 'bg-slate-300'
      }`}
    >
      <span
        className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export const PlatformScoreManagementSection: React.FC = () => {
  const { scoreRules, updateScoreRules } = useCampaignRewards();
  const [draft, setDraft] = useState<PlatformScoreRuleSettings>(scoreRules);

  const items: {
    key: keyof PlatformScoreRuleSettings;
    title: string;
    desc: string;
  }[] = [
    {
      key: 'registration',
      title: 'Registration Score',
      desc: 'Welcome bonus awarded once when a new user completes registration.',
    },
    {
      key: 'invitation',
      title: 'Invitation Score',
      desc: 'Referral bonus credited when an invited friend joins TopGo.',
    },
    {
      key: 'textComment',
      title: 'Text Comment Score',
      desc: 'Awarded for posting a text comment on an active campaign.',
    },
    {
      key: 'photoComment',
      title: 'Photo Comment Score',
      desc: 'Higher reward for posting a comment with an uploaded store/experience photo.',
    },
    {
      key: 'hourlyClaim',
      title: 'Hourly Score Claim',
      desc: 'Recurring drop claimable by users on the Hourly Score Claim screen.',
    },
  ];

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Score Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure global Score reward amounts and enable/disable rules synced directly to the User App.
          </p>
        </div>
        <button
          type="button"
          onClick={() => updateScoreRules(draft)}
          className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Save Score Rules</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
        {items.map((item) => {
          const rule = draft[item.key];
          return (
            <div
              key={item.key}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Coins className="w-4 h-4 text-orange-500 shrink-0" />
                  <h2 className="font-display font-bold text-sm text-slate-900">
                    {item.title}
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mt-1">{item.desc}</p>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-medium text-slate-600">Amount</label>
                  <input
                    type="number"
                    min={0}
                    value={rule.amount}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        [item.key]: {
                          ...prev[item.key],
                          amount: Math.max(0, Number(e.target.value) || 0),
                        },
                      }))
                    }
                    className="w-24 h-9 px-2.5 rounded-lg border border-slate-200 font-mono font-bold text-xs text-right tabular-nums"
                  />
                </div>
                <SwitchControl
                  checked={rule.enabled}
                  onChange={(enabled) =>
                    setDraft((prev) => ({
                      ...prev,
                      [item.key]: { ...prev[item.key], enabled },
                    }))
                  }
                  label={`Toggle ${item.title}`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const PlatformCommentSettingsSection: React.FC = () => {
  const { commentSettings, updateCommentSettings } = useCampaignRewards();
  const [draft, setDraft] = useState<PlatformCommentSettings>(commentSettings);

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Comment Settings
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Control campaign commenting permissions, rewarded comment caps, and text/photo formats.
          </p>
        </div>
        <button
          type="button"
          onClick={() => updateCommentSettings(draft)}
          className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Save Settings</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-5 text-xs">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-bold text-slate-900 text-sm">Enable Campaign Comments</p>
            <p className="text-slate-500 mt-0.5">
              Master switch allowing users to post comments on campaign pages.
            </p>
          </div>
          <SwitchControl
            checked={draft.commentsEnabled}
            onChange={(commentsEnabled) => setDraft((p) => ({ ...p, commentsEnabled }))}
            label="Enable Campaign Comments"
          />
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <div>
            <p className="font-bold text-slate-900 text-sm">Enable Comment Score Rewards</p>
            <p className="text-slate-500 mt-0.5">
              Award Score for qualifying comments up to the per-campaign cap.
            </p>
          </div>
          <SwitchControl
            checked={draft.commentRewardsEnabled}
            onChange={(commentRewardsEnabled) =>
              setDraft((p) => ({ ...p, commentRewardsEnabled }))
            }
            label="Enable Comment Score Rewards"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Max Comments per User per Campaign
            </label>
            <input
              type="number"
              min={1}
              value={draft.maxCommentsPerUserPerCampaign}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  maxCommentsPerUserPerCampaign: Math.max(1, Number(e.target.value) || 1),
                }))
              }
              className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Max Rewarded Comments per Campaign
            </label>
            <input
              type="number"
              min={0}
              value={draft.maxRewardedCommentsPerUserPerCampaign}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  maxRewardedCommentsPerUserPerCampaign: Math.max(
                    0,
                    Number(e.target.value) || 0
                  ),
                }))
              }
              className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
            <span className="font-semibold text-slate-800">Allow Text Comments</span>
            <SwitchControl
              checked={draft.allowTextComments}
              onChange={(allowTextComments) => setDraft((p) => ({ ...p, allowTextComments }))}
              label="Allow Text Comments"
            />
          </div>
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
            <span className="font-semibold text-slate-800">Allow Photo Comments</span>
            <SwitchControl
              checked={draft.allowPhotoComments}
              onChange={(allowPhotoComments) => setDraft((p) => ({ ...p, allowPhotoComments }))}
              label="Allow Photo Comments"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export const PlatformCooldownSettingsSection: React.FC = () => {
  const { cooldownSettings, campaigns, updateCooldownSettings } = useCampaignRewards();
  const [draft, setDraft] = useState<PlatformCooldownSettings>(cooldownSettings);
  const [overrideCampaignId, setOverrideCampaignId] = useState(campaigns[0]?.id ?? '');
  const [overrideMins, setOverrideMins] = useState('30');
  const [overrideScore, setOverrideScore] = useState('30');

  const addOverride = () => {
    const camp = campaigns.find((c) => c.id === overrideCampaignId);
    if (!camp) return;
    setDraft((prev) => ({
      ...prev,
      campaignOverrides: [
        ...prev.campaignOverrides.filter((o) => o.campaignId !== camp.id),
        {
          campaignId: camp.id,
          campaignTitle: camp.title,
          cooldownMinutes: Math.max(1, Number(overrideMins) || 30),
          scorePerClaim: Math.max(1, Number(overrideScore) || 20),
          enabled: true,
        },
      ],
    }));
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Cooldown Settings
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure global Hourly Score Claim cooldown duration, reward amount, and optional per-campaign overrides.
          </p>
        </div>
        <button
          type="button"
          onClick={() => updateCooldownSettings(draft)}
          className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Save Cooldown Rules</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-5 text-xs">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-bold text-slate-900 text-sm">Enable Hourly Score Claim</p>
            <p className="text-slate-500 mt-0.5">
              Controls whether users can claim recurring cooldown Score drops.
            </p>
          </div>
          <SwitchControl
            checked={draft.enabled}
            onChange={(enabled) => setDraft((p) => ({ ...p, enabled }))}
            label="Enable Hourly Score Claim"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Default Cooldown Duration (Minutes)
            </label>
            <input
              type="number"
              min={1}
              value={draft.defaultCooldownMinutes}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  defaultCooldownMinutes: Math.max(1, Number(e.target.value) || 60),
                }))
              }
              className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Default Score per Claim
            </label>
            <input
              type="number"
              min={1}
              value={draft.defaultScorePerClaim}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  defaultScorePerClaim: Math.max(1, Number(e.target.value) || 20),
                }))
              }
              className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
            />
          </div>
        </div>
      </div>

      {/* Campaign Override Settings */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 text-xs">
        <div>
          <h2 className="font-display font-bold text-slate-900 text-sm">
            Optional Campaign Overrides
          </h2>
          <p className="text-slate-500 mt-0.5">
            Grant faster cooldowns or boosted hourly drops for featured campaigns.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
          <div className="sm:col-span-2">
            <label className="font-semibold text-slate-700 block mb-1">Campaign</label>
            <select
              value={overrideCampaignId}
              onChange={(e) => setOverrideCampaignId(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white"
            >
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Minutes</label>
            <input
              type="number"
              min={1}
              value={overrideMins}
              onChange={(e) => setOverrideMins(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
            />
          </div>
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="font-semibold text-slate-700 block mb-1">Score</label>
              <input
                type="number"
                min={1}
                value={overrideScore}
                onChange={(e) => setOverrideScore(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
              />
            </div>
            <button
              type="button"
              onClick={addOverride}
              className="h-9 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold inline-flex items-center gap-1 self-end cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
          {draft.campaignOverrides.length === 0 ? (
            <p className="p-4 text-center text-slate-500">No campaign overrides configured.</p>
          ) : (
            draft.campaignOverrides.map((ov) => (
              <div key={ov.campaignId} className="p-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900">{ov.campaignTitle}</p>
                  <p className="text-slate-500 tabular-nums">
                    Every {ov.cooldownMinutes} min · +{ov.scorePerClaim} Score
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <SwitchControl
                    checked={ov.enabled}
                    onChange={(enabled) =>
                      setDraft((prev) => ({
                        ...prev,
                        campaignOverrides: prev.campaignOverrides.map((item) =>
                          item.campaignId === ov.campaignId ? { ...item, enabled } : item
                        ),
                      }))
                    }
                    label={`Toggle override ${ov.campaignTitle}`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        campaignOverrides: prev.campaignOverrides.filter(
                          (item) => item.campaignId !== ov.campaignId
                        ),
                      }))
                    }
                    aria-label={`Remove override ${ov.campaignTitle}`}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export const PlatformRankingDrawSection: React.FC = () => {
  const {
    rankingDrawSettings,
    updateRankingDrawSettings,
    drawHistory,
    campaigns,
    runSimulatedDraw,
  } = useCampaignRewards();
  const [draft, setDraft] = useState<PlatformRankingDrawSettings>(rankingDrawSettings);
  const [selectedCampaignId, setSelectedCampaignId] = useState(campaigns[0]?.id ?? '');

  const inspectedCampaign =
    campaigns.find((c) => c.id === selectedCampaignId) ?? campaigns[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Ranking &amp; Draw Rules
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure ranking tie-breakers, random draw eligibility, duplicate winner prevention, and inspect merchant prize tiers.
          </p>
        </div>
        <button
          type="button"
          onClick={() => updateRankingDrawSettings(draft)}
          className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Save Draw Rules</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-display font-bold text-slate-900 text-sm">
            Global Ranking &amp; Random Draw Policy
          </h2>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Ranking Tie-Breaker Rule
            </label>
            <select
              value={draft.tieBreakerRule}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  tieBreakerRule: e.target.value as PlatformRankingDrawSettings['tieBreakerRule'],
                }))
              }
              className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white"
            >
              <option value="Earliest Score Reached">Earliest Score Reached</option>
              <option value="Highest Comment Activity">Highest Comment Activity</option>
              <option value="Earliest Join Time">Earliest Join Time</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Min Score for Ranking
              </label>
              <input
                type="number"
                min={0}
                value={draft.minScoreForRanking}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    minScoreForRanking: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Min Score for Random Draw
              </label>
              <input
                type="number"
                min={0}
                value={draft.minScoreForRandomDraw}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    minScoreForRandomDraw: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <div>
              <p className="font-semibold text-slate-900">Random Draw Eligibility</p>
              <p className="text-slate-500">Allow non-top-ranked participants into random draw tiers.</p>
            </div>
            <SwitchControl
              checked={draft.randomDrawEnabled}
              onChange={(randomDrawEnabled) => setDraft((p) => ({ ...p, randomDrawEnabled }))}
              label="Toggle Random Draw Eligibility"
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <div>
              <p className="font-semibold text-slate-900">Duplicate Winner Prevention</p>
              <p className="text-slate-500">Prevent the same user from winning multiple tiers in one campaign.</p>
            </div>
            <SwitchControl
              checked={draft.preventDuplicateWinners}
              onChange={(preventDuplicateWinners) =>
                setDraft((p) => ({ ...p, preventDuplicateWinners }))
              }
              label="Toggle Duplicate Winner Prevention"
            />
          </div>
        </div>

        {/* Inspect Merchant Prize Configurations & Run Simulated Draw */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-bold text-slate-900 text-sm">
              Merchant Prize Configurations
            </h2>
            {inspectedCampaign && (
              <button
                type="button"
                onClick={() => runSimulatedDraw(inspectedCampaign.id)}
                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5 text-orange-400" />
                <span>Simulate Winner Draw</span>
              </button>
            )}
          </div>

          <select
            value={selectedCampaignId}
            onChange={(e) => setSelectedCampaignId(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white font-semibold"
          >
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} ({c.merchantName})
              </option>
            ))}
          </select>

          {inspectedCampaign && (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl max-h-60 overflow-y-auto">
              {inspectedCampaign.prizeTiers.map((tier) => (
                <div key={tier.id} className="p-3 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                    <SafeImage src={tier.prizeImage} alt={tier.prizeName} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{tier.prizeName}</p>
                    <p className="text-slate-500 tabular-nums">
                      {tier.rewardType} ·{' '}
                      {tier.isRandomReward
                        ? `Random Draw · ${tier.randomWinnersCount ?? tier.prizeQuantity} winners`
                        : `Rank ${tier.rankFrom}–${tier.rankTo} · Qty ${tier.prizeQuantity}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Draw History */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
          <History className="w-4 h-4 text-orange-500" />
          <h2 className="font-display font-bold text-slate-900 text-sm">
            Draw History ({drawHistory.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Campaign</th>
                <th className="px-4 py-3 font-semibold">Merchant</th>
                <th className="px-4 py-3 font-semibold text-right">Ranked Winners</th>
                <th className="px-4 py-3 font-semibold text-right">Random Winners</th>
                <th className="px-4 py-3 font-semibold">Executed At</th>
                <th className="px-4 py-3 font-semibold">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {drawHistory.map((d) => (
                <tr key={d.id}>
                  <td className="px-4 py-3 font-semibold text-slate-900">{d.campaignTitle}</td>
                  <td className="px-4 py-3 text-slate-600">{d.merchantName}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{d.rankedWinnersCount}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{d.randomWinnersCount}</td>
                  <td className="px-4 py-3 font-mono text-slate-500 tabular-nums">{d.executedAt}</td>
                  <td className="px-4 py-3 text-slate-600">{d.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const PlatformCouponSettingsSection: React.FC = () => {
  const { couponSettings, updateCouponSettings } = useCampaignRewards();
  const [draft, setDraft] = useState<PlatformCouponSettings>(couponSettings);

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Coupon Settings
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Set default coupon validity windows, expiration handling, and one-time redemption enforcement.
          </p>
        </div>
        <button
          type="button"
          onClick={() => updateCouponSettings(draft)}
          className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Save Coupon Policy</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-5 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Default Coupon Validity (Days)
            </label>
            <input
              type="number"
              min={1}
              value={draft.defaultValidityDays}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  defaultValidityDays: Math.max(1, Number(e.target.value) || 30),
                }))
              }
              className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Expiration Behavior
            </label>
            <select
              value={draft.expiryBehavior}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  expiryBehavior: e.target.value as PlatformCouponSettings['expiryBehavior'],
                }))
              }
              className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white"
            >
              <option value="Auto-Expire at Midnight">Auto-Expire at Midnight</option>
              <option value="24h Grace Period">24h Grace Period</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <div>
            <p className="font-bold text-slate-900 text-sm">One-Time Redemption Only</p>
            <p className="text-slate-500 mt-0.5">
              Prevent a coupon code from being redeemed more than once in Merchant Console.
            </p>
          </div>
          <SwitchControl
            checked={draft.oneTimeRedemptionOnly}
            onChange={(oneTimeRedemptionOnly) =>
              setDraft((p) => ({ ...p, oneTimeRedemptionOnly }))
            }
            label="Toggle One-Time Redemption"
          />
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <div>
            <p className="font-bold text-slate-900 text-sm">Require Staff Attribution</p>
            <p className="text-slate-500 mt-0.5">
              Record which merchant counter staff verified each coupon scan.
            </p>
          </div>
          <SwitchControl
            checked={draft.requireStaffPinOrSelection}
            onChange={(requireStaffPinOrSelection) =>
              setDraft((p) => ({ ...p, requireStaffPinOrSelection }))
            }
            label="Toggle Staff Attribution"
          />
        </div>
      </div>
    </div>
  );
};

export const PlatformSystemSettingsSection: React.FC = () => {
  const { systemSettings, updateSystemSettings, resetPrototypeData } = useCampaignRewards();
  const [draft, setDraft] = useState<PlatformSystemSettings>(systemSettings);

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            System Settings
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Global platform governance, campaign approval workflow, and prototype reset controls.
          </p>
        </div>
        <button
          type="button"
          onClick={() => updateSystemSettings(draft)}
          className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Save System Settings</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-5 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Platform Brand Name</label>
            <input
              type="text"
              value={draft.platformName}
              onChange={(e) => setDraft((p) => ({ ...p, platformName: e.target.value }))}
              className="w-full h-9 px-3 rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Max Active Campaigns per Merchant
            </label>
            <input
              type="number"
              min={1}
              value={draft.maxActiveCampaignsPerMerchant}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  maxActiveCampaignsPerMerchant: Math.max(1, Number(e.target.value) || 5),
                }))
              }
              className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <div>
            <p className="font-bold text-slate-900 text-sm">Require Platform Campaign Approval</p>
            <p className="text-slate-500 mt-0.5">
              Merchant-submitted campaigns enter Pending Review before publishing to the User App.
            </p>
          </div>
          <SwitchControl
            checked={draft.requireCampaignApproval}
            onChange={(requireCampaignApproval) =>
              setDraft((p) => ({ ...p, requireCampaignApproval }))
            }
            label="Require Campaign Approval"
          />
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <div>
            <p className="font-bold text-slate-900 text-sm">Reset Prototype Demo State</p>
            <p className="text-slate-500 mt-0.5">
              Restore all mock campaigns, Score balances, coupons, and settings to initial seed state.
            </p>
          </div>
          <button
            type="button"
            onClick={resetPrototypeData}
            className="px-3.5 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Mock Data</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const PlatformAuditLogsSection: React.FC = () => {
  const { auditLogs } = useCampaignRewards();
  const [platformFilter, setPlatformFilter] = useState('all');
  const [search, setSearch] = useState('');

  const filtered = auditLogs.filter((log) => {
    if (platformFilter !== 'all' && log.platform !== platformFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        log.actor.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.target.toLowerCase().includes(q) ||
        log.details.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-bold text-slate-900 text-xl">Audit Logs</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Chronological activity trail across Platform CMS, Merchant Console, and User App prototype actions.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search actor, action, or target..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-xs"
          />
        </div>
        <select
          value={platformFilter}
          onChange={(e) => setPlatformFilter(e.target.value)}
          className="h-9 px-3 rounded-lg border border-slate-200 text-xs bg-white"
        >
          <option value="all">All Platforms</option>
          <option value="Platform CMS">Platform CMS</option>
          <option value="Merchant Console">Merchant Console</option>
          <option value="User App">User App</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Timestamp</th>
                <th className="px-4 py-3 font-semibold">Platform</th>
                <th className="px-4 py-3 font-semibold">Actor</th>
                <th className="px-4 py-3 font-semibold">Action</th>
                <th className="px-4 py-3 font-semibold">Target &amp; Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-slate-500 tabular-nums whitespace-nowrap">
                    {log.timestamp}
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-700 whitespace-nowrap">
                    {log.platform}
                  </td>
                  <td className="px-4 py-3 text-slate-900 font-medium whitespace-nowrap">
                    {log.actor}
                  </td>
                  <td className="px-4 py-3 font-semibold text-orange-700 whitespace-nowrap">
                    {log.action}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    <span className="font-semibold text-slate-900">{log.target}</span> ·{' '}
                    {log.details}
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
