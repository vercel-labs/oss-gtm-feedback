import { type NextRequest, NextResponse } from "next/server";

import type { SearchResult, SearchType } from "@/lib/search/types";
import { searchAccounts } from "@/lib/snowflake";

async function querySnowflakeAccounts(
  query: string,
  limit: number,
): Promise<SearchResult<"account">> {
  const accounts = await searchAccounts(query, limit);

  return {
    type: "account" as const,
    data: accounts,
  };
}

async function searchByType(type: SearchType, query: string, limit: number) {
  try {
    switch (type) {
      case "account": {
        const { data } = await querySnowflakeAccounts(query, limit);
        return data;
      }
      default:
        return [];
    }
  } catch (error) {
    console.error(`Snowflake search error for type ${type}:`, error);
    return [];
  }
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const type = searchParams.get("type")?.trim() as SearchType;
  const query = searchParams.get("q")?.trim() || "";
  const limit = Math.min(parseInt(searchParams.get("limit") || "10"), 10);

  try {
    if (!query) {
      return NextResponse.json(
        { message: "query search parameter 'q' must be present" },
        { status: 405 },
      );
    }

    if (type) {
      const results = await searchByType(type, query, limit);
      return NextResponse.json({
        count: results.length,
        results,
      });
    }

    const results = {
      accounts: {},
      opportunities: {},
    };

    try {
      results.accounts = await querySnowflakeAccounts(query, limit);
    } catch (error) {
      console.error("Snowflake account search error:", error);
    }

    return NextResponse.json(results);
  } catch (error) {
    console.error("Snowflake search API error:", error);
    return NextResponse.json(
      {
        count: 0,
        results: type
          ? []
          : {
              accounts: { type: "account", data: [] },
              opportunities: { type: "opportunity", data: [] },
            },
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
