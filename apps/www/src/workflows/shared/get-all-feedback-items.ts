import { db } from "@feedback/db";

export async function getAllFeedbackItems() {
  "use step";

  return db.query.feedback.findMany({
    columns: {
      id: true,
      title: true,
      description: true,
      areaIds: true,
    },
  });
}
