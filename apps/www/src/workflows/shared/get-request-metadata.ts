import { db } from "@feedback/db";

export async function getRequestMetadata(requestId: string) {
  "use step";

  return db.query.requests.findFirst({
    where: (requests, { eq }) => eq(requests.id, requestId),
    columns: {
      title: true,
      slug: true,
    },
  });
}
