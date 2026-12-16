import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Image as ImageIcon,
  ShieldAlert,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { IMG } from '../../../data/seed';
import {
  AttributeDataType,
  MultilingualName,
  Phase1Status,
  Phase1VerificationStatus,
} from '../../../types/platformConfigPhase1';
import { CategoryIcon, SafeImage } from '../../shared/TopGoBrand';

export const PHASE1_ICON_OPTIONS = [
  'UtensilsCrossed',
  'Coffee',
  'Building2',
  'ShoppingBag',
  'Compass',
  'Dumbbell',
  'Sparkles',
  'Smartphone',
  'Croissant',
  'Ticket',
  'Wine',
  'Store',
  'Grid2x2',
];

export const PHASE1_IMAGE_PRESETS = [
  { label: 'Malis Dining', url: IMG.malis },
  { label: 'Roastery Cafe', url: IMG.roastery },
  { label: 'Boutique Hotel', url: IMG.hotel },
  { label: 'Mall Retail', url: IMG.mall },
  { label: 'Sanctuary Spa', url: IMG.spa },
  { label: 'Riverfront Tour', url: IMG.bannerDining },
];

export const ATTRIBUTE_TYPE_META: Record<
  AttributeDataType,
  { label: string; badgeClass: string; hint: string }
> = {
  text: {
    label: 'Text',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    hint: 'Short single-line text value',
  },
  number: {
    label: 'Number',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    hint: 'Numeric input with optional unit',
  },
  single_select: {
    label: 'Single Select',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
    hint: 'Pick one option from managed list',
  },
  multiple_select: {
    label: 'Multiple Select',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    hint: 'Pick multiple options from managed list',
  },
  boolean: {
    label: 'Boolean (Yes/No)',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    hint: 'True / False switch',
  },
  date: {
    label: 'Date',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    hint: 'Calendar date picker',
  },
  measurement: {
    label: 'Measurement',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
    hint: 'Quantity paired with unit (sqm, mins, kg)',
  },
  reference: {
    label: 'Reference',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    hint: 'Linked entity / catalog reference (e.g., Brand)',
  },
};

export const Phase1StatusBadge: React.FC<{
  status: Phase1Status | Phase1VerificationStatus;
}> = ({ status }) => {
  const styles: Record<string, string> = {
    Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Inactive: 'bg-slate-100 text-slate-600 border-slate-200',
    Pending: 'bg-amber-50 text-amber-700 border-amber-200',
    Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap ${
        styles[status] ?? 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {status}
    </span>
  );
};

export const Phase1PageHeader: React.FC<{
  title: string;
  subtitle: string;
  backLabel?: string;
  onBack?: () => void;
  actions?: React.ReactNode;
}> = ({ title, subtitle, backLabel, onBack, actions }) => (
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
    <div className="min-w-0">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-orange-600 mb-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{backLabel || 'Back'}</span>
        </button>
      )}
      <h1 className="font-display font-bold text-slate-900 text-xl tracking-tight">{title}</h1>
      <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
  </div>
);

export const MultilingualNameFields: React.FC<{
  label: string;
  value: MultilingualName;
  onChange: (next: MultilingualName) => void;
  enPlaceholder?: string;
  kmPlaceholder?: string;
  zhPlaceholder?: string;
  requiredEn?: boolean;
}> = ({
  label,
  value,
  onChange,
  enPlaceholder = 'English name',
  kmPlaceholder = 'Khmer name (ភាសាខ្មែរ)',
  zhPlaceholder = 'Chinese name (中文)',
  requiredEn = true,
}) => (
  <div className="space-y-2">
    <span className="block text-xs font-semibold text-slate-700">
      {label} {requiredEn && <span className="text-rose-500">*</span>}
    </span>
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
      <div>
        <label className="block text-[11px] font-medium text-slate-500 mb-1">
          English (EN) {requiredEn ? '*' : ''}
        </label>
        <input
          type="text"
          value={value.en}
          onChange={(e) => onChange({ ...value, en: e.target.value })}
          placeholder={enPlaceholder}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
        />
      </div>
      <div>
        <label className="block text-[11px] font-medium text-slate-500 mb-1">Khmer (KH)</label>
        <input
          type="text"
          value={value.km}
          onChange={(e) => onChange({ ...value, km: e.target.value })}
          placeholder={kmPlaceholder}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
        />
      </div>
      <div>
        <label className="block text-[11px] font-medium text-slate-500 mb-1">Chinese (CN)</label>
        <input
          type="text"
          value={value.zh}
          onChange={(e) => onChange({ ...value, zh: e.target.value })}
          placeholder={zhPlaceholder}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
        />
      </div>
    </div>
  </div>
);

export const Phase1IconSelector: React.FC<{
  label?: string;
  value: string;
  onChange: (icon: string) => void;
}> = ({ label = 'Icon', value, onChange }) => (
  <div className="space-y-1.5">
    <span className="block text-xs font-semibold text-slate-700">{label}</span>
    <div className="flex flex-wrap gap-1.5">
      {PHASE1_ICON_OPTIONS.map((iconName) => {
        const selected = value === iconName;
        return (
          <button
            key={iconName}
            type="button"
            title={iconName}
            onClick={() => onChange(iconName)}
            className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
              selected
                ? 'border-orange-500 bg-orange-50 text-orange-600'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            <CategoryIcon name={iconName} className="w-4 h-4" />
          </button>
        );
      })}
    </div>
  </div>
);

export const Phase1ImageSelector: React.FC<{
  label: string;
  value?: string;
  onChange: (url: string) => void;
}> = ({ label, value = '', onChange }) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState('');

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setUploadError('Image must be under 2 MB.');
      return;
    }
    setUploadError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-700">{label}</span>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-rose-600 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            <span>Clear</span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.target.value = '';
        }}
      />

      <div className="flex flex-col sm:flex-row gap-3 items-start">
        <div className="w-24 h-16 rounded-lg border border-slate-200 bg-slate-50 overflow-hidden shrink-0 flex items-center justify-center">
          {value ? (
            <SafeImage src={value} alt={label} className="w-full h-full object-cover" />
          ) : (
            <ImageIcon className="w-5 h-5 text-slate-300" />
          )}
        </div>
        <div className="flex-1 min-w-0 space-y-2 w-full">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
            >
              <Upload className="w-3 h-3 text-orange-500" />
              <span>Upload Mock Image</span>
            </button>
            {PHASE1_IMAGE_PRESETS.map((preset) => {
              const active = value === preset.url;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onChange(preset.url)}
                  className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                    active
                      ? 'border-orange-500 bg-orange-50 text-orange-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {active && <Check className="w-3 h-3" />}
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
          {uploadError && <p className="text-[11px] text-rose-600">{uploadError}</p>}
        </div>
      </div>
    </div>
  );
};

export const SafeDeleteBlockedDialog: React.FC<{
  open: boolean;
  title: string;
  reason: string;
  onClose: () => void;
  onDisableInstead?: () => void;
  disableLabel?: string;
}> = ({
  open,
  title,
  reason,
  onClose,
  onDisableInstead,
  disableLabel = 'Disable Instead',
}) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="bg-white rounded-xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            <h2 className="font-display font-bold text-slate-900 text-sm">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notice"
            className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-3">
          <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-900 leading-relaxed">{reason}</p>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Disabling hides this item from new assignments while keeping existing records intact.
          </p>
        </div>
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 border border-slate-300 bg-white hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Close
          </button>
          {onDisableInstead && (
            <button
              type="button"
              onClick={() => {
                onDisableInstead();
                onClose();
              }}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-orange-500 hover:bg-orange-600 text-white cursor-pointer"
            >
              {disableLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
