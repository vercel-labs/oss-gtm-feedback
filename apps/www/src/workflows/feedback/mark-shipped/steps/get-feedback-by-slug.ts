import { db } from "@feedback/db";

export async function getFeedbackBySlug(slug: string) {
  "use step";

  return db.query.feedback.findFirst({
    where: (f, { eq }) => eq(f.slug, slug),
  });
}
