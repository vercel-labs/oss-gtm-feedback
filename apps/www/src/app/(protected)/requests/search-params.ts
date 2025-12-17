import {
  createLoader,
  parseAsBoolean,
  parseAsString,
  parseAsStringEnum,
} from "nuqs/server";

import { feedbackStatusEnum, severityEnum } from "@feedback/db/schema";

// Describe your search params, and reuse this in useQueryStates / createSerializer:
export const feedbackSearchParams = {
  sort: parseAsStringEnum([
    "arr-asc",
    "arr-desc",
    "created-asc",
    "created-desc",
    "updated-asc",
    "updated-desc",
    "entries-asc",
    "entries-desc",
    "smart-desc",
  ]),
  status: parseAsStringEnum(feedbackStatusEnum.enumValues),
  area: parseAsString,
  severity: parseAsStringEnum(severityEnum.enumValues),
  q: parseAsString.withDefault(""),
  sa: parseAsBoolean.withDefault(false), // showAnalytics - controls analytics sheet visibility
};

export const loadSearchParams = createLoader(feedbackSearchParams);
