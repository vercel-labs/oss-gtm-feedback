import { db } from "@feedback/db";

export async function getAllRequests() {
  "use step";

  return db.query.requests.findMany({
    columns: {
      id: true,
      title: true,
      description: true,
      areaIds: true,
    },
  });
}
