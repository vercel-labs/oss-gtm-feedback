import { revalidatePath } from "next/cache";
import { trackEvent } from "../../shared/track-event";
import { getFirehoseData } from "../../request/new-request/steps/get-firehose-data";
import { sendFirehoseSlackMessage } from "./steps/send-slack-message";

type Args = {
  feedbackId: string;
  requestId: string;
  requestSlug: string | null;
  creatorId: string;
  accountId: string;
  severity: string;
};

export async function newFeedbackWorkflow(args: Args) {
  "use workflow";

  const { feedbackId } = args;

  // Fan out to multiple steps in parallel
  await Promise.all([
    revalidatePath(`/requests/${args.requestSlug}`),
    trackEvent({ ...args, type: "new-feedback" }),
  ]);

  console.log(`Received new feedback ${feedbackId} for firehose workflow`);

  // get data for firehose message
  const { feedback, request, areas, account } =
    await getFirehoseData(feedbackId);

  console.log(`Queuing feedback ${feedback.id} to send firehose slack message`);

  await sendFirehoseSlackMessage(feedback, request, areas, account);

  return { status: "success", feedback: feedback };
}
