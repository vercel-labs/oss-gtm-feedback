import { type NextRequest, NextResponse } from "next/server";
import { SERVER_ENV } from "../../env.server";
import type { Handler } from ".";

/**
 * Validates the x-slack-app-verification header and returns an error response if invalid.
 * Returns null if validation passes.
 */
function validateSlackVerification(
  request: Request | NextRequest,
): Response | null {
  const verificationHeader = request.headers.get("x-slack-app-verification");
  if (!verificationHeader) {
    return NextResponse.json(
      { error: "Missing x-slack-app-verification header" },
      { status: 401 },
    );
  }

  if (verificationHeader !== SERVER_ENV.SLACK_APP_VERIFICATION) {
    return NextResponse.json(
      { error: "Invalid verification token" },
      { status: 401 },
    );
  }

  return null;
}

/**
 * Wraps a POST handler with Slack app verification.
 * Validates the x-slack-app-verification header before executing the handler.
 */
export function withSlackVerification(handler: Handler) {
  return async (
    request: Request | NextRequest,
    context?: { params?: Promise<Record<string, string>> },
  ): Promise<Response> => {
    const validationError = validateSlackVerification(request);
    if (validationError) {
      return validationError;
    }

    const result = handler(request, context);
    return result instanceof Promise ? result : Promise.resolve(result);
  };
}

/**
 * Creates a POST handler with Slack verification.
 * Usage: export const POST = createSlackHandler(async (request) => { ... });
 */
export function slackHandler(handler: Handler) {
  return withSlackVerification(handler);
}
