import { db } from "@feedback/db";
import { sfdcAccounts, sfdcOpportunities } from "@feedback/db/schema";
import { getAccount, getOpportunities } from "@/lib/snowflake";

export async function updateSfdcData(accountId: string) {
  "use step";

  try {
    const snowflakeAccount = await getAccount(accountId);

    if (snowflakeAccount) {
      await db
        .insert(sfdcAccounts)
        .values(snowflakeAccount)
        .onConflictDoUpdate({
          target: sfdcAccounts.id,
          set: {
            name: snowflakeAccount.name,
            type: snowflakeAccount.type,
            regionName: snowflakeAccount.regionName,
            arr: snowflakeAccount.arr,
            isEnterprise: snowflakeAccount.isEnterprise,
            website: snowflakeAccount.website,
            logo: snowflakeAccount.logo,
            link: snowflakeAccount.link,
            updatedAt: snowflakeAccount.updatedAt,
          },
        });

      const snowflakeOpportunities = await getOpportunities(accountId);

      for (const opportunity of snowflakeOpportunities) {
        await db
          .insert(sfdcOpportunities)
          .values(opportunity)
          .onConflictDoUpdate({
            target: sfdcOpportunities.id,
            set: {
              accountId: opportunity.accountId,
              name: opportunity.name,
              arr: opportunity.arr,
              stage: opportunity.stage,
              closeDate: opportunity.closeDate,
              updatedAt: opportunity.updatedAt,
            },
          });
      }
    }
  } catch (error) {
    console.error(
      `Error updating snowflake data in database for ${accountId}.`,
      error,
    );
  }
}
