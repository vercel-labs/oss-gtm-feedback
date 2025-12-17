"use client";

import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";

import { useDebouncedCallback } from "@/hooks/use-debounced-callback";
import type { SfdcAccount, SfdcOpportunity } from "@feedback/db/types";

type SnowflakeSearchResponse = {
  accounts: {
    type: "account";
    data: SfdcAccount[];
  };
  opportunities: {
    type: "opportunity";
    data: SfdcOpportunity[];
  };
};

const fetcher = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const data: SnowflakeSearchResponse = await response.json();
  return data?.accounts?.data || [];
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
    return `/api/search/snowflake?q=${encodeURIComponent(internalTerm)}`;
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
