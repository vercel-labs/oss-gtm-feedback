import { shippedNotificationAgent } from "@feedback/ai/slack";
import { getBaseUrl } from "@/lib/get-base-url";

export async function generateShippedNotification(
  feedbackTitle: string,
  feedbackSlugOrId: string,
): Promise<string> {
  "use step";

  const baseUrl = getBaseUrl();
  const feedbackUrl = `${baseUrl}/requests/${feedbackSlugOrId}`;

  const aiResult = await shippedNotificationAgent.generate({
    prompt: `Feature request title: "${feedbackTitle}"
Feature request URL: ${feedbackUrl}

Generate a celebratory message to notify followers that this feature has shipped.`,
  });

  return aiResult.output.message;
}
