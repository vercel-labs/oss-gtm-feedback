/**
 * Halo - The AI Agent for GTM Feedback
 *
 * Usage:
 * ```ts
 * import { halo } from "@feedback/ai/agents";
 *
 * const match = await halo.feedback.generate({
 *   customerPain: "Users can't export data to CSV",
 * });
 *
 * // Or create a custom instance with overrides
 * import { createHalo } from "@feedback/ai/agents";
 *
 * const myHalo = createHalo({
 *   slack: {
 *     fetchThreadMessages: async (channel, ts) => slackClient.getThread(channel, ts),
 *   },
 * });
 * ```
 */

import { createSlackAgent } from "./slack/index";
import { createFeedbackAgent } from "./feedback/index";
import { createSearchAgent } from "./search/index";
import { createAnalyticsAgent } from "./analytics/index";
import { createIdentityAgent } from "./identity/index";

import { type SlackToolContext, defaultSlackToolContext } from "./slack/tools";
import {
  type FeedbackToolContext,
  defaultFeedbackToolContext,
} from "./feedback/tools";
import {
  type SearchToolContext,
  defaultSearchToolContext,
} from "./search/tools";
import {
  type AnalyticsToolContext,
  defaultAnalyticsToolContext,
} from "./analytics/tools";

import type { Halo as HaloType } from "./types";

export interface HaloContext {
  slack?: Partial<SlackToolContext>;
  feedback?: Partial<FeedbackToolContext>;
  search?: Partial<SearchToolContext>;
  analytics?: Partial<AnalyticsToolContext>;
}

export function createHalo(overrides: HaloContext = {}): HaloType {
  const slackContext: SlackToolContext = {
    ...defaultSlackToolContext,
    ...overrides.slack,
  };

  const feedbackContext: FeedbackToolContext = {
    ...defaultFeedbackToolContext,
    ...overrides.feedback,
  };

  const searchContext: SearchToolContext = {
    ...defaultSearchToolContext,
    ...overrides.search,
  };

  const analyticsContext: AnalyticsToolContext = {
    ...defaultAnalyticsToolContext,
    ...overrides.analytics,
  };

  return {
    slack: createSlackAgent(slackContext),
    feedback: createFeedbackAgent(feedbackContext),
    search: createSearchAgent(searchContext),
    analytics: createAnalyticsAgent(analyticsContext),
    identity: createIdentityAgent(),
  };
}

export const halo = createHalo();

// Types
export type {
  Halo,
  HaloResult,
  HaloSlack,
  SlackMode,
  SlackGenerateInput,
  SlackGenerateOutput,
  SlackExtractionOutput,
  SlackChatOutput,
  SlackComposeOutput,
  SlackRef,
  HaloFeedback,
  FeedbackGenerateInput,
  FeedbackGenerateOutput,
  FeedbackMatchOutput,
  FeedbackCreateOutput,
  FeedbackMatchOrCreateOutput,
  FeedbackRelatedOutput,
  HaloSearch,
  SearchGenerateInput,
  SearchGenerateOutput,
  SearchMatch,
  HaloAnalytics,
  AnalyticsGenerateInput,
  AnalyticsGenerateOutput,
  AnalyticsSection,
  AnalyticsScope,
  HaloIdentity,
  IdentityGenerateInput,
  IdentityGenerateOutput,
} from "./types";

export type { SlackToolContext } from "./slack/tools";
export type { FeedbackToolContext } from "./feedback/tools";
export type { SearchToolContext } from "./search/tools";
export type { AnalyticsToolContext } from "./analytics/tools";

export { defaultSlackToolContext } from "./slack/tools";
export { defaultFeedbackToolContext } from "./feedback/tools";
export { defaultSearchToolContext } from "./search/tools";
export { defaultAnalyticsToolContext } from "./analytics/tools";

export { createSlackAgent } from "./slack/index";
export { createFeedbackAgent } from "./feedback/index";
export { createSearchAgent } from "./search/index";
export { createAnalyticsAgent } from "./analytics/index";
export { createIdentityAgent } from "./identity/index";

export { slackTools } from "./slack/tools";
export { feedbackTools } from "./feedback/tools";
export { searchTools } from "./search/tools";
export { analyticsTools } from "./analytics/tools";
export { identityTools } from "./identity/tools";
