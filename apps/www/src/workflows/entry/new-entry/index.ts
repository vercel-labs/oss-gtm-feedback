import { trackEvent } from "../../shared/track-event";
import { getFirehoseData } from "./steps/get-firehose-data";
import { revalidateEntryCache } from "./steps/revalidate-cache";
import { sendFirehoseSlackMessage } from "./steps/send-slack-message";
import { updateSfdcData } from "./steps/update-sfdc-data";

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

  const { entryId, accountId } = args;

  // Fan out to multiple steps in parallel
  await Promise.all([
    revalidateEntryCache(args),
    trackEvent({ ...args, type: "new-entry" }),
    updateSfdcData(accountId),
  ]);

  console.log(`Received new entry ${entryId} for firehose workflow`);

  // get data for firehose message after SFDC update completes
  const { entry, feedback, areas, account } = await getFirehoseData(entryId);

  console.log(`Queuing entry ${entry.id} to send firehose slack message`);

  await sendFirehoseSlackMessage(entry, feedback, areas, account);

  return { status: "success", entry: entry };
}
