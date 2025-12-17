import { db } from "@feedback/db";

export async function getRequestSlug(requestId: string): Promise<string> {
  "use step";

  const request = await db.query.requests.findFirst({
    where: (requests, { eq }) => eq(requests.id, requestId),
    columns: {
      slug: true,
    },
  });

  if (!request) {
    throw new Error(`Request not found: ${requestId}`);
  }

  return request.slug;
}
