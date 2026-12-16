import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  MapPin,
  Search,
  Smartphone,
  Star,
} from 'lucide-react';
import { useHomepageBuilderPrototype } from '../../context/HomepageBuilderPrototypeContext';
import { CategoryVisual, SafeImage } from '../shared/TopGoBrand';
import { PublishingStatusBadge, SectionTypeBadge } from './HomepageSectionIcons';

export const HomepageMobilePreview: React.FC<{
  onBackToBuilder: () => void;
}> = ({ onBackToBuilder }) => {
  const { sections, resolveSectionForPreview, startEditSection } = useHomepageBuilderPrototype();
  const [previewDate, setPreviewDate] = useState('2026-12-09');
  const [selectedCity] = useState('Phnom Penh');

  const orderedSections = useMemo(
    () => [...sections].sort((a, b) => a.displayOrder - b.displayOrder),
    [sections]
  );

  const inspectedSections = useMemo(
    () =>
      orderedSections.map((sec) => ({
        section: sec,
        resolution: resolveSectionForPreview(sec, previewDate),
      })),
    [orderedSections, resolveSectionForPreview, previewDate]
  );

  const visibleSections = inspectedSections.filter((x) => x.resolution.visible);
  const hiddenSections = inspectedSections.filter((x) => !x.resolution.visible);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToBuilder}
            className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
            aria-label="Back to Homepage Builder"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="font-display font-bold text-slate-900 text-xl">
              User App Homepage Preview
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Live simulation reflecting Draft, Published, Scheduled, Disabled, and empty-content rules without requiring publish.
            </p>
          </div>
        </div>

        {/* Simulation Date Control */}
        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2 self-start">
          <Calendar className="w-3.5 h-3.5 text-orange-600" />
          <label className="text-xs font-medium text-slate-700 flex items-center gap-2">
            <span>Simulated Date:</span>
            <input
              type="date"
              value={previewDate}
              onChange={(e) => setPreviewDate(e.target.value)}
              aria-label="Simulated preview date"
              className="border border-slate-200 rounded-md px-2 py-1 text-xs font-mono"
            />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Mobile Viewport Frame */}
        <div className="lg:col-span-7 flex justify-center">
          <div className="w-full max-w-[390px] rounded-[34px] border-[6px] border-slate-900 bg-slate-50 shadow-2xl overflow-hidden">
            {/* Simulated TopGo Green Mobile Header */}
            <div className="bg-gradient-to-br from-[#1b6b33] via-[#1f7a38] to-[#278c43] text-white px-4 pt-4 pb-5 rounded-b-3xl space-y-3">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 font-semibold">
                  <MapPin className="w-3.5 h-3.5 text-green-200" />
                  <span>{selectedCity}</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-semibold">
                  Preview · {previewDate}
                </span>
              </div>

              <div className="bg-white rounded-full px-3.5 py-2 flex items-center gap-2 text-slate-400 text-xs shadow-sm">
                <Search className="w-3.5 h-3.5 text-slate-400" />
                <span>Search restaurants, coffee, deals...</span>
              </div>
            </div>

            {/* Rendered Modular Sections */}
            <div className="p-3.5 space-y-5 max-h-[680px] overflow-y-auto">
              {visibleSections.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
                  <Smartphone className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-xs font-bold text-slate-800">
                    No Visible Sections for {previewDate}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Enable and publish at least one section with valid content in Homepage Builder.
                  </p>
                </div>
              ) : (
                visibleSections.map(({ section, resolution }) => {
                  const items = resolution.items;
                  const gridColsClass =
                    section.itemsPerRow === 1
                      ? 'grid-cols-1'
                      : section.itemsPerRow === 3
                      ? 'grid-cols-3'
                      : section.itemsPerRow === 4
                      ? 'grid-cols-4'
                      : 'grid-cols-2';

                  return (
                    <section key={section.id} className="space-y-2.5">
                      {/* Optional Section Banner (Only rendered when bannerImage exists) */}
                      {section.bannerImage && (
                        <div className="rounded-2xl overflow-hidden h-24 relative bg-slate-200 shadow-xs">
                          <SafeImage
                            src={section.bannerImage}
                            alt={section.name}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent flex flex-col justify-end p-3 text-white">
                            <p className="font-display font-bold text-xs leading-tight">
                              {section.name}
                            </p>
                            {section.subtitle && (
                              <p className="text-[10px] text-white/85 line-clamp-1">
                                {section.subtitle}
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Standard Section Header */}
                      <div className="flex items-end justify-between gap-2 px-0.5">
                        <div className="min-w-0">
                          <h2 className="font-display font-bold text-slate-900 text-sm truncate">
                            {section.name}
                          </h2>
                          {section.subtitle && !section.bannerImage && (
                            <p className="text-[11px] text-slate-500 truncate">{section.subtitle}</p>
                          )}
                        </div>
                        {section.showViewAll && (
                          <span className="text-[11px] font-semibold text-green-700 whitespace-nowrap shrink-0">
                            View all →
                          </span>
                        )}
                      </div>

                      {/* Section Body by Layout & Type */}
                      {section.sectionType === 'banner_section' ? (
                        <div className="flex gap-2.5 overflow-x-auto pb-1">
                          {items.map((item) => (
                            <div
                              key={item.id}
                              className="min-w-[280px] flex-1 h-32 rounded-2xl overflow-hidden relative bg-slate-200 shrink-0 shadow-xs"
                            >
                              <SafeImage
                                src={item.image}
                                alt={item.title}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent p-3 flex flex-col justify-end text-white">
                                {item.badge && (
                                  <span className="inline-block self-start px-1.5 py-0.5 rounded bg-orange-500 text-[9px] font-bold mb-1">
                                    {item.badge}
                                  </span>
                                )}
                                <p className="font-display font-bold text-xs leading-tight">
                                  {item.title}
                                </p>
                                <p className="text-[10px] text-white/85 line-clamp-1">
                                  {item.subtitle}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : section.sectionType === 'category_section' ||
                        section.layoutStyle === 'category_grid' ? (
                        <div className={`grid ${gridColsClass} gap-2`}>
                          {items.map((item) => (
                            <div
                              key={item.id}
                              className="bg-white rounded-xl border border-slate-200/80 p-2 text-center shadow-2xs"
                            >
                              <div className="w-8 h-8 rounded-lg bg-green-50 text-green-700 mx-auto mb-1 flex items-center justify-center overflow-hidden">
                                <CategoryVisual
                                  icon={item.icon}
                                  imageUrl={item.image}
                                  alt={item.title}
                                  iconClassName="w-4 h-4"
                                />
                              </div>
                              <p className="text-[10px] font-semibold text-slate-800 truncate">
                                {item.title}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : section.layoutStyle === 'compact_list' ? (
                        <div className="space-y-2">
                          {items.map((item) => (
                            <div
                              key={item.id}
                              className="bg-white rounded-xl border border-slate-200/80 p-2.5 flex items-center gap-2.5 shadow-2xs"
                            >
                              <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                                <SafeImage
                                  src={item.image}
                                  alt={item.title}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-1">
                                  <p className="text-xs font-bold text-slate-900 truncate">
                                    {item.title}
                                  </p>
                                  {item.rating && (
                                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-green-700 shrink-0">
                                      <Star className="w-3 h-3 fill-green-600 text-green-600" />
                                      {item.rating.toFixed(1)}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[10px] text-slate-500 truncate">
                                  {item.subtitle}
                                </p>
                                <p className="text-[10px] text-slate-400 truncate mt-0.5">
                                  {item.priceLabel ? `${item.priceLabel} · ` : ''}
                                  {item.meta}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : section.layoutStyle === 'horizontal_carousel' ? (
                        <div className="flex gap-2.5 overflow-x-auto pb-1">
                          {items.map((item) => (
                            <div
                              key={item.id}
                              className="w-40 shrink-0 bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-2xs"
                            >
                              <div className="h-24 bg-slate-100 relative">
                                <SafeImage
                                  src={item.image}
                                  alt={item.title}
                                  className="w-full h-full object-cover"
                                />
                                {item.badge && (
                                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-slate-900/75 text-white text-[9px] font-semibold">
                                    {item.badge}
                                  </span>
                                )}
                              </div>
                              <div className="p-2.5 space-y-0.5">
                                <p className="text-xs font-bold text-slate-900 truncate">
                                  {item.title}
                                </p>
                                <p className="text-[10px] text-slate-500 truncate">
                                  {item.subtitle}
                                </p>
                                <div className="flex items-center justify-between pt-1 text-[10px]">
                                  <span className="font-semibold text-green-700 truncate">
                                    {item.priceLabel || item.meta}
                                  </span>
                                  {item.rating && (
                                    <span className="font-bold text-slate-700">
                                      ★ {item.rating.toFixed(1)}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className={`grid ${gridColsClass} gap-2.5`}>
                          {items.map((item) => (
                            <div
                              key={item.id}
                              className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-2xs"
                            >
                              <div className="h-24 bg-slate-100 relative">
                                <SafeImage
                                  src={item.image}
                                  alt={item.title}
                                  className="w-full h-full object-cover"
                                />
                                {item.badge && (
                                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-orange-500 text-white text-[9px] font-bold">
                                    {item.badge}
                                  </span>
                                )}
                              </div>
                              <div className="p-2.5 space-y-0.5">
                                <p className="text-xs font-bold text-slate-900 truncate">
                                  {item.title}
                                </p>
                                <p className="text-[10px] text-slate-500 truncate">
                                  {item.subtitle}
                                </p>
                                <div className="flex items-center justify-between pt-1 text-[10px]">
                                  <span className="font-semibold text-green-700 truncate">
                                    {item.priceLabel || item.meta}
                                  </span>
                                  {item.rating && (
                                    <span className="font-bold text-slate-700">
                                      ★ {item.rating.toFixed(1)}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right: Live Visibility & Business Rules Inspector */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Preview Rules Inspector
              </h2>
              <div className="flex items-center gap-2 text-[11px] font-semibold">
                <span className="text-emerald-700">{visibleSections.length} Visible</span>
                <span className="text-slate-300">·</span>
                <span className="text-slate-500">{hiddenSections.length} Hidden</span>
              </div>
            </div>
            <p className="text-xs text-slate-500">
              Disabled sections, Draft sections, out-of-schedule sections, and sections with zero valid Mock Data items are automatically omitted from User App preview.
            </p>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {inspectedSections.map(({ section, resolution }) => (
                <div
                  key={section.id}
                  className={`p-3 flex items-start justify-between gap-2 text-xs ${
                    resolution.visible ? 'bg-white' : 'bg-slate-50/80'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[11px] text-slate-400">
                        #{section.displayOrder}
                      </span>
                      <span className="font-bold text-slate-900 truncate">{section.name}</span>
                      <PublishingStatusBadge
                        status={section.publishingStatus}
                        startDate={section.startDate}
                        endDate={section.endDate}
                      />
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <SectionTypeBadge type={section.sectionType} />
                      {resolution.visible ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3 h-3" />
                          Showing {resolution.items.length} items
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                          <EyeOff className="w-3 h-3" />
                          {resolution.hiddenReason}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => startEditSection(section.id)}
                    className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 shrink-0 cursor-pointer"
                  >
                    Edit
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-orange-50 border border-orange-200 p-4 text-xs text-orange-900 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-orange-600" />
              <span>Test Scheduling Simulation</span>
            </p>
            <p className="text-orange-800 leading-relaxed">
              Change <strong>Simulated Date</strong> above to <span className="font-mono">2027-02-01</span> to see scheduled December sections hide automatically without modifying your configuration.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
