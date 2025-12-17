import { db } from "@feedback/db";

export async function getAllProductAreas() {
  "use step";

  return db.query.areas.findMany({
    columns: {
      id: true,
      name: true,
      slug: true,
    },
    orderBy: (areas, { asc }) => [asc(areas.name)],
  });
}
