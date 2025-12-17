"use server";

import { db } from "@feedback/db";

export async function getSfdcAccountById(accountId: string) {
  return db.query.sfdcAccounts.findFirst({
    where: (sfdcAccounts, { eq }) => eq(sfdcAccounts.id, accountId),
  });
}
