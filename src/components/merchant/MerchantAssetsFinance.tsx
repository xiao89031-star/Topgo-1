import React, { useState } from 'react';
import { CheckCircle2, ImagePlus, Plus, Star, Trash2, Wallet } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { IMG } from '../../data/seed';
import { Merchant, MerchantStaff } from '../../types/topgo';
import { SafeImage, StatusLabel } from '../shared/TopGoBrand';

const GALLERY_PRESETS = [
  { label: 'Courtyard Dining Room', url: IMG.malis },
  { label: 'Riverside Golden Hour', url: IMG.bannerDining },
  { label: 'Espresso & Pastry Bar', url: IMG.roastery },
  { label: 'Botanical Treatment Suite', url: IMG.spa },
  { label: 'Rooftop Infinity Terrace', url: IMG.hotel },
  { label: 'Sunlit Atrium Lounge', url: IMG.mall },
];

export const MerchantAssetsFinance: React.FC<{
  merchant: Merchant;
  section: 'photos' | 'vouchers' | 'finance' | 'settings';
}> = ({ merchant, section }) => {
  const {
    state,
    addMerchantPhoto,
    updateMerchantPhoto,
    setMerchantCoverPhoto,
    deleteMerchantPhoto,
    redeemVoucher,
    saveMerchantStaff,
    toggleMerchantStaffStatus,
    showToast,
  } = useTopGo();

  // Photos state
  const [newPhotoUrl, setNewPhotoUrl] = useState(GALLERY_PRESETS[0].url);
  const [newPhotoCaption, setNewPhotoCaption] = useState('');
  const [editingCaptionId, setEditingCaptionId] = useState<string | null>(null);
  const [captionDraft, setCaptionDraft] = useState('');

  // Voucher redeem lookup
  const [redeemCodeInput, setRedeemCodeInput] = useState('');

  // Settings state
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffRole, setStaffRole] = useState<MerchantStaff['role']>('Front Desk');
  const [notifBooking, setNotifBooking] = useState(true);
  const [notifReview, setNotifReview] = useState(true);
  const [passwordDraft, setPasswordDraft] = useState('');

  // ===================== 1. PHOTOS MANAGEMENT =====================
  if (section === 'photos') {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Photos Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Upload photos, update captions, set your Cover Image, and track Platform CMS approval status
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            addMerchantPhoto(merchant.id, newPhotoUrl, newPhotoCaption);
            setNewPhotoCaption('');
            showToast('Photo uploaded! Pending Platform CMS approval unless auto-approved.');
          }}
          className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-end gap-3"
        >
          <label className="w-56 text-xs font-medium text-slate-700">
            Select Photo Asset
            <select
              value={newPhotoUrl}
              onChange={(e) => setNewPhotoUrl(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
            >
              {GALLERY_PRESETS.map((p) => (
                <option key={p.label} value={p.url}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex-1 min-w-[200px] text-xs font-medium text-slate-700">
            Photo Caption
            <input
              type="text"
              value={newPhotoCaption}
              onChange={(e) => setNewPhotoCaption(e.target.value)}
              placeholder="e.g. Evening terrace lighting & chef tasting table"
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
            />
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span>Upload Photo</span>
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {merchant.photos.map((ph) => {
            const isCover = merchant.coverPhotoId === ph.id;
            return (
              <div
                key={ph.id}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[4/3] bg-slate-100">
                  <SafeImage src={ph.url} alt={ph.caption} />
                  {isCover && (
                    <span className="absolute top-2.5 left-2.5 bg-orange-500 text-white text-[11px] font-semibold px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                      <Star className="w-3 h-3 fill-white" />
                      Cover Image
                    </span>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3 text-xs">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <StatusLabel status={ph.approvalStatus} />
                      <span className="text-slate-400 tabular-nums">{ph.uploadedAt}</span>
                    </div>
                    {editingCaptionId === ph.id ? (
                      <div className="flex gap-1.5 pt-1">
                        <input
                          type="text"
                          value={captionDraft}
                          onChange={(e) => setCaptionDraft(e.target.value)}
                          className="flex-1 px-2 py-1 border border-slate-300 rounded text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            updateMerchantPhoto(merchant.id, ph.id, {
                              caption: captionDraft,
                            });
                            setEditingCaptionId(null);
                            showToast('Caption updated.');
                          }}
                          className="px-2 py-1 bg-orange-500 text-white rounded font-semibold cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <p className="text-slate-800 font-medium">{ph.caption}</p>
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <div className="flex gap-1.5">
                      {!isCover && (
                        <button
                          type="button"
                          onClick={() => {
                            setMerchantCoverPhoto(merchant.id, ph.id);
                            showToast('Cover image updated on User Side.');
                          }}
                          className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-50 font-medium cursor-pointer"
                        >
                          Set Cover
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCaptionId(ph.id);
                          setCaptionDraft(ph.caption);
                        }}
                        className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-50 font-medium cursor-pointer"
                      >
                        Edit Info
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteMerchantPhoto(merchant.id, ph.id)}
                      aria-label={`Delete photo ${ph.caption}`}
                      className="p-1.5 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ===================== 2. SHOP VOUCHERS =====================
  if (section === 'vouchers') {
    const vouchers = state.vouchers.filter((v) => v.merchantId === merchant.id);

    const handleRedeemByCode = (e: React.FormEvent) => {
      e.preventDefault();
      const target = vouchers.find(
        (v) => v.code.toLowerCase() === redeemCodeInput.trim().toLowerCase()
      );
      if (!target) {
        showToast('No matching voucher code found for this store.');
        return;
      }
      if (target.status !== 'active') {
        showToast(`Voucher ${target.code} is already ${target.status}.`);
        return;
      }
      redeemVoucher(target.id);
      setRedeemCodeInput('');
      showToast(`Voucher ${target.code} redeemed! Updated live in User Side My Deals.`);
    };

    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">Shop Vouchers</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Verify and redeem customer group deal vouchers and store coupons in real time
          </p>
        </div>

        <form
          onSubmit={handleRedeemByCode}
          className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-end gap-3"
        >
          <label className="flex-1 min-w-[220px] text-xs font-medium text-slate-700">
            Quick Voucher Code Verification
            <input
              type="text"
              value={redeemCodeInput}
              onChange={(e) => setRedeemCodeInput(e.target.value)}
              placeholder="Enter customer code e.g. TG-ML-8841"
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono uppercase"
            />
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Verify & Redeem</span>
          </button>
        </form>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {vouchers.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              No vouchers issued for {merchant.name} yet.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Voucher Code</th>
                  <th className="px-4 py-3 font-semibold">Offer</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Valid Until</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {vouchers.map((v) => (
                  <tr key={v.id}>
                    <td className="px-4 py-3 font-mono font-bold text-slate-900">
                      {v.code}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">{v.title}</td>
                    <td className="px-4 py-3 text-slate-600">{v.customerName}</td>
                    <td className="px-4 py-3 text-slate-600 tabular-nums">{v.validUntil}</td>
                    <td className="px-4 py-3">
                      <StatusLabel status={v.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {v.status === 'active' ? (
                        <button
                          type="button"
                          onClick={() => {
                            redeemVoucher(v.id);
                            showToast(`Voucher ${v.code} redeemed!`);
                          }}
                          className="px-3 py-1 rounded bg-orange-500 text-white font-semibold cursor-pointer"
                        >
                          Redeem
                        </button>
                      ) : (
                        <span className="text-slate-400">
                          {v.redeemedAt ? `Used ${v.redeemedAt}` : v.status}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    );
  }

  // ===================== 3. FINANCE / WALLET =====================
  if (section === 'finance') {
    const txns = state.transactions.filter((t) => t.merchantId === merchant.id);
    const settlements = state.settlements.filter((s) => s.merchantId === merchant.id);
    const availableBalance = txns.reduce((sum, t) => sum + t.netAmount, 0);
    const totalSettled = settlements
      .filter((s) => s.status === 'paid')
      .reduce((sum, s) => sum + s.payoutAmount, 0);

    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Finance & Store Wallet
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track earnings, commission deductions, and bi-weekly settlements for {merchant.name}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Current Wallet Balance</span>
              <Wallet className="w-4 h-4 text-orange-600" />
            </div>
            <p className="font-display font-bold text-slate-900 text-2xl mt-2 tabular-nums">
              ${availableBalance.toFixed(2)}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Platform fee: {state.platformSettings.commissionRatePercent}%
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <span className="text-xs text-slate-500">Total Settled Payouts</span>
            <p className="font-display font-bold text-emerald-700 text-2xl mt-2 tabular-nums">
              ${totalSettled.toFixed(2)}
            </p>
            <p className="text-xs text-slate-500 mt-1">Paid to ABA Business Account</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <span className="text-xs text-slate-500">Transactions Count</span>
            <p className="font-display font-bold text-slate-900 text-2xl mt-2 tabular-nums">
              {txns.length}
            </p>
            <p className="text-xs text-slate-500 mt-1">Completed store sales</p>
          </div>
        </div>

        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="font-display font-bold text-slate-900 text-sm">
              Transaction & Payment History
            </h2>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Reference</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Method</th>
                <th className="px-4 py-3 font-semibold text-right">Gross</th>
                <th className="px-4 py-3 font-semibold text-right">Fee</th>
                <th className="px-4 py-3 font-semibold text-right">Net Payout</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {txns.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No transactions recorded yet.
                  </td>
                </tr>
              ) : (
                txns.map((tx) => (
                  <tr key={tx.id}>
                    <td className="px-4 py-3 font-mono font-semibold text-slate-800">
                      {tx.reference}
                    </td>
                    <td className="px-4 py-3 text-slate-600 tabular-nums">{tx.createdAt}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {state.paymentMethods.find((p) => p.id === tx.paymentMethodId)?.name}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      ${tx.amount.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-500 tabular-nums">
                      -${tx.commission.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-700 tabular-nums">
                      ${tx.netAmount.toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusLabel status={tx.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="font-display font-bold text-slate-900 text-sm">Settlements</h2>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Period</th>
                <th className="px-4 py-3 font-semibold text-right">Gross</th>
                <th className="px-4 py-3 font-semibold text-right">Commission</th>
                <th className="px-4 py-3 font-semibold text-right">Payout</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {settlements.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No settlement cycles completed yet.
                  </td>
                </tr>
              ) : (
                settlements.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-medium text-slate-900">{s.period}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      ${s.grossAmount.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-500 tabular-nums">
                      -${s.commissionFee.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-700 tabular-nums">
                      ${s.payoutAmount.toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusLabel status={s.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
      </div>
    );
  }

  // ===================== 4. MERCHANT SETTINGS =====================
  const staff = state.merchantStaff.filter((s) => s.merchantId === merchant.id);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display font-bold text-slate-900 text-xl">Store Settings</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Manage store account credentials, alert preferences, and staff permissions for {merchant.name}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-display font-bold text-slate-900 text-sm">
            Account & Password
          </h2>
          <div className="text-xs space-y-1 text-slate-600">
            <p>
              <strong className="text-slate-900">Store ID:</strong>{' '}
              <span className="font-mono">{merchant.id}</span>
            </p>
            <p>
              <strong className="text-slate-900">Owner Email:</strong> {merchant.email}
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (passwordDraft.length < 6) {
                showToast('Password must be at least 6 characters.');
                return;
              }
              setPasswordDraft('');
              showToast('Store owner password updated.');
            }}
            className="space-y-3 pt-2 border-t border-slate-100"
          >
            <label className="block text-xs font-medium text-slate-700">
              New Password
              <input
                type="password"
                value={passwordDraft}
                onChange={(e) => setPasswordDraft(e.target.value)}
                placeholder="Enter new password"
                className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
            </label>
            <button
              type="submit"
              className="px-4 py-2 bg-orange-500 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              Update Password
            </button>
          </form>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-display font-bold text-slate-900 text-sm">
            Store Notifications
          </h2>
          <label className="flex items-center justify-between py-2 border-b border-slate-100 text-xs cursor-pointer">
            <span className="font-medium text-slate-700">Instant new booking alerts</span>
            <input
              type="checkbox"
              checked={notifBooking}
              onChange={(e) => {
                setNotifBooking(e.target.checked);
                showToast('Booking alert preference saved.');
              }}
              className="w-4 h-4 accent-orange-500"
            />
          </label>
          <label className="flex items-center justify-between py-2 text-xs cursor-pointer">
            <span className="font-medium text-slate-700">New customer review alerts</span>
            <input
              type="checkbox"
              checked={notifReview}
              onChange={(e) => {
                setNotifReview(e.target.checked);
                showToast('Review alert preference saved.');
              }}
              className="w-4 h-4 accent-orange-500"
            />
          </label>
        </section>
      </div>

      {/* Staff Accounts & Permissions */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <h2 className="font-display font-bold text-slate-900 text-sm">
          Staff Accounts & Staff Permissions
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!staffName.trim() || !staffEmail.trim()) return;
            const defaultPerms =
              staffRole === 'Store Manager'
                ? ['Shop Profile', 'Menu', 'Bookings', 'Reviews', 'Deals', 'Finance']
                : staffRole === 'Front Desk'
                ? ['Bookings', 'Shop Vouchers']
                : ['Menu', 'Deals', 'Photos'];
            saveMerchantStaff({
              merchantId: merchant.id,
              name: staffName.trim(),
              email: staffEmail.trim(),
              role: staffRole,
              permissions: defaultPerms,
              status: 'active',
            });
            setStaffName('');
            setStaffEmail('');
            showToast(`Added ${staffName.trim()} to store staff.`);
          }}
          className="flex flex-wrap items-end gap-3"
        >
          <label className="flex-1 min-w-[160px] text-xs font-medium text-slate-700">
            Staff Name
            <input
              type="text"
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              placeholder="Staff full name"
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
            />
          </label>
          <label className="flex-1 min-w-[180px] text-xs font-medium text-slate-700">
            Email
            <input
              type="email"
              value={staffEmail}
              onChange={(e) => setStaffEmail(e.target.value)}
              placeholder="staff@shop.kh"
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
            />
          </label>
          <label className="w-40 text-xs font-medium text-slate-700">
            Role
            <select
              value={staffRole}
              onChange={(e) => setStaffRole(e.target.value as MerchantStaff['role'])}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
            >
              <option value="Store Manager">Store Manager</option>
              <option value="Front Desk">Front Desk</option>
              <option value="Marketing">Marketing</option>
              <option value="Cashier">Cashier</option>
            </select>
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-4 py-2 bg-orange-500 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Staff</span>
          </button>
        </form>

        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 border-y border-slate-200">
            <tr>
              <th className="px-4 py-2.5 font-semibold">Staff Member</th>
              <th className="px-4 py-2.5 font-semibold">Role</th>
              <th className="px-4 py-2.5 font-semibold">Permissions</th>
              <th className="px-4 py-2.5 font-semibold">Status</th>
              <th className="px-4 py-2.5 font-semibold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {staff.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-900">{s.name}</p>
                  <p className="text-slate-500">{s.email}</p>
                </td>
                <td className="px-4 py-3 text-slate-700">{s.role}</td>
                <td className="px-4 py-3 text-slate-600">{s.permissions.join(' · ')}</td>
                <td className="px-4 py-3">
                  <StatusLabel status={s.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleMerchantStaffStatus(s.id)}
                    className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium cursor-pointer"
                  >
                    {s.status === 'active' ? 'Disable' : 'Enable'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
};
