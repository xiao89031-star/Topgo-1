import React, { useRef, useState } from 'react';
import { Check, Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import { SafeImage } from '../../shared/TopGoBrand';
import { PHASE1_IMAGE_PRESETS } from '../phase1/Phase1SharedUi';

export const CatalogStatusBadge: React.FC<{
  status: string;
}> = ({ status }) => {
  const map: Record<string, string> = {
    Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'In Stock': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Draft: 'bg-amber-50 text-amber-800 border-amber-200',
    'Low Stock': 'bg-amber-50 text-amber-800 border-amber-200',
    Limited: 'bg-amber-50 text-amber-800 border-amber-200',
    Inactive: 'bg-slate-100 text-slate-600 border-slate-200',
    Untracked: 'bg-slate-100 text-slate-600 border-slate-200',
    Archived: 'bg-slate-200 text-slate-700 border-slate-300',
    'Out of Stock': 'bg-rose-50 text-rose-700 border-rose-200',
    'Fully Booked': 'bg-rose-50 text-rose-700 border-rose-200',
    Unavailable: 'bg-rose-50 text-rose-700 border-rose-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap ${
        map[status] ?? 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {status}
    </span>
  );
};

export const ProductGalleryPicker: React.FC<{
  images: string[];
  onChange: (next: string[]) => void;
}> = ({ images, onChange }) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState('');

  const handleUpload = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Image size must be under 2 MB.');
      return;
    }
    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange([...images, reader.result]);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-700">
          Product Image Gallery ({images.length})
        </span>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
        >
          <Upload className="w-3 h-3 text-orange-500" />
          <span>Upload Mock Image</span>
        </button>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleUpload(f);
          e.target.value = '';
        }}
      />

      <div className="flex flex-wrap gap-2.5">
        {images.length === 0 ? (
          <div className="w-24 h-20 rounded-lg border border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center text-slate-400 text-[11px]">
            <ImageIcon className="w-4 h-4 mb-1" />
            <span>No image</span>
          </div>
        ) : (
          images.map((url, idx) => (
            <div
              key={`${idx}-${url.slice(0, 24)}`}
              className="relative w-24 h-20 rounded-lg border border-slate-200 overflow-hidden bg-slate-100 group"
            >
              <SafeImage src={url} alt={`Product image ${idx + 1}`} />
              <button
                type="button"
                onClick={() => onChange(images.filter((_, i) => i !== idx))}
                aria-label={`Remove image ${idx + 1}`}
                className="absolute top-1 right-1 w-5 h-5 rounded bg-slate-900/75 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {PHASE1_IMAGE_PRESETS.map((preset) => {
          const added = images.includes(preset.url);
          return (
            <button
              key={preset.label}
              type="button"
              onClick={() =>
                onChange(added ? images.filter((u) => u !== preset.url) : [...images, preset.url])
              }
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-medium cursor-pointer ${
                added
                  ? 'border-orange-500 bg-orange-50 text-orange-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {added && <Check className="w-3 h-3" />}
              <span>{preset.label}</span>
            </button>
          );
        })}
      </div>
      {error && <p className="text-[11px] text-rose-600">{error}</p>}
    </div>
  );
};

export function formatMoney(amount: number, currency: 'USD' | 'KHR'): string {
  if (currency === 'KHR') {
    return `${Math.round(amount * 4100).toLocaleString()} KHR`;
  }
  return `$${amount.toFixed(2)}`;
}
