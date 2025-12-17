"use server";

import { SERVER_ENV } from "../env.server";

export interface SalesforceAccountDetails {
  id: string;
  industry: string | null;
  territory: string | null;
  segment: string | null;
  subSegment: string | null;
  region: string | null;
  salesType: string | null;
}

interface VercelforceQueryResult {
  id: string;
  success: boolean;
  data: Array<Record<string, unknown>>;
  rowCount: number;
  truncated: boolean;
}

interface VercelforceResponse {
  results: VercelforceQueryResult[];
  summary: {
    total: number;
    successful: number;
    failed: number;
  };
}

/**
 * Fetches account details from Snowflake (via vercelforce API) for segment analysis.
 * Returns industry, territory, segment, region, and sub-segment for each account.
 */
export async function getAccountSegmentDetails(
  accountIds: string[],
): Promise<Map<string, SalesforceAccountDetails>> {
  if (accountIds.length === 0) {
    return new Map();
  }

  const bypassToken = SERVER_ENV.VERCELFORCE_BYPASS;
  if (!bypassToken) {
    console.warn(
      "[getAccountSegmentDetails] VERCELFORCE_BYPASS env not set, skipping Snowflake fetch",
    );
    return new Map();
  }

  const idList = accountIds.map((id) => `'${id}'`).join(",");
  // Query format matches Verceforce Snowflake API expectations
  const query = `Select id as account_id, industry, segment_for_snowflake_c, sub_segment_c, Suggested_Territory_c, TERRITORY_OVERRIDE_C, region_c, region_override_c From dwh_raw.salesforce_v2.account where id IN (${idList})`;

  try {
    const res = await fetch("https://vercelforce.com/api/snowflake", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-vercel-protection-bypass": bypassToken,
      },
      body: JSON.stringify({ queries: [query] }),
    });

    if (!res.ok) {
      console.error(
        "[getAccountSegmentDetails] Snowflake API error:",
        res.status,
        res.statusText,
      );
      return new Map();
    }

    const response: VercelforceResponse = await res.json();

    const queryResult = response.results?.[0];
    if (!queryResult?.success) {
      console.error(
        "[getAccountSegmentDetails] Snowflake query failed:",
        queryResult,
      );
      return new Map();
    }

    const accountMap = new Map<string, SalesforceAccountDetails>();
    const rows = queryResult.data ?? [];

    for (const row of rows) {
      const accountId = row.ACCOUNT_ID as string;
      if (!accountId) continue;

      // Use territory override if present, otherwise suggested territory
      const territory =
        (row.TERRITORY_OVERRIDE_C as string) ||
        (row.SUGGESTED_TERRITORY_C as string) ||
        null;

      // Use region override if present, otherwise region
      const region =
        (row.REGION_OVERRIDE_C as string) || (row.REGION_C as string) || null;

      accountMap.set(accountId, {
        id: accountId,
        industry: (row.INDUSTRY as string) ?? null,
        territory,
        segment: (row.SEGMENT_FOR_SNOWFLAKE_C as string) ?? null,
        subSegment: (row.SUB_SEGMENT_C as string) ?? null,
        region,
        salesType: null, // Not available in this query
      });
    }

    return accountMap;
  } catch (error) {
    console.error(
      "[getAccountSegmentDetails] Failed to fetch from Snowflake:",
      error,
    );
    return new Map();
  }
}
