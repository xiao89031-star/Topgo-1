import React, { useRef, useState } from 'react';
import { Lock, Plus, Star, Trash2, Upload, X } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { IMG } from '../../data/seed';
import { Booking, GroupDeal, MenuItem, Merchant } from '../../types/topgo';
import { SafeImage, StatusLabel } from '../shared/TopGoBrand';

export const MerchantOperations: React.FC<{
  merchant: Merchant;
  section: 'menu' | 'deals' | 'bookings' | 'reviews';
}> = ({ merchant, section }) => {
  const {
    state,
    saveMenuItem,
    toggleMenuItemAvailability,
    toggleMenuItemStatus,
    deleteMenuItem,
    saveGroupDeal,
    toggleGroupDealStatus,
    updateBookingStatus,
    replyToReview,
    showToast,
  } = useTopGo();

  // Menu Drawer State
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingMenu, setEditingMenu] = useState<MenuItem | null>(null);
  const [miCat, setMiCat] = useState('Signature Mains');
  const [miName, setMiName] = useState('');
  const [miDesc, setMiDesc] = useState('');
  const [miPrice, setMiPrice] = useState(12);
  const [miImage, setMiImage] = useState('');
  const [miImageName, setMiImageName] = useState('');
  const [miImageError, setMiImageError] = useState('');
  const [miDragOver, setMiDragOver] = useState(false);
  const menuFileInputRef = useRef<HTMLInputElement | null>(null);

  // Deal Drawer State
  const [dealOpen, setDealOpen] = useState(false);
  const [editingDeal, setEditingDeal] = useState<GroupDeal | null>(null);
  const [dlTitle, setDlTitle] = useState('');
  const [dlDesc, setDlDesc] = useState('');
  const [dlOrig, setDlOrig] = useState(40);
  const [dlPrice, setDlPrice] = useState(28);
  const [dlStock, setDlStock] = useState(20);
  const [dlStart, setDlStart] = useState('2026-11-29');
  const [dlEnd, setDlEnd] = useState('2027-01-31');

  // Booking detail modal
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  // Review reply state
  const [replyingReviewId, setReplyingReviewId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  // ===================== 1. MENU MANAGEMENT =====================
  if (section === 'menu') {
    const items = state.menuItems.filter((i) => i.merchantId === merchant.id);

    const processMenuImageFile = (file: File) => {
      const validExt = /\.(png|jpe?g|webp|gif|svg)$/i.test(file.name);
      if (!file.type.startsWith('image/') && !validExt) {
        setMiImageError('Please upload a valid image file (PNG, JPG, WebP, GIF, or SVG).');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setMiImageError('Product image size must be under 5 MB.');
        return;
      }
      setMiImageError('');
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setMiImage(reader.result);
          setMiImageName(file.name);
        }
      };
      reader.readAsDataURL(file);
    };

    const openMenuModal = (item?: MenuItem) => {
      if (item) {
        setEditingMenu(item);
        setMiCat(item.menuCategory);
        setMiName(item.name);
        setMiDesc(item.description);
        setMiPrice(item.price);
        setMiImage(item.image || '');
        setMiImageName('');
      } else {
        setEditingMenu(null);
        setMiCat('Signature Mains');
        setMiName('');
        setMiDesc('');
        setMiPrice(14);
        setMiImage('');
        setMiImageName('');
      }
      setMiImageError('');
      setMiDragOver(false);
      setMenuOpen(true);
    };

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-slate-900 text-xl">
              Menu Management
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Items published here appear directly on your User Side Shop Detail menu tab
            </p>
          </div>
          <button
            type="button"
            onClick={() => openMenuModal()}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg self-start cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Menu Item</span>
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {items.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              No menu items yet. Click "Add Menu Item" to publish your first dish or service.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Item</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold text-right">Price</th>
                  <th className="px-4 py-3 font-semibold">Availability</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                          <SafeImage src={item.image} alt={item.name} />
                        </div>
                        <div className="min-w-0 max-w-xs">
                          <p className="font-semibold text-slate-900">{item.name}</p>
                          <p className="text-slate-500 truncate">{item.description}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{item.menuCategory}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      ${item.price.toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleMenuItemAvailability(item.id)}
                        className="text-xs font-medium underline text-slate-700 cursor-pointer"
                      >
                        {item.available ? 'In Stock' : 'Sold Out'}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <StatusLabel status={item.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openMenuModal(item)}
                          className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleMenuItemStatus(item.id)}
                          className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                        >
                          {item.status === 'active' ? 'Hide' : 'Show'}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteMenuItem(item.id)}
                          aria-label={`Delete menu item ${item.name}`}
                          className="p-1.5 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {menuOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label="Menu Item Form"
          >
            <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-l border-slate-200">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-display font-bold text-slate-900 text-base">
                  {editingMenu ? 'Edit Menu Item' : 'Add Menu Item'}
                </h2>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu drawer"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const resolvedImage = miImage.trim();
                  if (!resolvedImage) {
                    setMiImageError('Please upload a product photo or enter an image URL.');
                    return;
                  }
                  saveMenuItem({
                    id: editingMenu?.id,
                    merchantId: merchant.id,
                    menuCategory: miCat.trim() || 'Mains',
                    name: miName.trim(),
                    description: miDesc.trim(),
                    price: miPrice,
                    image: resolvedImage,
                    available: editingMenu?.available ?? true,
                    status: editingMenu?.status ?? 'active',
                  });
                  setMenuOpen(false);
                  showToast('Menu item saved to store menu.');
                }}
                className="p-6 space-y-4 overflow-y-auto flex-1"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-700">
                      Product Photo *
                    </span>
                    {miImage.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          setMiImage('');
                          setMiImageName('');
                          setMiImageError('');
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>

                  <input
                    ref={menuFileInputRef}
                    type="file"
                    accept="image/*"
                    aria-label="Upload menu item product photo"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        processMenuImageFile(file);
                      }
                      e.target.value = '';
                    }}
                    className="hidden"
                  />

                  {!miImage.trim() ? (
                    <button
                      type="button"
                      onClick={() => menuFileInputRef.current?.click()}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setMiDragOver(true);
                      }}
                      onDragLeave={() => setMiDragOver(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setMiDragOver(false);
                        const file = e.dataTransfer.files?.[0];
                        if (file) {
                          processMenuImageFile(file);
                        }
                      }}
                      className={`w-full rounded-xl border-2 border-dashed p-5 flex flex-col items-center justify-center text-center transition-colors cursor-pointer ${
                        miDragOver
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
                        Supports PNG, JPG, WebP, GIF (max 5 MB)
                      </span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/70">
                      <div className="w-16 h-16 rounded-lg overflow-hidden border border-slate-200 bg-white shrink-0">
                        <SafeImage
                          key={miImage}
                          src={miImage}
                          alt={miName || 'Product photo preview'}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {miImageName || 'Current Product Photo'}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Shown on Merchant Menu & User Shop Detail
                        </p>
                        <button
                          type="button"
                          onClick={() => menuFileInputRef.current?.click()}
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
                    value={miImage.startsWith('data:') ? '' : miImage}
                    onChange={(e) => {
                      setMiImage(e.target.value);
                      setMiImageName('');
                      setMiImageError('');
                    }}
                    placeholder="Or paste product image URL..."
                    aria-label="Product image URL"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />

                  {miImageError && (
                    <p role="alert" className="text-[11px] text-rose-600 font-medium">
                      {miImageError}
                    </p>
                  )}
                </div>

                <label className="block text-xs font-medium text-slate-700">
                  Menu Category *
                  <input
                    type="text"
                    value={miCat}
                    onChange={(e) => setMiCat(e.target.value)}
                    required
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Item Name *
                  <input
                    type="text"
                    value={miName}
                    onChange={(e) => setMiName(e.target.value)}
                    required
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Description
                  <textarea
                    rows={3}
                    value={miDesc}
                    onChange={(e) => setMiDesc(e.target.value)}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Price (USD) *
                  <input
                    type="number"
                    step="0.5"
                    min={0.5}
                    value={miPrice}
                    onChange={(e) => setMiPrice(Number(e.target.value))}
                    required
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                  />
                </label>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Save Menu Item
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ===================== 2. DEALS & PROMOTIONS =====================
  if (section === 'deals') {
    const deals = state.groupDeals.filter((d) => d.merchantId === merchant.id);

    const openDealModal = (deal?: GroupDeal) => {
      if (deal) {
        setEditingDeal(deal);
        setDlTitle(deal.title);
        setDlDesc(deal.description);
        setDlOrig(deal.originalPrice);
        setDlPrice(deal.dealPrice);
        setDlStock(deal.stock);
        setDlStart(deal.validFrom);
        setDlEnd(deal.validTo);
      } else {
        setEditingDeal(null);
        setDlTitle('');
        setDlDesc('');
        setDlOrig(45);
        setDlPrice(29);
        setDlStock(30);
        setDlStart('2026-11-29');
        setDlEnd('2027-01-31');
      }
      setDealOpen(true);
    };

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-slate-900 text-xl">
              Deals & Promotions
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Publish Group Deals that customers can buy immediately on User Side
            </p>
          </div>
          <button
            type="button"
            onClick={() => openDealModal()}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg self-start cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Promotion</span>
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {deals.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              No promotions yet. Create one to attract group bookings and upfront voucher sales.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Promotion</th>
                  <th className="px-4 py-3 font-semibold text-right">Deal / Original</th>
                  <th className="px-4 py-3 font-semibold text-right">Stock / Sold</th>
                  <th className="px-4 py-3 font-semibold">Dates</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {deals.map((d) => (
                  <tr key={d.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{d.title}</p>
                      <p className="text-slate-500 line-clamp-1 max-w-xs">{d.description}</p>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <span className="font-bold text-slate-900">${d.dealPrice}</span>{' '}
                      <span className="text-slate-400 line-through">${d.originalPrice}</span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {d.stock} left · {d.soldCount} sold
                    </td>
                    <td className="px-4 py-3 text-slate-600 tabular-nums">
                      {d.validFrom} → {d.validTo}
                    </td>
                    <td className="px-4 py-3">
                      <StatusLabel status={d.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openDealModal(d)}
                          className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleGroupDealStatus(d.id)}
                          className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                        >
                          {d.status === 'active' ? 'Pause' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {dealOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label="Promotion Form"
          >
            <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-l border-slate-200">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-display font-bold text-slate-900 text-base">
                  {editingDeal ? 'Edit Promotion' : 'Create Promotion'}
                </h2>
                <button
                  type="button"
                  onClick={() => setDealOpen(false)}
                  aria-label="Close deal drawer"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveGroupDeal({
                    id: editingDeal?.id,
                    merchantId: merchant.id,
                    title: dlTitle.trim(),
                    description: dlDesc.trim(),
                    originalPrice: dlOrig,
                    dealPrice: dlPrice,
                    stock: dlStock,
                    soldCount: editingDeal?.soldCount ?? 0,
                    validFrom: dlStart,
                    validTo: dlEnd,
                    status: editingDeal?.status ?? 'active',
                    image: editingDeal?.image ?? merchant.photos[0]?.url ?? IMG.malis,
                  });
                  setDealOpen(false);
                  showToast('Promotion published live to User Side Deals!');
                }}
                className="p-6 space-y-4 overflow-y-auto"
              >
                <label className="block text-xs font-medium text-slate-700">
                  Promotion Title *
                  <input
                    type="text"
                    value={dlTitle}
                    onChange={(e) => setDlTitle(e.target.value)}
                    required
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Description *
                  <textarea
                    rows={3}
                    value={dlDesc}
                    onChange={(e) => setDlDesc(e.target.value)}
                    required
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  <label className="block text-xs font-medium text-slate-700">
                    Original ($)
                    <input
                      type="number"
                      min={1}
                      value={dlOrig}
                      onChange={(e) => setDlOrig(Number(e.target.value))}
                      className="mt-1 w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Deal ($)
                    <input
                      type="number"
                      min={1}
                      value={dlPrice}
                      onChange={(e) => setDlPrice(Number(e.target.value))}
                      className="mt-1 w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Stock
                    <input
                      type="number"
                      min={1}
                      value={dlStock}
                      onChange={(e) => setDlStock(Number(e.target.value))}
                      className="mt-1 w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-xs font-medium text-slate-700">
                    Start Date
                    <input
                      type="date"
                      value={dlStart}
                      onChange={(e) => setDlStart(e.target.value)}
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    End Date
                    <input
                      type="date"
                      value={dlEnd}
                      onChange={(e) => setDlEnd(e.target.value)}
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Save Promotion
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ===================== 3. BOOKING MANAGEMENT =====================
  if (section === 'bookings') {
    const bookings = state.bookings.filter((b) => b.merchantId === merchant.id);

    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Booking Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Confirm, reject, cancel, or complete reservations — status updates immediately in User Side Bookings
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {bookings.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              No bookings for {merchant.name} yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Booking ID</th>
                    <th className="px-4 py-3 font-semibold">Guest</th>
                    <th className="px-4 py-3 font-semibold">Date & Time</th>
                    <th className="px-4 py-3 font-semibold text-right">Party</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookings.map((bk) => (
                    <tr key={bk.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-slate-500">{bk.id}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{bk.customerName}</p>
                        <p className="text-slate-500 tabular-nums">{bk.customerPhone}</p>
                      </td>
                      <td className="px-4 py-3 tabular-nums text-slate-700">
                        {bk.date} · {bk.time}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{bk.guests}</td>
                      <td className="px-4 py-3">
                        <StatusLabel status={bk.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedBooking(bk)}
                            className="px-2 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                          >
                            Details
                          </button>
                          {bk.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  updateBookingStatus(bk.id, 'confirmed', 'Merchant CMS');
                                  showToast(`Booking ${bk.id} confirmed!`);
                                }}
                                className="px-2.5 py-1 rounded bg-orange-500 text-white font-semibold cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  updateBookingStatus(bk.id, 'rejected', 'Merchant CMS');
                                  showToast(`Booking ${bk.id} rejected.`);
                                }}
                                className="px-2 py-1 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 font-medium cursor-pointer"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {bk.status === 'confirmed' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  updateBookingStatus(bk.id, 'completed', 'Merchant CMS');
                                  showToast(`Booking ${bk.id} marked completed.`);
                                }}
                                className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer"
                              >
                                Complete
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  updateBookingStatus(bk.id, 'cancelled', 'Merchant CMS');
                                  showToast(`Booking ${bk.id} cancelled.`);
                                }}
                                className="px-2 py-1 rounded border border-slate-200 text-slate-600 font-medium cursor-pointer"
                              >
                                Cancel
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {selectedBooking && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Booking Details"
          >
            <div className="bg-white rounded-xl w-full max-w-md shadow-2xl border border-slate-200 p-6 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-slate-900 text-base">
                  Booking {selectedBooking.id}
                </h2>
                <StatusLabel status={selectedBooking.status} />
              </div>
              <div className="space-y-1.5 text-slate-600">
                <p>
                  <strong className="text-slate-900">Guest:</strong>{' '}
                  {selectedBooking.customerName}
                </p>
                <p>
                  <strong className="text-slate-900">Contact:</strong>{' '}
                  {selectedBooking.customerPhone} · {selectedBooking.customerEmail}
                </p>
                <p>
                  <strong className="text-slate-900">Schedule:</strong>{' '}
                  {selectedBooking.date} at {selectedBooking.time} ({selectedBooking.guests}{' '}
                  guests)
                </p>
                <p>
                  <strong className="text-slate-900">Notes:</strong>{' '}
                  {selectedBooking.notes || 'None'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="w-full py-2 bg-slate-900 text-white rounded-lg font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ===================== 4. REVIEW MANAGEMENT =====================
  const reviews = state.reviews.filter(
    (r) => r.merchantId === merchant.id && r.status === 'approved'
  );
  const avg =
    reviews.length > 0
      ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
      : merchant.rating;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Review Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            <span>
              Merchants can reply to reviews, but cannot edit or delete customer feedback.
            </span>
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 px-4 py-2.5 flex items-center gap-4 text-xs tabular-nums">
          <div>
            <span className="text-slate-500 block">Average Rating</span>
            <span className="font-display font-bold text-slate-900 text-base">
              {avg.toFixed(1)}★
            </span>
          </div>
          <div className="border-l border-slate-200 pl-4">
            <span className="text-slate-500 block">Reply Rate</span>
            <span className="font-display font-bold text-orange-600 text-base">
              {reviews.length > 0
                ? `${Math.round(
                    (reviews.filter((r) => Boolean(r.merchantReply)).length /
                      reviews.length) *
                      100
                  )}%`
                : '0%'}
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {reviews.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-xs text-slate-500">
            No customer reviews yet for {merchant.name}.
          </div>
        ) : (
          reviews.map((rev) => (
            <div
              key={rev.id}
              className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-semibold text-slate-900 text-sm">
                    {rev.userName}
                  </span>
                  <span className="text-slate-400 ml-2 tabular-nums">{rev.createdAt}</span>
                </div>
                <span className="inline-flex items-center gap-1 font-bold text-slate-900 tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {rev.rating}.0
                </span>
              </div>
              <p className="text-slate-700 text-sm leading-relaxed">{rev.comment}</p>
              {rev.extractedKeywords.length > 0 && (
                <p className="text-slate-400">
                  Keywords extracted: {rev.extractedKeywords.join(' · ')}
                </p>
              )}

              {rev.merchantReply ? (
                <div className="bg-orange-50/60 border border-orange-200/70 rounded-lg p-3.5 text-slate-700">
                  <span className="font-semibold text-orange-900">
                    Your Reply ({rev.merchantReplyAt}):{' '}
                  </span>
                  {rev.merchantReply}
                </div>
              ) : replyingReviewId === rev.id ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!replyText.trim()) return;
                    replyToReview(rev.id, replyText);
                    setReplyingReviewId(null);
                    setReplyText('');
                    showToast('Merchant reply published on User Side!');
                  }}
                  className="space-y-2 pt-1"
                >
                  <textarea
                    rows={2}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write a polite public response to this guest..."
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 bg-orange-500 text-white font-semibold rounded-lg cursor-pointer"
                    >
                      Publish Reply
                    </button>
                    <button
                      type="button"
                      onClick={() => setReplyingReviewId(null)}
                      className="px-3 py-1.5 text-slate-500 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setReplyingReviewId(rev.id);
                    setReplyText('');
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold text-slate-700 cursor-pointer"
                >
                  Reply to Review
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
