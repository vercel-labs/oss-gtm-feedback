import { type NextRequest, NextResponse } from "next/server";
import { SERVER_ENV } from "../../env.server";
import type { Handler } from ".";

/**
 * Validates the x-ext-verify header and returns an error response if invalid.
 * Returns null if validation passes.
 */
function validateExternalApiVerification(
  request: Request | NextRequest,
): Response | null {
  if (!SERVER_ENV.EXTERNAL_API_VERIFICATION) {
    return NextResponse.json(
      { error: "EXTERNAL_API_VERIFICATION not configured" },
      { status: 503 },
    );
  }

  const verificationHeader = request.headers.get("x-ext-verify");
  if (!verificationHeader) {
    return NextResponse.json(
      { error: "Missing x-ext-verify header" },
      { status: 401 },
    );
  }

  if (verificationHeader !== SERVER_ENV.EXTERNAL_API_VERIFICATION) {
    return NextResponse.json(
      { error: "Invalid verification token" },
      { status: 401 },
    );
  }

  return null;
}

/**
 * Wraps a POST handler with external API verification.
 * Validates the x-ext-verify header before executing the handler.
 */
export function withExternalApiVerification(handler: Handler) {
  return async (
    request: Request | NextRequest,
    context?: { params?: Promise<Record<string, string>> },
  ): Promise<Response> => {
    const validationError = validateExternalApiVerification(request);
    if (validationError) {
      return validationError;
    }

    const result = handler(request, context);
    return result instanceof Promise ? result : Promise.resolve(result);
  };
}

/**
 * Creates a POST handler with external API verification.
 * Usage: export const POST = externalApiHandler(async (request) => { ... });
 */
export function externalApiHandler(handler: Handler) {
  return withExternalApiVerification(handler);
}
