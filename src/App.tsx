/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { MerchantShell } from './components/merchant/MerchantShell';
import { PlatformShell } from './components/platform/PlatformShell';
import { EcosystemSwitcher } from './components/shared/EcosystemSwitcher';
import { UserShell } from './components/user/UserShell';
import { CategoryPrototypeProvider } from './context/CategoryPrototypeContext';
import { HomepageBuilderPrototypeProvider } from './context/HomepageBuilderPrototypeContext';
import { LoyaltyPrototypeProvider } from './context/LoyaltyPrototypeContext';
import { ReportPrototypeProvider } from './context/ReportPrototypeContext';
import { TopGoProvider, useTopGo } from './context/TopGoContext';
import { VisualHomepageBuilderProvider } from './context/VisualHomepageBuilderContext';
import { PlatformConfigPhase1Provider } from './context/PlatformConfigPhase1Context';
import { PlatformCatalogPhase2Provider } from './context/PlatformCatalogPhase2Context';
import { PlatformBusinessRulesPhase3Provider } from './context/PlatformBusinessRulesPhase3Context';
import { PlatformTransactionPhase4Provider } from './context/PlatformTransactionPhase4Context';
import { CampaignRewardsProvider } from './context/CampaignRewardsContext';
import { getShareAccessFromUrl } from './utils/shareAccess';

const TopGoWorkspace: React.FC = () => {
  const { activeSystem, toastMessage } = useTopGo();
  const shareAccess = useMemo(() => getShareAccessFromUrl(), []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased">
      {!shareAccess.locked && <EcosystemSwitcher />}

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
            <HomepageBuilderPrototypeProvider>
              <VisualHomepageBuilderProvider>
                <PlatformConfigPhase1Provider>
                  <PlatformCatalogPhase2Provider>
                    <PlatformBusinessRulesPhase3Provider>
                      <PlatformTransactionPhase4Provider>
                        <CampaignRewardsProvider>
                          <TopGoWorkspace />
                        </CampaignRewardsProvider>
                      </PlatformTransactionPhase4Provider>
                    </PlatformBusinessRulesPhase3Provider>
                  </PlatformCatalogPhase2Provider>
                </PlatformConfigPhase1Provider>
              </VisualHomepageBuilderProvider>
            </HomepageBuilderPrototypeProvider>
          </ReportPrototypeProvider>
        </LoyaltyPrototypeProvider>
      </CategoryPrototypeProvider>
    </TopGoProvider>
  );
}
