import { db } from "@feedback/db";

export async function getFeedbackSlug(
  feedbackId: string,
): Promise<string | null> {
  "use step";

  const feedback = await db.query.feedback.findFirst({
    where: (feedback, { eq }) => eq(feedback.id, feedbackId),
    columns: {
      slug: true,
    },
  });

  return feedback?.slug || null;
}
