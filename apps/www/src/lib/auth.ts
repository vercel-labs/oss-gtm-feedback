import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { db } from "@feedback/db";
import { accounts, sessions, users } from "@feedback/db/schema";
import type { User as DbUser } from "@feedback/db/types";
import type { Session as NextAuthSession } from "next-auth";
import NextAuth from "next-auth";
import Okta from "next-auth/providers/okta";
import Google from "next-auth/providers/google";

import { SERVER_ENV } from "@/lib/env.server";

export type Session = NextAuthSession;

declare module "next-auth" {
  interface Session {
    user: DbUser;
  }

  interface User extends DbUser {}
}

export const { auth, handlers, signIn, signOut } = NextAuth({
  providers: [
    ...(SERVER_ENV.AUTH_OKTA_ISSUER
      ? [
          Okta({
            clientId: SERVER_ENV.AUTH_OKTA_CLIENT_ID,
            clientSecret: SERVER_ENV.AUTH_OKTA_SECRET,
            issuer: SERVER_ENV.AUTH_OKTA_ISSUER,
          }),
        ]
      : []),
    ...(SERVER_ENV.AUTH_GOOGLE_CLIENT_ID
      ? [
          Google({
            clientId: SERVER_ENV.AUTH_GOOGLE_CLIENT_ID,
            clientSecret: SERVER_ENV.AUTH_GOOGLE_SECRET,
          }),
        ]
      : []),
  ],
  pages: {
    signIn: "/login",
    newUser: "/",
  },
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
  }),
  callbacks: {
    authorized: async ({ auth }) => {
      return !!auth;
    },
    async session({ session, user }) {
      // attach user id/avatar/isAdmin to session.user
      if (session.user) {
        session.user.id = user.id;
        session.user.avatar = user.avatar;
        session.user.isAdmin = true;
      }
      return session;
    },
  },
  events: {
    async signIn({ user, account, isNewUser }) {
      console.log("[AUTH] Sign in:", {
        userId: user.id,
        email: user.email,
        provider: account?.provider,
        isNewUser,
        timestamp: new Date().toISOString(),
      });
    },
  },
  logger: {
    error(code, ...message) {
      console.error("[AUTH][ERROR]", code, message);
    },
  },
});
