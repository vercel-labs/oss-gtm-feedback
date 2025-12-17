import { unstable_cache } from "next/cache";
import { NextResponse } from "next/server";

import { db } from "@feedback/db";
import { getAccount } from "@/lib/snowflake/account";
import { getOpportunities } from "@/lib/snowflake/opportunity";
import { sortOpportunities } from "@/lib/sort";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  if (id == null) {
    return NextResponse.json(
      { success: false, message: "Missing accountId" },
      { status: 400 },
    );
  }

  try {
    // first check database for account
    const dbAccount = await db.query.sfdcAccounts.findFirst({
      where: (sfdcAccounts, { eq }) => eq(sfdcAccounts.id, id),
      with: {
        opportunities: true,
      },
    });

    if (dbAccount) {
      return NextResponse.json({
        success: true,
        account: dbAccount,
        opportunities: sortOpportunities(dbAccount.opportunities),
      });
    }

    // then check snowflake for account
    const snowflakeResult = await unstable_cache(
      async () => {
        const snowflakeAccount = await getAccount(id);
        if (!snowflakeAccount) return null;

        const opportunities = await getOpportunities(id);

        return {
          account: snowflakeAccount,
          opportunities,
        };
      },
      ["snowflake-account-by-id", id],
      {
        revalidate: 60 * 60 * 4, // 4 hours
        tags: ["snowflake-account", `snowflake-account:${id}`],
      },
    )();

    if (!snowflakeResult) {
      return NextResponse.json(
        {
          success: false,
          message: "Account not found",
          account: null,
          opportunities: [],
        },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      account: snowflakeResult.account,
      opportunities: sortOpportunities(snowflakeResult.opportunities),
    });
  } catch (error) {
    console.error("Error fetching account:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch account", opportunities: [] },
      { status: 500 },
    );
  }
}
