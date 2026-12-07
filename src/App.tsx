/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { MerchantShell } from './components/merchant/MerchantShell';
import { PlatformShell } from './components/platform/PlatformShell';
import { EcosystemSwitcher } from './components/shared/EcosystemSwitcher';
import { UserShell } from './components/user/UserShell';
import { CategoryPrototypeProvider } from './context/CategoryPrototypeContext';
import { LoyaltyPrototypeProvider } from './context/LoyaltyPrototypeContext';
import { ReportPrototypeProvider } from './context/ReportPrototypeContext';
import { TopGoProvider, useTopGo } from './context/TopGoContext';

const TopGoWorkspace: React.FC = () => {
  const { activeSystem, toastMessage } = useTopGo();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased">
      <EcosystemSwitcher />

      {activeSystem === 'user' && <UserShell />}
      {activeSystem === 'platform' && <PlatformShell />}
      {activeSystem === 'merchant' && <MerchantShell />}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 max-w-sm bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg border border-slate-700 flex items-center gap-2.5 text-xs font-medium"
        >
          <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <TopGoProvider>
      <CategoryPrototypeProvider>
        <LoyaltyPrototypeProvider>
          <ReportPrototypeProvider>
            <TopGoWorkspace />
          </ReportPrototypeProvider>
        </LoyaltyPrototypeProvider>
      </CategoryPrototypeProvider>
    </TopGoProvider>
  );
}
