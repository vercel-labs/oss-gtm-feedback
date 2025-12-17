import { SERVER_ENV } from "@/lib/env.server";
import { getBaseUrl } from "@/lib/get-base-url";
import type { FeedbackItem, Entry } from "@feedback/db/types";
import type { ProductAreaMetric } from "./get-product-area-metrics";

export async function sendSlackDigestMessage({
  recentFeedback,
  recentEntries,
  productAreaMetrics,
  periodStart,
  periodEnd,
}: {
  recentFeedback: Array<
    FeedbackItem & {
      user?: { name: string | null } | null;
    }
  >;
  recentEntries: Array<
    Entry & {
      account?: { name: string } | null;
      feedback?: { title: string; slug: string | null } | null;
    }
  >;
  productAreaMetrics: ProductAreaMetric[];
  periodStart: Date;
  periodEnd: Date;
}) {
  "use step";

  const baseUrl = getBaseUrl();
  const periodStartStr = periodStart.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  const periodEndStr = periodEnd.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });

  // Build the main message
  let message = `📊 *Weekly Digest: ${periodStartStr} - ${periodEndStr}*\n\n`;

  // Top movers - product areas with most activity
  const topMovers = productAreaMetrics
    .filter((area) => area.feedbackCount > 0 || area.entriesCount > 0)
    .slice(0, 3);

  if (topMovers.length > 0) {
    message += `*🔥 Top Product Areas*\n`;
    for (const area of topMovers) {
      const areaUrl = `${baseUrl}/areas/${area.slug}?sort=updated-desc`;
      message += `• *<${areaUrl}|${area.name}>*: ${area.feedbackCount} feedback ${area.feedbackCount === 1 ? "request" : "requests"}, ${area.entriesCount} customer ${area.entriesCount === 1 ? "entry" : "entries"}\n`;
    }
    message += `\n`;
  }

  // Recent feedback items
  if (recentFeedback.length > 0) {
    message += `*:gtm-feedback-feedback-icon: New Feature Requests*\n`;
    for (const item of recentFeedback) {
      const feedbackUrl = item.slug
        ? `${baseUrl}/requests/${item.slug}`
        : `${baseUrl}/requests/${item.id}`;
      message += `• <${feedbackUrl}|${item.title}>\n`;
    }
    message += `\n`;
  }

  // Recent entries (unique by account)
  if (recentEntries.length > 0) {
    message += `*:gtm-feedback-entries-icon: New Feedback*\n`;
    for (const entry of recentEntries) {
      const accountName = entry.account?.name || entry.accountId;
      const feedbackTitle = entry.feedback?.title || "Unknown Feedback";
      const feedbackSlug = entry.feedback?.slug;
      const feedbackUrl = feedbackSlug
        ? `${baseUrl}/requests/${feedbackSlug}`
        : entry.feedbackId
          ? `${baseUrl}/requests/${entry.feedbackId}`
          : "";
      if (feedbackUrl) {
        message += `• *${accountName}* - <${feedbackUrl}|${feedbackTitle}>\n`;
      } else {
        message += `• *${accountName}* - ${feedbackTitle}\n`;
      }
    }
  }
  // Send to Slack
  const response = await fetch("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SERVER_ENV.SLACK_BOT_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      channel: SERVER_ENV.SLACK_DIGEST_CHANNEL_ID,
      text: message,
      mrkdwn: true,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to send Slack message: ${errorText}`);
  }

  const data = await response.json();

  if (!data.ok) {
    throw new Error(`Slack API error: ${data.error}`);
  }

  return {
    success: true,
    ts: data.ts,
    channel: SERVER_ENV.SLACK_DIGEST_CHANNEL_ID,
  };
}
