import React from 'react';
import {
  CalendarHeart,
  Clock,
  Compass,
  FileEdit,
  Globe,
  Grid2x2,
  Image as ImageIcon,
  Layers,
  Package,
  Store,
  Tag,
} from 'lucide-react';
import {
  PublishingStatus,
  SectionTemplateType,
} from '../../context/HomepageBuilderPrototypeContext';

export const SectionTypeIcon: React.FC<{
  type: SectionTemplateType;
  className?: string;
}> = ({ type, className = 'w-4 h-4' }) => {
  switch (type) {
    case 'banner_section':
      return <ImageIcon className={className} />;
    case 'category_section':
      return <Grid2x2 className={className} />;
    case 'shop_collection':
      return <Store className={className} />;
    case 'product_collection':
      return <Package className={className} />;
    case 'deal_collection':
      return <Tag className={className} />;
    case 'event_collection':
      return <CalendarHeart className={className} />;
    case 'nearby_collection':
      return <Compass className={className} />;
    case 'custom_collection':
      return <Layers className={className} />;
    default:
      return <Layers className={className} />;
  }
};

export const SectionTypeBadge: React.FC<{ type: SectionTemplateType }> = ({ type }) => {
  const styles: Record<SectionTemplateType, { label: string; cls: string }> = {
    banner_section: { label: 'Banner Section', cls: 'bg-orange-50 text-orange-700 border-orange-200' },
    category_section: { label: 'Category Section', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
    shop_collection: { label: 'Shop Collection', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
    product_collection: { label: 'Product Collection', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
    deal_collection: { label: 'Deal Collection', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
    event_collection: { label: 'Event Collection', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
    nearby_collection: { label: 'Nearby Collection', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    custom_collection: { label: 'Custom Collection', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  };
  const cfg = styles[type];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap ${cfg.cls}`}
    >
      <SectionTypeIcon type={type} className="w-3 h-3" />
      <span>{cfg.label}</span>
    </span>
  );
};

export const PublishingStatusBadge: React.FC<{
  status: PublishingStatus;
  startDate?: string;
  endDate?: string;
}> = ({ status, startDate, endDate }) => {
  if (status === 'published') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[11px] font-semibold whitespace-nowrap">
        <Globe className="w-3 h-3" />
        <span>Published</span>
      </span>
    );
  }
  if (status === 'scheduled') {
    return (
      <span
        title={startDate || endDate ? `${startDate || '—'} → ${endDate || '—'}` : 'Scheduled'}
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 text-[11px] font-semibold whitespace-nowrap"
      >
        <Clock className="w-3 h-3" />
        <span>Scheduled</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-semibold whitespace-nowrap">
      <FileEdit className="w-3 h-3" />
      <span>Draft</span>
    </span>
  );
};
