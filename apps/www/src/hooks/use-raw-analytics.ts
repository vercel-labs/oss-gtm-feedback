"use client";

import useSWR from "swr";

import type { RawAreaAnalytics } from "@/lib/queries/analytics";

const fetcher = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Failed to fetch analytics");
  }
  return response.json();
};

export function useRawAnalytics(slug: string | null | undefined) {
  const key = slug
    ? `/api/areas/${encodeURIComponent(slug)}/analytics/raw`
    : null;

  const { data, error, isLoading, mutate } = useSWR<RawAreaAnalytics>(
    key,
    fetcher,
    { revalidateOnFocus: false, shouldRetryOnError: false },
  );

  return {
    data: data ?? null,
    isLoading,
    error: error ? (error as Error).message : null,
    mutate,
  };
}
