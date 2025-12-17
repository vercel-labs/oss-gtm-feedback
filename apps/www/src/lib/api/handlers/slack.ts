import { type NextRequest, NextResponse } from "next/server";
import { SERVER_ENV } from "../../env.server";
import type { Handler } from ".";

/**
 * Internal Slack-to-Web App Verification
 *
 * This module validates requests from the Slack app to the web app's internal
 * API endpoints using a shared secret token.
 *
 * ## Security Model
 *
 * The Slack app and web app share a secret token (SLACK_APP_VERIFICATION) that
 * authenticates internal API calls. This prevents external sources from calling
 * internal endpoints that should only be accessible to the Slack app.
 *
 * - Sender (apps/slack-app/server/lib/fetcher.ts): Attaches the header
 * - Receiver (this file): Validates the header value
 *
 * ## Usage
 *
 * Wrap your API route handler with `withSlackVerification` or `slackHandler`:
 *
 * ```ts
 * export const POST = slackHandler(async (request) => {
 *   // your handler logic - only runs if verification passes
 * });
 * ```
 *
 * @see apps/slack-app/server/lib/fetcher.ts for the request sender
 */

/**
 * Validates the x-slack-app-verification header and returns an error response if invalid.
 * Returns null if validation passes.
 */
function validateSlackVerification(
  request: Request | NextRequest,
): Response | null {
  if (!SERVER_ENV.SLACK_APP_VERIFICATION) {
    return NextResponse.json(
      { error: "SLACK_APP_VERIFICATION not configured" },
      { status: 503 },
    );
  }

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
 * Usage: export const POST = slackHandler(async (request) => { ... });
 */
export function slackHandler(handler: Handler) {
  return withSlackVerification(handler);
}
