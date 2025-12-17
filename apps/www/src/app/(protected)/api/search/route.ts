import { type NextRequest, NextResponse } from "next/server";

import {
  queryAccounts,
  queryAreas,
  queryFeedback,
  queryUsers,
} from "@/lib/search";
import type { SearchType } from "@/lib/search/types";

export async function searchByType(
  type: SearchType,
  query: string,
  limit: number,
) {
  try {
    switch (type) {
      case "account": {
        const result = await queryAccounts(query, limit);
        return result.data;
      }
      case "feedback": {
        const result = await queryFeedback(query, limit);
        return result.data;
      }
      case "user": {
        const result = await queryUsers(query, limit);
        return result.data;
      }
      case "area": {
        const result = await queryAreas(query, limit);
        return result.data;
      }
      default:
        return [];
    }
  } catch (error) {
    console.error(`Search error for type ${type}:`, error);
    return [];
  }
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const type = searchParams.get("type")?.trim() as SearchType;
  const query = searchParams.get("q")?.trim() || "";
  const limit = Math.min(parseInt(searchParams.get("limit") || "5"), 5);

  try {
    if (!query) {
      return NextResponse.json(
        { message: "query search parameter 'q' must be present" },
        { status: 400 },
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
      feedback: {},
      users: {},
      areas: {},
    };

    try {
      results.accounts = await queryAccounts(query, limit);
    } catch (error) {
      console.error("Account search error:", error);
    }

    try {
      results.feedback = await queryFeedback(query, limit);
    } catch (error) {
      console.error("Feedback search error:", error);
    }

    try {
      results.users = await queryUsers(query, limit);
    } catch (error) {
      console.error("User search error:", error);
    }

    try {
      results.areas = await queryAreas(query, limit);
    } catch (error) {
      console.error("Area search error:", error);
    }

    return NextResponse.json(results);
  } catch (error) {
    console.error("Unified search API error:", error);
    return NextResponse.json(
      {
        count: 0,
        results: type
          ? []
          : {
              accounts: [],
              opportunities: [],
              entries: [],
              feedback: [],
              users: [],
              areas: [],
            },
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
