import { createLoader, parseAsString, parseAsStringEnum } from "nuqs/server";

export const areasSearchParams = {
  q: parseAsString.withDefault("").withOptions({ clearOnDefault: true }),
  sort: parseAsStringEnum([
    "feedback-asc",
    "feedback-desc",
    "requests-asc",
    "requests-desc",
    "arr-asc",
    "arr-desc",
  ]),
};

export const loadSearchParams = createLoader(areasSearchParams);
