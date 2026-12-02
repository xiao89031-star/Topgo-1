import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { IMG } from '../data/seed';
import { ActiveStatus, LocalizedText } from '../types/topgo';
import { useTopGo } from './TopGoContext';

export type CatalogItemType = 'Product' | 'Service' | 'Room' | 'Experience';

export const CATALOG_ITEM_TYPES: CatalogItemType[] = [
  'Product',
  'Service',
  'Room',
  'Experience',
];

export interface ProtoProductCategory {
  id: string;
  name: LocalizedText;
  displayOrder: number;
  status: ActiveStatus;
  compatibleItemTypes: CatalogItemType[];
}

export interface ProtoProductSubcategory {
  id: string;
  productCategoryId: string;
  name: LocalizedText;
  displayOrder: number;
  status: ActiveStatus;
  compatibleItemTypes: CatalogItemType[];
}

export interface ProtoMenuCategory {
  id: string;
  name: LocalizedText;
  displayOrder: number;
  status: ActiveStatus;
  compatibleItemTypes: CatalogItemType[];
}

export interface ProtoMerchantCatalogItem {
  id: string;
  merchantId: string;
  name: string;
  description: string;
  itemType: CatalogItemType;
  menuCategoryId: string;
  productCategoryId: string;
  productSubcategoryId: string;
  price: number;
  image: string;
  available: boolean;
  status: ActiveStatus;
  updatedAt: string;
}

export interface CatalogItemCategoryHealth {
  needsReview: boolean;
  reasons: string[];
}

const INITIAL_PRODUCT_CATEGORIES: ProtoProductCategory[] = [
  {
    id: 'pcat_food',
    name: { en: 'Food', zh: '餐食', km: 'អាហារ' },
    displayOrder: 1,
    status: 'active',
    compatibleItemTypes: ['Product', 'Experience'],
  },
  {
    id: 'pcat_drinks',
    name: { en: 'Drinks', zh: '饮品', km: 'ភេសជ្ជៈ' },
    displayOrder: 2,
    status: 'active',
    compatibleItemTypes: ['Product', 'Experience'],
  },
  {
    id: 'pcat_retail',
    name: { en: 'Retail', zh: '零售商品', km: 'ទំនិញលក់រាយ' },
    displayOrder: 3,
    status: 'active',
    compatibleItemTypes: ['Product'],
  },
  {
    id: 'pcat_beauty',
    name: { en: 'Beauty & Wellness', zh: '美容与水疗', km: 'សម្រស់ និងសុខភាព' },
    displayOrder: 4,
    status: 'active',
    compatibleItemTypes: ['Service', 'Experience', 'Product'],
  },
  {
    id: 'pcat_accommodation',
    name: { en: 'Accommodation', zh: '酒店住宿', km: 'ការស្នាក់នៅ' },
    displayOrder: 5,
    status: 'active',
    compatibleItemTypes: ['Room', 'Experience'],
  },
  {
    id: 'pcat_sports',
    name: { en: 'Sports & Recreation', zh: '运动与休闲', km: 'កីឡា និងកម្សាន្ត' },
    displayOrder: 6,
    status: 'active',
    compatibleItemTypes: ['Service', 'Experience'],
  },
  {
    id: 'pcat_tours',
    name: { en: 'Tours & Experiences', zh: '旅游与体验', km: 'ដំណើរកម្សាន្ត និងបទពិសោធន៍' },
    displayOrder: 7,
    status: 'active',
    compatibleItemTypes: ['Experience', 'Service'],
  },
];

const INITIAL_PRODUCT_SUBCATEGORIES: ProtoProductSubcategory[] = [
  // Food
  {
    id: 'psub_main_course',
    productCategoryId: 'pcat_food',
    name: { en: 'Main Course', zh: '主菜', km: 'ម្ហូបគោល' },
    displayOrder: 1,
    status: 'active',
    compatibleItemTypes: ['Product', 'Experience'],
  },
  {
    id: 'psub_seafood',
    productCategoryId: 'pcat_food',
    name: { en: 'Seafood', zh: '海鲜', km: 'គ្រឿងសមុទ្រ' },
    displayOrder: 2,
    status: 'active',
    compatibleItemTypes: ['Product', 'Experience'],
  },
  {
    id: 'psub_bakery',
    productCategoryId: 'pcat_food',
    name: { en: 'Bakery', zh: '烘焙糕点', km: 'នំប៉័ង' },
    displayOrder: 3,
    status: 'active',
    compatibleItemTypes: ['Product', 'Experience'],
  },
  {
    id: 'psub_desserts',
    productCategoryId: 'pcat_food',
    name: { en: 'Desserts', zh: '甜品', km: 'បង្អែម' },
    displayOrder: 4,
    status: 'active',
    compatibleItemTypes: ['Product', 'Experience'],
  },

  // Drinks
  {
    id: 'psub_coffee',
    productCategoryId: 'pcat_drinks',
    name: { en: 'Coffee', zh: '咖啡', km: 'កាហ្វេ' },
    displayOrder: 1,
    status: 'active',
    compatibleItemTypes: ['Product', 'Experience'],
  },
  {
    id: 'psub_tea',
    productCategoryId: 'pcat_drinks',
    name: { en: 'Tea', zh: '茶饮', km: 'តែ' },
    displayOrder: 2,
    status: 'active',
    compatibleItemTypes: ['Product', 'Experience'],
  },
  {
    id: 'psub_juice',
    productCategoryId: 'pcat_drinks',
    name: { en: 'Juice', zh: '鲜榨果汁', km: 'ទឹកផ្លែឈើ' },
    displayOrder: 3,
    status: 'active',
    compatibleItemTypes: ['Product', 'Experience'],
  },
  {
    id: 'psub_soft_drinks',
    productCategoryId: 'pcat_drinks',
    name: { en: 'Soft Drinks', zh: '软饮汽水', km: 'ភេសជ្ជៈមានជាតិហ្គាស' },
    displayOrder: 4,
    status: 'active',
    compatibleItemTypes: ['Product'],
  },

  // Retail
  {
    id: 'psub_clothing',
    productCategoryId: 'pcat_retail',
    name: { en: 'Clothing', zh: '服饰鞋帽', km: 'សម្លៀកបំពាក់' },
    displayOrder: 1,
    status: 'active',
    compatibleItemTypes: ['Product'],
  },
  {
    id: 'psub_electronics',
    productCategoryId: 'pcat_retail',
    name: { en: 'Electronics', zh: '数码电子', km: 'គ្រឿងអេឡិចត្រូនិច' },
    displayOrder: 2,
    status: 'active',
    compatibleItemTypes: ['Product'],
  },
  {
    id: 'psub_accessories',
    productCategoryId: 'pcat_retail',
    name: { en: 'Accessories', zh: '时尚配饰', km: 'គ្រឿងតុបតែង' },
    displayOrder: 3,
    status: 'active',
    compatibleItemTypes: ['Product'],
  },

  // Beauty & Wellness
  {
    id: 'psub_massage',
    productCategoryId: 'pcat_beauty',
    name: { en: 'Massage', zh: '按摩理疗', km: 'ម៉ាស្សា' },
    displayOrder: 1,
    status: 'active',
    compatibleItemTypes: ['Service', 'Experience'],
  },
  {
    id: 'psub_facial',
    productCategoryId: 'pcat_beauty',
    name: { en: 'Facial', zh: '面部护理', km: 'ថែរក្សាផ្ទៃមុខ' },
    displayOrder: 2,
    status: 'active',
    compatibleItemTypes: ['Service'],
  },
  {
    id: 'psub_hair_services',
    productCategoryId: 'pcat_beauty',
    name: { en: 'Hair Services', zh: '美发造型', km: 'សេវាកម្មសក់' },
    displayOrder: 3,
    status: 'active',
    compatibleItemTypes: ['Service'],
  },

  // Accommodation
  {
    id: 'psub_hotel_room',
    productCategoryId: 'pcat_accommodation',
    name: { en: 'Hotel Room', zh: '酒店客房', km: 'បន្ទប់សណ្ឋាគារ' },
    displayOrder: 1,
    status: 'active',
    compatibleItemTypes: ['Room', 'Experience'],
  },
  {
    id: 'psub_resort_room',
    productCategoryId: 'pcat_accommodation',
    name: { en: 'Resort Room', zh: '度假村客房', km: 'បន្ទប់រីសត' },
    displayOrder: 2,
    status: 'active',
    compatibleItemTypes: ['Room', 'Experience'],
  },

  // Sports & Recreation
  {
    id: 'psub_fitness',
    productCategoryId: 'pcat_sports',
    name: { en: 'Fitness', zh: '健身训练', km: 'កាយសម្បទា' },
    displayOrder: 1,
    status: 'active',
    compatibleItemTypes: ['Service', 'Experience'],
  },
  {
    id: 'psub_outdoor',
    productCategoryId: 'pcat_sports',
    name: { en: 'Outdoor Activities', zh: '户外活动', km: 'សកម្មភាពក្រៅផ្ទះ' },
    displayOrder: 2,
    status: 'active',
    compatibleItemTypes: ['Service', 'Experience'],
  },

  // Tours & Experiences
  {
    id: 'psub_city_tour',
    productCategoryId: 'pcat_tours',
    name: { en: 'City Tour', zh: '城市观光', km: 'ដំណើរកម្សាន្តទីក្រុង' },
    displayOrder: 1,
    status: 'active',
    compatibleItemTypes: ['Experience', 'Service'],
  },
  {
    id: 'psub_adventure_tour',
    productCategoryId: 'pcat_tours',
    name: { en: 'Adventure Tour', zh: '探险之旅', km: 'ដំណើរផ្សងព្រេង' },
    displayOrder: 2,
    status: 'active',
    compatibleItemTypes: ['Experience', 'Service'],
  },
  {
    id: 'psub_cultural_exp',
    productCategoryId: 'pcat_tours',
    name: { en: 'Cultural Experience', zh: '文化体验', km: 'បទពិសោធន៍វប្បធម៌' },
    displayOrder: 3,
    status: 'active',
    compatibleItemTypes: ['Experience', 'Service'],
  },
];

const INITIAL_MENU_CATEGORIES: ProtoMenuCategory[] = [
  {
    id: 'mcat_main_dishes',
    name: { en: 'Main Dishes', zh: '主菜精选', km: 'ម្ហូបគោល' },
    displayOrder: 1,
    status: 'active',
    compatibleItemTypes: ['Product', 'Experience'],
  },
  {
    id: 'mcat_beverages',
    name: { en: 'Beverages', zh: '精品饮品', km: 'ភេសជ្ជៈ' },
    displayOrder: 2,
    status: 'active',
    compatibleItemTypes: ['Product', 'Experience'],
  },
  {
    id: 'mcat_desserts',
    name: { en: 'Desserts', zh: '甜品烘焙', km: 'បង្អែម' },
    displayOrder: 3,
    status: 'active',
    compatibleItemTypes: ['Product', 'Experience'],
  },
  {
    id: 'mcat_best_sellers',
    name: { en: 'Best Sellers', zh: '热销推荐', km: 'លក់ដាច់បំផុត' },
    displayOrder: 4,
    status: 'active',
    compatibleItemTypes: ['Product', 'Service', 'Room', 'Experience'],
  },
  {
    id: 'mcat_signature',
    name: { en: 'Signature Items', zh: '招牌特色', km: 'មុខម្ហូបពិសេស' },
    displayOrder: 5,
    status: 'active',
    compatibleItemTypes: ['Product', 'Service', 'Room', 'Experience'],
  },
  {
    id: 'mcat_breakfast',
    name: { en: 'Breakfast', zh: '早餐精选', km: 'អាហារពេលព្រឹក' },
    displayOrder: 6,
    status: 'active',
    compatibleItemTypes: ['Product', 'Experience'],
  },
  {
    id: 'mcat_lunch',
    name: { en: 'Lunch', zh: '午市套餐', km: 'អាហារថ្ងៃត្រង់' },
    displayOrder: 7,
    status: 'active',
    compatibleItemTypes: ['Product', 'Experience'],
  },
  {
    id: 'mcat_dinner',
    name: { en: 'Dinner', zh: '晚宴菜品', km: 'អាហារពេលល្ងាច' },
    displayOrder: 8,
    status: 'active',
    compatibleItemTypes: ['Product', 'Experience'],
  },
  {
    id: 'mcat_special_offers',
    name: { en: 'Special Offers', zh: '特惠精选', km: 'ការផ្តល់ជូនពិសេស' },
    displayOrder: 9,
    status: 'active',
    compatibleItemTypes: ['Product', 'Service', 'Room', 'Experience'],
  },
  {
    id: 'mcat_popular',
    name: { en: 'Popular Items', zh: '人气单品', km: 'ពេញនិយម' },
    displayOrder: 10,
    status: 'active',
    compatibleItemTypes: ['Product', 'Service', 'Room', 'Experience'],
  },
  {
    id: 'mcat_new_arrivals',
    name: { en: 'New Arrivals', zh: '新品上市', km: 'មកថ្មី' },
    displayOrder: 11,
    status: 'active',
    compatibleItemTypes: ['Product', 'Service', 'Room', 'Experience'],
  },
  {
    id: 'mcat_hotel_rooms',
    name: { en: 'Hotel Rooms', zh: '酒店客房', km: 'បន្ទប់សណ្ឋាគារ' },
    displayOrder: 12,
    status: 'active',
    compatibleItemTypes: ['Room', 'Experience'],
  },
  {
    id: 'mcat_spa_rituals',
    name: { en: 'Spa Rituals', zh: '水疗护理', km: 'សេវាកម្មស្ប៉ា' },
    displayOrder: 13,
    status: 'active',
    compatibleItemTypes: ['Service', 'Experience'],
  },
];

const INITIAL_MERCHANT_CATALOG_ITEMS: ProtoMerchantCatalogItem[] = [
  // Malis Restaurant (Food Shop) — Section 5 & 9 sample items + signature Cambodian dishes
  {
    id: 'cat_item_malis_steak',
    merchantId: 'm_malis',
    name: 'Beef Steak',
    description:
      'Chargrilled Cambodian tenderloin served with Kampot green peppercorn reduction.',
    itemType: 'Product',
    menuCategoryId: 'mcat_main_dishes',
    productCategoryId: 'pcat_food',
    productSubcategoryId: 'psub_main_course',
    price: 22.0,
    image: IMG.bannerDining,
    available: true,
    status: 'active',
    updatedAt: '2026-11-30 09:00',
  },
  {
    id: 'cat_item_malis_rice',
    merchantId: 'm_malis',
    name: 'Fried Rice',
    description:
      'Wok-tossed fragrant jasmine rice with Kampot herbs, spring onion, and crispy garlic.',
    itemType: 'Product',
    menuCategoryId: 'mcat_main_dishes',
    productCategoryId: 'pcat_food',
    productSubcategoryId: 'psub_main_course',
    price: 9.5,
    image: IMG.malis,
    available: true,
    status: 'active',
    updatedAt: '2026-11-30 09:05',
  },
  {
    id: 'cat_item_malis_crab',
    merchantId: 'm_malis',
    name: 'Kampot Pepper Crab',
    description:
      'Fresh Kep blue swimmer crab wok-tossed with green Kampot peppercorns and fragrant garlic.',
    itemType: 'Product',
    menuCategoryId: 'mcat_signature',
    productCategoryId: 'pcat_food',
    productSubcategoryId: 'psub_seafood',
    price: 26.0,
    image: IMG.malis,
    available: true,
    status: 'active',
    updatedAt: '2026-11-30 09:10',
  },
  {
    id: 'cat_item_malis_lemontea',
    merchantId: 'm_malis',
    name: 'Lemon Tea',
    description: 'Chilled Mekong black tea brewed fresh with local kaffir lime and palm nectar.',
    itemType: 'Product',
    menuCategoryId: 'mcat_beverages',
    productCategoryId: 'pcat_drinks',
    productSubcategoryId: 'psub_tea',
    price: 3.5,
    image: IMG.roastery,
    available: true,
    status: 'active',
    updatedAt: '2026-11-30 09:12',
  },
  {
    id: 'cat_item_malis_cheesecake',
    merchantId: 'm_malis',
    name: 'Cheesecake',
    description: 'Velvety baked vanilla cheesecake finished with roasted palm caramel.',
    itemType: 'Product',
    menuCategoryId: 'mcat_desserts',
    productCategoryId: 'pcat_food',
    productSubcategoryId: 'psub_desserts',
    price: 6.5,
    image: IMG.roastery,
    available: true,
    status: 'active',
    updatedAt: '2026-11-30 09:14',
  },

  // Brown Coffee Roastery (Coffee Shop)
  {
    id: 'cat_item_brown_latte',
    merchantId: 'm_brown',
    name: 'Latte',
    description:
      'Double espresso pulled from Mondulkiri highland beans with silky microfoam.',
    itemType: 'Product',
    menuCategoryId: 'mcat_beverages',
    productCategoryId: 'pcat_drinks',
    productSubcategoryId: 'psub_coffee',
    price: 3.8,
    image: IMG.roastery,
    available: true,
    status: 'active',
    updatedAt: '2026-11-30 09:15',
  },
  {
    id: 'cat_item_brown_lemontea',
    merchantId: 'm_brown',
    name: 'Lemon Tea',
    description: 'Refreshing iced black tea infused with fresh Cambodian lime zest.',
    itemType: 'Product',
    menuCategoryId: 'mcat_beverages',
    productCategoryId: 'pcat_drinks',
    productSubcategoryId: 'psub_tea',
    price: 3.2,
    image: IMG.roastery,
    available: true,
    status: 'active',
    updatedAt: '2026-11-30 09:18',
  },
  {
    id: 'cat_item_brown_cheesecake',
    merchantId: 'm_brown',
    name: 'Cheesecake',
    description: 'Classic creamy Basque burnt cheesecake paired cleanly with espresso.',
    itemType: 'Product',
    menuCategoryId: 'mcat_desserts',
    productCategoryId: 'pcat_food',
    productSubcategoryId: 'psub_desserts',
    price: 5.5,
    image: IMG.roastery,
    available: true,
    status: 'active',
    updatedAt: '2026-11-30 09:20',
  },
  {
    id: 'cat_item_brown_croissant',
    merchantId: 'm_brown',
    name: 'Twice-Baked Almond Croissant',
    description: 'French butter viennoiserie filled with roasted almond frangipane.',
    itemType: 'Product',
    menuCategoryId: 'mcat_breakfast',
    productCategoryId: 'pcat_food',
    productSubcategoryId: 'psub_bakery',
    price: 3.8,
    image: IMG.roastery,
    available: true,
    status: 'active',
    updatedAt: '2026-11-30 09:22',
  },

  // Rosewood / Sora (Hotels)
  {
    id: 'cat_item_sora_1',
    merchantId: 'm_sora',
    name: 'Mekong River View Suite',
    description:
      'Spacious panoramic corner suite with floor-to-ceiling river skyline views and breakfast.',
    itemType: 'Room',
    menuCategoryId: 'mcat_hotel_rooms',
    productCategoryId: 'pcat_accommodation',
    productSubcategoryId: 'psub_hotel_room',
    price: 210.0,
    image: IMG.hotel,
    available: true,
    status: 'active',
    updatedAt: '2026-11-30 09:30',
  },
  {
    id: 'cat_item_sora_2',
    merchantId: 'm_sora',
    name: 'Resort Poolside Villa',
    description:
      'Private sanctuary terrace room featuring outdoor daybed and rooftop spa access.',
    itemType: 'Room',
    menuCategoryId: 'mcat_best_sellers',
    productCategoryId: 'pcat_accommodation',
    productSubcategoryId: 'psub_resort_room',
    price: 245.0,
    image: IMG.hotel,
    available: true,
    status: 'active',
    updatedAt: '2026-11-30 09:35',
  },

  // Bodia Spa (SPA)
  {
    id: 'cat_item_bodia_1',
    merchantId: 'm_bodia',
    name: '90-Min Khmer Herbal Compress',
    description:
      'Warm lemongrass, turmeric, and kaffir lime poultices paired with deep meridian acupressure.',
    itemType: 'Service',
    menuCategoryId: 'mcat_spa_rituals',
    productCategoryId: 'pcat_beauty',
    productSubcategoryId: 'psub_massage',
    price: 42.0,
    image: IMG.spa,
    available: true,
    status: 'active',
    updatedAt: '2026-11-30 09:40',
  },
  {
    id: 'cat_item_bodia_2',
    merchantId: 'm_bodia',
    name: 'Botanical Hydrating Facial',
    description:
      '60-minute rejuvenating facial using lotus extract and cold-pressed moringa oil.',
    itemType: 'Service',
    menuCategoryId: 'mcat_best_sellers',
    productCategoryId: 'pcat_beauty',
    productSubcategoryId: 'psub_facial',
    price: 38.0,
    image: IMG.spa,
    available: true,
    status: 'active',
    updatedAt: '2026-11-30 09:45',
  },
];

interface CategoryPrototypeContextValue {
  productCategories: ProtoProductCategory[];
  productSubcategories: ProtoProductSubcategory[];
  menuCategories: ProtoMenuCategory[];
  catalogItems: ProtoMerchantCatalogItem[];

  saveProductCategory: (
    cat: Omit<ProtoProductCategory, 'id'> & { id?: string }
  ) => { ok: boolean; error?: string; category?: ProtoProductCategory };
  toggleProductCategoryStatus: (id: string) => void;
  reorderProductCategory: (id: string, direction: 'up' | 'down') => void;
  deleteProductCategory: (id: string) => void;

  saveProductSubcategory: (
    sub: Omit<ProtoProductSubcategory, 'id'> & { id?: string }
  ) => { ok: boolean; error?: string; subcategory?: ProtoProductSubcategory };
  toggleProductSubcategoryStatus: (id: string) => void;
  reorderProductSubcategory: (id: string, direction: 'up' | 'down') => void;
  deleteProductSubcategory: (id: string) => void;

  saveMenuCategory: (
    cat: Omit<ProtoMenuCategory, 'id'> & { id?: string }
  ) => { ok: boolean; error?: string; category?: ProtoMenuCategory };
  toggleMenuCategoryStatus: (id: string) => void;
  reorderMenuCategory: (id: string, direction: 'up' | 'down') => void;
  deleteMenuCategory: (id: string) => void;

  saveCatalogItem: (
    item: Omit<ProtoMerchantCatalogItem, 'id' | 'updatedAt'> & { id?: string }
  ) => ProtoMerchantCatalogItem;
  toggleCatalogItemStatus: (id: string) => void;
  toggleCatalogItemAvailability: (id: string) => void;
  deleteCatalogItem: (id: string) => void;

  getProductPathLabels: (
    productCategoryId: string,
    productSubcategoryId: string
  ) => {
    category?: ProtoProductCategory;
    subcategory?: ProtoProductSubcategory;
    label: string;
  };
  getActiveProductTree: () => {
    categories: ProtoProductCategory[];
    subcategoriesByCategory: Record<string, ProtoProductSubcategory[]>;
    totalSubcategories: number;
  };
  getActiveMenuCategories: () => ProtoMenuCategory[];
  getCatalogItemCategoryHealth: (
    item: ProtoMerchantCatalogItem
  ) => CatalogItemCategoryHealth;
}

const CategoryPrototypeContext = createContext<CategoryPrototypeContextValue | null>(null);

function makeProtoId(prefix: string, seedText: string): string {
  const slug = seedText
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 18);
  return `${prefix}_${slug || 'item'}_${Math.random().toString(36).slice(2, 6)}`;
}

function nowTimeString(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.toISOString().slice(0, 10)} ${hh}:${mm}`;
}

export const CategoryPrototypeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { showToast } = useTopGo();

  const [productCategories, setProductCategories] = useState<ProtoProductCategory[]>(
    INITIAL_PRODUCT_CATEGORIES
  );
  const [productSubcategories, setProductSubcategories] = useState<ProtoProductSubcategory[]>(
    INITIAL_PRODUCT_SUBCATEGORIES
  );
  const [menuCategories, setMenuCategories] = useState<ProtoMenuCategory[]>(
    INITIAL_MENU_CATEGORIES
  );
  const [catalogItems, setCatalogItems] = useState<ProtoMerchantCatalogItem[]>(
    INITIAL_MERCHANT_CATALOG_ITEMS
  );

  // =========================================================================
  // Product Categories CRUD
  // =========================================================================
  const saveProductCategory: CategoryPrototypeContextValue['saveProductCategory'] =
    useCallback(
      (cat) => {
        const en = cat.name.en.trim();
        if (!en) {
          return { ok: false, error: 'English name is required.' };
        }
        const duplicate = productCategories.find(
          (c) => c.id !== cat.id && c.name.en.trim().toLowerCase() === en.toLowerCase()
        );
        if (duplicate) {
          return { ok: false, error: `Product Category "${en}" already exists.` };
        }
        const normalized: ProtoProductCategory = {
          ...cat,
          id: cat.id || makeProtoId('pcat', en),
          name: {
            en,
            zh: cat.name.zh.trim() || en,
            km: cat.name.km.trim() || en,
          },
          compatibleItemTypes:
            cat.compatibleItemTypes.length > 0 ? cat.compatibleItemTypes : ['Product'],
        };
        setProductCategories((prev) =>
          cat.id ? prev.map((c) => (c.id === cat.id ? normalized : c)) : [...prev, normalized]
        );
        showToast(
          cat.id
            ? `Updated Product Category "${normalized.name.en}".`
            : `Added Product Category "${normalized.name.en}".`
        );
        return { ok: true, category: normalized };
      },
      [productCategories, showToast]
    );

  const toggleProductCategoryStatus = useCallback(
    (id: string) => {
      setProductCategories((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, status: c.status === 'active' ? 'inactive' : 'active' } : c
        )
      );
      showToast(
        'Product Category status updated. Existing merchant items are preserved.'
      );
    },
    [showToast]
  );

  const reorderProductCategory = useCallback((id: string, direction: 'up' | 'down') => {
    setProductCategories((prev) => {
      const sorted = [...prev].sort((a, b) => a.displayOrder - b.displayOrder);
      const idx = sorted.findIndex((c) => c.id === id);
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (idx < 0 || swapIdx < 0 || swapIdx >= sorted.length) return prev;
      const cur = sorted[idx];
      const neighbor = sorted[swapIdx];
      return prev.map((c) => {
        if (c.id === cur.id) return { ...c, displayOrder: neighbor.displayOrder };
        if (c.id === neighbor.id) return { ...c, displayOrder: cur.displayOrder };
        return c;
      });
    });
  }, []);

  const deleteProductCategory = useCallback(
    (id: string) => {
      setProductCategories((prev) => prev.filter((c) => c.id !== id));
      setProductSubcategories((prev) => prev.filter((s) => s.productCategoryId !== id));
      showToast('Removed Product Category. Existing merchant items remain preserved for review.');
    },
    [showToast]
  );

  // =========================================================================
  // Product Subcategories CRUD
  // =========================================================================
  const saveProductSubcategory: CategoryPrototypeContextValue['saveProductSubcategory'] =
    useCallback(
      (sub) => {
        const en = sub.name.en.trim();
        if (!en) {
          return { ok: false, error: 'English name is required.' };
        }
        if (!sub.productCategoryId) {
          return { ok: false, error: 'Parent Product Category is required.' };
        }
        const duplicate = productSubcategories.find(
          (s) =>
            s.id !== sub.id &&
            s.productCategoryId === sub.productCategoryId &&
            s.name.en.trim().toLowerCase() === en.toLowerCase()
        );
        if (duplicate) {
          return {
            ok: false,
            error: `"${en}" already exists under this Product Category.`,
          };
        }
        const normalized: ProtoProductSubcategory = {
          ...sub,
          id: sub.id || makeProtoId('psub', en),
          name: {
            en,
            zh: sub.name.zh.trim() || en,
            km: sub.name.km.trim() || en,
          },
          compatibleItemTypes:
            sub.compatibleItemTypes.length > 0 ? sub.compatibleItemTypes : ['Product'],
        };
        setProductSubcategories((prev) =>
          sub.id ? prev.map((s) => (s.id === sub.id ? normalized : s)) : [...prev, normalized]
        );
        showToast(
          sub.id
            ? `Updated Product Subcategory "${normalized.name.en}".`
            : `Added Product Subcategory "${normalized.name.en}".`
        );
        return { ok: true, subcategory: normalized };
      },
      [productSubcategories, showToast]
    );

  const toggleProductSubcategoryStatus = useCallback(
    (id: string) => {
      setProductSubcategories((prev) =>
        prev.map((s) =>
          s.id === id ? { ...s, status: s.status === 'active' ? 'inactive' : 'active' } : s
        )
      );
      showToast(
        'Product Subcategory status updated. Existing merchant items are preserved.'
      );
    },
    [showToast]
  );

  const reorderProductSubcategory = useCallback((id: string, direction: 'up' | 'down') => {
    setProductSubcategories((prev) => {
      const target = prev.find((s) => s.id === id);
      if (!target) return prev;
      const siblings = prev
        .filter((s) => s.productCategoryId === target.productCategoryId)
        .sort((a, b) => a.displayOrder - b.displayOrder);
      const idx = siblings.findIndex((s) => s.id === id);
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (idx < 0 || swapIdx < 0 || swapIdx >= siblings.length) return prev;
      const cur = siblings[idx];
      const neighbor = siblings[swapIdx];
      return prev.map((s) => {
        if (s.id === cur.id) return { ...s, displayOrder: neighbor.displayOrder };
        if (s.id === neighbor.id) return { ...s, displayOrder: cur.displayOrder };
        return s;
      });
    });
  }, []);

  const deleteProductSubcategory = useCallback(
    (id: string) => {
      setProductSubcategories((prev) => prev.filter((s) => s.id !== id));
      showToast('Removed Product Subcategory. Existing merchant items remain preserved for review.');
    },
    [showToast]
  );

  // =========================================================================
  // Menu Categories CRUD (Independent Storefront Display Sections)
  // =========================================================================
  const saveMenuCategory: CategoryPrototypeContextValue['saveMenuCategory'] = useCallback(
    (cat) => {
      const en = cat.name.en.trim();
      if (!en) {
        return { ok: false, error: 'English name is required.' };
      }
      const duplicate = menuCategories.find(
        (c) => c.id !== cat.id && c.name.en.trim().toLowerCase() === en.toLowerCase()
      );
      if (duplicate) {
        return { ok: false, error: `Menu category "${en}" already exists.` };
      }
      const normalized: ProtoMenuCategory = {
        ...cat,
        id: cat.id || makeProtoId('mcat', en),
        name: {
          en,
          zh: cat.name.zh.trim() || en,
          km: cat.name.km.trim() || en,
        },
        compatibleItemTypes:
          cat.compatibleItemTypes.length > 0 ? cat.compatibleItemTypes : ['Product'],
      };
      setMenuCategories((prev) =>
        cat.id ? prev.map((c) => (c.id === cat.id ? normalized : c)) : [...prev, normalized]
      );
      showToast(
        cat.id
          ? `Updated menu category "${normalized.name.en}".`
          : `Created menu category "${normalized.name.en}".`
      );
      return { ok: true, category: normalized };
    },
    [menuCategories, showToast]
  );

  const toggleMenuCategoryStatus = useCallback(
    (id: string) => {
      setMenuCategories((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, status: c.status === 'active' ? 'inactive' : 'active' } : c
        )
      );
      showToast('Menu category status updated.');
    },
    [showToast]
  );

  const reorderMenuCategory = useCallback((id: string, direction: 'up' | 'down') => {
    setMenuCategories((prev) => {
      const sorted = [...prev].sort((a, b) => a.displayOrder - b.displayOrder);
      const idx = sorted.findIndex((c) => c.id === id);
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (idx < 0 || swapIdx < 0 || swapIdx >= sorted.length) return prev;
      const cur = sorted[idx];
      const neighbor = sorted[swapIdx];
      return prev.map((c) => {
        if (c.id === cur.id) return { ...c, displayOrder: neighbor.displayOrder };
        if (c.id === neighbor.id) return { ...c, displayOrder: cur.displayOrder };
        return c;
      });
    });
  }, []);

  const deleteMenuCategory = useCallback(
    (id: string) => {
      setMenuCategories((prev) => prev.filter((c) => c.id !== id));
      showToast('Deleted menu category.');
    },
    [showToast]
  );

  // =========================================================================
  // Merchant Catalog Items CRUD
  // =========================================================================
  const saveCatalogItem: CategoryPrototypeContextValue['saveCatalogItem'] = useCallback(
    (item) => {
      const resolved: ProtoMerchantCatalogItem = {
        ...item,
        id: item.id || makeProtoId('cat_item', item.name),
        updatedAt: nowTimeString(),
      };
      setCatalogItems((prev) => {
        if (item.id) {
          return prev.map((it) => (it.id === item.id ? resolved : it));
        }
        return [resolved, ...prev];
      });
      return resolved;
    },
    []
  );

  const toggleCatalogItemStatus = useCallback(
    (id: string) => {
      setCatalogItems((prev) =>
        prev.map((it) =>
          it.id === id
            ? {
                ...it,
                status: it.status === 'active' ? 'inactive' : 'active',
                updatedAt: nowTimeString(),
              }
            : it
        )
      );
      showToast('Item status updated.');
    },
    [showToast]
  );

  const toggleCatalogItemAvailability = useCallback(
    (id: string) => {
      setCatalogItems((prev) =>
        prev.map((it) =>
          it.id === id
            ? { ...it, available: !it.available, updatedAt: nowTimeString() }
            : it
        )
      );
      showToast('Item availability updated.');
    },
    [showToast]
  );

  const deleteCatalogItem = useCallback(
    (id: string) => {
      setCatalogItems((prev) => prev.filter((it) => it.id !== id));
      showToast('Item deleted from Menu Management.');
    },
    [showToast]
  );

  // =========================================================================
  // Cascading Selectors & Existing Product Health Check
  // =========================================================================
  const getProductPathLabels: CategoryPrototypeContextValue['getProductPathLabels'] =
    useCallback(
      (productCategoryId: string, productSubcategoryId: string) => {
        const sub = productSubcategories.find((s) => s.id === productSubcategoryId);
        const cat =
          productCategories.find((c) => c.id === productCategoryId) ??
          (sub ? productCategories.find((c) => c.id === sub.productCategoryId) : undefined);
        const parts = [cat?.name.en, sub?.name.en].filter(Boolean);
        return {
          category: cat,
          subcategory: sub,
          label: parts.join(' → ') || 'Unassigned',
        };
      },
      [productCategories, productSubcategories]
    );

  const getActiveProductTree: CategoryPrototypeContextValue['getActiveProductTree'] =
    useCallback(() => {
      const categories = productCategories
        .filter((c) => c.status === 'active')
        .sort((a, b) => a.displayOrder - b.displayOrder);

      const subcategoriesByCategory: Record<string, ProtoProductSubcategory[]> = {};
      let totalSubcategories = 0;

      for (const cat of categories) {
        const subs = productSubcategories
          .filter((s) => s.productCategoryId === cat.id && s.status === 'active')
          .sort((a, b) => a.displayOrder - b.displayOrder);
        subcategoriesByCategory[cat.id] = subs;
        totalSubcategories += subs.length;
      }

      return {
        categories,
        subcategoriesByCategory,
        totalSubcategories,
      };
    }, [productCategories, productSubcategories]);

  const getActiveMenuCategories: CategoryPrototypeContextValue['getActiveMenuCategories'] =
    useCallback(
      () =>
        menuCategories
          .filter((c) => c.status === 'active')
          .sort((a, b) => a.displayOrder - b.displayOrder),
      [menuCategories]
    );

  const getCatalogItemCategoryHealth: CategoryPrototypeContextValue['getCatalogItemCategoryHealth'] =
    useCallback(
      (item: ProtoMerchantCatalogItem) => {
        const reasons: string[] = [];
        const cat = productCategories.find((c) => c.id === item.productCategoryId);
        const sub = productSubcategories.find((s) => s.id === item.productSubcategoryId);

        if (!cat) {
          reasons.push('Assigned Product Category was removed');
        } else if (cat.status !== 'active') {
          reasons.push(`Product Category "${cat.name.en}" is inactive`);
        }

        if (!sub) {
          reasons.push('Assigned Product Subcategory was removed');
        } else {
          if (sub.status !== 'active') {
            reasons.push(`Product Subcategory "${sub.name.en}" is inactive`);
          }
          if (sub.productCategoryId !== item.productCategoryId) {
            reasons.push(`Subcategory "${sub.name.en}" does not match selected Product Category`);
          }
        }

        return {
          needsReview: reasons.length > 0,
          reasons,
        };
      },
      [productCategories, productSubcategories]
    );

  const value = useMemo<CategoryPrototypeContextValue>(
    () => ({
      productCategories,
      productSubcategories,
      menuCategories,
      catalogItems,
      saveProductCategory,
      toggleProductCategoryStatus,
      reorderProductCategory,
      deleteProductCategory,
      saveProductSubcategory,
      toggleProductSubcategoryStatus,
      reorderProductSubcategory,
      deleteProductSubcategory,
      saveMenuCategory,
      toggleMenuCategoryStatus,
      reorderMenuCategory,
      deleteMenuCategory,
      saveCatalogItem,
      toggleCatalogItemStatus,
      toggleCatalogItemAvailability,
      deleteCatalogItem,
      getProductPathLabels,
      getActiveProductTree,
      getActiveMenuCategories,
      getCatalogItemCategoryHealth,
    }),
    [
      productCategories,
      productSubcategories,
      menuCategories,
      catalogItems,
      saveProductCategory,
      toggleProductCategoryStatus,
      reorderProductCategory,
      deleteProductCategory,
      saveProductSubcategory,
      toggleProductSubcategoryStatus,
      reorderProductSubcategory,
      deleteProductSubcategory,
      saveMenuCategory,
      toggleMenuCategoryStatus,
      reorderMenuCategory,
      deleteMenuCategory,
      saveCatalogItem,
      toggleCatalogItemStatus,
      toggleCatalogItemAvailability,
      deleteCatalogItem,
      getProductPathLabels,
      getActiveProductTree,
      getActiveMenuCategories,
      getCatalogItemCategoryHealth,
    ]
  );

  return (
    <CategoryPrototypeContext.Provider value={value}>
      {children}
    </CategoryPrototypeContext.Provider>
  );
};

export function useCategoryPrototype(): CategoryPrototypeContextValue {
  const ctx = useContext(CategoryPrototypeContext);
  if (!ctx) {
    throw new Error('useCategoryPrototype must be used within CategoryPrototypeProvider');
  }
  return ctx;
}
