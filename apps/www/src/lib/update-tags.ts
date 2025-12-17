import { revalidateTag, updateTag } from "next/cache";

/**
 * Updates multiple cache tags in batch
 * @param tags - Array of cache tag strings to update
 * @param useRevalidate - Whether to use revalidateTag instead of updateTag
 */
export function updateTags(tags: string[], useRevalidate?: boolean): void {
  tags.forEach((tag) => {
    if (useRevalidate) {
      revalidateTag(tag, "max");
    } else {
      updateTag(tag);
    }
  });
}

/**
 * Updates cache tags for a specific feedback item and related data
 * @param feedbackId - Feedback item ID
 * @param slug - Feedback slug (optional)
 * @param areaIds - Area IDs associated with feedback (optional)
 * @param useRevalidate - Whether to use revalidateTag instead of updateTag
 */
export function updateFeedbackTags(
  feedbackId: string,
  slug?: string,
  areaIds?: string[],
  useRevalidate?: boolean,
): void {
  const tags = [
    `feedback-id-${feedbackId}`,
    `recent-feedback`,
    ...(slug ? [`feedback-slug-${slug}`, `feedback-metadata-${slug}`] : []),
    ...(areaIds?.map((areaId) => `feedback-area-${areaId}`) ?? []),
    `arr-feedback-${feedbackId}`,
  ].filter(Boolean);

  updateTags(tags, useRevalidate);
}

/**
 * Updates cache tags for entries and related data
 * @param feedbackId - Associated feedback ID
 * @param userId - User who created the entry
 * @param entryId - Entry ID (optional, for specific entry updates)
 * @param accountId - Account ID (optional, for account-related updates)
 * @param useRevalidate - Whether to use revalidateTag instead of updateTag
 */
export function updateEntryTags(
  feedbackId: string,
  userId: string,
  entryId?: string,
  accountId?: string,
  useRevalidate?: boolean,
): void {
  const tags = [
    `entries-${feedbackId}`,
    `entries-${userId}`,
    "recent-entries",
    "top-submitters",
    `top-submitters-feedback-${feedbackId}`,
    ...(entryId ? [`arr-entry-${entryId}`] : []),
    ...(accountId ? [`arr-account-${accountId}`] : []),
  ].filter(Boolean);

  updateTags(tags, useRevalidate);
}

/**
 * Updates cache tags for user-related data
 * @param userId - User ID
 * @param useRevalidate - Whether to use revalidateTag instead of updateTag
 */
export function updateUserTags(userId: string, useRevalidate?: boolean): void {
  updateTags([`user-${userId}`], useRevalidate);
}

/**
 * Updates cache tags for area-related data
 * @param areaId - Area ID
 * @param useRevalidate - Whether to use revalidateTag instead of updateTag
 */
export function updateAreaTags(areaId: string, useRevalidate?: boolean): void {
  updateTags(
    [
      `area-${areaId}`,
      `arr-area-${areaId}`,
      `feedback-area-${areaId}`,
      "all-areas",
    ],
    useRevalidate,
  );
}
