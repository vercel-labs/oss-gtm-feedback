import type { SfdcOpportunity } from "@feedback/db/types";

export function sortOpportunities(opportunities: SfdcOpportunity[]) {
  return opportunities.sort((a, b) => {
    const arrA = a.arr ?? 0;
    const arrB = b.arr ?? 0;
    return arrB - arrA;
  });
}
