import { z } from "zod";

// Visual kinds that map to React components in the sheet
export const insightVisualKindSchema = z.enum([
  "dealbreakers-metric",
  "segment-breakdown",
  "themes-list",
  "status-metric",
  "severity-distribution",
  "top-requests-list",
]);

export type InsightVisualKind = z.infer<typeof insightVisualKindSchema>;

// Visual descriptor with kind-specific props
export const insightVisualSchema = z.object({
  kind: insightVisualKindSchema,
  props: z
    .record(z.string(), z.unknown())
    .describe("Props to pass to the visual component"),
});

export type InsightVisual = z.infer<typeof insightVisualSchema>;

// Section importance levels
export const insightImportanceSchema = z.enum(["info", "warning", "critical"]);

export type InsightImportance = z.infer<typeof insightImportanceSchema>;

// Section IDs (machine names)
export const insightSectionIdSchema = z.enum([
  "dealbreakers",
  "segments",
  "themes",
  "execution",
]);

export type InsightSectionId = z.infer<typeof insightSectionIdSchema>;

// A single insight section
export const insightSectionSchema = z.object({
  id: insightSectionIdSchema.describe("Machine name for this section"),
  title: z
    .string()
    .describe("Human-friendly title, e.g. 'Critical Dealbreakers'"),
  summary: z.string().describe("1-2 sentence summary, concise and actionable"),
  importance: insightImportanceSchema.describe(
    "How urgent/important this section is",
  ),
  visuals: z.array(insightVisualSchema).describe("Visual components to render"),
});

export type InsightSection = z.infer<typeof insightSectionSchema>;

// The full report object returned by the agent
export const areaInsightsReportSchema = z.object({
  areaId: z.string().describe("The UUID of the product area"),
  slug: z.string().describe("The slug of the product area"),
  generatedAt: z
    .string()
    .describe("ISO timestamp when this report was generated"),
  sections: z
    .array(insightSectionSchema)
    .max(4)
    .describe("Up to 4 insight sections for this area"),
});

export type AreaInsightsReport = z.infer<typeof areaInsightsReportSchema>;

// Props schemas for specific visual kinds (for type safety in the UI)
export const dealbreakersMetricPropsSchema = z.object({
  count: z.number().describe("Number of dealbreaker requests"),
  totalArr: z.number().describe("Total ARR at risk from dealbreakers"),
  topItems: z
    .array(
      z.object({
        slug: z.string().describe("Request slug for linking"),
        title: z.string(),
        arr: z.number(),
        entryCount: z.number(),
      }),
    )
    .max(5)
    .describe("Top dealbreaker requests by ARR"),
});

export type DealbreakersMetricProps = z.infer<
  typeof dealbreakersMetricPropsSchema
>;

export const segmentBreakdownPropsSchema = z.object({
  segments: z.array(
    z.object({
      name: z.string().describe("Segment name, e.g. 'Enterprise / EMEA'"),
      highSeverityCount: z.number(),
      arr: z.number(),
      accountCount: z.number(),
    }),
  ),
});

export type SegmentBreakdownProps = z.infer<typeof segmentBreakdownPropsSchema>;

export const themesListPropsSchema = z.object({
  themes: z.array(
    z.object({
      name: z.string().describe("Theme name, e.g. 'API Latency'"),
      count: z.number().describe("Number of requests mentioning this theme"),
      exampleRequests: z
        .array(
          z.object({
            slug: z.string().describe("Request slug for linking"),
            title: z.string().describe("Request title for display"),
          }),
        )
        .max(5)
        .describe("Example requests for this theme with slug and title"),
    }),
  ),
});

export type ThemesListProps = z.infer<typeof themesListPropsSchema>;

export const statusMetricPropsSchema = z.object({
  open: z.number(),
  shipped: z.number(),
  deprioritized: z.number(),
  shipRate: z
    .number()
    .describe("Percentage of requests that have been shipped"),
});

export type StatusMetricProps = z.infer<typeof statusMetricPropsSchema>;

export const severityDistributionPropsSchema = z.object({
  high: z.number(),
  medium: z.number(),
  low: z.number(),
  highArr: z.number(),
  mediumArr: z.number(),
  lowArr: z.number(),
});

export type SeverityDistributionProps = z.infer<
  typeof severityDistributionPropsSchema
>;

export const topRequestsListPropsSchema = z.object({
  requests: z.array(
    z.object({
      slug: z.string().describe("Request slug for linking"),
      title: z.string(),
      arr: z.number(),
      entryCount: z.number(),
      highestSeverity: z.enum(["low", "medium", "high"]),
    }),
  ),
});

export type TopRequestsListProps = z.infer<typeof topRequestsListPropsSchema>;
