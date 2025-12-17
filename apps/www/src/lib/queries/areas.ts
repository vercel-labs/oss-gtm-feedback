"use server";

import { db } from "@feedback/db";

export async function getAreasForFeedback(areaIds: string[]) {
  // "use cache";

  const sortedAreaIds = areaIds.sort(); // Ensure consistent cache key ordering
  // cacheTag(`areas-${sortedAreaIds.join(",")}`);

  return db.query.areas.findMany({
    where: (areas, { inArray }) => inArray(areas.id, sortedAreaIds),
  });
}

export async function getAllAreas(query?: string) {
  // "use cache";

  // const tags: string[] = ["all-areas"];
  // if (query) {
  //   tags.push(`all-areas-q:${query}`);
  // }

  // cacheTag(...tags);

  return db.query.areas.findMany({
    where: query
      ? (areas, { ilike }) => ilike(areas.name, `%${query}%`)
      : undefined,
    orderBy: (areas, { asc }) => [asc(areas.name)],
  });
}

export async function getAreaBySlug(slug: string) {
  // "use cache";

  // cacheTag(`area-${slug}`);

  return db.query.areas.findFirst({
    where: (areas, { eq }) => eq(areas.slug, slug),
  });
}
