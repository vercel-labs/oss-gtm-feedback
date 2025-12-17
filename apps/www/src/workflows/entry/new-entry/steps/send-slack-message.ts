import type {
  Feedback,
  Request,
  ProductArea,
  SfdcAccount,
} from "@feedback/db/types";
import { SERVER_ENV } from "@/lib/env.server";
import { appUrl } from "@feedback/config/url";

const formatSeverity = (severity: string): string => {
  const severityMap: Record<string, string> = {
    low: "👌 Nice to have",
    medium: "⚠️ Significant pain",
    high: "🚨 Dealbreaker",
  };
  return severityMap[severity.toLowerCase()] || severity;
};

export async function sendFirehoseSlackMessage(
  feedback: Feedback,
  request: Request,
  areas: ProductArea[],
  account: SfdcAccount,
) {
  "use step";

  // skip sending slack messages in local dev
  if (SERVER_ENV.NODE_ENV === "development") {
    console.log(
      "Skipping Slack message for feedback",
      feedback.id,
      "due to dev environment",
    );

    return {
      status: "skipped",
      message: "Slack messages disabled in development",
    };
  }

  // get all non-duplicate firehose channels
  const validChannels = [
    ...new Set(
      areas
        .map((area) => area.firehoseChannel)
        .filter((firehose) => firehose != null),
    ),
  ];

  // skip if there are no valid firehose channels
  if (validChannels.length === 0) {
    console.log(
      "Skipping Slack message for feedback",
      feedback.id,
      "due to no valid channels",
    );

    return {
      status: "skipped",
      message:
        "Feedback is not related to any valid product area firehose channels",
    };
  }

  const feedbackUrl = `${appUrl}/requests/${request.slug}?fid=${feedback.id}`;

  // build work object metadata
  const metadata = {
    entities: [
      {
        app_unfurl_url: feedbackUrl,
        url: feedbackUrl,
        entity_type: "slack#/entities/content_item",
        external_ref: {
          id: feedback.id,
          type: "feedback",
        },
        entity_payload: {
          attributes: {
            title: { text: request.title },
          },
          fields: {
            description: { value: feedback.description },
          },
          custom_fields: [
            {
              key: "account",
              label: "Account",
              type: "string" as const,
              value: account.name,
            },
            {
              key: "severity",
              label: "Severity",
              type: "string" as const,
              value: formatSeverity(feedback.severity),
            },
          ],
        },
      },
    ],
  };

  // send to each channel
  const results = await Promise.allSettled(
    validChannels.map(async (channel) => {
      const response = await fetch("https://slack.com/api/chat.postMessage", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${SERVER_ENV.SLACK_BOT_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          channel,
          text: `<${feedbackUrl}|${request.title}>`,
          metadata,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Failed to send Slack message to ${channel}: ${errorText}`,
        );
      }

      const data = await response.json();

      if (!data.ok) {
        throw new Error(`Slack API error for ${channel}: ${data.error}`);
      }

      return { channel, ts: data.ts };
    }),
  );

  const successful = results.filter((r) => r.status === "fulfilled");
  const failed = results.filter((r) => r.status === "rejected");

  if (failed.length > 0) {
    console.error(
      `Failed to send to ${failed.length} channel(s) for feedback ${feedback.id}`,
      failed.map((r) => (r as PromiseRejectedResult).reason),
    );
  }

  console.log(
    `Slack message sent for feedback ${feedback.id} to ${successful.length}/${validChannels.length} channel(s): [${validChannels.join(",")}]`,
  );

  return {
    status: successful.length > 0 ? "success" : "failed",
    feedback: feedback,
    results: {
      successful: successful.length,
      failed: failed.length,
    },
  };
}
