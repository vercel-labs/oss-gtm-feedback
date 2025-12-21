"use client";

import useSWR from "swr";

import type { Request } from "@feedback/db/types";

const fetcher = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Failed to fetch request");
  }
  const data = await response.json();
  return data.request;
};

export function useRequest(requestId: string | null | undefined) {
  const key = requestId
    ? `/api/requests/${encodeURIComponent(requestId)}`
    : null;

  const { data, error, isLoading, mutate } = useSWR<Request>(key, fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });

  return {
    request: data ?? null,
    loading: isLoading,
    error: error ? (error as Error).message : null,
    mutate,
  };
}
