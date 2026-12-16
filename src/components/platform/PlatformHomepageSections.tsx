import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  Check,
  ChevronRight,
  Compass,
  Edit3,
  ExternalLink,
  Grid2x2,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  LayoutList,
  Link2,
  MapPin,
  Megaphone,
  Package,
  Plus,
  Search,
  Sliders,
  Smartphone,
  Sparkles,
  Star,
  Store,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { IMG } from '../../data/seed';
import { SafeImage, resolveAssetUrl } from '../shared/TopGoBrand';

// ============================================================================
// Types (Frontend-Only Prototype State)
// ============================================================================

export type LayoutStylePreset =
  | 'Horizontal Card Carousel'
  | '2-Column Grid'
  | 'Hero Banner + List';

export type MountedItemType = 'Product' | 'Campaign' | 'Module Link';

export interface CatalogMountCandidate {
  id: string;
  itemType: MountedItemType;
  title: string;
  subtitle: string;
  priceOrTag: string;
  meta: string;
  image?: string;
}

export interface MountedSectionItem {
  instanceId: string;
  catalogId: string;
  itemType: MountedItemType;
  title: string;
  subtitle: string;
  priceOrTag: string;
  meta: string;
  image?: string;
}

export interface HomepageBannerConfig {
  includeBanner: boolean;
  image: string;
  title: string;
  subtitle: string;
  clickAction: string;
}

export interface ModularCmsSection {
  id: string;
  name: string;
  sectionKey: string;
  origin: 'System' | 'Custom';
  layoutPreset: LayoutStylePreset;
  banner: HomepageBannerConfig;
  status: 'Active' | 'Hidden';
  mountedItems: MountedSectionItem[];
}

// ============================================================================
// Mock Catalog & Preset Data (Phnom Penh Local-Lifestyle)
// ============================================================================

const PRESET_BANNERS = [
  {
    id: 'pb_mekong',
    label: 'Mekong Riverside Dining',
    url: IMG.bannerDining,
    defaultTitle: 'Golden Hour on the Mekong',
    defaultSubtitle: 'Sunset riverfront tables & curated Khmer tasting sets',
  },
  {
    id: 'pb_coffee',
    label: 'BKK1 Specialty Coffee',
    url: IMG.roastery,
    defaultTitle: 'BKK1 Specialty Coffee Week',
    defaultSubtitle: 'Mondulkiri single-origin roasts & artisan pastries',
  },
  {
    id: 'pb_spa',
    label: 'Botanical Spa Sanctuary',
    url: IMG.spa,
    defaultTitle: 'Evening Botanical Spa Escapes',
    defaultSubtitle: 'Private Khmer herbal compress & aromatherapy rituals',
  },
  {
    id: 'pb_hotel',
    label: 'Skyline Luxury Stay',
    url: IMG.hotel,
    defaultTitle: 'Phnom Penh Skyline Weekend',
    defaultSubtitle: 'Boutique staycations, rooftop lounges & late check-out',
  },
];

const BANNER_CLICK_ACTIONS = [
  'Open Group Deals Hub',
  'Open Malis Restaurant (Riverside)',
  'Open Brown Coffee Roastery (BKK1)',
  'Open Bodia Spa Sanctuary',
  'Open Rosewood Sky Lounge',
  'Open Nearby Shops Map',
];

const CATALOG_PRODUCTS_DEALS: CatalogMountCandidate[] = [
  {
    id: 'cat_prod_1',
    itemType: 'Product',
    title: 'Riverside Tasting Menu - $25',
    subtitle: 'Malis Restaurant · Daun Penh',
    priceOrTag: '$25.00',
    meta: '4-course Khmer heritage dinner',
    image: IMG.malis,
  },
  {
    id: 'cat_prod_2',
    itemType: 'Product',
    title: 'Boutique Hotel Stay - 30% Off',
    subtitle: 'Rosewood Phnom Penh · Vattanac',
    priceOrTag: '$168 / night',
    meta: '30% Off weekend skyline suite',
    image: IMG.hotel,
  },
  {
    id: 'cat_prod_3',
    itemType: 'Product',
    title: 'Artisan Coffee Bundle',
    subtitle: 'Brown Coffee Roastery · BKK1',
    priceOrTag: '$12.50',
    meta: '2 iced lattes + almond croissant',
    image: IMG.roastery,
  },
  {
    id: 'cat_prod_4',
    itemType: 'Product',
    title: 'KTV VIP Night Package',
    subtitle: 'Bassac Lane Lounge · Chamkarmon',
    priceOrTag: '$58.00',
    meta: '3-hour private suite + platter',
    image: IMG.bannerDining,
  },
  {
    id: 'cat_prod_5',
    itemType: 'Product',
    title: '90-Min Khmer Herbal Compress',
    subtitle: 'Bodia Spa Sanctuary · BKK1',
    priceOrTag: '$42.00',
    meta: 'Organic lemongrass & steam',
    image: IMG.spa,
  },
  {
    id: 'cat_prod_6',
    itemType: 'Product',
    title: 'Mekong Night Food Tour',
    subtitle: 'Sisowath Quay · Riverside',
    priceOrTag: '$19.00',
    meta: 'Guided 5-stop tuk-tuk tasting',
    image: IMG.mall,
  },
];

const CATALOG_CAMPAIGNS: CatalogMountCandidate[] = [
  {
    id: 'cat_cmp_1',
    itemType: 'Campaign',
    title: 'Golden Hour 35% Off',
    subtitle: 'Daily 16:30 – 19:30 Riverside Promo',
    priceOrTag: '35% OFF',
    meta: '18 participating riverfront venues',
    image: IMG.bannerDining,
  },
  {
    id: 'cat_cmp_2',
    itemType: 'Campaign',
    title: 'Weekend Flash Sale',
    subtitle: 'Fri – Sun Instant ABA Pay Deals',
    priceOrTag: 'FLASH',
    meta: 'Limited stock vouchers',
    image: IMG.mall,
  },
  {
    id: 'cat_cmp_3',
    itemType: 'Campaign',
    title: 'New User Voucher Pack',
    subtitle: 'Welcome $15 Bundle Across Phnom Penh',
    priceOrTag: '$15 PACK',
    meta: 'Food, Coffee & Wellness eligible',
    image: IMG.roastery,
  },
  {
    id: 'cat_cmp_4',
    itemType: 'Campaign',
    title: 'BKK1 Morning Coffee Club',
    subtitle: 'Buy 1 Get 1 Before 10:00 AM',
    priceOrTag: 'BOGO',
    meta: 'Valid at 9 roastery branches',
    image: IMG.roastery,
  },
];

const CATALOG_MODULES: CatalogMountCandidate[] = [
  {
    id: 'cat_mod_1',
    itemType: 'Module Link',
    title: 'Main Categories',
    subtitle: 'Food · Coffee · Hotels · Spa · Tours · Malls',
    priceOrTag: 'Module',
    meta: '8 pinned homepage categories',
    image: IMG.mall,
  },
  {
    id: 'cat_mod_2',
    itemType: 'Module Link',
    title: 'Nearby Shops',
    subtitle: 'Distance-sorted Phnom Penh venues',
    priceOrTag: 'Module',
    meta: 'Auto radius 2.5 km',
    image: IMG.malis,
  },
  {
    id: 'cat_mod_3',
    itemType: 'Module Link',
    title: 'Group Deals',
    subtitle: 'Active group-buy & coupon directory',
    priceOrTag: 'Module',
    meta: '12 live deals today',
    image: IMG.bannerDining,
  },
  {
    id: 'cat_mod_4',
    itemType: 'Module Link',
    title: 'Spa & Wellness Collection',
    subtitle: 'Top-rated sanctuaries in BKK1 & Daun Penh',
    priceOrTag: 'Category',
    meta: '14 verified spas',
    image: IMG.spa,
  },
  {
    id: 'cat_mod_5',
    itemType: 'Module Link',
    title: 'Phnom Penh Heritage Tours',
    subtitle: 'Curated river & cultural walks',
    priceOrTag: 'Collection',
    meta: '9 guided experiences',
    image: IMG.hotel,
  },
];

const ALL_CATALOG_CANDIDATES: CatalogMountCandidate[] = [
  ...CATALOG_PRODUCTS_DEALS,
  ...CATALOG_CAMPAIGNS,
  ...CATALOG_MODULES,
];

function makeInstance(catalogId: string, suffix: string): MountedSectionItem {
  const found = ALL_CATALOG_CANDIDATES.find((c) => c.id === catalogId) ?? CATALOG_PRODUCTS_DEALS[0];
  return {
    instanceId: `${catalogId}_${suffix}`,
    catalogId: found.id,
    itemType: found.itemType,
    title: found.title,
    subtitle: found.subtitle,
    priceOrTag: found.priceOrTag,
    meta: found.meta,
    image: found.image,
  };
}

function slugifySectionKey(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

const INITIAL_SECTIONS: ModularCmsSection[] = [
  {
    id: 'hs_promotional_banners',
    name: 'Promotional Banners',
    sectionKey: 'promotional_banners',
    origin: 'System',
    layoutPreset: 'Hero Banner + List',
    banner: {
      includeBanner: true,
      image: IMG.bannerDining,
      title: 'Golden Hour on the Mekong',
      subtitle: 'Up to 35% off curated riverside tasting menus & sunset tables',
      clickAction: 'Open Group Deals Hub',
    },
    status: 'Active',
    mountedItems: [
      makeInstance('cat_cmp_1', '1'),
      makeInstance('cat_cmp_2', '2'),
    ],
  },
  {
    id: 'hs_main_categories',
    name: 'Main Categories',
    sectionKey: 'main_categories',
    origin: 'System',
    layoutPreset: '2-Column Grid',
    banner: {
      includeBanner: false,
      image: IMG.mall,
      title: '',
      subtitle: '',
      clickAction: 'Open Nearby Shops Map',
    },
    status: 'Active',
    mountedItems: [
      makeInstance('cat_mod_1', '3'),
      makeInstance('cat_mod_4', '4'),
    ],
  },
  {
    id: 'hs_featured_shops',
    name: 'Featured Shops',
    sectionKey: 'featured_shops',
    origin: 'System',
    layoutPreset: 'Horizontal Card Carousel',
    banner: {
      includeBanner: false,
      image: IMG.malis,
      title: '',
      subtitle: '',
      clickAction: 'Open Malis Restaurant (Riverside)',
    },
    status: 'Active',
    mountedItems: [
      makeInstance('cat_prod_1', '5'),
      makeInstance('cat_prod_3', '6'),
      makeInstance('cat_prod_5', '7'),
    ],
  },
  {
    id: 'hs_group_deals',
    name: 'Group Deals',
    sectionKey: 'group_deals',
    origin: 'System',
    layoutPreset: 'Horizontal Card Carousel',
    banner: {
      includeBanner: true,
      image: IMG.roastery,
      title: 'Phnom Penh Flash Vouchers',
      subtitle: 'Instant ABA Pay & Bakong savings on dining and stays',
      clickAction: 'Open Group Deals Hub',
    },
    status: 'Active',
    mountedItems: [
      makeInstance('cat_prod_2', '8'),
      makeInstance('cat_prod_4', '9'),
      makeInstance('cat_cmp_3', '10'),
    ],
  },
  {
    id: 'hs_top_rated_shops',
    name: 'Top Rated Shops',
    sectionKey: 'top_rated_shops',
    origin: 'System',
    layoutPreset: '2-Column Grid',
    banner: {
      includeBanner: false,
      image: IMG.hotel,
      title: '',
      subtitle: '',
      clickAction: 'Open Rosewood Sky Lounge',
    },
    status: 'Active',
    mountedItems: [
      makeInstance('cat_prod_1', '11'),
      makeInstance('cat_prod_2', '12'),
      makeInstance('cat_prod_5', '13'),
      makeInstance('cat_prod_6', '14'),
    ],
  },
  {
    id: 'hs_nearby_shops',
    name: 'Nearby Shops',
    sectionKey: 'nearby_shops',
    origin: 'System',
    layoutPreset: 'Hero Banner + List',
    banner: {
      includeBanner: false,
      image: IMG.mall,
      title: '',
      subtitle: '',
      clickAction: 'Open Nearby Shops Map',
    },
    status: 'Active',
    mountedItems: [
      makeInstance('cat_mod_2', '15'),
      makeInstance('cat_prod_3', '16'),
      makeInstance('cat_prod_6', '17'),
    ],
  },
  {
    id: 'hs_recommended_for_you',
    name: 'Recommended for You',
    sectionKey: 'recommended_for_you',
    origin: 'System',
    layoutPreset: 'Horizontal Card Carousel',
    banner: {
      includeBanner: false,
      image: IMG.spa,
      title: '',
      subtitle: '',
      clickAction: 'Open Bodia Spa Sanctuary',
    },
    status: 'Active',
    mountedItems: [
      makeInstance('cat_prod_5', '18'),
      makeInstance('cat_mod_5', '19'),
      makeInstance('cat_cmp_4', '20'),
    ],
  },
  {
    id: 'hs_mekong_sunset_specials',
    name: 'Mekong Sunset Specials',
    sectionKey: 'mekong_sunset_specials',
    origin: 'Custom',
    layoutPreset: 'Hero Banner + List',
    banner: {
      includeBanner: true,
      image: IMG.bannerDining,
      title: 'Mekong Sunset Specials',
      subtitle: 'Curated riverfront dining, cocktails & boutique evening packages',
      clickAction: 'Open Malis Restaurant (Riverside)',
    },
    status: 'Active',
    mountedItems: [
      makeInstance('cat_prod_1', '21'),
      makeInstance('cat_prod_2', '22'),
      makeInstance('cat_prod_3', '23'),
      makeInstance('cat_prod_4', '24'),
      makeInstance('cat_cmp_1', '25'),
    ],
  },
];

// ============================================================================
// Helper Formatters
// ============================================================================

function formatMountedSummary(items: MountedSectionItem[]): string {
  if (items.length === 0) return '0 Items mounted';
  const prodCount = items.filter((i) => i.itemType === 'Product').length;
  const cmpCount = items.filter((i) => i.itemType === 'Campaign').length;
  const modCount = items.filter((i) => i.itemType === 'Module Link').length;

  const parts: string[] = [];
  if (prodCount > 0) parts.push(`${prodCount} ${prodCount === 1 ? 'Product' : 'Products'}`);
  if (cmpCount > 0) parts.push(`${cmpCount} ${cmpCount === 1 ? 'Campaign' : 'Campaigns'}`);
  if (modCount > 0) parts.push(`${modCount} ${modCount === 1 ? 'Module Link' : 'Module Links'}`);
  return parts.join(', ');
}

const ITEM_TYPE_BADGE: Record<MountedItemType, string> = {
  Product: 'bg-orange-50 text-[#FF6B00] border-orange-200',
  Campaign: 'bg-emerald-50 text-[#10B981] border-emerald-200',
  'Module Link': 'bg-slate-100 text-slate-700 border-slate-200',
};

// ============================================================================
// Main Split-Screen Component
// ============================================================================

export const PlatformHomepageSections: React.FC = () => {
  const [sections, setSections] = useState<ModularCmsSection[]>(INITIAL_SECTIONS);
  const [toast, setToast] = useState<string | null>(null);

  // Slide-over Section Drawer (Create / Edit)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formKey, setFormKey] = useState('');
  const [keyManuallyEdited, setKeyManuallyEdited] = useState(false);
  const [formLayout, setFormLayout] = useState<LayoutStylePreset>('Horizontal Card Carousel');
  const [formIncludeBanner, setFormIncludeBanner] = useState(false);
  const [formBannerImg, setFormBannerImg] = useState<string>(PRESET_BANNERS[0].url);
  const [formBannerTitle, setFormBannerTitle] = useState('');
  const [formBannerSubtitle, setFormBannerSubtitle] = useState('');
  const [formBannerAction, setFormBannerAction] = useState(BANNER_CLICK_ACTIONS[0]);
  const [formStatus, setFormStatus] = useState<'Active' | 'Hidden'>('Active');
  const bannerUploadRef = useRef<HTMLInputElement | null>(null);

  // Configure Modular Content Modal
  const [configSectionId, setConfigSectionId] = useState<string | null>(null);
  const [pickerTab, setPickerTab] = useState<'products' | 'campaigns' | 'modules'>('products');
  const [pickerSearch, setPickerSearch] = useState('');

  // Confirm Delete Modal
  const [deleteTarget, setDeleteTarget] = useState<ModularCmsSection | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  // ---------------- Reorder & Toggle Visibility ----------------
  const moveSection = (idx: number, dir: 'up' | 'down') => {
    const swapIdx = dir === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sections.length) return;
    setSections((prev) => {
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(swapIdx, 0, moved);
      return next;
    });
  };

  const toggleSectionStatus = (id: string) => {
    setSections((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, status: s.status === 'Active' ? 'Hidden' : 'Active' } : s
      )
    );
  };

  // ---------------- Create / Edit Section Drawer ----------------
  const openCreateDrawer = () => {
    setEditingId(null);
    setFormName('');
    setFormKey('');
    setKeyManuallyEdited(false);
    setFormLayout('Horizontal Card Carousel');
    setFormIncludeBanner(false);
    setFormBannerImg(PRESET_BANNERS[0].url);
    setFormBannerTitle(PRESET_BANNERS[0].defaultTitle);
    setFormBannerSubtitle(PRESET_BANNERS[0].defaultSubtitle);
    setFormBannerAction(BANNER_CLICK_ACTIONS[0]);
    setFormStatus('Active');
    setDrawerOpen(true);
  };

  const openEditDrawer = (sec: ModularCmsSection) => {
    setEditingId(sec.id);
    setFormName(sec.name);
    setFormKey(sec.sectionKey);
    setKeyManuallyEdited(true);
    setFormLayout(sec.layoutPreset);
    setFormIncludeBanner(sec.banner.includeBanner);
    setFormBannerImg(sec.banner.image || PRESET_BANNERS[0].url);
    setFormBannerTitle(sec.banner.title || sec.name);
    setFormBannerSubtitle(sec.banner.subtitle || '');
    setFormBannerAction(sec.banner.clickAction || BANNER_CLICK_ACTIONS[0]);
    setFormStatus(sec.status);
    setDrawerOpen(true);
  };

  const handleUploadBannerFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormBannerImg(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveDrawer = (e: React.FormEvent, openConfigAfter = false) => {
    e.preventDefault();
    const cleanName = formName.trim();
    if (!cleanName) return;
    const cleanKey = slugifySectionKey(formKey || cleanName) || 'custom_section';

    if (editingId) {
      setSections((prev) =>
        prev.map((s) =>
          s.id === editingId
            ? {
                ...s,
                name: cleanName,
                sectionKey: cleanKey,
                layoutPreset: formLayout,
                banner: {
                  includeBanner: formIncludeBanner,
                  image: formBannerImg,
                  title: formBannerTitle.trim() || cleanName,
                  subtitle: formBannerSubtitle.trim(),
                  clickAction: formBannerAction,
                },
                status: formStatus,
              }
            : s
        )
      );
      setDrawerOpen(false);
      notify(`Updated "${cleanName}" and synced to Mobile Preview.`);
      if (openConfigAfter) {
        setConfigSectionId(editingId);
      }
    } else {
      const newId = `hs_custom_${Date.now().toString(36)}`;
      const created: ModularCmsSection = {
        id: newId,
        name: cleanName,
        sectionKey: cleanKey,
        origin: 'Custom',
        layoutPreset: formLayout,
        banner: {
          includeBanner: formIncludeBanner,
          image: formBannerImg,
          title: formBannerTitle.trim() || cleanName,
          subtitle: formBannerSubtitle.trim(),
          clickAction: formBannerAction,
        },
        status: formStatus,
        mountedItems: [makeInstance('cat_prod_1', `${Date.now()}_a`), makeInstance('cat_prod_3', `${Date.now()}_b`)],
      };
      setSections((prev) => [...prev, created]);
      setDrawerOpen(false);
      notify(`Created custom section "${cleanName}".`);
      if (openConfigAfter) {
        setConfigSectionId(newId);
      }
    }
  };

  // ---------------- Configure Modular Content Modal ----------------
  const activeConfigSection = useMemo(
    () => (configSectionId ? sections.find((s) => s.id === configSectionId) ?? null : null),
    [configSectionId, sections]
  );

  const tabCatalog = useMemo(() => {
    const base =
      pickerTab === 'products'
        ? CATALOG_PRODUCTS_DEALS
        : pickerTab === 'campaigns'
        ? CATALOG_CAMPAIGNS
        : CATALOG_MODULES;
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.meta.toLowerCase().includes(q)
    );
  }, [pickerTab, pickerSearch]);

  const mountCandidateToSection = (candidate: CatalogMountCandidate) => {
    if (!activeConfigSection) return;
    setSections((prev) =>
      prev.map((sec) => {
        if (sec.id !== activeConfigSection.id) return sec;
        const already = sec.mountedItems.some((m) => m.catalogId === candidate.id);
        if (already) {
          return {
            ...sec,
            mountedItems: sec.mountedItems.filter((m) => m.catalogId !== candidate.id),
          };
        }
        const nextItem: MountedSectionItem = {
          instanceId: `${candidate.id}_${Math.random().toString(36).slice(2, 7)}`,
          catalogId: candidate.id,
          itemType: candidate.itemType,
          title: candidate.title,
          subtitle: candidate.subtitle,
          priceOrTag: candidate.priceOrTag,
          meta: candidate.meta,
          image: candidate.image,
        };
        return {
          ...sec,
          mountedItems: [...sec.mountedItems, nextItem],
        };
      })
    );
  };

  const moveMountedItem = (sectionId: string, idx: number, dir: 'up' | 'down') => {
    setSections((prev) =>
      prev.map((sec) => {
        if (sec.id !== sectionId) return sec;
        const swapIdx = dir === 'up' ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= sec.mountedItems.length) return sec;
        const nextItems = [...sec.mountedItems];
        const [item] = nextItems.splice(idx, 1);
        nextItems.splice(swapIdx, 0, item);
        return { ...sec, mountedItems: nextItems };
      })
    );
  };

  const removeMountedItem = (sectionId: string, instanceId: string) => {
    setSections((prev) =>
      prev.map((sec) =>
        sec.id === sectionId
          ? {
              ...sec,
              mountedItems: sec.mountedItems.filter((m) => m.instanceId !== instanceId),
            }
          : sec
      )
    );
  };

  // ---------------- Live Mobile Preview Sections ----------------
  const visibleMobileSections = useMemo(
    () => sections.filter((s) => s.status === 'Active'),
    [sections]
  );

  return (
    <div className="bg-[#F8FAFC] -m-4 sm:-m-6 lg:-m-8 p-4 sm:p-6 lg:p-7 min-h-[calc(100vh-100px)]">
      {/* Split-Screen Workspace: Center Control Panel + Right Sticky Mobile Preview (~360px) */}
      <div className="flex flex-col xl:flex-row gap-6 items-start">
        {/* ================= CENTER AREA: MAIN CMS CONTROL PANEL ================= */}
        <div className="flex-1 min-w-0 w-full space-y-5">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display font-bold text-slate-900 text-xl">
                  Homepage Sections
                </h1>
                <span className="px-2 py-0.5 rounded-md bg-orange-50 border border-orange-200 text-[#FF6B00] text-[11px] font-semibold">
                  Modular CMS
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Control display order, visibility, banners, and modular content blocks rendered on User Side Home
              </p>
            </div>

            <button
              type="button"
              onClick={openCreateDrawer}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#FF6B00] hover:bg-[#e56000] text-white text-xs font-semibold shadow-xs self-start cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>+ Add New Section</span>
            </button>
          </div>

          {/* Inline Prototype Status Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white rounded-xl border border-[#E2E8F0] px-3.5 py-2.5">
              <p className="text-[11px] text-slate-500 font-medium">Total Sections</p>
              <p className="font-display font-bold text-lg text-slate-900 tabular-nums">
                {sections.length}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-[#E2E8F0] px-3.5 py-2.5">
              <p className="text-[11px] text-slate-500 font-medium">Active on Mobile</p>
              <p className="font-display font-bold text-lg text-[#10B981] tabular-nums">
                {visibleMobileSections.length}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-[#E2E8F0] px-3.5 py-2.5">
              <p className="text-[11px] text-slate-500 font-medium">With Banner</p>
              <p className="font-display font-bold text-lg text-[#FF6B00] tabular-nums">
                {sections.filter((s) => s.banner.includeBanner).length}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-[#E2E8F0] px-3.5 py-2.5">
              <p className="text-[11px] text-slate-500 font-medium">Custom Sections</p>
              <p className="font-display font-bold text-lg text-slate-900 tabular-nums">
                {sections.filter((s) => s.origin === 'Custom').length}
              </p>
            </div>
          </div>

          {/* Section List Cards */}
          <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden shadow-2xs">
            <div className="px-4 py-3 border-b border-[#E2E8F0] bg-slate-50/70 flex items-center justify-between text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              <span>Homepage Display Order & Mounted Modules</span>
              <span className="hidden sm:inline">Live Sync → Mobile Preview</span>
            </div>

            <div className="divide-y divide-[#E2E8F0]">
              {sections.map((sec, idx) => {
                const isActive = sec.status === 'Active';
                return (
                  <div
                    key={sec.id}
                    className={`p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3.5 transition-colors ${
                      isActive ? 'bg-white hover:bg-slate-50/60' : 'bg-slate-50/80 opacity-80'
                    }`}
                  >
                    {/* Left: Order Controls + Info */}
                    <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                      {/* ↑ / ↓ Reorder Controls */}
                      <div className="flex flex-col items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveSection(idx, 'up')}
                          aria-label={`Move ${sec.name} up`}
                          className="p-1 rounded border border-[#E2E8F0] bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <span className="font-mono text-[11px] font-bold text-slate-700 tabular-nums py-0.5">
                          #{idx + 1}
                        </span>
                        <button
                          type="button"
                          disabled={idx === sections.length - 1}
                          onClick={() => moveSection(idx, 'down')}
                          aria-label={`Move ${sec.name} down`}
                          className="p-1 rounded border border-[#E2E8F0] bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Optional Thumbnail */}
                      {sec.banner.includeBanner ? (
                        <div className="w-16 h-12 rounded-lg overflow-hidden border border-[#E2E8F0] bg-slate-100 shrink-0">
                          <SafeImage
                            src={sec.banner.image}
                            alt={sec.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="w-11 h-11 rounded-lg border border-[#E2E8F0] bg-slate-50 text-slate-400 flex items-center justify-center shrink-0">
                          {sec.layoutPreset === '2-Column Grid' ? (
                            <LayoutGrid className="w-4 h-4" />
                          ) : sec.layoutPreset === 'Hero Banner + List' ? (
                            <LayoutList className="w-4 h-4" />
                          ) : (
                            <Layers className="w-4 h-4" />
                          )}
                        </div>
                      )}

                      {/* Section Name, Key, Badges & Mounted Count */}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="font-display font-bold text-slate-900 text-sm truncate">
                            {sec.name}
                          </h2>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                              sec.origin === 'Custom'
                                ? 'bg-orange-50 text-[#FF6B00] border-orange-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {sec.origin}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${
                              sec.banner.includeBanner
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-slate-50 text-slate-500 border-slate-200'
                            }`}
                          >
                            {sec.banner.includeBanner ? 'Has Banner' : 'No Banner'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-500">
                          <span className="font-mono text-slate-500">{sec.sectionKey}</span>
                          <span>·</span>
                          <span className="text-slate-700 font-medium">{sec.layoutPreset}</span>
                          <span>·</span>
                          <span className="font-semibold text-slate-800">
                            {formatMountedSummary(sec.mountedItems)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Visibility Switch & Actions */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                      {/* Active / Hidden Switch */}
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isActive}
                        aria-label={`Toggle visibility for ${sec.name}`}
                        onClick={() => toggleSectionStatus(sec.id)}
                        className="inline-flex items-center gap-2 px-2 py-1 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 cursor-pointer"
                      >
                        <span
                          className={`w-7 h-4 rounded-full relative transition-colors ${
                            isActive ? 'bg-[#10B981]' : 'bg-slate-300'
                          }`}
                        >
                          <span
                            className={`absolute top-0.5 w-3 h-3 rounded-full bg-white shadow-2xs transition-transform ${
                              isActive ? 'left-3.5' : 'left-0.5'
                            }`}
                          />
                        </span>
                        <span
                          className={`text-[11px] font-semibold ${
                            isActive ? 'text-[#10B981]' : 'text-slate-500'
                          }`}
                        >
                          {sec.status}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setPickerTab('products');
                          setPickerSearch('');
                          setConfigSectionId(sec.id);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 border border-orange-200 text-[#FF6B00] text-xs font-semibold cursor-pointer"
                      >
                        <Sliders className="w-3.5 h-3.5" />
                        <span>Configure</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditDrawer(sec)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>

                      {sec.origin === 'Custom' && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(sec)}
                          aria-label={`Delete custom section ${sec.name}`}
                          className="p-1.5 rounded-lg border border-[#E2E8F0] text-slate-400 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ================= RIGHT PANEL: STICKY LIVE MOBILE APP PREVIEW (~360px) ================= */}
        <aside
          aria-label="Live Mobile App Preview"
          className="w-full xl:w-[360px] shrink-0 xl:sticky xl:top-20 flex flex-col items-center"
        >
          <div className="w-full max-w-[360px] bg-white rounded-2xl border border-[#E2E8F0] p-3 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-[#10B981]" />
                <span className="text-xs font-bold text-slate-900">Live Mobile Preview</span>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-[#10B981] text-[10px] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
                <span>Real-time ({visibleMobileSections.length} Active)</span>
              </span>
            </div>

            {/* Phone Frame */}
            <div className="rounded-[28px] border-[5px] border-slate-900 bg-[#F8FAFC] overflow-hidden shadow-inner">
              {/* Green TopGo User App Header */}
              <div className="bg-gradient-to-br from-[#059669] via-[#10B981] to-[#16a34a] text-white px-3.5 pt-3.5 pb-4 rounded-b-2xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <MapPin className="w-3.5 h-3.5 text-emerald-100" />
                    <span>TopGo - Phnom Penh</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-[10px] font-semibold">
                      470 ★
                    </span>
                    <Bell className="w-3.5 h-3.5 text-white/90" />
                  </div>
                </div>

                <div className="bg-white rounded-full px-3 py-1.5 flex items-center gap-2 text-slate-400 text-[11px] shadow-xs">
                  <Search className="w-3 h-3 text-slate-400" />
                  <span>Search Mekong food, coffee, deals...</span>
                </div>
              </div>

              {/* Dynamic Scrollable Mobile Feed */}
              <div className="p-3 space-y-4 max-h-[600px] overflow-y-auto">
                {visibleMobileSections.length === 0 ? (
                  <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 text-center space-y-1.5">
                    <p className="text-xs font-bold text-slate-800">No Active Sections</p>
                    <p className="text-[11px] text-slate-500">
                      Turn on at least one section toggle to preview it here.
                    </p>
                  </div>
                ) : (
                  visibleMobileSections.map((sec) => {
                    const items = sec.mountedItems;
                    return (
                      <section key={sec.id} className="space-y-2">
                        {/* Section Header (Cleanly rendered without empty banner placeholder when OFF) */}
                        <div className="flex items-center justify-between gap-2 px-0.5">
                          <h3 className="font-display font-bold text-slate-900 text-[13px] truncate">
                            {sec.name}
                          </h3>
                          <span className="text-[10px] font-semibold text-[#10B981] shrink-0">
                            See all →
                          </span>
                        </div>

                        {/* Optional Section Banner (Only rendered when Include Section Banner is ON) */}
                        {sec.banner.includeBanner && (
                          <button
                            type="button"
                            onClick={() => notify(`Banner action triggered: ${sec.banner.clickAction}`)}
                            className="w-full text-left rounded-xl overflow-hidden h-24 relative bg-slate-200 block group cursor-pointer"
                          >
                            <SafeImage
                              src={sec.banner.image}
                              alt={sec.banner.title || sec.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent p-2.5 flex flex-col justify-end text-white">
                              <p className="font-display font-bold text-xs leading-tight">
                                {sec.banner.title || sec.name}
                              </p>
                              {sec.banner.subtitle && (
                                <p className="text-[10px] text-white/85 line-clamp-1">
                                  {sec.banner.subtitle}
                                </p>
                              )}
                            </div>
                            <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/55 text-white text-[9px] font-semibold inline-flex items-center gap-0.5">
                              <span>{sec.banner.clickAction.replace('Open ', '')}</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </span>
                          </button>
                        )}

                        {/* Mounted Items Preview by Layout Style Preset */}
                        {items.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-3 py-3 text-center text-[11px] text-slate-500">
                            No items mounted yet — click Configure to add items.
                          </div>
                        ) : sec.layoutPreset === '2-Column Grid' ? (
                          <div className="grid grid-cols-2 gap-2">
                            {items.map((item) => (
                              <div
                                key={item.instanceId}
                                onClick={() => notify(`Preview tap: ${item.title}`)}
                                className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden cursor-pointer hover:border-[#10B981] transition-colors"
                              >
                                <div className="h-20 bg-slate-100 relative">
                                  <SafeImage
                                    src={item.image}
                                    alt={item.title}
                                    className="w-full h-full object-cover"
                                  />
                                  <span
                                    className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                      item.itemType === 'Campaign'
                                        ? 'bg-[#10B981] text-white'
                                        : item.itemType === 'Module Link'
                                        ? 'bg-slate-900/80 text-white'
                                        : 'bg-[#FF6B00] text-white'
                                    }`}
                                  >
                                    {item.priceOrTag}
                                  </span>
                                </div>
                                <div className="p-2">
                                  <p className="text-[11px] font-bold text-slate-900 truncate">
                                    {item.title}
                                  </p>
                                  <p className="text-[10px] text-slate-500 truncate">
                                    {item.subtitle}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : sec.layoutPreset === 'Hero Banner + List' ? (
                          <div className="space-y-1.5">
                            {items.map((item) => (
                              <div
                                key={item.instanceId}
                                onClick={() => notify(`Preview tap: ${item.title}`)}
                                className="bg-white rounded-xl border border-[#E2E8F0] p-2 flex items-center gap-2.5 cursor-pointer hover:border-[#10B981] transition-colors"
                              >
                                <div className="w-11 h-11 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                                  <SafeImage
                                    src={item.image}
                                    alt={item.title}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-[11px] font-bold text-slate-900 truncate">
                                    {item.title}
                                  </p>
                                  <p className="text-[10px] text-slate-500 truncate">
                                    {item.subtitle}
                                  </p>
                                </div>
                                <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-[#10B981] text-[10px] font-bold shrink-0">
                                  {item.priceOrTag}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          /* Horizontal Card Carousel */
                          <div className="flex gap-2 overflow-x-auto pb-1">
                            {items.map((item) => (
                              <div
                                key={item.instanceId}
                                onClick={() => notify(`Preview tap: ${item.title}`)}
                                className="w-36 shrink-0 bg-white rounded-xl border border-[#E2E8F0] overflow-hidden cursor-pointer hover:border-[#10B981] transition-colors"
                              >
                                <div className="h-20 bg-slate-100 relative">
                                  <SafeImage
                                    src={item.image}
                                    alt={item.title}
                                    className="w-full h-full object-cover"
                                  />
                                  <span
                                    className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                      item.itemType === 'Campaign'
                                        ? 'bg-[#10B981] text-white'
                                        : item.itemType === 'Module Link'
                                        ? 'bg-slate-900/80 text-white'
                                        : 'bg-[#FF6B00] text-white'
                                    }`}
                                  >
                                    {item.priceOrTag}
                                  </span>
                                </div>
                                <div className="p-2 space-y-0.5">
                                  <p className="text-[11px] font-bold text-slate-900 truncate">
                                    {item.title}
                                  </p>
                                  <p className="text-[10px] text-slate-500 truncate">
                                    {item.subtitle}
                                  </p>
                                  <p className="text-[9px] text-[#10B981] font-semibold truncate">
                                    ★ 4.8 · {item.itemType}
                                  </p>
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

              {/* Bottom Mobile Bar */}
              <div className="bg-white border-t border-[#E2E8F0] px-4 py-2 grid grid-cols-4 text-center text-[10px] font-semibold text-slate-500">
                <span className="text-[#10B981] flex flex-col items-center gap-0.5">
                  <Store className="w-3.5 h-3.5" />
                  Home
                </span>
                <span className="flex flex-col items-center gap-0.5">
                  <Compass className="w-3.5 h-3.5" />
                  Nearby
                </span>
                <span className="flex flex-col items-center gap-0.5">
                  <Tag className="w-3.5 h-3.5" />
                  Deals
                </span>
                <span className="flex flex-col items-center gap-0.5">
                  <Star className="w-3.5 h-3.5" />
                  Rewards
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* ================= SLIDE-OVER DRAWER: CREATE / EDIT SECTION ================= */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? 'Edit Homepage Section' : 'Create Homepage Section'}
        >
          <div className="bg-white w-full max-w-lg h-full flex flex-col shadow-2xl border-l border-[#E2E8F0]">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-base">
                  {editingId ? 'Edit Section Configuration' : 'Add New Homepage Section'}
                </h2>
                <p className="text-xs text-slate-500">
                  Changes sync instantaneously to the Live Mobile Preview
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close section drawer"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => handleSaveDrawer(e, false)}
              className="flex-1 overflow-y-auto p-6 space-y-5 text-xs"
            >
              {/* Section Name */}
              <label className="block font-semibold text-slate-700">
                Section Name *
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormName(val);
                    if (!keyManuallyEdited) {
                      setFormKey(slugifySectionKey(val));
                    }
                  }}
                  placeholder="e.g., Mekong Sunset Specials"
                  className="mt-1.5 w-full px-3 py-2 border border-[#E2E8F0] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                />
              </label>

              {/* Section Key */}
              <label className="block font-semibold text-slate-700">
                Section Key (Slug) *
                <input
                  type="text"
                  required
                  value={formKey}
                  onChange={(e) => {
                    setKeyManuallyEdited(true);
                    setFormKey(slugifySectionKey(e.target.value));
                  }}
                  placeholder="mekong_sunset_specials"
                  className="mt-1.5 w-full px-3 py-2 border border-[#E2E8F0] rounded-lg text-sm font-mono bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                />
              </label>

              {/* Layout Style Preset */}
              <div className="space-y-1.5">
                <span className="block font-semibold text-slate-700">Layout Style Preset</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      {
                        value: 'Horizontal Card Carousel' as LayoutStylePreset,
                        icon: <Layers className="w-4 h-4" />,
                        hint: 'Swipeable row',
                      },
                      {
                        value: '2-Column Grid' as LayoutStylePreset,
                        icon: <Grid2x2 className="w-4 h-4" />,
                        hint: 'Balanced 2xN grid',
                      },
                      {
                        value: 'Hero Banner + List' as LayoutStylePreset,
                        icon: <LayoutList className="w-4 h-4" />,
                        hint: 'Compact vertical list',
                      },
                    ] as const
                  ).map((preset) => {
                    const active = formLayout === preset.value;
                    return (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() => setFormLayout(preset.value)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'border-[#FF6B00] bg-orange-50/70 ring-1 ring-[#FF6B00]'
                            : 'border-[#E2E8F0] hover:border-slate-300 bg-white'
                        }`}
                      >
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center mb-1.5 ${
                            active
                              ? 'bg-[#FF6B00] text-white'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {preset.icon}
                        </div>
                        <p className="font-bold text-slate-900 text-[11px] leading-snug">
                          {preset.value}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-0.5">{preset.hint}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Banner Configuration */}
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-[#FF6B00]" />
                      <span>Include Section Banner</span>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Optional visual banner displayed above this section&apos;s mounted items
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={formIncludeBanner}
                    aria-label="Include Section Banner"
                    onClick={() => setFormIncludeBanner((v) => !v)}
                    className={`w-10 h-5 rounded-full relative transition-colors cursor-pointer ${
                      formIncludeBanner ? 'bg-[#FF6B00]' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                        formIncludeBanner ? 'left-5' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>

                {formIncludeBanner ? (
                  <div className="space-y-3.5 pt-2 border-t border-[#E2E8F0]">
                    {/* Preview */}
                    <div className="rounded-xl overflow-hidden h-32 relative border border-[#E2E8F0] bg-slate-200">
                      <SafeImage
                        src={formBannerImg}
                        alt="Selected banner preview"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent p-3 flex flex-col justify-end text-white">
                        <p className="font-display font-bold text-xs">
                          {formBannerTitle || formName || 'Banner Title Overlay'}
                        </p>
                        <p className="text-[10px] text-white/85 truncate">
                          {formBannerSubtitle || 'Banner subtitle overlay'}
                        </p>
                      </div>
                    </div>

                    {/* 4 Clickable Presets + Local Uploader */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-semibold text-slate-700">
                          Choose Preset or Upload Image
                        </span>
                        <input
                          ref={bannerUploadRef}
                          type="file"
                          accept="image/*"
                          onChange={handleUploadBannerFile}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => bannerUploadRef.current?.click()}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#E2E8F0] hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                        >
                          <Upload className="w-3 h-3 text-[#FF6B00]" />
                          <span>Upload Local File</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-4 gap-2">
                        {PRESET_BANNERS.map((preset) => {
                          const selected = formBannerImg === preset.url;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => {
                                setFormBannerImg(preset.url);
                                if (!formBannerTitle) setFormBannerTitle(preset.defaultTitle);
                                if (!formBannerSubtitle) setFormBannerSubtitle(preset.defaultSubtitle);
                              }}
                              className={`rounded-lg overflow-hidden border text-left transition-all cursor-pointer ${
                                selected
                                  ? 'border-[#FF6B00] ring-2 ring-[#FF6B00]/30'
                                  : 'border-[#E2E8F0] opacity-85 hover:opacity-100'
                              }`}
                            >
                              <div className="h-11 bg-slate-100">
                                <img
                                  src={resolveAssetUrl(preset.url)}
                                  alt={preset.label}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <p className="px-1.5 py-1 text-[9px] font-semibold text-slate-700 truncate bg-white">
                                {preset.label}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <label className="block font-semibold text-slate-700">
                      Banner Title Overlay
                      <input
                        type="text"
                        value={formBannerTitle}
                        onChange={(e) => setFormBannerTitle(e.target.value)}
                        placeholder="e.g., Sunset Riverside Dining"
                        className="mt-1 w-full px-3 py-2 border border-[#E2E8F0] rounded-lg text-xs bg-white"
                      />
                    </label>

                    <label className="block font-semibold text-slate-700">
                      Banner Subtitle Overlay
                      <input
                        type="text"
                        value={formBannerSubtitle}
                        onChange={(e) => setFormBannerSubtitle(e.target.value)}
                        placeholder="e.g., Curated Phnom Penh riverfront specials"
                        className="mt-1 w-full px-3 py-2 border border-[#E2E8F0] rounded-lg text-xs bg-white"
                      />
                    </label>

                    <label className="block font-semibold text-slate-700">
                      Banner Click Action Link
                      <select
                        value={formBannerAction}
                        onChange={(e) => setFormBannerAction(e.target.value)}
                        className="mt-1 w-full px-3 py-2 border border-[#E2E8F0] rounded-lg text-xs bg-white"
                      >
                        {BANNER_CLICK_ACTIONS.map((act) => (
                          <option key={act} value={act}>
                            {act}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500 pt-1">
                    Banner disabled — the mobile preview will cleanly show only the section heading and mounted items with zero empty image placeholder.
                  </p>
                )}
              </div>

              {/* Status Toggle */}
              <div className="rounded-xl border border-[#E2E8F0] p-3.5 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900">Visibility Status</p>
                  <p className="text-[11px] text-slate-500">
                    Active sections render immediately in the live mobile preview
                  </p>
                </div>
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                  {(['Active', 'Hidden'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setFormStatus(st)}
                      className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                        formStatus === st
                          ? st === 'Active'
                            ? 'bg-[#10B981] text-white'
                            : 'bg-slate-700 text-white'
                          : 'text-slate-600'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Drawer Footer Actions */}
              <div className="pt-2 flex flex-wrap gap-2 justify-end border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={(e) => handleSaveDrawer(e, true)}
                  className="px-4 py-2 rounded-lg border border-orange-200 bg-orange-50 text-[#FF6B00] text-xs font-semibold hover:bg-orange-100 cursor-pointer"
                >
                  Save & Configure Items →
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#FF6B00] hover:bg-[#e56000] text-white text-xs font-semibold cursor-pointer"
                >
                  {editingId ? 'Save Changes' : 'Create Section'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: CONFIGURE MODULAR CONTENT ("Configure Items") ================= */}
      {activeConfigSection && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Configure Items for ${activeConfigSection.name}`}
        >
          <div className="bg-white rounded-2xl w-full max-w-4xl shadow-2xl border border-[#E2E8F0] overflow-hidden flex flex-col max-h-[88vh]">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between bg-slate-50/70">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display font-bold text-slate-900 text-base">
                    Configure Items: {activeConfigSection.name}
                  </h2>
                  <span className="px-2 py-0.5 rounded bg-orange-50 border border-orange-200 text-[#FF6B00] text-[11px] font-semibold">
                    {activeConfigSection.layoutPreset}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Mount & reorder mixed content blocks from Products / Deals, Campaigns, and Module Links. Updates Mobile Preview live.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfigSectionId(null)}
                aria-label="Close configure items modal"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200/70 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Split Picker + Mounted Items */}
            <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[#E2E8F0]">
              {/* Left: 3-Tab Catalog Picker */}
              <div className="md:col-span-7 p-5 space-y-4">
                <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl">
                  {(
                    [
                      {
                        id: 'products' as const,
                        label: 'Products / Deals',
                        icon: <Package className="w-3.5 h-3.5" />,
                      },
                      {
                        id: 'campaigns' as const,
                        label: 'Campaigns / Promotions',
                        icon: <Megaphone className="w-3.5 h-3.5" />,
                      },
                      {
                        id: 'modules' as const,
                        label: 'Link Modules / Categories',
                        icon: <Link2 className="w-3.5 h-3.5" />,
                      },
                    ] as const
                  ).map((tab) => {
                    const active = pickerTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setPickerTab(tab.id)}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-white text-[#FF6B00] shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tab.icon}
                        <span className="truncate">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={pickerSearch}
                    onChange={(e) => setPickerSearch(e.target.value)}
                    placeholder="Filter catalog items..."
                    className="w-full pl-9 pr-3 py-2 border border-[#E2E8F0] rounded-lg text-xs"
                  />
                </div>

                <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                  {tabCatalog.map((cand) => {
                    const isMounted = activeConfigSection.mountedItems.some(
                      (m) => m.catalogId === cand.id
                    );
                    return (
                      <div
                        key={cand.id}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                          isMounted
                            ? 'border-[#FF6B00] bg-orange-50/40'
                            : 'border-[#E2E8F0] hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                            <SafeImage
                              src={cand.image}
                              alt={cand.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="text-xs font-bold text-slate-900 truncate">
                                {cand.title}
                              </p>
                              <span
                                className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${ITEM_TYPE_BADGE[cand.itemType]}`}
                              >
                                {cand.itemType}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 truncate">{cand.subtitle}</p>
                            <p className="text-[10px] text-slate-400 truncate">
                              {cand.priceOrTag} · {cand.meta}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => mountCandidateToSection(cand)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 inline-flex items-center gap-1 cursor-pointer ${
                            isMounted
                              ? 'bg-[#10B981] text-white hover:bg-emerald-600'
                              : 'bg-[#FF6B00] text-white hover:bg-[#e56000]'
                          }`}
                        >
                          {isMounted ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Mounted</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right: Mounted Items List */}
              <div className="md:col-span-5 p-5 bg-[#F8FAFC] flex flex-col">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-display font-bold text-slate-900 text-xs uppercase tracking-wide">
                      Mounted Items ({activeConfigSection.mountedItems.length})
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {formatMountedSummary(activeConfigSection.mountedItems)}
                    </p>
                  </div>
                </div>

                {activeConfigSection.mountedItems.length === 0 ? (
                  <div className="flex-1 rounded-xl border border-dashed border-slate-300 bg-white p-6 flex flex-col items-center justify-center text-center space-y-1.5">
                    <Sparkles className="w-6 h-6 text-slate-300" />
                    <p className="text-xs font-semibold text-slate-700">No items mounted yet</p>
                    <p className="text-[11px] text-slate-500">
                      Add products, campaigns, or module links from the left catalog.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                    {activeConfigSection.mountedItems.map((item, idx) => (
                      <div
                        key={item.instanceId}
                        className="bg-white rounded-xl border border-[#E2E8F0] p-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-[10px] font-bold text-slate-400 w-4">
                            {idx + 1}.
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`px-1.5 py-0.5 rounded border text-[9px] font-bold shrink-0 ${ITEM_TYPE_BADGE[item.itemType]}`}
                              >
                                {item.itemType}
                              </span>
                              <p className="text-xs font-bold text-slate-900 truncate">
                                {item.title}
                              </p>
                            </div>
                            <p className="text-[10px] text-slate-500 truncate mt-0.5">
                              {item.priceOrTag} · {item.subtitle}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveMountedItem(activeConfigSection.id, idx, 'up')}
                            aria-label={`Move ${item.title} up`}
                            className="p-1 rounded border border-[#E2E8F0] text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === activeConfigSection.mountedItems.length - 1}
                            onClick={() => moveMountedItem(activeConfigSection.id, idx, 'down')}
                            aria-label={`Move ${item.title} down`}
                            className="p-1 rounded border border-[#E2E8F0] text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeMountedItem(activeConfigSection.id, item.instanceId)}
                            className="px-2 py-1 rounded border border-rose-200 bg-rose-50 text-rose-700 text-[10px] font-semibold hover:bg-rose-100 cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 border-t border-[#E2E8F0] bg-white flex items-center justify-between">
              <span className="text-[11px] text-slate-500">
                Mounted items update the Mobile Preview in real time.
              </span>
              <button
                type="button"
                onClick={() => {
                  notify(`Saved mounted items for "${activeConfigSection.name}".`);
                  setConfigSectionId(null);
                }}
                className="px-4 py-2 rounded-lg bg-[#FF6B00] hover:bg-[#e56000] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Done</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= CONFIRM DELETE CUSTOM SECTION ================= */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Delete Custom Section"
        >
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl border border-[#E2E8F0] p-5 space-y-4">
            <h2 className="font-display font-bold text-slate-900 text-base">
              Delete &quot;{deleteTarget.name}&quot;?
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              This removes the custom homepage section block and updates the live mobile preview immediately. Underlying catalog products and campaigns are untouched.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-2 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const deletedName = deleteTarget.name;
                  setSections((prev) => prev.filter((s) => s.id !== deleteTarget.id));
                  setDeleteTarget(null);
                  notify(`Deleted custom section "${deletedName}".`);
                }}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                Delete Section
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Local Prototype Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-medium flex items-center gap-2 border border-slate-700"
        >
          <span className="w-2 h-2 rounded-full bg-[#10B981]" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
};
