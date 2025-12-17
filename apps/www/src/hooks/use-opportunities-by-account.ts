import { useMemo } from "react";
import useSWR from "swr";

import type { SfdcOpportunity } from "@feedback/db/types";

type OpportunitiesApiResponse = {
  success: boolean;
  opportunities: Array<
    Pick<SfdcOpportunity, "id" | "name" | "arr" | "stage"> & {
      closeDate: string | Date;
    }
  >;
  message?: string;
};

const fetcher = async (url: string) => {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const data: OpportunitiesApiResponse = await response.json();

  if (!data.success) {
    throw new Error(data.message || "Failed to fetch opportunities");
  }

  return data.opportunities.map((opportunity) => ({
    ...opportunity,
    closeDate:
      opportunity.closeDate instanceof Date
        ? opportunity.closeDate
        : new Date(opportunity.closeDate),
  })) as SfdcOpportunity[];
};

export function useOpportunitiesByAccount(accountId?: string | null) {
  const requestKey = useMemo(() => {
    if (!accountId) {
      return null;
    }

    return `/api/accounts/${encodeURIComponent(accountId)}/opportunities`;
  }, [accountId]);

  const {
    data: opportunities = [],
    error,
    isLoading,
    isValidating,
  } = useSWR<SfdcOpportunity[]>(requestKey, fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
    keepPreviousData: true,
  });

  return {
    opportunities,
    loading: requestKey ? isLoading || isValidating : false,
    error: error instanceof Error ? error.message : null,
  };
}
