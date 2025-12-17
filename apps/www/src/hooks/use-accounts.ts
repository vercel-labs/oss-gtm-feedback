import useSWR from "swr";

import type { SfdcAccount, SfdcOpportunity } from "@feedback/db/types";

const fetcher = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Failed to fetch");
  return response.json();
};

const accountsFetcher = async (
  accountIds: string[],
): Promise<{
  [accountId: string]: {
    account: SfdcAccount | null;
    opportunities: SfdcOpportunity[];
  };
}> => {
  if (accountIds.length === 0) return {};

  const promises = accountIds.map(async (id) => {
    try {
      const data = await fetcher(`/api/accounts/${encodeURIComponent(id)}`);
      return { id, data };
    } catch {
      return { id, data: { account: null, opportunities: [] } };
    }
  });

  const results = await Promise.all(promises);
  const accountsData: {
    [accountId: string]: {
      account: SfdcAccount | null;
      opportunities: SfdcOpportunity[];
    };
  } = {};

  results.forEach(({ id, data }) => {
    accountsData[id] = data;
  });

  return accountsData;
};

export function useAccounts(accountIds: string[]) {
  const { data, error, isLoading, mutate } = useSWR(
    accountIds.length > 0 ? ["accounts", ...accountIds.sort()] : null,
    () => accountsFetcher(accountIds),
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false,
      dedupingInterval: 60000, // 1 minute
    },
  );

  return {
    accounts: data || {},
    loading: isLoading,
    error: error ? (error as Error).message : null,
    mutate,
  };
}
