import { getAllFeedbackItems } from "../shared/get-all-feedback-items";
import { semanticSearchFeedback } from "../shared/semantic-search-feedback";

type Args = {
  query: string;
};

export async function semanticSearchWorkflow(args: Args) {
  "use workflow";

  const { query } = args;

  const allFeedbackItems = await getAllFeedbackItems();
  const { matches } = await semanticSearchFeedback(query, allFeedbackItems);

  return { matches };
}
