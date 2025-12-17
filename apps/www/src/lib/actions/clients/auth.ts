import { createMiddleware } from "next-safe-action";

import { auth } from "@/lib/auth";
import type { User } from "@feedback/db/types";

import { ActionError, baseClient } from ".";

/**
 * Middleware that ensures the user is authenticated.
 * Adds the user object to the context for downstream middleware and actions.
 */
const authMiddleware = createMiddleware().define(async ({ next }) => {
  const session = await auth();

  if (!session?.user) {
    throw new ActionError("Unauthorized - You must be signed in");
  }

  return next({ ctx: { user: session.user as User } });
});

/**
 * Client for actions that require authentication.
 * All actions using this client will have access to the user in their context.
 */
export const authActionClient = baseClient.use(authMiddleware);
