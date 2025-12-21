import { arrayContains } from "drizzle-orm";

import { db } from "@feedback/db";
import { requests } from "@feedback/db/schema";

export async function getRequestIdsForArea(areaId: string) {
  const requestItems = await db.query.requests.findMany({
    where: arrayContains(requests.areaIds, [areaId]),
    columns: { id: true },
  });
  return requestItems.map((r) => r.id);
}
