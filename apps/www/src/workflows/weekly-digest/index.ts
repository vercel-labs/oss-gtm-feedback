import { sendSlackDigestMessage } from "./steps/send-slack-digest-message";
import { sendSlackProductAreaMetrics } from "./steps/send-slack-product-area-metrics";
import { getProductAreaMetrics } from "./steps/get-product-area-metrics";
import { getRecentEntries } from "./steps/get-recent-entries";
import { getRecentFeedback } from "./steps/get-recent-feedback";

export async function weeklyDigestWorkflow() {
  "use workflow";

  // Calculate date range for last 7 days
  const now = new Date();
  const endDate = new Date(now);
  endDate.setHours(23, 59, 59, 999);

  // Start date is 7 days ago
  const startDate = new Date(now);
  startDate.setDate(now.getDate() - 7);
  startDate.setHours(0, 0, 0, 0);

  console.log(
    `Generating weekly digest for last 7 days: ${startDate.toISOString()} to ${endDate.toISOString()}`,
  );

  // Step 1: Get recent feedback items from last 7 days
  const recentFeedback = await getRecentFeedback({
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
    limit: 3,
  });

  // Step 2: Get recent entries from last 7 days (unique by account)
  const recentEntries = await getRecentEntries({
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
    limit: 3,
  });

  // Step 3: Get product area metrics
  const productAreaMetrics = await getProductAreaMetrics({
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
  });

  // Step 4: Send main digest message to Slack
  const messageResult = await sendSlackDigestMessage({
    recentFeedback,
    recentEntries,
    productAreaMetrics,
    periodStart: startDate,
    periodEnd: endDate,
  });

  if (!messageResult.success || !messageResult.ts) {
    throw new Error("Failed to send Slack digest message");
  }

  // Step 5: Send product area metrics in thread
  await sendSlackProductAreaMetrics({
    channel: messageResult.channel,
    threadTs: messageResult.ts,
    productAreaMetrics,
  });

  return {
    status: "success",
    feedbackCount: recentFeedback.length,
    entriesCount: recentEntries.length,
    productAreasCount: productAreaMetrics.length,
  };
}
