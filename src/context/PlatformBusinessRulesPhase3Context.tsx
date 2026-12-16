import React, { createContext, useContext, useMemo, useState } from 'react';
import {
  INITIAL_SHARED_POLICIES,
  INITIAL_VERTICAL_RULES_MAP,
} from '../data/platformBusinessRulesPhase3Seed';
import {
  RuleConfigurationStatus,
  SharedBusinessPolicies,
  VerticalRulesBundle,
} from '../types/platformBusinessRulesPhase3';

export interface RulesMutationResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

interface PlatformBusinessRulesPhase3ContextValue {
  rulesMap: Record<string, VerticalRulesBundle>;
  verticalRulesList: VerticalRulesBundle[];
  sharedPolicies: SharedBusinessPolicies;
  getVerticalRules: (verticalId: string) => VerticalRulesBundle | undefined;
  saveVerticalDraft: (
    verticalId: string,
    bundle: VerticalRulesBundle
  ) => RulesMutationResult<VerticalRulesBundle>;
  publishVerticalRules: (
    verticalId: string,
    bundle: VerticalRulesBundle
  ) => RulesMutationResult<VerticalRulesBundle>;
  setVerticalConfigStatus: (
    verticalId: string,
    status: RuleConfigurationStatus
  ) => void;
  updateSharedPolicies: (
    next: Omit<SharedBusinessPolicies, 'lastUpdated'>
  ) => RulesMutationResult<SharedBusinessPolicies>;
}

const PlatformBusinessRulesPhase3Context =
  createContext<PlatformBusinessRulesPhase3ContextValue | null>(null);

function nowTimestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function validateBundle(bundle: VerticalRulesBundle, publishing: boolean): string | null {
  const { common } = bundle;
  if (!common.verticalName.trim()) {
    return 'Vertical Name is required.';
  }
  if (!common.description.trim()) {
    return 'Business Description is required.';
  }
  if (common.supportedLanguages.length === 0) {
    return 'Select at least one Supported Language.';
  }
  if (common.transactionModels.length === 0) {
    return 'Select at least one Business Transaction Model.';
  }
  if (publishing && common.enabledFulfillmentMethods.length === 0) {
    return 'Enable at least one Fulfillment Method before publishing this configuration.';
  }
  if (common.minAdvanceValue < 0 || common.maxAdvanceDays < 0) {
    return 'Advance time limits cannot be negative.';
  }
  if (common.cancellationDeadlineHours < 0) {
    return 'Cancellation deadline hours cannot be negative.';
  }
  if (bundle.hotel && bundle.hotel.minStayNights > bundle.hotel.maxStayNights) {
    return 'Hotel Minimum Stay cannot exceed Maximum Stay.';
  }
  if (bundle.tours && bundle.tours.minParticipants > bundle.tours.maxParticipants) {
    return 'Tours Minimum Participants cannot exceed Maximum Participants.';
  }
  return null;
}

export const PlatformBusinessRulesPhase3Provider: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => {
  const [rulesMap, setRulesMap] = useState<Record<string, VerticalRulesBundle>>(
    INITIAL_VERTICAL_RULES_MAP
  );
  const [sharedPolicies, setSharedPolicies] =
    useState<SharedBusinessPolicies>(INITIAL_SHARED_POLICIES);

  const verticalRulesList = useMemo(
    () =>
      Object.values(rulesMap).sort(
        (a, b) => a.common.displayOrder - b.common.displayOrder
      ),
    [rulesMap]
  );

  const getVerticalRules = (verticalId: string) => rulesMap[verticalId];

  const saveVerticalDraft = (
    verticalId: string,
    bundle: VerticalRulesBundle
  ): RulesMutationResult<VerticalRulesBundle> => {
    const err = validateBundle(bundle, false);
    if (err) return { ok: false, error: err };

    const ts = nowTimestamp();
    const updated: VerticalRulesBundle = {
      ...bundle,
      common: {
        ...bundle.common,
        configurationStatus: 'Draft',
        lastUpdated: ts,
      },
    };
    setRulesMap((prev) => ({ ...prev, [verticalId]: updated }));
    return { ok: true, data: updated };
  };

  const publishVerticalRules = (
    verticalId: string,
    bundle: VerticalRulesBundle
  ): RulesMutationResult<VerticalRulesBundle> => {
    const err = validateBundle(bundle, true);
    if (err) return { ok: false, error: err };

    const ts = nowTimestamp();
    const nextStatus: RuleConfigurationStatus = bundle.common.enabled
      ? 'Active'
      : 'Inactive';
    const updated: VerticalRulesBundle = {
      ...bundle,
      common: {
        ...bundle.common,
        configurationStatus: nextStatus,
        lastUpdated: ts,
      },
    };
    setRulesMap((prev) => ({ ...prev, [verticalId]: updated }));
    return { ok: true, data: updated };
  };

  const setVerticalConfigStatus = (
    verticalId: string,
    status: RuleConfigurationStatus
  ) => {
    const ts = nowTimestamp();
    setRulesMap((prev) => {
      const existing = prev[verticalId];
      if (!existing) return prev;
      return {
        ...prev,
        [verticalId]: {
          ...existing,
          common: {
            ...existing.common,
            enabled: status === 'Inactive' ? false : status === 'Active' ? true : existing.common.enabled,
            configurationStatus: status,
            lastUpdated: ts,
          },
        },
      };
    });
  };

  const updateSharedPolicies = (
    next: Omit<SharedBusinessPolicies, 'lastUpdated'>
  ): RulesMutationResult<SharedBusinessPolicies> => {
    if (next.khrExchangeRate <= 0) {
      return { ok: false, error: 'KHR Exchange Rate must be greater than 0.' };
    }
    if (next.taxRatePercent < 0 || next.taxRatePercent > 100) {
      return { ok: false, error: 'Tax rate must be between 0% and 100%.' };
    }
    if (next.autoCancelUnpaidMinutes < 1 || next.merchantConfirmationSlaMinutes < 1) {
      return { ok: false, error: 'SLA timeouts must be at least 1 minute.' };
    }
    const saved: SharedBusinessPolicies = {
      ...next,
      lastUpdated: nowTimestamp(),
    };
    setSharedPolicies(saved);
    return { ok: true, data: saved };
  };

  const value = useMemo<PlatformBusinessRulesPhase3ContextValue>(
    () => ({
      rulesMap,
      verticalRulesList,
      sharedPolicies,
      getVerticalRules,
      saveVerticalDraft,
      publishVerticalRules,
      setVerticalConfigStatus,
      updateSharedPolicies,
    }),
    [rulesMap, verticalRulesList, sharedPolicies]
  );

  return (
    <PlatformBusinessRulesPhase3Context.Provider value={value}>
      {children}
    </PlatformBusinessRulesPhase3Context.Provider>
  );
};

export function usePhase3Rules() {
  const ctx = useContext(PlatformBusinessRulesPhase3Context);
  if (!ctx) {
    throw new Error(
      'usePhase3Rules must be used inside PlatformBusinessRulesPhase3Provider'
    );
  }
  return ctx;
}
