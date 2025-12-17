import {
  createSafeActionClient,
  DEFAULT_SERVER_ERROR_MESSAGE,
} from "next-safe-action";
import { z } from "zod";

/**
 * Custom error class for action-specific errors that should be shown to the user
 */
export class ActionError extends Error {}

/**
 * Base client for all server actions
 * Includes:
 * - Custom error handling
 * - Metadata validation
 */

export const baseClient = createSafeActionClient({
  handleServerError(error) {
    // Log all errors for debugging
    console.error("Action error:", { error });

    // Return custom error messages for ActionError
    if (error instanceof ActionError) {
      return error.message;
    }

    // Mask all other errors with a generic message
    return DEFAULT_SERVER_ERROR_MESSAGE;
  },
  defaultValidationErrorsShape: "flattened",
  defineMetadataSchema: () =>
    z.object({
      actionName: z.string(),
      entity: z.enum([
        "user",
        "feedback",
        "request",
        "comment",
        "area",
        "account",
      ]),
    }),
}).use(async ({ next, metadata }) => {
  console.debug(`Executing action: ${metadata.actionName}`);

  const start = Date.now();
  const startTime = performance.now();

  // wait for the action to complete
  const result = await next();

  const end = Date.now();
  const endTime = performance.now();

  const logData = {
    result,
    timing: { start, end, duration: endTime - startTime },
    ...(result.validationErrors && {
      formErrors: result.validationErrors.formErrors,
      fieldErrors: result.validationErrors.fieldErrors,
    }),
  };

  if (result.success) {
    console.debug("Result ->", logData);
  } else {
    console.error(
      `🚨 ${metadata.actionName} failed to execute. Check log 🔻`,
      logData,
    );
  }

  return result;
});
