import React, { useMemo, useState } from 'react';
import { Eye, Settings2, ShieldCheck } from 'lucide-react';
import { usePhase2Catalog } from '../../../context/PlatformCatalogPhase2Context';
import { usePhase3Rules } from '../../../context/PlatformBusinessRulesPhase3Context';
import {
  RuleConfigurationStatus,
  VerticalRulesBundle,
} from '../../../types/platformBusinessRulesPhase3';
import { CategoryIcon } from '../../shared/TopGoBrand';
import { Phase1PageHeader } from '../phase1/Phase1SharedUi';
import { RuleStatusBadge, VerticalRulePreviewModal } from './Phase3SharedSections';

const VERTICAL_TO_SECTION: Record<string, string> = {
  vert_food: 'phase3_food',
  vert_drinks: 'phase3_drinks',
  vert_hotel: 'phase3_hotel',
  vert_mall: 'phase3_mall',
  vert_tours: 'phase3_tours',
  vert_sports: 'phase3_sports',
  vert_spa: 'phase3_spa',
};

export const VerticalOverviewDashboard: React.FC<{
  onNavigateSection: (section: string) => void;
}> = ({ onNavigateSection }) => {
  const { verticalRulesList, sharedPolicies } = usePhase3Rules();
  const { products } = usePhase2Catalog();

  const [statusFilter, setStatusFilter] = useState<'ALL' | RuleConfigurationStatus>('ALL');
  const [previewBundle, setPreviewBundle] = useState<VerticalRulesBundle | null>(null);

  const summary = useMemo(() => {
    return {
      total: verticalRulesList.length,
      active: verticalRulesList.filter((v) => v.common.configurationStatus === 'Active').length,
      draft: verticalRulesList.filter((v) => v.common.configurationStatus === 'Draft').length,
      inactive: verticalRulesList.filter(
        (v) =>
          v.common.configurationStatus === 'Inactive' ||
          v.common.configurationStatus === 'Not Configured'
      ).length,
    };
  }, [verticalRulesList]);

  const filtered = useMemo(() => {
    if (statusFilter === 'ALL') return verticalRulesList;
    return verticalRulesList.filter((v) => v.common.configurationStatus === statusFilter);
  }, [verticalRulesList, statusFilter]);

  return (
    <div className="space-y-5">
      <Phase1PageHeader
        title="Vertical Overview — Business Rules"
        subtitle="Centralized control plane governing operating modes, workflows, fulfillment, hours, and cancellations across all 7 TopGo verticals."
        actions={
          <button
            type="button"
            onClick={() => onNavigateSection('phase3_policies')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-orange-500" />
            <span>Shared Business Policies</span>
          </button>
        }
      />

      {/* Dashboard Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Total Verticals', value: summary.total, tone: 'text-slate-900' },
          { label: 'Active Verticals', value: summary.active, tone: 'text-emerald-700' },
          { label: 'Draft Configurations', value: summary.draft, tone: 'text-amber-700' },
          { label: 'Inactive Verticals', value: summary.inactive, tone: 'text-slate-600' },
        ].map((card) => (
          <div
            key={card.label}
            className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between"
          >
            <p className="text-[11px] font-medium text-slate-500">{card.label}</p>
            <p className={`text-2xl font-display font-bold tabular-nums mt-1.5 ${card.tone}`}>
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['ALL', 'Active', 'Draft', 'Inactive', 'Not Configured'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                statusFilter === st
                  ? 'bg-orange-500 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {st === 'ALL' ? 'All Verticals' : st}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-slate-500">
          Platform Currency: <strong className="text-slate-800">{sharedPolicies.platformBaseCurrency}</strong> · Tax{' '}
          <strong className="font-mono text-slate-800">{sharedPolicies.taxRatePercent}%</strong>
        </p>
      </div>

      {/* 7 Vertical Configuration Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((bundle) => {
          const { common } = bundle;
          const prodCount = products.filter((p) => p.verticalId === common.verticalId).length;
          const targetSection = VERTICAL_TO_SECTION[common.verticalId] ?? 'phase3_overview';

          return (
            <div
              key={common.verticalId}
              className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl border border-slate-200 bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                      <CategoryIcon name={common.icon} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display font-bold text-slate-900 text-base truncate">
                        {common.verticalName}
                      </h2>
                      <p className="text-xs text-slate-500 truncate">
                        {common.businessModelLabel} · {common.transactionTypeBadge}
                      </p>
                    </div>
                  </div>
                  <RuleStatusBadge status={common.configurationStatus} />
                </div>

                <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                  {common.description}
                </p>

                <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Transaction Models</span>
                    <span className="font-medium text-slate-800 text-right truncate">
                      {common.transactionModels.join(', ')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Fulfillment Types</span>
                    <span className="font-medium text-slate-800 text-right truncate max-w-[60%]">
                      {common.enabledFulfillmentMethods.join(', ') || 'None'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Catalog Products</span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      {prodCount}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Last Updated</span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {common.lastUpdated}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewBundle(bundle)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateSection(targetSection)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  <span>Configure Rules</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <VerticalRulePreviewModal
        bundle={previewBundle}
        onClose={() => setPreviewBundle(null)}
      />
    </div>
  );
};
