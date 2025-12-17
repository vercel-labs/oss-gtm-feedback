"use server";

import { db } from "@feedback/db";

export async function getSfdcAccountById(accountId: string) {
  // "use cache";
  // cacheTag(`sfdc-account-${accountId}`);

  return db.query.sfdcAccounts.findFirst({
    where: (sfdcAccounts, { eq }) => eq(sfdcAccounts.id, accountId),
  });
}
