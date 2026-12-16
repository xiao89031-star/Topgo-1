import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building,
  CheckCircle2,
  CheckSquare,
  Edit3,
  Eye,
  FileText,
  GitBranch,
  History,
  MapPin,
  Phone,
  Plus,
  Power,
  Search,
  Square,
  Store,
  Trash2,
  XCircle,
} from 'lucide-react';
import { usePhase1Config } from '../../../context/PlatformConfigPhase1Context';
import { useTopGo } from '../../../context/TopGoContext';
import {
  ConfigBranch,
  ConfigMerchant,
  ConfigShop,
  Phase1Status,
  Phase1VerificationStatus,
} from '../../../types/platformConfigPhase1';
import { SafeImage } from '../../shared/TopGoBrand';
import { PlatformConfirmDialog, PlatformEmptyState } from '../PlatformUi';
import {
  MultilingualNameFields,
  Phase1ImageSelector,
  Phase1PageHeader,
  Phase1StatusBadge,
} from './Phase1SharedUi';

type WorkspaceTab = 'merchants' | 'shops' | 'branches';
type SubView =
  | { type: 'merchant_list' }
  | { type: 'merchant_details'; merchantId: string }
  | { type: 'shop_list' }
  | { type: 'shop_details'; shopId: string }
  | { type: 'shop_form'; shopId?: string; presetMerchantId?: string }
  | { type: 'branch_list' }
  | { type: 'branch_form'; branchId?: string; presetShopId?: string };

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface ShopFormState {
  id?: string;
  merchantId: string;
  name: { en: string; km: string; zh: string };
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
}

interface BranchFormState {
  id?: string;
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
}

export const MerchantShopConfigPage: React.FC = () => {
  const { showToast } = useTopGo();
  const {
    verticals,
    shopCategories,
    merchants,
    shops,
    branches,
    mockProducts,
    getVerticalById,
    getMerchantShopCount,
    getMerchantBranchCount,
    getShopBranchCount,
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
  } = usePhase1Config();

  const [subView, setSubView] = useState<SubView>({ type: 'merchant_list' });
  const [merchantDetailTab, setMerchantDetailTab] = useState<
    | 'overview'
    | 'shop_info'
    | 'verticals'
    | 'shop_categories'
    | 'branches'
    | 'contact'
    | 'documents'
    | 'activity'
  >('overview');

  // Merchant List filters
  const [mrcSearch, setMrcSearch] = useState('');
  const [mrcVertFilter, setMrcVertFilter] = useState('ALL');
  const [mrcVerifyFilter, setMrcVerifyFilter] = useState<'All' | Phase1VerificationStatus>('All');
  const [mrcStatusFilter, setMrcStatusFilter] = useState<'All' | Phase1Status>('All');

  // Shop List filters
  const [shpSearch, setShpSearch] = useState('');
  const [shpVertFilter, setShpVertFilter] = useState('ALL');
  const [shpMerchantFilter, setShpMerchantFilter] = useState('ALL');
  const [shpStatusFilter, setShpStatusFilter] = useState<'All' | Phase1Status>('All');

  // Branch List filters
  const [brnSearch, setBrnSearch] = useState('');
  const [brnShopFilter, setBrnShopFilter] = useState('ALL');
  const [brnStatusFilter, setBrnStatusFilter] = useState<'All' | Phase1Status>('All');

  // Shop Form
  const [shopForm, setShopForm] = useState<ShopFormState | null>(null);
  const [shopSnapshot, setShopSnapshot] = useState('');
  const [shopCategorySearch, setShopCategorySearch] = useState('');
  const [shopFormError, setShopFormError] = useState('');

  // Branch Form
  const [branchForm, setBranchForm] = useState<BranchFormState | null>(null);
  const [branchSnapshot, setBranchSnapshot] = useState('');
  const [branchFormError, setBranchFormError] = useState('');

  // Merchant Contact inline edit form
  const [contactDraft, setContactDraft] = useState<ConfigMerchant | null>(null);

  // Dialogs
  const [discardTarget, setDiscardTarget] = useState<SubView | null>(null);
  const [deleteBranchTarget, setDeleteBranchTarget] = useState<ConfigBranch | null>(null);

  const activeWorkspaceTab: WorkspaceTab =
    subView.type.startsWith('shop')
      ? 'shops'
      : subView.type.startsWith('branch')
      ? 'branches'
      : 'merchants';

  const switchWorkspaceTab = (tab: WorkspaceTab) => {
    if (tab === 'merchants') setSubView({ type: 'merchant_list' });
    else if (tab === 'shops') setSubView({ type: 'shop_list' });
    else setSubView({ type: 'branch_list' });
  };

  // Filtered Lists
  const filteredMerchants = useMemo(() => {
    const q = mrcSearch.trim().toLowerCase();
    return merchants.filter((m) => {
      if (mrcVertFilter !== 'ALL' && !m.verticalIds.includes(mrcVertFilter)) return false;
      if (mrcVerifyFilter !== 'All' && m.verificationStatus !== mrcVerifyFilter) return false;
      if (mrcStatusFilter !== 'All' && m.accountStatus !== mrcStatusFilter) return false;
      if (!q) return true;
      return (
        m.merchantName.toLowerCase().includes(q) ||
        m.businessName.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.contactPerson.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q)
      );
    });
  }, [merchants, mrcSearch, mrcVertFilter, mrcVerifyFilter, mrcStatusFilter]);

  const filteredShops = useMemo(() => {
    const q = shpSearch.trim().toLowerCase();
    return shops.filter((s) => {
      if (shpVertFilter !== 'ALL' && s.verticalId !== shpVertFilter) return false;
      if (shpMerchantFilter !== 'ALL' && s.merchantId !== shpMerchantFilter) return false;
      if (shpStatusFilter !== 'All' && s.status !== shpStatusFilter) return false;
      if (!q) return true;
      return (
        s.name.en.toLowerCase().includes(q) ||
        s.name.km.toLowerCase().includes(q) ||
        s.name.zh.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.district.toLowerCase().includes(q)
      );
    });
  }, [shops, shpSearch, shpVertFilter, shpMerchantFilter, shpStatusFilter]);

  const filteredBranches = useMemo(() => {
    const q = brnSearch.trim().toLowerCase();
    return branches.filter((b) => {
      if (brnShopFilter !== 'ALL' && b.shopId !== brnShopFilter) return false;
      if (brnStatusFilter !== 'All' && b.status !== brnStatusFilter) return false;
      if (!q) return true;
      return (
        b.branchName.toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q) ||
        b.address.toLowerCase().includes(q) ||
        b.city.toLowerCase().includes(q)
      );
    });
  }, [branches, brnSearch, brnShopFilter, brnStatusFilter]);

  // Open Shop Create/Edit
  const openCreateShop = (presetMerchantId?: string) => {
    const mrc =
      merchants.find((m) => m.id === presetMerchantId) ??
      merchants.find((m) => m.accountStatus === 'Active') ??
      merchants[0];
    const firstActiveVert =
      mrc?.verticalIds.find((vid) => getVerticalById(vid)?.status === 'Active') ??
      mrc?.verticalIds[0] ??
      '';
    const next: ShopFormState = {
      merchantId: mrc?.id ?? '',
      name: { en: '', km: '', zh: '' },
      description: '',
      logo: '',
      coverImage: '',
      verticalId: firstActiveVert,
      shopCategoryIds: [],
      phone: mrc?.phone ?? '',
      email: mrc?.email ?? '',
      businessRegInfo: mrc?.registrationNumber ?? '',
      country: 'Cambodia',
      city: mrc?.city ?? 'Phnom Penh',
      district: '',
      address: mrc?.address ?? '',
      lat: '11.5564',
      lng: '104.9282',
      businessHours: '09:00 – 21:00',
      openingDays: [...WEEK_DAYS],
      verificationStatus: 'Pending',
      status: 'Active',
    };
    setShopForm(next);
    setShopSnapshot(JSON.stringify(next));
    setShopCategorySearch('');
    setShopFormError('');
    setSubView({ type: 'shop_form', presetMerchantId });
  };

  const openEditShop = (shop: ConfigShop) => {
    const next: ShopFormState = {
      id: shop.id,
      merchantId: shop.merchantId,
      name: { ...shop.name },
      description: shop.description,
      logo: shop.logo,
      coverImage: shop.coverImage,
      verticalId: shop.verticalId,
      shopCategoryIds: [...shop.shopCategoryIds],
      phone: shop.phone,
      email: shop.email,
      businessRegInfo: shop.businessRegInfo,
      country: shop.country,
      city: shop.city,
      district: shop.district,
      address: shop.address,
      lat: shop.lat,
      lng: shop.lng,
      businessHours: shop.businessHours,
      openingDays: [...shop.openingDays],
      verificationStatus: shop.verificationStatus,
      status: shop.status,
    };
    setShopForm(next);
    setShopSnapshot(JSON.stringify(next));
    setShopCategorySearch('');
    setShopFormError('');
    setSubView({ type: 'shop_form', shopId: shop.id });
  };

  const openCreateBranch = (presetShopId?: string) => {
    const shop = shops.find((s) => s.id === presetShopId) ?? shops[0];
    const next: BranchFormState = {
      shopId: shop?.id ?? '',
      branchName: '',
      address: shop?.address ?? '',
      phone: shop?.phone ?? '',
      city: shop?.city ?? 'Phnom Penh',
      district: shop?.district ?? '',
      lat: shop?.lat ?? '11.5564',
      lng: shop?.lng ?? '104.9282',
      businessHours: shop?.businessHours ?? '09:00 – 21:00',
      status: 'Active',
    };
    setBranchForm(next);
    setBranchSnapshot(JSON.stringify(next));
    setBranchFormError('');
    setSubView({ type: 'branch_form', presetShopId });
  };

  const openEditBranch = (branch: ConfigBranch) => {
    const next: BranchFormState = {
      id: branch.id,
      shopId: branch.shopId,
      branchName: branch.branchName,
      address: branch.address,
      phone: branch.phone,
      city: branch.city,
      district: branch.district,
      lat: branch.lat,
      lng: branch.lng,
      businessHours: branch.businessHours,
      status: branch.status,
    };
    setBranchForm(next);
    setBranchSnapshot(JSON.stringify(next));
    setBranchFormError('');
    setSubView({ type: 'branch_form', branchId: branch.id });
  };

  const openMerchantDetails = (merchant: ConfigMerchant) => {
    setContactDraft({ ...merchant });
    setMerchantDetailTab('overview');
    setSubView({ type: 'merchant_details', merchantId: merchant.id });
  };

  const isShopDirty =
    subView.type === 'shop_form' && shopForm !== null && JSON.stringify(shopForm) !== shopSnapshot;
  const isBranchDirty =
    subView.type === 'branch_form' &&
    branchForm !== null &&
    JSON.stringify(branchForm) !== branchSnapshot;

  const navigateWithDirtyCheck = (target: SubView) => {
    if (isShopDirty || isBranchDirty) {
      setDiscardTarget(target);
      return;
    }
    setSubView(target);
  };

  const handleSaveShop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopForm) return;
    setShopFormError('');
    const res = saveShop(shopForm);
    if (!res.ok) {
      setShopFormError(res.error || 'Could not save Shop.');
      return;
    }
    showToast(
      shopForm.id
        ? `Updated Shop "${shopForm.name.en.trim()}"`
        : `Created Shop "${shopForm.name.en.trim()}"`
    );
    setSubView({ type: 'shop_list' });
  };

  const handleSaveBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchForm) return;
    setBranchFormError('');
    const res = saveBranch(branchForm);
    if (!res.ok) {
      setBranchFormError(res.error || 'Could not save Branch.');
      return;
    }
    showToast(
      branchForm.id
        ? `Updated Branch "${branchForm.branchName.trim()}"`
        : `Created Branch "${branchForm.branchName.trim()}"`
    );
    setSubView({ type: 'branch_list' });
  };

  const workspaceTabsHeader = (
    <div className="bg-white rounded-xl border border-slate-200 px-3 flex flex-wrap items-center gap-1 mb-5">
      {[
        { id: 'merchants', label: `Merchants (${merchants.length})`, icon: <Building className="w-3.5 h-3.5" /> },
        { id: 'shops', label: `Shops (${shops.length})`, icon: <Store className="w-3.5 h-3.5" /> },
        { id: 'branches', label: `Branches (${branches.length})`, icon: <GitBranch className="w-3.5 h-3.5" /> },
      ].map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => switchWorkspaceTab(t.id as WorkspaceTab)}
          className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
            activeWorkspaceTab === t.id
              ? 'border-orange-500 text-orange-600'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          {t.icon}
          <span>{t.label}</span>
        </button>
      ))}
    </div>
  );

  // ==========================================
  // VIEW 17: MERCHANT DETAILS (8 TABS)
  // ==========================================
  if (subView.type === 'merchant_details') {
    const merchant = merchants.find((m) => m.id === subView.merchantId);
    if (!merchant) {
      setSubView({ type: 'merchant_list' });
      return null;
    }
    const merchantShops = shops.filter((s) => s.merchantId === merchant.id);
    const merchantShopIds = new Set(merchantShops.map((s) => s.id));
    const merchantBranches = branches.filter((b) => merchantShopIds.has(b.shopId));

    return (
      <div className="space-y-5">
        <Phase1PageHeader
          title={`${merchant.merchantName} (${merchant.id})`}
          subtitle={`${merchant.businessName} · Registered ${merchant.registrationDate}`}
          backLabel="Back to Merchant List"
          onBack={() => setSubView({ type: 'merchant_list' })}
          actions={
            <>
              <button
                type="button"
                onClick={() => {
                  setMerchantVerification(merchant.id, 'Approved', 'CMS verification review');
                  showToast(`Approved Merchant "${merchant.merchantName}"`);
                }}
                disabled={merchant.verificationStatus === 'Approved'}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Approve</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMerchantVerification(merchant.id, 'Rejected', 'Document discrepancy');
                  showToast(`Marked Merchant "${merchant.merchantName}" as Rejected`);
                }}
                disabled={merchant.verificationStatus === 'Rejected'}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 disabled:opacity-40 text-rose-700 text-xs font-semibold cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Reject</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  toggleMerchantAccountStatus(merchant.id);
                  showToast(
                    `${merchant.merchantName} account ${merchant.accountStatus === 'Active' ? 'disabled' : 'activated'}`
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <Power className="w-3.5 h-3.5" />
                <span>{merchant.accountStatus === 'Active' ? 'Disable Account' : 'Enable Account'}</span>
              </button>
            </>
          }
        />

        {/* Summary Badges Strip */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500">Verification:</span>
            <Phase1StatusBadge status={merchant.verificationStatus} />
            <span className="text-xs text-slate-500 ml-2">Account:</span>
            <Phase1StatusBadge status={merchant.accountStatus} />
            <span className="text-xs text-slate-500 ml-2">Verticals:</span>
            {merchant.verticalIds.map((vid) => {
              const v = getVerticalById(vid);
              return (
                <span
                  key={vid}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                    v?.status === 'Inactive'
                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                      : 'bg-orange-50 text-orange-700'
                  }`}
                >
                  {v?.name.en ?? vid}
                  {v?.status === 'Inactive' ? ' (Inactive)' : ''}
                </span>
              );
            })}
          </div>
          <div className="text-xs text-slate-500 tabular-nums">
            <strong className="text-slate-900">{merchantShops.length}</strong> Shops ·{' '}
            <strong className="text-slate-900">{merchantBranches.length}</strong> Branches
          </div>
        </div>

        {/* 8 Required Tabs */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="border-b border-slate-200 px-3 flex flex-wrap gap-1 bg-slate-50/70">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'shop_info', label: `Shop Information (${merchantShops.length})` },
              { id: 'verticals', label: `Business Verticals (${merchant.verticalIds.length})` },
              { id: 'shop_categories', label: 'Shop Categories' },
              { id: 'branches', label: `Branches (${merchantBranches.length})` },
              { id: 'contact', label: 'Contact Information' },
              { id: 'documents', label: `Documents (${merchant.documents.length})` },
              { id: 'activity', label: `Activity History (${merchant.activityHistory.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMerchantDetailTab(tab.id as typeof merchantDetailTab)}
                className={`px-3 py-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  merchantDetailTab === tab.id
                    ? 'border-orange-500 text-orange-600'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-5">
            {merchantDetailTab === 'overview' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div className="space-y-3">
                  <h2 className="font-bold text-slate-900 text-sm">Merchant Profile</h2>
                  <dl className="grid grid-cols-2 gap-y-2.5 gap-x-4 rounded-lg border border-slate-200 p-4 bg-slate-50/50">
                    <dt className="text-slate-500">Merchant ID</dt>
                    <dd className="font-mono font-semibold text-slate-900">{merchant.id}</dd>
                    <dt className="text-slate-500">Legal Entity</dt>
                    <dd className="font-medium text-slate-900">{merchant.businessName}</dd>
                    <dt className="text-slate-500">Registration #</dt>
                    <dd className="font-mono text-slate-700">{merchant.registrationNumber}</dd>
                    <dt className="text-slate-500">Primary Contact</dt>
                    <dd className="font-medium text-slate-900">{merchant.contactPerson}</dd>
                    <dt className="text-slate-500">Phone / Email</dt>
                    <dd className="text-slate-700">
                      {merchant.phone} · {merchant.email}
                    </dd>
                    <dt className="text-slate-500">HQ Location</dt>
                    <dd className="text-slate-700">
                      {merchant.address}, {merchant.city}
                    </dd>
                  </dl>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold text-slate-900 text-sm">Operated Shops</h2>
                    <button
                      type="button"
                      onClick={() => openCreateShop(merchant.id)}
                      className="text-xs font-semibold text-orange-600 hover:text-orange-700 cursor-pointer"
                    >
                      + Create Shop for Merchant
                    </button>
                  </div>
                  <div className="space-y-2">
                    {merchantShops.map((s) => (
                      <div
                        key={s.id}
                        className="rounded-lg border border-slate-200 p-3 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                            <SafeImage src={s.logo} alt={s.name.en} />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">{s.name.en}</p>
                            <p className="text-[11px] text-slate-500">
                              {getVerticalById(s.verticalId)?.name.en} · {getShopBranchCount(s.id)} Branches
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSubView({ type: 'shop_details', shopId: s.id })}
                          className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-50 font-semibold text-slate-700 cursor-pointer"
                        >
                          View Shop
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {merchantDetailTab === 'shop_info' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-500">
                    Shops operated by {merchant.merchantName}.
                  </p>
                  <button
                    type="button"
                    onClick={() => openCreateShop(merchant.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Shop</span>
                  </button>
                </div>
                {merchantShops.length === 0 ? (
                  <PlatformEmptyState
                    title="No Shops configured yet"
                    description="Create a shop under one of this merchant's assigned Business Verticals."
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {merchantShops.map((s) => (
                      <div
                        key={s.id}
                        className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                              <SafeImage src={s.logo} alt={s.name.en} />
                            </div>
                            <div>
                              <h3 className="font-semibold text-xs text-slate-900">{s.name.en}</h3>
                              <p className="text-[11px] text-slate-500">
                                {s.id} · {getVerticalById(s.verticalId)?.name.en}
                              </p>
                            </div>
                          </div>
                          <Phase1StatusBadge status={s.status} />
                        </div>
                        <p className="text-xs text-slate-600 line-clamp-2">{s.description}</p>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                          <span className="text-slate-500">
                            {s.district}, {s.city}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSubView({ type: 'shop_details', shopId: s.id })}
                              className="text-slate-700 font-semibold hover:text-orange-600 cursor-pointer"
                            >
                              Details
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditShop(s)}
                              className="text-orange-600 font-semibold hover:text-orange-700 cursor-pointer"
                            >
                              Edit Shop
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {merchantDetailTab === 'verticals' && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-xs font-bold text-slate-900">
                    Assigned Business Verticals
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Select which Active Business Verticals this merchant is authorized to operate.
                    Previously assigned inactive verticals remain visible with a warning indicator.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {verticals.map((v) => {
                    const assigned = merchant.verticalIds.includes(v.id);
                    const disabledOption = !assigned && v.status === 'Inactive';
                    return (
                      <button
                        key={v.id}
                        type="button"
                        disabled={disabledOption}
                        onClick={() => {
                          const nextIds = assigned
                            ? merchant.verticalIds.filter((id) => id !== v.id)
                            : [...merchant.verticalIds, v.id];
                          const res = updateMerchantVerticals(merchant.id, nextIds);
                          if (!res.ok) {
                            showToast(res.error || 'Cannot update verticals.');
                          } else {
                            showToast(`Updated verticals for "${merchant.merchantName}"`);
                          }
                        }}
                        className={`p-3.5 rounded-xl border text-left flex items-start gap-2.5 transition-colors ${
                          disabledOption
                            ? 'border-slate-200 bg-slate-50 opacity-50 cursor-not-allowed'
                            : assigned
                            ? 'border-orange-500 bg-orange-50/70 cursor-pointer'
                            : 'border-slate-200 bg-white hover:bg-slate-50 cursor-pointer'
                        }`}
                      >
                        {assigned ? (
                          <CheckSquare className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-900">{v.name.en}</span>
                            <span className="font-mono text-[10px] text-slate-500">{v.code}</span>
                            {v.status === 'Inactive' && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">
                                Inactive
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                            {v.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {merchantDetailTab === 'shop_categories' && (
              <div className="space-y-4">
                <p className="text-xs text-slate-500">
                  Shop Categories assigned per Shop (constrained to each Shop’s Business Vertical).
                </p>
                {merchantShops.map((s) => {
                  const vert = getVerticalById(s.verticalId);
                  return (
                    <div key={s.id} className="rounded-xl border border-slate-200 p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-xs font-bold text-slate-900">{s.name.en}</span>
                          <span className="ml-2 text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                            {vert?.name.en}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => openEditShop(s)}
                          className="text-xs font-semibold text-orange-600 hover:text-orange-700 cursor-pointer"
                        >
                          Edit Shop Categories
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {s.shopCategoryIds.map((cid) => {
                          const cat = shopCategories.find((c) => c.id === cid);
                          return (
                            <span
                              key={cid}
                              className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                                cat?.status === 'Inactive'
                                  ? 'bg-amber-50 border border-amber-200 text-amber-800'
                                  : 'bg-orange-50 text-orange-800'
                              }`}
                            >
                              {cat?.name.en ?? cid}
                              {cat?.status === 'Inactive' ? ' (Inactive)' : ''}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {merchantDetailTab === 'branches' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-500">
                    All physical branches linked to {merchant.merchantName}'s shops.
                  </p>
                  {merchantShops[0] && (
                    <button
                      type="button"
                      onClick={() => openCreateBranch(merchantShops[0].id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Branch</span>
                    </button>
                  )}
                </div>
                {merchantBranches.length === 0 ? (
                  <PlatformEmptyState
                    title="No Branches added yet"
                    description="Add a branch under one of this merchant's shops."
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 text-slate-500">
                        <tr>
                          <th className="py-2 pr-3 font-semibold">Branch</th>
                          <th className="py-2 pr-3 font-semibold">Shop</th>
                          <th className="py-2 pr-3 font-semibold">Location</th>
                          <th className="py-2 pr-3 font-semibold">Hours</th>
                          <th className="py-2 pr-3 font-semibold">Status</th>
                          <th className="py-2 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {merchantBranches.map((b) => {
                          const parentShop = shops.find((s) => s.id === b.shopId);
                          return (
                            <tr key={b.id}>
                              <td className="py-2.5 pr-3 font-semibold text-slate-900">
                                {b.branchName}
                              </td>
                              <td className="py-2.5 pr-3 text-slate-700">
                                {parentShop?.name.en ?? b.shopId}
                              </td>
                              <td className="py-2.5 pr-3 text-slate-600">
                                {b.address} ({b.city})
                              </td>
                              <td className="py-2.5 pr-3 text-slate-600">{b.businessHours}</td>
                              <td className="py-2.5 pr-3">
                                <Phase1StatusBadge status={b.status} />
                              </td>
                              <td className="py-2.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => openEditBranch(b)}
                                  className="text-orange-600 font-semibold hover:underline cursor-pointer"
                                >
                                  Edit
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {merchantDetailTab === 'contact' && contactDraft && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const res = saveMerchantBasic(contactDraft);
                  if (!res.ok) showToast(res.error || 'Could not update contact info.');
                  else showToast(`Saved contact details for "${contactDraft.merchantName}"`);
                }}
                className="max-w-2xl space-y-4 text-xs"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Merchant Name *
                    </label>
                    <input
                      type="text"
                      value={contactDraft.merchantName}
                      onChange={(e) =>
                        setContactDraft((p) => (p ? { ...p, merchantName: e.target.value } : p))
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Legal Business Name *
                    </label>
                    <input
                      type="text"
                      value={contactDraft.businessName}
                      onChange={(e) =>
                        setContactDraft((p) => (p ? { ...p, businessName: e.target.value } : p))
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Contact Person
                    </label>
                    <input
                      type="text"
                      value={contactDraft.contactPerson}
                      onChange={(e) =>
                        setContactDraft((p) => (p ? { ...p, contactPerson: e.target.value } : p))
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Phone</label>
                    <input
                      type="text"
                      value={contactDraft.phone}
                      onChange={(e) =>
                        setContactDraft((p) => (p ? { ...p, phone: e.target.value } : p))
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Email</label>
                    <input
                      type="email"
                      value={contactDraft.email}
                      onChange={(e) =>
                        setContactDraft((p) => (p ? { ...p, email: e.target.value } : p))
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Registration Number
                    </label>
                    <input
                      type="text"
                      value={contactDraft.registrationNumber}
                      onChange={(e) =>
                        setContactDraft((p) =>
                          p ? { ...p, registrationNumber: e.target.value } : p
                        )
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Business Address & City
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={contactDraft.address}
                        onChange={(e) =>
                          setContactDraft((p) => (p ? { ...p, address: e.target.value } : p))
                        }
                        className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-lg"
                      />
                      <input
                        type="text"
                        value={contactDraft.city}
                        onChange={(e) =>
                          setContactDraft((p) => (p ? { ...p, city: e.target.value } : p))
                        }
                        className="px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Save Contact Information
                </button>
              </form>
            )}

            {merchantDetailTab === 'documents' && (
              <div className="space-y-2.5">
                {merchant.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="rounded-lg border border-slate-200 p-3.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <FileText className="w-4 h-4 text-orange-500 shrink-0" />
                      <div>
                        <p className="font-semibold text-slate-900">{doc.title}</p>
                        <p className="text-[11px] text-slate-500">
                          {doc.docType} · Uploaded {doc.uploadedAt}
                        </p>
                      </div>
                    </div>
                    <Phase1StatusBadge status={doc.status} />
                  </div>
                ))}
              </div>
            )}

            {merchantDetailTab === 'activity' && (
              <div className="space-y-2.5">
                {merchant.activityHistory.map((act) => (
                  <div
                    key={act.id}
                    className="rounded-lg border border-slate-200 px-3.5 py-2.5 flex items-start gap-2.5 text-xs"
                  >
                    <History className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-medium text-slate-900">{act.action}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {act.actor} · {act.timestamp}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW 19: SHOP DETAILS
  // ==========================================
  if (subView.type === 'shop_details') {
    const shop = shops.find((s) => s.id === subView.shopId);
    if (!shop) {
      setSubView({ type: 'shop_list' });
      return null;
    }
    const merchant = merchants.find((m) => m.id === shop.merchantId);
    const vert = getVerticalById(shop.verticalId);
    const shopBranches = branches.filter((b) => b.shopId === shop.id);
    const shopMockProducts = mockProducts.filter((p) => p.shopId === shop.id);

    return (
      <div className="space-y-5">
        <Phase1PageHeader
          title={`${shop.name.en} (${shop.id})`}
          subtitle={`Merchant: ${merchant?.merchantName ?? shop.merchantId} · Vertical: ${vert?.name.en ?? shop.verticalId}`}
          backLabel="Back to Shop List"
          onBack={() => setSubView({ type: 'shop_list' })}
          actions={
            <>
              <button
                type="button"
                onClick={() => openCreateBranch(shop.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Branch</span>
              </button>
              <button
                type="button"
                onClick={() => openEditShop(shop)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Shop</span>
              </button>
            </>
          }
        />

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="h-36 bg-slate-100 relative">
            <SafeImage src={shop.coverImage} alt={shop.name.en} />
          </div>
          <div className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-16 h-16 rounded-xl overflow-hidden border-2 border-white shadow bg-white shrink-0">
                  <SafeImage src={shop.logo} alt={shop.name.en} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display font-bold text-slate-900 text-base">
                      {shop.name.en}
                    </h2>
                    <Phase1StatusBadge status={shop.verificationStatus} />
                    <Phase1StatusBadge status={shop.status} />
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    KH: {shop.name.km || '—'} · CN: {shop.name.zh || '—'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShopVerification(
                      shop.id,
                      shop.verificationStatus === 'Approved' ? 'Pending' : 'Approved'
                    );
                    showToast(`Updated verification for "${shop.name.en}"`);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  {shop.verificationStatus === 'Approved' ? 'Mark Pending' : 'Approve Shop'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    toggleShopStatus(shop.id);
                    showToast(
                      `Shop "${shop.name.en}" ${shop.status === 'Active' ? 'disabled' : 'enabled'}`
                    );
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  {shop.status === 'Active' ? 'Disable Shop' : 'Enable Shop'}
                </button>
              </div>
            </div>

            <p className="text-xs text-slate-600">{shop.description}</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100 text-xs">
              <div className="space-y-2">
                <p className="font-bold text-slate-900">
                  Assigned Business Vertical & Shop Categories
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <span
                    className={`px-2.5 py-1 rounded-lg font-semibold ${
                      vert?.status === 'Inactive'
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : 'bg-slate-900 text-white'
                    }`}
                  >
                    Vertical: {vert?.name.en ?? shop.verticalId}
                    {vert?.status === 'Inactive' ? ' (Inactive)' : ''}
                  </span>
                  {shop.shopCategoryIds.map((cid) => {
                    const cat = shopCategories.find((c) => c.id === cid);
                    return (
                      <span
                        key={cid}
                        className={`px-2.5 py-1 rounded-lg font-medium ${
                          cat?.status === 'Inactive'
                            ? 'bg-amber-50 border border-amber-200 text-amber-800'
                            : 'bg-orange-50 text-orange-800'
                        }`}
                      >
                        {cat?.name.en ?? cid}
                        {cat?.status === 'Inactive' ? ' (Inactive)' : ''}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="font-bold text-slate-900">Location & Operating Hours</p>
                <p className="text-slate-600 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                  <span>
                    {shop.address}, {shop.district}, {shop.city}, {shop.country} ({shop.lat},{' '}
                    {shop.lng})
                  </span>
                </p>
                <p className="text-slate-600 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                  <span>
                    {shop.phone} · {shop.email}
                  </span>
                </p>
                <p className="text-slate-600">
                  Hours: <strong className="text-slate-900">{shop.businessHours}</strong> (
                  {shop.openingDays.join(', ')})
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-slate-900 text-sm">
                Branches ({shopBranches.length})
              </h3>
              <button
                type="button"
                onClick={() => openCreateBranch(shop.id)}
                className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
              >
                + Add Branch
              </button>
            </div>
            {shopBranches.length === 0 ? (
              <p className="text-xs text-slate-400">No branches configured for this shop.</p>
            ) : (
              <div className="space-y-2">
                {shopBranches.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-lg border border-slate-200 p-3 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{b.branchName}</p>
                      <p className="text-[11px] text-slate-500">
                        {b.address} · {b.businessHours}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phase1StatusBadge status={b.status} />
                      <button
                        type="button"
                        onClick={() => openEditBranch(b)}
                        className="text-orange-600 font-semibold cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-display font-bold text-slate-900 text-sm">
              Linked Mock Offerings ({shopMockProducts.length})
            </h3>
            {shopMockProducts.length === 0 ? (
              <p className="text-xs text-slate-400">
                No sample products linked yet in this prototype session.
              </p>
            ) : (
              <div className="space-y-2">
                {shopMockProducts.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-lg border border-slate-200 p-3 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{p.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {p.id} · ${p.priceUsd.toFixed(2)}
                      </p>
                    </div>
                    <Phase1StatusBadge status={p.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW 20: CREATE / EDIT SHOP
  // ==========================================
  if (subView.type === 'shop_form' && shopForm) {
    const selectedMerchant = merchants.find((m) => m.id === shopForm.merchantId);
    const merchantVerticalIds = selectedMerchant?.verticalIds ?? [];
    const verticalShopCategories = shopCategories.filter(
      (c) => c.verticalId === shopForm.verticalId
    );
    const q = shopCategorySearch.trim().toLowerCase();
    const filteredVertCategories = verticalShopCategories.filter(
      (c) =>
        !q ||
        c.name.en.toLowerCase().includes(q) ||
        c.name.km.toLowerCase().includes(q) ||
        c.name.zh.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q)
    );

    const parentMap = new Map<string, string>();
    verticalShopCategories
      .filter((c) => !c.parentId)
      .forEach((p) => parentMap.set(p.id, p.name.en));

    return (
      <div className="space-y-5">
        <Phase1PageHeader
          title={shopForm.id ? `Edit Shop — ${shopForm.name.en || shopForm.id}` : 'Create Shop'}
          subtitle="Assign Shop to a Merchant’s active Business Vertical and select valid vertical-scoped Shop Categories."
          backLabel="Back to Shop List"
          onBack={() => navigateWithDirtyCheck({ type: 'shop_list' })}
        />

        <form
          onSubmit={handleSaveShop}
          className="bg-white rounded-xl border border-slate-200 overflow-hidden"
        >
          <div className="p-5 sm:p-6 space-y-6">
            {shopFormError && (
              <div
                role="alert"
                className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-rose-800"
              >
                {shopFormError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Merchant *
                </label>
                <select
                  value={shopForm.merchantId}
                  onChange={(e) => {
                    const nextMrcId = e.target.value;
                    const mrc = merchants.find((m) => m.id === nextMrcId);
                    const nextVert =
                      mrc?.verticalIds.find((vid) => getVerticalById(vid)?.status === 'Active') ??
                      mrc?.verticalIds[0] ??
                      '';
                    setShopForm((prev) =>
                      prev
                        ? {
                            ...prev,
                            merchantId: nextMrcId,
                            verticalId: nextVert,
                            shopCategoryIds: [],
                          }
                        : prev
                    );
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-900"
                >
                  {merchants.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.merchantName} ({m.id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Business Vertical * (Constrained to Merchant's Assigned Verticals)
                </label>
                <select
                  value={shopForm.verticalId}
                  onChange={(e) =>
                    setShopForm((prev) =>
                      prev
                        ? { ...prev, verticalId: e.target.value, shopCategoryIds: [] }
                        : prev
                    )
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-900"
                >
                  {merchantVerticalIds.map((vid) => {
                    const v = getVerticalById(vid);
                    const isExistingOnShop =
                      shopForm.id &&
                      shops.find((s) => s.id === shopForm.id)?.verticalId === vid;
                    const disabled = v?.status === 'Inactive' && !isExistingOnShop;
                    return (
                      <option key={vid} value={vid} disabled={disabled}>
                        {v?.name.en ?? vid} ({v?.code ?? vid})
                        {v?.status === 'Inactive' ? ' [Inactive]' : ''}
                      </option>
                    );
                  })}
                </select>
                {getVerticalById(shopForm.verticalId)?.status === 'Inactive' && (
                  <p className="text-[11px] text-amber-700 mt-1 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    <span>This shop’s assigned vertical is currently Inactive.</span>
                  </p>
                )}
              </div>
            </div>

            <MultilingualNameFields
              label="Shop Name"
              value={shopForm.name}
              onChange={(name) => setShopForm((prev) => (prev ? { ...prev, name } : prev))}
              enPlaceholder="e.g., ABC Restaurant"
            />

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Shop Description
              </label>
              <textarea
                rows={2}
                value={shopForm.description}
                onChange={(e) =>
                  setShopForm((prev) => (prev ? { ...prev, description: e.target.value } : prev))
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>

            {/* Searchable Multi-Select Shop Categories */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-xs font-bold text-slate-900">
                    Shop Categories ({shopForm.shopCategoryIds.length} selected) *
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Only Shop Categories belonging to{' '}
                    <strong>{getVerticalById(shopForm.verticalId)?.name.en}</strong> are selectable.
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={shopCategorySearch}
                    onChange={(e) => setShopCategorySearch(e.target.value)}
                    placeholder="Search subcategories..."
                    className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
                {filteredVertCategories.map((cat) => {
                  const selected = shopForm.shopCategoryIds.includes(cat.id);
                  const blockedInactive = !selected && cat.status === 'Inactive';
                  const parentLabel = cat.parentId ? parentMap.get(cat.parentId) : null;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      disabled={blockedInactive}
                      onClick={() =>
                        setShopForm((prev) =>
                          prev
                            ? {
                                ...prev,
                                shopCategoryIds: selected
                                  ? prev.shopCategoryIds.filter((id) => id !== cat.id)
                                  : [...prev.shopCategoryIds, cat.id],
                              }
                            : prev
                        )
                      }
                      className={`px-3 py-2 rounded-lg border text-left text-xs flex items-start gap-2 ${
                        blockedInactive
                          ? 'border-slate-200 bg-slate-100 opacity-50 cursor-not-allowed'
                          : selected
                          ? 'border-orange-500 bg-orange-50 text-orange-900 font-semibold cursor-pointer'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer'
                      }`}
                    >
                      {selected ? (
                        <CheckSquare className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate">{cat.name.en}</p>
                        <p className="text-[10px] text-slate-400 truncate">
                          {parentLabel ? `${parentLabel} › ` : 'Top-Level · '}
                          {cat.status === 'Inactive' ? 'Inactive' : cat.code}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
              <Phase1ImageSelector
                label="Shop Logo"
                value={shopForm.logo}
                onChange={(logo) => setShopForm((prev) => (prev ? { ...prev, logo } : prev))}
              />
              <Phase1ImageSelector
                label="Shop Cover Image"
                value={shopForm.coverImage}
                onChange={(coverImage) =>
                  setShopForm((prev) => (prev ? { ...prev, coverImage } : prev))
                }
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                <input
                  type="text"
                  value={shopForm.phone}
                  onChange={(e) =>
                    setShopForm((p) => (p ? { ...p, phone: e.target.value } : p))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={shopForm.email}
                  onChange={(e) =>
                    setShopForm((p) => (p ? { ...p, email: e.target.value } : p))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Business Registration Info
                </label>
                <input
                  type="text"
                  value={shopForm.businessRegInfo}
                  onChange={(e) =>
                    setShopForm((p) => (p ? { ...p, businessRegInfo: e.target.value } : p))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Country</label>
                <input
                  type="text"
                  value={shopForm.country}
                  onChange={(e) =>
                    setShopForm((p) => (p ? { ...p, country: e.target.value } : p))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                <input
                  type="text"
                  value={shopForm.city}
                  onChange={(e) =>
                    setShopForm((p) => (p ? { ...p, city: e.target.value } : p))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">District</label>
                <input
                  type="text"
                  value={shopForm.district}
                  onChange={(e) =>
                    setShopForm((p) => (p ? { ...p, district: e.target.value } : p))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Address
                </label>
                <input
                  type="text"
                  value={shopForm.address}
                  onChange={(e) =>
                    setShopForm((p) => (p ? { ...p, address: e.target.value } : p))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Latitude</label>
                <input
                  type="text"
                  value={shopForm.lat}
                  onChange={(e) => setShopForm((p) => (p ? { ...p, lat: e.target.value } : p))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Longitude
                </label>
                <input
                  type="text"
                  value={shopForm.lng}
                  onChange={(e) => setShopForm((p) => (p ? { ...p, lng: e.target.value } : p))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Business Hours
                </label>
                <input
                  type="text"
                  value={shopForm.businessHours}
                  onChange={(e) =>
                    setShopForm((p) => (p ? { ...p, businessHours: e.target.value } : p))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Shop Status
                </label>
                <select
                  value={shopForm.status}
                  onChange={(e) =>
                    setShopForm((p) =>
                      p ? { ...p, status: e.target.value as Phase1Status } : p
                    )
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Opening Days
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {WEEK_DAYS.map((d) => {
                    const active = shopForm.openingDays.includes(d);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() =>
                          setShopForm((p) =>
                            p
                              ? {
                                  ...p,
                                  openingDays: active
                                    ? p.openingDays.filter((x) => x !== d)
                                    : [...p.openingDays, d],
                                }
                              : p
                          )
                        }
                        className={`px-2.5 py-1 rounded-md border text-xs font-medium cursor-pointer ${
                          active
                            ? 'border-orange-500 bg-orange-50 text-orange-800 font-semibold'
                            : 'border-slate-200 bg-white text-slate-500'
                        }`}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Verification Status
                </label>
                <select
                  value={shopForm.verificationStatus}
                  onChange={(e) =>
                    setShopForm((p) =>
                      p
                        ? {
                            ...p,
                            verificationStatus: e.target.value as Phase1VerificationStatus,
                          }
                        : p
                    )
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                >
                  <option value="Approved">Approved</option>
                  <option value="Pending">Pending</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
            </div>
          </div>

          <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => navigateWithDirtyCheck({ type: 'shop_list' })}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
            >
              {shopForm.id ? 'Save Shop Changes' : 'Create Shop'}
            </button>
          </div>
        </form>

        <PlatformConfirmDialog
          open={Boolean(discardTarget)}
          title="Discard Unsaved Shop Changes?"
          description="Leave without saving changes to this Shop?"
          confirmLabel="Discard"
          tone="danger"
          onCancel={() => setDiscardTarget(null)}
          onConfirm={() => {
            if (discardTarget) setSubView(discardTarget);
            setDiscardTarget(null);
          }}
        />
      </div>
    );
  }

  // ==========================================
  // VIEW 22: CREATE / EDIT BRANCH
  // ==========================================
  if (subView.type === 'branch_form' && branchForm) {
    return (
      <div className="space-y-5">
        <Phase1PageHeader
          title={
            branchForm.id ? `Edit Branch — ${branchForm.branchName}` : 'Create Branch'
          }
          subtitle="Configure physical branch location, hours, phone, and status under a Parent Shop."
          backLabel="Back to Branch List"
          onBack={() => navigateWithDirtyCheck({ type: 'branch_list' })}
        />

        <form
          onSubmit={handleSaveBranch}
          className="bg-white rounded-xl border border-slate-200 overflow-hidden"
        >
          <div className="p-5 sm:p-6 space-y-5">
            {branchFormError && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-rose-800">
                {branchFormError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Parent Shop *
                </label>
                <select
                  value={branchForm.shopId}
                  onChange={(e) =>
                    setBranchForm((p) => (p ? { ...p, shopId: e.target.value } : p))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                >
                  {shops.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name.en} ({getVerticalById(s.verticalId)?.name.en})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Branch Name *
                </label>
                <input
                  type="text"
                  value={branchForm.branchName}
                  onChange={(e) =>
                    setBranchForm((p) => (p ? { ...p, branchName: e.target.value } : p))
                  }
                  placeholder="e.g., Phnom Penh Branch, BKK1 Flagship"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                <input
                  type="text"
                  value={branchForm.city}
                  onChange={(e) => setBranchForm((p) => (p ? { ...p, city: e.target.value } : p))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  District
                </label>
                <input
                  type="text"
                  value={branchForm.district}
                  onChange={(e) =>
                    setBranchForm((p) => (p ? { ...p, district: e.target.value } : p))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                <input
                  type="text"
                  value={branchForm.phone}
                  onChange={(e) =>
                    setBranchForm((p) => (p ? { ...p, phone: e.target.value } : p))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Branch Address
              </label>
              <input
                type="text"
                value={branchForm.address}
                onChange={(e) =>
                  setBranchForm((p) => (p ? { ...p, address: e.target.value } : p))
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Latitude</label>
                <input
                  type="text"
                  value={branchForm.lat}
                  onChange={(e) => setBranchForm((p) => (p ? { ...p, lat: e.target.value } : p))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Longitude
                </label>
                <input
                  type="text"
                  value={branchForm.lng}
                  onChange={(e) => setBranchForm((p) => (p ? { ...p, lng: e.target.value } : p))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Business Hours
                </label>
                <input
                  type="text"
                  value={branchForm.businessHours}
                  onChange={(e) =>
                    setBranchForm((p) => (p ? { ...p, businessHours: e.target.value } : p))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={branchForm.status}
                  onChange={(e) =>
                    setBranchForm((p) =>
                      p ? { ...p, status: e.target.value as Phase1Status } : p
                    )
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>
          </div>

          <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => navigateWithDirtyCheck({ type: 'branch_list' })}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
            >
              {branchForm.id ? 'Save Branch Changes' : 'Create Branch'}
            </button>
          </div>
        </form>

        <PlatformConfirmDialog
          open={Boolean(discardTarget)}
          title="Discard Unsaved Branch Changes?"
          description="Leave without saving changes to this Branch?"
          confirmLabel="Discard"
          tone="danger"
          onCancel={() => setDiscardTarget(null)}
          onConfirm={() => {
            if (discardTarget) setSubView(discardTarget);
            setDiscardTarget(null);
          }}
        />
      </div>
    );
  }

  // ==========================================
  // VIEW 18: SHOP LIST
  // ==========================================
  if (subView.type === 'shop_list') {
    return (
      <div className="space-y-5">
        <Phase1PageHeader
          title="Merchant & Shop Configuration"
          subtitle="Manage Merchant accounts, Business Vertical authorizations, Shop profiles, Shop Categories, and physical Branches."
          actions={
            <button
              type="button"
              onClick={() => openCreateShop()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Shop</span>
            </button>
          }
        />

        {workspaceTabsHeader}

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={shpSearch}
              onChange={(e) => setShpSearch(e.target.value)}
              placeholder="Search shop name, ID, or district..."
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={shpMerchantFilter}
              onChange={(e) => setShpMerchantFilter(e.target.value)}
              aria-label="Filter shops by merchant"
              className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option value="ALL">All Merchants</option>
              {merchants.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.merchantName}
                </option>
              ))}
            </select>
            <select
              value={shpVertFilter}
              onChange={(e) => setShpVertFilter(e.target.value)}
              aria-label="Filter shops by vertical"
              className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option value="ALL">All Verticals</option>
              {verticals.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name.en}
                </option>
              ))}
            </select>
            <select
              value={shpStatusFilter}
              onChange={(e) => setShpStatusFilter(e.target.value as 'All' | Phase1Status)}
              aria-label="Filter shops by status"
              className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        {filteredShops.length === 0 ? (
          <PlatformEmptyState
            title="No Shops match your filters"
            description="Adjust filters or create a new Shop."
          />
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Shop</th>
                    <th className="py-3 px-4 font-semibold">Merchant</th>
                    <th className="py-3 px-4 font-semibold">Vertical</th>
                    <th className="py-3 px-4 font-semibold">Shop Categories</th>
                    <th className="py-3 px-4 font-semibold">Branches</th>
                    <th className="py-3 px-4 font-semibold">Verification</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredShops.map((s) => {
                    const mrc = merchants.find((m) => m.id === s.merchantId);
                    const vert = getVerticalById(s.verticalId);
                    return (
                      <tr key={s.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                              <SafeImage src={s.logo} alt={s.name.en} />
                            </div>
                            <div>
                              <button
                                type="button"
                                onClick={() => setSubView({ type: 'shop_details', shopId: s.id })}
                                className="font-semibold text-slate-900 hover:text-orange-600 text-left cursor-pointer"
                              >
                                {s.name.en}
                              </button>
                              <p className="text-[11px] text-slate-400 font-mono">
                                {s.id} · {s.district}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-700 font-medium">
                          {mrc?.merchantName ?? s.merchantId}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                              vert?.status === 'Inactive'
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {vert?.name.en ?? s.verticalId}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap gap-1 max-w-[220px]">
                            {s.shopCategoryIds.slice(0, 2).map((cid) => {
                              const cat = shopCategories.find((c) => c.id === cid);
                              return (
                                <span
                                  key={cid}
                                  className="px-2 py-0.5 rounded bg-orange-50 text-orange-800 text-[11px]"
                                >
                                  {cat?.name.en ?? cid}
                                </span>
                              );
                            })}
                            {s.shopCategoryIds.length > 2 && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px]">
                                +{s.shopCategoryIds.length - 2}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 tabular-nums font-medium text-slate-700">
                          {getShopBranchCount(s.id)}
                        </td>
                        <td className="py-3 px-4">
                          <Phase1StatusBadge status={s.verificationStatus} />
                        </td>
                        <td className="py-3 px-4">
                          <Phase1StatusBadge status={s.status} />
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setSubView({ type: 'shop_details', shopId: s.id })}
                              title="View Shop Details"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-orange-600 hover:bg-orange-50 cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditShop(s)}
                              title="Edit Shop"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-orange-600 hover:bg-orange-50 cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                toggleShopStatus(s.id);
                                showToast(
                                  `Shop "${s.name.en}" ${s.status === 'Active' ? 'disabled' : 'enabled'}`
                                );
                              }}
                              title={s.status === 'Active' ? 'Disable' : 'Enable'}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                            >
                              <Power className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // VIEW 21: BRANCH LIST
  // ==========================================
  if (subView.type === 'branch_list') {
    return (
      <div className="space-y-5">
        <Phase1PageHeader
          title="Merchant & Shop Configuration"
          subtitle="Manage Merchant accounts, Business Vertical authorizations, Shop profiles, Shop Categories, and physical Branches."
          actions={
            <button
              type="button"
              onClick={() => openCreateBranch()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Branch</span>
            </button>
          }
        />

        {workspaceTabsHeader}

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={brnSearch}
              onChange={(e) => setBrnSearch(e.target.value)}
              placeholder="Search branch name, ID, city, or address..."
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={brnShopFilter}
              onChange={(e) => setBrnShopFilter(e.target.value)}
              aria-label="Filter branches by shop"
              className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option value="ALL">All Shops</option>
              {shops.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name.en}
                </option>
              ))}
            </select>
            <select
              value={brnStatusFilter}
              onChange={(e) => setBrnStatusFilter(e.target.value as 'All' | Phase1Status)}
              aria-label="Filter branches by status"
              className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        {filteredBranches.length === 0 ? (
          <PlatformEmptyState
            title="No Branches match your filters"
            description="Adjust filters or add a new Branch."
          />
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Branch ID</th>
                    <th className="py-3 px-4 font-semibold">Branch Name</th>
                    <th className="py-3 px-4 font-semibold">Parent Shop</th>
                    <th className="py-3 px-4 font-semibold">City / District</th>
                    <th className="py-3 px-4 font-semibold">Address</th>
                    <th className="py-3 px-4 font-semibold">Hours</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBranches.map((b) => {
                    const parentShop = shops.find((s) => s.id === b.shopId);
                    return (
                      <tr key={b.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-600">{b.id}</td>
                        <td className="py-3 px-4 font-semibold text-slate-900">{b.branchName}</td>
                        <td className="py-3 px-4 text-slate-700">
                          {parentShop?.name.en ?? b.shopId}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {b.city} · {b.district}
                        </td>
                        <td className="py-3 px-4 text-slate-600 max-w-[200px] truncate">
                          {b.address}
                        </td>
                        <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                          {b.businessHours}
                        </td>
                        <td className="py-3 px-4">
                          <Phase1StatusBadge status={b.status} />
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openEditBranch(b)}
                              title="Edit Branch"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-orange-600 hover:bg-orange-50 cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                toggleBranchStatus(b.id);
                                showToast(
                                  `Branch "${b.branchName}" ${b.status === 'Active' ? 'disabled' : 'enabled'}`
                                );
                              }}
                              title={b.status === 'Active' ? 'Disable' : 'Enable'}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                            >
                              <Power className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteBranchTarget(b)}
                              title="Delete Branch"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <PlatformConfirmDialog
          open={Boolean(deleteBranchTarget)}
          title={`Delete Branch "${deleteBranchTarget?.branchName}"?`}
          description="This physical branch will be removed from the parent shop."
          confirmLabel="Delete Branch"
          tone="danger"
          onCancel={() => setDeleteBranchTarget(null)}
          onConfirm={() => {
            if (!deleteBranchTarget) return;
            deleteBranch(deleteBranchTarget.id);
            showToast(`Deleted Branch "${deleteBranchTarget.branchName}"`);
            setDeleteBranchTarget(null);
          }}
        />
      </div>
    );
  }

  // ==========================================
  // VIEW 16: MERCHANT LIST (DEFAULT)
  // ==========================================
  return (
    <div className="space-y-5">
      <Phase1PageHeader
        title="Merchant & Shop Configuration"
        subtitle="Manage Merchant accounts, Business Vertical authorizations, Shop profiles, Shop Categories, and physical Branches."
        actions={
          <button
            type="button"
            onClick={() => openCreateShop()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Shop</span>
          </button>
        }
      />

      {workspaceTabsHeader}

      {/* Merchant Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={mrcSearch}
            onChange={(e) => setMrcSearch(e.target.value)}
            placeholder="Search merchant name, ID, contact person, or email..."
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={mrcVertFilter}
            onChange={(e) => setMrcVertFilter(e.target.value)}
            aria-label="Filter merchants by vertical"
            className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
          >
            <option value="ALL">All Verticals</option>
            {verticals.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name.en}
              </option>
            ))}
          </select>
          <select
            value={mrcVerifyFilter}
            onChange={(e) =>
              setMrcVerifyFilter(e.target.value as 'All' | Phase1VerificationStatus)
            }
            aria-label="Filter merchants by verification"
            className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
          >
            <option value="All">All Verification</option>
            <option value="Approved">Approved</option>
            <option value="Pending">Pending</option>
            <option value="Rejected">Rejected</option>
          </select>
          <select
            value={mrcStatusFilter}
            onChange={(e) => setMrcStatusFilter(e.target.value as 'All' | Phase1Status)}
            aria-label="Filter merchants by account status"
            className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
          >
            <option value="All">All Account Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </div>

      {filteredMerchants.length === 0 ? (
        <PlatformEmptyState
          title="No Merchants match your filters"
          description="Try clearing search or filter criteria."
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-semibold">Merchant ID</th>
                  <th className="py-3 px-4 font-semibold">Merchant / Business</th>
                  <th className="py-3 px-4 font-semibold">Contact</th>
                  <th className="py-3 px-4 font-semibold">Business Verticals</th>
                  <th className="py-3 px-4 font-semibold">Shops / Branches</th>
                  <th className="py-3 px-4 font-semibold">Registered</th>
                  <th className="py-3 px-4 font-semibold">Verification</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMerchants.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-[11px] font-semibold text-slate-700">
                      {m.id}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => openMerchantDetails(m)}
                        className="font-semibold text-slate-900 hover:text-orange-600 text-left cursor-pointer"
                      >
                        {m.merchantName}
                      </button>
                      <p className="text-[11px] text-slate-400">{m.businessName}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-800">{m.contactPerson}</p>
                      <p className="text-[11px] text-slate-400">{m.phone}</p>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {m.verticalIds.map((vid) => {
                          const v = getVerticalById(vid);
                          return (
                            <span
                              key={vid}
                              className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                                v?.status === 'Inactive'
                                  ? 'bg-amber-50 text-amber-800'
                                  : 'bg-orange-50 text-orange-700'
                              }`}
                            >
                              {v?.name.en ?? vid}
                            </span>
                          );
                        })}
                      </div>
                    </td>
                    <td className="py-3 px-4 tabular-nums text-slate-700 font-medium">
                      {getMerchantShopCount(m.id)} / {getMerchantBranchCount(m.id)}
                    </td>
                    <td className="py-3 px-4 tabular-nums text-slate-500 whitespace-nowrap">
                      {m.registrationDate}
                    </td>
                    <td className="py-3 px-4">
                      <Phase1StatusBadge status={m.verificationStatus} />
                    </td>
                    <td className="py-3 px-4">
                      <Phase1StatusBadge status={m.accountStatus} />
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openMerchantDetails(m)}
                          title="View Merchant Details"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-orange-600 hover:bg-orange-50 cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            toggleMerchantAccountStatus(m.id);
                            showToast(
                              `Merchant "${m.merchantName}" ${m.accountStatus === 'Active' ? 'disabled' : 'enabled'}`
                            );
                          }}
                          title={m.accountStatus === 'Active' ? 'Disable Account' : 'Enable Account'}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                        >
                          <Power className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
