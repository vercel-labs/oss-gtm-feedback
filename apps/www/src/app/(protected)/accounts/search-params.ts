import { createLoader, parseAsString, parseAsStringEnum } from "nuqs/server";

// Describe your search params, and reuse this in useQueryStates / createSerializer:
export const accountsSearchParams = {
  q: parseAsString.withDefault("").withOptions({ clearOnDefault: true }),
  sort: parseAsStringEnum([
    "arr-asc",
    "arr-desc",
    "entries-asc",
    "entries-desc",
  ]),
};

export const loadSearchParams = createLoader(accountsSearchParams);
