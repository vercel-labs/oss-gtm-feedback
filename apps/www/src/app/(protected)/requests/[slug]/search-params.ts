import { createLoader, parseAsString, parseAsStringEnum } from "nuqs/server";

import { severityEnum } from "@feedback/db/schema";

// Search params for filtering entries on feedback detail page
export const feedbackDetailSearchParams = {
  sort: parseAsStringEnum([
    "arr-asc",
    "arr-desc",
    "created-asc",
    "created-desc",
  ]),
  severity: parseAsStringEnum(severityEnum.enumValues),
  q: parseAsString.withDefault(""),
  eid: parseAsString.withDefault(""),
};

export const loadSearchParams = createLoader(feedbackDetailSearchParams);
