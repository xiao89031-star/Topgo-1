import React, { createContext, useContext, useMemo, useState } from 'react';
import {
  INITIAL_ATTRIBUTES,
  INITIAL_ATTRIBUTE_TEMPLATES,
  INITIAL_CONFIG_BRANCHES,
  INITIAL_CONFIG_MERCHANTS,
  INITIAL_CONFIG_MOCK_PRODUCTS,
  INITIAL_CONFIG_SHOPS,
  INITIAL_PRODUCT_CATEGORIES,
  INITIAL_SHOP_CATEGORIES,
  INITIAL_VERTICALS,
} from '../data/platformConfigPhase1Seed';
import {
  AttributeTemplate,
  BusinessVertical,
  ConfigBranch,
  ConfigMerchant,
  ConfigMockProduct,
  ConfigShop,
  Phase1Status,
  Phase1VerificationStatus,
  PlatformProductCategory,
  PlatformShopCategory,
  ProductAttribute,
} from '../types/platformConfigPhase1';

export interface MutationResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

export interface VerticalStats {
  shopCategoryCount: number;
  productCategoryCount: number;
  attributeCount: number;
  templateCount: number;
  merchantCount: number;
  shopCount: number;
  mockProductCount: number;
  totalReferences: number;
}

interface PlatformConfigPhase1ContextValue {
  verticals: BusinessVertical[];
  shopCategories: PlatformShopCategory[];
  productCategories: PlatformProductCategory[];
  attributes: ProductAttribute[];
  attributeTemplates: AttributeTemplate[];
  merchants: ConfigMerchant[];
  shops: ConfigShop[];
  branches: ConfigBranch[];
  mockProducts: ConfigMockProduct[];

  // Helpers
  getVerticalById: (id: string) => BusinessVertical | undefined;
  getVerticalStats: (verticalId: string) => VerticalStats;
  getShopCategoryShopCount: (categoryId: string) => number;
  getProductCategoryProductCount: (categoryId: string) => number;
  getMerchantShopCount: (merchantId: string) => number;
  getMerchantBranchCount: (merchantId: string) => number;
  getShopBranchCount: (shopId: string) => number;

  // Vertical CRUD
  saveVertical: (
    input: Omit<BusinessVertical, 'id' | 'updatedAt'> & { id?: string }
  ) => MutationResult<BusinessVertical>;
  toggleVerticalStatus: (id: string) => void;
  deleteVertical: (id: string) => MutationResult;

  // Shop Category CRUD
  saveShopCategory: (
    input: Omit<PlatformShopCategory, 'id' | 'updatedAt'> & { id?: string }
  ) => MutationResult<PlatformShopCategory>;
  toggleShopCategoryStatus: (id: string) => void;
  deleteShopCategory: (id: string) => MutationResult;

  // Product Category CRUD
  saveProductCategory: (
    input: Omit<PlatformProductCategory, 'id' | 'updatedAt'> & { id?: string }
  ) => MutationResult<PlatformProductCategory>;
  toggleProductCategoryStatus: (id: string) => void;
  deleteProductCategory: (id: string) => MutationResult;

  // Product Attribute CRUD
  saveAttribute: (
    input: Omit<ProductAttribute, 'id' | 'updatedAt'> & { id?: string }
  ) => MutationResult<ProductAttribute>;
  toggleAttributeStatus: (id: string) => void;
  deleteAttribute: (id: string) => MutationResult;

  // Attribute Template CRUD
  saveAttributeTemplate: (
    input: Omit<AttributeTemplate, 'id' | 'updatedAt'> & {
      id?: string;
      assignedProductCategoryIds?: string[];
    }
  ) => MutationResult<AttributeTemplate>;
  toggleAttributeTemplateStatus: (id: string) => void;
  deleteAttributeTemplate: (id: string) => MutationResult;
  assignTemplateToCategories: (
    templateId: string,
    productCategoryIds: string[]
  ) => MutationResult;

  // Merchant Actions
  updateMerchantVerticals: (merchantId: string, verticalIds: string[]) => MutationResult;
  setMerchantVerification: (
    merchantId: string,
    status: Phase1VerificationStatus,
    note?: string
  ) => void;
  toggleMerchantAccountStatus: (merchantId: string) => void;
  saveMerchantBasic: (
    input: Pick<
      ConfigMerchant,
      | 'id'
      | 'merchantName'
      | 'businessName'
      | 'contactPerson'
      | 'phone'
      | 'email'
      | 'registrationNumber'
      | 'address'
      | 'city'
    >
  ) => MutationResult;

  // Shop CRUD
  saveShop: (
    input: Omit<ConfigShop, 'id' | 'updatedAt'> & { id?: string }
  ) => MutationResult<ConfigShop>;
  toggleShopStatus: (shopId: string) => void;
  setShopVerification: (shopId: string, status: Phase1VerificationStatus) => void;

  // Branch CRUD
  saveBranch: (
    input: Omit<ConfigBranch, 'id' | 'updatedAt'> & { id?: string }
  ) => MutationResult<ConfigBranch>;
  toggleBranchStatus: (branchId: string) => void;
  deleteBranch: (branchId: string) => MutationResult;

  // Mock Product Simulator
  saveMockProduct: (
    input: Omit<ConfigMockProduct, 'id'> & { id?: string }
  ) => MutationResult<ConfigMockProduct>;

  resetPhase1DemoData: () => void;
}

const PlatformConfigPhase1Context = createContext<PlatformConfigPhase1ContextValue | null>(null);

function nowTimestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function nextId(prefix: string, existingIds: string[]): string {
  const nums = existingIds
    .map((id) => {
      const m = id.match(/(\d+)$/);
      return m ? Number(m[1]) : 0;
    })
    .filter((n) => !Number.isNaN(n));
  const max = nums.length ? Math.max(...nums) : 1000;
  return `${prefix}${max + 1}`;
}

function normalizeCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_')
    .replace(/[^A-Z0-9_-]/g, '');
}

function wouldCreateShopCategoryCycle(
  list: PlatformShopCategory[],
  itemId: string,
  candidateParentId: string | null
): boolean {
  let cursor = candidateParentId;
  const seen = new Set<string>([itemId]);
  while (cursor) {
    if (seen.has(cursor)) return true;
    seen.add(cursor);
    cursor = list.find((c) => c.id === cursor)?.parentId ?? null;
  }
  return false;
}

function wouldCreateProductCategoryCycle(
  list: PlatformProductCategory[],
  itemId: string,
  candidateParentId: string | null
): boolean {
  let cursor = candidateParentId;
  const seen = new Set<string>([itemId]);
  while (cursor) {
    if (seen.has(cursor)) return true;
    seen.add(cursor);
    cursor = list.find((c) => c.id === cursor)?.parentId ?? null;
  }
  return false;
}

export const PlatformConfigPhase1Provider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [verticals, setVerticals] = useState<BusinessVertical[]>(INITIAL_VERTICALS);
  const [shopCategories, setShopCategories] =
    useState<PlatformShopCategory[]>(INITIAL_SHOP_CATEGORIES);
  const [productCategories, setProductCategories] =
    useState<PlatformProductCategory[]>(INITIAL_PRODUCT_CATEGORIES);
  const [attributes, setAttributes] = useState<ProductAttribute[]>(INITIAL_ATTRIBUTES);
  const [attributeTemplates, setAttributeTemplates] = useState<AttributeTemplate[]>(
    INITIAL_ATTRIBUTE_TEMPLATES
  );
  const [merchants, setMerchants] = useState<ConfigMerchant[]>(INITIAL_CONFIG_MERCHANTS);
  const [shops, setShops] = useState<ConfigShop[]>(INITIAL_CONFIG_SHOPS);
  const [branches, setBranches] = useState<ConfigBranch[]>(INITIAL_CONFIG_BRANCHES);
  const [mockProducts, setMockProducts] = useState<ConfigMockProduct[]>(
    INITIAL_CONFIG_MOCK_PRODUCTS
  );

  const getVerticalById = (id: string) => verticals.find((v) => v.id === id);

  const getVerticalStats = (verticalId: string): VerticalStats => {
    const shopCategoryCount = shopCategories.filter((c) => c.verticalId === verticalId).length;
    const productCategoryCount = productCategories.filter(
      (c) => c.verticalId === verticalId
    ).length;
    const attributeCount = attributes.filter((a) => a.verticalId === verticalId).length;
    const templateCount = attributeTemplates.filter((t) => t.verticalId === verticalId).length;
    const merchantCount = merchants.filter((m) => m.verticalIds.includes(verticalId)).length;
    const shopCount = shops.filter((s) => s.verticalId === verticalId).length;
    const mockProductCount = mockProducts.filter((p) => p.verticalId === verticalId).length;
    return {
      shopCategoryCount,
      productCategoryCount,
      attributeCount,
      templateCount,
      merchantCount,
      shopCount,
      mockProductCount,
      totalReferences:
        shopCategoryCount +
        productCategoryCount +
        attributeCount +
        templateCount +
        merchantCount +
        shopCount +
        mockProductCount,
    };
  };

  const getShopCategoryShopCount = (categoryId: string) => {
    const childIds = shopCategories.filter((c) => c.parentId === categoryId).map((c) => c.id);
    const allIds = new Set([categoryId, ...childIds]);
    return shops.filter((s) => s.shopCategoryIds.some((id) => allIds.has(id))).length;
  };

  const getProductCategoryProductCount = (categoryId: string) => {
    const childIds = productCategories.filter((c) => c.parentId === categoryId).map((c) => c.id);
    const allIds = new Set([categoryId, ...childIds]);
    return mockProducts.filter((p) => allIds.has(p.productCategoryId)).length;
  };

  const getMerchantShopCount = (merchantId: string) =>
    shops.filter((s) => s.merchantId === merchantId).length;

  const getMerchantBranchCount = (merchantId: string) => {
    const merchantShopIds = new Set(
      shops.filter((s) => s.merchantId === merchantId).map((s) => s.id)
    );
    return branches.filter((b) => merchantShopIds.has(b.shopId)).length;
  };

  const getShopBranchCount = (shopId: string) =>
    branches.filter((b) => b.shopId === shopId).length;

  // 1. Business Vertical CRUD
  const saveVertical: PlatformConfigPhase1ContextValue['saveVertical'] = (input) => {
    const code = normalizeCode(input.code);
    const enName = input.name.en.trim();
    if (!enName) return { ok: false, error: 'Vertical Name (English) is required.' };
    if (!code) return { ok: false, error: 'Vertical Code is required (letters, numbers, _ or -).' };

    const duplicate = verticals.find(
      (v) => v.code.toUpperCase() === code && v.id !== input.id
    );
    if (duplicate) {
      return {
        ok: false,
        error: `Vertical Code "${code}" is already used by "${duplicate.name.en}".`,
      };
    }

    const updatedAt = nowTimestamp();
    if (input.id) {
      let updated: BusinessVertical | undefined;
      setVerticals((prev) =>
        prev.map((v) => {
          if (v.id !== input.id) return v;
          updated = {
            ...v,
            ...input,
            id: v.id,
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

    const id = `vert_${code.toLowerCase()}_${Date.now().toString(36).slice(-4)}`;
    const created: BusinessVertical = {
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
    setVerticals((prev) => [...prev, created]);
    return { ok: true, data: created };
  };

  const toggleVerticalStatus = (id: string) => {
    const ts = nowTimestamp();
    setVerticals((prev) =>
      prev.map((v) =>
        v.id === id
          ? { ...v, status: v.status === 'Active' ? 'Inactive' : 'Active', updatedAt: ts }
          : v
      )
    );
  };

  const deleteVertical = (id: string): MutationResult => {
    const stats = getVerticalStats(id);
    if (stats.totalReferences > 0) {
      const parts: string[] = [];
      if (stats.shopCategoryCount) parts.push(`${stats.shopCategoryCount} Shop Categor${stats.shopCategoryCount === 1 ? 'y' : 'ies'}`);
      if (stats.productCategoryCount) parts.push(`${stats.productCategoryCount} Product Categor${stats.productCategoryCount === 1 ? 'y' : 'ies'}`);
      if (stats.attributeCount) parts.push(`${stats.attributeCount} Attribute(s)`);
      if (stats.templateCount) parts.push(`${stats.templateCount} Template(s)`);
      if (stats.merchantCount) parts.push(`${stats.merchantCount} Merchant(s)`);
      if (stats.shopCount) parts.push(`${stats.shopCount} Shop(s)`);
      if (stats.mockProductCount) parts.push(`${stats.mockProductCount} Product(s)`);
      return {
        ok: false,
        error: `Cannot delete this Business Vertical because it is linked to ${parts.join(', ')}. Disable the vertical instead to preserve existing references.`,
      };
    }
    setVerticals((prev) => prev.filter((v) => v.id !== id));
    return { ok: true };
  };

  // 2. Shop Category CRUD
  const saveShopCategory: PlatformConfigPhase1ContextValue['saveShopCategory'] = (input) => {
    const enName = input.name.en.trim();
    const code = normalizeCode(input.code);
    if (!enName) return { ok: false, error: 'Category Name (English) is required.' };
    if (!code) return { ok: false, error: 'Category Code is required.' };
    if (!verticals.some((v) => v.id === input.verticalId)) {
      return { ok: false, error: 'Please select a valid Business Vertical.' };
    }

    const dup = shopCategories.find((c) => c.code.toUpperCase() === code && c.id !== input.id);
    if (dup) {
      return {
        ok: false,
        error: `Shop Category Code "${code}" is already used by "${dup.name.en}".`,
      };
    }

    if (input.parentId) {
      const parent = shopCategories.find((c) => c.id === input.parentId);
      if (!parent) return { ok: false, error: 'Selected Parent Category does not exist.' };
      if (parent.verticalId !== input.verticalId) {
        return {
          ok: false,
          error: 'Parent Shop Category must belong to the same Business Vertical.',
        };
      }
      if (input.id && wouldCreateShopCategoryCycle(shopCategories, input.id, input.parentId)) {
        return { ok: false, error: 'A category cannot be placed under itself or its own subcategory.' };
      }
    }

    if (input.id) {
      const existing = shopCategories.find((c) => c.id === input.id);
      if (existing && existing.verticalId !== input.verticalId) {
        const hasChildren = shopCategories.some((c) => c.parentId === input.id);
        const usedByShops = shops.some((s) => s.shopCategoryIds.includes(input.id!));
        if (hasChildren || usedByShops) {
          return {
            ok: false,
            error:
              'Cannot change Business Vertical while this category has subcategories or is assigned to shops.',
          };
        }
      }
    }

    const updatedAt = nowTimestamp();
    if (input.id) {
      let updated: PlatformShopCategory | undefined;
      setShopCategories((prev) =>
        prev.map((c) => {
          if (c.id !== input.id) return c;
          updated = {
            ...c,
            ...input,
            id: c.id,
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

    const id = `sc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const created: PlatformShopCategory = {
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
    setShopCategories((prev) => [...prev, created]);
    return { ok: true, data: created };
  };

  const toggleShopCategoryStatus = (id: string) => {
    const ts = nowTimestamp();
    setShopCategories((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, status: c.status === 'Active' ? 'Inactive' : 'Active', updatedAt: ts }
          : c
      )
    );
  };

  const deleteShopCategory = (id: string): MutationResult => {
    const childrenCount = shopCategories.filter((c) => c.parentId === id).length;
    if (childrenCount > 0) {
      return {
        ok: false,
        error: `Cannot delete this Shop Category because it has ${childrenCount} subcategory(s). Delete or reassign subcategories first, or disable it instead.`,
      };
    }
    const usedByShops = shops.filter((s) => s.shopCategoryIds.includes(id));
    if (usedByShops.length > 0) {
      return {
        ok: false,
        error: `Cannot delete this Shop Category because it is assigned to ${usedByShops.length} shop(s) (${usedByShops.map((s) => s.name.en).join(', ')}). Disable it instead.`,
      };
    }
    setShopCategories((prev) => prev.filter((c) => c.id !== id));
    return { ok: true };
  };

  // 3. Product Category CRUD
  const saveProductCategory: PlatformConfigPhase1ContextValue['saveProductCategory'] = (input) => {
    const enName = input.name.en.trim();
    const code = normalizeCode(input.code);
    if (!enName) return { ok: false, error: 'Product Category Name (English) is required.' };
    if (!code) return { ok: false, error: 'Category Code is required.' };
    if (!verticals.some((v) => v.id === input.verticalId)) {
      return { ok: false, error: 'Please select a valid Business Vertical.' };
    }

    const dup = productCategories.find(
      (c) => c.code.toUpperCase() === code && c.verticalId === input.verticalId && c.id !== input.id
    );
    if (dup) {
      return {
        ok: false,
        error: `Code "${code}" already exists in this Business Vertical ("${dup.name.en}").`,
      };
    }

    if (input.parentId) {
      const parent = productCategories.find((c) => c.id === input.parentId);
      if (!parent || parent.verticalId !== input.verticalId) {
        return {
          ok: false,
          error: 'Parent Product Category must belong to the same Business Vertical.',
        };
      }
      if (input.id && wouldCreateProductCategoryCycle(productCategories, input.id, input.parentId)) {
        return {
          ok: false,
          error: 'A product category cannot be nested under itself or its own descendant.',
        };
      }
    }

    if (input.attributeTemplateId) {
      const tpl = attributeTemplates.find((t) => t.id === input.attributeTemplateId);
      if (!tpl || tpl.verticalId !== input.verticalId) {
        return {
          ok: false,
          error: 'Selected Attribute Template must belong to the same Business Vertical.',
        };
      }
    }

    if (input.id) {
      const existing = productCategories.find((c) => c.id === input.id);
      if (existing && existing.verticalId !== input.verticalId) {
        const hasChildren = productCategories.some((c) => c.parentId === input.id);
        const usedByProds = mockProducts.some((p) => p.productCategoryId === input.id);
        const usedByAttrs = attributes.some((a) =>
          a.applicableProductCategoryIds.includes(input.id!)
        );
        if (hasChildren || usedByProds || usedByAttrs) {
          return {
            ok: false,
            error:
              'Cannot change Business Vertical while this category has child categories, linked attributes, or products.',
          };
        }
      }
    }

    const updatedAt = nowTimestamp();
    if (input.id) {
      let updated: PlatformProductCategory | undefined;
      setProductCategories((prev) =>
        prev.map((c) => {
          if (c.id !== input.id) return c;
          updated = {
            ...c,
            ...input,
            id: c.id,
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

    const id = `pc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const created: PlatformProductCategory = {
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
    setProductCategories((prev) => [...prev, created]);
    return { ok: true, data: created };
  };

  const toggleProductCategoryStatus = (id: string) => {
    const ts = nowTimestamp();
    setProductCategories((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, status: c.status === 'Active' ? 'Inactive' : 'Active', updatedAt: ts }
          : c
      )
    );
  };

  const deleteProductCategory = (id: string): MutationResult => {
    const children = productCategories.filter((c) => c.parentId === id);
    if (children.length > 0) {
      return {
        ok: false,
        error: `Cannot delete Product Category because it has ${children.length} child category(s). Remove child categories or disable it instead.`,
      };
    }
    const linkedProducts = mockProducts.filter((p) => p.productCategoryId === id);
    if (linkedProducts.length > 0) {
      return {
        ok: false,
        error: `Cannot delete Product Category because ${linkedProducts.length} product(s) are assigned to it. Disable it instead.`,
      };
    }
    const linkedAttrs = attributes.filter((a) => a.applicableProductCategoryIds.includes(id));
    if (linkedAttrs.length > 0) {
      return {
        ok: false,
        error: `Cannot delete Product Category because ${linkedAttrs.length} attribute(s) reference it (${linkedAttrs.map((a) => a.name.en).join(', ')}). Disable it instead.`,
      };
    }
    setProductCategories((prev) => prev.filter((c) => c.id !== id));
    return { ok: true };
  };

  // 4. Product Attribute CRUD
  const saveAttribute: PlatformConfigPhase1ContextValue['saveAttribute'] = (input) => {
    const enName = input.name.en.trim();
    const code = normalizeCode(input.code);
    if (!enName) return { ok: false, error: 'Attribute Name (English) is required.' };
    if (!code) return { ok: false, error: 'Attribute Code is required.' };
    if (!verticals.some((v) => v.id === input.verticalId)) {
      return { ok: false, error: 'Please select a valid Business Vertical.' };
    }

    const dup = attributes.find((a) => a.code.toUpperCase() === code && a.id !== input.id);
    if (dup) {
      return {
        ok: false,
        error: `Attribute Code "${code}" must be unique. It is already assigned to "${dup.name.en}".`,
      };
    }

    const isSelectType = input.type === 'single_select' || input.type === 'multiple_select';
    const cleanOptions = isSelectType
      ? input.options
          .filter((o) => o.label.trim())
          .map((o, idx) => ({
            ...o,
            label: o.label.trim(),
            value: o.value.trim() || o.label.trim().toLowerCase().replace(/\s+/g, '_'),
            displayOrder: idx + 1,
          }))
      : [];

    if (isSelectType && cleanOptions.length === 0) {
      return {
        ok: false,
        error: 'Single Select and Multiple Select attributes must define at least one option.',
      };
    }

    const validCategoryIds = input.applicableProductCategoryIds.filter((catId) =>
      productCategories.some((c) => c.id === catId && c.verticalId === input.verticalId)
    );

    const updatedAt = nowTimestamp();
    if (input.id) {
      let updated: ProductAttribute | undefined;
      setAttributes((prev) =>
        prev.map((a) => {
          if (a.id !== input.id) return a;
          updated = {
            ...a,
            ...input,
            id: a.id,
            code,
            name: {
              en: enName,
              km: input.name.km.trim(),
              zh: input.name.zh.trim(),
            },
            description: input.description.trim(),
            applicableProductCategoryIds: validCategoryIds,
            options: cleanOptions,
            updatedAt,
          };
          return updated;
        })
      );
      return { ok: true, data: updated };
    }

    const id = `attr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const created: ProductAttribute = {
      ...input,
      id,
      code,
      name: {
        en: enName,
        km: input.name.km.trim(),
        zh: input.name.zh.trim(),
      },
      description: input.description.trim(),
      applicableProductCategoryIds: validCategoryIds,
      options: cleanOptions,
      updatedAt,
    };
    setAttributes((prev) => [...prev, created]);
    return { ok: true, data: created };
  };

  const toggleAttributeStatus = (id: string) => {
    const ts = nowTimestamp();
    setAttributes((prev) =>
      prev.map((a) =>
        a.id === id
          ? { ...a, status: a.status === 'Active' ? 'Inactive' : 'Active', updatedAt: ts }
          : a
      )
    );
  };

  const deleteAttribute = (id: string): MutationResult => {
    const usedTemplates = attributeTemplates.filter((t) => t.attributeIds.includes(id));
    if (usedTemplates.length > 0) {
      return {
        ok: false,
        error: `Cannot delete attribute because it is included in Attribute Template(s): ${usedTemplates.map((t) => t.name).join(', ')}. Remove it from templates or disable it instead.`,
      };
    }
    const usedProducts = mockProducts.filter((p) => id in p.attributeValues);
    if (usedProducts.length > 0) {
      return {
        ok: false,
        error: `Cannot delete attribute because it holds data on ${usedProducts.length} product(s). Disable it instead.`,
      };
    }
    setAttributes((prev) => prev.filter((a) => a.id !== id));
    return { ok: true };
  };

  // 5. Attribute Template CRUD
  const saveAttributeTemplate: PlatformConfigPhase1ContextValue['saveAttributeTemplate'] = (
    input
  ) => {
    const name = input.name.trim();
    const code = normalizeCode(input.code);
    if (!name) return { ok: false, error: 'Template Name is required.' };
    if (!code) return { ok: false, error: 'Template Code is required.' };
    if (!verticals.some((v) => v.id === input.verticalId)) {
      return { ok: false, error: 'Please select a valid Business Vertical.' };
    }

    const dup = attributeTemplates.find((t) => t.code.toUpperCase() === code && t.id !== input.id);
    if (dup) {
      return { ok: false, error: `Template Code "${code}" is already used by "${dup.name}".` };
    }

    const validAttributeIds = input.attributeIds.filter((attrId) =>
      attributes.some((a) => a.id === attrId && a.verticalId === input.verticalId)
    );

    const updatedAt = nowTimestamp();
    const templateId =
      input.id ?? `tpl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;

    let saved: AttributeTemplate;
    if (input.id) {
      saved = {
        id: templateId,
        code,
        name,
        description: input.description.trim(),
        verticalId: input.verticalId,
        attributeIds: validAttributeIds,
        status: input.status,
        updatedAt,
      };
      setAttributeTemplates((prev) => prev.map((t) => (t.id === templateId ? saved : t)));
    } else {
      saved = {
        id: templateId,
        code,
        name,
        description: input.description.trim(),
        verticalId: input.verticalId,
        attributeIds: validAttributeIds,
        status: input.status,
        updatedAt,
      };
      setAttributeTemplates((prev) => [...prev, saved]);
    }

    if (input.assignedProductCategoryIds) {
      const targetSet = new Set(input.assignedProductCategoryIds);
      setProductCategories((prev) =>
        prev.map((cat) => {
          if (cat.verticalId !== input.verticalId) {
            return cat.attributeTemplateId === templateId
              ? { ...cat, attributeTemplateId: undefined, updatedAt }
              : cat;
          }
          if (targetSet.has(cat.id)) {
            return { ...cat, attributeTemplateId: templateId, updatedAt };
          }
          if (cat.attributeTemplateId === templateId) {
            return { ...cat, attributeTemplateId: undefined, updatedAt };
          }
          return cat;
        })
      );
    }

    return { ok: true, data: saved };
  };

  const toggleAttributeTemplateStatus = (id: string) => {
    const ts = nowTimestamp();
    setAttributeTemplates((prev) =>
      prev.map((t) =>
        t.id === id
          ? { ...t, status: t.status === 'Active' ? 'Inactive' : 'Active', updatedAt: ts }
          : t
      )
    );
  };

  const deleteAttributeTemplate = (id: string): MutationResult => {
    const linkedCats = productCategories.filter((c) => c.attributeTemplateId === id);
    if (linkedCats.length > 0) {
      return {
        ok: false,
        error: `Cannot delete Attribute Template because it is assigned to ${linkedCats.length} Product Category(s) (${linkedCats.map((c) => c.name.en).join(', ')}). Unassign or disable it instead.`,
      };
    }
    setAttributeTemplates((prev) => prev.filter((t) => t.id !== id));
    return { ok: true };
  };

  const assignTemplateToCategories = (
    templateId: string,
    productCategoryIds: string[]
  ): MutationResult => {
    const tpl = attributeTemplates.find((t) => t.id === templateId);
    if (!tpl) return { ok: false, error: 'Attribute Template not found.' };
    const ts = nowTimestamp();
    const selectedSet = new Set(productCategoryIds);
    setProductCategories((prev) =>
      prev.map((c) => {
        if (c.verticalId !== tpl.verticalId) return c;
        if (selectedSet.has(c.id)) {
          return { ...c, attributeTemplateId: templateId, updatedAt: ts };
        }
        if (c.attributeTemplateId === templateId) {
          return { ...c, attributeTemplateId: undefined, updatedAt: ts };
        }
        return c;
      })
    );
    return { ok: true };
  };

  // 6. Merchant & Shop & Branch Configuration
  const updateMerchantVerticals = (
    merchantId: string,
    verticalIds: string[]
  ): MutationResult => {
    if (verticalIds.length === 0) {
      return { ok: false, error: 'A merchant must have at least one Business Vertical assigned.' };
    }
    const existing = merchants.find((m) => m.id === merchantId);
    if (!existing) return { ok: false, error: 'Merchant not found.' };

    // Prevent removing a vertical if the merchant still has active/existing shops under it
    const removedVerticals = existing.verticalIds.filter((vid) => !verticalIds.includes(vid));
    for (const removedId of removedVerticals) {
      const dependentShops = shops.filter(
        (s) => s.merchantId === merchantId && s.verticalId === removedId
      );
      if (dependentShops.length > 0) {
        const vName = getVerticalById(removedId)?.name.en ?? removedId;
        return {
          ok: false,
          error: `Cannot remove "${vName}" vertical because shop "${dependentShops[0].name.en}" operates under it.`,
        };
      }
    }

    const ts = nowTimestamp();
    const names = verticalIds.map((vid) => getVerticalById(vid)?.name.en ?? vid).join(', ');
    setMerchants((prev) =>
      prev.map((m) =>
        m.id === merchantId
          ? {
              ...m,
              verticalIds,
              activityHistory: [
                {
                  id: `act_${Date.now().toString(36)}`,
                  action: `Updated assigned Business Verticals to: ${names}`,
                  actor: 'Ram (Super Admin)',
                  timestamp: ts,
                },
                ...m.activityHistory,
              ],
            }
          : m
      )
    );
    return { ok: true };
  };

  const setMerchantVerification = (
    merchantId: string,
    status: Phase1VerificationStatus,
    note?: string
  ) => {
    const ts = nowTimestamp();
    setMerchants((prev) =>
      prev.map((m) =>
        m.id === merchantId
          ? {
              ...m,
              verificationStatus: status,
              activityHistory: [
                {
                  id: `act_${Date.now().toString(36)}`,
                  action: `Changed verification status to ${status}${note ? ` (${note})` : ''}`,
                  actor: 'Ram (Super Admin)',
                  timestamp: ts,
                },
                ...m.activityHistory,
              ],
            }
          : m
      )
    );
  };

  const toggleMerchantAccountStatus = (merchantId: string) => {
    const ts = nowTimestamp();
    setMerchants((prev) =>
      prev.map((m) => {
        if (m.id !== merchantId) return m;
        const nextStatus: Phase1Status = m.accountStatus === 'Active' ? 'Inactive' : 'Active';
        return {
          ...m,
          accountStatus: nextStatus,
          activityHistory: [
            {
              id: `act_${Date.now().toString(36)}`,
              action: `Set merchant account status to ${nextStatus}`,
              actor: 'Ram (Super Admin)',
              timestamp: ts,
            },
            ...m.activityHistory,
          ],
        };
      })
    );
  };

  const saveMerchantBasic: PlatformConfigPhase1ContextValue['saveMerchantBasic'] = (input) => {
    if (!input.merchantName.trim() || !input.businessName.trim()) {
      return { ok: false, error: 'Merchant Name and Legal Business Name are required.' };
    }
    const ts = nowTimestamp();
    setMerchants((prev) =>
      prev.map((m) =>
        m.id === input.id
          ? {
              ...m,
              ...input,
              activityHistory: [
                {
                  id: `act_${Date.now().toString(36)}`,
                  action: 'Updated merchant business & contact details',
                  actor: 'Ram (Super Admin)',
                  timestamp: ts,
                },
                ...m.activityHistory,
              ],
            }
          : m
      )
    );
    return { ok: true };
  };

  const saveShop: PlatformConfigPhase1ContextValue['saveShop'] = (input) => {
    if (!input.name.en.trim()) {
      return { ok: false, error: 'Shop Name (English) is required.' };
    }
    const merchant = merchants.find((m) => m.id === input.merchantId);
    if (!merchant) {
      return { ok: false, error: 'Please select a valid Merchant.' };
    }
    if (!merchant.verticalIds.includes(input.verticalId)) {
      return {
        ok: false,
        error:
          'Selected Business Vertical is not assigned to this Merchant. Assign the vertical to the Merchant first.',
      };
    }

    const vertical = getVerticalById(input.verticalId);
    if (!vertical) {
      return { ok: false, error: 'Selected Business Vertical does not exist.' };
    }

    const existingShop = input.id ? shops.find((s) => s.id === input.id) : undefined;
    if ((!existingShop || existingShop.verticalId !== input.verticalId) && vertical.status !== 'Active') {
      return {
        ok: false,
        error: `Business Vertical "${vertical.name.en}" is Inactive and cannot be assigned to a new shop.`,
      };
    }

    if (input.shopCategoryIds.length === 0) {
      return { ok: false, error: 'Please assign at least one Shop Category.' };
    }

    const invalidCategories = input.shopCategoryIds.filter((cid) => {
      const cat = shopCategories.find((c) => c.id === cid);
      return !cat || cat.verticalId !== input.verticalId;
    });
    if (invalidCategories.length > 0) {
      return {
        ok: false,
        error: 'All selected Shop Categories must belong to the Shop’s Business Vertical.',
      };
    }

    const updatedAt = nowTimestamp();
    if (input.id) {
      let updated: ConfigShop | undefined;
      setShops((prev) =>
        prev.map((s) => {
          if (s.id !== input.id) return s;
          updated = {
            ...s,
            ...input,
            id: s.id,
            name: {
              en: input.name.en.trim(),
              km: input.name.km.trim(),
              zh: input.name.zh.trim(),
            },
            updatedAt,
          };
          return updated;
        })
      );
      return { ok: true, data: updated };
    }

    const id = nextId('SHP-', shops.map((s) => s.id));
    const created: ConfigShop = {
      ...input,
      id,
      name: {
        en: input.name.en.trim(),
        km: input.name.km.trim(),
        zh: input.name.zh.trim(),
      },
      updatedAt,
    };
    setShops((prev) => [...prev, created]);
    return { ok: true, data: created };
  };

  const toggleShopStatus = (shopId: string) => {
    const ts = nowTimestamp();
    setShops((prev) =>
      prev.map((s) =>
        s.id === shopId
          ? { ...s, status: s.status === 'Active' ? 'Inactive' : 'Active', updatedAt: ts }
          : s
      )
    );
  };

  const setShopVerification = (shopId: string, status: Phase1VerificationStatus) => {
    const ts = nowTimestamp();
    setShops((prev) =>
      prev.map((s) =>
        s.id === shopId ? { ...s, verificationStatus: status, updatedAt: ts } : s
      )
    );
  };

  const saveBranch: PlatformConfigPhase1ContextValue['saveBranch'] = (input) => {
    if (!input.branchName.trim()) {
      return { ok: false, error: 'Branch Name is required.' };
    }
    if (!shops.some((s) => s.id === input.shopId)) {
      return { ok: false, error: 'Please select a valid Parent Shop.' };
    }
    const updatedAt = nowTimestamp();
    if (input.id) {
      let updated: ConfigBranch | undefined;
      setBranches((prev) =>
        prev.map((b) => {
          if (b.id !== input.id) return b;
          updated = { ...b, ...input, id: b.id, updatedAt };
          return updated;
        })
      );
      return { ok: true, data: updated };
    }
    const id = nextId('BRN-', branches.map((b) => b.id));
    const created: ConfigBranch = { ...input, id, updatedAt };
    setBranches((prev) => [...prev, created]);
    return { ok: true, data: created };
  };

  const toggleBranchStatus = (branchId: string) => {
    const ts = nowTimestamp();
    setBranches((prev) =>
      prev.map((b) =>
        b.id === branchId
          ? { ...b, status: b.status === 'Active' ? 'Inactive' : 'Active', updatedAt: ts }
          : b
      )
    );
  };

  const deleteBranch = (branchId: string): MutationResult => {
    setBranches((prev) => prev.filter((b) => b.id !== branchId));
    return { ok: true };
  };

  const saveMockProduct: PlatformConfigPhase1ContextValue['saveMockProduct'] = (input) => {
    if (!input.name.trim()) return { ok: false, error: 'Product / Item Name is required.' };
    const id = input.id ?? nextId('MP-', mockProducts.map((p) => p.id));
    const item: ConfigMockProduct = { ...input, id, name: input.name.trim() };
    setMockProducts((prev) =>
      input.id ? prev.map((p) => (p.id === id ? item : p)) : [item, ...prev]
    );
    return { ok: true, data: item };
  };

  const resetPhase1DemoData = () => {
    setVerticals(INITIAL_VERTICALS);
    setShopCategories(INITIAL_SHOP_CATEGORIES);
    setProductCategories(INITIAL_PRODUCT_CATEGORIES);
    setAttributes(INITIAL_ATTRIBUTES);
    setAttributeTemplates(INITIAL_ATTRIBUTE_TEMPLATES);
    setMerchants(INITIAL_CONFIG_MERCHANTS);
    setShops(INITIAL_CONFIG_SHOPS);
    setBranches(INITIAL_CONFIG_BRANCHES);
    setMockProducts(INITIAL_CONFIG_MOCK_PRODUCTS);
  };

  const value = useMemo<PlatformConfigPhase1ContextValue>(
    () => ({
      verticals,
      shopCategories,
      productCategories,
      attributes,
      attributeTemplates,
      merchants,
      shops,
      branches,
      mockProducts,
      getVerticalById,
      getVerticalStats,
      getShopCategoryShopCount,
      getProductCategoryProductCount,
      getMerchantShopCount,
      getMerchantBranchCount,
      getShopBranchCount,
      saveVertical,
      toggleVerticalStatus,
      deleteVertical,
      saveShopCategory,
      toggleShopCategoryStatus,
      deleteShopCategory,
      saveProductCategory,
      toggleProductCategoryStatus,
      deleteProductCategory,
      saveAttribute,
      toggleAttributeStatus,
      deleteAttribute,
      saveAttributeTemplate,
      toggleAttributeTemplateStatus,
      deleteAttributeTemplate,
      assignTemplateToCategories,
      updateMerchantVerticals,
      setMerchantVerification,
      toggleMerchantAccountStatus,
      saveMerchantBasic,
      saveShop,
      toggleShopStatus,
      setShopVerification,
      saveBranch,
      toggleBranchStatus,
      deleteBranch,
      saveMockProduct,
      resetPhase1DemoData,
    }),
    [
      verticals,
      shopCategories,
      productCategories,
      attributes,
      attributeTemplates,
      merchants,
      shops,
      branches,
      mockProducts,
    ]
  );

  return (
    <PlatformConfigPhase1Context.Provider value={value}>
      {children}
    </PlatformConfigPhase1Context.Provider>
  );
};

export function usePhase1Config() {
  const ctx = useContext(PlatformConfigPhase1Context);
  if (!ctx) {
    throw new Error('usePhase1Config must be used inside PlatformConfigPhase1Provider');
  }
  return ctx;
}
