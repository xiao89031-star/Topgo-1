import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  Loader2,
  Plus,
  Power,
  Search,
  Sparkles,
  Star,
} from 'lucide-react';
import { usePhase1Config } from '../../../context/PlatformConfigPhase1Context';
import { usePhase2Catalog } from '../../../context/PlatformCatalogPhase2Context';
import {
  ALL_INVENTORY_MODELS,
  ALL_PRICING_MODELS,
} from '../../../data/platformCatalogPhase2Seed';
import {
  CatalogProduct,
  InventoryModelType,
  PricingModelType,
  ProductStatus,
} from '../../../types/platformCatalogPhase2';
import { SafeImage } from '../../shared/TopGoBrand';
import {
  PlatformConfirmDialog,
  PlatformEmptyState,
  PlatformLoadingState,
  PlatformPagination,
} from '../PlatformUi';
import {
  MultilingualNameFields,
  Phase1PageHeader,
} from '../phase1/Phase1SharedUi';
import {
  CatalogStatusBadge,
  formatMoney,
  ProductGalleryPicker,
} from './Phase2SharedUi';

type ViewMode = 'list' | 'create' | 'edit' | 'details';

interface ProductDraft {
  id?: string;
  name: { en: string; km: string; zh: string };
  description: { en: string; km: string; zh: string };
  gallery: string[];
  merchantId: string;
  shopId: string;
  branchId: string;
  verticalId: string;
  productCategoryId: string;
  productTypeId: string;
  sku: string;
  basePrice: number;
  originalPrice: string;
  currency: 'USD' | 'KHR';
  pricingModel: PricingModelType;
  inventoryModel: InventoryModelType;
  status: ProductStatus;
  featured: boolean;
  displayOrder: number;
  publishDate: string;
  dynamicDetails: Record<string, string | string[] | boolean>;
  optionGroupIds: string[];
}

interface DynamicFieldDef {
  key: string;
  label: string;
  placeholder: string;
}

function getDynamicFieldSchema(verticalCode: string | undefined, features: string[]): DynamicFieldDef[] {
  const fields: DynamicFieldDef[] = [];
  if (verticalCode === 'FOOD') {
    fields.push(
      { key: 'prepTime', label: 'Preparation Time', placeholder: 'e.g., 15 mins' },
      { key: 'dietaryInfo', label: 'Dietary & Allergens', placeholder: 'e.g., Halal, Contains Shellfish' },
      { key: 'spicyLevel', label: 'Default Spicy Level', placeholder: 'e.g., Mild / Medium' }
    );
  } else if (verticalCode === 'DRINKS') {
    fields.push(
      { key: 'drinkSize', label: 'Available Cup Sizes', placeholder: 'e.g., Regular / Large' },
      { key: 'sugarLevel', label: 'Default Sugar Level', placeholder: 'e.g., 50% Sugar' },
      { key: 'iceLevel', label: 'Default Ice Level', placeholder: 'e.g., Normal Ice' }
    );
  } else if (verticalCode === 'MALL') {
    fields.push(
      { key: 'brand', label: 'Brand', placeholder: 'e.g., Krama Studio' },
      { key: 'material', label: 'Material / Spec', placeholder: 'e.g., 100% Combed Cotton' },
      { key: 'color', label: 'Available Colors', placeholder: 'e.g., Black / White' },
      { key: 'size', label: 'Size Range', placeholder: 'e.g., S / M / L' }
    );
  } else if (verticalCode === 'HOTEL' || features.includes('Room Configuration')) {
    fields.push(
      { key: 'roomCapacity', label: 'Room Capacity', placeholder: 'e.g., 2 Adults + 1 Child' },
      { key: 'bedType', label: 'Bed Type', placeholder: 'e.g., King Bed / Twin Beds' },
      { key: 'checkInOut', label: 'Check-in / Check-out Policy', placeholder: 'e.g., Check-in 14:00 · Check-out 12:00' }
    );
  } else if (verticalCode === 'TOURS' || features.includes('Package / Participant Capacity')) {
    fields.push(
      { key: 'duration', label: 'Tour Duration', placeholder: 'e.g., 4 Hours / Full Day' },
      { key: 'destination', label: 'Destination / Route', placeholder: 'e.g., Koh Dach Silk Island' },
      { key: 'participantCapacity', label: 'Participant Capacity', placeholder: 'e.g., 18 Guests / Departure' }
    );
  } else if (verticalCode === 'SPORTS') {
    fields.push(
      { key: 'activityType', label: 'Activity / Sport Type', placeholder: 'e.g., Badminton / Padel' },
      { key: 'sessionDuration', label: 'Session Duration', placeholder: 'e.g., 60 mins / slot' },
      { key: 'facilityInfo', label: 'Court / Facility Info', placeholder: 'e.g., Indoor Air-Conditioned Court 1–4' }
    );
  } else if (verticalCode === 'SPA') {
    fields.push(
      { key: 'treatmentType', label: 'Treatment Type', placeholder: 'e.g., Full Body Therapeutic Massage' },
      { key: 'duration', label: 'Treatment Duration', placeholder: 'e.g., 90 mins' },
      { key: 'serviceInfo', label: 'Suite / Service Notes', placeholder: 'e.g., Private Suite · Herbal Tea Included' }
    );
  } else {
    fields.push({ key: 'serviceInfo', label: 'Specification / Notes', placeholder: 'Enter key product highlights' });
  }
  return fields;
}

export const ProductManagementPage: React.FC<{
  onNavigateSection?: (section: string) => void;
}> = ({ onNavigateSection }) => {
  const {
    verticals,
    productCategories,
    attributes,
    merchants,
    shops,
    branches,
  } = usePhase1Config();
  const {
    products,
    productTypes,
    variants,
    optionGroups,
    pricingRules,
    stockInventory,
    dateAvailability,
    timeSlotAvailability,
    getProductTypeById,
    getProductPricing,
    getProductAvailabilitySummary,
    saveProduct,
    duplicateProduct,
    setProductStatus,
    bulkUpdateProductStatus,
  } = usePhase2Catalog();

  const [view, setView] = useState<ViewMode>('list');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState('');

  // List filters
  const [search, setSearch] = useState('');
  const [verticalFilter, setVerticalFilter] = useState('ALL');
  const [merchantFilter, setMerchantFilter] = useState('ALL');
  const [shopFilter, setShopFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ProductStatus>('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [simulatedLoading, setSimulatedLoading] = useState(false);

  // Bulk selection & Archive confirm
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [archiveTarget, setArchiveTarget] = useState<CatalogProduct | null>(null);

  // Form state
  const [draft, setDraft] = useState<ProductDraft | null>(null);
  const [formError, setFormError] = useState('');
  const [verticalChangeWarning, setVerticalChangeWarning] = useState<{
    nextVerticalId: string;
    message: string;
  } | null>(null);

  const pageSize = 6;

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (verticalFilter !== 'ALL' && p.verticalId !== verticalFilter) return false;
      if (merchantFilter !== 'ALL' && p.merchantId !== merchantFilter) return false;
      if (shopFilter !== 'ALL' && p.shopId !== shopFilter) return false;
      if (categoryFilter !== 'ALL' && p.productCategoryId !== categoryFilter) return false;
      if (typeFilter !== 'ALL' && p.productTypeId !== typeFilter) return false;
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      const updatedDate = p.updatedAt.slice(0, 10);
      if (dateFrom && updatedDate < dateFrom) return false;
      if (dateTo && updatedDate > dateTo) return false;
      if (q) {
        const hit =
          p.name.en.toLowerCase().includes(q) ||
          p.name.km.toLowerCase().includes(q) ||
          p.name.zh.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q) ||
          (p.sku && p.sku.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [
    products,
    search,
    verticalFilter,
    merchantFilter,
    shopFilter,
    categoryFilter,
    typeFilter,
    statusFilter,
    dateFrom,
    dateTo,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedProducts = filteredProducts.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const filterCategories = useMemo(
    () =>
      verticalFilter === 'ALL'
        ? productCategories
        : productCategories.filter((c) => c.verticalId === verticalFilter),
    [productCategories, verticalFilter]
  );

  const triggerSimulatedRefresh = () => {
    setSimulatedLoading(true);
    window.setTimeout(() => setSimulatedLoading(false), 450);
  };

  const resetFilters = () => {
    setSearch('');
    setVerticalFilter('ALL');
    setMerchantFilter('ALL');
    setShopFilter('ALL');
    setCategoryFilter('ALL');
    setTypeFilter('ALL');
    setStatusFilter('ALL');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const openCreate = () => {
    const firstMerchant = merchants[0];
    const firstShop = shops.find((s) => s.merchantId === firstMerchant?.id) ?? shops[0];
    const defaultVerticalId = firstShop?.verticalId ?? verticals[0]?.id ?? 'vert_food';
    const firstActiveCat = productCategories.find(
      (c) => c.verticalId === defaultVerticalId && c.status === 'Active'
    );
    const firstActiveType = productTypes.find(
      (pt) => pt.verticalIds.includes(defaultVerticalId) && pt.status === 'Active'
    );

    setFormError('');
    setVerticalChangeWarning(null);
    setDraft({
      name: { en: '', km: '', zh: '' },
      description: { en: '', km: '', zh: '' },
      gallery: [],
      merchantId: firstMerchant?.id ?? '',
      shopId: firstShop?.id ?? '',
      branchId: '',
      verticalId: defaultVerticalId,
      productCategoryId: firstActiveCat?.id ?? '',
      productTypeId: firstActiveType?.id ?? '',
      sku: '',
      basePrice: 10,
      originalPrice: '',
      currency: 'USD',
      pricingModel: firstActiveType?.defaultPricingModel ?? 'Fixed Price',
      inventoryModel: firstActiveType?.defaultInventoryModel ?? 'Stock Inventory',
      status: 'Draft',
      featured: false,
      displayOrder: products.length + 1,
      publishDate: '2026-12-14',
      dynamicDetails: {},
      optionGroupIds: [],
    });
    setView('create');
  };

  const openEdit = (p: CatalogProduct) => {
    setFormError('');
    setVerticalChangeWarning(null);
    setDraft({
      id: p.id,
      name: { ...p.name },
      description: { ...p.description },
      gallery: [...p.gallery],
      merchantId: p.merchantId,
      shopId: p.shopId,
      branchId: p.branchId ?? '',
      verticalId: p.verticalId,
      productCategoryId: p.productCategoryId,
      productTypeId: p.productTypeId,
      sku: p.sku ?? '',
      basePrice: p.basePrice,
      originalPrice: p.originalPrice !== undefined ? String(p.originalPrice) : '',
      currency: p.currency,
      pricingModel: p.pricingModel,
      inventoryModel: p.inventoryModel,
      status: p.status,
      featured: p.featured,
      displayOrder: p.displayOrder,
      publishDate: p.publishDate ?? '2026-12-14',
      dynamicDetails: { ...p.dynamicDetails },
      optionGroupIds: [...p.optionGroupIds],
    });
    setView('edit');
  };

  const openDetails = (p: CatalogProduct) => {
    setSelectedProductId(p.id);
    setView('details');
  };

  const applyVerticalChange = (nextVerticalId: string) => {
    if (!draft) return;
    const firstActiveCat = productCategories.find(
      (c) => c.verticalId === nextVerticalId && c.status === 'Active'
    );
    const firstActiveType = productTypes.find(
      (pt) => pt.verticalIds.includes(nextVerticalId) && pt.status === 'Active'
    );
    setDraft({
      ...draft,
      verticalId: nextVerticalId,
      productCategoryId: firstActiveCat?.id ?? '',
      productTypeId: firstActiveType?.id ?? '',
      pricingModel: firstActiveType?.defaultPricingModel ?? draft.pricingModel,
      inventoryModel: firstActiveType?.defaultInventoryModel ?? draft.inventoryModel,
      optionGroupIds: draft.optionGroupIds.filter((oid) => {
        const og = optionGroups.find((g) => g.id === oid);
        return og && og.verticalId === nextVerticalId;
      }),
      dynamicDetails: {},
    });
    setVerticalChangeWarning(null);
  };

  const handleVerticalSelectChange = (nextVerticalId: string) => {
    if (!draft || nextVerticalId === draft.verticalId) return;
    const hasExistingBindings =
      Boolean(draft.productCategoryId) ||
      Boolean(draft.productTypeId) ||
      draft.optionGroupIds.length > 0 ||
      Object.keys(draft.dynamicDetails).length > 0;
    if (hasExistingBindings) {
      const nextVert = verticals.find((v) => v.id === nextVerticalId);
      setVerticalChangeWarning({
        nextVerticalId,
        message: `Switching Business Vertical to "${
          nextVert?.name.en ?? nextVerticalId
        }" will refresh compatible Product Categories, Product Types, dynamic details, and Option Groups.`,
      });
      return;
    }
    applyVerticalChange(nextVerticalId);
  };

  const handleSaveForm = (submitStatus?: ProductStatus) => {
    if (!draft) return;
    const parsedOriginal =
      draft.originalPrice.trim() === '' ? undefined : Number(draft.originalPrice);
    const res = saveProduct({
      id: draft.id,
      name: draft.name,
      description: draft.description,
      gallery: draft.gallery,
      merchantId: draft.merchantId,
      shopId: draft.shopId,
      branchId: draft.branchId || undefined,
      verticalId: draft.verticalId,
      productCategoryId: draft.productCategoryId,
      productTypeId: draft.productTypeId,
      sku: draft.sku.trim() || undefined,
      basePrice: Number(draft.basePrice),
      originalPrice: parsedOriginal,
      currency: draft.currency,
      pricingModel: draft.pricingModel,
      inventoryModel: draft.inventoryModel,
      status: submitStatus ?? draft.status,
      featured: draft.featured,
      displayOrder: Number(draft.displayOrder) || 1,
      publishDate: draft.publishDate || undefined,
      dynamicDetails: draft.dynamicDetails,
      optionGroupIds: draft.optionGroupIds,
    });
    if (!res.ok) {
      setFormError(res.error || 'Could not save product.');
      return;
    }
    setBannerMsg(
      draft.id
        ? `Updated product "${res.data?.name.en}" (${res.data?.id}).`
        : `Created product "${res.data?.name.en}" (${res.data?.id}) as ${res.data?.status}.`
    );
    setView('list');
  };

  // PRODUCT DETAILS VIEW
  if (view === 'details' && selectedProductId) {
    const product = products.find((p) => p.id === selectedProductId);
    if (!product) {
      return (
        <PlatformEmptyState
          title="Product not found"
          action={
            <button
              type="button"
              onClick={() => setView('list')}
              className="px-4 py-2 rounded-lg bg-orange-500 text-white text-xs font-semibold cursor-pointer"
            >
              Back to List
            </button>
          }
        />
      );
    }

    const vert = verticals.find((v) => v.id === product.verticalId);
    const cat = productCategories.find((c) => c.id === product.productCategoryId);
    const pt = getProductTypeById(product.productTypeId);
    const merchant = merchants.find((m) => m.id === product.merchantId);
    const shop = shops.find((s) => s.id === product.shopId);
    const branch = product.branchId ? branches.find((b) => b.id === product.branchId) : undefined;
    const prodVariants = variants.filter((v) => v.productId === product.id);
    const attachedOptions = optionGroups.filter((g) => product.optionGroupIds.includes(g.id));
    const pricing = getProductPricing(product.id);
    const stkRows = stockInventory.filter((s) => s.productId === product.id);
    const dateRows = dateAvailability.filter((d) => d.productId === product.id);
    const slotRows = timeSlotAvailability.filter((t) => t.productId === product.id);

    return (
      <div className="space-y-5">
        <Phase1PageHeader
          title={`${product.name.en}`}
          subtitle={`${product.id}${product.sku ? ` · SKU ${product.sku}` : ''} · Updated ${product.updatedAt}`}
          backLabel="Back to Product Management List"
          onBack={() => setView('list')}
          actions={
            <>
              <button
                type="button"
                onClick={() => {
                  const res = duplicateProduct(product.id);
                  if (res.ok && res.data) {
                    setBannerMsg(`Duplicated "${product.name.en}" as ${res.data.id} (Draft).`);
                    setView('list');
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Duplicate</span>
              </button>
              <button
                type="button"
                onClick={() => openEdit(product)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Product</span>
              </button>
            </>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left summary card */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="aspect-[16/10] rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
              {product.gallery[0] ? (
                <SafeImage src={product.gallery[0]} alt={product.name.en} />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                  No primary image
                </div>
              )}
            </div>
            {product.gallery.length > 1 && (
              <div className="flex gap-2 overflow-x-auto">
                {product.gallery.map((g, i) => (
                  <div
                    key={`${i}-${g.slice(0, 18)}`}
                    className="w-16 h-12 rounded border border-slate-200 overflow-hidden shrink-0"
                  >
                    <SafeImage src={g} alt={`${product.name.en} ${i + 1}`} />
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <CatalogStatusBadge status={product.status} />
              {product.featured && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 border border-orange-200 text-[11px] font-semibold">
                  <Star className="w-3 h-3" /> Featured
                </span>
              )}
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium">
                {vert?.name.en}
              </span>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-200 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Merchant</span>
                <span className="font-semibold text-slate-900">{merchant?.businessName ?? product.merchantId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Shop / Branch</span>
                <span className="font-medium text-slate-800 text-right">
                  {shop?.name.en ?? product.shopId}
                  {branch ? ` · ${branch.branchName}` : ''}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Product Category</span>
                <span className="font-medium text-slate-800">{cat?.name.en ?? product.productCategoryId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Product Type</span>
                <span className="font-medium text-slate-800">{pt?.name.en ?? product.productTypeId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Display Order</span>
                <span className="font-mono tabular-nums text-slate-800">#{product.displayOrder}</span>
              </div>
            </div>
          </div>

          {/* Right specifications & module links */}
          <div className="lg:col-span-2 space-y-5">
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Multilingual Copy & Dynamic Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-[11px] font-semibold text-slate-500">English (EN)</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{product.name.en}</p>
                  <p className="text-slate-600 mt-1">{product.description.en || '—'}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-[11px] font-semibold text-slate-500">Khmer (KH)</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{product.name.km || '—'}</p>
                  <p className="text-slate-600 mt-1">{product.description.km || '—'}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-[11px] font-semibold text-slate-500">Chinese (CN)</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{product.name.zh || '—'}</p>
                  <p className="text-slate-600 mt-1">{product.description.zh || '—'}</p>
                </div>
              </div>

              {Object.keys(product.dynamicDetails).length > 0 && (
                <div className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                  {Object.entries(product.dynamicDetails).map(([k, v]) => (
                    <div key={k} className="px-3 py-2 rounded-lg border border-slate-200 bg-white">
                      <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                        {k}
                      </p>
                      <p className="font-medium text-slate-800 mt-0.5">
                        {Array.isArray(v) ? v.join(', ') : typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Pricing & Availability Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-slate-900 text-sm">Pricing Summary</h3>
                  {onNavigateSection && (
                    <button
                      type="button"
                      onClick={() => onNavigateSection('phase2_pricing')}
                      className="text-[11px] font-semibold text-orange-600 hover:underline cursor-pointer"
                    >
                      Manage Pricing
                    </button>
                  )}
                </div>
                <p className="text-xl font-display font-bold text-slate-900 tabular-nums">
                  {formatMoney(product.basePrice, product.currency)}
                  {product.originalPrice && (
                    <span className="ml-2 text-xs text-slate-400 line-through font-normal">
                      {formatMoney(product.originalPrice, product.currency)}
                    </span>
                  )}
                </p>
                <p className="text-xs text-slate-600">
                  Model: <strong className="text-slate-800">{product.pricingModel}</strong>
                </p>
                {pricing?.promotionPrice !== undefined && (
                  <p className="text-xs text-emerald-700 font-medium">
                    Active Promo: {formatMoney(pricing.promotionPrice, pricing.currency)} ({pricing.effectiveStartDate} → {pricing.effectiveEndDate})
                  </p>
                )}
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-slate-900 text-sm">
                    Inventory / Availability
                  </h3>
                  {onNavigateSection && (
                    <button
                      type="button"
                      onClick={() => onNavigateSection('phase2_inventory')}
                      className="text-[11px] font-semibold text-orange-600 hover:underline cursor-pointer"
                    >
                      Manage Inventory
                    </button>
                  )}
                </div>
                <p className="text-sm font-semibold text-slate-900">
                  {getProductAvailabilitySummary(product)}
                </p>
                <p className="text-xs text-slate-600">
                  Model: <strong className="text-slate-800">{product.inventoryModel}</strong>
                </p>
                <p className="text-[11px] text-slate-500">
                  {stkRows.length} stock record(s) · {dateRows.length} date schedule(s) · {slotRows.length} time-slot(s)
                </p>
              </div>
            </div>

            {/* Variants & Options */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-slate-900 text-sm">
                  Variants ({prodVariants.length}) & Options ({attachedOptions.length})
                </h3>
                <div className="flex items-center gap-3">
                  {onNavigateSection && (
                    <>
                      <button
                        type="button"
                        onClick={() => onNavigateSection('phase2_variants')}
                        className="text-[11px] font-semibold text-orange-600 hover:underline cursor-pointer"
                      >
                        Configure Variants
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigateSection('phase2_options')}
                        className="text-[11px] font-semibold text-orange-600 hover:underline cursor-pointer"
                      >
                        Manage Options
                      </button>
                    </>
                  )}
                </div>
              </div>

              {prodVariants.length > 0 ? (
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-500">
                        <th className="py-2 px-3">Variant</th>
                        <th className="py-2 px-3">SKU</th>
                        <th className="py-2 px-3">Final Price</th>
                        <th className="py-2 px-3">Stock</th>
                        <th className="py-2 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {prodVariants.map((v) => (
                        <tr key={v.id}>
                          <td className="py-2 px-3 font-medium text-slate-800">{v.label}</td>
                          <td className="py-2 px-3 font-mono text-[11px] text-slate-600">{v.sku}</td>
                          <td className="py-2 px-3 font-mono tabular-nums font-semibold text-slate-900">
                            {formatMoney(v.finalPrice, product.currency)}
                          </td>
                          <td className="py-2 px-3 font-mono tabular-nums text-slate-700">
                            {v.trackInventory ? v.stockQuantity ?? 0 : 'Untracked'}
                          </td>
                          <td className="py-2 px-3">
                            <CatalogStatusBadge status={v.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-slate-500">No variants configured for this product.</p>
              )}

              {attachedOptions.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200">
                  {attachedOptions.map((og) => (
                    <div
                      key={og.id}
                      className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs"
                    >
                      <p className="font-semibold text-slate-800">{og.name.en}</p>
                      <p className="text-[11px] text-slate-500">
                        {og.selectionType} · {og.required ? 'Required' : 'Optional'} ·{' '}
                        {og.values.length} choices
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // CREATE / EDIT 4-SECTION PRODUCT FORM
  if ((view === 'create' || view === 'edit') && draft) {
    const merchantShops = shops.filter((s) => s.merchantId === draft.merchantId);
    const shopBranches = branches.filter((b) => b.shopId === draft.shopId);
    const selectedVertical = verticals.find((v) => v.id === draft.verticalId);
    const eligibleCategories = productCategories.filter(
      (c) =>
        c.verticalId === draft.verticalId &&
        (c.status === 'Active' || c.id === draft.productCategoryId)
    );
    const eligibleTypes = productTypes.filter(
      (pt) =>
        pt.verticalIds.includes(draft.verticalId) &&
        (pt.status === 'Active' || pt.id === draft.productTypeId)
    );
    const selectedType = productTypes.find((pt) => pt.id === draft.productTypeId);
    const dynamicSchema = getDynamicFieldSchema(
      selectedVertical?.code,
      selectedType?.supportedFeatures ?? []
    );
    const categoryAttributes = attributes.filter(
      (a) =>
        a.verticalId === draft.verticalId &&
        a.status === 'Active' &&
        (a.applicableProductCategoryIds.length === 0 ||
          a.applicableProductCategoryIds.includes(draft.productCategoryId))
    );
    const compatibleOptionGroups = optionGroups.filter(
      (og) => og.verticalId === draft.verticalId && og.status === 'Active'
    );
    const currentVariants = draft.id ? variants.filter((v) => v.productId === draft.id) : [];

    return (
      <div className="space-y-5">
        <Phase1PageHeader
          title={view === 'create' ? 'Create Product / Service' : `Edit Product — ${draft.name.en || draft.id}`}
          subtitle="Unified 4-section catalog editor driven by Business Vertical, Product Category, and Product Type rules."
          backLabel="Back to Product Management List"
          onBack={() => setView('list')}
        />

        {formError && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
            {formError}
          </div>
        )}

        {verticalChangeWarning && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Vertical Switch Confirmation</p>
                <p className="mt-0.5">{verticalChangeWarning.message}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setVerticalChangeWarning(null)}
                className="px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Keep Current
              </button>
              <button
                type="button"
                onClick={() => applyVerticalChange(verticalChangeWarning.nextVerticalId)}
                className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
              >
                Switch & Refresh
              </button>
            </div>
          </div>
        )}

        {/* Section A – Basic Information */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-5">
          <div className="border-b border-slate-200 pb-3">
            <h2 className="font-display font-bold text-slate-900 text-sm">
              Section A – Basic Information
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Core identity, multilingual descriptions, merchant/shop ownership, and vertical classification.
            </p>
          </div>

          <MultilingualNameFields
            label="Product Name"
            value={draft.name}
            onChange={(name) => setDraft({ ...draft, name })}
            enPlaceholder="Enter product or service name"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Description (EN)
              </label>
              <textarea
                rows={2}
                value={draft.description.en}
                onChange={(e) =>
                  setDraft({ ...draft, description: { ...draft.description, en: e.target.value } })
                }
                placeholder="English summary..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Description (KH)
              </label>
              <textarea
                rows={2}
                value={draft.description.km}
                onChange={(e) =>
                  setDraft({ ...draft, description: { ...draft.description, km: e.target.value } })
                }
                placeholder="Khmer summary..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Description (CN)
              </label>
              <textarea
                rows={2}
                value={draft.description.zh}
                onChange={(e) =>
                  setDraft({ ...draft, description: { ...draft.description, zh: e.target.value } })
                }
                placeholder="Chinese summary..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>

          <ProductGalleryPicker
            images={draft.gallery}
            onChange={(gallery) => setDraft({ ...draft, gallery })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-200">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Product ID (Mock)
              </label>
              <input
                type="text"
                readOnly
                value={draft.id ?? 'Auto-assigned on save'}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono text-slate-500 bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Primary SKU (Optional)
              </label>
              <input
                type="text"
                value={draft.sku}
                onChange={(e) => setDraft({ ...draft, sku: e.target.value.toUpperCase() })}
                placeholder="e.g., FD-FRICE-01"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Merchant <span className="text-rose-500">*</span>
              </label>
              <select
                value={draft.merchantId}
                onChange={(e) => {
                  const nextMerch = e.target.value;
                  const firstShop = shops.find((s) => s.merchantId === nextMerch);
                  setDraft({
                    ...draft,
                    merchantId: nextMerch,
                    shopId: firstShop?.id ?? '',
                    branchId: '',
                  });
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                {merchants.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.businessName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Shop <span className="text-rose-500">*</span>
              </label>
              <select
                value={draft.shopId}
                onChange={(e) =>
                  setDraft({ ...draft, shopId: e.target.value, branchId: '' })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                {merchantShops.length === 0 && <option value="">No shops under merchant</option>}
                {merchantShops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name.en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Branch (Optional)
              </label>
              <select
                value={draft.branchId}
                onChange={(e) => setDraft({ ...draft, branchId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="">All Branches / HQ</option>
                {shopBranches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.branchName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Business Vertical <span className="text-rose-500">*</span>
              </label>
              <select
                value={draft.verticalId}
                onChange={(e) => handleVerticalSelectChange(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                {verticals.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name.en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Product Category <span className="text-rose-500">*</span>
              </label>
              <select
                value={draft.productCategoryId}
                onChange={(e) => setDraft({ ...draft, productCategoryId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="">Select category...</option>
                {eligibleCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name.en}
                    {c.status === 'Inactive' ? ' (Inactive)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Product Type <span className="text-rose-500">*</span>
              </label>
              <select
                value={draft.productTypeId}
                onChange={(e) => {
                  const nextPt = productTypes.find((t) => t.id === e.target.value);
                  setDraft({
                    ...draft,
                    productTypeId: e.target.value,
                    pricingModel: nextPt?.defaultPricingModel ?? draft.pricingModel,
                    inventoryModel: nextPt?.defaultInventoryModel ?? draft.inventoryModel,
                  });
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="">Select product type...</option>
                {eligibleTypes.map((pt) => (
                  <option key={pt.id} value={pt.id}>
                    {pt.name.en}
                    {pt.status === 'Inactive' ? ' (Disabled)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Section B – Product Details (Dynamic + Phase 1 Attributes) */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4">
          <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Section B – Product Details ({selectedVertical?.name.en} · {selectedType?.name.en ?? 'General'})
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Fields adjust dynamically by Business Vertical, Product Type capabilities, and Phase 1 Attributes.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {dynamicSchema.map((field) => (
              <div key={field.key}>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {field.label}
                </label>
                <input
                  type="text"
                  value={String(draft.dynamicDetails[field.key] ?? '')}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      dynamicDetails: {
                        ...draft.dynamicDetails,
                        [field.key]: e.target.value,
                      },
                    })
                  }
                  placeholder={field.placeholder}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            ))}
          </div>

          {categoryAttributes.length > 0 && (
            <div className="pt-3 border-t border-slate-200 space-y-2.5">
              <p className="text-xs font-semibold text-slate-700">
                Linked Phase 1 Category Attributes ({categoryAttributes.length})
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {categoryAttributes.map((attr) => {
                  const key = `attr_${attr.code}`;
                  const currentVal = draft.dynamicDetails[key];
                  return (
                    <div key={attr.id}>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        {attr.name.en} {attr.required ? '*' : ''}
                        {attr.unitLabel ? ` (${attr.unitLabel})` : ''}
                      </label>
                      {attr.type === 'boolean' ? (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              dynamicDetails: {
                                ...draft.dynamicDetails,
                                [key]: !Boolean(currentVal),
                              },
                            })
                          }
                          className={`w-full px-3 py-2 rounded-lg border text-xs font-semibold text-left cursor-pointer ${
                            currentVal
                              ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                              : 'border-slate-300 bg-white text-slate-700'
                          }`}
                        >
                          {currentVal ? 'Yes (Enabled)' : 'No'}
                        </button>
                      ) : attr.type === 'single_select' && attr.options.length > 0 ? (
                        <select
                          value={String(currentVal ?? attr.defaultValue ?? '')}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              dynamicDetails: {
                                ...draft.dynamicDetails,
                                [key]: e.target.value,
                              },
                            })
                          }
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                        >
                          <option value="">Select...</option>
                          {attr.options
                            .filter((o) => o.enabled)
                            .map((o) => (
                              <option key={o.id} value={o.value}>
                                {o.label}
                              </option>
                            ))}
                        </select>
                      ) : (
                        <input
                          type={attr.type === 'number' || attr.type === 'measurement' ? 'number' : 'text'}
                          value={String(currentVal ?? '')}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              dynamicDetails: {
                                ...draft.dynamicDetails,
                                [key]: e.target.value,
                              },
                            })
                          }
                          placeholder={attr.placeholder || attr.defaultValue || `Enter ${attr.name.en}`}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Section C – Product Configuration */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-5">
          <div className="border-b border-slate-200 pb-3">
            <h2 className="font-display font-bold text-slate-900 text-sm">
              Section C – Product Configuration
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Connect Variants, Options & Add-ons, Pricing Models, and Inventory / Availability behavior.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Pricing & Inventory Configuration */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">Pricing & Inventory Model</span>
                {onNavigateSection && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigateSection('phase2_pricing')}
                      className="text-[11px] font-semibold text-orange-600 hover:underline cursor-pointer"
                    >
                      Pricing Rules →
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigateSection('phase2_inventory')}
                      className="text-[11px] font-semibold text-orange-600 hover:underline cursor-pointer"
                    >
                      Inventory →
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Pricing Model
                  </label>
                  <select
                    value={draft.pricingModel}
                    onChange={(e) =>
                      setDraft({ ...draft, pricingModel: e.target.value as PricingModelType })
                    }
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    {ALL_PRICING_MODELS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Inventory / Availability Model
                  </label>
                  <select
                    value={draft.inventoryModel}
                    onChange={(e) =>
                      setDraft({ ...draft, inventoryModel: e.target.value as InventoryModelType })
                    }
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    {ALL_INVENTORY_MODELS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Base Price <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={draft.basePrice}
                    onChange={(e) => setDraft({ ...draft, basePrice: Number(e.target.value) })}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs font-mono bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Original Price
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={draft.originalPrice}
                    onChange={(e) => setDraft({ ...draft, originalPrice: e.target.value })}
                    placeholder="Optional"
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs font-mono bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Currency
                  </label>
                  <select
                    value={draft.currency}
                    onChange={(e) =>
                      setDraft({ ...draft, currency: e.target.value as 'USD' | 'KHR' })
                    }
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="KHR">KHR (៛)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Variants & Options & Add-ons summary */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">
                  Options & Add-ons ({draft.optionGroupIds.length} attached)
                </span>
                <div className="flex items-center gap-2">
                  {onNavigateSection && (
                    <>
                      <button
                        type="button"
                        onClick={() => onNavigateSection('phase2_variants')}
                        className="text-[11px] font-semibold text-orange-600 hover:underline cursor-pointer"
                      >
                        Variants ({currentVariants.length}) →
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigateSection('phase2_options')}
                        className="text-[11px] font-semibold text-orange-600 hover:underline cursor-pointer"
                      >
                        Option Groups →
                      </button>
                    </>
                  )}
                </div>
              </div>

              {compatibleOptionGroups.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No active Option Groups found for {selectedVertical?.name.en}. You can create one in Options & Add-ons.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {compatibleOptionGroups.map((og) => {
                    const checked = draft.optionGroupIds.includes(og.id);
                    return (
                      <button
                        key={og.id}
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            optionGroupIds: checked
                              ? draft.optionGroupIds.filter((id) => id !== og.id)
                              : [...draft.optionGroupIds, og.id],
                          })
                        }
                        className={`px-3 py-2 rounded-lg border text-left text-xs cursor-pointer transition-colors ${
                          checked
                            ? 'border-orange-500 bg-orange-50 text-orange-900 font-semibold'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <p className="truncate">{og.name.en}</p>
                        <p className="text-[10px] text-slate-500 font-normal">
                          {og.selectionType} · {og.values.length} values
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Section D – Publishing */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4">
          <div className="border-b border-slate-200 pb-3">
            <h2 className="font-display font-bold text-slate-900 text-sm">
              Section D – Publishing
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Control visibility, featured homepage/catalog ranking, and publish schedule.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={draft.status}
                onChange={(e) => setDraft({ ...draft, status: e.target.value as ProductStatus })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="Draft">Draft</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Archived">Archived</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Display Order
              </label>
              <input
                type="number"
                min="1"
                value={draft.displayOrder}
                onChange={(e) => setDraft({ ...draft, displayOrder: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Publish Date
              </label>
              <input
                type="date"
                value={draft.publishDate}
                onChange={(e) => setDraft({ ...draft, publishDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div>
              <button
                type="button"
                onClick={() => setDraft({ ...draft, featured: !draft.featured })}
                className={`w-full px-3 py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  draft.featured
                    ? 'border-orange-500 bg-orange-50 text-orange-700'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{draft.featured ? 'Featured Product: Yes' : 'Featured Product: No'}</span>
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setView('list')}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleSaveForm('Draft')}
              className="px-4 py-2 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-xs font-semibold text-amber-800 cursor-pointer"
            >
              Save as Draft
            </button>
            <button
              type="button"
              onClick={() => handleSaveForm()}
              className="px-5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
            >
              {view === 'create' ? 'Save Product' : 'Save Changes'}
            </button>
          </div>
        </section>
      </div>
    );
  }

  // PRODUCT MANAGEMENT LIST VIEW
  const allVisibleSelected =
    paginatedProducts.length > 0 &&
    paginatedProducts.every((p) => selectedIds.includes(p.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(paginatedProducts.map((p) => p.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...paginatedProducts.map((p) => p.id)]);
      setSelectedIds(Array.from(merged));
    }
  };

  const toggleRowSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div>
      <Phase1PageHeader
        title="Product Management"
        subtitle="One shared Product & Service Catalog across Food, Drinks, Hotel, Mall, Tours, Sports, and SPA."
        actions={
          <>
            <button
              type="button"
              onClick={triggerSimulatedRefresh}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <Loader2 className={`w-3.5 h-3.5 ${simulatedLoading ? 'animate-spin' : ''}`} />
              <span>Simulate Sync</span>
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Product</span>
            </button>
          </>
        }
      />

      {bannerMsg && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 flex items-center justify-between text-xs text-emerald-800">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            {bannerMsg}
          </span>
          <button
            type="button"
            onClick={() => setBannerMsg('')}
            className="font-semibold hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Multi-Facet Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
          <div className="relative md:col-span-2">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by Product Name, Product ID, or SKU..."
              className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          <select
            value={verticalFilter}
            onChange={(e) => {
              setVerticalFilter(e.target.value);
              setCategoryFilter('ALL');
              setPage(1);
            }}
            aria-label="Filter by Business Vertical"
            className="px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
          >
            <option value="ALL">All Verticals</option>
            {verticals.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name.en}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'ALL' | ProductStatus);
              setPage(1);
            }}
            aria-label="Filter by Status"
            className="px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Draft">Draft</option>
            <option value="Inactive">Inactive</option>
            <option value="Archived">Archived</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <select
            value={merchantFilter}
            onChange={(e) => {
              setMerchantFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by Merchant"
            className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-800 bg-white"
          >
            <option value="ALL">All Merchants</option>
            {merchants.map((m) => (
              <option key={m.id} value={m.id}>
                {m.businessName}
              </option>
            ))}
          </select>

          <select
            value={shopFilter}
            onChange={(e) => {
              setShopFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by Shop"
            className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-800 bg-white"
          >
            <option value="ALL">All Shops</option>
            {shops.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name.en}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by Product Category"
            className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-800 bg-white"
          >
            <option value="ALL">All Categories</option>
            {filterCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name.en}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by Product Type"
            className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-800 bg-white"
          >
            <option value="ALL">All Product Types</option>
            {productTypes.map((pt) => (
              <option key={pt.id} value={pt.id}>
                {pt.name.en}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            aria-label="Updated from date"
            className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-700 bg-white"
          />

          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              aria-label="Updated to date"
              className="flex-1 min-w-0 px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-700 bg-white"
            />
            <button
              type="button"
              onClick={resetFilters}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-semibold text-slate-600 cursor-pointer shrink-0"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="mb-4 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-orange-900 tabular-nums">
            {selectedIds.length} product(s) selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                bulkUpdateProductStatus(selectedIds, 'Active');
                setBannerMsg(`Activated ${selectedIds.length} selected product(s).`);
                setSelectedIds([]);
              }}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
            >
              Bulk Activate
            </button>
            <button
              type="button"
              onClick={() => {
                bulkUpdateProductStatus(selectedIds, 'Inactive');
                setBannerMsg(`Deactivated ${selectedIds.length} selected product(s).`);
                setSelectedIds([]);
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-800 text-white font-semibold cursor-pointer"
            >
              Bulk Deactivate
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {simulatedLoading ? (
        <PlatformLoadingState label="Syncing shared catalog records..." />
      ) : filteredProducts.length === 0 ? (
        <PlatformEmptyState
          title="No products or services found"
          description="No catalog records match your current search or filter criteria."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
            >
              Clear All Filters
            </button>
          }
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-3 w-8">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all products on page"
                      className="rounded border-slate-300 text-orange-500 focus:ring-orange-500"
                    />
                  </th>
                  <th className="py-3 px-3">Image</th>
                  <th className="py-3 px-3">Product Name</th>
                  <th className="py-3 px-3">Product ID</th>
                  <th className="py-3 px-3">Merchant</th>
                  <th className="py-3 px-3">Shop / Branch</th>
                  <th className="py-3 px-3">Vertical</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Product Type</th>
                  <th className="py-3 px-3">Price</th>
                  <th className="py-3 px-3">Inventory / Availability</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Updated At</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {paginatedProducts.map((p) => {
                  const vert = verticals.find((v) => v.id === p.verticalId);
                  const cat = productCategories.find((c) => c.id === p.productCategoryId);
                  const pt = getProductTypeById(p.productTypeId);
                  const merch = merchants.find((m) => m.id === p.merchantId);
                  const shop = shops.find((s) => s.id === p.shopId);
                  const branch = p.branchId
                    ? branches.find((b) => b.id === p.branchId)
                    : undefined;
                  const checked = selectedIds.includes(p.id);
                  const rule = getProductPricing(p.id);

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRowSelect(p.id)}
                          aria-label={`Select ${p.name.en}`}
                          className="rounded border-slate-300 text-orange-500 focus:ring-orange-500"
                        />
                      </td>
                      <td className="py-3 px-3">
                        <div className="w-11 h-9 rounded-lg border border-slate-200 bg-slate-100 overflow-hidden shrink-0">
                          {p.gallery[0] ? (
                            <SafeImage src={p.gallery[0]} alt={p.name.en} />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-400">
                              N/A
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 min-w-[180px]">
                        <button
                          type="button"
                          onClick={() => openDetails(p)}
                          className="font-semibold text-slate-900 hover:text-orange-600 text-left cursor-pointer"
                        >
                          {p.name.en}
                        </button>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          {p.featured && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-orange-50 text-orange-700 text-[10px] font-semibold">
                              <Star className="w-2.5 h-2.5" /> Featured
                            </span>
                          )}
                          <span className="text-[10px] text-slate-400 truncate max-w-[140px]">
                            {p.name.zh || p.name.km}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <p className="font-mono font-semibold text-slate-800">{p.id}</p>
                        {p.sku && (
                          <p className="font-mono text-[10px] text-slate-400">{p.sku}</p>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-slate-700">
                        {merch?.businessName ?? p.merchantId}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <p className="text-slate-800 font-medium">{shop?.name.en ?? p.shopId}</p>
                        {branch && <p className="text-[11px] text-slate-500">{branch.branchName}</p>}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium">
                          {vert?.name.en ?? p.verticalId}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-slate-700">
                        {cat?.name.en ?? p.productCategoryId}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-slate-700">
                        {pt?.name.en ?? p.productTypeId}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap font-mono tabular-nums">
                        <p className="font-semibold text-slate-900">
                          {formatMoney(p.basePrice, p.currency)}
                        </p>
                        {rule?.promotionPrice !== undefined && (
                          <p className="text-[10px] text-emerald-700">
                            Promo {formatMoney(rule.promotionPrice, p.currency)}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-[11px] text-slate-700">
                        <p className="font-medium">{getProductAvailabilitySummary(p)}</p>
                        <p className="text-[10px] text-slate-400">{p.inventoryModel}</p>
                      </td>
                      <td className="py-3 px-3">
                        <CatalogStatusBadge status={p.status} />
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap font-mono text-[11px] text-slate-500">
                        {p.updatedAt}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            title="View Details"
                            onClick={() => openDetails(p)}
                            className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Edit Product"
                            onClick={() => openEdit(p)}
                            className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Duplicate Product"
                            onClick={() => {
                              const res = duplicateProduct(p.id);
                              if (res.ok && res.data) {
                                setBannerMsg(`Duplicated "${p.name.en}" as ${res.data.id} (Draft).`);
                              }
                            }}
                            className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title={p.status === 'Active' ? 'Deactivate' : 'Activate'}
                            onClick={() => {
                              const next = p.status === 'Active' ? 'Inactive' : 'Active';
                              setProductStatus(p.id, next);
                              setBannerMsg(`"${p.name.en}" marked as ${next}.`);
                            }}
                            className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                          {p.status !== 'Archived' && (
                            <button
                              type="button"
                              title="Archive Product"
                              onClick={() => setArchiveTarget(p)}
                              className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-600 text-slate-500 cursor-pointer"
                            >
                              <Archive className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <PlatformPagination
            page={safePage}
            pageSize={pageSize}
            total={filteredProducts.length}
            onPageChange={setPage}
          />
        </div>
      )}

      <PlatformConfirmDialog
        open={Boolean(archiveTarget)}
        title="Archive Product"
        description={
          archiveTarget
            ? `Archive "${archiveTarget.name.en}" (${archiveTarget.id})? Archived products remain preserved in catalog history without appearing in active storefronts.`
            : ''
        }
        confirmLabel="Archive Product"
        tone="danger"
        onCancel={() => setArchiveTarget(null)}
        onConfirm={() => {
          if (archiveTarget) {
            setProductStatus(archiveTarget.id, 'Archived');
            setBannerMsg(`Archived "${archiveTarget.name.en}" (${archiveTarget.id}).`);
          }
          setArchiveTarget(null);
        }}
      />
    </div>
  );
};
