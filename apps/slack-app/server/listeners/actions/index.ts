import type { App } from "@slack/bolt";
import { feedbackButtonsCallback } from "./feedback-button-action";
import { feedbackApprovalCallback } from "./feedback-approval-action";
import { entryMatchApprovalCallback } from "./entry-match-approval-action";
import sampleActionCallback from "./sample-action";

const register = (app: App) => {
  app.action("sample_action_id", sampleActionCallback);
  app.action("feedback", feedbackButtonsCallback);
  app.action("feedback_approval_approve", feedbackApprovalCallback);
  app.action("feedback_approval_ignore", feedbackApprovalCallback);
  app.action("entry_match_approval_approve", entryMatchApprovalCallback);
  app.action("entry_match_approval_decline", entryMatchApprovalCallback);
};

export default { register };
