import React, { createContext, useContext, useMemo, useState } from 'react';
import {
  INITIAL_ADJUSTMENT_LOGS,
  INITIAL_CATALOG_PRODUCTS,
  INITIAL_DATE_AVAILABILITY,
  INITIAL_INVENTORY_TRENDS,
  INITIAL_OPTION_GROUPS,
  INITIAL_PRICING_RULES,
  INITIAL_PRODUCT_TYPES,
  INITIAL_STOCK_INVENTORY,
  INITIAL_TIME_SLOT_AVAILABILITY,
  INITIAL_VARIANT_GROUPS,
  INITIAL_VARIANT_ITEMS,
} from '../data/platformCatalogPhase2Seed';
import {
  AvailabilityStatusLabel,
  CatalogProduct,
  CatalogProductType,
  DateAvailabilityRecord,
  InventoryAdjustmentLog,
  InventoryAdjustmentType,
  InventoryStockRecord,
  InventoryTrendPoint,
  ProductOptionGroup,
  ProductPricingRule,
  ProductStatus,
  ProductVariantGroup,
  ProductVariantItem,
  StockStatusLabel,
  TimeSlotAvailabilityRecord,
} from '../types/platformCatalogPhase2';
import { usePhase1Config } from './PlatformConfigPhase1Context';

export interface CatalogMutationResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

interface PlatformCatalogPhase2ContextValue {
  productTypes: CatalogProductType[];
  products: CatalogProduct[];
  variantGroups: ProductVariantGroup[];
  variants: ProductVariantItem[];
  optionGroups: ProductOptionGroup[];
  pricingRules: ProductPricingRule[];
  stockInventory: InventoryStockRecord[];
  dateAvailability: DateAvailabilityRecord[];
  timeSlotAvailability: TimeSlotAvailabilityRecord[];
  adjustmentLogs: InventoryAdjustmentLog[];
  inventoryTrends: InventoryTrendPoint[];

  // Helpers
  getProductTypeById: (id: string) => CatalogProductType | undefined;
  getProductById: (id: string) => CatalogProduct | undefined;
  getProductVariants: (productId: string) => ProductVariantItem[];
  getProductPricing: (productId: string) => ProductPricingRule | undefined;
  getStockStatus: (rec: InventoryStockRecord) => StockStatusLabel;
  getProductAvailabilitySummary: (product: CatalogProduct) => string;

  // Module 2: Product Types
  saveProductType: (
    input: Omit<CatalogProductType, 'id' | 'updatedAt'> & { id?: string }
  ) => CatalogMutationResult<CatalogProductType>;
  toggleProductTypeStatus: (id: string) => void;

  // Module 1: Product Management
  saveProduct: (
    input: Omit<CatalogProduct, 'id' | 'updatedAt'> & { id?: string }
  ) => CatalogMutationResult<CatalogProduct>;
  duplicateProduct: (id: string) => CatalogMutationResult<CatalogProduct>;
  setProductStatus: (id: string, status: ProductStatus) => void;
  bulkUpdateProductStatus: (ids: string[], status: ProductStatus) => void;

  // Module 3: Product Variants
  saveVariantGroup: (
    productId: string,
    name: string,
    values: string[],
    groupId?: string
  ) => CatalogMutationResult;
  deleteVariantGroup: (groupId: string) => void;
  generateVariantMatrix: (
    productId: string,
    trackInventory: boolean,
    defaultStock: number
  ) => CatalogMutationResult<number>;
  saveVariantItem: (
    input: Omit<ProductVariantItem, 'id' | 'finalPrice'> & { id?: string }
  ) => CatalogMutationResult<ProductVariantItem>;
  toggleVariantStatus: (id: string) => void;
  deleteVariantItem: (id: string) => void;

  // Module 4: Options & Add-ons
  saveOptionGroup: (
    input: Omit<ProductOptionGroup, 'id' | 'updatedAt'> & {
      id?: string;
      assignedProductIds?: string[];
    }
  ) => CatalogMutationResult<ProductOptionGroup>;
  toggleOptionGroupStatus: (id: string) => void;
  assignOptionGroupToProducts: (optionGroupId: string, productIds: string[]) => void;

  // Module 5: Pricing Management
  savePricingRule: (
    input: Omit<ProductPricingRule, 'id' | 'updatedAt'> & { id?: string }
  ) => CatalogMutationResult<ProductPricingRule>;
  duplicatePricingRule: (id: string) => CatalogMutationResult<ProductPricingRule>;
  togglePricingRuleStatus: (id: string) => void;

  // Module 6: Inventory & Availability
  toggleStockTracking: (stockId: string) => void;
  adjustStockQuantity: (params: {
    stockId: string;
    adjustmentType: InventoryAdjustmentType;
    quantity: number;
    reason: string;
    notes: string;
  }) => CatalogMutationResult;
  saveDateAvailability: (
    input: Omit<DateAvailabilityRecord, 'id' | 'updatedAt' | 'status'> & { id?: string }
  ) => CatalogMutationResult<DateAvailabilityRecord>;
  adjustDateCapacity: (params: {
    recordId: string;
    adjustmentType: InventoryAdjustmentType;
    quantity: number;
    reason: string;
    notes: string;
  }) => CatalogMutationResult;
  saveTimeSlotAvailability: (
    input: Omit<TimeSlotAvailabilityRecord, 'id' | 'updatedAt' | 'status'> & { id?: string }
  ) => CatalogMutationResult<TimeSlotAvailabilityRecord>;
  adjustTimeSlotCapacity: (params: {
    recordId: string;
    adjustmentType: InventoryAdjustmentType;
    quantity: number;
    reason: string;
    notes: string;
  }) => CatalogMutationResult;
}

const PlatformCatalogPhase2Context = createContext<PlatformCatalogPhase2ContextValue | null>(null);

function nowTimestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function normalizeCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_')
    .replace(/[^A-Z0-9_-]/g, '');
}

function nextPrefixedId(prefix: string, ids: string[], fallbackStart = 6000): string {
  const nums = ids
    .map((id) => {
      const m = id.match(/(\d+)$/);
      return m ? Number(m[1]) : 0;
    })
    .filter((n) => !Number.isNaN(n));
  const max = nums.length ? Math.max(...nums) : fallbackStart;
  return `${prefix}${max + 1}`;
}

function deriveAvailabilityStatus(total: number, reserved: number): AvailabilityStatusLabel {
  if (total <= 0) return 'Unavailable';
  const remaining = total - reserved;
  if (remaining <= 0) return 'Fully Booked';
  if (remaining <= Math.max(2, Math.floor(total * 0.2))) return 'Limited';
  return 'Available';
}

export const PlatformCatalogPhase2Provider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { verticals, productCategories } = usePhase1Config();

  const [productTypes, setProductTypes] = useState<CatalogProductType[]>(INITIAL_PRODUCT_TYPES);
  const [products, setProducts] = useState<CatalogProduct[]>(INITIAL_CATALOG_PRODUCTS);
  const [variantGroups, setVariantGroups] =
    useState<ProductVariantGroup[]>(INITIAL_VARIANT_GROUPS);
  const [variants, setVariants] = useState<ProductVariantItem[]>(INITIAL_VARIANT_ITEMS);
  const [optionGroups, setOptionGroups] = useState<ProductOptionGroup[]>(INITIAL_OPTION_GROUPS);
  const [pricingRules, setPricingRules] = useState<ProductPricingRule[]>(INITIAL_PRICING_RULES);
  const [stockInventory, setStockInventory] =
    useState<InventoryStockRecord[]>(INITIAL_STOCK_INVENTORY);
  const [dateAvailability, setDateAvailability] = useState<DateAvailabilityRecord[]>(
    INITIAL_DATE_AVAILABILITY
  );
  const [timeSlotAvailability, setTimeSlotAvailability] = useState<TimeSlotAvailabilityRecord[]>(
    INITIAL_TIME_SLOT_AVAILABILITY
  );
  const [adjustmentLogs, setAdjustmentLogs] =
    useState<InventoryAdjustmentLog[]>(INITIAL_ADJUSTMENT_LOGS);
  const [inventoryTrends] = useState<InventoryTrendPoint[]>(INITIAL_INVENTORY_TRENDS);

  const getProductTypeById = (id: string) => productTypes.find((pt) => pt.id === id);
  const getProductById = (id: string) => products.find((p) => p.id === id);
  const getProductVariants = (productId: string) =>
    variants.filter((v) => v.productId === productId);
  const getProductPricing = (productId: string) =>
    pricingRules.find((r) => r.productId === productId && r.status === 'Active') ??
    pricingRules.find((r) => r.productId === productId);

  const getStockStatus = (rec: InventoryStockRecord): StockStatusLabel => {
    if (!rec.trackingEnabled) return 'Untracked';
    if (rec.availableQuantity <= 0) return 'Out of Stock';
    if (rec.availableQuantity <= rec.lowStockThreshold) return 'Low Stock';
    return 'In Stock';
  };

  const getProductAvailabilitySummary = (product: CatalogProduct): string => {
    if (product.inventoryModel === 'Date-based Availability') {
      const records = dateAvailability.filter((d) => d.productId === product.id);
      if (records.length === 0) return 'Date schedule pending';
      const openUnits = records.reduce(
        (acc, r) => acc + Math.max(0, r.totalCapacity - r.reservedCount),
        0
      );
      return `${openUnits} open across ${records.length} date(s)`;
    }
    if (product.inventoryModel === 'Time-slot Availability') {
      const slots = timeSlotAvailability.filter((t) => t.productId === product.id);
      if (slots.length === 0) return 'Time-slots pending';
      const openSlots = slots.reduce(
        (acc, s) => acc + Math.max(0, s.capacity - s.reservedSlots),
        0
      );
      return `${openSlots} slots open (${slots.length} windows)`;
    }
    const prodVariants = variants.filter((v) => v.productId === product.id && v.trackInventory);
    if (prodVariants.length > 0) {
      const total = prodVariants.reduce((sum, v) => sum + (v.stockQuantity ?? 0), 0);
      return `${total} units (${prodVariants.length} variants)`;
    }
    const stk = stockInventory.find((s) => s.productId === product.id);
    if (!stk) return 'Untracked';
    if (!stk.trackingEnabled) return 'Unlimited (Untracked)';
    return `${stk.availableQuantity} in stock`;
  };

  // Module 2: Product Types
  const saveProductType: PlatformCatalogPhase2ContextValue['saveProductType'] = (input) => {
    const enName = input.name.en.trim();
    const code = normalizeCode(input.code);
    if (!enName) return { ok: false, error: 'Product Type Name (English) is required.' };
    if (!code) return { ok: false, error: 'Product Type Code is required.' };
    if (input.verticalIds.length === 0) {
      return { ok: false, error: 'Assign at least one Business Vertical.' };
    }
    const dup = productTypes.find((t) => t.code.toUpperCase() === code && t.id !== input.id);
    if (dup) {
      return { ok: false, error: `Type Code "${code}" is already used by "${dup.name.en}".` };
    }

    const updatedAt = nowTimestamp();
    if (input.id) {
      let updated: CatalogProductType | undefined;
      setProductTypes((prev) =>
        prev.map((t) => {
          if (t.id !== input.id) return t;
          updated = {
            ...t,
            ...input,
            id: t.id,
            code,
            name: {
              en: enName,
              km: input.name.km.trim(),
              zh: input.name.zh.trim(),
            },
            description: input.description.trim(),
            updatedAt,
          };
          return updated;
        })
      );
      return { ok: true, data: updated };
    }

    const id = `ptype_${code.toLowerCase()}_${Date.now().toString(36).slice(-4)}`;
    const created: CatalogProductType = {
      ...input,
      id,
      code,
      name: {
        en: enName,
        km: input.name.km.trim(),
        zh: input.name.zh.trim(),
      },
      description: input.description.trim(),
      updatedAt,
    };
    setProductTypes((prev) => [...prev, created]);
    return { ok: true, data: created };
  };

  const toggleProductTypeStatus = (id: string) => {
    const ts = nowTimestamp();
    setProductTypes((prev) =>
      prev.map((t) =>
        t.id === id
          ? { ...t, status: t.status === 'Active' ? 'Inactive' : 'Active', updatedAt: ts }
          : t
      )
    );
  };

  // Module 1: Products
  const saveProduct: PlatformCatalogPhase2ContextValue['saveProduct'] = (input) => {
    const enName = input.name.en.trim();
    if (!enName) return { ok: false, error: 'Product Name (English) is required.' };
    if (!input.verticalId) return { ok: false, error: 'Business Vertical is required.' };
    const vert = verticals.find((v) => v.id === input.verticalId);
    if (!vert) return { ok: false, error: 'Selected Business Vertical does not exist.' };

    const cat = productCategories.find((c) => c.id === input.productCategoryId);
    if (!cat || cat.verticalId !== input.verticalId) {
      return {
        ok: false,
        error: 'Product Category must belong to the selected Business Vertical.',
      };
    }

    const existing = input.id ? products.find((p) => p.id === input.id) : undefined;
    if ((!existing || existing.productCategoryId !== cat.id) && cat.status !== 'Active') {
      return {
        ok: false,
        error: `Product Category "${cat.name.en}" is Inactive and cannot be assigned to a new product.`,
      };
    }

    const pt = productTypes.find((t) => t.id === input.productTypeId);
    if (!pt || !pt.verticalIds.includes(input.verticalId)) {
      return {
        ok: false,
        error: 'Selected Product Type is not applicable to the chosen Business Vertical.',
      };
    }
    if ((!existing || existing.productTypeId !== pt.id) && pt.status !== 'Active') {
      return {
        ok: false,
        error: `Product Type "${pt.name.en}" is Disabled and cannot be selected for new products.`,
      };
    }

    if (Number.isNaN(input.basePrice) || input.basePrice < 0) {
      return { ok: false, error: 'Product Base Price must be valid and non-negative.' };
    }
    if (
      input.originalPrice !== undefined &&
      (Number.isNaN(input.originalPrice) || input.originalPrice < 0)
    ) {
      return { ok: false, error: 'Original Price cannot be negative.' };
    }

    const cleanSku = input.sku ? normalizeCode(input.sku) : undefined;
    if (cleanSku) {
      const dupProd = products.find(
        (p) => p.sku && p.sku.toUpperCase() === cleanSku && p.id !== input.id
      );
      const dupVar = variants.find((v) => v.sku.toUpperCase() === cleanSku);
      if (dupProd || dupVar) {
        return {
          ok: false,
          error: `SKU "${cleanSku}" must be unique across products and variants.`,
        };
      }
    }

    const updatedAt = nowTimestamp();
    if (input.id) {
      let updated: CatalogProduct | undefined;
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== input.id) return p;
          updated = {
            ...p,
            ...input,
            id: p.id,
            sku: cleanSku,
            name: {
              en: enName,
              km: input.name.km.trim(),
              zh: input.name.zh.trim(),
            },
            description: {
              en: input.description.en.trim(),
              km: input.description.km.trim(),
              zh: input.description.zh.trim(),
            },
            updatedAt,
          };
          return updated;
        })
      );

      // Sync base price & model to primary pricing rule if present
      setPricingRules((prev) =>
        prev.map((r) =>
          r.productId === input.id
            ? {
                ...r,
                basePrice: input.basePrice,
                originalPrice: input.originalPrice,
                pricingModel: input.pricingModel,
                currency: input.currency,
                updatedAt,
              }
            : r
        )
      );
      return { ok: true, data: updated };
    }

    const newId = nextPrefixedId('PRD-', products.map((p) => p.id), 6000);
    const created: CatalogProduct = {
      ...input,
      id: newId,
      sku: cleanSku || `${vert.code}-${newId.replace('PRD-', '')}`,
      name: {
        en: enName,
        km: input.name.km.trim(),
        zh: input.name.zh.trim(),
      },
      description: {
        en: input.description.en.trim(),
        km: input.description.km.trim(),
        zh: input.description.zh.trim(),
      },
      updatedAt,
    };
    setProducts((prev) => [created, ...prev]);

    // Auto-seed linked pricing rule
    const newPricingId = nextPrefixedId('prc_', pricingRules.map((r) => r.id), 10);
    setPricingRules((prev) => [
      {
        id: newPricingId,
        productId: newId,
        pricingModel: created.pricingModel,
        basePrice: created.basePrice,
        originalPrice: created.originalPrice,
        currency: created.currency,
        quantityTiers: [],
        dateRates: [],
        effectiveStartDate: '2026-12-14',
        effectiveEndDate: '2027-03-31',
        status: 'Active',
        updatedAt,
      },
      ...prev,
    ]);

    // Auto-seed matching inventory / availability record
    if (created.inventoryModel === 'Stock Inventory') {
      const stkId = nextPrefixedId('stk_', stockInventory.map((s) => s.id), 10);
      setStockInventory((prev) => [
        {
          id: stkId,
          productId: newId,
          sku: created.sku || `${newId}-SKU`,
          trackingEnabled: pt.supportedFeatures.includes('Stock Inventory'),
          availableQuantity: 25,
          reservedQuantity: 0,
          lowStockThreshold: 5,
          updatedAt,
        },
        ...prev,
      ]);
    } else if (created.inventoryModel === 'Date-based Availability') {
      const davId = nextPrefixedId('dav_', dateAvailability.map((d) => d.id), 10);
      setDateAvailability((prev) => [
        {
          id: davId,
          productId: newId,
          verticalId: created.verticalId,
          unitLabel: created.name.en,
          date: '2026-12-20',
          totalCapacity: 10,
          reservedCount: 0,
          status: 'Available',
          updatedAt,
        },
        ...prev,
      ]);
    } else if (created.inventoryModel === 'Time-slot Availability') {
      const tsId = nextPrefixedId('ts_', timeSlotAvailability.map((t) => t.id), 10);
      setTimeSlotAvailability((prev) => [
        {
          id: tsId,
          productId: newId,
          verticalId: created.verticalId,
          date: '2026-12-20',
          timeSlot: '10:00 – 11:00',
          capacity: 4,
          reservedSlots: 0,
          status: 'Available',
          updatedAt,
        },
        ...prev,
      ]);
    }

    return { ok: true, data: created };
  };

  const duplicateProduct = (id: string): CatalogMutationResult<CatalogProduct> => {
    const src = products.find((p) => p.id === id);
    if (!src) return { ok: false, error: 'Source product not found.' };
    const newId = nextPrefixedId('PRD-', products.map((p) => p.id), 6000);
    const updatedAt = nowTimestamp();
    const copy: CatalogProduct = {
      ...src,
      id: newId,
      name: {
        en: `${src.name.en} (Copy)`,
        km: src.name.km ? `${src.name.km} (ចម្លង)` : '',
        zh: src.name.zh ? `${src.name.zh} (副本)` : '',
      },
      sku: src.sku ? `${src.sku}-COPY-${newId.slice(-2)}` : undefined,
      status: 'Draft',
      featured: false,
      updatedAt,
    };
    setProducts((prev) => [copy, ...prev]);
    const srcPricing = pricingRules.find((r) => r.productId === id);
    if (srcPricing) {
      setPricingRules((prev) => [
        {
          ...srcPricing,
          id: nextPrefixedId('prc_', prev.map((r) => r.id), 20),
          productId: newId,
          updatedAt,
        },
        ...prev,
      ]);
    }
    return { ok: true, data: copy };
  };

  const setProductStatus = (id: string, status: ProductStatus) => {
    const updatedAt = nowTimestamp();
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, status, updatedAt } : p)));
  };

  const bulkUpdateProductStatus = (ids: string[], status: ProductStatus) => {
    const idSet = new Set(ids);
    const updatedAt = nowTimestamp();
    setProducts((prev) => prev.map((p) => (idSet.has(p.id) ? { ...p, status, updatedAt } : p)));
  };

  // Module 3: Variants
  const saveVariantGroup: PlatformCatalogPhase2ContextValue['saveVariantGroup'] = (
    productId,
    name,
    values,
    groupId
  ) => {
    const cleanName = name.trim();
    const cleanValues = Array.from(new Set(values.map((v) => v.trim()).filter(Boolean)));
    if (!cleanName) return { ok: false, error: 'Variant Group Name is required.' };
    if (cleanValues.length === 0) {
      return { ok: false, error: 'Add at least one variant value.' };
    }
    const dup = variantGroups.find(
      (g) =>
        g.productId === productId &&
        g.name.toLowerCase() === cleanName.toLowerCase() &&
        g.id !== groupId
    );
    if (dup) {
      return { ok: false, error: `Variant group "${cleanName}" already exists on this product.` };
    }

    if (groupId) {
      setVariantGroups((prev) =>
        prev.map((g) => (g.id === groupId ? { ...g, name: cleanName, values: cleanValues } : g))
      );
    } else {
      const id = `vg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      setVariantGroups((prev) => [...prev, { id, productId, name: cleanName, values: cleanValues }]);
    }
    return { ok: true };
  };

  const deleteVariantGroup = (groupId: string) => {
    setVariantGroups((prev) => prev.filter((g) => g.id !== groupId));
  };

  const generateVariantMatrix: PlatformCatalogPhase2ContextValue['generateVariantMatrix'] = (
    productId,
    trackInventory,
    defaultStock
  ) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return { ok: false, error: 'Product not found.' };
    if (defaultStock < 0) return { ok: false, error: 'Default stock cannot be negative.' };
    const prodGroups = variantGroups.filter((g) => g.productId === productId && g.values.length > 0);
    if (prodGroups.length === 0) {
      return { ok: false, error: 'Create at least one Variant Group with values first.' };
    }

    // Cartesian product
    let combos: Record<string, string>[] = [{}];
    for (const grp of prodGroups) {
      const next: Record<string, string>[] = [];
      for (const base of combos) {
        for (const val of grp.values) {
          next.push({ ...base, [grp.name]: val });
        }
      }
      combos = next;
    }

    const existingLabels = new Set(
      variants.filter((v) => v.productId === productId).map((v) => v.label.toLowerCase())
    );
    const existingSkus = new Set(
      [...products.map((p) => p.sku || ''), ...variants.map((v) => v.sku)]
        .filter(Boolean)
        .map((s) => s.toUpperCase())
    );

    const created: ProductVariantItem[] = [];
    const baseSku = (product.sku || product.id).toUpperCase();

    combos.forEach((combo, idx) => {
      const label = prodGroups.map((g) => combo[g.name]).join(' / ');
      if (existingLabels.has(label.toLowerCase())) return;

      const suffix = prodGroups
        .map((g) =>
          combo[g.name]
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, '')
            .slice(0, 4)
        )
        .join('-');
      let sku = `${baseSku}-${suffix || idx + 1}`;
      let counter = 1;
      while (existingSkus.has(sku)) {
        counter += 1;
        sku = `${baseSku}-${suffix}-${counter}`;
      }
      existingSkus.add(sku);
      existingLabels.add(label.toLowerCase());

      created.push({
        id: `var_${Date.now().toString(36)}_${idx}_${Math.random().toString(36).slice(2, 4)}`,
        productId,
        combination: combo,
        label,
        sku,
        priceAdjustment: 0,
        finalPrice: product.basePrice,
        stockQuantity: trackInventory ? defaultStock : null,
        trackInventory,
        status: 'Active',
      });
    });

    if (created.length === 0) {
      return { ok: false, error: 'All variant combinations already exist.' };
    }
    setVariants((prev) => [...prev, ...created]);
    if (trackInventory) {
      const ts = nowTimestamp();
      setStockInventory((prev) => [
        ...created.map((v, idx) => ({
          id: `stk_${Date.now().toString(36)}_${idx}`,
          productId,
          variantId: v.id,
          sku: v.sku,
          trackingEnabled: true,
          availableQuantity: defaultStock,
          reservedQuantity: 0,
          lowStockThreshold: 5,
          updatedAt: ts,
        })),
        ...prev,
      ]);
    }
    return { ok: true, data: created.length };
  };

  const saveVariantItem: PlatformCatalogPhase2ContextValue['saveVariantItem'] = (input) => {
    const product = products.find((p) => p.id === input.productId);
    if (!product) return { ok: false, error: 'Linked product not found.' };
    const cleanLabel = input.label.trim();
    const cleanSku = normalizeCode(input.sku);
    if (!cleanLabel) return { ok: false, error: 'Variant option label is required.' };
    if (!cleanSku) return { ok: false, error: 'Variant SKU is required.' };
    if (input.stockQuantity !== null && input.stockQuantity < 0) {
      return { ok: false, error: 'Inventory quantity cannot be negative.' };
    }

    const dupCombo = variants.find(
      (v) =>
        v.productId === input.productId &&
        v.label.toLowerCase() === cleanLabel.toLowerCase() &&
        v.id !== input.id
    );
    if (dupCombo) {
      return {
        ok: false,
        error: `Variant combination "${cleanLabel}" already exists for this product.`,
      };
    }

    const dupSkuVar = variants.find(
      (v) => v.sku.toUpperCase() === cleanSku && v.id !== input.id
    );
    const dupSkuProd = products.find(
      (p) => p.sku && p.sku.toUpperCase() === cleanSku && p.id !== input.productId
    );
    if (dupSkuVar || dupSkuProd) {
      return { ok: false, error: `SKU "${cleanSku}" is already in use.` };
    }

    const finalPrice = Math.max(0, Number((product.basePrice + input.priceAdjustment).toFixed(2)));
    if (input.id) {
      let updated: ProductVariantItem | undefined;
      setVariants((prev) =>
        prev.map((v) => {
          if (v.id !== input.id) return v;
          updated = { ...v, ...input, id: v.id, label: cleanLabel, sku: cleanSku, finalPrice };
          return updated;
        })
      );
      // Sync matching stock row if exists
      const ts = nowTimestamp();
      setStockInventory((prev) =>
        prev.map((s) =>
          s.variantId === input.id
            ? {
                ...s,
                sku: cleanSku,
                trackingEnabled: input.trackInventory,
                availableQuantity: input.stockQuantity ?? s.availableQuantity,
                updatedAt: ts,
              }
            : s
        )
      );
      return { ok: true, data: updated };
    }

    const id = `var_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const created: ProductVariantItem = {
      ...input,
      id,
      label: cleanLabel,
      sku: cleanSku,
      finalPrice,
    };
    setVariants((prev) => [...prev, created]);
    return { ok: true, data: created };
  };

  const toggleVariantStatus = (id: string) => {
    setVariants((prev) =>
      prev.map((v) =>
        v.id === id ? { ...v, status: v.status === 'Active' ? 'Inactive' : 'Active' } : v
      )
    );
  };

  const deleteVariantItem = (id: string) => {
    setVariants((prev) => prev.filter((v) => v.id !== id));
    setStockInventory((prev) => prev.filter((s) => s.variantId !== id));
  };

  // Module 4: Options & Add-ons
  const saveOptionGroup: PlatformCatalogPhase2ContextValue['saveOptionGroup'] = (input) => {
    const enName = input.name.en.trim();
    const code = normalizeCode(input.code);
    if (!enName) return { ok: false, error: 'Option Group Name (English) is required.' };
    if (!code) return { ok: false, error: 'Option Group Code is required.' };
    if (!input.verticalId) return { ok: false, error: 'Business Vertical is required.' };

    const dup = optionGroups.find((g) => g.code.toUpperCase() === code && g.id !== input.id);
    if (dup) {
      return { ok: false, error: `Option Group Code "${code}" is already used by "${dup.name.en}".` };
    }

    if (input.minSelection < 0 || input.maxSelection < 1) {
      return { ok: false, error: 'Selection bounds must be non-negative (max at least 1).' };
    }
    if (input.minSelection > input.maxSelection) {
      return { ok: false, error: 'Minimum Selection cannot exceed Maximum Selection.' };
    }
    if (input.required && input.minSelection < 1) {
      return {
        ok: false,
        error: 'Required option groups must have Minimum Selection of at least 1.',
      };
    }

    const cleanValues = input.values
      .filter((v) => v.name.trim())
      .map((v, idx) => ({
        ...v,
        name: v.name.trim(),
        additionalPrice: Math.max(0, Number(v.additionalPrice) || 0),
        displayOrder: idx + 1,
      }));
    if (cleanValues.length === 0) {
      return { ok: false, error: 'Define at least one option value.' };
    }

    const updatedAt = nowTimestamp();
    const groupId =
      input.id ?? `optgrp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;

    const saved: ProductOptionGroup = {
      id: groupId,
      code,
      name: {
        en: enName,
        km: input.name.km.trim(),
        zh: input.name.zh.trim(),
      },
      verticalId: input.verticalId,
      productCategoryIds: input.productCategoryIds,
      selectionType: input.selectionType,
      required: input.required,
      minSelection: input.minSelection,
      maxSelection: input.maxSelection,
      values: cleanValues,
      status: input.status,
      updatedAt,
    };

    setOptionGroups((prev) =>
      input.id ? prev.map((g) => (g.id === groupId ? saved : g)) : [saved, ...prev]
    );

    if (input.assignedProductIds) {
      const targetSet = new Set(input.assignedProductIds);
      setProducts((prev) =>
        prev.map((p) => {
          const has = p.optionGroupIds.includes(groupId);
          if (targetSet.has(p.id) && !has) {
            return { ...p, optionGroupIds: [...p.optionGroupIds, groupId], updatedAt };
          }
          if (!targetSet.has(p.id) && has) {
            return {
              ...p,
              optionGroupIds: p.optionGroupIds.filter((id) => id !== groupId),
              updatedAt,
            };
          }
          return p;
        })
      );
    }

    return { ok: true, data: saved };
  };

  const toggleOptionGroupStatus = (id: string) => {
    const ts = nowTimestamp();
    setOptionGroups((prev) =>
      prev.map((g) =>
        g.id === id
          ? { ...g, status: g.status === 'Active' ? 'Inactive' : 'Active', updatedAt: ts }
          : g
      )
    );
  };

  const assignOptionGroupToProducts = (optionGroupId: string, productIds: string[]) => {
    const targetSet = new Set(productIds);
    const ts = nowTimestamp();
    setProducts((prev) =>
      prev.map((p) => {
        const has = p.optionGroupIds.includes(optionGroupId);
        if (targetSet.has(p.id) && !has) {
          return { ...p, optionGroupIds: [...p.optionGroupIds, optionGroupId], updatedAt: ts };
        }
        if (!targetSet.has(p.id) && has) {
          return {
            ...p,
            optionGroupIds: p.optionGroupIds.filter((id) => id !== optionGroupId),
            updatedAt: ts,
          };
        }
        return p;
      })
    );
  };

  // Module 5: Pricing Management
  const savePricingRule: PlatformCatalogPhase2ContextValue['savePricingRule'] = (input) => {
    if (!input.productId) return { ok: false, error: 'Please select a Product.' };
    if (Number.isNaN(input.basePrice) || input.basePrice < 0) {
      return { ok: false, error: 'Base Price must be valid and non-negative.' };
    }
    if (input.originalPrice !== undefined && input.originalPrice < 0) {
      return { ok: false, error: 'Original Price cannot be negative.' };
    }
    if (input.promotionPrice !== undefined && input.promotionPrice < 0) {
      return { ok: false, error: 'Promotion Price cannot be negative.' };
    }
    if (
      input.effectiveStartDate &&
      input.effectiveEndDate &&
      input.effectiveEndDate < input.effectiveStartDate
    ) {
      return { ok: false, error: 'Effective End Date cannot be earlier than Start Date.' };
    }

    const updatedAt = nowTimestamp();
    let saved: ProductPricingRule;
    if (input.id) {
      saved = { ...input, id: input.id, updatedAt };
      setPricingRules((prev) => prev.map((r) => (r.id === input.id ? saved : r)));
    } else {
      const id = nextPrefixedId('prc_', pricingRules.map((r) => r.id), 10);
      saved = { ...input, id, updatedAt };
      setPricingRules((prev) => [saved, ...prev]);
    }

    // Reflect pricing onto Product & Variant final prices
    setProducts((prev) =>
      prev.map((p) =>
        p.id === input.productId
          ? {
              ...p,
              basePrice: input.basePrice,
              originalPrice: input.originalPrice,
              currency: input.currency,
              pricingModel: input.pricingModel,
              updatedAt,
            }
          : p
      )
    );
    setVariants((prev) =>
      prev.map((v) =>
        v.productId === input.productId
          ? { ...v, finalPrice: Math.max(0, Number((input.basePrice + v.priceAdjustment).toFixed(2))) }
          : v
      )
    );

    return { ok: true, data: saved };
  };

  const duplicatePricingRule = (id: string): CatalogMutationResult<ProductPricingRule> => {
    const src = pricingRules.find((r) => r.id === id);
    if (!src) return { ok: false, error: 'Pricing rule not found.' };
    const newId = nextPrefixedId('prc_', pricingRules.map((r) => r.id), 10);
    const copy: ProductPricingRule = {
      ...src,
      id: newId,
      status: 'Inactive',
      updatedAt: nowTimestamp(),
    };
    setPricingRules((prev) => [copy, ...prev]);
    return { ok: true, data: copy };
  };

  const togglePricingRuleStatus = (id: string) => {
    const ts = nowTimestamp();
    setPricingRules((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, status: r.status === 'Active' ? 'Inactive' : 'Active', updatedAt: ts }
          : r
      )
    );
  };

  // Module 6: Inventory & Availability
  const toggleStockTracking = (stockId: string) => {
    const ts = nowTimestamp();
    setStockInventory((prev) =>
      prev.map((s) =>
        s.id === stockId ? { ...s, trackingEnabled: !s.trackingEnabled, updatedAt: ts } : s
      )
    );
  };

  const adjustStockQuantity: PlatformCatalogPhase2ContextValue['adjustStockQuantity'] = ({
    stockId,
    adjustmentType,
    quantity,
    reason,
    notes,
  }) => {
    if (Number.isNaN(quantity) || quantity < 0) {
      return { ok: false, error: 'Adjustment quantity cannot be negative.' };
    }
    if (!reason.trim()) return { ok: false, error: 'Please select or enter an adjustment reason.' };
    const target = stockInventory.find((s) => s.id === stockId);
    if (!target) return { ok: false, error: 'Inventory record not found.' };

    const prevQty = target.availableQuantity;
    let nextQty = prevQty;
    if (adjustmentType === 'Add') nextQty = prevQty + quantity;
    else if (adjustmentType === 'Deduct') nextQty = prevQty - quantity;
    else nextQty = quantity;

    if (nextQty < 0) {
      return { ok: false, error: 'Resulting available stock quantity cannot be negative.' };
    }

    const ts = nowTimestamp();
    setStockInventory((prev) =>
      prev.map((s) =>
        s.id === stockId ? { ...s, availableQuantity: nextQty, updatedAt: ts } : s
      )
    );
    if (target.variantId) {
      setVariants((prev) =>
        prev.map((v) => (v.id === target.variantId ? { ...v, stockQuantity: nextQty } : v))
      );
    }

    const prod = products.find((p) => p.id === target.productId);
    setAdjustmentLogs((prev) => [
      {
        id: `adj_${Date.now().toString(36)}`,
        targetId: stockId,
        productId: target.productId,
        productName: prod?.name.en ?? target.productId,
        skuOrReference: target.sku,
        adjustmentType,
        quantity,
        previousQty: prevQty,
        newQty: nextQty,
        reason: reason.trim(),
        notes: notes.trim(),
        actor: 'Ram (Super Admin)',
        timestamp: ts,
      },
      ...prev,
    ]);
    return { ok: true };
  };

  const saveDateAvailability: PlatformCatalogPhase2ContextValue['saveDateAvailability'] = (
    input
  ) => {
    if (!input.productId) return { ok: false, error: 'Product is required.' };
    if (!input.date) return { ok: false, error: 'Date is required.' };
    if (input.totalCapacity < 0 || input.reservedCount < 0) {
      return { ok: false, error: 'Capacity values cannot be negative.' };
    }
    const ts = nowTimestamp();
    const status = deriveAvailabilityStatus(input.totalCapacity, input.reservedCount);
    if (input.id) {
      let updated: DateAvailabilityRecord | undefined;
      setDateAvailability((prev) =>
        prev.map((d) => {
          if (d.id !== input.id) return d;
          updated = { ...d, ...input, id: d.id, status, updatedAt: ts };
          return updated;
        })
      );
      return { ok: true, data: updated };
    }
    const id = nextPrefixedId('dav_', dateAvailability.map((d) => d.id), 10);
    const created: DateAvailabilityRecord = { ...input, id, status, updatedAt: ts };
    setDateAvailability((prev) => [created, ...prev]);
    return { ok: true, data: created };
  };

  const adjustDateCapacity: PlatformCatalogPhase2ContextValue['adjustDateCapacity'] = ({
    recordId,
    adjustmentType,
    quantity,
    reason,
    notes,
  }) => {
    if (Number.isNaN(quantity) || quantity < 0) {
      return { ok: false, error: 'Quantity cannot be negative.' };
    }
    const rec = dateAvailability.find((d) => d.id === recordId);
    if (!rec) return { ok: false, error: 'Date availability record not found.' };
    const prevQty = rec.totalCapacity;
    let nextQty = prevQty;
    if (adjustmentType === 'Add') nextQty = prevQty + quantity;
    else if (adjustmentType === 'Deduct') nextQty = prevQty - quantity;
    else nextQty = quantity;

    if (nextQty < 0) return { ok: false, error: 'Capacity cannot be negative.' };
    const ts = nowTimestamp();
    const status = deriveAvailabilityStatus(nextQty, rec.reservedCount);
    setDateAvailability((prev) =>
      prev.map((d) =>
        d.id === recordId ? { ...d, totalCapacity: nextQty, status, updatedAt: ts } : d
      )
    );
    const prod = products.find((p) => p.id === rec.productId);
    setAdjustmentLogs((prev) => [
      {
        id: `adj_${Date.now().toString(36)}`,
        targetId: recordId,
        productId: rec.productId,
        productName: prod?.name.en ?? rec.productId,
        skuOrReference: `${rec.date} · ${rec.unitLabel}`,
        adjustmentType,
        quantity,
        previousQty: prevQty,
        newQty: nextQty,
        reason: reason.trim() || 'Capacity adjustment',
        notes: notes.trim(),
        actor: 'Ram (Super Admin)',
        timestamp: ts,
      },
      ...prev,
    ]);
    return { ok: true };
  };

  const saveTimeSlotAvailability: PlatformCatalogPhase2ContextValue['saveTimeSlotAvailability'] =
    (input) => {
      if (!input.productId) return { ok: false, error: 'Service Product is required.' };
      if (!input.date || !input.timeSlot.trim()) {
        return { ok: false, error: 'Date and Time Slot are required.' };
      }
      if (input.capacity < 0 || input.reservedSlots < 0) {
        return { ok: false, error: 'Slot capacity cannot be negative.' };
      }
      const ts = nowTimestamp();
      const status = deriveAvailabilityStatus(input.capacity, input.reservedSlots);
      if (input.id) {
        let updated: TimeSlotAvailabilityRecord | undefined;
        setTimeSlotAvailability((prev) =>
          prev.map((s) => {
            if (s.id !== input.id) return s;
            updated = { ...s, ...input, id: s.id, status, updatedAt: ts };
            return updated;
          })
        );
        return { ok: true, data: updated };
      }
      const id = nextPrefixedId('ts_', timeSlotAvailability.map((t) => t.id), 10);
      const created: TimeSlotAvailabilityRecord = { ...input, id, status, updatedAt: ts };
      setTimeSlotAvailability((prev) => [created, ...prev]);
      return { ok: true, data: created };
    };

  const adjustTimeSlotCapacity: PlatformCatalogPhase2ContextValue['adjustTimeSlotCapacity'] = ({
    recordId,
    adjustmentType,
    quantity,
    reason,
    notes,
  }) => {
    if (Number.isNaN(quantity) || quantity < 0) {
      return { ok: false, error: 'Quantity cannot be negative.' };
    }
    const rec = timeSlotAvailability.find((t) => t.id === recordId);
    if (!rec) return { ok: false, error: 'Time-slot record not found.' };
    const prevQty = rec.capacity;
    let nextQty = prevQty;
    if (adjustmentType === 'Add') nextQty = prevQty + quantity;
    else if (adjustmentType === 'Deduct') nextQty = prevQty - quantity;
    else nextQty = quantity;

    if (nextQty < 0) return { ok: false, error: 'Slot capacity cannot be negative.' };
    const ts = nowTimestamp();
    const status = deriveAvailabilityStatus(nextQty, rec.reservedSlots);
    setTimeSlotAvailability((prev) =>
      prev.map((t) => (t.id === recordId ? { ...t, capacity: nextQty, status, updatedAt: ts } : t))
    );
    const prod = products.find((p) => p.id === rec.productId);
    setAdjustmentLogs((prev) => [
      {
        id: `adj_${Date.now().toString(36)}`,
        targetId: recordId,
        productId: rec.productId,
        productName: prod?.name.en ?? rec.productId,
        skuOrReference: `${rec.date} · ${rec.timeSlot}`,
        adjustmentType,
        quantity,
        previousQty: prevQty,
        newQty: nextQty,
        reason: reason.trim() || 'Time-slot capacity adjustment',
        notes: notes.trim(),
        actor: 'Ram (Super Admin)',
        timestamp: ts,
      },
      ...prev,
    ]);
    return { ok: true };
  };

  const value = useMemo<PlatformCatalogPhase2ContextValue>(
    () => ({
      productTypes,
      products,
      variantGroups,
      variants,
      optionGroups,
      pricingRules,
      stockInventory,
      dateAvailability,
      timeSlotAvailability,
      adjustmentLogs,
      inventoryTrends,
      getProductTypeById,
      getProductById,
      getProductVariants,
      getProductPricing,
      getStockStatus,
      getProductAvailabilitySummary,
      saveProductType,
      toggleProductTypeStatus,
      saveProduct,
      duplicateProduct,
      setProductStatus,
      bulkUpdateProductStatus,
      saveVariantGroup,
      deleteVariantGroup,
      generateVariantMatrix,
      saveVariantItem,
      toggleVariantStatus,
      deleteVariantItem,
      saveOptionGroup,
      toggleOptionGroupStatus,
      assignOptionGroupToProducts,
      savePricingRule,
      duplicatePricingRule,
      togglePricingRuleStatus,
      toggleStockTracking,
      adjustStockQuantity,
      saveDateAvailability,
      adjustDateCapacity,
      saveTimeSlotAvailability,
      adjustTimeSlotCapacity,
    }),
    [
      productTypes,
      products,
      variantGroups,
      variants,
      optionGroups,
      pricingRules,
      stockInventory,
      dateAvailability,
      timeSlotAvailability,
      adjustmentLogs,
      inventoryTrends,
      verticals,
      productCategories,
    ]
  );

  return (
    <PlatformCatalogPhase2Context.Provider value={value}>
      {children}
    </PlatformCatalogPhase2Context.Provider>
  );
};

export function usePhase2Catalog() {
  const ctx = useContext(PlatformCatalogPhase2Context);
  if (!ctx) {
    throw new Error('usePhase2Catalog must be used inside PlatformCatalogPhase2Provider');
  }
  return ctx;
}
