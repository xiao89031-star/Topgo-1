import { MultilingualName, Phase1Status } from './platformConfigPhase1';

export type ProductStatus = 'Draft' | 'Active' | 'Inactive' | 'Archived';

export type ProductTypeFeatureFlag =
  | 'Variants'
  | 'Options & Add-ons'
  | 'SKU Tracking'
  | 'Stock Inventory'
  | 'Date-based Availability'
  | 'Time-slot Availability'
  | 'Room Configuration'
  | 'Package / Participant Capacity'
  | 'Duration / Session';

export type PricingModelType =
  | 'Fixed Price'
  | 'Variant-based Price'
  | 'Quantity-based Price'
  | 'Per Person'
  | 'Per Night'
  | 'Per Hour'
  | 'Per Session'
  | 'Date-based Price';

export type InventoryModelType =
  | 'Stock Inventory'
  | 'Date-based Availability'
  | 'Time-slot Availability';

export interface CatalogProductType {
  id: string;
  code: string;
  name: MultilingualName;
  description: string;
  verticalIds: string[];
  applicableCategoryIds: string[];
  icon: string;
  supportedFeatures: ProductTypeFeatureFlag[];
  defaultPricingModel: PricingModelType;
  defaultInventoryModel: InventoryModelType;
  status: Phase1Status;
  updatedAt: string;
}

export interface CatalogProduct {
  id: string;
  name: MultilingualName;
  description: MultilingualName;
  gallery: string[];
  merchantId: string;
  shopId: string;
  branchId?: string;
  verticalId: string;
  productCategoryId: string;
  productTypeId: string;
  sku?: string;
  basePrice: number;
  originalPrice?: number;
  currency: 'USD' | 'KHR';
  pricingModel: PricingModelType;
  inventoryModel: InventoryModelType;
  status: ProductStatus;
  featured: boolean;
  displayOrder: number;
  publishDate?: string;
  dynamicDetails: Record<string, string | string[] | boolean>;
  optionGroupIds: string[];
  updatedAt: string;
}

export interface ProductVariantGroup {
  id: string;
  productId: string;
  name: string;
  values: string[];
}

export interface ProductVariantItem {
  id: string;
  productId: string;
  combination: Record<string, string>;
  label: string;
  sku: string;
  priceAdjustment: number;
  finalPrice: number;
  stockQuantity: number | null;
  trackInventory: boolean;
  status: Phase1Status;
}

export type OptionSelectionType = 'Single Selection' | 'Multiple Selection';

export interface ProductOptionValue {
  id: string;
  name: string;
  additionalPrice: number;
  status: Phase1Status;
  displayOrder: number;
}

export interface ProductOptionGroup {
  id: string;
  code: string;
  name: MultilingualName;
  verticalId: string;
  productCategoryIds: string[];
  selectionType: OptionSelectionType;
  required: boolean;
  minSelection: number;
  maxSelection: number;
  values: ProductOptionValue[];
  status: Phase1Status;
  updatedAt: string;
}

export interface QuantityPriceTier {
  id: string;
  minQty: number;
  maxQty: number | null;
  unitPrice: number;
}

export interface DatePriceRate {
  id: string;
  date: string;
  label: string;
  price: number;
}

export interface ProductPricingRule {
  id: string;
  productId: string;
  pricingModel: PricingModelType;
  basePrice: number;
  originalPrice?: number;
  promotionPrice?: number;
  currency: 'USD' | 'KHR';
  quantityTiers: QuantityPriceTier[];
  dateRates: DatePriceRate[];
  effectiveStartDate: string;
  effectiveEndDate: string;
  status: Phase1Status;
  updatedAt: string;
}

export type StockStatusLabel = 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Untracked';

export interface InventoryStockRecord {
  id: string;
  productId: string;
  variantId?: string;
  sku: string;
  trackingEnabled: boolean;
  availableQuantity: number;
  reservedQuantity: number;
  lowStockThreshold: number;
  updatedAt: string;
}

export type AvailabilityStatusLabel = 'Available' | 'Limited' | 'Fully Booked' | 'Unavailable';

export interface DateAvailabilityRecord {
  id: string;
  productId: string;
  verticalId: string;
  unitLabel: string;
  date: string;
  totalCapacity: number;
  reservedCount: number;
  status: AvailabilityStatusLabel;
  updatedAt: string;
}

export interface TimeSlotAvailabilityRecord {
  id: string;
  productId: string;
  verticalId: string;
  date: string;
  timeSlot: string;
  capacity: number;
  reservedSlots: number;
  status: AvailabilityStatusLabel;
  updatedAt: string;
}

export type InventoryAdjustmentType = 'Add' | 'Deduct' | 'Set Quantity';

export interface InventoryAdjustmentLog {
  id: string;
  targetId: string;
  productId: string;
  productName: string;
  skuOrReference: string;
  adjustmentType: InventoryAdjustmentType;
  quantity: number;
  previousQty: number;
  newQty: number;
  reason: string;
  notes: string;
  actor: string;
  timestamp: string;
}

export interface InventoryTrendPoint {
  day: string;
  stockUnits: number;
  bookingsReserved: number;
}
