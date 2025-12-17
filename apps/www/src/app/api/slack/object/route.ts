import { NextResponse } from "next/server";
import { arrayContains, inArray } from "drizzle-orm";
import { z } from "zod";

import { slackHandler } from "@/lib/api/handlers";
import { db } from "@feedback/db";
import { getAccountArr, getAreaArr } from "@/lib/queries/arr";
import { getRequestBySlugOrId } from "@/lib/queries/requests";
import { getAreaBySlug } from "@/lib/queries/areas";
import { getSfdcAccountById } from "@/lib/queries/sfdc";

const objectQuerySchema = z.object({
  type: z.enum(["request", "feedback", "area", "account"]),
  slug: z.string().optional(),
  id: z.string().optional(),
  feedbackId: z.string().optional(),
});

async function handleRequestType(
  slug?: string,
  id?: string,
  feedbackId?: string,
): Promise<NextResponse> {
  const request = await getRequestBySlugOrId({ slug, id });

  if (!request) {
    return NextResponse.json(
      { success: false, error: "Request not found" },
      { status: 404 },
    );
  }

  // If feedbackId is provided, return feedback data instead
  if (feedbackId) {
    const feedback = await db.query.feedback.findFirst({
      where: (fb, { eq, and }) =>
        and(eq(fb.id, feedbackId), eq(fb.requestId, request.id)),
      with: {
        account: true,
        request: {
          columns: { id: true, title: true, slug: true },
        },
        user: {
          columns: { id: true, name: true },
        },
      },
    });

    if (!feedback) {
      return NextResponse.json(
        { success: false, error: "Feedback not found" },
        { status: 404 },
      );
    }

    const arr = await getAccountArr(feedback.accountId);

    return NextResponse.json({
      success: true,
      data: {
        arr,
        id: feedback.id,
        type: "feedback",
        description: feedback.description,
        severity: feedback.severity,
        externalLinks: feedback.externalLinks || [],
        requestSlug: feedback.request?.slug,
        requestTitle: feedback.request?.title,
        title: feedback.account?.name || "Unknown Account",
        feedbackCreatorName: feedback.user?.name || null,
        createdAt: feedback.createdAt,
      },
    });
  }

  const feedbackItems = await db.query.feedback.findMany({
    where: (fb, { eq }) => eq(fb.requestId, request.id),
    columns: { id: true, opportunityId: true },
  });

  const feedbackCount = feedbackItems.length;

  const opportunityIds = feedbackItems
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

  const requestWithRelations = await db.query.requests.findFirst({
    where: (req, { eq }) => eq(req.id, request.id),
    with: {
      user: {
        columns: { id: true, name: true },
      },
    },
  });

  let areaNames: string[] = [];
  if (request.areaIds && request.areaIds.length > 0) {
    const areas = await db.query.areas.findMany({
      where: (areas, { inArray }) => inArray(areas.id, request.areaIds),
      columns: { name: true },
    });
    areaNames = areas.map((area) => area.name);
  }

  return NextResponse.json({
    success: true,
    data: {
      type: "request",
      id: request.id,
      slug: request.slug,
      title: request.title,
      description: request.description || "",
      arr,
      feedbackCount,
      areaNames: areaNames.length > 0 ? areaNames.join(", ") : null,
      creatorName: requestWithRelations?.user?.name || null,
      createdAt: request.createdAt,
    },
  });
}

async function handleFeedbackType(id: string): Promise<NextResponse> {
  const feedback = await db.query.feedback.findFirst({
    where: (fb, { eq }) => eq(fb.id, id),
    with: {
      account: true,
      request: {
        columns: { id: true, title: true },
      },
      user: {
        columns: { id: true, name: true },
      },
    },
  });

  if (!feedback) {
    return NextResponse.json(
      {
        success: false,
        error: "Feedback not found",
      },
      { status: 404 },
    );
  }

  const arr = await getAccountArr(feedback.accountId);

  const feedbackRequest = await db.query.requests.findFirst({
    where: (requests, { eq }) => eq(requests.id, feedback.requestId),
    columns: { slug: true },
  });

  return NextResponse.json({
    success: true,
    data: {
      type: "feedback",
      id: feedback.id,
      title: feedback.account?.name || "Unknown Account",
      description: feedback.description,
      arr,
      severity: feedback.severity,
      externalLinks: feedback.externalLinks || [],
      requestTitle: feedback.request?.title,
      requestSlug: feedbackRequest?.slug,
      feedbackCreatorName: feedback.user?.name || null,
      createdAt: feedback.createdAt,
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

  const requests = await db.query.requests.findMany({
    where: (requests) => arrayContains(requests.areaIds, [areaId]),
    columns: { id: true, title: true, slug: true },
  });

  const requestsWithArr = await Promise.all(
    requests.map(async (request) => {
      const feedbackItems = await db.query.feedback.findMany({
        where: (fb, { eq }) => eq(fb.requestId, request.id),
        columns: { id: true, opportunityId: true },
      });

      const opportunityIds = feedbackItems
        .map(({ opportunityId }) => opportunityId)
        .filter(
          (opportunityId): opportunityId is string => opportunityId != null,
        );

      let requestArr = 0;
      if (opportunityIds.length > 0) {
        const opportunities = await db.query.sfdcOpportunities.findMany({
          where: (opportunities) => inArray(opportunities.id, opportunityIds),
        });

        requestArr = opportunities.reduce((sum, opp) => {
          if (opp?.arr == null) return sum;
          return sum + opp.arr;
        }, 0);
      }

      return {
        id: request.id,
        title: request.title,
        slug: request.slug,
        arr: requestArr,
      };
    }),
  );

  const topFeatureRequests = requestsWithArr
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
      requestCount: requests.length,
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

  const feedbackItems = await db.query.feedback.findMany({
    where: (fb, { eq }) => eq(fb.accountId, account.id),
    columns: { id: true, severity: true },
  });

  const severityCounts = {
    low: feedbackItems.filter((fb) => fb.severity === "low").length,
    medium: feedbackItems.filter((fb) => fb.severity === "medium").length,
    high: feedbackItems.filter((fb) => fb.severity === "high").length,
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
      feedbackCount: feedbackItems.length,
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
      feedbackId: searchParams.get("feedbackId") || undefined,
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

    const { type, slug, id, feedbackId } = validationResult.data;

    switch (type) {
      case "request": {
        if (!slug && !id) {
          return NextResponse.json(
            {
              success: false,
              error: "slug or id is required for request type",
            },
            { status: 400 },
          );
        }
        return await handleRequestType(slug, id, feedbackId);
      }

      case "feedback": {
        if (!id) {
          return NextResponse.json(
            { success: false, error: "id is required for feedback type" },
            { status: 400 },
          );
        }
        return await handleFeedbackType(id);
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
