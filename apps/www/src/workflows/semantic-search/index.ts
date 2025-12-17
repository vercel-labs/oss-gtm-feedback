import { semanticSearchRequests } from "../shared/semantic-search-requests";

type Args = {
  query: string;
};

export async function semanticSearchWorkflow(args: Args) {
  "use workflow";

  const { query } = args;
  const { matches } = await semanticSearchRequests(query);
  return { matches };
}
