import React, { useRef, useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { CategoryIcon, resolveAssetUrl } from '../shared/TopGoBrand';

interface CategoryVisualPickerProps {
  label: string;
  icon: string;
  imageUrl: string;
  onChange: (next: { icon: string; imageUrl: string }) => void;
}

const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024;

export const CategoryVisualPicker: React.FC<CategoryVisualPickerProps> = ({
  label,
  icon,
  imageUrl,
  onChange,
}) => {
  const [dragOver, setDragOver] = useState(false);
  const [uploadedName, setUploadedName] = useState('');
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const hasImage = Boolean(imageUrl.trim());
  const hasLegacyIcon = !hasImage && Boolean(icon.trim());
  const hasVisual = hasImage || hasLegacyIcon;

  const isSvgOrIcon =
    imageUrl.startsWith('data:image/svg+xml') ||
    imageUrl.startsWith('data:image/x-icon') ||
    /\.(svg|ico)(\?.*)?$/i.test(imageUrl);

  const processFile = (file: File) => {
    const validExt = /\.(svg|png|jpe?g|webp|gif|ico)$/i.test(file.name);
    if (!file.type.startsWith('image/') && !validExt) {
      setError('Please upload an icon or image file (SVG, PNG, JPG, WebP, or ICO).');
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError('File size must be under 2 MB.');
      return;
    }
    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedName(file.name);
        onChange({ icon: '', imageUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleClear = () => {
    setUploadedName('');
    setError('');
    onChange({ icon: '', imageUrl: '' });
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-700">{label}</span>
        {hasVisual && (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-rose-600 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            <span>Remove</span>
          </button>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.svg,.ico"
        onChange={handleFileChange}
        className="hidden"
        aria-label={`Upload ${label}`}
      />

      {!hasVisual ? (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`w-full rounded-xl border-2 border-dashed p-5 flex flex-col items-center justify-center text-center transition-colors cursor-pointer ${
            dragOver
              ? 'border-orange-500 bg-orange-50/70'
              : 'border-slate-200 bg-slate-50/60 hover:border-orange-400 hover:bg-orange-50/30'
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-orange-600 flex items-center justify-center mb-2">
            <Upload className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold text-slate-800">
            Click or drag to upload Icon / Image
          </span>
          <span className="text-[11px] text-slate-500 mt-0.5">
            Supports SVG, PNG, JPG, WebP, ICO (max 2 MB)
          </span>
        </button>
      ) : (
        <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/70">
          <div className="w-14 h-14 rounded-xl border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0">
            {hasImage ? (
              <img
                src={resolveAssetUrl(imageUrl)}
                alt="Uploaded icon or image preview"
                className={
                  isSvgOrIcon
                    ? 'w-full h-full object-contain p-1.5'
                    : 'w-full h-full object-cover'
                }
              />
            ) : (
              <div className="w-full h-full bg-orange-50 text-orange-600 flex items-center justify-center">
                <CategoryIcon name={icon} className="w-6 h-6" />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-slate-900 truncate">
              {uploadedName || (hasImage ? 'Uploaded Icon / Image' : 'Current Icon')}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Displayed across Admin CMS & User Side
            </p>
            <div className="flex items-center gap-2 mt-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
              >
                <Upload className="w-3 h-3 text-orange-600" />
                <span>Replace</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <input
        type="text"
        value={imageUrl.startsWith('data:') ? '' : imageUrl}
        onChange={(e) => {
          setError('');
          setUploadedName('');
          onChange({ icon: '', imageUrl: e.target.value });
        }}
        placeholder="Or paste icon / image URL..."
        aria-label="Icon or image URL"
        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
      />

      {error && <p className="text-[11px] text-rose-600 font-medium">{error}</p>}
    </div>
  );
};
