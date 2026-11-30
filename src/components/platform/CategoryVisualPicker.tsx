import React, { useRef, useState } from 'react';
import { Image as ImageIcon, Sparkles, Upload, X } from 'lucide-react';
import { IMG } from '../../data/seed';
import { CategoryIcon } from '../shared/TopGoBrand';

export const CATEGORY_ICON_OPTIONS = [
  'UtensilsCrossed',
  'Coffee',
  'ShoppingBag',
  'Building2',
  'Compass',
  'Dumbbell',
  'Sparkles',
  'Ticket',
  'Wine',
  'Croissant',
  'Store',
  'Grid2x2',
];

const MEDIA_LIBRARY_PRESETS = [
  { label: 'Dining', url: IMG.malis },
  { label: 'Coffee', url: IMG.roastery },
  { label: 'Wellness', url: IMG.spa },
  { label: 'Hotels', url: IMG.hotel },
  { label: 'Malls', url: IMG.mall },
  { label: 'Riverside', url: IMG.bannerDining },
];

interface CategoryVisualPickerProps {
  label: string;
  icon: string;
  imageUrl: string;
  onChange: (next: { icon: string; imageUrl: string }) => void;
}

export const CategoryVisualPicker: React.FC<CategoryVisualPickerProps> = ({
  label,
  icon,
  imageUrl,
  onChange,
}) => {
  const [mode, setMode] = useState<'icon' | 'image'>(imageUrl ? 'image' : 'icon');
  const [urlError, setUrlError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const hasSelection = Boolean(imageUrl.trim() || icon.trim());

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUrlError('Please select a valid image file (PNG, JPG, WebP, or SVG).');
      return;
    }
    setUrlError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({ icon: '', imageUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-700">{label}</span>
        {hasSelection && (
          <button
            type="button"
            onClick={() => onChange({ icon: '', imageUrl: '' })}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-rose-600 cursor-pointer"
          >
            <X className="w-3 h-3" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {/* Live Preview Box (intentionally empty when no icon/image is selected) */}
      <div className="flex items-center gap-3 p-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/70">
        <div className="w-12 h-12 rounded-xl border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0">
          {imageUrl.trim() ? (
            <img
              src={imageUrl}
              alt="Selected visual preview"
              className="w-full h-full object-cover"
            />
          ) : icon.trim() ? (
            <div className="w-full h-full bg-orange-50 text-orange-600 flex items-center justify-center">
              <CategoryIcon name={icon} className="w-5 h-5" />
            </div>
          ) : (
            <span className="text-[10px] font-medium text-slate-400 text-center leading-tight px-1">
              None
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-slate-800">
            {imageUrl.trim()
              ? 'Custom Image Selected'
              : icon.trim()
              ? `Icon Selected (${icon})`
              : 'No icon or image selected'}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {hasSelection
              ? 'Will be displayed in Admin CMS and synced live.'
              : 'Optional — choose an icon below or upload a custom image.'}
          </p>
        </div>
      </div>

      {/* Mode Switcher: Icon vs Image */}
      <div
        className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg"
        role="tablist"
        aria-label={`${label} type`}
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'icon'}
          onClick={() => setMode('icon')}
          className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
            mode === 'icon'
              ? 'bg-white text-orange-600 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Choose Icon</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'image'}
          onClick={() => setMode('image')}
          className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
            mode === 'image'
              ? 'bg-white text-orange-600 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5" />
          <span>Upload / Image</span>
        </button>
      </div>

      {mode === 'icon' ? (
        <div className="grid grid-cols-6 gap-2">
          {CATEGORY_ICON_OPTIONS.map((ic) => {
            const selected = !imageUrl.trim() && icon === ic;
            return (
              <button
                key={ic}
                type="button"
                onClick={() => onChange({ icon: ic, imageUrl: '' })}
                aria-label={`Select icon ${ic}`}
                aria-pressed={selected}
                className={`p-2.5 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                  selected
                    ? 'border-orange-500 bg-orange-50 text-orange-600 ring-1 ring-orange-500'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <CategoryIcon name={ic} className="w-4 h-4" />
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
              aria-label={`Upload ${label}`}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-orange-600" />
              <span>Upload Image</span>
            </button>
            <input
              type="text"
              value={imageUrl.startsWith('data:') ? '' : imageUrl}
              onChange={(e) => {
                setUrlError('');
                onChange({ icon: '', imageUrl: e.target.value });
              }}
              placeholder="Or paste image URL..."
              aria-label="Custom image URL"
              className="flex-1 min-w-0 px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          {urlError && (
            <p className="text-[11px] text-rose-600 font-medium">{urlError}</p>
          )}
          <div>
            <p className="text-[11px] font-medium text-slate-500 mb-1.5">
              Or pick from media library:
            </p>
            <div className="grid grid-cols-6 gap-1.5">
              {MEDIA_LIBRARY_PRESETS.map((preset) => {
                const selected = imageUrl === preset.url;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onChange({ icon: '', imageUrl: preset.url })}
                    aria-label={`Select image ${preset.label}`}
                    aria-pressed={selected}
                    className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                      selected
                        ? 'border-orange-500 ring-1 ring-orange-500'
                        : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <img
                      src={preset.url}
                      alt={preset.label}
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
