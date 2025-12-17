import type { SfdcOpportunity } from "@feedback/db/types";
import { executeQuery } from "@/lib/snowflake/utils";

interface SnowflakeOpportunity {
  SFDC_OPPORTUNITY_ID: string;
  SFDC_ACCOUNT_ID: string;
  OPPORTUNITY_NAME: string;
  NEW_AND_EXPANSION_ANNUAL_RECURRING_REVENUE: number;
  OPPORTUNITY_STAGE: string;
  CLOSE_ON: string; // ISO date string
}

export async function getOpportunity(
  id: string,
): Promise<SfdcOpportunity | null> {
  if (!id) return null;

  try {
    const sql = `
      SELECT 
        SFDC_OPPORTUNITY_ID,
        SFDC_ACCOUNT_ID,
        OPPORTUNITY_NAME,
        NEW_AND_EXPANSION_ANNUAL_RECURRING_REVENUE,
        OPPORTUNITY_STAGE,
        CLOSE_ON
      FROM DWH_PROD.ANALYTICS.OPPORTUNITIES
      WHERE SFDC_OPPORTUNITY_ID = ?
      LIMIT 1
    `;

    const snowflakeOpportunity = await executeQuery<SnowflakeOpportunity>(
      sql,
      [id],
      { single: true },
    );

    if (snowflakeOpportunity == null) {
      return null;
    }

    return snowflakeOpportunityToOpportunity(snowflakeOpportunity);
  } catch (error) {
    console.error("Error fetching opportunity:", error);
    return null;
  }
}

export async function getOpportunities(
  accountId: string,
): Promise<SfdcOpportunity[]> {
  if (!accountId) return [];
  try {
    const sql = `
      SELECT
        SFDC_OPPORTUNITY_ID,
        SFDC_ACCOUNT_ID,
        OPPORTUNITY_NAME,
        NEW_AND_EXPANSION_ANNUAL_RECURRING_REVENUE,
        OPPORTUNITY_STAGE,
        CLOSE_ON
      FROM DWH_PROD.ANALYTICS.OPPORTUNITIES
      WHERE SFDC_ACCOUNT_ID = ?
      ORDER BY
        CLOSE_ON DESC,
        NEW_AND_EXPANSION_ANNUAL_RECURRING_REVENUE DESC
    `;

    const snowflakeOpportunities = await executeQuery<SnowflakeOpportunity[]>(
      sql,
      [accountId],
    );

    return snowflakeOpportunities.map((snowflakeOpportunity) =>
      snowflakeOpportunityToOpportunity(snowflakeOpportunity),
    );
  } catch (error) {
    console.error("Error fetching opportunities:", error);
    return [];
  }
}

function snowflakeOpportunityToOpportunity(
  snowflakeOpportunity: SnowflakeOpportunity,
): SfdcOpportunity {
  return {
    id: snowflakeOpportunity.SFDC_OPPORTUNITY_ID,
    accountId: snowflakeOpportunity.SFDC_ACCOUNT_ID,
    name: snowflakeOpportunity.OPPORTUNITY_NAME,
    arr: snowflakeOpportunity.NEW_AND_EXPANSION_ANNUAL_RECURRING_REVENUE
      ? Number(snowflakeOpportunity.NEW_AND_EXPANSION_ANNUAL_RECURRING_REVENUE)
      : 0,
    stage: snowflakeOpportunity.OPPORTUNITY_STAGE || null,
    closeDate: new Date(snowflakeOpportunity.CLOSE_ON),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}
