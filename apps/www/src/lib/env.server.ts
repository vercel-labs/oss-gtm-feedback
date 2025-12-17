import { z } from "zod";

import { clientEnvSchema } from "@/lib/env.client";

const serverEnvSchema = z
  .object({
    // auth
    AUTH_GOOGLE_CLIENT_ID: z.string().optional(),
    AUTH_GOOGLE_SECRET: z.string().optional(),

    // cron
    CRON_SECRET: z.string().optional(),

    // slack
    SLACK_APP_VERIFICATION: z.string().optional(),
    SLACK_BOT_TOKEN: z.string().optional(),
    SLACK_DIGEST_CHANNEL_ID: z.string().optional(),
    SLACK_GTM_FEEDBACK_CHANNEL_ID: z.string().optional(),

    // external api
    EXTERNAL_API_VERIFICATION: z.string().optional(),

    // node
    NODE_ENV: z
      .enum(["development", "production", "test"])
      .default("development"),

    // vercel
    VERCEL_ENV: z
      .enum(["development", "preview", "production"])
      .optional()
      .default("development"),

    // upstash vector
    UPSTASH_VECTOR_REST_URL: z.url().optional(),
    UPSTASH_VECTOR_REST_TOKEN: z.string().optional(),

    // openai
    OPENAI_API_KEY: z.string().optional(),

    // upstash redis (kv)
    KV_REST_API_URL: z.url().optional(),
    KV_REST_API_TOKEN: z.string().optional(),
    KV_REST_API_READ_ONLY_TOKEN: z.string().optional(),
    KV_URL: z.string().optional(),

    // agent user in database
    SYSTEM_USER_ID: z.string().default("00000000-0000-0000-0000-000000000001"),
  })
  .extend(clientEnvSchema.shape);

export const SERVER_ENV = serverEnvSchema.parse(process.env);
