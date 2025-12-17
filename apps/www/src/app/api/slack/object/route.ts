import { NextResponse } from "next/server";
import { arrayContains, inArray } from "drizzle-orm";
import { z } from "zod";

import { slackHandler } from "@/lib/api/handlers";
import { db } from "@feedback/db";
import { getAccountArr, getAreaArr } from "@/lib/queries/arr";
import { getFeedbackItemBySlugOrId } from "@/lib/queries/feedback";
import { getAreaBySlug } from "@/lib/queries/areas";
import { getSfdcAccountById } from "@/lib/queries/sfdc";

const objectQuerySchema = z.object({
  type: z.enum(["feedback", "entry", "area", "account"]),
  slug: z.string().optional(),
  id: z.string().optional(),
  entryId: z.string().optional(),
});

async function handleFeedbackType(
  slug?: string,
  id?: string,
  entryId?: string,
): Promise<NextResponse> {
  const feedback = await getFeedbackItemBySlugOrId({ slug, id });

  if (!feedback) {
    return NextResponse.json(
      { success: false, error: "Feedback not found" },
      { status: 404 },
    );
  }

  // If entryId is provided, return entry data instead
  if (entryId) {
    const entry = await db.query.entries.findFirst({
      where: (entries, { eq, and }) =>
        and(eq(entries.id, entryId), eq(entries.feedbackId, feedback.id)),
      with: {
        account: true,
        feedback: {
          columns: { id: true, title: true, slug: true },
        },
        user: {
          columns: { id: true, name: true },
        },
      },
    });

    if (!entry) {
      return NextResponse.json(
        { success: false, error: "Entry not found" },
        { status: 404 },
      );
    }

    const arr = await getAccountArr(entry.accountId);

    return NextResponse.json({
      success: true,
      data: {
        arr,
        id: entry.id,
        type: "entry",
        description: entry.description,
        severity: entry.severity,
        externalLinks: entry.externalLinks || [],
        feedbackSlug: entry.feedback?.slug,
        feedbackTitle: entry.feedback?.title,
        title: entry.account?.name || "Unknown Account",
        entryCreatorName: entry.user?.name || null,
        createdAt: entry.createdAt,
      },
    });
  }

  const entries = await db.query.entries.findMany({
    where: (entries, { eq }) => eq(entries.feedbackId, feedback.id),
    columns: { id: true, opportunityId: true },
  });

  const entriesCount = entries.length;

  const opportunityIds = entries
    .map(({ opportunityId }) => opportunityId)
    .filter((opportunityId): opportunityId is string => opportunityId != null);

  let arr = 0;
  if (opportunityIds.length > 0) {
    const opportunities = await db.query.sfdcOpportunities.findMany({
      where: (opportunities) => inArray(opportunities.id, opportunityIds),
    });

    arr = opportunities.reduce((sum, opp) => {
      if (opp?.arr == null) return sum;
      return sum + opp.arr;
    }, 0);
  }

  const feedbackWithRelations = await db.query.feedback.findFirst({
    where: (fb, { eq }) => eq(fb.id, feedback.id),
    with: {
      user: {
        columns: { id: true, name: true },
      },
    },
  });

  let areaNames: string[] = [];
  if (feedback.areaIds && feedback.areaIds.length > 0) {
    const areas = await db.query.areas.findMany({
      where: (areas, { inArray }) => inArray(areas.id, feedback.areaIds),
      columns: { name: true },
    });
    areaNames = areas.map((area) => area.name);
  }

  return NextResponse.json({
    success: true,
    data: {
      type: "feedback",
      id: feedback.id,
      slug: feedback.slug,
      title: feedback.title,
      description: feedback.description || "",
      arr,
      entriesCount,
      areaNames: areaNames.length > 0 ? areaNames.join(", ") : null,
      creatorName: feedbackWithRelations?.user?.name || null,
      createdAt: feedback.createdAt,
    },
  });
}

async function handleEntryType(id: string): Promise<NextResponse> {
  const entry = await db.query.entries.findFirst({
    where: (entries, { eq }) => eq(entries.id, id),
    with: {
      account: true,
      feedback: {
        columns: { id: true, title: true },
      },
      user: {
        columns: { id: true, name: true },
      },
    },
  });

  if (!entry) {
    return NextResponse.json(
      {
        success: false,
        error: "Entry not found",
      },
      { status: 404 },
    );
  }

  const arr = await getAccountArr(entry.accountId);

  const entryFeedback = await db.query.feedback.findFirst({
    where: (feedback, { eq }) => eq(feedback.id, entry.feedbackId),
    columns: { slug: true },
  });

  return NextResponse.json({
    success: true,
    data: {
      type: "entry",
      id: entry.id,
      title: entry.account?.name || "Unknown Account",
      description: entry.description,
      arr,
      severity: entry.severity,
      externalLinks: entry.externalLinks || [],
      feedbackTitle: entry.feedback?.title,
      feedbackSlug: entryFeedback?.slug,
      entryCreatorName: entry.user?.name || null,
      createdAt: entry.createdAt,
    },
  });
}

async function handleAreaType(
  slug?: string,
  id?: string,
): Promise<NextResponse> {
  // getAreaBySlug only accepts slug, so if we have id, we need to query by id first
  let area: Awaited<ReturnType<typeof getAreaBySlug>> | null = null;
  if (slug) {
    area = await getAreaBySlug(slug);
  } else if (id) {
    const areaById = await db.query.areas.findFirst({
      where: (areas, { eq }) => eq(areas.id, id),
    });
    area = areaById || null;
  }

  if (!area) {
    return NextResponse.json(
      {
        success: false,
        error: "Area not found",
      },
      { status: 404 },
    );
  }

  const areaId = area.id;
  const arr = await getAreaArr(areaId);

  const feedbackItems = await db.query.feedback.findMany({
    where: (feedback) => arrayContains(feedback.areaIds, [areaId]),
    columns: { id: true, title: true, slug: true },
  });

  const feedbackWithArr = await Promise.all(
    feedbackItems.map(async (feedback) => {
      const entries = await db.query.entries.findMany({
        where: (entries, { eq }) => eq(entries.feedbackId, feedback.id),
        columns: { id: true, opportunityId: true },
      });

      const opportunityIds = entries
        .map(({ opportunityId }) => opportunityId)
        .filter(
          (opportunityId): opportunityId is string => opportunityId != null,
        );

      let feedbackArr = 0;
      if (opportunityIds.length > 0) {
        const opportunities = await db.query.sfdcOpportunities.findMany({
          where: (opportunities) => inArray(opportunities.id, opportunityIds),
        });

        feedbackArr = opportunities.reduce((sum, opp) => {
          if (opp?.arr == null) return sum;
          return sum + opp.arr;
        }, 0);
      }

      return {
        id: feedback.id,
        title: feedback.title,
        slug: feedback.slug,
        arr: feedbackArr,
      };
    }),
  );

  const topFeatureRequests = feedbackWithArr
    .sort((a, b) => b.arr - a.arr)
    .slice(0, 3)
    .map((f) => ({
      title: f.title,
      slug: f.slug,
      arr: f.arr,
    }));

  return NextResponse.json({
    success: true,
    data: {
      type: "area",
      id: areaId,
      slug: area.slug,
      title: area.name,
      description: area.description || "",
      arr,
      feedbackCount: feedbackItems.length,
      topFeatureRequests,
    },
  });
}

async function handleAccountType(id: string): Promise<NextResponse> {
  const account = await getSfdcAccountById(id);

  if (!account) {
    return NextResponse.json(
      {
        success: false,
        error: "Account not found",
      },
      { status: 404 },
    );
  }

  const arr = await getAccountArr(account.id);

  const entries = await db.query.entries.findMany({
    where: (entries, { eq }) => eq(entries.accountId, account.id),
    columns: { id: true, severity: true },
  });

  const severityCounts = {
    low: entries.filter((e) => e.severity === "low").length,
    medium: entries.filter((e) => e.severity === "medium").length,
    high: entries.filter((e) => e.severity === "high").length,
  };

  return NextResponse.json({
    success: true,
    data: {
      type: "account",
      id: account.id,
      name: account.name,
      title: account.name,
      accountType: account.type || "",
      description: account.type || "",
      website: account.website || null,
      arr,
      entryCount: entries.length,
      entriesCount: entries.length,
      severityCounts,
    },
  });
}

export const GET = slackHandler(async (request) => {
  try {
    const { searchParams } = new URL(request.url);
    const params = {
      type: searchParams.get("type"),
      slug: searchParams.get("slug") || undefined,
      id: searchParams.get("id") || undefined,
      entryId: searchParams.get("entryId") || undefined,
    };

    // Validate query params
    const validationResult = objectQuerySchema.safeParse(params);

    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid query parameters",
          details: validationResult.error.issues,
        },
        { status: 400 },
      );
    }

    const { type, slug, id, entryId } = validationResult.data;

    switch (type) {
      case "feedback": {
        if (!slug && !id) {
          return NextResponse.json(
            {
              success: false,
              error: "slug or id is required for feedback type",
            },
            { status: 400 },
          );
        }
        return await handleFeedbackType(slug, id, entryId);
      }

      case "entry": {
        if (!id) {
          return NextResponse.json(
            { success: false, error: "id is required for entry type" },
            { status: 400 },
          );
        }
        return await handleEntryType(id);
      }

      case "area": {
        if (!slug && !id) {
          return NextResponse.json(
            { success: false, error: "slug or id is required for area type" },
            { status: 400 },
          );
        }
        return await handleAreaType(slug, id);
      }

      case "account": {
        if (!id) {
          return NextResponse.json(
            { success: false, error: "id is required for account type" },
            { status: 400 },
          );
        }
        return await handleAccountType(id);
      }

      default:
        return NextResponse.json(
          { success: false, error: "Unsupported type" },
          { status: 400 },
        );
    }
  } catch (error) {
    console.error("Error processing Slack object request:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
});
