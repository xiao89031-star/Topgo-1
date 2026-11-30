import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2, X } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { IMG } from '../../data/seed';
import { computeRecommendedMerchants } from '../../logic/topgoEngine';
import {
  ActiveStatus,
  FeaturedShop,
  HomepageBanner,
  RecommendationSettings,
} from '../../types/topgo';
import { CategoryVisual, SafeImage, StatusLabel } from '../shared/TopGoBrand';

const BANNER_IMAGES = [
  { label: 'Mekong Riverside Dining', url: IMG.bannerDining },
  { label: 'Specialty Coffee Roastery', url: IMG.roastery },
  { label: 'Botanical Spa Sanctuary', url: IMG.spa },
  { label: 'Skyline Luxury Hotel', url: IMG.hotel },
  { label: 'Timber Lifestyle Mall', url: IMG.mall },
  { label: 'Courtyard Khmer Restaurant', url: IMG.malis },
];

export const PlatformHomepage: React.FC<{
  subSection:
    | 'home_banners'
    | 'home_categories'
    | 'home_featured'
    | 'home_recommendations'
    | 'home_sections';
}> = ({ subSection }) => {
  const {
    state,
    saveBanner,
    toggleBannerStatus,
    reorderBanner,
    deleteBanner,
    toggleHomepageCategory,
    reorderHomepageCategory,
    saveFeaturedShop,
    toggleFeaturedShopStatus,
    deleteFeaturedShop,
    updateRecommendationSettings,
    toggleHomepageSection,
    reorderHomepageSection,
    showToast,
  } = useTopGo();

  // Banner Drawer state
  const [banDrawerOpen, setBanDrawerOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<HomepageBanner | null>(null);
  const [banTitle, setBanTitle] = useState('');
  const [banSub, setBanSub] = useState('');
  const [banImg, setBanImg] = useState(IMG.bannerDining);
  const [banLinkType, setBanLinkType] = useState<HomepageBanner['linkType']>('merchant');
  const [banTargetId, setBanTargetId] = useState('m_malis');
  const [banStart, setBanStart] = useState('2026-11-01');
  const [banEnd, setBanEnd] = useState('2027-01-31');
  const [banStatus, setBanStatus] = useState<ActiveStatus>('active');

  // Featured Shop Modal state
  const [fsModalOpen, setFsModalOpen] = useState(false);
  const [fsMerchantId, setFsMerchantId] = useState(
    state.merchants.find((m) => m.status === 'active')?.id ?? 'm_malis'
  );
  const [fsPos, setFsPos] = useState(state.featuredShops.length + 1);
  const [fsStart, setFsStart] = useState('2026-11-01');
  const [fsEnd, setFsEnd] = useState('2027-01-31');

  // Recommendations state
  const [recDraft, setRecDraft] = useState<RecommendationSettings>(
    state.recommendationSettings
  );
  const [manualAddId, setManualAddId] = useState(
    state.merchants.find((m) => m.status === 'active')?.id ?? 'm_brown'
  );

  // ===================== 1. BANNER MANAGEMENT =====================
  if (subSection === 'home_banners') {
    const sortedBanners = [...state.banners].sort(
      (a, b) => a.displayOrder - b.displayOrder
    );

    const openBannerDrawer = (b?: HomepageBanner) => {
      if (b) {
        setEditingBanner(b);
        setBanTitle(b.title);
        setBanSub(b.subtitle);
        setBanImg(b.image);
        setBanLinkType(b.linkType);
        setBanTargetId(b.targetId);
        setBanStart(b.startDate);
        setBanEnd(b.endDate);
        setBanStatus(b.status);
      } else {
        setEditingBanner(null);
        setBanTitle('');
        setBanSub('');
        setBanImg(IMG.bannerDining);
        setBanLinkType('merchant');
        setBanTargetId('m_malis');
        setBanStart('2026-11-29');
        setBanEnd('2027-01-31');
        setBanStatus('active');
      }
      setBanDrawerOpen(true);
    };

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-slate-900 text-xl">
              Banner Management
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Changes immediately update the User Side Home promotional banner carousel
            </p>
          </div>
          <button
            type="button"
            onClick={() => openBannerDrawer()}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg self-start cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Banner</span>
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Banner</th>
                  <th className="px-4 py-3 font-semibold">Link Target</th>
                  <th className="px-4 py-3 font-semibold">Schedule</th>
                  <th className="px-4 py-3 font-semibold text-center">Order</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedBanners.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-20 h-12 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                          <SafeImage src={b.image} alt={b.title} />
                        </div>
                        <div className="min-w-0 max-w-xs">
                          <p className="font-semibold text-slate-900 truncate">{b.title}</p>
                          <p className="text-slate-500 truncate">{b.subtitle}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-600">
                      {b.linkType}: {b.targetId}
                    </td>
                    <td className="px-4 py-3 text-slate-600 tabular-nums">
                      {b.startDate} → {b.endDate}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1 tabular-nums">
                        <button
                          type="button"
                          onClick={() => reorderBanner(b.id, 'up')}
                          aria-label={`Move banner ${b.title} up`}
                          className="p-1 rounded hover:bg-slate-200 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <span className="font-mono">{b.displayOrder}</span>
                        <button
                          type="button"
                          onClick={() => reorderBanner(b.id, 'down')}
                          aria-label={`Move banner ${b.title} down`}
                          className="p-1 rounded hover:bg-slate-200 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusLabel status={b.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openBannerDrawer(b)}
                          className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleBannerStatus(b.id)}
                          className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                        >
                          {b.status === 'active' ? 'Hide' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteBanner(b.id)}
                          aria-label={`Delete banner ${b.title}`}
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
          </div>
        </div>

        {banDrawerOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label="Banner Form"
          >
            <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-l border-slate-200">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-display font-bold text-slate-900 text-base">
                  {editingBanner ? 'Edit Banner' : 'Add Homepage Banner'}
                </h2>
                <button
                  type="button"
                  onClick={() => setBanDrawerOpen(false)}
                  aria-label="Close banner drawer"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveBanner({
                    id: editingBanner?.id,
                    image: banImg,
                    title: banTitle.trim(),
                    subtitle: banSub.trim(),
                    linkType: banLinkType,
                    targetId: banTargetId,
                    startDate: banStart,
                    endDate: banEnd,
                    displayOrder: editingBanner?.displayOrder ?? state.banners.length + 1,
                    status: banStatus,
                  });
                  setBanDrawerOpen(false);
                  showToast('Homepage banner saved and live on User Side.');
                }}
                className="p-6 flex-1 overflow-y-auto space-y-4"
              >
                <label className="block text-xs font-medium text-slate-700">
                  Title *
                  <input
                    type="text"
                    value={banTitle}
                    onChange={(e) => setBanTitle(e.target.value)}
                    required
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Subtitle *
                  <textarea
                    rows={2}
                    value={banSub}
                    onChange={(e) => setBanSub(e.target.value)}
                    required
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Banner Image
                  <select
                    value={banImg}
                    onChange={(e) => setBanImg(e.target.value)}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    {BANNER_IMAGES.map((img) => (
                      <option key={img.label} value={img.url}>
                        {img.label}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-xs font-medium text-slate-700">
                    Link Type
                    <select
                      value={banLinkType}
                      onChange={(e) =>
                        setBanLinkType(e.target.value as HomepageBanner['linkType'])
                      }
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="merchant">Merchant</option>
                      <option value="category">Category</option>
                      <option value="deal">Group Deal</option>
                      <option value="url">Explore URL</option>
                    </select>
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Target ID
                    <input
                      type="text"
                      value={banTargetId}
                      onChange={(e) => setBanTargetId(e.target.value)}
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-xs font-medium text-slate-700">
                    Start Date
                    <input
                      type="date"
                      value={banStart}
                      onChange={(e) => setBanStart(e.target.value)}
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    End Date
                    <input
                      type="date"
                      value={banEnd}
                      onChange={(e) => setBanEnd(e.target.value)}
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </label>
                </div>
                <label className="block text-xs font-medium text-slate-700">
                  Status
                  <select
                    value={banStatus}
                    onChange={(e) => setBanStatus(e.target.value as ActiveStatus)}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </label>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Save Banner
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ===================== 2. HOMEPAGE CATEGORIES =====================
  if (subSection === 'home_categories') {
    const activeCats = [...state.categories]
      .filter((c) => c.status === 'active')
      .sort((a, b) => a.homepageOrder - b.homepageOrder);

    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Homepage Categories
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Select up to 8 active categories pinned to the Home grid. All other active categories appear under "More".
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold text-center">Homepage Order</th>
                <th className="px-4 py-3 font-semibold">Visibility on Home Grid</th>
                <th className="px-4 py-3 font-semibold text-right">Toggle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activeCats.map((cat) => (
                <tr key={cat.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center shrink-0 ${
                          cat.imageUrl
                            ? 'bg-slate-100 border border-slate-200'
                            : cat.icon
                            ? 'bg-orange-50 text-orange-600'
                            : 'bg-slate-50 border border-dashed border-slate-200 text-slate-400'
                        }`}
                      >
                        <CategoryVisual
                          icon={cat.icon}
                          imageUrl={cat.imageUrl}
                          alt={cat.name.en}
                          iconClassName="w-4 h-4"
                          emptyFallback={
                            <span className="text-[10px] font-medium">—</span>
                          }
                        />
                      </div>
                      <span>
                        {cat.name.en}{' '}
                        <span className="text-slate-400 font-normal">({cat.name.zh})</span>
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-1 tabular-nums">
                      <button
                        type="button"
                        onClick={() => reorderHomepageCategory(cat.id, 'up')}
                        aria-label={`Move ${cat.name.en} up`}
                        className="p-1 rounded hover:bg-slate-200 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-mono">{cat.homepageOrder}</span>
                      <button
                        type="button"
                        onClick={() => reorderHomepageCategory(cat.id, 'down')}
                        aria-label={`Move ${cat.name.en} down`}
                        className="p-1 rounded hover:bg-slate-200 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusLabel status={cat.showOnHomepage ? 'active' : 'inactive'} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        toggleHomepageCategory(cat.id);
                        showToast(`Homepage grid visibility updated for ${cat.name.en}.`);
                      }}
                      className="px-3 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                    >
                      {cat.showOnHomepage ? 'Move to More' : 'Pin to Home'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ===================== 3. FEATURED SHOPS =====================
  if (subSection === 'home_featured') {
    const sortedFs = [...state.featuredShops].sort(
      (a, b) => a.displayPosition - b.displayPosition
    );

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-slate-900 text-xl">
              Featured Shops
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Immediately updates the Featured Shops showcase on User Side Home
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setFsPos(state.featuredShops.length + 1);
              setFsModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg self-start cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Featured Shop</span>
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Position</th>
                <th className="px-4 py-3 font-semibold">Merchant</th>
                <th className="px-4 py-3 font-semibold">Schedule</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedFs.map((fs) => {
                const m = state.merchants.find((x) => x.id === fs.merchantId);
                return (
                  <tr key={fs.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900 tabular-nums">
                      #{fs.displayPosition}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{m?.name ?? fs.merchantId}</p>
                      <p className="text-slate-500">
                        {m?.district}, {m?.city}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-600 tabular-nums">
                      {fs.startDate} → {fs.endDate}
                    </td>
                    <td className="px-4 py-3">
                      <StatusLabel status={fs.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            toggleFeaturedShopStatus(fs.id);
                            showToast('Featured shop status synced to Home.');
                          }}
                          className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                        >
                          {fs.status === 'active' ? 'Pause' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteFeaturedShop(fs.id)}
                          aria-label={`Remove ${m?.name ?? fs.id} from featured`}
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
        </div>

        {fsModalOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Add Featured Shop"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const entry: Omit<FeaturedShop, 'id'> = {
                  merchantId: fsMerchantId,
                  displayPosition: fsPos,
                  startDate: fsStart,
                  endDate: fsEnd,
                  status: 'active',
                };
                saveFeaturedShop(entry);
                setFsModalOpen(false);
                showToast('Featured shop added to User Home!');
              }}
              className="bg-white rounded-xl w-full max-w-md shadow-2xl border border-slate-200 p-6 space-y-4"
            >
              <h2 className="font-display font-bold text-slate-900 text-base">
                Feature a Merchant on Home
              </h2>
              <label className="block text-xs font-medium text-slate-700">
                Select Merchant
                <select
                  value={fsMerchantId}
                  onChange={(e) => setFsMerchantId(e.target.value)}
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  {state.merchants
                    .filter((m) => m.status === 'active')
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.district})
                      </option>
                    ))}
                </select>
              </label>
              <label className="block text-xs font-medium text-slate-700">
                Display Position
                <input
                  type="number"
                  min={1}
                  value={fsPos}
                  onChange={(e) => setFsPos(Number(e.target.value))}
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-medium text-slate-700">
                  Start Date
                  <input
                    type="date"
                    value={fsStart}
                    onChange={(e) => setFsStart(e.target.value)}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  End Date
                  <input
                    type="date"
                    value={fsEnd}
                    onChange={(e) => setFsEnd(e.target.value)}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setFsModalOpen(false)}
                  className="flex-1 py-2 border border-slate-300 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-orange-500 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Save Featured Shop
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // ===================== 4. RECOMMENDATION SETTINGS =====================
  if (subSection === 'home_recommendations') {
    const preview = computeRecommendedMerchants(state.merchants, recDraft);

    const addManualPin = () => {
      if (!manualAddId || recDraft.manualMerchantIds.includes(manualAddId)) return;
      setRecDraft((prev) => ({
        ...prev,
        manualMerchantIds: [...prev.manualMerchantIds, manualAddId],
      }));
    };

    const removeManualPin = (id: string) => {
      setRecDraft((prev) => ({
        ...prev,
        manualMerchantIds: prev.manualMerchantIds.filter((x) => x !== id),
      }));
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-slate-900 text-xl">
              Recommendation Settings
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Manual editor pins and automatic weighted ranking are managed strictly separately.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              updateRecommendationSettings(recDraft);
              showToast('Recommendation settings applied live to User Side!');
            }}
            className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg self-start cursor-pointer"
          >
            Save & Apply Settings
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Panel A: Manual Recommendations */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-sm">
                  1. Manual Recommendations (Pinned First)
                </h2>
                <p className="text-xs text-slate-500">
                  Explicitly curated merchants guaranteed top placement
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={recDraft.manualEnabled}
                  onChange={(e) =>
                    setRecDraft((prev) => ({ ...prev, manualEnabled: e.target.checked }))
                  }
                  className="w-4 h-4 accent-orange-500"
                />
                <span>Enabled</span>
              </label>
            </div>

            <div className="flex gap-2">
              <select
                aria-label="Choose merchant to manually pin"
                value={manualAddId}
                onChange={(e) => setManualAddId(e.target.value)}
                className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
              >
                {state.merchants
                  .filter((m) => m.status === 'active')
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.district})
                    </option>
                  ))}
              </select>
              <button
                type="button"
                onClick={addManualPin}
                className="px-3.5 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Pin Shop
              </button>
            </div>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
              {recDraft.manualMerchantIds.length === 0 ? (
                <p className="p-4 text-xs text-slate-500">No manually pinned merchants.</p>
              ) : (
                recDraft.manualMerchantIds.map((id, idx) => {
                  const m = state.merchants.find((x) => x.id === id);
                  return (
                    <div
                      key={id}
                      className="px-3.5 py-2.5 flex items-center justify-between text-xs"
                    >
                      <span className="font-semibold text-slate-900">
                        #{idx + 1} · {m?.name ?? id}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeManualPin(id)}
                        className="text-rose-600 hover:underline font-medium cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Panel B: Automatic Recommendations */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-sm">
                  2. Automatic Recommendation Weights
                </h2>
                <p className="text-xs text-slate-500">
                  Ranks remaining active shops dynamically by composite score
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={recDraft.autoEnabled}
                  onChange={(e) =>
                    setRecDraft((prev) => ({ ...prev, autoEnabled: e.target.checked }))
                  }
                  className="w-4 h-4 accent-orange-500"
                />
                <span>Enabled</span>
              </label>
            </div>

            <div className="space-y-3">
              {(
                [
                  { key: 'rating', label: 'Rating Weight' },
                  { key: 'reviewCount', label: 'Review Count Weight' },
                  { key: 'popularity', label: 'Popularity Weight' },
                  { key: 'distance', label: 'Distance Proximity Weight' },
                  { key: 'openStatus', label: 'Open Now Status Weight' },
                ] as const
              ).map((item) => (
                <div key={item.key} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700">{item.label}</span>
                    <span className="font-mono font-semibold text-orange-600 tabular-nums">
                      {recDraft.weights[item.key]}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={60}
                    step={5}
                    value={recDraft.weights[item.key]}
                    onChange={(e) =>
                      setRecDraft((prev) => ({
                        ...prev,
                        weights: {
                          ...prev.weights,
                          [item.key]: Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full accent-orange-500 cursor-pointer"
                  />
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700">
                Min Review Tag Mention Threshold (Public Display)
              </span>
              <input
                type="number"
                min={1}
                max={20}
                value={recDraft.minReviewTagThreshold}
                onChange={(e) =>
                  setRecDraft((prev) => ({
                    ...prev,
                    minReviewTagThreshold: Math.max(1, Number(e.target.value)),
                  }))
                }
                className="w-16 px-2 py-1 border border-slate-300 rounded-md text-center font-mono tabular-nums"
              />
            </div>
          </section>
        </div>

        {/* Live Output Preview */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <h3 className="font-display font-bold text-slate-900 text-sm">
            Live User Side Ranking Preview
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {preview.combined.slice(0, 4).map((m, idx) => {
              const isManual = preview.manual.some((x) => x.id === m.id);
              return (
                <div key={m.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="font-mono text-[11px] text-orange-600 font-semibold">
                    #{idx + 1} · {isManual ? 'Manual Pin' : 'Auto-Weighted'}
                  </p>
                  <p className="font-semibold text-slate-900 mt-1">{m.name}</p>
                  <p className="text-slate-500 tabular-nums mt-0.5">
                    {m.rating.toFixed(1)}★ · {m.distanceKm.toFixed(1)} km · {m.reviewCount} revs
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // ===================== 5. HOMEPAGE SECTIONS =====================
  const sortedSections = [...state.homepageSections].sort(
    (a, b) => a.displayOrder - b.displayOrder
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-bold text-slate-900 text-xl">
          Homepage Sections
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Control display order and visibility of modules rendered on User Side Home
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 font-semibold">Section</th>
              <th className="px-4 py-3 font-semibold">Section Key</th>
              <th className="px-4 py-3 font-semibold text-center">Order</th>
              <th className="px-4 py-3 font-semibold">Visibility</th>
              <th className="px-4 py-3 font-semibold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sortedSections.map((sec) => (
              <tr key={sec.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-semibold text-slate-900">
                  {sec.title.en} <span className="text-slate-400 font-normal">({sec.title.zh})</span>
                </td>
                <td className="px-4 py-3 font-mono text-slate-500">{sec.id}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-center gap-1 tabular-nums">
                    <button
                      type="button"
                      onClick={() => reorderHomepageSection(sec.id, 'up')}
                      aria-label={`Move section ${sec.title.en} up`}
                      className="p-1 rounded hover:bg-slate-200 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono">{sec.displayOrder}</span>
                    <button
                      type="button"
                      onClick={() => reorderHomepageSection(sec.id, 'down')}
                      aria-label={`Move section ${sec.title.en} down`}
                      className="p-1 rounded hover:bg-slate-200 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <StatusLabel status={sec.visible ? 'active' : 'inactive'} />
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => {
                      toggleHomepageSection(sec.id);
                      showToast(`Homepage section "${sec.title.en}" visibility toggled.`);
                    }}
                    className="px-3 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                  >
                    {sec.visible ? 'Hide Section' : 'Show Section'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
