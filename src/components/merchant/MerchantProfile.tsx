import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, MapPin } from 'lucide-react';
import { useCategoryPrototype } from '../../context/CategoryPrototypeContext';
import { useTopGo } from '../../context/TopGoContext';
import { getInvalidSubcategoriesForNewMainCategory } from '../../logic/topgoEngine';
import { Merchant } from '../../types/topgo';

export const MerchantProfile: React.FC<{ merchant: Merchant }> = ({ merchant }) => {
  const { state, updateMerchantProfile, showToast } = useTopGo();
  const { getActiveMenuCategories, getActiveProductTree } =
    useCategoryPrototype();

  const [name, setName] = useState(merchant.name);
  const [description, setDescription] = useState(merchant.description);
  const [phone, setPhone] = useState(merchant.phone);
  const [email, setEmail] = useState(merchant.email);
  const [mainCategoryId, setMainCategoryId] = useState(merchant.mainCategoryId);
  const [subcategoryIds, setSubcategoryIds] = useState<string[]>(merchant.subcategoryIds);
  const [address, setAddress] = useState(merchant.address);
  const [district, setDistrict] = useState(merchant.district);
  const [city, setCity] = useState(merchant.city);
  const [lat, setLat] = useState(merchant.lat);
  const [lng, setLng] = useState(merchant.lng);
  const [businessHours, setBusinessHours] = useState(merchant.businessHours);
  const [isOpenNow, setIsOpenNow] = useState(merchant.isOpenNow);
  const [openLate, setOpenLate] = useState(merchant.openLate);
  const [priceLevel, setPriceLevel] = useState<1 | 2 | 3 | 4>(merchant.priceLevel);
  const [avgPriceUsd, setAvgPriceUsd] = useState(merchant.avgPriceUsd);
  const [paymentMethodIds, setPaymentMethodIds] = useState<string[]>(
    merchant.paymentMethodIds
  );
  const [merchantTagIds, setMerchantTagIds] = useState<string[]>(
    merchant.merchantTagIds
  );

  // Main Category change confirmation state
  const [pendingCategoryId, setPendingCategoryId] = useState<string | null>(null);

  // Sync local form when active merchant store switches
  useEffect(() => {
    setName(merchant.name);
    setDescription(merchant.description);
    setPhone(merchant.phone);
    setEmail(merchant.email);
    setMainCategoryId(merchant.mainCategoryId);
    setSubcategoryIds(merchant.subcategoryIds);
    setAddress(merchant.address);
    setDistrict(merchant.district);
    setCity(merchant.city);
    setLat(merchant.lat);
    setLng(merchant.lng);
    setBusinessHours(merchant.businessHours);
    setIsOpenNow(merchant.isOpenNow);
    setOpenLate(merchant.openLate);
    setPriceLevel(merchant.priceLevel);
    setAvgPriceUsd(merchant.avgPriceUsd);
    setPaymentMethodIds(merchant.paymentMethodIds);
    setMerchantTagIds(merchant.merchantTagIds);
    setPendingCategoryId(null);
  }, [merchant]);

  // Platform CMS Active Options ONLY (merchants cannot create categories, tags, or payment methods)
  const availableCategories = useMemo(
    () =>
      state.categories
        .filter((c) => c.status === 'active' || c.id === mainCategoryId)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [state.categories, mainCategoryId]
  );

  const availableSubcategories = useMemo(
    () =>
      state.subcategories
        .filter(
          (s) => s.status === 'active' && s.parentCategoryId === mainCategoryId
        )
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [state.subcategories, mainCategoryId]
  );

  const activePaymentMethods = useMemo(
    () =>
      state.paymentMethods
        .filter((p) => p.status === 'active')
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [state.paymentMethods]
  );

  const activeMerchantTags = useMemo(
    () =>
      state.merchantTags
        .filter((t) => t.status === 'active')
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [state.merchantTags]
  );

  const handleMainCategoryChange = (nextCatId: string) => {
    if (nextCatId === mainCategoryId) return;
    const invalidSubs = getInvalidSubcategoriesForNewMainCategory(
      subcategoryIds,
      nextCatId,
      state.subcategories
    );
    if (invalidSubs.length > 0) {
      setPendingCategoryId(nextCatId);
      return;
    }
    setMainCategoryId(nextCatId);
  };

  const confirmCategoryChange = () => {
    if (!pendingCategoryId) return;
    setMainCategoryId(pendingCategoryId);
    setSubcategoryIds([]);
    setPendingCategoryId(null);
    showToast('Shop Category changed and incompatible Shop Subcategories cleared.');
  };

  const toggleSubcategory = (id: string) => {
    setSubcategoryIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const togglePayment = (id: string) => {
    setPaymentMethodIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleTag = (id: string) => {
    setMerchantTagIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateMerchantProfile(
      merchant.id,
      {
        name: name.trim() || merchant.name,
        description: description.trim(),
        phone: phone.trim(),
        email: email.trim(),
        mainCategoryId,
        subcategoryIds,
        address: address.trim(),
        district: district.trim(),
        city,
        lat,
        lng,
        businessHours: businessHours.trim(),
        isOpenNow,
        openLate,
        priceLevel,
        avgPriceUsd,
        paymentMethodIds,
        merchantTagIds,
      },
      'Merchant CMS'
    );
    showToast('Shop Profile saved and published immediately to TopGo User Side!');
  };

  const invalidForPending = pendingCategoryId
    ? getInvalidSubcategoriesForNewMainCategory(
        subcategoryIds,
        pendingCategoryId,
        state.subcategories
      )
    : [];

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">Shop Profile</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Categories, Tags, and Payment Methods are governed by Platform CMS. Saving syncs live to User Side.
          </p>
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg self-start cursor-pointer"
        >
          Save Shop Profile
        </button>
      </div>

      {/* 1. Basic Information */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <h2 className="font-display font-bold text-slate-900 text-sm">
          1. Basic Information
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
            Shop Name *
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="mt-1 w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
            Description
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Contact Number
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Store Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </label>
        </div>
      </section>

      {/* 2. Shop Category & Shop Subcategories (Connected to Platform CMS) */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <div>
          <h2 className="font-display font-bold text-slate-900 text-sm">
            2. Shop Category &amp; Shop Subcategories
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Select one Shop Category from Platform CMS and multiple matching Shop Subcategories. Merchants cannot create custom public categories.
          </p>
        </div>

        <label className="block text-xs font-medium text-slate-700 max-w-md">
          Shop Category (Single Select)
          <select
            aria-label="Shop Category"
            value={mainCategoryId}
            onChange={(e) => handleMainCategoryChange(e.target.value)}
            className="mt-1 w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
          >
            {availableCategories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name.en} ({cat.name.zh})
              </option>
            ))}
          </select>
        </label>

        <div className="space-y-2">
          <span className="block text-xs font-medium text-slate-700">
            Shop Subcategories (Multiple Select — filtered to active options under selected Shop Category)
          </span>
          {availableSubcategories.length === 0 ? (
            <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-lg">
              No active shop subcategories exist under this Shop Category yet. Ask Platform Admin to add subcategories.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {availableSubcategories.map((sub) => {
                const selected = subcategoryIds.includes(sub.id);
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => toggleSubcategory(sub.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-orange-500 border-orange-500 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {selected && <Check className="w-3.5 h-3.5" />}
                    <span>{sub.name.en}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {(() => {
          const activeMenus = getActiveMenuCategories();
          const activeProdTree = getActiveProductTree();
          const selectedMain = availableCategories.find((c) => c.id === mainCategoryId);
          return (
            <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
              <span>
                Shop Category:{' '}
                <strong className="text-slate-900">
                  {selectedMain?.name.en ?? 'Unassigned'}
                </strong>{' '}
                · Available in Menu Management (all active options):{' '}
                <span className="tabular-nums font-medium text-slate-800">
                  {activeProdTree.categories.length} Product Categories
                </span>{' '}
                ·{' '}
                <span className="tabular-nums font-medium text-slate-800">
                  {activeProdTree.totalSubcategories} Product Subcategories
                </span>{' '}
                ·{' '}
                <span className="tabular-nums font-medium text-slate-800">
                  {activeMenus.length} Menu Categories
                </span>
              </span>
              <span className="text-slate-400">
                Public categories are managed by Platform CMS
              </span>
            </div>
          );
        })()}
      </section>

      {/* 3. Location, Hours & Pricing */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <h2 className="font-display font-bold text-slate-900 text-sm">
          3. Location, Business Hours & Pricing
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
            Street Address
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1 w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            District
            <input
              type="text"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="mt-1 w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            City
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1 w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              {state.platformSettings.locations.map((loc) => (
                <option key={loc.id} value={loc.city}>
                  {loc.city}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Map Latitude
            <div className="relative mt-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="number"
                step="0.0001"
                value={lat}
                onChange={(e) => setLat(Number(e.target.value))}
                className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg text-sm font-mono tabular-nums"
              />
            </div>
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Map Longitude
            <input
              type="number"
              step="0.0001"
              value={lng}
              onChange={(e) => setLng(Number(e.target.value))}
              className="mt-1 w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm font-mono tabular-nums"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Business Hours
            <input
              type="text"
              value={businessHours}
              onChange={(e) => setBusinessHours(e.target.value)}
              className="mt-1 w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-slate-700">
              Price Tier
              <select
                value={priceLevel}
                onChange={(e) => setPriceLevel(Number(e.target.value) as 1 | 2 | 3 | 4)}
                className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value={1}>$ (Budget)</option>
                <option value={2}>$$ (Moderate)</option>
                <option value={3}>$$$ (Upscale)</option>
                <option value={4}>$$$$ (Luxury)</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Avg USD / Person
              <input
                type="number"
                min={1}
                value={avgPriceUsd}
                onChange={(e) => setAvgPriceUsd(Number(e.target.value))}
                className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
              />
            </label>
          </div>
          <label className="flex items-center justify-between p-3 rounded-lg border border-slate-200 cursor-pointer">
            <span className="text-xs font-medium text-slate-700">Currently Open Now</span>
            <input
              type="checkbox"
              checked={isOpenNow}
              onChange={(e) => setIsOpenNow(e.target.checked)}
              className="w-4 h-4 accent-orange-500"
            />
          </label>
          <label className="flex items-center justify-between p-3 rounded-lg border border-slate-200 cursor-pointer">
            <span className="text-xs font-medium text-slate-700">
              Open Late (after 22:00)
            </span>
            <input
              type="checkbox"
              checked={openLate}
              onChange={(e) => setOpenLate(e.target.checked)}
              className="w-4 h-4 accent-orange-500"
            />
          </label>
        </div>
      </section>

      {/* 4. Payment Methods & Merchant Tags (Active Platform CMS options only) */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
        <div>
          <h2 className="font-display font-bold text-slate-900 text-sm">
            4. Payment Methods & Merchant Tags
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Only active options defined in Platform CMS are selectable here.
          </p>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-medium text-slate-700">
            Accepted Payment Methods
          </span>
          <div className="flex flex-wrap gap-2">
            {activePaymentMethods.map((pm) => {
              const selected = paymentMethodIds.includes(pm.id);
              return (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => togglePayment(pm.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-orange-500 border-orange-500 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {selected && <Check className="w-3.5 h-3.5" />}
                  <span>{pm.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 pt-3 border-t border-slate-100">
          <span className="block text-xs font-medium text-slate-700">
            Merchant Tags (Displayed separately from verified Review Tags)
          </span>
          <div className="flex flex-wrap gap-2">
            {activeMerchantTags.map((tag) => {
              const selected = merchantTagIds.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleTag(tag.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-orange-500 border-orange-500 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {selected && <Check className="w-3.5 h-3.5" />}
                  <span>{tag.name.en}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Shop Category Change Confirmation Dialog */}
      {pendingCategoryId && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Shop Category Change"
        >
          <div className="bg-white rounded-xl w-full max-w-md shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-bold text-slate-900 text-base">
                  Confirm Shop Category Change
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Switching your Shop Category to{' '}
                  <strong>
                    {state.categories.find((c) => c.id === pendingCategoryId)?.name.en}
                  </strong>{' '}
                  will clear {invalidForPending.length} incompatible Shop Subcategory selection(s):{' '}
                  <strong>{invalidForPending.map((s) => s.name.en).join(', ')}</strong>.
                </p>
              </div>
            </div>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPendingCategoryId(null)}
                className="flex-1 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Keep Current Category
              </button>
              <button
                type="button"
                onClick={confirmCategoryChange}
                className="flex-1 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
              >
                Switch & Clear Subcategories
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
};
