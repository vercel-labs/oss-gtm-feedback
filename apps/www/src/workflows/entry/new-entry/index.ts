import { revalidatePath } from "next/cache";
import { trackEvent } from "../../shared/track-event";
import { getFirehoseData } from "./steps/get-firehose-data";
import { sendFirehoseSlackMessage } from "./steps/send-slack-message";

type Args = {
  entryId: string;
  feedbackId: string;
  feedbackSlug: string | null;
  creatorId: string;
  accountId: string;
  severity: string;
};

export async function newEntryWorkflow(args: Args) {
  "use workflow";

  const { entryId } = args;

  // Fan out to multiple steps in parallel
  await Promise.all([
    revalidatePath(`/requests/${args.feedbackSlug}`),
    trackEvent({ ...args, type: "new-entry" }),
  ]);

  console.log(`Received new entry ${entryId} for firehose workflow`);

  // get data for firehose message
  const { entry, feedback, areas, account } = await getFirehoseData(entryId);

  console.log(`Queuing entry ${entry.id} to send firehose slack message`);

  await sendFirehoseSlackMessage(entry, feedback, areas, account);

  return { status: "success", entry: entry };
}
