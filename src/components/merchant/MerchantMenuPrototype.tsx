import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Eye,
  PauseCircle,
  Plus,
  Search,
  Trash2,
  Upload,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  CATALOG_ITEM_TYPES,
  CatalogItemType,
  ProtoMerchantCatalogItem,
  useCategoryPrototype,
} from '../../context/CategoryPrototypeContext';
import { useTopGo } from '../../context/TopGoContext';
import { IMG } from '../../data/seed';
import { ActiveStatus, Merchant } from '../../types/topgo';
import { SafeImage, StatusLabel } from '../shared/TopGoBrand';

export const MerchantMenuPrototype: React.FC<{
  merchant: Merchant;
}> = ({ merchant }) => {
  const { state, showToast } = useTopGo();
  const {
    productCategories,
    menuCategories,
    catalogItems,
    saveCatalogItem,
    toggleCatalogItemStatus,
    toggleCatalogItemAvailability,
    deleteCatalogItem,
    getProductPathLabels,
    getActiveProductTree,
    getActiveMenuCategories,
    getCatalogItemCategoryHealth,
  } = useCategoryPrototype();

  const shopCategory = state.categories.find((c) => c.id === merchant.mainCategoryId);

  // Table Filters
  const [search, setSearch] = useState('');
  const [itemTypeFilter, setItemTypeFilter] = useState<'all' | CatalogItemType>('all');
  const [menuCatFilter, setMenuCatFilter] = useState<string>('all');
  const [prodCatFilter, setProdCatFilter] = useState<string>('all');
  const [healthFilter, setHealthFilter] = useState<'all' | 'needs_review'>('all');

  // Drawer Form State
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ProtoMerchantCatalogItem | null>(null);
  const [photo, setPhoto] = useState('');
  const [photoName, setPhotoName] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [itemType, setItemType] = useState<CatalogItemType>('Product');
  const [menuCategoryId, setMenuCategoryId] = useState('');
  const [productCategoryId, setProductCategoryId] = useState('');
  const [productSubcategoryId, setProductSubcategoryId] = useState('');
  const [itemName, setItemName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState<string>('3.50');
  const [available, setAvailable] = useState<boolean>(true);
  const [status, setStatus] = useState<ActiveStatus>('active');
  const [formError, setFormError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Preview & Delete Confirmation Modals
  const [previewItem, setPreviewItem] = useState<ProtoMerchantCatalogItem | null>(null);
  const [confirmDeleteItem, setConfirmDeleteItem] =
    useState<ProtoMerchantCatalogItem | null>(null);

  // Merchant's catalog items
  const merchantItems = useMemo(
    () => catalogItems.filter((item) => item.merchantId === merchant.id),
    [catalogItems, merchant.id]
  );

  // Health map for existing items (Data Protection: Needs Review detection)
  const itemHealthById = useMemo(() => {
    const map: Record<string, ReturnType<typeof getCatalogItemCategoryHealth>> = {};
    for (const item of merchantItems) {
      map[item.id] = getCatalogItemCategoryHealth(item);
    }
    return map;
  }, [merchantItems, getCatalogItemCategoryHealth]);

  const needsReviewCount = useMemo(
    () => merchantItems.filter((it) => itemHealthById[it.id]?.needsReview).length,
    [merchantItems, itemHealthById]
  );

  // All active Product Categories -> Subcategories and Menu Categories (independent of Shop Category)
  const activeProductTree = useMemo(
    () => getActiveProductTree(),
    [getActiveProductTree]
  );

  const activeMenuCategories = useMemo(
    () => getActiveMenuCategories(),
    [getActiveMenuCategories]
  );

  const availableSubcategoriesForCategory = useMemo(
    () => activeProductTree.subcategoriesByCategory[productCategoryId] ?? [],
    [activeProductTree, productCategoryId]
  );

  const isSelectedProductCatValid = useMemo(
    () => activeProductTree.categories.some((c) => c.id === productCategoryId),
    [activeProductTree.categories, productCategoryId]
  );

  const isSelectedProductSubValid = useMemo(
    () => availableSubcategoriesForCategory.some((s) => s.id === productSubcategoryId),
    [availableSubcategoriesForCategory, productSubcategoryId]
  );

  const isSelectedMenuCatValid = useMemo(
    () => activeMenuCategories.some((m) => m.id === menuCategoryId),
    [activeMenuCategories, menuCategoryId]
  );

  // Filter table rows
  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return merchantItems.filter((item) => {
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      const matchType = itemTypeFilter === 'all' || item.itemType === itemTypeFilter;
      const matchMenu =
        menuCatFilter === 'all' || item.menuCategoryId === menuCatFilter;
      const matchProd =
        prodCatFilter === 'all' || item.productCategoryId === prodCatFilter;
      const matchHealth =
        healthFilter === 'all' || Boolean(itemHealthById[item.id]?.needsReview);
      return matchSearch && matchType && matchMenu && matchProd && matchHealth;
    });
  }, [
    merchantItems,
    search,
    itemTypeFilter,
    menuCatFilter,
    prodCatFilter,
    healthFilter,
    itemHealthById,
  ]);

  const productCategoryFilterOptions = useMemo(
    () => [...productCategories].sort((a, b) => a.displayOrder - b.displayOrder),
    [productCategories]
  );

  const defaultItemTypeForShop: CatalogItemType =
    merchant.mainCategoryId === 'cat_hotels'
      ? 'Room'
      : merchant.mainCategoryId === 'cat_spa'
      ? 'Service'
      : 'Product';

  const openAddDrawer = () => {
    const firstCat =
      activeProductTree.categories.find(
        (c) => (activeProductTree.subcategoriesByCategory[c.id]?.length ?? 0) > 0
      )?.id ??
      activeProductTree.categories[0]?.id ??
      '';
    const firstMenu = activeMenuCategories[0]?.id ?? '';

    setEditingItem(null);
    setPhoto('');
    setPhotoName('');
    setItemType(defaultItemTypeForShop);
    setMenuCategoryId(firstMenu);
    setProductCategoryId(firstCat);
    setProductSubcategoryId('');
    setItemName('');
    setDescription('');
    setPrice('3.50');
    setAvailable(true);
    setStatus('active');
    setFormError('');
    setDragOver(false);
    setDrawerOpen(true);
  };

  const openEditDrawer = (item: ProtoMerchantCatalogItem) => {
    setEditingItem(item);
    setPhoto(item.image);
    setPhotoName('');
    setItemType(item.itemType);
    setMenuCategoryId(item.menuCategoryId);
    setProductCategoryId(item.productCategoryId);
    setProductSubcategoryId(item.productSubcategoryId);
    setItemName(item.name);
    setDescription(item.description);
    setPrice(item.price.toFixed(2));
    setAvailable(item.available);
    setStatus(item.status);
    setFormError('');
    setDragOver(false);
    setDrawerOpen(true);
  };

  const handleItemTypeChange = (nextType: CatalogItemType) => {
    setItemType(nextType);
    setFormError('');
  };

  const processPhotoFile = (file: File) => {
    const validExt = /\.(png|jpe?g|webp|gif|svg)$/i.test(file.name);
    if (!file.type.startsWith('image/') && !validExt) {
      setFormError('Please upload a valid image file (PNG, JPG, WebP, GIF, or SVG).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormError('Product image size must be under 5 MB.');
      return;
    }
    setFormError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhoto(reader.result);
        setPhotoName(file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUseStoreSamplePhoto = () => {
    const fallbackByCategory =
      merchant.mainCategoryId === 'cat_coffee'
        ? IMG.roastery
        : merchant.mainCategoryId === 'cat_hotels'
        ? IMG.hotel
        : merchant.mainCategoryId === 'cat_spa'
        ? IMG.spa
        : IMG.malis;
    const sampleUrl = merchant.photos[0]?.url || fallbackByCategory;
    setPhoto(sampleUrl);
    setPhotoName(`${merchant.name} Sample Photo`);
    setFormError('');
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPhoto = photo.trim();
    const trimmedName = itemName.trim();
    const parsedPrice = Number(price);

    if (!trimmedPhoto) {
      setFormError('Please upload a Product Photo (or choose a store sample photo).');
      return;
    }
    if (!menuCategoryId || !isSelectedMenuCatValid) {
      setFormError('Please select a valid active Menu Category.');
      return;
    }
    if (!productCategoryId || !isSelectedProductCatValid) {
      setFormError('Please select a valid active Product Category.');
      return;
    }
    if (!productSubcategoryId || !isSelectedProductSubValid) {
      setFormError(
        'Please select a valid active Product Subcategory under the chosen Product Category.'
      );
      return;
    }
    if (!trimmedName) {
      setFormError('Please enter an Item Name.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFormError('Please enter a valid price greater than $0.00.');
      return;
    }

    saveCatalogItem({
      id: editingItem?.id,
      merchantId: merchant.id,
      name: trimmedName,
      description: description.trim(),
      itemType,
      menuCategoryId,
      productCategoryId,
      productSubcategoryId,
      price: Number(parsedPrice.toFixed(2)),
      image: trimmedPhoto,
      available,
      status,
    });

    setDrawerOpen(false);
    showToast(
      editingItem
        ? `Updated "${trimmedName}" in Menu Management.`
        : `Added "${trimmedName}" to ${merchant.name} catalog.`
    );
  };

  const editingItemHealth = editingItem
    ? getCatalogItemCategoryHealth(editingItem)
    : null;

  const selectedPathLabel =
    productCategoryId && productSubcategoryId
      ? getProductPathLabels(productCategoryId, productSubcategoryId).label
      : '';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Menu Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Shop Category:{' '}
            <strong className="text-slate-800">{shopCategory?.name.en ?? 'Unassigned'}</strong> ·{' '}
            <span className="tabular-nums">{activeProductTree.categories.length}</span>{' '}
            Product Categories ·{' '}
            <span className="tabular-nums">{activeProductTree.totalSubcategories}</span>{' '}
            Subcategories ·{' '}
            <span className="tabular-nums">{activeMenuCategories.length}</span> Menu Categories ·{' '}
            <span className="tabular-nums">{merchantItems.length}</span> items
          </p>
        </div>

        <button
          type="button"
          onClick={openAddDrawer}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg self-start cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Item</span>
        </button>
      </div>

      {/* Data Protection Warning Banner */}
      {needsReviewCount > 0 && (
        <div
          role="status"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900">
              <p className="font-bold">
                {needsReviewCount} catalog {needsReviewCount === 1 ? 'item needs' : 'items need'}{' '}
                category review
              </p>
              <p className="text-amber-800 mt-0.5">
                Platform Admin deactivated or removed an assigned Product Category or Subcategory.
                Existing items are preserved safely—edit affected items to reassign a valid category.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              setHealthFilter((prev) => (prev === 'needs_review' ? 'all' : 'needs_review'))
            }
            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap self-start sm:self-center ${
              healthFilter === 'needs_review'
                ? 'bg-amber-600 border-amber-600 text-white'
                : 'bg-white border-amber-300 text-amber-900 hover:bg-amber-100'
            }`}
          >
            {healthFilter === 'needs_review'
              ? 'Show All Items'
              : `Filter Needs Review (${needsReviewCount})`}
          </button>
        </div>
      )}

      {/* Filters Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search item name or description..."
              aria-label="Search merchant items"
              className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <select
            aria-label="Filter by Item Type"
            value={itemTypeFilter}
            onChange={(e) => setItemTypeFilter(e.target.value as 'all' | CatalogItemType)}
            className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-700"
          >
            <option value="all">All Item Types</option>
            {CATALOG_ITEM_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Menu Category"
            value={menuCatFilter}
            onChange={(e) => setMenuCatFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-700"
          >
            <option value="all">All Menu Categories</option>
            {menuCategories
              .filter((m) => m.status === 'active')
              .sort((a, b) => a.displayOrder - b.displayOrder)
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name.en}
                </option>
              ))}
          </select>

          <select
            aria-label="Filter by Product Category"
            value={prodCatFilter}
            onChange={(e) => setProdCatFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-700"
          >
            <option value="all">All Product Categories</option>
            {productCategoryFilterOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name.en}
              </option>
            ))}
          </select>
        </div>

        <span className="text-xs text-slate-500 tabular-nums shrink-0">
          Showing <strong className="text-slate-900">{filteredItems.length}</strong> of{' '}
          <strong className="text-slate-900">{merchantItems.length}</strong> items
        </span>
      </div>

      {/* Items Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        {filteredItems.length === 0 ? (
          <div className="p-10 text-center space-y-2.5">
            <UtensilsCrossed className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-900">
              {merchantItems.length === 0
                ? `No menu items yet for ${merchant.name}`
                : 'No items match your current filters'}
            </p>
            <p className="text-xs text-slate-500">
              {merchantItems.length === 0
                ? 'Click "Add Item" to create your first Product, Service, Room, or Experience.'
                : 'Adjust your search or category filters, or add a new item.'}
            </p>
            <button
              type="button"
              onClick={openAddDrawer}
              className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Item</span>
            </button>
          </div>
        ) : (
          <table className="w-full text-left text-xs min-w-[960px]">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Product Image</th>
                <th className="px-4 py-3 font-semibold">Item Name</th>
                <th className="px-4 py-3 font-semibold">Item Type</th>
                <th className="px-4 py-3 font-semibold">Menu Category</th>
                <th className="px-4 py-3 font-semibold">Product Category / Subcategory</th>
                <th className="px-4 py-3 font-semibold text-right">Price</th>
                <th className="px-4 py-3 font-semibold">Availability</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((item) => {
                const menuCat = menuCategories.find((m) => m.id === item.menuCategoryId);
                const pathInfo = getProductPathLabels(
                  item.productCategoryId,
                  item.productSubcategoryId
                );
                const health = itemHealthById[item.id] ?? {
                  needsReview: false,
                  reasons: [],
                };

                return (
                  <tr
                    key={item.id}
                    className={
                      health.needsReview
                        ? 'bg-amber-50/40 hover:bg-amber-50/70'
                        : 'hover:bg-slate-50/70'
                    }
                  >
                    <td className="px-4 py-3">
                      <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                        <SafeImage src={item.image} alt={item.name} />
                      </div>
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-slate-900 truncate">{item.name}</p>
                        {item.status === 'inactive' && <StatusLabel status="inactive" />}
                      </div>
                      <p className="text-slate-500 truncate mt-0.5">
                        {item.description || 'No description'}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-700">
                      {item.itemType}
                    </td>
                    <td className="px-4 py-3 text-slate-800 font-medium">
                      {menuCat?.name.en ?? 'Unassigned'}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">
                        {pathInfo.category?.name.en ?? 'Unknown'} →{' '}
                        {pathInfo.subcategory?.name.en ?? 'Unknown'}
                      </p>
                      {health.needsReview ? (
                        <div className="mt-1 space-y-0.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-bold">
                            <AlertTriangle className="w-3 h-3 text-amber-700" />
                            <span>Needs Review</span>
                          </span>
                          <p className="text-[11px] text-amber-800">
                            {health.reasons[0] ?? 'Category Inactive / Removed'}
                          </p>
                        </div>
                      ) : (
                        <p className="text-[11px] text-emerald-700 mt-0.5">
                          Active Classification
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900 tabular-nums">
                      ${item.price.toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleCatalogItemAvailability(item.id)}
                        className={`text-xs font-semibold underline cursor-pointer ${
                          item.available ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {item.available ? 'Available' : 'Unavailable'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewItem(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium text-slate-700 cursor-pointer"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Preview</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditDrawer(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium text-slate-700 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleCatalogItemStatus(item.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium text-slate-700 cursor-pointer"
                        >
                          {item.status === 'active' ? (
                            <>
                              <PauseCircle className="w-3 h-3 text-amber-600" />
                              <span>Deactivate</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>Activate</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteItem(item)}
                          aria-label={`Delete ${item.name}`}
                          className="p-1.5 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Add / Edit Product / Service Right-Side Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Add or Edit Product or Service"
        >
          <div className="bg-white w-full max-w-lg h-full flex flex-col shadow-2xl border-l border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-base">
                  {editingItem ? 'Edit Product / Service' : 'Add Product / Service'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {merchant.name} · Shop Category: {shopCategory?.name.en ?? 'Unassigned'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close product drawer"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmitForm}
              className="p-6 space-y-5 overflow-y-auto flex-1"
            >
              {editingItem && editingItemHealth?.needsReview && (
                <div
                  role="alert"
                  className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 space-y-1"
                >
                  <p className="font-bold inline-flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-700" />
                    <span>Needs Review — Reassign Category</span>
                  </p>
                  <p className="text-amber-800">
                    Previous assignment:{' '}
                    <strong>
                      {
                        getProductPathLabels(
                          editingItem.productCategoryId,
                          editingItem.productSubcategoryId
                        ).label
                      }
                    </strong>
                    . {editingItemHealth.reasons.join('. ')}.
                  </p>
                </div>
              )}

              {/* 1. Product Photo */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-700">
                    1. Product Photo *
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleUseStoreSamplePhoto}
                      className="text-[11px] font-semibold text-orange-600 hover:underline cursor-pointer"
                    >
                      Use Store Sample Photo
                    </button>
                    {photo.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          setPhoto('');
                          setPhotoName('');
                          setFormError('');
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  aria-label="Upload product photo"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) processPhotoFile(file);
                    e.target.value = '';
                  }}
                  className="hidden"
                />

                {!photo.trim() ? (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOver(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) processPhotoFile(file);
                    }}
                    className={`w-full rounded-xl border-2 border-dashed p-5 flex flex-col items-center justify-center text-center transition-colors cursor-pointer ${
                      dragOver
                        ? 'border-orange-500 bg-orange-50/70'
                        : 'border-slate-200 bg-slate-50/60 hover:border-orange-400 hover:bg-orange-50/30'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-orange-600 flex items-center justify-center mb-2">
                      <Upload className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-semibold text-slate-800">
                      Click or drag to upload product photo
                    </span>
                    <span className="text-[11px] text-slate-500 mt-0.5">
                      PNG, JPG, WebP, GIF (max 5 MB)
                    </span>
                  </button>
                ) : (
                  <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/70">
                    <div className="w-16 h-16 rounded-lg overflow-hidden border border-slate-200 bg-white shrink-0">
                      <SafeImage
                        key={photo}
                        src={photo}
                        alt={itemName || 'Product photo preview'}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {photoName || 'Current Product Photo'}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Displayed in Menu Management &amp; User App Storefront
                      </p>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                      >
                        <Upload className="w-3 h-3 text-orange-600" />
                        <span>Upload New Photo</span>
                      </button>
                    </div>
                  </div>
                )}

                <input
                  type="text"
                  value={photo.startsWith('data:') ? '' : photo}
                  onChange={(e) => {
                    setPhoto(e.target.value);
                    setPhotoName('');
                    setFormError('');
                  }}
                  placeholder="Or paste product image URL..."
                  aria-label="Product image URL"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              {/* 2. Item Type */}
              <div className="space-y-2">
                <span className="block text-xs font-medium text-slate-700">
                  2. Item Type *
                </span>
                <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-lg">
                  {CATALOG_ITEM_TYPES.map((type) => {
                    const active = itemType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => handleItemTypeChange(type)}
                        className={`py-2 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-orange-500 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {type}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-500">
                  Classify whether this offering is a Product, Service, Room, or Experience.
                </p>
              </div>

              {/* 3. Menu Category */}
              <label className="block text-xs font-medium text-slate-700">
                3. Menu Category (Storefront Grouping) *
                <select
                  aria-label="Menu Category"
                  value={isSelectedMenuCatValid ? menuCategoryId : ''}
                  onChange={(e) => {
                    setMenuCategoryId(e.target.value);
                    setFormError('');
                  }}
                  required
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="">
                    {activeMenuCategories.length === 0
                      ? 'No active Menu Categories available in Platform CMS'
                      : 'Select Menu Category...'}
                  </option>
                  {activeMenuCategories.map((mc) => (
                    <option key={mc.id} value={mc.id}>
                      {mc.name.en} ({mc.name.zh})
                    </option>
                  ))}
                </select>
                <span className="block text-[11px] text-slate-500 mt-1">
                  Showing all {activeMenuCategories.length} active Menu Categories from Platform CMS (independent of Shop Category).
                </span>
              </label>

              {/* 4. Cascading 2-Level Product Category -> Product Subcategory */}
              <div className="space-y-3 p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                <div>
                  <span className="block text-xs font-semibold text-slate-800">
                    4. Product Category &amp; Subcategory (2-Level Cascading) *
                  </span>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Select any active Product Category regardless of Shop Category. Subcategories cascade dynamically from the chosen Product Category.
                  </p>
                </div>

                {activeProductTree.categories.length === 0 ? (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                    No active Product Categories exist yet. Add or activate Product Categories in
                    Platform CMS → Product Categories.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <label className="block text-xs font-medium text-slate-700">
                      Product Category *
                      <select
                        aria-label="Product Category"
                        value={isSelectedProductCatValid ? productCategoryId : ''}
                        onChange={(e) => {
                          setProductCategoryId(e.target.value);
                          setProductSubcategoryId('');
                          setFormError('');
                        }}
                        required
                        className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                      >
                        <option value="">Select Product Category...</option>
                        {activeProductTree.categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name.en} ({cat.name.zh})
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block text-xs font-medium text-slate-700">
                      → Product Subcategory *
                      <select
                        aria-label="Product Subcategory"
                        value={isSelectedProductSubValid ? productSubcategoryId : ''}
                        onChange={(e) => {
                          setProductSubcategoryId(e.target.value);
                          setFormError('');
                        }}
                        disabled={
                          !isSelectedProductCatValid ||
                          availableSubcategoriesForCategory.length === 0
                        }
                        required
                        className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white disabled:bg-slate-100 disabled:text-slate-400"
                      >
                        <option value="">
                          {!isSelectedProductCatValid
                            ? 'Select Product Category first'
                            : availableSubcategoriesForCategory.length === 0
                            ? 'No active subcategories under this Product Category'
                            : 'Select Product Subcategory...'}
                        </option>
                        {availableSubcategoriesForCategory.map((sub) => (
                          <option key={sub.id} value={sub.id}>
                            {sub.name.en} ({sub.name.zh})
                          </option>
                        ))}
                      </select>
                    </label>

                    {isSelectedProductCatValid &&
                      availableSubcategoriesForCategory.length === 0 && (
                        <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                          No active Product Subcategories exist under the selected Product Category
                          yet. Add or activate subcategories in Platform CMS → Product Categories.
                        </p>
                      )}

                    {isSelectedProductCatValid &&
                      isSelectedProductSubValid &&
                      selectedPathLabel && (
                        <p className="text-[11px] font-medium text-emerald-700">
                          Selected Classification: {selectedPathLabel}
                        </p>
                      )}
                  </div>
                )}
              </div>

              {/* 5. Item Name */}
              <label className="block text-xs font-medium text-slate-700">
                5. Item Name *
                <input
                  type="text"
                  value={itemName}
                  onChange={(e) => {
                    setItemName(e.target.value);
                    setFormError('');
                  }}
                  placeholder="e.g. Iced Americano"
                  required
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </label>

              {/* 6. Description */}
              <label className="block text-xs font-medium text-slate-700">
                6. Description
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe ingredients, preparation, or service details..."
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </label>

              {/* 7. Price & 8. Availability */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block text-xs font-medium text-slate-700">
                  7. Price (USD) *
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={price}
                    onChange={(e) => {
                      setPrice(e.target.value);
                      setFormError('');
                    }}
                    required
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                  />
                </label>

                <div className="space-y-1">
                  <span className="block text-xs font-medium text-slate-700">
                    8. Availability *
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mt-1">
                    <button
                      type="button"
                      onClick={() => setAvailable(true)}
                      className={`py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                        available
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Available
                    </button>
                    <button
                      type="button"
                      onClick={() => setAvailable(false)}
                      className={`py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                        !available
                          ? 'bg-slate-700 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Unavailable
                    </button>
                  </div>
                </div>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3 font-medium"
                >
                  {formError}
                </p>
              )}

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="flex-1 py-2.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Item Modal */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Preview Catalog Item"
        >
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden">
            <div className="relative h-48 bg-slate-100">
              <SafeImage src={previewItem.image} alt={previewItem.name} />
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Close preview"
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 text-slate-700 hover:bg-white flex items-center justify-center shadow cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold text-orange-600">
                    {previewItem.itemType} · Menu:{' '}
                    {menuCategories.find((m) => m.id === previewItem.menuCategoryId)?.name.en}
                  </p>
                  <h3 className="font-display font-bold text-slate-900 text-lg mt-0.5">
                    {previewItem.name}
                  </h3>
                </div>
                <span className="font-display font-bold text-slate-900 text-lg tabular-nums">
                  ${previewItem.price.toFixed(2)}
                </span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                {previewItem.description || 'No description provided.'}
              </p>
              <div className="pt-2 border-t border-slate-100 space-y-1 text-slate-500">
                <p>
                  <strong className="text-slate-700">Product Category:</strong>{' '}
                  {
                    getProductPathLabels(
                      previewItem.productCategoryId,
                      previewItem.productSubcategoryId
                    ).label
                  }
                </p>
                <p>
                  <strong className="text-slate-700">Availability:</strong>{' '}
                  {previewItem.available ? 'Available' : 'Unavailable'} ·{' '}
                  <strong className="text-slate-700">Status:</strong>{' '}
                  {previewItem.status === 'active' ? 'Active' : 'Inactive'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete catalog item"
        >
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-display font-bold text-slate-900 text-base">
              Delete &ldquo;{confirmDeleteItem.name}&rdquo;?
            </h3>
            <p className="text-xs text-slate-600">
              This removes the mock item from Menu Management in the current prototype session.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteItem(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteCatalogItem(confirmDeleteItem.id);
                  setConfirmDeleteItem(null);
                }}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                Delete Item
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
