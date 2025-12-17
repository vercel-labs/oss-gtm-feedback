import type { SfdcAccount } from "@feedback/db/types";
import { CLIENT_ENV } from "@/lib/env.client";
import { executeQuery } from "@/lib/snowflake/utils";

interface SnowflakeAccount {
  SFDC_ACCOUNT_ID: string;
  ACCOUNT_NAME: string;
  ACCOUNT_TYPE: string;
  REGION_NAME?: string;
  ANNUAL_RECURRING_REVENUE?: number;
  IS_ACTIVE_ENTERPRISE_CUSTOMER?: boolean;
  UPDATED_AT?: string;
  ACCOUNT_LINK?: string;
  WEBSITE?: string;
}

export async function getAccount(id: string): Promise<SfdcAccount | null> {
  try {
    const sql = `
      SELECT
        SFDC_ACCOUNT_ID,
        ACCOUNT_NAME,
        ACCOUNT_TYPE,
        REGION_NAME,
        ANNUAL_RECURRING_REVENUE,
        IS_ACTIVE_ENTERPRISE_CUSTOMER,
        UPDATED_AT,
        ACCOUNT_LINK,
        WEBSITE,
        SUMBLE_ORG_ID
      FROM DWH_PROD.ANALYTICS.ACCOUNTS
      WHERE SFDC_ACCOUNT_ID = ?
        AND (
        (REGION_NAME IS NOT NULL AND REGION_NAME NOT ILIKE '%Not Enough Info%')
          OR WEBSITE IS NOT NULL
          OR SUMBLE_ORG_ID IS NOT NULL
        )
        AND UPDATED_AT >= DATEADD(year, -1, CURRENT_DATE())
        LIMIT 1
    `;

    const snowflakeAccount = await executeQuery<SnowflakeAccount>(sql, [id], {
      single: true,
    });

    if (snowflakeAccount == null) {
      return null;
    }

    return snowflakeAccountToAccount(snowflakeAccount);
  } catch (error) {
    console.error("Error fetching account by id:", error);
    return null;
  }
}

export async function searchAccounts(
  searchTerm: string,
  limit: number = 20,
): Promise<SfdcAccount[]> {
  try {
    const sql = `
      SELECT 
        SFDC_ACCOUNT_ID,
        ACCOUNT_NAME,
        ACCOUNT_TYPE,
        REGION_NAME,
        ANNUAL_RECURRING_REVENUE,
        IS_ACTIVE_ENTERPRISE_CUSTOMER,
        UPDATED_AT,
        ACCOUNT_LINK,
        WEBSITE,
        SUMBLE_ORG_ID
      FROM DWH_PROD.ANALYTICS.ACCOUNTS
      WHERE (SFDC_ACCOUNT_ID = ? OR ACCOUNT_NAME ILIKE ?)
      AND (
        (REGION_NAME IS NOT NULL AND REGION_NAME NOT ILIKE '%Not Enough Info%')
        OR WEBSITE IS NOT NULL
        OR SUMBLE_ORG_ID IS NOT NULL
      )
      AND UPDATED_AT >= DATEADD(year, -1, CURRENT_DATE())
      ORDER BY ANNUAL_RECURRING_REVENUE DESC NULLS LAST, UPDATED_AT DESC
      LIMIT ?
    `;

    const snowflakeAccounts = await executeQuery<SnowflakeAccount[]>(sql, [
      searchTerm,
      `%${searchTerm}%`,
      limit,
    ]);

    return snowflakeAccounts.map((snowflakeAccount) =>
      snowflakeAccountToAccount(snowflakeAccount),
    );
  } catch (error) {
    console.error("Error searching accounts:", error);
    return [];
  }
}

function snowflakeAccountToAccount(
  snowflakeAccount: SnowflakeAccount,
): SfdcAccount {
  return {
    id: snowflakeAccount.SFDC_ACCOUNT_ID,
    name: snowflakeAccount.ACCOUNT_NAME,
    type: snowflakeAccount.ACCOUNT_TYPE || null,
    regionName: snowflakeAccount.REGION_NAME || null,
    arr: snowflakeAccount.ANNUAL_RECURRING_REVENUE
      ? Number(snowflakeAccount.ANNUAL_RECURRING_REVENUE)
      : 0,
    isEnterprise: snowflakeAccount.IS_ACTIVE_ENTERPRISE_CUSTOMER || false,
    website: snowflakeAccount.WEBSITE || null,
    logo: snowflakeAccount.WEBSITE
      ? `https://img.logo.dev/${snowflakeAccount.WEBSITE}?token=${CLIENT_ENV.NEXT_PUBLIC_LOGO_DEV_TOKEN}&size=96&format=webp`
      : null,
    link: snowflakeAccount.ACCOUNT_LINK || null,
    createdAt: new Date().toISOString(),
    updatedAt: snowflakeAccount.UPDATED_AT
      ? new Date(snowflakeAccount.UPDATED_AT).toISOString()
      : new Date().toISOString(),
  };
}
