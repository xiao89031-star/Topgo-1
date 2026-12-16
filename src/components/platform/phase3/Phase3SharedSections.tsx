import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  CheckSquare,
  Clock,
  Eye,
  FileEdit,
  Plus,
  Rocket,
  RotateCcw,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  CommonVerticalBusinessRules,
  ConfirmationMethodType,
  CustomerFieldType,
  CustomerRequirementField,
  FulfillmentMethodOption,
  RuleConfigurationStatus,
  TransactionModelOption,
  VerticalRulesBundle,
  WorkflowStatusStep,
} from '../../../types/platformBusinessRulesPhase3';
import { Phase1Status } from '../../../types/platformConfigPhase1';
import { CategoryIcon } from '../../shared/TopGoBrand';
import { PlatformConfirmDialog } from '../PlatformUi';
import { Phase1PageHeader } from '../phase1/Phase1SharedUi';

const ALL_TRANSACTION_MODELS: TransactionModelOption[] = [
  'Order-based',
  'Booking-based',
  'Reservation-based',
  'Purchase-based',
  'Service-based',
];

const ALL_CUSTOMER_FIELD_TYPES: CustomerFieldType[] = [
  'Text',
  'Number',
  'Date',
  'Phone',
  'Email',
  'Single Selection',
  'Multiple Selection',
];

export const RuleStatusBadge: React.FC<{ status: RuleConfigurationStatus }> = ({ status }) => {
  const styles: Record<RuleConfigurationStatus, string> = {
    Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Draft: 'bg-amber-50 text-amber-800 border-amber-200',
    Inactive: 'bg-slate-100 text-slate-600 border-slate-200',
    'Not Configured': 'bg-rose-50 text-rose-700 border-rose-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap ${styles[status]}`}
    >
      {status}
    </span>
  );
};

export const WorkflowConfigurator: React.FC<{
  title: string;
  subtitle: string;
  steps: WorkflowStatusStep[];
  onChange: (next: WorkflowStatusStep[]) => void;
}> = ({ title, subtitle, steps, onChange }) => {
  const sorted = [...steps].sort((a, b) => a.order - b.order);

  const moveStep = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= sorted.length) return;
    const copy = sorted.map((s) => ({ ...s }));
    const tmp = copy[index];
    copy[index] = copy[target];
    copy[target] = tmp;
    onChange(copy.map((s, i) => ({ ...s, order: i + 1 })));
  };

  return (
    <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
      <div className="border-b border-slate-200 pb-3">
        <h3 className="font-display font-bold text-slate-900 text-sm">{title}</h3>
        <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>
      </div>

      <div className="overflow-x-auto border border-slate-200 rounded-lg">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="py-2.5 px-3">Order</th>
              <th className="py-2.5 px-3">System Code</th>
              <th className="py-2.5 px-3">Display Name</th>
              <th className="py-2.5 px-3">Customer Visible</th>
              <th className="py-2.5 px-3">Enabled</th>
              <th className="py-2.5 px-3 text-right">Reorder</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {sorted.map((step, idx) => (
              <tr key={step.id} className="hover:bg-slate-50/70">
                <td className="py-2.5 px-3 font-mono tabular-nums text-slate-500">
                  #{step.order}
                </td>
                <td className="py-2.5 px-3 font-mono text-[11px] font-semibold text-slate-700">
                  {step.code}
                </td>
                <td className="py-2.5 px-3">
                  <input
                    type="text"
                    value={step.displayName}
                    onChange={(e) =>
                      onChange(
                        sorted.map((s) =>
                          s.id === step.id ? { ...s, displayName: e.target.value } : s
                        )
                      )
                    }
                    className="w-full max-w-xs px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </td>
                <td className="py-2.5 px-3">
                  <button
                    type="button"
                    onClick={() =>
                      onChange(
                        sorted.map((s) =>
                          s.id === step.id
                            ? { ...s, customerVisible: !s.customerVisible }
                            : s
                        )
                      )
                    }
                    className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer ${
                      step.customerVisible
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-slate-100 text-slate-600'
                    }`}
                  >
                    {step.customerVisible ? 'Visible' : 'Internal Only'}
                  </button>
                </td>
                <td className="py-2.5 px-3">
                  <button
                    type="button"
                    disabled={step.locked}
                    onClick={() =>
                      onChange(
                        sorted.map((s) =>
                          s.id === step.id ? { ...s, enabled: !s.enabled } : s
                        )
                      )
                    }
                    className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold ${
                      step.locked
                        ? 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'
                        : step.enabled
                          ? 'border-orange-200 bg-orange-50 text-orange-700 cursor-pointer'
                          : 'border-slate-200 bg-white text-slate-600 cursor-pointer'
                    }`}
                  >
                    {step.locked ? 'Required' : step.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </td>
                <td className="py-2.5 px-3 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveStep(idx, -1)}
                      aria-label={`Move ${step.displayName} up`}
                      className="p-1 rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === sorted.length - 1}
                      onClick={() => moveStep(idx, 1)}
                      aria-label={`Move ${step.displayName} down`}
                      className="p-1 rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export const CommonBusinessRulesSections: React.FC<{
  common: CommonVerticalBusinessRules;
  onChange: (next: CommonVerticalBusinessRules) => void;
}> = ({ common, onChange }) => {
  const [newHolidayDate, setNewHolidayDate] = useState('2027-04-14');
  const [newHolidayName, setNewHolidayName] = useState('Khmer New Year');
  const [newHolidayHours, setNewHolidayHours] = useState('10:00 – 20:00');
  const [newHolidayClosed, setNewHolidayClosed] = useState(false);

  const toggleLanguage = (lang: 'EN' | 'KH' | 'CN') => {
    const has = common.supportedLanguages.includes(lang);
    onChange({
      ...common,
      supportedLanguages: has
        ? common.supportedLanguages.filter((l) => l !== lang)
        : [...common.supportedLanguages, lang],
    });
  };

  const toggleTransactionModel = (model: TransactionModelOption) => {
    const has = common.transactionModels.includes(model);
    const next = has
      ? common.transactionModels.filter((m) => m !== model)
      : [...common.transactionModels, model];
    onChange({
      ...common,
      transactionModels: next,
      primaryTransactionModel: next.includes(common.primaryTransactionModel)
        ? common.primaryTransactionModel
        : (next[0] ?? common.primaryTransactionModel),
    });
  };

  const toggleFulfillment = (method: FulfillmentMethodOption) => {
    const has = common.enabledFulfillmentMethods.includes(method);
    onChange({
      ...common,
      enabledFulfillmentMethods: has
        ? common.enabledFulfillmentMethods.filter((m) => m !== method)
        : [...common.enabledFulfillmentMethods, method],
    });
  };

  const addCustomerField = () => {
    const nextOrder = common.customerRequirements.length + 1;
    const newField: CustomerRequirementField = {
      id: `cr_${common.verticalCode.toLowerCase()}_${Date.now().toString(36)}`,
      fieldName: '',
      fieldType: 'Text',
      required: false,
      placeholder: 'Enter value...',
      description: '',
      displayOrder: nextOrder,
      status: 'Active',
    };
    onChange({
      ...common,
      customerRequirements: [...common.customerRequirements, newField],
    });
  };

  const moveCustomerField = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= common.customerRequirements.length) return;
    const copy = [...common.customerRequirements];
    const tmp = copy[idx];
    copy[idx] = copy[target];
    copy[target] = tmp;
    onChange({
      ...common,
      customerRequirements: copy.map((f, i) => ({ ...f, displayOrder: i + 1 })),
    });
  };

  return (
    <div className="space-y-5">
      {/* A. General Settings */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="border-b border-slate-200 pb-3">
          <h3 className="font-display font-bold text-slate-900 text-sm">A. General Settings</h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Core identity, availability switch, localization, and configuration lifecycle status.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Vertical Name *</label>
            <input
              type="text"
              value={common.verticalName}
              onChange={(e) => onChange({ ...common, verticalName: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Vertical Code</label>
            <input
              type="text"
              readOnly
              value={common.verticalCode}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono bg-slate-50 text-slate-600"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Display Order</label>
            <input
              type="number"
              min="1"
              value={common.displayOrder}
              onChange={(e) => onChange({ ...common, displayOrder: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Vertical Visibility</label>
            <button
              type="button"
              onClick={() => onChange({ ...common, enabled: !common.enabled })}
              className={`w-full px-3 py-2 rounded-lg border font-semibold text-left cursor-pointer ${
                common.enabled
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                  : 'border-slate-300 bg-slate-100 text-slate-700'
              }`}
            >
              {common.enabled ? 'Enabled on Platform' : 'Disabled'}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Business Description *
          </label>
          <textarea
            rows={2}
            value={common.description}
            onChange={(e) => onChange({ ...common, description: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Default Currency</label>
            <select
              value={common.defaultCurrency}
              onChange={(e) =>
                onChange({ ...common, defaultCurrency: e.target.value as 'USD' | 'KHR' })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="USD">USD ($)</option>
              <option value="KHR">KHR (៛)</option>
            </select>
          </div>

          <div>
            <span className="block font-semibold text-slate-700 mb-1">Supported Languages</span>
            <div className="flex items-center gap-2">
              {(['EN', 'KH', 'CN'] as const).map((lang) => {
                const active = common.supportedLanguages.includes(lang);
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => toggleLanguage(lang)}
                    className={`flex-1 py-2 rounded-lg border font-semibold cursor-pointer ${
                      active
                        ? 'border-orange-500 bg-orange-50 text-orange-700'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Configuration Status</label>
            <select
              value={common.configurationStatus}
              onChange={(e) =>
                onChange({
                  ...common,
                  configurationStatus: e.target.value as RuleConfigurationStatus,
                })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="Active">Active</option>
              <option value="Draft">Draft</option>
              <option value="Inactive">Inactive</option>
              <option value="Not Configured">Not Configured</option>
            </select>
          </div>
        </div>
      </section>

      {/* B. Business Model */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="border-b border-slate-200 pb-3">
          <h3 className="font-display font-bold text-slate-900 text-sm">B. Business Model</h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Select applicable transaction models for this vertical without forcing a single model across TopGo.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
          {ALL_TRANSACTION_MODELS.map((model) => {
            const selected = common.transactionModels.includes(model);
            return (
              <button
                key={model}
                type="button"
                onClick={() => toggleTransactionModel(model)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-left font-medium cursor-pointer ${
                  selected
                    ? 'border-orange-500 bg-orange-50 text-orange-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {selected ? (
                  <CheckSquare className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                )}
                <span>{model}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Primary Transaction Model
            </label>
            <select
              value={common.primaryTransactionModel}
              onChange={(e) =>
                onChange({
                  ...common,
                  primaryTransactionModel: e.target.value as TransactionModelOption,
                })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {common.transactionModels.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Overview Transaction Label
            </label>
            <input
              type="text"
              value={common.transactionTypeBadge}
              onChange={(e) => onChange({ ...common, transactionTypeBadge: e.target.value })}
              placeholder="e.g., Order, Booking, Configurable"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            />
          </div>
        </div>
      </section>

      {/* C. Fulfillment Settings */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="border-b border-slate-200 pb-3">
          <h3 className="font-display font-bold text-slate-900 text-sm">C. Fulfillment Settings</h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Only applicable fulfillment methods for {common.verticalName} are shown below.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {common.applicableFulfillmentMethods.map((method) => {
            const enabled = common.enabledFulfillmentMethods.includes(method);
            return (
              <div
                key={method}
                className={`p-3.5 rounded-lg border space-y-2 ${
                  enabled
                    ? 'border-emerald-200 bg-emerald-50/40'
                    : 'border-slate-200 bg-slate-50/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{method}</span>
                  <button
                    type="button"
                    onClick={() => toggleFulfillment(method)}
                    className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer ${
                      enabled
                        ? 'border-emerald-500 bg-emerald-600 text-white'
                        : 'border-slate-300 bg-white text-slate-600'
                    }`}
                  >
                    {enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
                <input
                  type="text"
                  value={common.fulfillmentNotes[method] ?? ''}
                  onChange={(e) =>
                    onChange({
                      ...common,
                      fulfillmentNotes: {
                        ...common.fulfillmentNotes,
                        [method]: e.target.value,
                      },
                    })
                  }
                  placeholder={`Operational guideline for ${method}...`}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded bg-white text-[11px] text-slate-700"
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* D. Operating Hours */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-bold text-slate-900 text-sm">D. Operating Hours</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Per-day weekly operating hours, 24-hour mode, temporary closures, and holiday overrides.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => onChange({ ...common, twentyFourHours: !common.twentyFourHours })}
              className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                common.twentyFourHours
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                  : 'border-slate-300 bg-white text-slate-700'
              }`}
            >
              24-Hour Operation: {common.twentyFourHours ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...common, temporaryClosure: !common.temporaryClosure })}
              className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                common.temporaryClosure
                  ? 'border-rose-500 bg-rose-50 text-rose-800'
                  : 'border-slate-300 bg-white text-slate-700'
              }`}
            >
              Temporary Closure: {common.temporaryClosure ? 'Active' : 'Off'}
            </button>
          </div>
        </div>

        {common.temporaryClosure && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 space-y-1.5 text-xs">
            <label className="block font-semibold text-rose-900">
              Temporary Closure Notice (Shown to Customers)
            </label>
            <input
              type="text"
              value={common.temporaryClosureReason}
              onChange={(e) => onChange({ ...common, temporaryClosureReason: e.target.value })}
              placeholder="e.g., Scheduled maintenance until tomorrow 09:00"
              className="w-full px-3 py-1.5 border border-rose-200 rounded bg-white text-slate-900"
            />
          </div>
        )}

        {!common.twentyFourHours && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
            {common.weeklySchedule.map((row, idx) => (
              <div
                key={row.day}
                className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">{row.day}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...common,
                        weeklySchedule: common.weeklySchedule.map((d, i) =>
                          i === idx ? { ...d, open: !d.open } : d
                        ),
                      })
                    }
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${
                      row.open
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {row.open ? 'Open' : 'Closed'}
                  </button>
                </div>
                {row.open && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="time"
                      value={row.openTime}
                      onChange={(e) =>
                        onChange({
                          ...common,
                          weeklySchedule: common.weeklySchedule.map((d, i) =>
                            i === idx ? { ...d, openTime: e.target.value } : d
                          ),
                        })
                      }
                      className="px-2 py-1 border border-slate-300 rounded bg-white font-mono text-[11px]"
                    />
                    <input
                      type="time"
                      value={row.closeTime}
                      onChange={(e) =>
                        onChange({
                          ...common,
                          weeklySchedule: common.weeklySchedule.map((d, i) =>
                            i === idx ? { ...d, closeTime: e.target.value } : d
                          ),
                        })
                      }
                      className="px-2 py-1 border border-slate-300 rounded bg-white font-mono text-[11px]"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Holiday Overrides */}
        <div className="pt-2 border-t border-slate-200 space-y-2.5 text-xs">
          <p className="font-semibold text-slate-700">
            Holiday Settings ({common.holidays.length})
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
            <input
              type="date"
              value={newHolidayDate}
              onChange={(e) => setNewHolidayDate(e.target.value)}
              className="sm:col-span-3 px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
            />
            <input
              type="text"
              value={newHolidayName}
              onChange={(e) => setNewHolidayName(e.target.value)}
              placeholder="Holiday name"
              className="sm:col-span-3 px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
            />
            <input
              type="text"
              disabled={newHolidayClosed}
              value={newHolidayHours}
              onChange={(e) => setNewHolidayHours(e.target.value)}
              placeholder="Special hours (e.g., 10:00 – 20:00)"
              className="sm:col-span-3 px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
            />
            <button
              type="button"
              onClick={() => setNewHolidayClosed((v) => !v)}
              className={`sm:col-span-1 py-1.5 px-2 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                newHolidayClosed
                  ? 'border-rose-300 bg-rose-50 text-rose-700'
                  : 'border-slate-300 bg-white text-slate-700'
              }`}
            >
              {newHolidayClosed ? 'Closed' : 'Open'}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!newHolidayDate || !newHolidayName.trim()) return;
                onChange({
                  ...common,
                  holidays: [
                    ...common.holidays,
                    {
                      id: `hol_${Date.now().toString(36)}`,
                      date: newHolidayDate,
                      name: newHolidayName.trim(),
                      closed: newHolidayClosed,
                      specialHours: newHolidayClosed ? undefined : newHolidayHours,
                    },
                  ],
                });
              }}
              className="sm:col-span-2 inline-flex items-center justify-center gap-1 py-1.5 px-3 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
          {common.holidays.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {common.holidays.map((h) => (
                <div
                  key={h.id}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-[11px]"
                >
                  <span className="font-mono font-semibold text-slate-800">{h.date}</span>
                  <span className="text-slate-700">{h.name}</span>
                  <span className="text-slate-500">
                    {h.closed ? '· Closed' : `· ${h.specialHours || 'Regular'}`}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...common,
                        holidays: common.holidays.filter((x) => x.id !== h.id),
                      })
                    }
                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* E. Order / Booking Settings */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="border-b border-slate-200 pb-3">
          <h3 className="font-display font-bold text-slate-900 text-sm">
            E. Order / Booking Settings
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Lead-time bounds, confirmation flow, processing times, and per-transaction capacity limits.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Accept Orders / Bookings
            </label>
            <button
              type="button"
              onClick={() =>
                onChange({ ...common, ordersOrBookingsEnabled: !common.ordersOrBookingsEnabled })
              }
              className={`w-full px-3 py-2 rounded-lg border font-semibold text-left cursor-pointer ${
                common.ordersOrBookingsEnabled
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                  : 'border-rose-300 bg-rose-50 text-rose-800'
              }`}
            >
              {common.ordersOrBookingsEnabled ? 'Accepting Transactions' : 'Paused'}
            </button>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Minimum Advance Time
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="number"
                min="0"
                value={common.minAdvanceValue}
                onChange={(e) =>
                  onChange({ ...common, minAdvanceValue: Number(e.target.value) })
                }
                className="px-2.5 py-2 border border-slate-300 rounded-lg font-mono bg-white"
              />
              <select
                value={common.minAdvanceUnit}
                onChange={(e) =>
                  onChange({
                    ...common,
                    minAdvanceUnit: e.target.value as 'Minutes' | 'Hours' | 'Days',
                  })
                }
                className="px-2 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="Minutes">Minutes</option>
                <option value="Hours">Hours</option>
                <option value="Days">Days</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Max Advance Window (Days)
            </label>
            <input
              type="number"
              min="0"
              value={common.maxAdvanceDays}
              onChange={(e) => onChange({ ...common, maxAdvanceDays: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Confirmation Method
            </label>
            <select
              value={common.confirmationMethod}
              onChange={(e) =>
                onChange({
                  ...common,
                  confirmationMethod: e.target.value as ConfirmationMethodType,
                })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="Instant Confirmation">Instant Confirmation</option>
              <option value="Merchant Approval Required">Merchant Approval Required</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs items-end">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Processing Time</label>
            <input
              type="text"
              value={common.processingTimeLabel}
              onChange={(e) => onChange({ ...common, processingTimeLabel: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Capacity Limit / Order
            </label>
            <input
              type="number"
              min="1"
              value={common.capacityLimitPerTransaction}
              onChange={(e) =>
                onChange({ ...common, capacityLimitPerTransaction: Number(e.target.value) })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
            />
          </div>
          <div className="flex flex-wrap gap-2 lg:col-span-2">
            <button
              type="button"
              onClick={() => onChange({ ...common, allowSameDay: !common.allowSameDay })}
              className={`px-3 py-2 rounded-lg border font-semibold cursor-pointer ${
                common.allowSameDay
                  ? 'border-orange-500 bg-orange-50 text-orange-800'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              Same-Day: {common.allowSameDay ? 'Allowed' : 'Blocked'}
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({ ...common, allowCustomerNotes: !common.allowCustomerNotes })
              }
              className={`px-3 py-2 rounded-lg border font-semibold cursor-pointer ${
                common.allowCustomerNotes
                  ? 'border-orange-500 bg-orange-50 text-orange-800'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              Customer Notes: {common.allowCustomerNotes ? 'Yes' : 'No'}
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({ ...common, requireCustomerPhone: !common.requireCustomerPhone })
              }
              className={`px-3 py-2 rounded-lg border font-semibold cursor-pointer ${
                common.requireCustomerPhone
                  ? 'border-orange-500 bg-orange-50 text-orange-800'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              Phone Req: {common.requireCustomerPhone ? 'Yes' : 'No'}
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({ ...common, requireCustomerEmail: !common.requireCustomerEmail })
              }
              className={`px-3 py-2 rounded-lg border font-semibold cursor-pointer ${
                common.requireCustomerEmail
                  ? 'border-orange-500 bg-orange-50 text-orange-800'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              Email Req: {common.requireCustomerEmail ? 'Yes' : 'No'}
            </button>
          </div>
        </div>
      </section>

      {/* F. Cancellation & Modification */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="border-b border-slate-200 pb-3">
          <h3 className="font-display font-bold text-slate-900 text-sm">
            F. Cancellation & Modification
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Configurable cancellation deadlines, modification rules, and refund eligibility display policy (config only).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <button
            type="button"
            onClick={() => onChange({ ...common, allowCancellation: !common.allowCancellation })}
            className={`px-3 py-2.5 rounded-lg border font-semibold text-left cursor-pointer ${
              common.allowCancellation
                ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                : 'border-slate-300 bg-slate-100 text-slate-600'
            }`}
          >
            Allow Cancellation: {common.allowCancellation ? 'Yes' : 'No'}
          </button>
          <button
            type="button"
            onClick={() => onChange({ ...common, allowModification: !common.allowModification })}
            className={`px-3 py-2.5 rounded-lg border font-semibold text-left cursor-pointer ${
              common.allowModification
                ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                : 'border-slate-300 bg-slate-100 text-slate-600'
            }`}
          >
            Allow Modification: {common.allowModification ? 'Yes' : 'No'}
          </button>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...common,
                requireCancellationReason: !common.requireCancellationReason,
              })
            }
            className={`px-3 py-2.5 rounded-lg border font-semibold text-left cursor-pointer ${
              common.requireCancellationReason
                ? 'border-orange-500 bg-orange-50 text-orange-800'
                : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            Reason Required: {common.requireCancellationReason ? 'Yes' : 'Optional'}
          </button>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...common,
                requireAdminApprovalForCancel: !common.requireAdminApprovalForCancel,
              })
            }
            className={`px-3 py-2.5 rounded-lg border font-semibold text-left cursor-pointer ${
              common.requireAdminApprovalForCancel
                ? 'border-orange-500 bg-orange-50 text-orange-800'
                : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            Admin Approval: {common.requireAdminApprovalForCancel ? 'Required' : 'Auto'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Cancellation Deadline (Hours Before)
            </label>
            <input
              type="number"
              min="0"
              value={common.cancellationDeadlineHours}
              onChange={(e) =>
                onChange({ ...common, cancellationDeadlineHours: Number(e.target.value) })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono bg-white"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">
              Refund Eligibility Rule (Display Config Only)
            </label>
            <input
              type="text"
              value={common.refundEligibilityRule}
              onChange={(e) => onChange({ ...common, refundEligibilityRule: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Customer-Facing Cancellation Policy
          </label>
          <textarea
            rows={2}
            value={common.cancellationPolicyText}
            onChange={(e) => onChange({ ...common, cancellationPolicyText: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
          />
        </div>
      </section>

      {/* G. Customer Requirements */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="border-b border-slate-200 pb-3 flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-bold text-slate-900 text-sm">
              G. Customer Requirements ({common.customerRequirements.length} fields)
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Define checkout and booking intake fields collected from customers for {common.verticalName}.
            </p>
          </div>
          <button
            type="button"
            onClick={addCustomerField}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Field</span>
          </button>
        </div>

        <div className="space-y-2.5 text-xs">
          {common.customerRequirements.map((field, idx) => (
            <div
              key={field.id}
              className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 space-y-2.5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    value={field.fieldName}
                    onChange={(e) =>
                      onChange({
                        ...common,
                        customerRequirements: common.customerRequirements.map((f, i) =>
                          i === idx ? { ...f, fieldName: e.target.value } : f
                        ),
                      })
                    }
                    placeholder="Field Name (e.g., Guest Name)"
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white font-semibold"
                  />
                </div>
                <div className="sm:col-span-2">
                  <select
                    value={field.fieldType}
                    onChange={(e) =>
                      onChange({
                        ...common,
                        customerRequirements: common.customerRequirements.map((f, i) =>
                          i === idx ? { ...f, fieldType: e.target.value as CustomerFieldType } : f
                        ),
                      })
                    }
                    className="w-full px-2 py-1.5 border border-slate-300 rounded bg-white"
                  >
                    {ALL_CUSTOMER_FIELD_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    value={field.placeholder}
                    onChange={(e) =>
                      onChange({
                        ...common,
                        customerRequirements: common.customerRequirements.map((f, i) =>
                          i === idx ? { ...f, placeholder: e.target.value } : f
                        ),
                      })
                    }
                    placeholder="Placeholder text"
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                  />
                </div>
                <div className="sm:col-span-2 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...common,
                        customerRequirements: common.customerRequirements.map((f, i) =>
                          i === idx ? { ...f, required: !f.required } : f
                        ),
                      })
                    }
                    className={`flex-1 py-1.5 px-2 rounded border text-[11px] font-semibold cursor-pointer ${
                      field.required
                        ? 'border-orange-500 bg-orange-50 text-orange-700'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    {field.required ? 'Required' : 'Optional'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...common,
                        customerRequirements: common.customerRequirements.map((f, i) =>
                          i === idx
                            ? { ...f, status: f.status === 'Active' ? 'Inactive' : 'Active' }
                            : f
                        ),
                      })
                    }
                    className={`py-1.5 px-2 rounded border text-[11px] font-semibold cursor-pointer ${
                      field.status === 'Active'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-slate-100 text-slate-500'
                    }`}
                  >
                    {field.status}
                  </button>
                </div>
                <div className="sm:col-span-2 flex items-center justify-end gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveCustomerField(idx, -1)}
                    className="p-1.5 rounded border border-slate-200 bg-white disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === common.customerRequirements.length - 1}
                    onClick={() => moveCustomerField(idx, 1)}
                    className="p-1.5 rounded border border-slate-200 bg-white disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...common,
                        customerRequirements: common.customerRequirements.filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    className="p-1.5 rounded border border-slate-200 bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={field.description}
                  onChange={(e) =>
                    onChange({
                      ...common,
                      customerRequirements: common.customerRequirements.map((f, i) =>
                        i === idx ? { ...f, description: e.target.value } : f
                      ),
                    })
                  }
                  placeholder="Helper description for customer..."
                  className="px-2.5 py-1.5 border border-slate-200 rounded bg-white text-[11px]"
                />
                {(field.fieldType === 'Single Selection' ||
                  field.fieldType === 'Multiple Selection') && (
                  <input
                    type="text"
                    value={(field.options ?? []).join(', ')}
                    onChange={(e) =>
                      onChange({
                        ...common,
                        customerRequirements: common.customerRequirements.map((f, i) =>
                          i === idx
                            ? {
                                ...f,
                                options: e.target.value
                                  .split(',')
                                  .map((s) => s.trim())
                                  .filter(Boolean),
                              }
                            : f
                        ),
                      })
                    }
                    placeholder="Choices (comma-separated)"
                    className="px-2.5 py-1.5 border border-slate-200 rounded bg-white text-[11px]"
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export const VerticalRulePreviewModal: React.FC<{
  bundle: VerticalRulesBundle | null;
  onClose: () => void;
}> = ({ bundle, onClose }) => {
  if (!bundle) return null;
  const { common } = bundle;
  const workflow: WorkflowStatusStep[] =
    bundle.food?.workflow ||
    bundle.drinks?.workflow ||
    bundle.hotel?.workflow ||
    bundle.mall?.workflow ||
    bundle.tours?.workflow ||
    bundle.sports?.workflow ||
    bundle.spa?.workflow ||
    [];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${common.verticalName} Configuration Preview`}
    >
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[88vh] shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center">
              <CategoryIcon name={common.icon} className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display font-bold text-slate-900 text-sm">
                {common.verticalName} Rules — Live Behavior Preview
              </h2>
              <p className="text-[11px] text-slate-500">
                {common.businessModelLabel} · {common.primaryTransactionModel} ·{' '}
                {common.defaultCurrency}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 space-y-1">
              <p className="text-[11px] font-semibold text-slate-500 uppercase">
                Supported Fulfillment
              </p>
              <p className="font-semibold text-slate-900">
                {common.enabledFulfillmentMethods.join(' · ') || 'None enabled'}
              </p>
              <p className="text-[11px] text-slate-500">{common.processingTimeLabel}</p>
            </div>
            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 space-y-1">
              <p className="text-[11px] font-semibold text-slate-500 uppercase">
                Lead Time & Confirmation
              </p>
              <p className="font-semibold text-slate-900">{common.confirmationMethod}</p>
              <p className="text-[11px] text-slate-500">
                Min advance: {common.minAdvanceValue} {common.minAdvanceUnit} · Max:{' '}
                {common.maxAdvanceDays} days
              </p>
            </div>
          </div>

          {workflow.length > 0 && (
            <div className="p-3.5 rounded-lg border border-slate-200 space-y-2">
              <p className="text-[11px] font-semibold text-slate-500 uppercase">
                Customer-Visible Status Pipeline
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                {workflow
                  .filter((w) => w.enabled && w.customerVisible)
                  .sort((a, b) => a.order - b.order)
                  .map((w, i, arr) => (
                    <React.Fragment key={w.id}>
                      <span className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 font-semibold text-slate-800">
                        {w.displayName}
                      </span>
                      {i < arr.length - 1 && <span className="text-slate-400">→</span>}
                    </React.Fragment>
                  ))}
              </div>
            </div>
          )}

          <div className="p-3.5 rounded-lg border border-slate-200 space-y-2">
            <p className="text-[11px] font-semibold text-slate-500 uppercase">
              Checkout / Booking Intake Fields ({common.customerRequirements.filter((f) => f.status === 'Active').length})
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {common.customerRequirements
                .filter((f) => f.status === 'Active')
                .map((f) => (
                  <div
                    key={f.id}
                    className="px-3 py-2 rounded border border-slate-200 bg-white flex items-center justify-between"
                  >
                    <span className="font-medium text-slate-800">
                      {f.fieldName || 'Untitled Field'}
                      {f.required ? ' *' : ''}
                    </span>
                    <span className="text-[11px] text-slate-500">{f.fieldType}</span>
                  </div>
                ))}
            </div>
          </div>

          <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 space-y-1">
            <p className="text-[11px] font-semibold text-slate-500 uppercase">
              Cancellation & Refund Rule
            </p>
            <p className="text-slate-800">{common.cancellationPolicyText}</p>
            <p className="text-[11px] text-slate-500">
              Deadline: {common.cancellationDeadlineHours}h before · {common.refundEligibilityRule}
            </p>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
          >
            Close Preview
          </button>
        </div>
      </div>
    </div>
  );
};

export const VerticalRulesWorkspaceLayout: React.FC<{
  savedBundle: VerticalRulesBundle;
  draft: VerticalRulesBundle;
  onReset: () => void;
  onSaveDraft: () => void;
  onPublish: () => void;
  errorMsg: string;
  bannerMsg: string;
  onDismissBanner: () => void;
  onBackToOverview?: () => void;
  specificTabLabel: string;
  renderSpecific: () => React.ReactNode;
  onChangeCommon: (next: CommonVerticalBusinessRules) => void;
}> = ({
  savedBundle,
  draft,
  onReset,
  onSaveDraft,
  onPublish,
  errorMsg,
  bannerMsg,
  onDismissBanner,
  onBackToOverview,
  specificTabLabel,
  renderSpecific,
  onChangeCommon,
}) => {
  const [activeTab, setActiveTab] = useState<'specific' | 'common'>('specific');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirmPublishOpen, setConfirmPublishOpen] = useState(false);

  const isDirty = JSON.stringify(savedBundle) !== JSON.stringify(draft);

  return (
    <div className="space-y-5">
      <Phase1PageHeader
        title={`${draft.common.verticalName} Business Rules`}
        subtitle={`${draft.common.businessModelLabel} · ${draft.common.primaryTransactionModel} · Last updated ${draft.common.lastUpdated}`}
        backLabel={onBackToOverview ? 'Back to Vertical Overview' : undefined}
        onBack={onBackToOverview}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <RuleStatusBadge status={draft.common.configurationStatus} />
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview</span>
            </button>
            {isDirty && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Discard</span>
              </button>
            )}
            <button
              type="button"
              onClick={onSaveDraft}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-xs font-semibold text-amber-800 cursor-pointer"
            >
              <FileEdit className="w-3.5 h-3.5" />
              <span>Save Draft</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmPublishOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
            >
              <Rocket className="w-3.5 h-3.5" />
              <span>Publish Rules</span>
            </button>
          </div>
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
            onClick={onDismissBanner}
            className="font-semibold hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {isDirty && (
        <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-2 flex items-center gap-2 text-xs text-amber-900">
          <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>You have unsaved rule changes. Save as Draft or Publish to apply.</span>
        </div>
      )}

      {/* Workspace Mode Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('specific')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === 'specific'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {specificTabLabel}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('common')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === 'common'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Common Rules Framework (Sections A–G)
        </button>
      </div>

      {activeTab === 'specific' ? (
        renderSpecific()
      ) : (
        <CommonBusinessRulesSections common={draft.common} onChange={onChangeCommon} />
      )}

      <VerticalRulePreviewModal
        bundle={previewOpen ? draft : null}
        onClose={() => setPreviewOpen(false)}
      />

      <PlatformConfirmDialog
        open={confirmPublishOpen}
        title={`Publish ${draft.common.verticalName} Business Rules`}
        description={`Activate this simulated configuration for ${draft.common.verticalName}? Enabled fulfillment methods (${draft.common.enabledFulfillmentMethods.join(', ') || 'none'}) and workflow stages will take effect across the prototype.`}
        confirmLabel="Publish Configuration"
        onCancel={() => setConfirmPublishOpen(false)}
        onConfirm={() => {
          setConfirmPublishOpen(false);
          onPublish();
        }}
      />
    </div>
  );
};
