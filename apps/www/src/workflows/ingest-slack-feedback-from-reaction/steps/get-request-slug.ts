import { db } from "@feedback/db";

export async function getRequestSlug(
  requestId: string,
): Promise<string | null> {
  "use step";

  const request = await db.query.requests.findFirst({
    where: (requests, { eq }) => eq(requests.id, requestId),
    columns: {
      slug: true,
    },
  });

  return request?.slug || null;
}
