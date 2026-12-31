import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  Calendar,
  CheckCircle2,
  Coins,
  CreditCard,
  MapPin,
  ShieldCheck,
  Star,
  Store,
  Vote,
  X,
} from 'lucide-react';
import type {
  AdjustmentReason,
  EnhancedUserRecord,
  PointsAccountType,
  UserBookingRecord,
  UserCity,
  UserLanguage,
  UserSavedShopRecord,
} from '../../types/usersPrototype';
import { getPointsBalance } from '../../data/usersPrototypeData';
import { StatusLabel } from '../shared/TopGoBrand';

const ADJUSTMENT_REASONS: AdjustmentReason[] = [
  'Customer Service',
  'Manual Reward',
  'Correction',
  'Compensation',
  'Other',
];

export interface PointsAdjustmentDraft {
  account: PointsAccountType;
  mode: 'add' | 'deduct';
  amount: number;
  reason: AdjustmentReason;
  adminNotes: string;
}

export const PointsAdjustmentModal: React.FC<{
  open: boolean;
  user: EnhancedUserRecord;
  initialAccount: PointsAccountType;
  initialMode: 'add' | 'deduct';
  onClose: () => void;
  onConfirmApply: (draft: PointsAdjustmentDraft) => void;
}> = ({ open, user, initialAccount, initialMode, onClose, onConfirmApply }) => {
  const [account, setAccount] = useState<PointsAccountType>(initialAccount);
  const [mode, setMode] = useState<'add' | 'deduct'>(initialMode);
  const [amountRaw, setAmountRaw] = useState('');
  const [reason, setReason] = useState<AdjustmentReason>('Customer Service');
  const [adminNotes, setAdminNotes] = useState('');
  const [error, setError] = useState('');
  const [confirmStep, setConfirmStep] = useState(false);

  useEffect(() => {
    if (open) {
      setAccount(initialAccount);
      setMode(initialMode);
      setAmountRaw('');
      setReason('Customer Service');
      setAdminNotes('');
      setError('');
      setConfirmStep(false);
    }
  }, [open, initialAccount, initialMode]);

  if (!open) return null;

  const platformBal = getPointsBalance(user.platformPointsHistory);
  const voteBal = getPointsBalance(user.votePointsHistory);
  const currentBalance = account === 'platform' ? platformBal : voteBal;
  const numericAmount = Number(amountRaw);
  const isValidNumber =
    amountRaw.trim() !== '' && Number.isFinite(numericAmount) && Math.floor(numericAmount) === numericAmount && numericAmount > 0;
  const delta = isValidNumber ? (mode === 'add' ? numericAmount : -numericAmount) : 0;
  const newBalance = currentBalance + delta;
  const wouldGoNegative = mode === 'deduct' && isValidNumber && newBalance < 0;

  const accountLabel = account === 'platform' ? 'Platform Points' : 'Vote Points';
  const accountAccent =
    account === 'platform'
      ? {
          badge: 'bg-orange-50 text-orange-700 border-orange-200',
          ring: 'border-orange-500 bg-orange-50 text-orange-700',
          icon: <Coins className="w-4 h-4 text-orange-500" />,
        }
      : {
          badge: 'bg-violet-50 text-violet-700 border-violet-200',
          ring: 'border-violet-500 bg-violet-50 text-violet-700',
          icon: <Vote className="w-4 h-4 text-violet-600" />,
        };

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidNumber) {
      setError('Please enter a whole number greater than 0.');
      return;
    }
    if (wouldGoNegative) {
      setError(
        `Deduction exceeds available ${accountLabel} balance (${currentBalance.toLocaleString()} pts). Balance cannot become negative.`
      );
      return;
    }
    setError('');
    setConfirmStep(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Adjust User Points"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl w-full max-w-xl shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span
              className={`w-8 h-8 rounded-lg border flex items-center justify-center ${accountAccent.badge}`}
            >
              {accountAccent.icon}
            </span>
            <div>
              <h2 className="font-display font-bold text-slate-900 text-sm">
                {confirmStep ? 'Confirm Points Adjustment' : 'Manual Points Adjustment'}
              </h2>
              <p className="text-[11px] text-slate-500">
                {user.name} · <span className="font-mono">{user.id}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!confirmStep ? (
          <form onSubmit={handleReview} className="p-6 space-y-4 text-xs">
            {/* Account selector */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Points Account *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAccount('platform');
                      setError('');
                    }}
                    className={`px-3 py-2 rounded-lg border font-semibold text-left cursor-pointer transition-colors ${
                      account === 'platform'
                        ? 'border-orange-500 bg-orange-50 text-orange-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="block">Platform</span>
                    <span className="text-[10px] font-mono tabular-nums opacity-80">
                      {platformBal.toLocaleString()} pts
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAccount('vote');
                      setError('');
                    }}
                    className={`px-3 py-2 rounded-lg border font-semibold text-left cursor-pointer transition-colors ${
                      account === 'vote'
                        ? 'border-violet-500 bg-violet-50 text-violet-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="block">Vote</span>
                    <span className="text-[10px] font-mono tabular-nums opacity-80">
                      {voteBal.toLocaleString()} pts
                    </span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Adjustment Type *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('add');
                      setError('');
                    }}
                    className={`px-3 py-2 rounded-lg border font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      mode === 'add'
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <ArrowUpCircle className="w-3.5 h-3.5" />
                    <span>Add (+)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('deduct');
                      setError('');
                    }}
                    className={`px-3 py-2 rounded-lg border font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      mode === 'deduct'
                        ? 'border-rose-500 bg-rose-50 text-rose-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <ArrowDownCircle className="w-3.5 h-3.5" />
                    <span>Deduct (-)</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Amount & Reason */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Points Amount *
                </label>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={amountRaw}
                  onChange={(e) => {
                    setAmountRaw(e.target.value);
                    setError('');
                  }}
                  placeholder={mode === 'add' ? 'e.g. 50' : 'e.g. 100'}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Reason *
                </label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value as AdjustmentReason)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 bg-white focus:outline-none focus:border-orange-500"
                >
                  {ADJUSTMENT_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Admin Notes */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1.5">
                Admin Notes <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <textarea
                rows={2}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Explain context or ticket reference for audit history..."
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-orange-500"
              />
            </div>

            {/* Adjustment Preview */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-slate-800">Adjustment Preview</p>
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${accountAccent.badge}`}>
                  {accountLabel}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-500">User Name:</span>
                  <span className="font-semibold text-slate-900">{user.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">User ID:</span>
                  <span className="font-mono font-semibold text-slate-900">{user.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Points Account:</span>
                  <span className="font-semibold text-slate-900">{accountLabel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Adjustment Type:</span>
                  <span
                    className={`font-semibold ${
                      mode === 'add' ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {mode === 'add' ? 'Add (+)' : 'Deduct (-)'}
                  </span>
                </div>
              </div>
              <div className="pt-2.5 border-t border-slate-200 grid grid-cols-3 gap-2 text-center">
                <div className="bg-white rounded-lg border border-slate-200 p-2">
                  <span className="block text-[10px] text-slate-500">Current Balance</span>
                  <span className="font-mono font-bold text-sm text-slate-900 tabular-nums">
                    {currentBalance.toLocaleString()}
                  </span>
                </div>
                <div className="bg-white rounded-lg border border-slate-200 p-2">
                  <span className="block text-[10px] text-slate-500">Adjustment Amount</span>
                  <span
                    className={`font-mono font-bold text-sm tabular-nums ${
                      !isValidNumber
                        ? 'text-slate-400'
                        : mode === 'add'
                        ? 'text-emerald-600'
                        : 'text-rose-600'
                    }`}
                  >
                    {isValidNumber ? `${mode === 'add' ? '+' : '-'}${numericAmount.toLocaleString()}` : '—'}
                  </span>
                </div>
                <div
                  className={`rounded-lg border p-2 ${
                    wouldGoNegative
                      ? 'bg-rose-50 border-rose-300'
                      : account === 'platform'
                      ? 'bg-orange-50 border-orange-200'
                      : 'bg-violet-50 border-violet-200'
                  }`}
                >
                  <span className="block text-[10px] text-slate-600">New Balance</span>
                  <span
                    className={`font-mono font-bold text-sm tabular-nums ${
                      wouldGoNegative
                        ? 'text-rose-700'
                        : account === 'platform'
                        ? 'text-orange-700'
                        : 'text-violet-700'
                    }`}
                  >
                    {isValidNumber ? newBalance.toLocaleString() : currentBalance.toLocaleString()}
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-slate-500">
                Other account ({account === 'platform' ? 'Vote Points' : 'Platform Points'}:{' '}
                <strong className="font-mono text-slate-700">
                  {(account === 'platform' ? voteBal : platformBal).toLocaleString()} pts
                </strong>
                ) will remain untouched.
              </p>
            </div>

            {wouldGoNegative && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 flex items-center gap-2 text-rose-700 font-medium">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  Deduction cannot make {accountLabel} negative. Maximum deductible amount is{' '}
                  {currentBalance.toLocaleString()} pts.
                </span>
              </div>
            )}

            {error && !wouldGoNegative && (
              <p className="text-rose-600 font-medium">{error}</p>
            )}

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={wouldGoNegative}
                className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 disabled:opacity-45 disabled:cursor-not-allowed text-white font-semibold cursor-pointer"
              >
                Continue to Confirmation
              </button>
            </div>
          </form>
        ) : (
          <div className="p-6 space-y-4 text-xs">
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold text-amber-900">
                  Please confirm this irreversible ledger transaction
                </p>
                <p className="text-amber-800 leading-relaxed">
                  You are about to{' '}
                  <strong>{mode === 'add' ? 'add' : 'deduct'}</strong>{' '}
                  <strong className="font-mono">{numericAmount.toLocaleString()}</strong>{' '}
                  <strong>{accountLabel}</strong> {mode === 'add' ? 'to' : 'from'}{' '}
                  <strong>{user.name}</strong> ({user.id}). A permanent audit record will be
                  created immediately.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 divide-y divide-slate-100">
              <div className="px-4 py-2.5 flex justify-between">
                <span className="text-slate-500">Points Account</span>
                <span className="font-semibold text-slate-900">{accountLabel}</span>
              </div>
              <div className="px-4 py-2.5 flex justify-between">
                <span className="text-slate-500">Previous Balance</span>
                <span className="font-mono font-semibold text-slate-900">
                  {currentBalance.toLocaleString()} pts
                </span>
              </div>
              <div className="px-4 py-2.5 flex justify-between">
                <span className="text-slate-500">Points Change</span>
                <span
                  className={`font-mono font-bold ${
                    mode === 'add' ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {mode === 'add' ? `+${numericAmount.toLocaleString()}` : `-${numericAmount.toLocaleString()}`} pts
                </span>
              </div>
              <div className="px-4 py-2.5 flex justify-between bg-slate-50">
                <span className="font-semibold text-slate-700">New Balance</span>
                <span
                  className={`font-mono font-bold text-sm ${
                    account === 'platform' ? 'text-orange-600' : 'text-violet-700'
                  }`}
                >
                  {newBalance.toLocaleString()} pts
                </span>
              </div>
              <div className="px-4 py-2.5 flex justify-between">
                <span className="text-slate-500">Reason</span>
                <span className="font-semibold text-slate-900">{reason}</span>
              </div>
              {adminNotes.trim() && (
                <div className="px-4 py-2.5 flex justify-between gap-4">
                  <span className="text-slate-500 shrink-0">Admin Notes</span>
                  <span className="text-slate-800 text-right">{adminNotes.trim()}</span>
                </div>
              )}
              <div className="px-4 py-2.5 flex justify-between">
                <span className="text-slate-500">Recorded By</span>
                <span className="font-medium text-slate-800">Platform Super Admin</span>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmStep(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 font-semibold text-slate-700 cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() =>
                  onConfirmApply({
                    account,
                    mode,
                    amount: numericAmount,
                    reason,
                    adminNotes: adminNotes.trim(),
                  })
                }
                className={`px-4 py-2 rounded-lg text-white font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
                  mode === 'add'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirm & Apply</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const EditProfileModal: React.FC<{
  open: boolean;
  user: EnhancedUserRecord;
  onClose: () => void;
  onSave: (patch: Partial<EnhancedUserRecord>) => void;
}> = ({ open, user, onClose, onSave }) => {
  const [name, setName] = useState(user.name);
  const [nativeName, setNativeName] = useState(user.nativeName ?? '');
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone);
  const [city, setCity] = useState<UserCity>(user.city);
  const [district, setDistrict] = useState(user.district);
  const [language, setLanguage] = useState<UserLanguage>(user.language);
  const [bio, setBio] = useState(user.bio ?? '');

  useEffect(() => {
    if (open) {
      setName(user.name);
      setNativeName(user.nativeName ?? '');
      setEmail(user.email);
      setPhone(user.phone);
      setCity(user.city);
      setDistrict(user.district);
      setLanguage(user.language);
      setBio(user.bio ?? '');
    }
  }, [open, user]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    onSave({
      name: name.trim(),
      nativeName: nativeName.trim() || undefined,
      email: email.trim(),
      phone: phone.trim(),
      city,
      district: district.trim(),
      language,
      bio: bio.trim() || undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Edit User Profile"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-slate-900 text-sm">Edit Profile</h2>
            <p className="text-[11px] font-mono text-slate-500">{user.id}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 space-y-3.5 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="font-semibold text-slate-700">Full Name *</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">Local / Native Name</span>
              <input
                type="text"
                value={nativeName}
                onChange={(e) => setNativeName(e.target.value)}
                className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="font-semibold text-slate-700">Email *</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">Phone Number</span>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500"
              />
            </label>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="font-semibold text-slate-700">City</span>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value as UserCity)}
                className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-orange-500"
              >
                <option value="Phnom Penh">Phnom Penh</option>
                <option value="Siem Reap">Siem Reap</option>
                <option value="Sihanoukville">Sihanoukville</option>
              </select>
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">District</span>
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">Language</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as UserLanguage)}
                className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-orange-500"
              >
                <option value="en">English (EN)</option>
                <option value="zh">Chinese (ZH)</option>
                <option value="km">Khmer (KM)</option>
              </select>
            </label>
          </div>
          <label className="block">
            <span className="font-semibold text-slate-700">Bio</span>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500"
            />
          </label>
        </div>
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
          >
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
};

export const BookingDetailModal: React.FC<{
  booking: UserBookingRecord | null;
  onClose: () => void;
}> = ({ booking, onClose }) => {
  if (!booking) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-slate-900 text-sm">Booking Details</h2>
            <p className="font-mono text-[11px] text-slate-500">{booking.id}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 space-y-3 text-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <p className="font-bold text-slate-900 text-sm">{booking.merchantName}</p>
              <p className="text-slate-500 mt-0.5">{booking.productService}</p>
            </div>
            <StatusLabel status={booking.status.toLowerCase()} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-slate-400 block">Business Vertical</span>
              <p className="font-semibold text-slate-800 mt-0.5">{booking.vertical}</p>
            </div>
            <div>
              <span className="text-slate-400 block">Guests</span>
              <p className="font-semibold text-slate-800 mt-0.5">{booking.guests} guests</p>
            </div>
            <div>
              <span className="text-slate-400 block">Booking Date</span>
              <p className="font-mono text-slate-800 mt-0.5 inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                {booking.bookingDate} {booking.bookingTime}
              </p>
            </div>
            <div>
              <span className="text-slate-400 block">Created Date</span>
              <p className="font-mono text-slate-800 mt-0.5">{booking.createdDate}</p>
            </div>
            <div>
              <span className="text-slate-400 block">Amount</span>
              <p className="font-mono font-bold text-slate-900 mt-0.5">${booking.amount.toFixed(2)}</p>
            </div>
            <div>
              <span className="text-slate-400 block">Payment Method</span>
              <p className="font-semibold text-slate-800 mt-0.5 inline-flex items-center gap-1">
                <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                {booking.paymentMethod}
              </p>
            </div>
          </div>
          {booking.notes && (
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
              <span className="text-slate-400 block mb-0.5">Guest Notes</span>
              <p className="text-slate-700">{booking.notes}</p>
            </div>
          )}
        </div>
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export const ShopPreviewModal: React.FC<{
  shop: UserSavedShopRecord | null;
  onClose: () => void;
}> = ({ shop, onClose }) => {
  if (!shop) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Store className="w-4 h-4 text-orange-500" />
            <h2 className="font-display font-bold text-slate-900 text-sm">Saved Shop</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 space-y-4 text-xs">
          <div className="flex items-center gap-3.5">
            <div
              className={`w-12 h-12 rounded-xl ${shop.logoBg} text-white font-display font-bold text-base flex items-center justify-center shrink-0`}
            >
              {shop.logoInitials}
            </div>
            <div>
              <p className="font-display font-bold text-slate-900 text-base">{shop.shopName}</p>
              <p className="text-slate-500">{shop.category}</p>
            </div>
          </div>
          <p className="text-slate-700 leading-relaxed">{shop.description}</p>
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            <div>
              <span className="text-slate-400 block">Location</span>
              <p className="font-medium text-slate-800 mt-0.5 inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                {shop.location}
              </p>
            </div>
            <div>
              <span className="text-slate-400 block">Rating</span>
              <p className="font-semibold text-amber-600 mt-0.5 inline-flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {shop.rating.toFixed(1)}
              </p>
            </div>
            <div>
              <span className="text-slate-400 block">Merchant ID</span>
              <p className="font-mono text-slate-700 mt-0.5">{shop.merchantId}</p>
            </div>
            <div>
              <span className="text-slate-400 block">Date Saved</span>
              <p className="font-mono text-slate-700 mt-0.5">{shop.dateSaved}</p>
            </div>
          </div>
        </div>
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
