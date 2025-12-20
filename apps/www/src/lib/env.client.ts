import { z } from "zod";

export const clientEnvSchema = z.object({
  NEXT_PUBLIC_LOGO_DEV_TOKEN: z.string().min(1, "Logo.dev token is required"),

  // site
  NEXT_PUBLIC_APP_URL: z.url().min(1, "Site URL is required"),

  // vercel
  VERCEL_ENV: z.enum(["development", "preview", "production"]).optional(),
});

export const CLIENT_ENV = clientEnvSchema.parse({
  NEXT_PUBLIC_LOGO_DEV_TOKEN: process.env.NEXT_PUBLIC_LOGO_DEV_TOKEN,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  VERCEL_ENV: process.env.VERCEL_ENV,
});
