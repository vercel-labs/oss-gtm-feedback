import { db } from "@feedback/db";

export async function getFeedbackMetadata(feedbackId: string) {
  "use step";

  return db.query.feedback.findFirst({
    where: (feedback, { eq }) => eq(feedback.id, feedbackId),
    columns: {
      title: true,
      slug: true,
    },
  });
}
