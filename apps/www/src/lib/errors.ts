/**
 * Error handling utilities for next-safe-action forms
 * These utilities work with the flattened validation error structure
 * configured in the base action client.
 */

/**
 * Type for flattened validation errors from next-safe-action
 */
export type FlattenedValidationErrors = {
  formErrors: string[];
  fieldErrors: Record<string, string[]>;
};

/**
 * Type for the complete error structure from useAction hook
 */
export type ActionError = {
  error: {
    serverError?: string;
    validationErrors?: FlattenedValidationErrors;
    bindArgsValidationErrors?: FlattenedValidationErrors;
  };
  input: unknown;
};

/**
 * Extracts all validation error messages from a flattened error structure
 */
export function getValidationErrorMessages(
  validationErrors: FlattenedValidationErrors,
): string[] {
  const messages: string[] = [];

  // Add form-level errors
  if (validationErrors.formErrors?.length > 0) {
    messages.push(...validationErrors.formErrors);
  }

  // Add field-level errors
  if (validationErrors.fieldErrors) {
    Object.values(validationErrors.fieldErrors).forEach((fieldErrors) => {
      if (Array.isArray(fieldErrors)) {
        messages.push(...fieldErrors);
      }
    });
  }

  return messages;
}

/**
 * Gets the first error message for a specific field
 */
export function getFieldError(
  validationErrors: FlattenedValidationErrors | undefined,
  fieldName: string,
): string | undefined {
  if (!validationErrors?.fieldErrors) return undefined;

  const fieldErrors = validationErrors.fieldErrors[fieldName];
  return Array.isArray(fieldErrors) && fieldErrors.length > 0
    ? fieldErrors[0]
    : undefined;
}

/**
 * Formats an ActionError into user-friendly messages for display
 */
export function formatActionError(error: ActionError): {
  serverError?: string;
  validationMessages: string[];
  hasErrors: boolean;
} {
  const validationMessages: string[] = [];

  // Process validation errors
  if (error.error.validationErrors) {
    validationMessages.push(
      ...getValidationErrorMessages(error.error.validationErrors),
    );
  }

  // Process bind args validation errors (less common but possible)
  if (error.error.bindArgsValidationErrors) {
    validationMessages.push(
      ...getValidationErrorMessages(error.error.bindArgsValidationErrors),
    );
  }

  return {
    serverError: error.error.serverError,
    validationMessages,
    hasErrors: !!error.error.serverError || validationMessages.length > 0,
  };
}

/**
 * Creates a single error message from an ActionError for toast display
 */
export function getErrorMessage(
  error: ActionError,
  fallback = "An error occurred",
): string {
  const formatted = formatActionError(error);

  // Prioritize server errors
  if (formatted.serverError) {
    return formatted.serverError;
  }

  // Show first validation error
  if (formatted.validationMessages.length > 0) {
    return formatted.validationMessages[0];
  }

  return fallback;
}

/**
 * Creates a comprehensive error message listing all errors
 */
export function getAllErrorMessages(
  error: ActionError,
  fallback = "An error occurred",
): string {
  const formatted = formatActionError(error);
  const messages: string[] = [];

  if (formatted.serverError) {
    messages.push(formatted.serverError);
  }

  messages.push(...formatted.validationMessages);

  if (messages.length === 0) {
    return fallback;
  }

  if (messages.length === 1) {
    return messages[0];
  }

  return messages.join(". ");
}
