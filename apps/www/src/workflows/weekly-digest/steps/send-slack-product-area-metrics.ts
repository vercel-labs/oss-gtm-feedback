import { SERVER_ENV } from "@/lib/env.server";
import { appUrl } from "@feedback/config/url";
import { formatARR } from "@/lib/format";
import type { ProductAreaMetric } from "./get-product-area-metrics";

export async function sendSlackProductAreaMetrics({
  channel,
  threadTs,
  productAreaMetrics,
}: {
  channel: string;
  threadTs: string;
  productAreaMetrics: ProductAreaMetric[];
}) {
  "use step";

  const baseUrl = appUrl;

  // Filter to areas with activity in the current period
  const activeAreas = productAreaMetrics.filter(
    (area) => area.requestCount > 0 || area.feedbackCount > 0 || area.arr > 0,
  );

  if (activeAreas.length === 0) {
    return { success: true };
  }

  // Build metrics message
  let message = `*:gtm-feedback-product-areas-icon: Product Area Metrics*\n\n`;

  for (const area of activeAreas) {
    // Calculate changes for feedback
    const feedbackDiff = area.feedbackCount - area.previousWeekFeedbackCount;
    const hasFeedbackComparison =
      area.previousWeekFeedbackCount > 0 || area.feedbackCount > 0;
    const feedbackPercent =
      area.previousWeekFeedbackCount > 0
        ? ((feedbackDiff / area.previousWeekFeedbackCount) * 100).toFixed(2)
        : area.feedbackCount > 0 && area.previousWeekFeedbackCount === 0
          ? "100.00"
          : "0.00";
    const feedbackTrend =
      hasFeedbackComparison && feedbackDiff > 0
        ? ":chart-up:"
        : hasFeedbackComparison && feedbackDiff < 0
          ? ":chart-down:"
          : ":chart-line:";
    const feedbackChange =
      hasFeedbackComparison && feedbackDiff !== 0
        ? ` (_${feedbackDiff > 0 ? "↑ " : "↓ "}${Math.abs(feedbackDiff)} / ${feedbackDiff > 0 ? "+" : ""}${feedbackPercent}%_)`
        : "";

    // Calculate changes for requests
    const requestsDiff = area.requestCount - area.previousWeekRequestCount;
    const hasRequestsComparison =
      area.previousWeekRequestCount > 0 || area.requestCount > 0;
    const requestsPercent =
      area.previousWeekRequestCount > 0
        ? ((requestsDiff / area.previousWeekRequestCount) * 100).toFixed(2)
        : area.requestCount > 0 && area.previousWeekRequestCount === 0
          ? "100.00"
          : "0.00";
    const requestsTrend =
      hasRequestsComparison && requestsDiff > 0
        ? ":chart-up:"
        : hasRequestsComparison && requestsDiff < 0
          ? ":chart-down:"
          : ":chart-line:";
    const requestsChange =
      hasRequestsComparison && requestsDiff !== 0
        ? ` (_${requestsDiff > 0 ? "↑ " : "↓ "}${Math.abs(requestsDiff)} / ${requestsDiff > 0 ? "+" : ""}${requestsPercent}%_)`
        : "";

    // Calculate changes for ARR
    const arrDiff = area.arr - area.previousWeekArr;
    const hasArrComparison = area.previousWeekArr > 0 || area.arr > 0;
    const arrPercent =
      area.previousWeekArr > 0
        ? ((arrDiff / area.previousWeekArr) * 100).toFixed(2)
        : area.arr > 0 && area.previousWeekArr === 0
          ? "100.00"
          : "0.00";
    const arrTrend =
      hasArrComparison && arrDiff > 0
        ? ":chart-up:"
        : hasArrComparison && arrDiff < 0
          ? ":chart-down:"
          : ":chart-line:";
    const arrChange =
      hasArrComparison && arrDiff !== 0
        ? ` (_${arrDiff > 0 ? "↑ " : "↓ "}${formatARR(Math.abs(arrDiff))} / ${arrDiff > 0 ? "+" : ""}${arrPercent}%_)`
        : "";

    const areaUrl = `${baseUrl}/areas/${area.slug}?sort=updated-desc`;
    message += `*<${areaUrl}|${area.name}>*\n`;
    message += `${requestsTrend} Feature Requests: *${area.requestCount}*${requestsChange}\n`;
    message += `${feedbackTrend} Customer Feedback: *${area.feedbackCount}*${feedbackChange}\n`;
    message += `${arrTrend} ARR: *${formatARR(area.arr)}*${arrChange}\n\n`;
  }

  // Send to Slack as thread reply
  const response = await fetch("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SERVER_ENV.SLACK_BOT_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      channel,
      thread_ts: threadTs,
      text: message,
      mrkdwn: true,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to send Slack thread message: ${errorText}`);
  }

  const data = await response.json();

  if (!data.ok) {
    throw new Error(`Slack API error: ${data.error}`);
  }

  return { success: true };
}
