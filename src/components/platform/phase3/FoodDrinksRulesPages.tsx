import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { usePhase2Catalog } from '../../../context/PlatformCatalogPhase2Context';
import { usePhase3Rules } from '../../../context/PlatformBusinessRulesPhase3Context';
import {
  DrinkCustomizationGroupRule,
  FulfillmentMethodOption,
  VerticalRulesBundle,
} from '../../../types/platformBusinessRulesPhase3';
import {
  VerticalRulesWorkspaceLayout,
  WorkflowConfigurator,
} from './Phase3SharedSections';

export const FoodRulesPage: React.FC<{
  onBackToOverview: () => void;
}> = ({ onBackToOverview }) => {
  const { getVerticalRules, saveVerticalDraft, publishVerticalRules } = usePhase3Rules();
  const { products, optionGroups } = usePhase2Catalog();

  const saved = getVerticalRules('vert_food')!;
  const [draft, setDraft] = useState<VerticalRulesBundle>(() => structuredClone(saved));
  const [errorMsg, setErrorMsg] = useState('');
  const [bannerMsg, setBannerMsg] = useState('');

  useEffect(() => {
    setDraft(structuredClone(saved));
  }, [saved]);

  const food = draft.food!;
  const foodProducts = products.filter((p) => p.verticalId === 'vert_food');
  const foodOptionGroups = optionGroups.filter((g) => g.verticalId === 'vert_food');

  const syncFulfillmentToggle = (
    method: FulfillmentMethodOption,
    field: 'deliveryEnabled' | 'pickupEnabled' | 'dineInEnabled'
  ) => {
    const nextEnabled = !food[field];
    const nextMethods = nextEnabled
      ? Array.from(new Set([...draft.common.enabledFulfillmentMethods, method]))
      : draft.common.enabledFulfillmentMethods.filter((m) => m !== method);
    setDraft({
      ...draft,
      common: { ...draft.common, enabledFulfillmentMethods: nextMethods },
      food: { ...food, [field]: nextEnabled },
    });
  };

  return (
    <VerticalRulesWorkspaceLayout
      savedBundle={saved}
      draft={draft}
      onReset={() => {
        setDraft(structuredClone(saved));
        setErrorMsg('');
      }}
      onSaveDraft={() => {
        const res = saveVerticalDraft('vert_food', draft);
        if (!res.ok) setErrorMsg(res.error || 'Could not save draft.');
        else {
          setErrorMsg('');
          setBannerMsg('Saved Food Business Rules as Draft.');
        }
      }}
      onPublish={() => {
        const res = publishVerticalRules('vert_food', draft);
        if (!res.ok) setErrorMsg(res.error || 'Could not publish rules.');
        else {
          setErrorMsg('');
          setBannerMsg('Published Food Business Rules configuration.');
        }
      }}
      errorMsg={errorMsg}
      bannerMsg={bannerMsg}
      onDismissBanner={() => setBannerMsg('')}
      onBackToOverview={onBackToOverview}
      specificTabLabel="Food Ordering, Products & Workflow"
      onChangeCommon={(common) => setDraft({ ...draft, common })}
      renderSpecific={() => (
        <div className="space-y-5">
          {/* A. Food Ordering Configuration */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="font-display font-bold text-slate-900 text-sm">
                A. Food Ordering Configuration
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Supported order methods, kitchen lead times, cut-off rules, and scheduled ordering.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {(
                [
                  { method: 'Delivery' as FulfillmentMethodOption, field: 'deliveryEnabled' as const, label: 'Delivery' },
                  { method: 'Pickup' as FulfillmentMethodOption, field: 'pickupEnabled' as const, label: 'Pickup' },
                  { method: 'Dine-in' as FulfillmentMethodOption, field: 'dineInEnabled' as const, label: 'Dine-in' },
                ]
              ).map((item) => {
                const active = food[item.field];
                return (
                  <button
                    key={item.field}
                    type="button"
                    onClick={() => syncFulfillmentToggle(item.method, item.field)}
                    className={`p-3.5 rounded-lg border flex items-center justify-between font-semibold cursor-pointer ${
                      active
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-slate-50 text-slate-600'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span>{active ? 'Enabled' : 'Disabled'}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Minimum Order Amount ($)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={food.minimumOrderAmount}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      food: { ...food, minimumOrderAmount: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Estimated Preparation Time (mins)
                </label>
                <input
                  type="number"
                  min="1"
                  value={food.estimatedPrepMinutes}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      food: { ...food, estimatedPrepMinutes: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Order Acceptance Method
                </label>
                <select
                  value={food.orderAcceptanceMethod}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      food: {
                        ...food,
                        orderAcceptanceMethod: e.target.value as
                          | 'Auto-Accept'
                          | 'Manual Restaurant Accept',
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Auto-Accept">Auto-Accept</option>
                  <option value="Manual Restaurant Accept">Manual Restaurant Accept</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Order Cut-off Time
                </label>
                <input
                  type="time"
                  value={food.orderCutoffTime}
                  onChange={(e) =>
                    setDraft({ ...draft, food: { ...food, orderCutoffTime: e.target.value } })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    food: { ...food, scheduledOrdersEnabled: !food.scheduledOrdersEnabled },
                  })
                }
                className={`px-3 py-2 rounded-lg border font-semibold cursor-pointer ${
                  food.scheduledOrdersEnabled
                    ? 'border-orange-500 bg-orange-50 text-orange-800'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                Scheduled Orders: {food.scheduledOrdersEnabled ? 'Enabled' : 'Disabled'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    food: {
                      ...food,
                      allowSpecialInstructions: !food.allowSpecialInstructions,
                    },
                  })
                }
                className={`px-3 py-2 rounded-lg border font-semibold cursor-pointer ${
                  food.allowSpecialInstructions
                    ? 'border-orange-500 bg-orange-50 text-orange-800'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                Customer Special Instructions: {food.allowSpecialInstructions ? 'Allowed' : 'Hidden'}
              </button>
            </div>
          </section>

          {/* B. Food Product Rules (Connected to Phase 2) */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="font-display font-bold text-slate-900 text-sm">
                B. Food Product Rules (Linked to Phase 2 Catalog)
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Control which dish structures, portion variants, and required/optional modifiers are enabled for Food merchants.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              {(
                [
                  { key: 'supportFoodItem', label: 'Food Item' },
                  { key: 'supportMealCombo', label: 'Meal Set / Combo' },
                  { key: 'supportFoodVariants', label: 'Food Variants (e.g., Rice Size)' },
                  { key: 'supportAddons', label: 'Add-ons (e.g., Extra Egg, Cheese)' },
                  { key: 'supportRequiredOptions', label: 'Required Options (e.g., Spicy Level)' },
                  { key: 'supportOptionalOptions', label: 'Optional Modifiers' },
                ] as const
              ).map((item) => {
                const active = food[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      setDraft({ ...draft, food: { ...food, [item.key]: !active } })
                    }
                    className={`p-3 rounded-lg border text-left font-semibold cursor-pointer ${
                      active
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    {item.label}: {active ? 'On' : 'Off'}
                  </button>
                );
              })}
            </div>

            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-slate-800">
                  Phase 2 Catalog Sync: {foodProducts.length} Food Product(s) ·{' '}
                  {foodOptionGroups.length} Option Group(s)
                </p>
                <p className="text-[11px] text-slate-500">
                  Active Option Groups: {foodOptionGroups.map((g) => g.name.en).join(', ') || 'None'}
                </p>
              </div>
              <span className="font-mono text-[11px] text-slate-600">
                Sample: {foodProducts.map((p) => p.name.en).slice(0, 2).join(' · ')}
              </span>
            </div>
          </section>

          {/* C. Food Order Workflow */}
          <WorkflowConfigurator
            title="C. Food Order Workflow"
            subtitle="Configure order lifecycle stages, display labels, order, and customer visibility."
            steps={food.workflow}
            onChange={(workflow) => setDraft({ ...draft, food: { ...food, workflow } })}
          />

          {/* D. Food-specific Rules */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="font-display font-bold text-slate-900 text-sm">
                D. Food-Specific Operational Rules
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Minimum Preparation Time (mins)
                </label>
                <input
                  type="number"
                  min="1"
                  value={food.minPrepMinutes}
                  onChange={(e) =>
                    setDraft({ ...draft, food: { ...food, minPrepMinutes: Number(e.target.value) } })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Max Scheduled Order Period (days)
                </label>
                <input
                  type="number"
                  min="1"
                  value={food.maxScheduledOrderDays}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      food: { ...food, maxScheduledOrderDays: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    food: { ...food, allowOutOfStockProducts: !food.allowOutOfStockProducts },
                  })
                }
                className={`px-3 py-2 rounded-lg border font-semibold text-left cursor-pointer ${
                  food.allowOutOfStockProducts
                    ? 'border-amber-400 bg-amber-50 text-amber-800'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                Allow Out-of-stock Items: {food.allowOutOfStockProducts ? 'Yes' : 'Blocked'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    food: { ...food, allowMultipleItemsPerOrder: !food.allowMultipleItemsPerOrder },
                  })
                }
                className={`px-3 py-2 rounded-lg border font-semibold text-left cursor-pointer ${
                  food.allowMultipleItemsPerOrder
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                Multi-item Cart: {food.allowMultipleItemsPerOrder ? 'Allowed' : 'Single Item'}
              </button>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <button
                type="button"
                onClick={() =>
                  setDraft({ ...draft, food: { ...food, allowOrderNotes: !food.allowOrderNotes } })
                }
                className={`px-3 py-2 rounded-lg border font-semibold cursor-pointer ${
                  food.allowOrderNotes
                    ? 'border-orange-500 bg-orange-50 text-orange-800'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                Allow Order Notes: {food.allowOrderNotes ? 'Yes' : 'No'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    food: { ...food, requireOrderConfirmation: !food.requireOrderConfirmation },
                  })
                }
                className={`px-3 py-2 rounded-lg border font-semibold cursor-pointer ${
                  food.requireOrderConfirmation
                    ? 'border-orange-500 bg-orange-50 text-orange-800'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                Require Order Confirmation: {food.requireOrderConfirmation ? 'Yes' : 'No'}
              </button>
            </div>
          </section>
        </div>
      )}
    />
  );
};

export const DrinksRulesPage: React.FC<{
  onBackToOverview: () => void;
}> = ({ onBackToOverview }) => {
  const { getVerticalRules, saveVerticalDraft, publishVerticalRules } = usePhase3Rules();
  const { products, optionGroups } = usePhase2Catalog();

  const saved = getVerticalRules('vert_drinks')!;
  const [draft, setDraft] = useState<VerticalRulesBundle>(() => structuredClone(saved));
  const [errorMsg, setErrorMsg] = useState('');
  const [bannerMsg, setBannerMsg] = useState('');

  useEffect(() => {
    setDraft(structuredClone(saved));
  }, [saved]);

  const drinks = draft.drinks!;
  const drinkProducts = products.filter((p) => p.verticalId === 'vert_drinks');
  const drinkOptionGroups = optionGroups.filter((g) => g.verticalId === 'vert_drinks');

  const syncFulfillmentToggle = (
    method: FulfillmentMethodOption,
    field: 'deliveryEnabled' | 'pickupEnabled' | 'dineInEnabled'
  ) => {
    const nextEnabled = !drinks[field];
    const nextMethods = nextEnabled
      ? Array.from(new Set([...draft.common.enabledFulfillmentMethods, method]))
      : draft.common.enabledFulfillmentMethods.filter((m) => m !== method);
    setDraft({
      ...draft,
      common: { ...draft.common, enabledFulfillmentMethods: nextMethods },
      drinks: { ...drinks, [field]: nextEnabled },
    });
  };

  const addCustomization = () => {
    const item: DrinkCustomizationGroupRule = {
      id: `dc_${Date.now().toString(36)}`,
      name: 'New Modifier',
      options: ['Standard', 'Extra'],
      defaultOption: 'Standard',
      required: false,
      selectionType: 'Single Selection',
      additionalPrice: 0,
      displayOrder: drinks.customizations.length + 1,
      enabled: true,
    };
    setDraft({
      ...draft,
      drinks: { ...drinks, customizations: [...drinks.customizations, item] },
    });
  };

  return (
    <VerticalRulesWorkspaceLayout
      savedBundle={saved}
      draft={draft}
      onReset={() => {
        setDraft(structuredClone(saved));
        setErrorMsg('');
      }}
      onSaveDraft={() => {
        const res = saveVerticalDraft('vert_drinks', draft);
        if (!res.ok) setErrorMsg(res.error || 'Could not save draft.');
        else {
          setErrorMsg('');
          setBannerMsg('Saved Drinks Business Rules as Draft.');
        }
      }}
      onPublish={() => {
        const res = publishVerticalRules('vert_drinks', draft);
        if (!res.ok) setErrorMsg(res.error || 'Could not publish rules.');
        else {
          setErrorMsg('');
          setBannerMsg('Published Drinks Business Rules configuration.');
        }
      }}
      errorMsg={errorMsg}
      bannerMsg={bannerMsg}
      onDismissBanner={() => setBannerMsg('')}
      onBackToOverview={onBackToOverview}
      specificTabLabel="Drinks Ordering, Customizations & Workflow"
      onChangeCommon={(common) => setDraft({ ...draft, common })}
      renderSpecific={() => (
        <div className="space-y-5">
          {/* A. Drinks Ordering */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="font-display font-bold text-slate-900 text-sm">
                A. Drinks Ordering Methods
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {(
                [
                  { method: 'Delivery' as FulfillmentMethodOption, field: 'deliveryEnabled' as const, label: 'Delivery' },
                  { method: 'Pickup' as FulfillmentMethodOption, field: 'pickupEnabled' as const, label: 'Pickup' },
                  { method: 'Dine-in' as FulfillmentMethodOption, field: 'dineInEnabled' as const, label: 'Dine-in' },
                ]
              ).map((item) => {
                const active = drinks[item.field];
                return (
                  <button
                    key={item.field}
                    type="button"
                    onClick={() => syncFulfillmentToggle(item.method, item.field)}
                    className={`p-3.5 rounded-lg border flex items-center justify-between font-semibold cursor-pointer ${
                      active
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-slate-50 text-slate-600'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span>{active ? 'Enabled' : 'Disabled'}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* B. Drink Customization Rules */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-slate-900 text-sm">
                  B. Drink Customization Rules (Linked to Phase 2 Options)
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Configure Drink Size, Sugar Level, Ice Level, Toppings, and Extra Shot defaults & pricing.
                </p>
              </div>
              <button
                type="button"
                onClick={addCustomization}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Rule Group</span>
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {drinks.customizations.map((rule, idx) => (
                <div
                  key={rule.id}
                  className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-2.5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <div className="sm:col-span-3">
                      <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                        Customization Group
                      </label>
                      <input
                        type="text"
                        value={rule.name}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            drinks: {
                              ...drinks,
                              customizations: drinks.customizations.map((c, i) =>
                                i === idx ? { ...c, name: e.target.value } : c
                              ),
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white font-semibold"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                        Default Selection
                      </label>
                      <select
                        value={rule.defaultOption}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            drinks: {
                              ...drinks,
                              customizations: drinks.customizations.map((c, i) =>
                                i === idx ? { ...c, defaultOption: e.target.value } : c
                              ),
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                      >
                        {rule.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                        Selection Type
                      </label>
                      <select
                        value={rule.selectionType}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            drinks: {
                              ...drinks,
                              customizations: drinks.customizations.map((c, i) =>
                                i === idx
                                  ? {
                                      ...c,
                                      selectionType: e.target.value as
                                        | 'Single Selection'
                                        | 'Multiple Selection',
                                    }
                                  : c
                              ),
                            },
                          })
                        }
                        className="w-full px-2 py-1.5 border border-slate-300 rounded bg-white"
                      >
                        <option value="Single Selection">Single</option>
                        <option value="Multiple Selection">Multiple</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                        Add-on Price ($)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.05"
                        value={rule.additionalPrice}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            drinks: {
                              ...drinks,
                              customizations: drinks.customizations.map((c, i) =>
                                i === idx ? { ...c, additionalPrice: Number(e.target.value) } : c
                              ),
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono bg-white"
                      />
                    </div>
                    <div className="sm:col-span-2 flex items-end justify-end gap-1 pt-3">
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            drinks: {
                              ...drinks,
                              customizations: drinks.customizations.map((c, i) =>
                                i === idx ? { ...c, required: !c.required } : c
                              ),
                            },
                          })
                        }
                        className={`px-2 py-1.5 rounded border text-[11px] font-semibold cursor-pointer ${
                          rule.required
                            ? 'border-orange-500 bg-orange-50 text-orange-700'
                            : 'border-slate-200 bg-white text-slate-600'
                        }`}
                      >
                        {rule.required ? 'Req' : 'Opt'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            drinks: {
                              ...drinks,
                              customizations: drinks.customizations.map((c, i) =>
                                i === idx ? { ...c, enabled: !c.enabled } : c
                              ),
                            },
                          })
                        }
                        className={`px-2 py-1.5 rounded border text-[11px] font-semibold cursor-pointer ${
                          rule.enabled
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 bg-slate-100 text-slate-500'
                        }`}
                      >
                        {rule.enabled ? 'On' : 'Off'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            drinks: {
                              ...drinks,
                              customizations: drinks.customizations.filter((_, i) => i !== idx),
                            },
                          })
                        }
                        className="p-1.5 rounded border border-slate-200 bg-white text-slate-500 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                      Available Options (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={rule.options.join(', ')}
                      onChange={(e) => {
                        const opts = e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean);
                        setDraft({
                          ...draft,
                          drinks: {
                            ...drinks,
                            customizations: drinks.customizations.map((c, i) =>
                              i === idx
                                ? {
                                    ...c,
                                    options: opts,
                                    defaultOption: opts.includes(c.defaultOption)
                                      ? c.defaultOption
                                      : (opts[0] ?? ''),
                                  }
                                : c
                            ),
                          },
                        });
                      }}
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded bg-white text-[11px]"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="font-semibold text-slate-800">
                Phase 2 Catalog Sync: {drinkProducts.length} Drink Product(s) ·{' '}
                {drinkOptionGroups.length} Option Group(s)
              </span>
              <span className="text-[11px] text-slate-500">
                Groups: {drinkOptionGroups.map((g) => g.name.en).join(', ')}
              </span>
            </div>
          </section>

          {/* C. Drinks Order Workflow */}
          <WorkflowConfigurator
            title="C. Drinks Order Workflow"
            subtitle="Configure barista order pipeline statuses and customer visibility."
            steps={drinks.workflow}
            onChange={(workflow) => setDraft({ ...draft, drinks: { ...drinks, workflow } })}
          />

          {/* D. Drinks-specific Rules */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="font-display font-bold text-slate-900 text-sm">
                D. Drinks-Specific Rules
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Default Preparation Time (mins)
                </label>
                <input
                  type="number"
                  min="1"
                  value={drinks.defaultPrepMinutes}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      drinks: { ...drinks, defaultPrepMinutes: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Minimum Order Amount ($)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={drinks.minimumOrderAmount}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      drinks: { ...drinks, minimumOrderAmount: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Max Customization Options / Cup
                </label>
                <input
                  type="number"
                  min="1"
                  value={drinks.maxCustomizationOptions}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      drinks: { ...drinks, maxCustomizationOptions: Number(e.target.value) },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Out-of-stock Behavior
                </label>
                <select
                  value={drinks.outOfStockBehavior}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      drinks: {
                        ...drinks,
                        outOfStockBehavior: e.target.value as
                          | 'Hide Out-of-stock Item'
                          | 'Show Disabled Badge'
                          | 'Allow Alternative Suggestion',
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Hide Out-of-stock Item">Hide Out-of-stock Item</option>
                  <option value="Show Disabled Badge">Show Disabled Badge</option>
                  <option value="Allow Alternative Suggestion">Allow Alternative Suggestion</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    drinks: { ...drinks, scheduledOrdersEnabled: !drinks.scheduledOrdersEnabled },
                  })
                }
                className={`px-3 py-2 rounded-lg border font-semibold cursor-pointer ${
                  drinks.scheduledOrdersEnabled
                    ? 'border-orange-500 bg-orange-50 text-orange-800'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                Scheduled Orders: {drinks.scheduledOrdersEnabled ? 'Enabled' : 'Disabled'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    drinks: { ...drinks, allowCustomerNotes: !drinks.allowCustomerNotes },
                  })
                }
                className={`px-3 py-2 rounded-lg border font-semibold cursor-pointer ${
                  drinks.allowCustomerNotes
                    ? 'border-orange-500 bg-orange-50 text-orange-800'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                Allow Customer Notes: {drinks.allowCustomerNotes ? 'Yes' : 'No'}
              </button>
            </div>
          </section>
        </div>
      )}
    />
  );
};
