import { db } from "@feedback/db";
import { sfdcAccounts, sfdcOpportunities } from "@feedback/db/schema";
import { getAccount, getOpportunities, getOpportunity } from "@/lib/snowflake";

export async function updateSfdcDataWorkflow() {
  "use workflow";

  const accountIds = await getUniqueAccountIds();
  const allOpportunityIds = await getAllOpportunityIds(accountIds);

  const [accountsUpdated, opportunitiesUpdated] = await Promise.all([
    syncSfdcAccounts(accountIds),
    syncSfdcOpportunities(allOpportunityIds),
  ]);

  return {
    status: "success",
    accountsUpdated,
    opportunitiesUpdated,
  };
}

async function getUniqueAccountIds(): Promise<Set<string>> {
  "use step";

  const entries = await db.query.entries.findMany({
    columns: {
      accountId: true,
    },
  });

  const accountIds = new Set(entries.map((entry) => entry.accountId));

  console.log(`Found ${accountIds.size} total unique account IDs`);

  return accountIds;
}

async function getAllOpportunityIds(
  accountIds: Set<string>,
): Promise<Set<string>> {
  "use step";

  const allOpportunityIds = new Set<string>();

  // Get opportunity IDs directly referenced in entries
  const entries = await db.query.entries.findMany({
    columns: {
      opportunityId: true,
    },
  });

  entries.forEach((entry) => {
    if (entry.opportunityId) {
      allOpportunityIds.add(entry.opportunityId);
    }
  });

  // Get opportunity IDs from all accounts that have entries
  for (const accountId of accountIds) {
    try {
      const opportunities = await getOpportunities(accountId);
      opportunities.forEach((opp) => allOpportunityIds.add(opp.id));
    } catch (error) {
      console.error(
        `Error getting opportunities for account ${accountId}:`,
        error,
      );
    }
  }

  console.log(`Found ${allOpportunityIds.size} total unique opportunity IDs`);

  return allOpportunityIds;
}

async function syncSingleAccount(accountId: string): Promise<boolean> {
  "use step";

  try {
    const account = await getAccount(accountId);

    if (account) {
      await db
        .insert(sfdcAccounts)
        .values({
          id: account.id,
          name: account.name,
          type: account.type,
          regionName: account.regionName,
          arr: account.arr,
          isEnterprise: account.isEnterprise,
          website: account.website,
          logo: account.logo,
          link: account.link,
        })
        .onConflictDoUpdate({
          target: sfdcAccounts.id,
          set: {
            name: account.name,
            type: account.type,
            regionName: account.regionName,
            arr: account.arr,
            isEnterprise: account.isEnterprise,
            website: account.website,
            logo: account.logo,
            link: account.link,
            updatedAt: new Date().toISOString(),
          },
        });
      return true;
    }

    console.warn(`Account ${accountId} not found in Snowflake`);
    return false;
  } catch (error) {
    console.error(`Error updating account ${accountId}:`, error);
    return false;
  }
}

async function syncSfdcAccounts(accountIds: Set<string>): Promise<number> {
  let accountsUpdated = 0;

  for (const accountId of accountIds) {
    const updated = await syncSingleAccount(accountId);
    if (updated) {
      accountsUpdated++;
    }
  }

  return accountsUpdated;
}

async function syncSingleOpportunity(opportunityId: string): Promise<boolean> {
  "use step";

  try {
    const opportunity = await getOpportunity(opportunityId);

    if (opportunity) {
      await db
        .insert(sfdcOpportunities)
        .values({
          id: opportunity.id,
          accountId: opportunity.accountId,
          name: opportunity.name,
          arr: opportunity.arr,
          stage: opportunity.stage,
          closeDate: opportunity.closeDate,
        })
        .onConflictDoUpdate({
          target: sfdcOpportunities.id,
          set: {
            name: opportunity.name,
            arr: opportunity.arr,
            accountId: opportunity.accountId,
            stage: opportunity.stage,
            closeDate: opportunity.closeDate,
            updatedAt: new Date().toISOString(),
          },
        });
      return true;
    }

    console.warn(`Opportunity ${opportunityId} not found in Snowflake`);
    return false;
  } catch (error) {
    console.error(`Error updating opportunity ${opportunityId}:`, error);
    return false;
  }
}

async function syncSfdcOpportunities(
  opportunityIds: Set<string>,
): Promise<number> {
  let opportunitiesUpdated = 0;

  for (const opportunityId of opportunityIds) {
    const updated = await syncSingleOpportunity(opportunityId);
    if (updated) {
      opportunitiesUpdated++;
    }
  }

  return opportunitiesUpdated;
}
