import { SERVER_ENV } from "@/lib/env.server";
import { appUrl } from "@feedback/config/url";
import type { Request, Feedback } from "@feedback/db/types";
import type { ProductAreaMetric } from "./get-product-area-metrics";

export async function sendSlackDigestMessage({
  recentRequests,
  recentFeedback,
  productAreaMetrics,
  periodStart,
  periodEnd,
}: {
  recentRequests: Array<
    Request & {
      user?: { name: string | null } | null;
    }
  >;
  recentFeedback: Array<
    Feedback & {
      account?: { name: string } | null;
      request?: { title: string; slug: string | null } | null;
    }
  >;
  productAreaMetrics: ProductAreaMetric[];
  periodStart: Date;
  periodEnd: Date;
}) {
  "use step";

  const baseUrl = appUrl;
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
    .filter((area) => area.requestCount > 0 || area.feedbackCount > 0)
    .slice(0, 3);

  if (topMovers.length > 0) {
    message += `*🔥 Top Product Areas*\n`;
    for (const area of topMovers) {
      const areaUrl = `${baseUrl}/areas/${area.slug}?sort=updated-desc`;
      message += `• *<${areaUrl}|${area.name}>*: ${area.requestCount} feature ${area.requestCount === 1 ? "request" : "requests"}, ${area.feedbackCount} customer feedback\n`;
    }
    message += `\n`;
  }

  // Recent requests
  if (recentRequests.length > 0) {
    message += `*:gtm-feedback-feedback-icon: New Feature Requests*\n`;
    for (const item of recentRequests) {
      const requestUrl = `${baseUrl}/requests/${item.slug}`;
      message += `• <${requestUrl}|${item.title}>\n`;
    }
    message += `\n`;
  }

  // Recent feedback (unique by account)
  if (recentFeedback.length > 0) {
    message += `*:gtm-feedback-entries-icon: New Feedback*\n`;
    for (const fb of recentFeedback) {
      const accountName = fb.account?.name || fb.accountId;
      const requestTitle = fb.request?.title || "Unknown Request";
      const requestSlug = fb.request?.slug;
      const requestUrl = requestSlug
        ? `${baseUrl}/requests/${requestSlug}`
        : fb.requestId
          ? `${baseUrl}/requests/${fb.requestId}`
          : "";
      if (requestUrl) {
        message += `• *${accountName}* - <${requestUrl}|${requestTitle}>\n`;
      } else {
        message += `• *${accountName}* - ${requestTitle}\n`;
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
