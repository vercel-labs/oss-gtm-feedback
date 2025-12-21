import { db } from "@feedback/db";

export async function checkFeedbackExist(requestId: string): Promise<boolean> {
  "use step";

  const existingFeedback = await db.query.feedback.findMany({
    where: (feedback, { eq }) => eq(feedback.requestId, requestId),
    columns: { id: true },
    limit: 1,
  });

  return existingFeedback.length > 0;
}
