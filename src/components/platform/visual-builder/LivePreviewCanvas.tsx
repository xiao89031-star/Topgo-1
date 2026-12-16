import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Coins,
  Compass,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Globe,
  GripVertical,
  Heart,
  Home,
  LayoutGrid,
  MapPin,
  Play,
  Plus,
  Search,
  Settings2,
  Sparkles,
  Star,
  Tag,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import { useLoyaltyPrototype } from '../../../context/LoyaltyPrototypeContext';
import { useVisualHomepageBuilder } from '../../../context/VisualHomepageBuilderContext';
import { IMG } from '../../../data/seed';
import {
  BuilderBgTone,
  BuilderComponentType,
  BuilderImageRatio,
  BuilderRadius,
  BuilderSpacing,
  BuilderViewport,
  GeneralHomepageSettings,
  ResolvedBuilderItem,
  VisualHomepageComponent,
} from '../../../types/visualHomepageBuilder';
import { CategoryVisual, SafeImage } from '../../shared/TopGoBrand';
import { BuilderCatalogIcon } from './BuilderIconHelper';

const VIEWPORT_WIDTH: Record<BuilderViewport, string> = {
  mobile: 'w-[375px]',
  tablet: 'w-[600px]',
  desktop: 'w-[780px]',
};

const GENERAL_BG_MAP: Record<GeneralHomepageSettings['backgroundTone'], string> = {
  slate_50: 'bg-slate-50',
  white: 'bg-white',
  warm_ivory: 'bg-amber-50/40',
  emerald_mist: 'bg-emerald-50/45',
};

const COMP_BG_MAP: Record<BuilderBgTone, string> = {
  white: 'bg-white',
  soft_gray: 'bg-slate-100/75',
  warm_cream: 'bg-amber-50/60',
  emerald_tint: 'bg-emerald-50/65',
  orange_tint: 'bg-orange-50/60',
};

const COMP_SPACING_MAP: Record<BuilderSpacing, string> = {
  compact: 'py-2 px-3',
  comfortable: 'py-3 px-3.5',
  spacious: 'py-4 px-4',
};

const COMP_RADIUS_MAP: Record<BuilderRadius, string> = {
  sm: 'rounded-lg',
  md: 'rounded-xl',
  lg: 'rounded-2xl',
  xl: 'rounded-3xl',
};

const COMP_RATIO_MAP: Record<BuilderImageRatio, string> = {
  '16:9': 'aspect-video',
  '4:3': 'aspect-[4/3]',
  '1:1': 'aspect-square',
  '3:4': 'aspect-[3/4]',
};

interface RenderPreviewComponentProps {
  comp: VisualHomepageComponent;
  items: ResolvedBuilderItem[];
  generalSettings: GeneralHomepageSettings;
  userPoints: number;
  streakDays: number;
  checkedInToday: boolean;
}

export const PreviewComponentRenderer: React.FC<RenderPreviewComponentProps> = ({
  comp,
  items,
  generalSettings,
  userPoints,
  streakDays,
  checkedInToday,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const { content, style } = comp;

  const radiusCls = COMP_RADIUS_MAP[style.borderRadius] || 'rounded-2xl';
  const ratioCls = COMP_RATIO_MAP[style.imageRatio] || 'aspect-[4/3]';
  const spacingCls = COMP_SPACING_MAP[style.sectionSpacing] || 'py-3 px-3.5';
  const bgCls = COMP_BG_MAP[style.backgroundTone] || 'bg-white';

  const cardSurfaceCls =
    style.cardStyle === 'hairline'
      ? 'bg-white border border-slate-200'
      : style.cardStyle === 'tinted'
      ? 'bg-slate-50 border border-slate-200/80'
      : style.cardStyle === 'overlay'
      ? 'bg-slate-900 text-white border border-slate-800'
      : 'bg-white border border-slate-200/90 shadow-xs';

  // 1. TopGo Header
  if (comp.type === 'topgo_header') {
    const langCode = generalSettings.defaultLanguage.toUpperCase();
    return (
      <div className="bg-white border-b border-slate-200 px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <svg
            width="28"
            height="28"
            viewBox="0 0 36 36"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="36" height="36" rx="10" fill="#16A34A" />
            <path
              d="M18 7.5C13.3056 7.5 9.5 11.3056 9.5 16C9.5 21.8 18 28.5 18 28.5C18 28.5 26.5 21.8 26.5 16C26.5 11.3056 22.6944 7.5 18 7.5Z"
              fill="white"
            />
            <path
              d="M15.2 15.6L18 12.2L21.5 16.5H18.8V19.6H17.2V16.5H14.5L15.2 15.6Z"
              fill="#16A34A"
            />
          </svg>
          <span className="font-display font-extrabold text-base tracking-tight text-slate-900">
            Top<span className="text-green-600">Go</span>
          </span>
          {content.showLocationSelector !== false && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-[11px] font-semibold text-slate-700 truncate">
              <MapPin className="w-3 h-3 text-green-600 shrink-0" />
              <span className="truncate">{generalSettings.defaultLocation}</span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {content.showLanguageSelector !== false && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-slate-200 bg-white text-[11px] font-semibold text-slate-700">
              <Globe className="w-3 h-3 text-slate-500" />
              <span>{langCode}</span>
            </span>
          )}
          {content.showNotificationIcon !== false && (
            <span className="relative w-8 h-8 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-700">
              <Bell className="w-4 h-4" />
              {(content.notificationCount ?? 2) > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-orange-500 text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {content.notificationCount ?? 2}
                </span>
              )}
            </span>
          )}
        </div>
      </div>
    );
  }

  // 2. Search & Ask AI Bar
  if (comp.type === 'search_ask_ai') {
    return (
      <div className={`${spacingCls} bg-transparent space-y-2`}>
        <div className="flex items-center gap-2">
          <div className="flex-1 h-10 px-3 rounded-2xl bg-white border border-slate-200 flex items-center gap-2 text-xs text-slate-400">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="truncate">
              {content.searchPlaceholder || 'Search shops, products, services...'}
            </span>
          </div>
          {content.showAskAiButton !== false && (
            <span className="h-10 px-3 rounded-2xl bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>Ask AI</span>
            </span>
          )}
        </div>
        <div className="flex items-center justify-between text-[11px] px-0.5">
          <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
            <MapPin className="w-3.5 h-3.5 text-green-600" />
            <span>{generalSettings.defaultLocation} · Radius 2 km</span>
          </span>
          {style.showViewAll && (
            <span className="font-semibold text-green-700">
              {content.viewAllLabel || 'Map View'}
            </span>
          )}
        </div>
      </div>
    );
  }

  // 3. Points Summary
  if (comp.type === 'points_summary') {
    const isLight = style.preset === 'preset_b';
    return (
      <div className={`${spacingCls}`}>
        <div
          className={`${radiusCls} px-3.5 py-2.5 flex items-center justify-between gap-2 ${
            isLight
              ? 'bg-white border border-emerald-200 text-slate-900 shadow-xs'
              : 'bg-gradient-to-r from-emerald-700 to-green-700 text-white shadow-xs'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                isLight ? 'bg-emerald-50 text-emerald-700' : 'bg-white/15 text-amber-300'
              }`}
            >
              <Coins className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="font-display font-extrabold text-xs tabular-nums truncate">
                {userPoints.toLocaleString()} TopGo Points
              </p>
              {content.showPointsStreak !== false && (
                <p
                  className={`text-[10px] truncate tabular-nums ${
                    isLight ? 'text-slate-500' : 'text-emerald-100'
                  }`}
                >
                  {streakDays}-day streak · {checkedInToday ? 'Checked in today' : '+5 pts ready'}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {content.showCheckInButton !== false && (
              <span
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 ${
                  isLight ? 'bg-green-600 text-white' : 'bg-white text-emerald-800'
                }`}
              >
                <CalendarCheck className="w-3 h-3" />
                <span>Check In</span>
              </span>
            )}
            {content.showRewardsButton !== false && (
              <span
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold ${
                  isLight
                    ? 'bg-slate-100 text-slate-700'
                    : 'bg-white/15 border border-white/25 text-white'
                }`}
              >
                Rewards
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 4. Promotional Banner / Custom Promotion Banner
  if (comp.type === 'promotional_banner' || comp.type === 'custom_promotion_banner') {
    const slides =
      comp.type === 'promotional_banner' && content.slides && content.slides.length > 0
        ? content.slides
        : [
            {
              id: 'single',
              image: content.bannerImage || IMG.bannerDining,
              title: content.bannerTitle || content.sectionName,
              subtitle: content.bannerSubtitle || content.subtitle,
              buttonText: content.buttonText || 'Explore',
              clickDestination: content.clickDestination || 'Promotions',
            },
          ];
    const current = slides[slideIdx % slides.length];
    const isCompactStrip = style.preset === 'preset_b';

    if (isCompactStrip && comp.type === 'custom_promotion_banner') {
      return (
        <div className={`${spacingCls}`}>
          <div className={`${radiusCls} bg-white border border-slate-200 p-3 flex items-center gap-3`}>
            <div className="flex-1 min-w-0 space-y-1">
              <p className="font-display font-bold text-xs text-slate-900 line-clamp-1">
                {current.title}
              </p>
              <p className="text-[11px] text-slate-500 line-clamp-2">{current.subtitle}</p>
              {current.buttonText && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-green-600 text-white text-[10px] font-bold">
                  {current.buttonText} →
                </span>
              )}
            </div>
            <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0">
              <SafeImage src={current.image} alt={current.title} className="w-full h-full object-cover" />
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className={`${spacingCls}`}>
        <div
          className={`relative ${radiusCls} overflow-hidden bg-slate-900 ${
            isCompactStrip ? 'h-32' : ratioCls
          } shadow-sm`}
        >
          <SafeImage
            src={current.image}
            alt={current.title}
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
          <div className="absolute inset-x-3.5 bottom-3 text-white space-y-1">
            <h3 className="font-display font-extrabold text-sm leading-tight line-clamp-1">
              {current.title}
            </h3>
            {current.subtitle && (
              <p className="text-[11px] text-white/85 line-clamp-2 leading-snug">
                {current.subtitle}
              </p>
            )}
            {current.buttonText && (
              <span className="mt-1 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-green-600 text-white text-[11px] font-bold">
                <span>{current.buttonText}</span>
                <ChevronRight className="w-3 h-3" />
              </span>
            )}
          </div>

          {slides.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length);
                }}
                aria-label="Previous slide"
                className="absolute left-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black/40 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSlideIdx((prev) => (prev + 1) % slides.length);
                }}
                aria-label="Next slide"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black/40 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <div className="absolute top-2.5 right-3 flex items-center gap-1">
                {slides.map((s, idx) => (
                  <span
                    key={s.id}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === slideIdx % slides.length ? 'w-4 bg-white' : 'w-1.5 bg-white/50'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // 5. Image Block
  if (comp.type === 'image_block') {
    return (
      <div className={`${spacingCls}`}>
        <div className={`${radiusCls} overflow-hidden border border-slate-200 bg-slate-100 ${ratioCls}`}>
          <SafeImage
            src={content.bannerImage || IMG.malis}
            alt={content.imageAlt || content.sectionName}
            className="w-full h-full object-cover"
          />
        </div>
      </div>
    );
  }

  // 6. Text Block
  if (comp.type === 'text_block') {
    const isCard = style.preset === 'preset_b';
    return (
      <div className={`${spacingCls}`}>
        <div
          className={`${isCard ? `${radiusCls} p-3.5 bg-emerald-50 border border-emerald-200` : ''} ${
            style.titleAlignment === 'center' ? 'text-center' : 'text-left'
          }`}
        >
          <h3 className="font-display font-bold text-sm text-slate-900">{content.sectionName}</h3>
          {content.subtitle && (
            <p className="text-[11px] font-medium text-green-700 mt-0.5">{content.subtitle}</p>
          )}
          {content.bodyText && (
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{content.bodyText}</p>
          )}
        </div>
      </div>
    );
  }

  // 7. Button Block
  if (comp.type === 'button_block') {
    const isOutline = style.preset === 'preset_b';
    return (
      <div className={`${spacingCls} ${style.titleAlignment === 'center' ? 'text-center' : ''}`}>
        <span
          className={`w-full py-2.5 px-4 ${radiusCls} text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
            isOutline
              ? 'border border-green-600 text-green-700 bg-white'
              : 'bg-green-600 text-white shadow-xs'
          }`}
        >
          <span>{content.buttonText || 'Explore Now'}</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </span>
      </div>
    );
  }

  // 8. Divider Block
  if (comp.type === 'divider_block') {
    return (
      <div className="px-4 py-2.5 flex items-center gap-3">
        <div className="h-px bg-slate-200 flex-1" />
        {style.preset === 'preset_b' && content.dividerLabel && (
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
            {content.dividerLabel}
          </span>
        )}
        <div className="h-px bg-slate-200 flex-1" />
      </div>
    );
  }

  // 9. Spacer Block
  if (comp.type === 'spacer_block') {
    return (
      <div
        style={{ height: `${content.spacerHeightPx ?? 16}px` }}
        className="w-full flex items-center justify-center"
      >
        <span className="text-[9px] text-slate-300 font-mono">
          {content.spacerHeightPx ?? 16}px spacer
        </span>
      </div>
    );
  }

  // 10. Bottom Navigation
  if (comp.type === 'bottom_navigation') {
    const active = content.activeNavTab || 'home';
    const tabs = [
      { id: 'home', label: 'Home', icon: <Home className="w-4 h-4" /> },
      { id: 'nearby', label: 'Nearby', icon: <Compass className="w-4 h-4" /> },
      { id: 'feed', label: 'Feed', icon: <Users className="w-4 h-4" /> },
      { id: 'best_deal', label: 'Best Deal', icon: <Tag className="w-4 h-4" /> },
      { id: 'profile', label: 'Profile', icon: <User className="w-4 h-4" /> },
    ] as const;

    return (
      <div className="bg-white border-t border-slate-200 px-2 py-1.5 grid grid-cols-5">
        {tabs.map((tab) => {
          const isAct = tab.id === active;
          return (
            <div
              key={tab.id}
              className={`flex flex-col items-center justify-center py-1 gap-0.5 ${
                isAct ? 'text-green-600' : 'text-slate-500'
              }`}
            >
              {tab.icon}
              <span className="text-[10px] font-semibold">{tab.label}</span>
            </div>
          );
        })}
      </div>
    );
  }

  // Section Header helper for remaining blocks
  const SectionHeader = (
    <div
      className={`flex items-end justify-between gap-2 mb-2.5 ${
        style.titleAlignment === 'center' ? 'flex-col items-center text-center' : ''
      }`}
    >
      <div className="min-w-0">
        <h3 className="font-display font-bold text-slate-900 text-sm truncate flex items-center gap-1.5">
          {comp.type === 'top_rated_shops' && <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />}
          {comp.type === 'popular_shops' && <Tag className="w-3.5 h-3.5 text-orange-500 shrink-0" />}
          <span>{content.sectionName}</span>
        </h3>
        {content.subtitle && style.preset !== 'preset_c' && (
          <p className="text-[11px] text-slate-500 truncate mt-0.5">{content.subtitle}</p>
        )}
      </div>
      {style.showViewAll && (
        <span className="text-[11px] font-semibold text-green-700 shrink-0">
          {content.viewAllLabel || 'View all'}
        </span>
      )}
    </div>
  );

  // 11. Main Categories
  if (comp.type === 'main_categories') {
    const isHorizontal = style.layoutStyle === 'horizontal_carousel' || style.preset === 'preset_b';
    const colsCls =
      style.itemsPerRow === 3
        ? 'grid-cols-3'
        : style.itemsPerRow === 2
        ? 'grid-cols-2'
        : 'grid-cols-4';

    return (
      <section className={`${spacingCls} ${bgCls}`}>
        {SectionHeader}
        <div
          className={
            isHorizontal
              ? 'flex gap-2 overflow-x-auto pb-1'
              : `grid ${colsCls} gap-2`
          }
        >
          {items.map((cat) => (
            <div
              key={cat.id}
              className={`${
                isHorizontal ? 'w-20 shrink-0' : ''
              } ${radiusCls} bg-white border border-slate-200/80 p-2 text-center shadow-2xs flex flex-col items-center gap-1.5`}
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-green-700 flex items-center justify-center">
                <CategoryVisual icon={cat.icon} imageUrl={cat.image} alt={cat.title} />
              </div>
              <span className="text-[11px] font-semibold text-slate-800 truncate w-full">
                {cat.title}
              </span>
            </div>
          ))}
        </div>
      </section>
    );
  }

  // 12. Quick Links & Navigation Grid
  if (comp.type === 'quick_links' || comp.type === 'navigation_grid') {
    const links = content.quickLinks ?? [];
    const colsCls =
      comp.type === 'navigation_grid' || style.columns === 2 ? 'grid-cols-2' : 'grid-cols-4';
    return (
      <section className={`${spacingCls} ${bgCls}`}>
        {SectionHeader}
        <div className={`grid ${colsCls} gap-2`}>
          {links.map((lk) => (
            <div
              key={lk.id}
              className={`${radiusCls} bg-white border border-slate-200 p-2.5 flex ${
                colsCls === 'grid-cols-2'
                  ? 'items-center gap-2.5 text-left'
                  : 'flex-col items-center text-center gap-1.5'
              }`}
            >
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-green-700 flex items-center justify-center shrink-0">
                <BuilderCatalogIcon name={lk.iconName} className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-slate-900 truncate">{lk.label}</p>
                {lk.subtitle && (
                  <p className="text-[10px] text-slate-500 truncate">{lk.subtitle}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  // 13. Standard Entity Collections (Shops, Products, Deals, Events, Community, Rewards, Membership)
  const renderCard = (item: ResolvedBuilderItem) => {
    if (item.kind === 'membership') {
      return (
        <div
          key={item.id}
          className={`${
            style.layoutStyle === 'horizontal_carousel' ? 'w-44 shrink-0' : ''
          } ${radiusCls} p-3 bg-gradient-to-br from-slate-900 to-slate-800 text-white space-y-1.5`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold">{item.title}</span>
            <span className="text-[10px] font-bold text-amber-300 tabular-nums">
              {item.priceLabel}
            </span>
          </div>
          <p className="text-[11px] text-slate-200 line-clamp-2">{item.subtitle}</p>
          <p className="text-[10px] text-emerald-300 font-semibold">{item.meta}</p>
        </div>
      );
    }

    if (style.layoutStyle === 'vertical_list') {
      return (
        <div
          key={item.id}
          className={`${radiusCls} ${cardSurfaceCls} p-2.5 flex items-center gap-3`}
        >
          <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 shrink-0 relative">
            <SafeImage
              src={item.image}
              alt={item.title}
              fallbackTitle={item.title}
              className="w-full h-full object-cover"
            />
            {item.isVideo && (
              <span className="absolute inset-0 bg-black/30 flex items-center justify-center">
                <Play className="w-4 h-4 text-white fill-white" />
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-center justify-between gap-2">
              <p className="font-display font-bold text-xs text-slate-900 truncate">
                {item.title}
              </p>
              {item.rating !== undefined && (
                <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-slate-800 tabular-nums shrink-0">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  {item.rating.toFixed(1)}
                </span>
              )}
              {item.badge && item.rating === undefined && (
                <span className="px-1.5 py-0.5 rounded bg-orange-50 text-orange-700 text-[10px] font-bold shrink-0">
                  {item.badge}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 truncate">{item.subtitle}</p>
            <div className="flex items-center justify-between text-[10px] text-slate-600 pt-0.5 tabular-nums">
              <span className="truncate">{item.meta}</span>
              {item.priceLabel && (
                <span className="font-bold text-emerald-700 shrink-0">{item.priceLabel}</span>
              )}
            </div>
          </div>
        </div>
      );
    }

    const isCarousel = style.layoutStyle === 'horizontal_carousel';
    return (
      <div
        key={item.id}
        className={`${
          isCarousel ? 'w-44 shrink-0 snap-start' : 'min-w-0'
        } ${radiusCls} ${cardSurfaceCls} overflow-hidden flex flex-col`}
      >
        <div className={`relative ${ratioCls} bg-slate-100 overflow-hidden`}>
          <SafeImage
            src={item.image}
            alt={item.title}
            fallbackTitle={item.title}
            className="w-full h-full object-cover"
          />
          {item.isVideo && (
            <span className="absolute inset-0 bg-black/25 flex items-center justify-center">
              <span className="w-8 h-8 rounded-full bg-white/90 text-slate-900 flex items-center justify-center">
                <Play className="w-3.5 h-3.5 fill-slate-900 ml-0.5" />
              </span>
            </span>
          )}
          {item.kind === 'shop' && (
            <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-white/95 flex items-center justify-center shadow-xs">
              <Heart className="w-3 h-3 text-rose-500" />
            </span>
          )}
          {item.isOpenNow !== undefined && (
            <span
              className={`absolute bottom-2 left-2 px-1.5 py-0.5 rounded text-[9px] font-bold ${
                item.isOpenNow ? 'bg-emerald-600 text-white' : 'bg-slate-800/85 text-white'
              }`}
            >
              {item.isOpenNow ? 'Open Now' : 'Closed'}
            </span>
          )}
          {item.badge && (
            <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-orange-500 text-white text-[9px] font-bold">
              {item.badge}
            </span>
          )}
        </div>

        <div className="p-2.5 flex-1 flex flex-col justify-between gap-1.5">
          <div>
            <div className="flex items-start justify-between gap-1">
              <p className="font-display font-bold text-xs text-slate-900 line-clamp-1">
                {item.title}
              </p>
              {item.rating !== undefined && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-slate-900 tabular-nums shrink-0">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  {item.rating.toFixed(1)}
                </span>
              )}
            </div>
            <p className="text-[10px] text-slate-500 truncate mt-0.5">{item.subtitle}</p>
          </div>

          <div className="flex items-center justify-between text-[10px] text-slate-600 pt-1 border-t border-slate-100 tabular-nums">
            <span className="truncate inline-flex items-center gap-1">
              {item.distanceLabel ? (
                <>
                  <MapPin className="w-2.5 h-2.5 text-green-600 shrink-0" />
                  {item.distanceLabel}
                </>
              ) : (
                item.meta
              )}
            </span>
            {item.priceLabel && (
              <span className="font-semibold text-slate-800 shrink-0">{item.priceLabel}</span>
            )}
          </div>
        </div>
      </div>
    );
  };

  const gridColsCls =
    style.columns === 1
      ? 'grid-cols-1'
      : style.columns === 3
      ? 'grid-cols-3'
      : style.columns === 4
      ? 'grid-cols-4'
      : 'grid-cols-2';

  return (
    <section className={`${spacingCls} ${bgCls}`}>
      {SectionHeader}

      {style.layoutStyle === 'banner_with_cards' && content.bannerImage && (
        <div className={`mb-2.5 relative ${radiusCls} overflow-hidden h-24 bg-slate-900`}>
          <SafeImage
            src={content.bannerImage}
            alt={content.bannerTitle || content.sectionName}
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex flex-col justify-end p-2.5 text-white">
            <p className="text-xs font-bold leading-tight">
              {content.bannerTitle || content.sectionName}
            </p>
            {content.bannerSubtitle && (
              <p className="text-[10px] text-white/80 truncate">{content.bannerSubtitle}</p>
            )}
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-[11px] text-slate-500">
          No active items match this configuration. Adjust items in Component Settings → Content.
        </div>
      ) : style.layoutStyle === 'horizontal_carousel' ? (
        <div className="flex gap-2.5 overflow-x-auto pb-1 snap-x">{items.map(renderCard)}</div>
      ) : style.layoutStyle === 'vertical_list' ? (
        <div className="space-y-2">{items.map(renderCard)}</div>
      ) : (
        <div className={`grid ${gridColsCls} gap-2.5`}>{items.map(renderCard)}</div>
      )}
    </section>
  );
};

export const LivePreviewCanvas: React.FC<{
  draggingNewType: BuilderComponentType | null;
  onRequestDelete: (comp: VisualHomepageComponent) => void;
}> = ({ draggingNewType, onRequestDelete }) => {
  const {
    components,
    generalSettings,
    selectedComponentId,
    isPreviewMode,
    previewViewport,
    selectComponent,
    setPreviewMode,
    addComponent,
    duplicateComponent,
    toggleComponentVisibility,
    moveComponent,
    reorderBodyComponents,
    resolveComponentItems,
  } = useVisualHomepageBuilder();

  const { activeLoyaltyUser } = useLoyaltyPrototype();

  const [draggedExistingId, setDraggedExistingId] = useState<string | null>(null);
  const [dropSlotIndex, setDropSlotIndex] = useState<number | null>(null);

  const topComponents = components.filter((c) => c.lockedPosition === 'top');
  const bodyComponents = components.filter((c) => !c.lockedPosition);
  const bottomComponents = components.filter((c) => c.lockedPosition === 'bottom');

  const visibleInPreview = (comp: VisualHomepageComponent) => {
    if (isPreviewMode && comp.content.visibility === 'disabled') return false;
    if (comp.type === 'bottom_navigation' && !generalSettings.showBottomNavPreview) return false;
    return true;
  };

  const handleDropOnSlot = (e: React.DragEvent, bodyIndex: number) => {
    e.preventDefault();
    e.stopPropagation();
    const incomingType = e.dataTransfer.getData('application/topgo-component-type') as
      | BuilderComponentType
      | '';
    const existingId = e.dataTransfer.getData('application/topgo-existing-id');

    if (incomingType) {
      addComponent(incomingType, bodyIndex);
    } else if (existingId) {
      reorderBodyComponents(existingId, bodyIndex);
    }

    setDraggedExistingId(null);
    setDropSlotIndex(null);
  };

  const isDraggingAnything = Boolean(draggingNewType || draggedExistingId);

  const renderInteractiveWrapper = (
    comp: VisualHomepageComponent,
    bodyIndex: number | null
  ) => {
    if (!visibleInPreview(comp)) return null;

    const isSelected = !isPreviewMode && selectedComponentId === comp.id;
    const isDisabled = comp.content.visibility === 'disabled';
    const items = resolveComponentItems(comp);
    const canMoveUp = bodyIndex !== null && bodyIndex > 0;
    const canMoveDown = bodyIndex !== null && bodyIndex < bodyComponents.length - 1;

    return (
      <div
        key={comp.id}
        draggable={!isPreviewMode && !comp.lockedPosition}
        onDragStart={(e) => {
          if (comp.lockedPosition) return;
          e.dataTransfer.setData('application/topgo-existing-id', comp.id);
          e.dataTransfer.effectAllowed = 'move';
          setDraggedExistingId(comp.id);
        }}
        onDragEnd={() => {
          setDraggedExistingId(null);
          setDropSlotIndex(null);
        }}
        onClick={(e) => {
          if (isPreviewMode) return;
          e.stopPropagation();
          selectComponent(comp.id);
        }}
        className={`relative group transition-all ${
          isPreviewMode
            ? ''
            : isSelected
            ? 'ring-2 ring-orange-500 ring-inset z-10'
            : 'hover:ring-1 hover:ring-orange-300 hover:ring-inset cursor-pointer'
        }`}
      >
        {/* Dimmed overlay for hidden components in Edit mode */}
        <div className={isDisabled && !isPreviewMode ? 'opacity-40 grayscale-[35%]' : ''}>
          <PreviewComponentRenderer
            comp={comp}
            items={items}
            generalSettings={generalSettings}
            userPoints={activeLoyaltyUser.availablePoints}
            streakDays={activeLoyaltyUser.consecutiveDays}
            checkedInToday={activeLoyaltyUser.checkedInToday}
          />
        </div>

        {/* Hidden indicator in Edit mode */}
        {!isPreviewMode && isDisabled && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="px-2.5 py-1 rounded-full bg-slate-900/80 text-white text-[10px] font-bold tracking-wide flex items-center gap-1">
              <EyeOff className="w-3 h-3" />
              Hidden on User App
            </span>
          </div>
        )}

        {/* Left component label badge when selected (like screenshot 1) */}
        {!isPreviewMode && isSelected && (
          <div className="hidden sm:flex items-center gap-1 absolute -left-2 top-2 -translate-x-full px-2 py-1 rounded-l-lg bg-orange-500 text-white text-[10px] font-bold shadow-sm whitespace-nowrap">
            {!comp.lockedPosition && <GripVertical className="w-3 h-3 opacity-80" />}
            <span>{comp.content.sectionName}</span>
          </div>
        )}

        {/* Right floating vertical Component Toolbar when selected (Edit, Duplicate, Hide/Show, Move Up, Move Down, Delete) */}
        {!isPreviewMode && isSelected && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute right-1.5 top-1.5 flex items-center gap-0.5 bg-slate-900/95 text-white rounded-lg p-1 shadow-lg z-20"
          >
            <button
              type="button"
              onClick={() => selectComponent(comp.id)}
              title="Edit settings"
              aria-label={`Edit ${comp.content.sectionName}`}
              className="p-1 rounded hover:bg-white/15 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
            {!comp.lockedPosition && (
              <button
                type="button"
                onClick={() => duplicateComponent(comp.id)}
                title="Duplicate"
                aria-label={`Duplicate ${comp.content.sectionName}`}
                className="p-1 rounded hover:bg-white/15 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => toggleComponentVisibility(comp.id)}
              title={isDisabled ? 'Show component' : 'Hide component'}
              aria-label={
                isDisabled
                  ? `Show ${comp.content.sectionName}`
                  : `Hide ${comp.content.sectionName}`
              }
              className="p-1 rounded hover:bg-white/15 cursor-pointer"
            >
              {isDisabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            </button>
            {!comp.lockedPosition && (
              <>
                <button
                  type="button"
                  disabled={!canMoveUp}
                  onClick={() => moveComponent(comp.id, 'up')}
                  title="Move Up"
                  aria-label={`Move ${comp.content.sectionName} up`}
                  className="p-1 rounded hover:bg-white/15 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!canMoveDown}
                  onClick={() => moveComponent(comp.id, 'down')}
                  title="Move Down"
                  aria-label={`Move ${comp.content.sectionName} down`}
                  className="p-1 rounded hover:bg-white/15 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onRequestDelete(comp)}
                  title="Delete"
                  aria-label={`Delete ${comp.content.sectionName}`}
                  className="p-1 rounded hover:bg-rose-600 text-rose-300 hover:text-white cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderDropSlot = (index: number) => {
    if (isPreviewMode) return null;
    const isActive = dropSlotIndex === index;
    return (
      <div
        key={`drop_slot_${index}`}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDropSlotIndex(index);
        }}
        onDragLeave={() => {
          if (dropSlotIndex === index) setDropSlotIndex(null);
        }}
        onDrop={(e) => handleDropOnSlot(e, index)}
        className={`transition-all ${
          isActive
            ? 'h-9 my-1 mx-2 rounded-xl border-2 border-dashed border-orange-500 bg-orange-50 flex items-center justify-center text-[11px] font-bold text-orange-700'
            : isDraggingAnything
            ? 'h-3.5 mx-3 rounded bg-orange-100/70 border border-dashed border-orange-300'
            : 'h-0 overflow-hidden'
        }`}
      >
        {isActive && 'Drop component here'}
      </div>
    );
  };

  return (
    <main
      onClick={() => {
        if (!isPreviewMode) selectComponent(null);
      }}
      className="flex-1 min-w-0 bg-slate-100/90 overflow-y-auto flex flex-col items-center py-5 px-6 relative"
    >
      {/* Canvas Helper Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="mb-3 flex flex-wrap items-center justify-center gap-2"
      >
        {isPreviewMode ? (
          <div className="px-3.5 py-1.5 rounded-full bg-slate-900 text-white text-xs font-semibold flex items-center gap-3 shadow-sm">
            <span className="inline-flex items-center gap-1.5 text-emerald-300">
              <Eye className="w-3.5 h-3.5" />
              Pure User App Preview
            </span>
            <button
              type="button"
              onClick={() => setPreviewMode(false)}
              className="px-2.5 py-0.5 rounded-full bg-white text-slate-900 text-[11px] font-bold hover:bg-slate-100 cursor-pointer"
            >
              Return to Edit Mode
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => selectComponent(null)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                selectedComponentId === null
                  ? 'bg-orange-500 border-orange-500 text-white shadow-xs'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>General Homepage Settings</span>
            </button>
            <span className="text-[11px] text-slate-500 hidden sm:inline">
              Click any block on the screen to customize Content & Style
            </span>
          </div>
        )}
      </div>

      {/* Realistic Mobile / Responsive Device Frame */}
      <div
        onClick={(e) => e.stopPropagation()}
        onDragOver={(e) => {
          e.preventDefault();
        }}
        onDrop={(e) => {
          if (isPreviewMode) return;
          handleDropOnSlot(e, bodyComponents.length);
        }}
        className={`${VIEWPORT_WIDTH[previewViewport]} max-w-full transition-all duration-200 rounded-[2.25rem] border-[7px] border-slate-900 bg-white shadow-2xl overflow-hidden flex flex-col`}
      >
        {/* Device Status Bar */}
        <div className="bg-white px-5 pt-2 pb-1 flex items-center justify-between text-[10px] font-bold text-slate-800 border-b border-slate-100 shrink-0">
          <span>9:41 AM</span>
          <span className="w-16 h-3.5 rounded-full bg-slate-900/90 inline-block" />
          <span className="tabular-nums">5G · 100%</span>
        </div>

        {/* Locked Top Chrome (TopGo Header) */}
        <div className="shrink-0">
          {topComponents.map((comp) => renderInteractiveWrapper(comp, null))}
        </div>

        {/* Scrollable Homepage Body */}
        <div
          className={`flex-1 max-h-[640px] overflow-y-auto ${
            GENERAL_BG_MAP[generalSettings.backgroundTone]
          }`}
        >
          {bodyComponents.length === 0 ? (
            <div className="m-4 p-8 rounded-2xl border-2 border-dashed border-slate-300 bg-white text-center space-y-2">
              <LayoutGrid className="w-7 h-7 text-slate-300 mx-auto" />
              <p className="text-xs font-bold text-slate-800">Empty Homepage Canvas</p>
              <p className="text-[11px] text-slate-500">
                Drag a component from the left Component Library or click + Add.
              </p>
            </div>
          ) : (
            <div>
              {renderDropSlot(0)}
              {bodyComponents.map((comp, idx) => (
                <React.Fragment key={comp.id}>
                  {renderInteractiveWrapper(comp, idx)}
                  {renderDropSlot(idx + 1)}
                </React.Fragment>
              ))}
            </div>
          )}

          {/* Bottom Add Drop Zone in Edit mode */}
          {!isPreviewMode && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDropSlotIndex(bodyComponents.length);
              }}
              onDrop={(e) => handleDropOnSlot(e, bodyComponents.length)}
              className="m-3 p-3 rounded-xl border border-dashed border-slate-300 bg-white/80 text-center text-[11px] text-slate-500 flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5 text-orange-500" />
              <span>Drag & drop component here to append</span>
            </div>
          )}
        </div>

        {/* Locked Bottom Navigation */}
        <div className="shrink-0">
          {bottomComponents.map((comp) => renderInteractiveWrapper(comp, null))}
        </div>
      </div>
    </main>
  );
};
