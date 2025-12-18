"use server";

import { db } from "@feedback/db";

export async function getAreasForFeedback(areaIds: string[]) {
  return db.query.areas.findMany({
    where: (areas, { inArray }) => inArray(areas.id, areaIds),
  });
}

export async function getAllAreas(query?: string) {
  return db.query.areas.findMany({
    where: query
      ? (areas, { ilike }) => ilike(areas.name, `%${query}%`)
      : undefined,
    orderBy: (areas, { asc }) => [asc(areas.name)],
  });
}

export async function getAreaBySlug(slug: string) {
  return db.query.areas.findFirst({
    where: (areas, { eq }) => eq(areas.slug, slug),
  });
}
