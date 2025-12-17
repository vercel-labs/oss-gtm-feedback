import { processCustomerFeedback } from "../process-customer-entry";
import { getUserByEmail } from "../shared/get-user-by-email";
import { getSlackUserEmail } from "../shared/slack/get-slack-user-email";

type Args = {
  severity: "low" | "medium" | "high";
  accountId: string;
  opportunityId: string;
  customerPain: string;
  links: string[];
  submittedBy: string;
  submitterName: string;
  submittedAt: string;
};

export async function ingestSlackFeedbackWorkflow(args: Args) {
  "use workflow";

  const {
    customerPain,
    severity,
    accountId,
    opportunityId,
    links,
    submittedBy,
    submitterName,
  } = args;

  // Step 0: Get user email from Slack
  const userEmail = await getSlackUserEmail(submittedBy);

  // Step 0.5: Get userId from email (creates new user if no match found)
  const userId = await getUserByEmail(userEmail, submitterName);

  if (!userId) {
    throw new Error("Failed to get or create user");
  }

  // Step 1-4: Process customer feedback using shared workflow
  // This will run the workflow within the same workflow context instead of spawning a new runId
  const result = await processCustomerFeedback({
    customerPain,
    severity,
    accountId,
    opportunityId,
    links,
    userId,
    source: "slack",
    submitterName,
    submittedBy,
  });

  return result;
}
