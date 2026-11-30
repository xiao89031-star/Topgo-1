import React from 'react';
import { ShieldCheck, Smartphone, Store } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { ActiveSystem } from '../../types/topgo';

export const EcosystemSwitcher: React.FC = () => {
  const {
    activeSystem,
    setActiveSystem,
    state,
    activeMerchantId,
    setActiveMerchantId,
  } = useTopGo();

  const tabs: { id: ActiveSystem; label: string; icon: React.ReactNode; activeClass: string }[] = [
    {
      id: 'user',
      label: 'User Side',
      icon: <Smartphone className="w-3.5 h-3.5" />,
      activeClass: 'bg-green-600 text-white shadow-xs',
    },
    {
      id: 'platform',
      label: 'Platform CMS',
      icon: <ShieldCheck className="w-3.5 h-3.5" />,
      activeClass: 'bg-orange-500 text-white shadow-xs',
    },
    {
      id: 'merchant',
      label: 'Merchant CMS',
      icon: <Store className="w-3.5 h-3.5" />,
      activeClass: 'bg-orange-500 text-white shadow-xs',
    },
  ];

  return (
    <div
      className="bg-slate-900 text-slate-200 border-b border-slate-800 px-3 sm:px-5 h-11 flex items-center justify-between gap-3"
      role="region"
      aria-label="TopGo Ecosystem Switcher"
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className="hidden md:inline text-xs font-medium text-slate-400 whitespace-nowrap">
          TopGo Ecosystem
        </span>
        <div
          className="flex items-center gap-1 bg-slate-800/90 p-0.5 rounded-lg"
          role="tablist"
          aria-label="Switch TopGo system"
        >
          {tabs.map((tab) => {
            const isActive = activeSystem === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveSystem(tab.id)}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? tab.activeClass
                    : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {activeSystem === 'merchant' && (
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <span className="hidden sm:inline text-slate-400 whitespace-nowrap">
              Active Store:
            </span>
            <select
              aria-label="Select active merchant store"
              value={activeMerchantId}
              onChange={(e) => setActiveMerchantId(e.target.value)}
              className="bg-slate-800 text-white border border-slate-700 rounded-md px-2 py-1 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-orange-500 max-w-[180px] sm:max-w-[220px]"
            >
              {state.merchants.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <span className="hidden lg:inline text-[11px] text-slate-400 whitespace-nowrap">
          Shared Live Prototype State
        </span>
      </div>
    </div>
  );
};
