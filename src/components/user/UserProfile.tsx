import React, { useState } from 'react';
import {
  Bell,
  Calendar,
  Globe,
  Heart,
  HelpCircle,
  MessageSquare,
  Settings,
  Star,
  Ticket,
  User,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { LANGUAGE_LABELS } from '../../logic/i18n';
import { Language } from '../../types/topgo';
import { SafeImage, StatusLabel } from '../shared/TopGoBrand';

type ProfileSection =
  | 'overview'
  | 'saved'
  | 'reviews'
  | 'notifications'
  | 'language'
  | 'account'
  | 'help';

export const UserProfile: React.FC<{
  onSelectMerchant: (id: string) => void;
  onGoBookings: () => void;
  onGoDeals: () => void;
}> = ({ onSelectMerchant, onGoBookings, onGoDeals }) => {
  const {
    state,
    language,
    setLanguage,
    updateCurrentUserProfile,
    toggleSavedShop,
    markNotificationRead,
    markAllNotificationsRead,
    showToast,
  } = useTopGo();

  const [section, setSection] = useState<ProfileSection>('overview');
  const currentUser =
    state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];

  const [name, setName] = useState(currentUser.name);
  const [email, setEmail] = useState(currentUser.email);
  const [phone, setPhone] = useState(currentUser.phone);
  const [city, setCity] = useState(currentUser.city);
  const [supportMsg, setSupportMsg] = useState('');

  const savedShops = state.merchants.filter((m) =>
    currentUser.savedShopIds.includes(m.id)
  );
  const myReviews = state.reviews.filter((r) => r.userId === currentUser.id);
  const myBookings = state.bookings.filter((b) => b.userId === currentUser.id);
  const myVouchers = state.vouchers.filter((v) => v.userId === currentUser.id);

  const menuItems: { id: ProfileSection; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'My Profile', icon: <User className="w-4 h-4" /> },
    { id: 'saved', label: `Saved Shops (${savedShops.length})`, icon: <Heart className="w-4 h-4" /> },
    { id: 'reviews', label: `My Reviews (${myReviews.length})`, icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
    { id: 'language', label: 'Language Settings', icon: <Globe className="w-4 h-4" /> },
    { id: 'account', label: 'Account Settings', icon: <Settings className="w-4 h-4" /> },
    { id: 'help', label: 'Help & Support', icon: <HelpCircle className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 pb-24 md:pb-12">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Left Navigation Card */}
        <aside className="md:col-span-4 lg:col-span-3 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-green-600 text-white font-display font-bold text-lg flex items-center justify-center shrink-0">
                {currentUser.name
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)}
              </div>
              <div className="min-w-0">
                <h1 className="font-display font-bold text-slate-900 text-base truncate">
                  {currentUser.name}
                </h1>
                <p className="text-xs text-slate-500 truncate">{currentUser.email}</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-4 mt-4 border-t border-slate-100 text-center tabular-nums">
              <button
                type="button"
                onClick={onGoBookings}
                className="p-2 rounded-xl hover:bg-slate-50 cursor-pointer"
              >
                <p className="font-display font-bold text-slate-900 text-base">
                  {myBookings.length}
                </p>
                <p className="text-[11px] text-slate-500">Bookings</p>
              </button>
              <button
                type="button"
                onClick={onGoDeals}
                className="p-2 rounded-xl hover:bg-slate-50 cursor-pointer"
              >
                <p className="font-display font-bold text-slate-900 text-base">
                  {myVouchers.length}
                </p>
                <p className="text-[11px] text-slate-500">My Deals</p>
              </button>
              <button
                type="button"
                onClick={() => setSection('saved')}
                className="p-2 rounded-xl hover:bg-slate-50 cursor-pointer"
              >
                <p className="font-display font-bold text-slate-900 text-base">
                  {savedShops.length}
                </p>
                <p className="text-[11px] text-slate-500">Saved</p>
              </button>
            </div>
          </div>

          <nav
            aria-label="Profile navigation"
            className="bg-white rounded-2xl border border-slate-200 p-2 space-y-0.5"
          >
            {menuItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  section === item.id
                    ? 'bg-green-50 text-green-800 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Profile Panel */}
        <section className="md:col-span-8 lg:col-span-9 bg-white rounded-2xl border border-slate-200 p-6">
          {section === 'overview' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-xl">
                  My Profile
                </h2>
                <p className="text-sm text-slate-500 mt-0.5">
                  Member since {currentUser.joinedAt} · {currentUser.city}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={onGoBookings}
                  className="p-4 rounded-xl border border-slate-200 hover:border-green-500 text-left flex items-center gap-3.5 cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-green-50 text-green-700 flex items-center justify-center">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-display font-bold text-slate-900 text-sm">
                      My Bookings ({myBookings.length})
                    </p>
                    <p className="text-xs text-slate-500">
                      View upcoming reservations and live status
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={onGoDeals}
                  className="p-4 rounded-xl border border-slate-200 hover:border-green-500 text-left flex items-center gap-3.5 cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-green-50 text-green-700 flex items-center justify-center">
                    <Ticket className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-display font-bold text-slate-900 text-sm">
                      My Deals & Vouchers ({myVouchers.length})
                    </p>
                    <p className="text-xs text-slate-500">
                      Access QR codes and check redemption history
                    </p>
                  </div>
                </button>
              </div>
              <div className="pt-4 border-t border-slate-100 space-y-2 text-sm">
                <p className="font-semibold text-slate-900">Recent Bookings</p>
                {myBookings.slice(0, 3).map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0 text-xs"
                  >
                    <span className="font-medium text-slate-800">
                      {state.merchants.find((m) => m.id === b.merchantId)?.name} · {b.date}{' '}
                      {b.time}
                    </span>
                    <StatusLabel status={b.status} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === 'saved' && (
            <div className="space-y-4">
              <h2 className="font-display font-bold text-slate-900 text-xl">
                Saved Shops
              </h2>
              {savedShops.length === 0 ? (
                <p className="text-sm text-slate-500">You have no saved shops yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {savedShops.map((m) => {
                    const cover =
                      m.photos.find((p) => p.id === m.coverPhotoId)?.url ??
                      m.photos[0]?.url;
                    return (
                      <div
                        key={m.id}
                        className="flex gap-3 p-3 rounded-xl border border-slate-200"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectMerchant(m.id)}
                          className="w-20 h-20 rounded-lg overflow-hidden shrink-0 cursor-pointer"
                        >
                          <SafeImage src={cover} alt={m.name} />
                        </button>
                        <div className="min-w-0 flex-1 flex flex-col justify-between">
                          <div>
                            <button
                              type="button"
                              onClick={() => onSelectMerchant(m.id)}
                              className="font-display font-bold text-sm text-slate-900 hover:text-green-700 truncate block cursor-pointer"
                            >
                              {m.name}
                            </button>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {m.district} · {m.rating.toFixed(1)}★
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleSavedShop(m.id)}
                            className="text-xs font-semibold text-rose-600 hover:text-rose-700 self-start cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {section === 'reviews' && (
            <div className="space-y-4">
              <h2 className="font-display font-bold text-slate-900 text-xl">
                My Reviews
              </h2>
              {myReviews.length === 0 ? (
                <p className="text-sm text-slate-500">No reviews submitted yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {myReviews.map((rev) => {
                    const shop = state.merchants.find((m) => m.id === rev.merchantId);
                    return (
                      <div key={rev.id} className="py-4 first:pt-0 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() => shop && onSelectMerchant(shop.id)}
                            className="font-display font-bold text-sm text-slate-900 hover:text-green-700 cursor-pointer"
                          >
                            {shop?.name ?? rev.merchantId}
                          </button>
                          <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            {rev.rating}.0
                          </span>
                        </div>
                        <p className="text-sm text-slate-700">{rev.comment}</p>
                        <p className="text-xs text-slate-400">{rev.createdAt}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {section === 'notifications' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-slate-900 text-xl">
                  Notifications
                </h2>
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="text-xs font-semibold text-green-700 hover:text-green-800 cursor-pointer"
                >
                  Mark all read
                </button>
              </div>
              <div className="divide-y divide-slate-100">
                {state.notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`py-3.5 flex items-start justify-between gap-4 ${
                      !n.read ? 'bg-green-50/40 -mx-3 px-3 rounded-xl' : ''
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                      <p className="text-xs text-slate-600 mt-0.5">{n.body}</p>
                      <p className="text-[11px] text-slate-400 mt-1">{n.createdAt}</p>
                    </div>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className="text-xs font-semibold text-green-700 whitespace-nowrap cursor-pointer"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === 'language' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-xl">
                  Language Settings
                </h2>
                <p className="text-sm text-slate-500 mt-0.5">
                  Switch interface and Platform-managed category labels across English, Chinese, and Khmer
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(['en', 'zh', 'km'] as Language[]).map((langCode) => (
                  <button
                    key={langCode}
                    type="button"
                    onClick={() => {
                      setLanguage(langCode);
                      showToast(`Language switched to ${LANGUAGE_LABELS[langCode]}.`);
                    }}
                    className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                      language === langCode
                        ? 'border-green-600 bg-green-50/60'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <p className="font-display font-bold text-slate-900 text-base">
                      {LANGUAGE_LABELS[langCode]}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {langCode === 'en'
                        ? 'Default International'
                        : langCode === 'zh'
                        ? '简体中文'
                        : 'ភាសាខ្មែរ'}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {section === 'account' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateCurrentUserProfile({ name, email, phone, city });
                showToast('Account settings saved.');
              }}
              className="space-y-4 max-w-lg"
            >
              <h2 className="font-display font-bold text-slate-900 text-xl">
                Account Settings
              </h2>
              <label className="block text-xs font-medium text-slate-700">
                Full Name
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="mt-1 w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
                />
              </label>
              <label className="block text-xs font-medium text-slate-700">
                Email
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="mt-1 w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
                />
              </label>
              <label className="block text-xs font-medium text-slate-700">
                Phone Number
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  className="mt-1 w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
                />
              </label>
              <label className="block text-xs font-medium text-slate-700">
                Default City
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1 w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
                >
                  {state.platformSettings.locations.map((loc) => (
                    <option key={loc.id} value={loc.city}>
                      {loc.city}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="submit"
                className="px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-xl cursor-pointer"
              >
                Save Changes
              </button>
            </form>
          )}

          {section === 'help' && (
            <div className="space-y-5 max-w-xl">
              <h2 className="font-display font-bold text-slate-900 text-xl">
                Help & Support
              </h2>
              <div className="space-y-3 text-sm">
                <div className="p-4 rounded-xl bg-slate-50">
                  <p className="font-semibold text-slate-900">
                    How do I redeem a Group Deal voucher?
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    Open Group Deals → My Deals, tap View Voucher, and show your code to
                    the merchant. Staff redeem it directly from Merchant CMS.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50">
                  <p className="font-semibold text-slate-900">
                    How are Verified Review Tags created?
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    Review Tags are aggregated strictly from approved customer reviews
                    once a keyword reaches the platform minimum mention threshold.
                  </p>
                </div>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!supportMsg.trim()) return;
                  setSupportMsg('');
                  showToast('Support ticket submitted to TopGo Customer Care.');
                }}
                className="space-y-3 pt-2 border-t border-slate-100"
              >
                <label className="block text-xs font-medium text-slate-700">
                  Contact Support ({state.platformSettings.supportEmail})
                  <textarea
                    rows={3}
                    value={supportMsg}
                    onChange={(e) => setSupportMsg(e.target.value)}
                    placeholder="Describe how our team can help..."
                    className="mt-1 w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
                  />
                </label>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-xl cursor-pointer"
                >
                  Send Message
                </button>
              </form>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
