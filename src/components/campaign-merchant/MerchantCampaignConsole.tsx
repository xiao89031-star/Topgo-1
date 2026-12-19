import React, { useState } from 'react';
import {
  Award,
  Flame,
  LayoutDashboard,
  Menu,
  PlusCircle,
  QrCode,
  Settings,
  Sliders,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useCampaignRewards } from '../../context/CampaignRewardsContext';
import { TopGoLogo } from '../shared/TopGoBrand';
import {
  MerchantCouponRedemptionSection,
  MerchantDashboardSection,
  MerchantMyCampaignsSection,
  MerchantParticipantsLeaderboardSection,
  MerchantStaffManagementSection,
  MerchantStoreSettingsSection,
  MerchantWinnerManagementSection,
} from './MerchantCampaignSections';
import {
  MerchantCreateCampaignWizard,
  MerchantPrizeConfigurationSection,
} from './MerchantCampaignWizard';

export type MerchantConsoleSection =
  | 'dashboard'
  | 'campaigns'
  | 'create_campaign'
  | 'prize_config'
  | 'participants'
  | 'winners'
  | 'redemption'
  | 'staff'
  | 'store_settings';

const MERCHANT_NAV: {
  id: MerchantConsoleSection;
  label: string;
  icon: React.ReactNode;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'campaigns', label: 'My Campaigns', icon: <Flame className="w-4 h-4" /> },
  { id: 'create_campaign', label: 'Create Campaign', icon: <PlusCircle className="w-4 h-4" /> },
  { id: 'prize_config', label: 'Prize Configuration', icon: <Sliders className="w-4 h-4" /> },
  { id: 'participants', label: 'Participants & Leaderboard', icon: <Trophy className="w-4 h-4" /> },
  { id: 'winners', label: 'Winner Management', icon: <Award className="w-4 h-4" /> },
  { id: 'redemption', label: 'Coupon Redemption', icon: <QrCode className="w-4 h-4" /> },
  { id: 'staff', label: 'Staff Management', icon: <Users className="w-4 h-4" /> },
  { id: 'store_settings', label: 'Store Settings', icon: <Settings className="w-4 h-4" /> },
];

export const MerchantCampaignConsole: React.FC = () => {
  const { activeMerchant } = useCampaignRewards();
  const [activeSection, setActiveSection] = useState<MerchantConsoleSection>('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeNav = MERCHANT_NAV.find((n) => n.id === activeSection);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="px-5 h-14 border-b border-slate-200 flex items-center justify-between shrink-0">
        <TopGoLogo variant="orange" subtitle="Merchant Console" compact />
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close Merchant Console menu"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav aria-label="Merchant Console sidebar" className="flex-1 overflow-y-auto p-3 space-y-1">
        {MERCHANT_NAV.map((item) => {
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveSection(item.id);
                setMobileOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-orange-500 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-44px)] bg-slate-100/75 flex">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-[calc(100vh-44px)]">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex bg-slate-900/45">
          <div className="w-72 h-full">{sidebarContent}</div>
          <div className="flex-1" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open Merchant Console menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-medium text-slate-500 truncate">
              Merchant Console / {activeNav?.label}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-semibold text-slate-900 leading-tight">
                {activeMerchant.name}
              </p>
              <p className="text-[11px] text-slate-500 leading-tight">
                {activeMerchant.category}
              </p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-orange-500 text-white font-display font-bold text-xs flex items-center justify-center">
              {activeMerchant.name.slice(0, 2).toUpperCase()}
            </div>
          </div>
        </header>

        <main key={activeMerchant.id} className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeSection === 'dashboard' && (
            <MerchantDashboardSection onNavigate={setActiveSection} />
          )}
          {activeSection === 'campaigns' && (
            <MerchantMyCampaignsSection onNavigate={setActiveSection} />
          )}
          {activeSection === 'create_campaign' && (
            <MerchantCreateCampaignWizard
              onCompleted={() => setActiveSection('campaigns')}
            />
          )}
          {activeSection === 'prize_config' && <MerchantPrizeConfigurationSection />}
          {activeSection === 'participants' && (
            <MerchantParticipantsLeaderboardSection />
          )}
          {activeSection === 'winners' && <MerchantWinnerManagementSection />}
          {activeSection === 'redemption' && <MerchantCouponRedemptionSection />}
          {activeSection === 'staff' && <MerchantStaffManagementSection />}
          {activeSection === 'store_settings' && (
            <MerchantStoreSettingsSection key={activeMerchant.id} />
          )}
        </main>
      </div>
    </div>
  );
};
