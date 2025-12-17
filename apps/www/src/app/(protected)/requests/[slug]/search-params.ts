import { createLoader, parseAsString, parseAsStringEnum } from "nuqs/server";

import { severityEnum } from "@feedback/db/schema";

// Search params for filtering feedback on request detail page
export const feedbackDetailSearchParams = {
  sort: parseAsStringEnum([
    "arr-asc",
    "arr-desc",
    "created-asc",
    "created-desc",
  ]),
  severity: parseAsStringEnum(severityEnum.enumValues),
  q: parseAsString.withDefault(""),
  fid: parseAsString.withDefault(""),
};

export const loadSearchParams = createLoader(feedbackDetailSearchParams);
