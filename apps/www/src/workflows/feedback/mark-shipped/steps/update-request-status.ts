import { eq } from "drizzle-orm";

import { db } from "@feedback/db";
import { requests } from "@feedback/db/schema";

export async function updateRequestStatus(requestId: string) {
  "use step";

  await db
    .update(requests)
    .set({
      status: "shipped",
      updatedAt: new Date().toISOString(),
    })
    .where(eq(requests.id, requestId));
}
