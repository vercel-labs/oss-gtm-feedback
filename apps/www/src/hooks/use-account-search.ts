"use client";

import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";

import { useDebouncedCallback } from "@/hooks/use-debounced-callback";
import type { SfdcAccount } from "@feedback/db/types";

type SearchResponse = {
  count: number;
  results: SfdcAccount[];
};

const fetcher = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const data: SearchResponse = await response.json();
  return data?.results || [];
};

export function useAccountSearch(searchTerm: string) {
  const trimmed = searchTerm.trim();
  const [internalTerm, setInternalTerm] = useState(trimmed);

  const debouncedUpdate = useDebouncedCallback((next: string) => {
    setInternalTerm(next);
  }, 200);

  useEffect(() => {
    debouncedUpdate(trimmed);
  }, [trimmed, debouncedUpdate]);

  const requestKey = useMemo(() => {
    if (!internalTerm) return null;
    return `/api/search?type=account&q=${encodeURIComponent(internalTerm)}&limit=10`;
  }, [internalTerm]);

  const {
    data: accounts = [],
    error,
    isLoading,
    mutate,
  } = useSWR<SfdcAccount[]>(requestKey, fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
    keepPreviousData: true,
  });

  return {
    accounts,
    loading: isLoading,
    error: error ? (error as Error).message : null,
    mutate,
    hasResults: accounts.length > 0,
  };
}
