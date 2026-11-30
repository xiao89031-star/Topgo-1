import React, { useState } from 'react';
import { Plus, RotateCcw, Search, Store } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Language } from '../../types/topgo';
import { StatusLabel } from '../shared/TopGoBrand';

export const PlatformCoreModules: React.FC<{
  section: string;
}> = ({ section }) => {
  const {
    state,
    setMerchantStatus,
    setActiveSystem,
    setActiveMerchantId,
    toggleUserAccountStatus,
    toggleGroupDealStatus,
    updateBookingStatus,
    savePromotion,
    togglePromotionStatus,
    saveCampaign,
    toggleCampaignStatus,
    markSettlementPaid,
    updateRefundStatus,
    updatePlatformSettings,
    addAdminAccount,
    toggleAdminAccountStatus,
    resetDemoData,
    showToast,
  } = useTopGo();

  const [search, setSearch] = useState('');
  const [merchantFilter, setMerchantFilter] = useState<'all' | 'active' | 'pending' | 'suspended'>('all');

  // Quick Add Promotion state
  const [promoName, setPromoName] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [promoValue, setPromoValue] = useState(10);

  // Quick Add Campaign state
  const [cmpName, setCmpName] = useState('');
  const [cmpBudget, setCmpBudget] = useState(1500);

  // Quick Add Admin state
  const [admName, setAdmName] = useState('');
  const [admEmail, setAdmEmail] = useState('');
  const [admRole, setAdmRole] = useState('role_ops');

  // Commission draft
  const [commissionRate, setCommissionRate] = useState(
    state.platformSettings.commissionRatePercent
  );

  // ===================== MERCHANTS =====================
  if (section === 'merchants') {
    const filtered = state.merchants.filter((m) => {
      if (merchantFilter !== 'all' && m.status !== merchantFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          m.name.toLowerCase().includes(q) ||
          m.city.toLowerCase().includes(q) ||
          m.district.toLowerCase().includes(q)
        );
      }
      return true;
    });

    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">Merchants</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Approve pending merchants, inspect categories, or jump directly into a store's Merchant CMS
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search merchant name, district, or city..."
              aria-label="Search merchants"
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>
          <select
            aria-label="Filter merchants by status"
            value={merchantFilter}
            onChange={(e) =>
              setMerchantFilter(
                e.target.value as 'all' | 'active' | 'pending' | 'suspended'
              )
            }
            className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="pending">Pending Approval</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Merchant</th>
                  <th className="px-4 py-3 font-semibold">Main Category & Subs</th>
                  <th className="px-4 py-3 font-semibold">Location</th>
                  <th className="px-4 py-3 font-semibold text-right">Rating</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((m) => {
                  const cat = state.categories.find((c) => c.id === m.mainCategoryId);
                  const subs = state.subcategories
                    .filter((s) => m.subcategoryIds.includes(s.id))
                    .map((s) => s.name.en);
                  return (
                    <tr key={m.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{m.name}</p>
                        <p className="text-slate-400 font-mono">{m.id}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800">{cat?.name.en}</p>
                        <p className="text-slate-500 truncate max-w-[200px]">
                          {subs.length > 0 ? subs.join(' · ') : 'No subcategories yet'}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {m.district}, {m.city}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        {m.rating.toFixed(1)}★ ({m.reviewCount})
                      </td>
                      <td className="px-4 py-3">
                        <StatusLabel status={m.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveMerchantId(m.id);
                              setActiveSystem('merchant');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                          >
                            <Store className="w-3 h-3" />
                            <span>Open Store CMS</span>
                          </button>
                          {m.status !== 'active' ? (
                            <button
                              type="button"
                              onClick={() => {
                                setMerchantStatus(m.id, 'active');
                                showToast(`${m.name} is now Active.`);
                              }}
                              className="px-2.5 py-1 rounded bg-orange-500 text-white font-medium cursor-pointer"
                            >
                              Approve
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setMerchantStatus(m.id, 'suspended');
                                showToast(`${m.name} suspended.`);
                              }}
                              className="px-2.5 py-1 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 font-medium cursor-pointer"
                            >
                              Suspend
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // ===================== USERS =====================
  if (section === 'users') {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">Users</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Registered TopGo consumer accounts, saved activity, and account standing
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">User</th>
                <th className="px-4 py-3 font-semibold">City & Lang</th>
                <th className="px-4 py-3 font-semibold text-right">Bookings</th>
                <th className="px-4 py-3 font-semibold text-right">Saved Shops</th>
                <th className="px-4 py-3 font-semibold">Joined</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{u.name}</p>
                    <p className="text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-600 uppercase">
                    {u.city} · {u.language}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{u.bookingsCount}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {u.savedShopIds.length}
                  </td>
                  <td className="px-4 py-3 text-slate-500 tabular-nums">{u.joinedAt}</td>
                  <td className="px-4 py-3">
                    <StatusLabel status={u.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleUserAccountStatus(u.id)}
                      className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                    >
                      {u.status === 'active' ? 'Suspend' : 'Activate'}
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

  // ===================== GROUP DEALS =====================
  if (section === 'deals') {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Platform Group Deals
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Oversee all merchant-created group deals live across TopGo
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Deal Title & Merchant</th>
                <th className="px-4 py-3 font-semibold text-right">Price</th>
                <th className="px-4 py-3 font-semibold text-right">Stock / Sold</th>
                <th className="px-4 py-3 font-semibold">Validity</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.groupDeals.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{d.title}</p>
                    <p className="text-slate-500">
                      {state.merchants.find((m) => m.id === d.merchantId)?.name}
                    </p>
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
                    <button
                      type="button"
                      onClick={() => {
                        toggleGroupDealStatus(d.id);
                        showToast(`Deal "${d.title}" status updated.`);
                      }}
                      className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                    >
                      {d.status === 'active' ? 'Pause' : 'Activate'}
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

  // ===================== BOOKING MANAGEMENT =====================
  if (section === 'bookings') {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Platform Booking Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor and intervene on reservations across all TopGo merchants
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Booking ID</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Merchant</th>
                  <th className="px-4 py-3 font-semibold">Date & Time</th>
                  <th className="px-4 py-3 font-semibold text-right">Guests</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.bookings.map((bk) => (
                  <tr key={bk.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-slate-500">{bk.id}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{bk.customerName}</p>
                      <p className="text-slate-500 tabular-nums">{bk.customerPhone}</p>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {state.merchants.find((m) => m.id === bk.merchantId)?.name}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-slate-700">
                      {bk.date} · {bk.time}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{bk.guests}</td>
                    <td className="px-4 py-3">
                      <StatusLabel status={bk.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1">
                        {bk.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => {
                              updateBookingStatus(bk.id, 'confirmed', 'Platform CMS');
                              showToast(`Booking ${bk.id} confirmed.`);
                            }}
                            className="px-2.5 py-1 rounded bg-orange-500 text-white font-medium cursor-pointer"
                          >
                            Confirm
                          </button>
                        )}
                        {bk.status !== 'cancelled' && bk.status !== 'completed' && (
                          <button
                            type="button"
                            onClick={() => {
                              updateBookingStatus(bk.id, 'cancelled', 'Platform CMS');
                              showToast(`Booking ${bk.id} cancelled.`);
                            }}
                            className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // ===================== MARKETING =====================
  if (section === 'mkt_promotions') {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">Promotions</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Platform promo codes and checkout incentives
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!promoName.trim() || !promoCode.trim()) return;
            savePromotion({
              name: promoName.trim(),
              code: promoCode.trim().toUpperCase(),
              discountType: 'percent',
              discountValue: promoValue,
              minSpend: 15,
              usageCount: 0,
              usageLimit: 500,
              startDate: '2026-11-29',
              endDate: '2027-01-31',
              status: 'active',
            });
            setPromoName('');
            setPromoCode('');
            showToast('Promotion created.');
          }}
          className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-end gap-3"
        >
          <label className="flex-1 min-w-[180px] text-xs font-medium text-slate-700">
            Promotion Name
            <input
              type="text"
              value={promoName}
              onChange={(e) => setPromoName(e.target.value)}
              placeholder="Holiday Dining Cashback"
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
            />
          </label>
          <label className="w-40 text-xs font-medium text-slate-700">
            Promo Code
            <input
              type="text"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value)}
              placeholder="TOPGONOV"
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono uppercase"
            />
          </label>
          <label className="w-28 text-xs font-medium text-slate-700">
            Discount (%)
            <input
              type="number"
              min={5}
              max={60}
              value={promoValue}
              onChange={(e) => setPromoValue(Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg text-xs tabular-nums"
            />
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-4 py-2 bg-orange-500 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Promo</span>
          </button>
        </form>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Promotion</th>
                <th className="px-4 py-3 font-semibold">Code</th>
                <th className="px-4 py-3 font-semibold text-right">Discount</th>
                <th className="px-4 py-3 font-semibold text-right">Usage</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.promotions.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-semibold text-slate-900">{p.name}</td>
                  <td className="px-4 py-3 font-mono font-semibold text-orange-700">
                    {p.code}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {p.discountType === 'percent'
                      ? `${p.discountValue}%`
                      : `$${p.discountValue}`}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {p.usageCount} / {p.usageLimit}
                  </td>
                  <td className="px-4 py-3">
                    <StatusLabel status={p.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => togglePromotionStatus(p.id)}
                      className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                    >
                      {p.status === 'active' ? 'Pause' : 'Activate'}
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

  if (section === 'mkt_vouchers') {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Platform Vouchers Registry
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live record of all user-claimed shop vouchers and purchased group deal vouchers
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Code</th>
                <th className="px-4 py-3 font-semibold">Voucher Title</th>
                <th className="px-4 py-3 font-semibold">Merchant</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold text-right">Paid</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.vouchers.map((v) => (
                <tr key={v.id}>
                  <td className="px-4 py-3 font-mono font-semibold text-slate-800">
                    {v.code}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">{v.title}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {state.merchants.find((m) => m.id === v.merchantId)?.name}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{v.customerName}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    ${v.pricePaid.toFixed(2)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusLabel status={v.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (section === 'mkt_campaigns') {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">Campaigns</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            City-wide acquisition and seasonal merchant spotlight campaigns
          </p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!cmpName.trim()) return;
            saveCampaign({
              name: cmpName.trim(),
              channel: 'In-App Banner',
              targetCity: 'Phnom Penh',
              budgetUsd: cmpBudget,
              impressions: 0,
              conversions: 0,
              startDate: '2026-12-01',
              endDate: '2027-01-15',
              status: 'active',
            });
            setCmpName('');
            showToast('Campaign launched.');
          }}
          className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-end gap-3"
        >
          <label className="flex-1 min-w-[200px] text-xs font-medium text-slate-700">
            Campaign Name
            <input
              type="text"
              value={cmpName}
              onChange={(e) => setCmpName(e.target.value)}
              placeholder="New Year Rooftop Guide"
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
            />
          </label>
          <label className="w-36 text-xs font-medium text-slate-700">
            Budget (USD)
            <input
              type="number"
              min={100}
              value={cmpBudget}
              onChange={(e) => setCmpBudget(Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg text-xs tabular-nums"
            />
          </label>
          <button
            type="submit"
            className="px-4 py-2 bg-orange-500 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            Launch Campaign
          </button>
        </form>
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Campaign</th>
                <th className="px-4 py-3 font-semibold">Channel</th>
                <th className="px-4 py-3 font-semibold text-right">Budget</th>
                <th className="px-4 py-3 font-semibold text-right">Impressions</th>
                <th className="px-4 py-3 font-semibold text-right">Conversions</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.campaigns.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-semibold text-slate-900">{c.name}</td>
                  <td className="px-4 py-3 text-slate-600">{c.channel}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    ${c.budgetUsd.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {c.impressions.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {c.conversions.toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <StatusLabel status={c.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleCampaignStatus(c.id)}
                      className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                    >
                      {c.status === 'active' ? 'Pause' : 'Resume'}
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

  // ===================== FINANCE =====================
  if (section === 'finance_transactions') {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">Transactions</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live payment ledger across Group Deals and merchant bookings
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Transaction ID</th>
                <th className="px-4 py-3 font-semibold">Merchant</th>
                <th className="px-4 py-3 font-semibold">Payment Method</th>
                <th className="px-4 py-3 font-semibold text-right">Gross</th>
                <th className="px-4 py-3 font-semibold text-right">Commission</th>
                <th className="px-4 py-3 font-semibold text-right">Merchant Net</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.transactions.map((tx) => (
                <tr key={tx.id}>
                  <td className="px-4 py-3 font-mono text-slate-500">
                    {tx.id}
                    <span className="block text-[11px] text-slate-400">{tx.createdAt}</span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {state.merchants.find((m) => m.id === tx.merchantId)?.name}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {state.paymentMethods.find((p) => p.id === tx.paymentMethodId)?.name ??
                      tx.paymentMethodId}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">
                    ${tx.amount.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right text-orange-700 tabular-nums">
                    ${tx.commission.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-emerald-700 tabular-nums">
                    ${tx.netAmount.toFixed(2)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusLabel status={tx.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (section === 'finance_settlements') {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">Settlements</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Bi-weekly merchant payout batches synced with Merchant CMS Wallet
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Settlement ID</th>
                <th className="px-4 py-3 font-semibold">Merchant</th>
                <th className="px-4 py-3 font-semibold">Period</th>
                <th className="px-4 py-3 font-semibold text-right">Gross</th>
                <th className="px-4 py-3 font-semibold text-right">Payout</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.settlements.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-mono text-slate-500">{s.id}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {state.merchants.find((m) => m.id === s.merchantId)?.name}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{s.period}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    ${s.grossAmount.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-emerald-700 tabular-nums">
                    ${s.payoutAmount.toFixed(2)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusLabel status={s.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    {s.status !== 'paid' && (
                      <button
                        type="button"
                        onClick={() => {
                          markSettlementPaid(s.id);
                          showToast(`Settlement ${s.id} marked as paid.`);
                        }}
                        className="px-2.5 py-1 rounded bg-orange-500 text-white font-medium cursor-pointer"
                      >
                        Mark Paid
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (section === 'finance_commission') {
    return (
      <div className="space-y-5 max-w-xl">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Commission Policy
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Default platform commission automatically applied to new Group Deal purchases
          </p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updatePlatformSettings({ commissionRatePercent: commissionRate });
            showToast(`Platform commission updated to ${commissionRate}%.`);
          }}
          className="bg-white rounded-xl border border-slate-200 p-6 space-y-4"
        >
          <label className="block text-xs font-medium text-slate-700">
            Standard Group Deal Commission (%)
            <input
              type="number"
              min={1}
              max={30}
              value={commissionRate}
              onChange={(e) => setCommissionRate(Number(e.target.value))}
              className="mt-1 w-32 px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono tabular-nums block"
            />
          </label>
          <button
            type="submit"
            className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            Update Commission Rate
          </button>
        </form>
      </div>
    );
  }

  if (section === 'finance_refunds') {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">Refunds</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Review and resolve customer refund claims
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Refund ID</th>
                <th className="px-4 py-3 font-semibold">Customer & Merchant</th>
                <th className="px-4 py-3 font-semibold">Reason</th>
                <th className="px-4 py-3 font-semibold text-right">Amount</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.refunds.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-mono text-slate-500">{r.id}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{r.userName}</p>
                    <p className="text-slate-500">
                      {state.merchants.find((m) => m.id === r.merchantId)?.name}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-slate-600 max-w-xs">{r.reason}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">
                    ${r.amount.toFixed(2)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusLabel status={r.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    {r.status === 'pending' && (
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            updateRefundStatus(r.id, 'approved');
                            showToast(`Refund ${r.id} approved.`);
                          }}
                          className="px-2.5 py-1 rounded bg-orange-500 text-white font-medium cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateRefundStatus(r.id, 'rejected');
                            showToast(`Refund ${r.id} rejected.`);
                          }}
                          className="px-2.5 py-1 rounded border border-slate-200 font-medium cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ===================== SETTINGS SUBMODULES =====================
  if (section === 'settings_audit') {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">Audit Logs</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Immutable chronological log of Platform CMS, Merchant CMS, and User App operations
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Timestamp</th>
                <th className="px-4 py-3 font-semibold">Actor</th>
                <th className="px-4 py-3 font-semibold">System</th>
                <th className="px-4 py-3 font-semibold">Action</th>
                <th className="px-4 py-3 font-semibold">Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3 font-mono text-slate-500 tabular-nums">
                    {log.timestamp}
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-900">{log.actor}</td>
                  <td className="px-4 py-3 text-slate-600">{log.system}</td>
                  <td className="px-4 py-3 font-medium text-slate-800">{log.action}</td>
                  <td className="px-4 py-3 text-slate-600">{log.target}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (section === 'settings_admins') {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Admin Accounts & Roles
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Platform CMS operators strictly separated from Merchant CMS store staff
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!admName.trim() || !admEmail.trim()) return;
            addAdminAccount({
              name: admName.trim(),
              email: admEmail.trim(),
              roleId: admRole,
              status: 'active',
            });
            setAdmName('');
            setAdmEmail('');
            showToast('Admin account created.');
          }}
          className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-end gap-3"
        >
          <label className="flex-1 min-w-[160px] text-xs font-medium text-slate-700">
            Name
            <input
              type="text"
              value={admName}
              onChange={(e) => setAdmName(e.target.value)}
              placeholder="Admin full name"
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
            />
          </label>
          <label className="flex-1 min-w-[180px] text-xs font-medium text-slate-700">
            Email
            <input
              type="email"
              value={admEmail}
              onChange={(e) => setAdmEmail(e.target.value)}
              placeholder="name@topgo.app"
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
            />
          </label>
          <label className="w-48 text-xs font-medium text-slate-700">
            Role
            <select
              value={admRole}
              onChange={(e) => setAdmRole(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
            >
              {state.roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="px-4 py-2 bg-orange-500 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            Add Admin
          </button>
        </form>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Admin</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Last Active</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.adminAccounts.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{a.name}</p>
                    <p className="text-slate-500">{a.email}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {state.roles.find((r) => r.id === a.roleId)?.name}
                  </td>
                  <td className="px-4 py-3 text-slate-500">{a.lastActive}</td>
                  <td className="px-4 py-3">
                    <StatusLabel status={a.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleAdminAccountStatus(a.id)}
                      className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                    >
                      {a.status === 'active' ? 'Disable' : 'Enable'}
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

  if (section === 'settings_roles') {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Roles & Permissions
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Role-based access matrix enforcing strict Platform vs Merchant separation
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {state.roles.map((r) => (
            <div
              key={r.id}
              className="bg-white rounded-xl border border-slate-200 p-5 space-y-3"
            >
              <h2 className="font-display font-bold text-slate-900 text-sm">{r.name}</h2>
              <p className="text-xs text-slate-500">{r.description}</p>
              <ul className="space-y-1 text-xs text-slate-700 pt-2 border-t border-slate-100">
                {r.permissions.map((perm) => (
                  <li key={perm}>· {perm}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // General / Languages / Locations / Notifications / System Config unified clean views
  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display font-bold text-slate-900 text-xl">
          {section === 'settings_languages'
            ? 'Language Management'
            : section === 'settings_locations'
            ? 'Location Management'
            : section === 'settings_notifications'
            ? 'Notification Settings'
            : section === 'settings_system'
            ? 'System Configuration'
            : 'General Settings'}
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Platform-wide configuration shared with User Side and Merchant CMS
        </p>
      </div>

      {section === 'settings_languages' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          {(['en', 'zh', 'km'] as Language[]).map((lang) => {
            const enabled = state.platformSettings.enabledLanguages.includes(lang);
            return (
              <div
                key={lang}
                className="flex items-center justify-between py-2.5 border-b border-slate-100 last:border-0 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-900">
                    {lang === 'en'
                      ? 'English (EN)'
                      : lang === 'zh'
                      ? 'Chinese (中文)'
                      : 'Khmer (ខ្មែរ)'}
                  </p>
                  <p className="text-slate-500">
                    Multilingual UI & category dictionary active
                  </p>
                </div>
                <StatusLabel status={enabled ? 'active' : 'inactive'} />
              </div>
            );
          })}
        </div>
      )}

      {section === 'settings_locations' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">City</th>
                <th className="px-4 py-3 font-semibold">Districts</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Toggle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.platformSettings.locations.map((loc) => (
                <tr key={loc.id}>
                  <td className="px-4 py-3 font-semibold text-slate-900">{loc.city}</td>
                  <td className="px-4 py-3 text-slate-600">{loc.districts.join(', ')}</td>
                  <td className="px-4 py-3">
                    <StatusLabel status={loc.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        const nextLocs = state.platformSettings.locations.map((l) =>
                          l.id === loc.id
                            ? {
                                ...l,
                                status: (l.status === 'active'
                                  ? 'inactive'
                                  : 'active') as 'active' | 'inactive',
                              }
                            : l
                        );
                        updatePlatformSettings({ locations: nextLocs });
                        showToast(`${loc.city} visibility updated.`);
                      }}
                      className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                    >
                      {loc.status === 'active' ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {section === 'settings_notifications' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-xs">
          {(
            [
              { key: 'bookingEmail', label: 'Booking confirmation emails to customers' },
              { key: 'merchantApprovalAlert', label: 'Alert admins on new merchant applications' },
              { key: 'reportedReviewAlert', label: 'Immediate alert on reported reviews' },
              { key: 'dailyFinanceDigest', label: 'Daily finance & settlement digest' },
            ] as const
          ).map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0 cursor-pointer"
            >
              <span className="font-medium text-slate-800">{item.label}</span>
              <input
                type="checkbox"
                checked={state.platformSettings.notifications[item.key]}
                onChange={(e) => {
                  updatePlatformSettings({
                    notifications: {
                      ...state.platformSettings.notifications,
                      [item.key]: e.target.checked,
                    },
                  });
                  showToast('Notification preferences updated.');
                }}
                className="w-4 h-4 accent-orange-500"
              />
            </label>
          ))}
        </div>
      )}

      {(section === 'settings_general' || section === 'settings_system') && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block font-medium text-slate-700">
              Platform Brand Name
              <input
                type="text"
                value={state.platformSettings.platformName}
                onChange={(e) =>
                  updatePlatformSettings({ platformName: e.target.value })
                }
                className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </label>
            <label className="block font-medium text-slate-700">
              Support Email
              <input
                type="email"
                value={state.platformSettings.supportEmail}
                onChange={(e) =>
                  updatePlatformSettings({ supportEmail: e.target.value })
                }
                className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </label>
          </div>
          <label className="flex items-center justify-between p-3 rounded-lg border border-slate-200 cursor-pointer">
            <span className="font-medium text-slate-800">
              Auto-Approve Merchant Photo Uploads
            </span>
            <input
              type="checkbox"
              checked={state.platformSettings.autoApprovePhotos}
              onChange={(e) => {
                updatePlatformSettings({ autoApprovePhotos: e.target.checked });
                showToast('Photo approval policy updated.');
              }}
              className="w-4 h-4 accent-orange-500"
            />
          </label>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
            <div>
              <p className="font-semibold text-slate-900">Reset Interactive Prototype State</p>
              <p className="text-slate-500">
                Restore all categories, merchants, bookings, and reviews to clean initial seed data
              </p>
            </div>
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 hover:bg-slate-50 rounded-lg font-semibold text-slate-700 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Demo Data</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
