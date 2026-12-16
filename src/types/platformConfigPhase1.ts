export type Phase1Status = 'Active' | 'Inactive';
export type Phase1VerificationStatus = 'Pending' | 'Approved' | 'Rejected';

export interface MultilingualName {
  en: string;
  km: string;
  zh: string;
}

export type SupportedProductTypeOption =
  | 'Physical Product'
  | 'Menu Dish / Drink'
  | 'Room / Accommodation'
  | 'Tour / Experience'
  | 'Fitness Class / Court'
  | 'Spa Treatment / Package'
  | 'Voucher / Deal';

export type SupportedFeatureOption =
  | 'Product Management'
  | 'Menu Management'
  | 'Inventory Management'
  | 'Order Management'
  | 'Booking Management'
  | 'Reservation'
  | 'Delivery'
  | 'Pickup'
  | 'Dine-in'
  | 'Service Availability';

export interface BusinessVertical {
  id: string;
  code: string;
  name: MultilingualName;
  description: string;
  icon: string;
  bannerImage?: string;
  supportedProductTypes: SupportedProductTypeOption[];
  supportedFeatures: SupportedFeatureOption[];
  displayOrder: number;
  status: Phase1Status;
  updatedAt: string;
}

export interface PlatformShopCategory {
  id: string;
  code: string;
  name: MultilingualName;
  description: string;
  icon: string;
  imageUrl?: string;
  verticalId: string;
  parentId: string | null;
  displayOrder: number;
  status: Phase1Status;
  updatedAt: string;
}

export type ListingLayoutOption = 'Grid Cards' | 'Menu List' | 'Compact Rows' | 'Media Showcase';

export interface PlatformProductCategory {
  id: string;
  code: string;
  name: MultilingualName;
  description: string;
  icon: string;
  imageUrl?: string;
  verticalId: string;
  parentId: string | null;
  attributeTemplateId?: string;
  applicableProductTypes: SupportedProductTypeOption[];
  availableFilters: string[];
  listingLayout: ListingLayoutOption;
  displayOrder: number;
  status: Phase1Status;
  updatedAt: string;
}

export type AttributeDataType =
  | 'text'
  | 'number'
  | 'single_select'
  | 'multiple_select'
  | 'boolean'
  | 'date'
  | 'measurement'
  | 'reference';

export interface AttributeSelectOption {
  id: string;
  label: string;
  value: string;
  enabled: boolean;
  displayOrder: number;
}

export interface ProductAttribute {
  id: string;
  code: string;
  name: MultilingualName;
  description: string;
  type: AttributeDataType;
  verticalId: string;
  applicableProductCategoryIds: string[];
  required: boolean;
  defaultValue: string;
  placeholder: string;
  unitLabel?: string;
  options: AttributeSelectOption[];
  showOnProductDetail: boolean;
  useAsSearchFilter: boolean;
  displayOrder: number;
  status: Phase1Status;
  updatedAt: string;
}

export interface AttributeTemplate {
  id: string;
  code: string;
  name: string;
  description: string;
  verticalId: string;
  attributeIds: string[];
  status: Phase1Status;
  updatedAt: string;
}

export interface MerchantDocumentMock {
  id: string;
  title: string;
  docType: 'Business License' | 'Tax Certificate' | 'Food Safety Permit' | 'ID Proof';
  status: Phase1VerificationStatus;
  uploadedAt: string;
}

export interface MerchantActivityMock {
  id: string;
  action: string;
  actor: string;
  timestamp: string;
}

export interface ConfigMerchant {
  id: string;
  merchantName: string;
  businessName: string;
  contactPerson: string;
  phone: string;
  email: string;
  verticalIds: string[];
  registrationDate: string;
  verificationStatus: Phase1VerificationStatus;
  accountStatus: Phase1Status;
  registrationNumber: string;
  address: string;
  city: string;
  documents: MerchantDocumentMock[];
  activityHistory: MerchantActivityMock[];
}

export interface ConfigShop {
  id: string;
  merchantId: string;
  name: MultilingualName;
  description: string;
  logo: string;
  coverImage: string;
  verticalId: string;
  shopCategoryIds: string[];
  phone: string;
  email: string;
  businessRegInfo: string;
  country: string;
  city: string;
  district: string;
  address: string;
  lat: string;
  lng: string;
  businessHours: string;
  openingDays: string[];
  verificationStatus: Phase1VerificationStatus;
  status: Phase1Status;
  updatedAt: string;
}

export interface ConfigBranch {
  id: string;
  shopId: string;
  branchName: string;
  address: string;
  phone: string;
  city: string;
  district: string;
  lat: string;
  lng: string;
  businessHours: string;
  status: Phase1Status;
  updatedAt: string;
}

export interface ConfigMockProduct {
  id: string;
  shopId: string;
  verticalId: string;
  productCategoryId: string;
  name: string;
  priceUsd: number;
  status: Phase1Status;
  attributeValues: Record<string, string | string[] | boolean>;
}
