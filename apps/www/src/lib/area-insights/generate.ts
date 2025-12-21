import {
  generateText,
  NoObjectGeneratedError,
  Output,
  stepCountIs,
} from "@feedback/ai";
import { claudeSonnet } from "@feedback/ai/models";
import { areaInsightTools } from "@feedback/ai/tools/area-insights";
import { createLogger } from "@feedback/config/logger";
import { redis } from "@feedback/redis";

import type { AreaInsightsContext } from "./context";
import { loadAreaInsightsContext } from "./context";
import { areaInsightsReportSchema } from "./schema";

const logger = createLogger("area-insights-generate");

// Cache TTL: 24 hours in seconds
const CACHE_TTL_SECONDS = 86400;
// Maximum steps for tool invocation phase
const MAX_ANALYSIS_STEPS = 6;
// Maximum segments to include in formatted prompt
const MAX_SEGMENTS_IN_PROMPT = 8;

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

const ANALYSIS_PROMPT = `You are a product analytics agent. Your job is to analyze OPEN feature requests for a product area using the available tools.

Call ALL of these tools to gather the data needed for the report:
1. dealbreakers - Get critical issues blocking enterprise revenue
2. segments - Get segment breakdown of high-severity feedback  
3. severityStats - Get overall severity distribution
4. executionStatus - Get delivery status (open/shipped/deprioritized)
5. topRequests - Get top requests by ARR impact

After calling all tools, summarize the key findings.`;

const STRUCTURED_REPORT_PROMPT = `You are a product analytics strategist. Given pre-computed metrics about OPEN feature requests for a product area, generate a structured AreaInsightsReport with up to 4 sections.

The tool results have already been collected. Your job is to:
1. Decide which sections to include based on the data
2. Write concise, opinionated summaries (1-2 sentences)
3. Copy the exact values into the visual props

Available sections (use these exact section ids):

1. "dealbreakers" - Critical issues blocking revenue
   - Include when: dealbreakers count > 0
   - importance: "critical" if totalArr > 500000, else "warning"
   - Visual kind: "dealbreakers-metric"
   - Props: { count, totalArr, topItems: [{ slug, title, arr, entryCount }] }
   - Note: entryCount comes from feedbackCount in the tool result

2. "segments" - Which customer segments feel the most pain
   - Include when: segments have meaningful data
   - importance: usually "warning" or "info"
   - Visual kind: "segment-breakdown"
   - Props: { segments: [{ name, highSeverityCount, arr, accountCount }] }

3. "themes" - Recurring patterns (you identify these from request titles)
   - Include when: you can identify 2+ themes across requests
   - importance: usually "info"
   - Visual kind: "themes-list"
   - Props: { themes: [{ name, count, exampleRequests: [{ slug, title }] }] }
   - CRITICAL: exampleRequests must use EXACT slugs from the topRequests data

4. "execution" - Delivery status snapshot
   - Include when: there's meaningful execution data
   - importance: "info"
   - Visual kind: "status-metric"
   - Props: { open, shipped, deprioritized, shipRate }

Guidelines:
- Be opinionated: highlight what matters most
- Order sections by importance (critical first)
- Skip sections with no meaningful data
- Keep summaries to 1-2 sentences, no fluff
- Use exact numeric values from the tool results
- For topItems in dealbreakers, map feedbackCount to entryCount`;

function formatToolResultsForPrompt(
  toolResults: Map<string, unknown>,
  context: { areaId: string; areaSlug: string; areaName: string },
): string {
  const dealbreakers = toolResults.get("dealbreakers") as {
    count: number;
    totalArr: number;
    topItems: Array<{
      slug: string;
      title: string;
      arr: number;
      feedbackCount: number;
    }>;
  } | null;

  const segments = toolResults.get("segments") as {
    segments: Array<{
      name: string;
      highSeverityCount: number;
      arr: number;
      accountCount: number;
    }>;
  } | null;

  const severityStats = toolResults.get("severityStats") as {
    high: number;
    medium: number;
    low: number;
    highArr: number;
    mediumArr: number;
    lowArr: number;
    totalFeedback: number;
    totalRequests: number;
  } | null;

  const executionStatus = toolResults.get("executionStatus") as {
    open: number;
    shipped: number;
    deprioritized: number;
    shipRate: number;
  } | null;

  const topRequests = toolResults.get("topRequests") as {
    requests: Array<{
      slug: string;
      title: string;
      arr: number;
      feedbackCount: number;
      highestSeverity: string;
    }>;
  } | null;

  return `
## Area: ${context.areaName} (slug: ${context.areaSlug}, areaId: ${context.areaId})

### Tool Results (use these exact values in visual props)

#### Dealbreakers Tool Result
${
  dealbreakers
    ? `- Count: ${dealbreakers.count}
- Total ARR at Risk: $${Math.round(dealbreakers.totalArr / 1000)}k (raw: ${dealbreakers.totalArr})
- Top Items:
${
  dealbreakers.topItems
    .map(
      (d, i) =>
        `  ${i + 1}. slug="${d.slug}" title="${d.title}" arr=${d.arr} feedbackCount=${d.feedbackCount}`,
    )
    .join("\n") || "  (none)"
}`
    : "(tool not called)"
}

#### Segments Tool Result
${
  segments
    ? segments.segments
        .slice(0, MAX_SEGMENTS_IN_PROMPT)
        .map(
          (s) =>
            `- ${s.name}: ${s.highSeverityCount} high-severity, $${Math.round(s.arr / 1000)}k ARR, ${s.accountCount} accounts`,
        )
        .join("\n") || "(no segment data)"
    : "(tool not called)"
}

#### Severity Stats Tool Result
${
  severityStats
    ? `- High: ${severityStats.high} entries ($${Math.round(severityStats.highArr / 1000)}k ARR)
- Medium: ${severityStats.medium} entries ($${Math.round(severityStats.mediumArr / 1000)}k ARR)
- Low: ${severityStats.low} entries ($${Math.round(severityStats.lowArr / 1000)}k ARR)
- Total: ${severityStats.totalFeedback} feedback across ${severityStats.totalRequests} requests`
    : "(tool not called)"
}

#### Execution Status Tool Result
${
  executionStatus
    ? `- Open: ${executionStatus.open}
- Shipped: ${executionStatus.shipped}
- Deprioritized: ${executionStatus.deprioritized}
- Ship Rate: ${executionStatus.shipRate}%`
    : "(tool not called)"
}

#### Top Requests Tool Result (use these exact slugs)
${
  topRequests
    ? topRequests.requests
        .map(
          (r, i) =>
            `${i + 1}. slug="${r.slug}" title="${r.title}" arr=${r.arr} feedbackCount=${r.feedbackCount} severity=${r.highestSeverity}`,
        )
        .join("\n") || "(no requests)"
    : "(tool not called)"
}
`;
}

/**
 * Generate and cache area insights for a single product area.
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
        ex: CACHE_TTL_SECONDS,
      });
      return {
        success: true,
        slug,
        hasOpenRequests: false,
        durationMs: Date.now() - startTime,
        report: emptyReport,
      };
    }

    const initialAnalysis = await generateText({
      model: claudeSonnet,
      system: ANALYSIS_PROMPT,
      prompt: `Analyze the product area "${context.areaName}" (slug: ${context.areaSlug}).

Call all 5 tools to gather the metrics needed for the insights report:
- dealbreakers
- segments
- severityStats
- executionStatus
- topRequests

The context has ${context.openRequests.length} open requests and ${context.allFeedback.length} feedback entries.`,
      tools: areaInsightTools,
      stopWhen: stepCountIs(MAX_ANALYSIS_STEPS),
      experimental_context: context as AreaInsightsContext,
    });

    const toolResults = new Map<string, unknown>();
    let totalToolCalls = 0;

    for (const step of initialAnalysis.steps) {
      for (const toolResult of step.toolResults) {
        toolResults.set(toolResult.toolName, toolResult.output);
        totalToolCalls++;
      }
    }

    logger.info("Analysis complete", {
      toolCalls: totalToolCalls,
      tools: Array.from(toolResults.keys()),
    });

    const generatedAt = new Date().toISOString();
    const toolResultsPrompt = formatToolResultsForPrompt(toolResults, {
      areaId: context.areaId,
      areaSlug: context.areaSlug,
      areaName: context.areaName,
    });

    const structuredReport = await generateText({
      model: claudeSonnet,
      system: STRUCTURED_REPORT_PROMPT,
      prompt: `Generate an AreaInsightsReport using the tool results below.

Use these exact values:
- areaId: "${context.areaId}"
- slug: "${context.areaSlug}"
- generatedAt: "${generatedAt}"

${toolResultsPrompt}`,
      output: Output.object({
        schema: areaInsightsReportSchema,
      }),
    });

    if (!structuredReport.output) {
      logger.error("Step 2: No output generated", {
        slug,
        text: structuredReport.text?.slice(0, 500),
        finishReason: structuredReport.finishReason,
        usage: structuredReport.usage,
      });
      return {
        success: false,
        slug,
        hasOpenRequests: true,
        durationMs: Date.now() - startTime,
        error: "No output generated by model in step 2",
      };
    }

    const durationMs = Date.now() - startTime;
    const totalInputTokens =
      (initialAnalysis.usage?.inputTokens ?? 0) +
      (structuredReport.usage?.inputTokens ?? 0);
    const totalOutputTokens =
      (initialAnalysis.usage?.outputTokens ?? 0) +
      (structuredReport.usage?.outputTokens ?? 0);

    const report = {
      ...structuredReport.output,
      meta: {
        durationMs,
        stepsUsed: initialAnalysis.steps.length + 1,
        inputTokens: totalInputTokens,
        outputTokens: totalOutputTokens,
        cached: false,
        userId,
      },
    };

    const dateStr = new Date().toISOString().split("T")[0];
    await redis.set(
      `area-insights:${slug}:${dateStr}`,
      report as CachedAreaInsightsReport,
      { ex: CACHE_TTL_SECONDS },
    );

    logger.info(`Generated report for ${slug}`, {
      durationMs,
      sections: report.sections.length,
      toolCalls: totalToolCalls,
      inputTokens: totalInputTokens,
      outputTokens: totalOutputTokens,
    });

    return {
      success: true,
      slug,
      hasOpenRequests: true,
      durationMs,
      report,
    };
  } catch (error) {
    const durationMs = Date.now() - startTime;

    if (error instanceof NoObjectGeneratedError) {
      logger.error("NoObjectGeneratedError", {
        slug,
        cause: error.cause,
        text: error.text?.slice(0, 1000),
        usage: error.usage,
        durationMs,
      });
      return {
        success: false,
        slug,
        hasOpenRequests: true,
        durationMs,
        error:
          "Failed to generate structured report. The model response could not be parsed.",
      };
    }

    logger.error(`Error generating insights for ${slug}`, {
      error: error instanceof Error ? error.message : String(error),
      durationMs,
    });
    return {
      success: false,
      slug,
      hasOpenRequests: false,
      durationMs,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
