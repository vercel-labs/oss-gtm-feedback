import { followFeedback } from "@/lib/followers";

export async function followFeedbackStep(
  feedbackId: string,
  userId: string,
): Promise<void> {
  "use step";

  await followFeedback(feedbackId, userId);
}
