import { areaInsightsAgent } from "@feedback/ai/area-insights";
import { redis } from "@feedback/redis";

import { computeArrForAccounts, loadAreaInsightsContext } from "./context";

type CachedAreaInsightsReport = {
  areaId: string;
  slug: string;
  generatedAt: string;
  sections: unknown[];
  meta?: {
    durationMs: number;
    stepsUsed?: number;
    inputTokens?: number;
    outputTokens?: number;
    userId?: string;
    message?: string;
  };
};

export interface GenerateAreaInsightsResult {
  success: boolean;
  slug: string;
  hasOpenRequests: boolean;
  durationMs: number;
  report?: {
    areaId: string;
    slug: string;
    generatedAt: string;
    sections: unknown[];
    meta: {
      durationMs: number;
      stepsUsed?: number;
      inputTokens?: number;
      outputTokens?: number;
      cached?: boolean;
      userId: string;
      message?: string;
    };
  };
  error?: string;
}

/**
 * Generate and cache area insights for a single product area.
 * This utility is used by both the API route and the cron workflow.
 */
export async function generateAndCacheAreaInsights({
  slug,
  userId,
}: {
  slug: string;
  userId: string;
}): Promise<GenerateAreaInsightsResult> {
  const startTime = Date.now();

  try {
    const context = await loadAreaInsightsContext(slug);

    if (!context) {
      return {
        success: false,
        slug,
        hasOpenRequests: false,
        durationMs: Date.now() - startTime,
        error: "Area not found",
      };
    }

    if (context.openRequests.length === 0) {
      const emptyReport = {
        areaId: context.areaId,
        slug: context.areaSlug,
        generatedAt: new Date().toISOString(),
        sections: [] as unknown[],
        meta: {
          message: "No open requests for this area",
          durationMs: Date.now() - startTime,
          userId,
        },
      };
      const dateStr = new Date().toISOString().split("T")[0];
      await redis.set(`area-insights:${slug}:${dateStr}`, emptyReport, {
        ex: 86400,
      });
      return {
        success: true,
        slug,
        hasOpenRequests: false,
        durationMs: Date.now() - startTime,
        report: emptyReport,
      };
    }

    const requestsWithMetrics = context.openRequests.map((request) => {
      const entries = context.entriesByRequestId.get(request.id) ?? [];
      const accountIds = new Set(entries.map((e) => e.accountId));
      const arr = computeArrForAccounts(accountIds, context.accountsById);

      const severityMix = { high: 0, medium: 0, low: 0 };
      let hasEnterpriseAccount = false;

      for (const entry of entries) {
        severityMix[entry.severity]++;
        const account = context.accountsById.get(entry.accountId);
        if (account?.isEnterprise) {
          hasEnterpriseAccount = true;
        }
      }

      return {
        id: request.id,
        slug: request.slug || request.id,
        title: request.title,
        description: request.description.slice(0, 200),
        entryCount: entries.length,
        arr,
        severityMix,
        hasEnterpriseAccount,
        accountCount: accountIds.size,
      };
    });

    requestsWithMetrics.sort((a, b) => b.arr - a.arr);

    // Segment stats maps for high-severity entries
    const regionStats = new Map<
      string,
      { count: number; arr: number; accounts: Set<string> }
    >();
    const industryStats = new Map<
      string,
      { count: number; arr: number; accounts: Set<string> }
    >();
    const territoryStats = new Map<
      string,
      { count: number; arr: number; accounts: Set<string> }
    >();
    const segmentStats = new Map<
      string,
      { count: number; arr: number; accounts: Set<string> }
    >();
    const enterpriseStats = { count: 0, arr: 0, accounts: new Set<string>() };

    // Helper to add entry to a segment stats map
    const addToStats = (
      map: Map<string, { count: number; arr: number; accounts: Set<string> }>,
      key: string,
      account: { id: string; arr: number | null },
    ) => {
      const data = map.get(key) ?? {
        count: 0,
        arr: 0,
        accounts: new Set<string>(),
      };
      data.count++;
      if (!data.accounts.has(account.id)) {
        data.accounts.add(account.id);
        data.arr += account.arr ?? 0;
      }
      map.set(key, data);
    };

    for (const entry of context.allEntries) {
      if (entry.severity !== "high") continue;
      const account = context.accountsById.get(entry.accountId);
      if (!account) continue;

      // Region (prefer Snowflake-derived, fallback to local DB)
      const region = account.region || account.regionName || "Unknown";
      addToStats(regionStats, region, account);

      // Industry (from Verceforce/Snowflake)
      if (account.industry) {
        addToStats(industryStats, account.industry, account);
      }

      // Territory (from Verceforce/Snowflake)
      if (account.territory) {
        addToStats(territoryStats, account.territory, account);
      }

      // Segment e.g. "Mid Market" (from Verceforce/Snowflake)
      if (account.segment) {
        addToStats(segmentStats, account.segment, account);
      }

      // Enterprise status
      if (account.isEnterprise) {
        enterpriseStats.count++;
        if (!enterpriseStats.accounts.has(account.id)) {
          enterpriseStats.accounts.add(account.id);
          enterpriseStats.arr += account.arr ?? 0;
        }
      }
    }

    // Helper to format stats map for prompt
    const formatStats = (
      map: Map<string, { count: number; arr: number; accounts: Set<string> }>,
      limit = 5,
    ) =>
      Array.from(map.entries())
        .sort((a, b) => b[1].arr - a[1].arr)
        .slice(0, limit)
        .map(
          ([name, data]) =>
            `${name}: ${data.count} entries, $${Math.round(data.arr / 1000)}k ARR, ${data.accounts.size} accounts`,
        )
        .join("\n");

    const dealbreakers = requestsWithMetrics.filter(
      (r) => r.severityMix.high > 0 && r.hasEnterpriseAccount,
    );

    const dataSummary = `
## Area: ${context.areaName} (slug: ${context.areaSlug}, areaId: ${context.areaId})

### Summary
- Total open requests: ${context.openRequests.length}
- Total entries: ${context.allEntries.length}
- Unique accounts: ${context.accountsById.size}

### Dealbreakers (High Severity + Enterprise)
Count: ${dealbreakers.length}
Total ARR at Risk: $${Math.round(dealbreakers.reduce((sum, d) => sum + d.arr, 0) / 1000)}k
Top Items:
${dealbreakers
  .slice(0, 5)
  .map(
    (d, i) =>
      `${i + 1}. [slug: ${d.slug}] "${d.title}" - $${Math.round(d.arr / 1000)}k ARR, ${d.entryCount} entries`,
  )
  .join("\n")}

### Severity Distribution
- High severity entries: ${context.allEntries.filter((e) => e.severity === "high").length}
- Medium severity entries: ${context.allEntries.filter((e) => e.severity === "medium").length}
- Low severity entries: ${context.allEntries.filter((e) => e.severity === "low").length}

### High Severity by Segment
Enterprise accounts: ${enterpriseStats.count} entries, $${Math.round(enterpriseStats.arr / 1000)}k ARR, ${enterpriseStats.accounts.size} accounts

By Segment (from Salesforce):
${formatStats(segmentStats) || "No segment data available"}

By Industry:
${formatStats(industryStats) || "No industry data available"}

By Territory:
${formatStats(territoryStats) || "No territory data available"}

By Region:
${formatStats(regionStats) || "No region data available"}

### Top Requests by ARR (use these exact slugs when referencing requests)
${requestsWithMetrics
  .slice(0, 15)
  .map(
    (r, i) =>
      `${i + 1}. [slug: ${r.slug}] "${r.title}" - $${Math.round(r.arr / 1000)}k ARR, ${r.entryCount} entries, severity: ${r.severityMix.high}H/${r.severityMix.medium}M/${r.severityMix.low}L`,
  )
  .join("\n")}

### All Request Slugs and Titles (reference for themes)
${requestsWithMetrics.map((r) => `- ${r.slug}: "${r.title}"`).join("\n")}
`;

    const result = await areaInsightsAgent.generate({
      prompt: `Analyze the following product area data and generate an insights report.

Use these exact values in the output:
- areaId: "${context.areaId}"
- slug: "${context.areaSlug}"
- generatedAt: "${new Date().toISOString()}"

${dataSummary}`,
    });

    const durationMs = Date.now() - startTime;

    const report = {
      ...result.output,
      meta: {
        durationMs,
        stepsUsed: result.steps?.length ?? 0,
        inputTokens: result.usage?.inputTokens,
        outputTokens: result.usage?.outputTokens,
        cached: false,
        userId,
      },
    };

    const dateStr = new Date().toISOString().split("T")[0];
    await redis.set(
      `area-insights:${slug}:${dateStr}`,
      report as CachedAreaInsightsReport,
      { ex: 86400 },
    );

    return {
      success: true,
      slug,
      hasOpenRequests: true,
      durationMs,
      report,
    };
  } catch (error) {
    const durationMs = Date.now() - startTime;
    console.error(
      `[Area Insights] Error generating insights for ${slug}:`,
      error,
    );
    return {
      success: false,
      slug,
      hasOpenRequests: false,
      durationMs,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
