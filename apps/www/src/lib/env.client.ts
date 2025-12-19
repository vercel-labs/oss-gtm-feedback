import { z } from "zod";

export const clientEnvSchema = z.object({
  NEXT_PUBLIC_LOGO_DEV_TOKEN: z.string().min(1, "Logo.dev token is required"),

  // site
  APP_URL: z.optional(z.url("Invalid site URL")),

  // vercel
  VERCEL_ENV: z.enum(["development", "preview", "production"]).optional(),
});

export const CLIENT_ENV = clientEnvSchema.parse({
  NEXT_PUBLIC_LOGO_DEV_TOKEN: process.env.NEXT_PUBLIC_LOGO_DEV_TOKEN,
  APP_URL: process.env.APP_URL,
  VERCEL_ENV: process.env.VERCEL_ENV,
});
