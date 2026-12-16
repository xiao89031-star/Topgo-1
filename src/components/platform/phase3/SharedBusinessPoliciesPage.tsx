import React, { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw, Save, ShieldCheck } from 'lucide-react';
import { usePhase3Rules } from '../../../context/PlatformBusinessRulesPhase3Context';
import { SharedBusinessPolicies } from '../../../types/platformBusinessRulesPhase3';
import { Phase1PageHeader } from '../phase1/Phase1SharedUi';
import { RuleStatusBadge } from './Phase3SharedSections';

const VERTICAL_TO_SECTION: Record<string, string> = {
  vert_food: 'phase3_food',
  vert_drinks: 'phase3_drinks',
  vert_hotel: 'phase3_hotel',
  vert_mall: 'phase3_mall',
  vert_tours: 'phase3_tours',
  vert_sports: 'phase3_sports',
  vert_spa: 'phase3_spa',
};

export const SharedBusinessPoliciesPage: React.FC<{
  onNavigateSection: (section: string) => void;
}> = ({ onNavigateSection }) => {
  const { sharedPolicies, updateSharedPolicies, verticalRulesList } = usePhase3Rules();

  const [draft, setDraft] = useState<SharedBusinessPolicies>(() =>
    structuredClone(sharedPolicies)
  );
  const [errorMsg, setErrorMsg] = useState('');
  const [bannerMsg, setBannerMsg] = useState('');

  useEffect(() => {
    setDraft(structuredClone(sharedPolicies));
  }, [sharedPolicies]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateSharedPolicies({
      platformBaseCurrency: draft.platformBaseCurrency,
      khrExchangeRate: Number(draft.khrExchangeRate),
      taxRatePercent: Number(draft.taxRatePercent),
      serviceFeeIncludedInDisplayPrice: draft.serviceFeeIncludedInDisplayPrice,
      autoCancelUnpaidMinutes: Number(draft.autoCancelUnpaidMinutes),
      merchantConfirmationSlaMinutes: Number(draft.merchantConfirmationSlaMinutes),
      requirePhoneVerificationAtCheckout: draft.requirePhoneVerificationAtCheckout,
      enforcePhase1ActiveCategoriesOnly: draft.enforcePhase1ActiveCategoriesOnly,
      enforcePhase2SkuUniqueness: draft.enforcePhase2SkuUniqueness,
      enforceBookingModelForExperiences: draft.enforceBookingModelForExperiences,
      globalHolidayNotice: draft.globalHolidayNotice,
      customerSupportHotline: draft.customerSupportHotline,
    });
    if (!res.ok) {
      setErrorMsg(res.error || 'Could not save shared policies.');
      return;
    }
    setErrorMsg('');
    setBannerMsg('Updated Shared Platform Business Policies.');
  };

  return (
    <div className="space-y-5">
      <Phase1PageHeader
        title="Shared Business Policies"
        subtitle="Platform-wide currency, tax, SLA timers, and cross-phase governance standards inherited across all 7 TopGo verticals."
        actions={
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Last updated {sharedPolicies.lastUpdated}</span>
          </span>
        }
      />

      {errorMsg && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
          {errorMsg}
        </div>
      )}

      {bannerMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 flex items-center justify-between text-xs text-emerald-800">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            {bannerMsg}
          </span>
          <button
            type="button"
            onClick={() => setBannerMsg('')}
            className="font-semibold hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Currency, Tax & SLA */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Platform Currency, Tax & Operational SLAs
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Platform Base Currency
                </label>
                <select
                  value={draft.platformBaseCurrency}
                  onChange={(e) =>
                    setDraft({ ...draft, platformBaseCurrency: e.target.value as 'USD' | 'KHR' })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="USD">USD ($)</option>
                  <option value="KHR">KHR (៛)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Reference USD → KHR Rate
                </label>
                <input
                  type="number"
                  min="1000"
                  value={draft.khrExchangeRate}
                  onChange={(e) =>
                    setDraft({ ...draft, khrExchangeRate: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Standard VAT / Tax Rate (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={draft.taxRatePercent}
                  onChange={(e) =>
                    setDraft({ ...draft, taxRatePercent: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Auto-Cancel Unpaid Hold (mins)
                </label>
                <input
                  type="number"
                  min="1"
                  value={draft.autoCancelUnpaidMinutes}
                  onChange={(e) =>
                    setDraft({ ...draft, autoCancelUnpaidMinutes: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Merchant Confirmation SLA (mins)
                </label>
                <input
                  type="number"
                  min="1"
                  value={draft.merchantConfirmationSlaMinutes}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      merchantConfirmationSlaMinutes: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Support Escalation Hotline
                </label>
                <input
                  type="text"
                  value={draft.customerSupportHotline}
                  onChange={(e) =>
                    setDraft({ ...draft, customerSupportHotline: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-semibold text-slate-700 mb-1">
                Global Holiday Banner Notice
              </label>
              <input
                type="text"
                value={draft.globalHolidayNotice}
                onChange={(e) => setDraft({ ...draft, globalHolidayNotice: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>
          </section>

          {/* Phase 1 & Phase 2 Architecture Governance */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Architecture Governance Rules (Phase 1 & Phase 2 Guardrails)
              </h2>
            </div>

            <div className="space-y-2.5 text-xs">
              {(
                [
                  {
                    key: 'serviceFeeIncludedInDisplayPrice',
                    label: 'Show Service & Tax Inclusive Prices on Discovery Cards',
                    desc: 'Ensures consistent price transparency across Food, Mall, Hotel, Tours, and SPA.',
                  },
                  {
                    key: 'requirePhoneVerificationAtCheckout',
                    label: 'Require Verified Customer Phone for Orders & Bookings',
                    desc: 'Applies across Food/Drinks delivery and Hotel/Tours/SPA reservation check-ins.',
                  },
                  {
                    key: 'enforcePhase1ActiveCategoriesOnly',
                    label: 'Enforce Phase 1 Active Verticals & Categories Only',
                    desc: 'Blocks inactive Phase 1 Product Categories from new catalog assignments.',
                  },
                  {
                    key: 'enforcePhase2SkuUniqueness',
                    label: 'Enforce Unique SKU Validation Across Shared Catalog',
                    desc: 'Maintains unified SKU integrity across Mall, Food, and Variant matrices.',
                  },
                  {
                    key: 'enforceBookingModelForExperiences',
                    label: 'Enforce Date / Time-slot Availability for Hotel, Tours & SPA',
                    desc: 'Prevents accommodation and wellness verticals from falling back to generic stock counts.',
                  },
                ] as const
              ).map((item) => {
                const enabled = draft[item.key];
                return (
                  <div
                    key={item.key}
                    className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 flex items-start justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{item.label}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, [item.key]: !enabled })}
                      className={`px-3 py-1.5 rounded-lg border font-semibold shrink-0 cursor-pointer ${
                        enabled
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                          : 'border-slate-300 bg-white text-slate-600'
                      }`}
                    >
                      {enabled ? 'Enforced' : 'Off'}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDraft(structuredClone(sharedPolicies))}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Shared Policies</span>
              </button>
            </div>
          </section>
        </div>
      </form>

      {/* Cross-Vertical Rule Comparison Matrix */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="font-display font-bold text-slate-900 text-sm">
            Cross-Vertical Business Rules & Cancellation Matrix
          </h2>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Side-by-side summary of transaction models, fulfillment methods, and cancellation deadlines across all 7 verticals.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Vertical</th>
                <th className="py-3 px-4">Business Model</th>
                <th className="py-3 px-4">Primary Transaction</th>
                <th className="py-3 px-4">Fulfillment Methods</th>
                <th className="py-3 px-4">Cancel / Modify</th>
                <th className="py-3 px-4">Deadline</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {verticalRulesList.map(({ common }) => (
                <tr key={common.verticalId} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-semibold text-slate-900">{common.verticalName}</td>
                  <td className="py-3 px-4 text-slate-700">{common.businessModelLabel}</td>
                  <td className="py-3 px-4 font-medium text-slate-800">
                    {common.primaryTransactionModel}
                  </td>
                  <td className="py-3 px-4 text-slate-600 max-w-xs truncate">
                    {common.enabledFulfillmentMethods.join(', ') || 'None'}
                  </td>
                  <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                    {common.allowCancellation ? 'Cancel Yes' : 'Cancel No'} ·{' '}
                    {common.allowModification ? 'Modify Yes' : 'Modify No'}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {common.cancellationDeadlineHours}h prior
                  </td>
                  <td className="py-3 px-4">
                    <RuleStatusBadge status={common.configurationStatus} />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        onNavigateSection(
                          VERTICAL_TO_SECTION[common.verticalId] ?? 'phase3_overview'
                        )
                      }
                      className="px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-orange-600 cursor-pointer"
                    >
                      Edit Rules
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
