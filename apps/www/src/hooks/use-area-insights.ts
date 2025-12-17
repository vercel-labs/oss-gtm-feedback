"use client";

import useSWR from "swr";
import useSWRMutation from "swr/mutation";

import type { AreaInsightsReport } from "@/lib/area-insights/schema";

export interface AreaInsightsResponse extends AreaInsightsReport {
  meta?: {
    durationMs: number;
    stepsUsed?: number;
    inputTokens?: number;
    outputTokens?: number;
    userId?: string;
    cached?: boolean;
    cacheKey?: string;
  };
}

const fetcher = async (url: string): Promise<AreaInsightsResponse> => {
  const response = await fetch(url);
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || "Failed to fetch insights");
  }
  return response.json();
};

const regenerateFetcher = async (
  url: string,
): Promise<AreaInsightsResponse> => {
  const response = await fetch(`${url}?refresh=true`);
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || "Failed to regenerate insights");
  }
  return response.json();
};

export function useAreaInsights(slug: string | null | undefined) {
  const key = slug ? `/api/areas/${encodeURIComponent(slug)}/insights` : null;

  const { data, error, isLoading, mutate } = useSWR<AreaInsightsResponse>(
    key,
    fetcher,
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false,
    },
  );

  const {
    trigger: regenerate,
    isMutating: isRegenerating,
    error: regenerateError,
  } = useSWRMutation<AreaInsightsResponse, Error, string | null>(
    key,
    regenerateFetcher,
    {
      // Update cache with the new data after regeneration
      populateCache: true,
      // Don't revalidate after mutation since we already have fresh data
      revalidate: false,
    },
  );

  return {
    report: data ?? null,
    generatedAt: data?.generatedAt ? new Date(data.generatedAt) : null,
    generatorUserId: data?.meta?.userId ?? null,
    isLoading,
    isRegenerating,
    error: error?.message ?? regenerateError?.message ?? null,
    regenerate: async () => {
      try {
        await regenerate();
      } catch {
        // Error is already captured in regenerateError
      }
    },
    mutate,
  };
}
