import React, { useState } from 'react';
import {
  BarChart3,
  Clock,
  Coins,
  FileText,
  Flame,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Settings,
  Store,
  Tag,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { TopGoLogo } from '../shared/TopGoBrand';
import {
  PlatformCampaignManagementSection,
  PlatformCmsSection,
  PlatformDashboardSection,
  PlatformMerchantManagementSection,
  PlatformReportsSection,
  PlatformUserManagementSection,
} from './PlatformCampaignSectionsA';
import {
  PlatformAuditLogsSection,
  PlatformCommentSettingsSection,
  PlatformCooldownSettingsSection,
  PlatformCouponSettingsSection,
  PlatformRankingDrawSection,
  PlatformScoreManagementSection,
  PlatformSystemSettingsSection,
} from './PlatformCampaignSectionsB';

const PLATFORM_NAV: {
  id: PlatformCmsSection;
  label: string;
  icon: React.ReactNode;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'campaigns', label: 'Campaign Management', icon: <Flame className="w-4 h-4" /> },
  { id: 'merchants', label: 'Merchant Management', icon: <Store className="w-4 h-4" /> },
  { id: 'score_rules', label: 'Score Management', icon: <Coins className="w-4 h-4" /> },
  { id: 'comment_settings', label: 'Comment Settings', icon: <MessageSquare className="w-4 h-4" /> },
  { id: 'cooldown_settings', label: 'Cooldown Settings', icon: <Clock className="w-4 h-4" /> },
  { id: 'ranking_draw', label: 'Ranking & Draw Rules', icon: <Trophy className="w-4 h-4" /> },
  { id: 'coupon_settings', label: 'Coupon Settings', icon: <Tag className="w-4 h-4" /> },
  { id: 'users', label: 'User Management', icon: <Users className="w-4 h-4" /> },
  { id: 'reports', label: 'Reports & Analytics', icon: <BarChart3 className="w-4 h-4" /> },
  { id: 'system_settings', label: 'System Settings', icon: <Settings className="w-4 h-4" /> },
  { id: 'audit_logs', label: 'Audit Logs', icon: <FileText className="w-4 h-4" /> },
];

export const PlatformCampaignCms: React.FC = () => {
  const [activeSection, setActiveSection] = useState<PlatformCmsSection>('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeNav = PLATFORM_NAV.find((item) => item.id === activeSection);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="px-5 h-14 border-b border-slate-200 flex items-center justify-between shrink-0">
        <TopGoLogo variant="orange" subtitle="Platform CMS" compact />
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close Platform CMS menu"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav aria-label="Platform CMS sidebar" className="flex-1 overflow-y-auto p-3 space-y-1">
        {PLATFORM_NAV.map((item) => {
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
              aria-label="Open Platform CMS menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-medium text-slate-500 truncate">
              Platform CMS / {activeNav?.label}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-semibold text-slate-900 leading-tight">Platform Admin</p>
              <p className="text-[11px] text-slate-500 leading-tight">Campaign Governance</p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-orange-500 text-white font-display font-bold text-xs flex items-center justify-center">
              PA
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeSection === 'dashboard' && (
            <PlatformDashboardSection onNavigate={setActiveSection} />
          )}
          {activeSection === 'campaigns' && <PlatformCampaignManagementSection />}
          {activeSection === 'merchants' && <PlatformMerchantManagementSection />}
          {activeSection === 'score_rules' && <PlatformScoreManagementSection />}
          {activeSection === 'comment_settings' && <PlatformCommentSettingsSection />}
          {activeSection === 'cooldown_settings' && <PlatformCooldownSettingsSection />}
          {activeSection === 'ranking_draw' && <PlatformRankingDrawSection />}
          {activeSection === 'coupon_settings' && <PlatformCouponSettingsSection />}
          {activeSection === 'users' && <PlatformUserManagementSection />}
          {activeSection === 'reports' && <PlatformReportsSection />}
          {activeSection === 'system_settings' && <PlatformSystemSettingsSection />}
          {activeSection === 'audit_logs' && <PlatformAuditLogsSection />}
        </main>
      </div>
    </div>
  );
};
