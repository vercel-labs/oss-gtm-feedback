import { redis } from "@feedback/redis";

export async function deleteUnprocessedEntryStep(
  entryId: string,
): Promise<boolean> {
  "use step";

  try {
    await redis.del(`unprocessed-entry:${entryId}`);
    return true;
  } catch (error) {
    console.error(`Failed to delete unprocessed entry ${entryId}:`, error);
    return false;
  }
}
