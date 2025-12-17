import { db } from "@feedback/db";

export async function getRequestBySlug(slug: string) {
  "use step";

  return db.query.requests.findFirst({
    where: (requests, { eq }) => eq(requests.slug, slug),
  });
}
