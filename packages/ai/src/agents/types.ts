import type { UIMessageChunk } from "ai";

export interface HaloResult<T> {
  output: T;
  usage?: {
    inputTokens: number;
    outputTokens: number;
  };
  steps?: number;
}

export type SlackRef =
  | { channel: string; threadTs: string }
  | { channel: string; ts: string };

export type AnalyticsScope =
  | { type: "area"; slug: string }
  | { type: "request"; id: string };

// Slack types

export type SlackMode = "extract" | "chat" | "compose";

export interface SlackGenerateInput {
  mode?: SlackMode;
  ref?: SlackRef;
  messages?: unknown[];
  composeType?:
    | "match_notification"
    | "proposal"
    | "created_confirmation"
    | "dm_notification"
    | "shipped_notification"
    | "approval_request"
    | "high_confidence_match";
  composeContext?: {
    feedbackUrl?: string;
    feedbackTitle?: string;
    summary?: string;
    matched?: boolean;
    customerPain?: string;
  };
}

export interface SlackExtractionOutput {
  type: "extraction";
  summary?: string;
  painDescription: string;
  isCustomerSpecific: boolean;
  source: "message" | "thread";
}

export interface SlackChatOutput {
  type: "chat";
  textStream: AsyncIterable<UIMessageChunk>;
}

export interface SlackComposeOutput {
  type: "compose";
  message: string;
}

export type SlackGenerateOutput =
  | SlackExtractionOutput
  | SlackChatOutput
  | SlackComposeOutput;

// Feedback types

export interface FeedbackGenerateInput {
  customerPain?: string;
  candidates?: Array<{
    id: string;
    title: string;
    description: string;
    areaIds?: string[];
  }>;
  productAreas?: Array<{ id: string; name: string }>;
  feedbackId?: string;
  mode?: "match" | "create" | "match_or_create" | "find_related";
}

export interface FeedbackMatchOutput {
  type: "match";
  feedbackId: string | null;
  confidence: number;
  reason?: string;
}

export interface FeedbackCreateOutput {
  type: "create";
  title: string;
  description: string;
  areaIds: string[];
}

export interface FeedbackMatchOrCreateOutput {
  type: "match_or_create";
  decision: "matched" | "created";
  feedbackId?: string | null;
  confidence?: number;
  title?: string;
  description?: string;
  areaIds?: string[];
  reason?: string;
}

export interface FeedbackRelatedOutput {
  type: "find_related";
  relatedFeedbackId: string | null;
  confidence: number;
  reason?: string;
}

export type FeedbackGenerateOutput =
  | FeedbackMatchOutput
  | FeedbackCreateOutput
  | FeedbackMatchOrCreateOutput
  | FeedbackRelatedOutput;

// Search types

export interface SearchGenerateInput {
  query: string;
  candidates?: Array<{
    id: string;
    title: string;
    description: string;
    areaIds?: string[];
  }>;
  context?: string;
  scope?: {
    areaIds?: string[];
  };
}

export interface SearchMatch {
  requestId: string;
  title: string;
  description: string;
  confidence: number;
  reason?: string;
}

export interface SearchGenerateOutput {
  matches: SearchMatch[];
}

// Identity types

export interface IdentityGenerateInput {
  email: string;
}

export interface IdentityGenerateOutput {
  userId: string | null;
  confidence: number;
  reason?: string;
}

// Analytics types

export interface AnalyticsGenerateInput {
  scope: AnalyticsScope;
}

export interface AnalyticsSection {
  id: string;
  title: string;
  summary: string;
  importance: "info" | "warning" | "critical";
  visuals: Array<{
    kind: string;
    props: Record<string, unknown>;
  }>;
}

export interface AnalyticsGenerateOutput {
  generatedAt: string;
  sections: AnalyticsSection[];
}

// Agent interfaces

export interface HaloSlack {
  generate(input: SlackGenerateInput): Promise<HaloResult<SlackGenerateOutput>>;
}

export interface HaloFeedback {
  generate(
    input: FeedbackGenerateInput,
  ): Promise<HaloResult<FeedbackGenerateOutput>>;
}

export interface HaloSearch {
  generate(
    input: SearchGenerateInput,
  ): Promise<HaloResult<SearchGenerateOutput>>;
}

export interface HaloAnalytics {
  generate(
    input: AnalyticsGenerateInput,
  ): Promise<HaloResult<AnalyticsGenerateOutput>>;
}

export interface HaloIdentity {
  generate(
    input: IdentityGenerateInput,
  ): Promise<HaloResult<IdentityGenerateOutput>>;
}

export interface Halo {
  slack: HaloSlack;
  feedback: HaloFeedback;
  search: HaloSearch;
  analytics: HaloAnalytics;
  identity: HaloIdentity;
}
