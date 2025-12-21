import { getAllRequests } from "../shared/get-all-requests";
import { semanticSearchRequests } from "../shared/semantic-search-requests";

type Args = {
  query: string;
};

export async function semanticSearchWorkflow(args: Args) {
  "use workflow";

  const { query } = args;

  const allRequests = await getAllRequests();
  const { matches } = await semanticSearchRequests(query, allRequests);

  return { matches };
}
