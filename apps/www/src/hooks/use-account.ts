"use client";

import useSWR from "swr";

import type { SfdcAccount, SfdcOpportunity } from "@feedback/db/types";

type AccountResponse = {
  success: boolean;
  account: SfdcAccount | null;
  opportunities: SfdcOpportunity[];
  message?: string;
};

const fetcher = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Failed to fetch account");

  const data: AccountResponse = await response.json();
  if (!data.success) {
    throw new Error(data.message || "Failed to fetch account");
  }
  return { account: data.account, opportunities: data.opportunities || [] };
};

export function useAccount(accountId: string | null | undefined) {
  const key = accountId
    ? `/api/accounts/${encodeURIComponent(accountId)}`
    : null;
  const { data, error, isLoading, mutate } = useSWR<{
    account: SfdcAccount | null;
    opportunities: SfdcOpportunity[];
  }>(key, fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });

  return {
    account: data?.account ?? null,
    opportunities: data?.opportunities ?? [],
    loading: isLoading,
    error: error ? (error as Error).message : null,
    mutate,
  };
}
