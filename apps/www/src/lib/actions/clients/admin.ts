import { createMiddleware } from "next-safe-action";

import { auth } from "@/lib/auth";

import { ActionError } from ".";
import { authActionClient } from "./auth";

const getSession = async () => {
  return await auth();
};

interface AuthContext {
  user: NonNullable<Awaited<ReturnType<typeof getSession>>>["user"];
}

/**
 * Middleware that ensures the user performing the action is an admin.
 */
const adminMiddleware = createMiddleware<{
  ctx: AuthContext;
}>().define(async ({ next, ctx }) => {
  if (!ctx.user.isAdmin) {
    throw new ActionError(`You don't have permission to do this`);
  }

  return next();
});

/**
 * Client for actions that require authentication and admin privileges.
 * All actions using this client will have access to the user in their context.
 */
export const adminActionClient = authActionClient.use(adminMiddleware);
