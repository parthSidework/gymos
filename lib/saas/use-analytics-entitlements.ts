"use client";

import { useEffect, useState } from "react";

type AnalyticsEntitlements = {
  basic: boolean;
  advanced: boolean;
};

type EntitlementState = {
  analytics: AnalyticsEntitlements;
  loading: boolean;
  error: string | null;
};

export function useAnalyticsEntitlements() {
  const [state, setState] = useState<EntitlementState>({
    analytics: {
      basic: false,
      advanced: false,
    },
    loading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;

    async function loadEntitlements() {
      try {
        const response = await fetch("/api/saas/entitlements", {
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.error || "Unable to verify your plan permissions."
          );
        }

        if (!result.accessAllowed) {
          throw new Error(
            "Your GymOS subscription is not currently active. Please review your subscription."
          );
        }

        if (!cancelled) {
          setState({
            analytics: result.analytics,
            loading: false,
            error: null,
          });
        }
      } catch (error) {
        if (!cancelled) {
          setState({
            analytics: {
              basic: false,
              advanced: false,
            },
            loading: false,
            error:
              error instanceof Error
                ? error.message
                : "Unable to verify your plan permissions.",
          });
        }
      }
    }

    loadEntitlements();

    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}