import { updateEntryTags, updateTags } from "@/lib/update-tags";

type Args = {
  feedbackId: string;
  creatorId: string;
  entryId: string;
  accountId: string;
  feedbackSlug: string | null;
};

export async function revalidateEntryCache(args: Args) {
  "use step";

  const { feedbackId, creatorId, entryId, accountId, feedbackSlug } = args;

  // Update all related cache tags
  updateEntryTags(feedbackId, creatorId, entryId, accountId, true);

  // Update feedback metadata cache if slug exists
  if (feedbackSlug) {
    updateTags([`feedback-metadata-${feedbackSlug}`], true);
  }
}
