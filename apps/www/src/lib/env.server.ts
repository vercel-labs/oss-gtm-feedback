import { z } from "zod";

import { clientEnvSchema } from "@/lib/env.client";

const serverEnvSchema = z
  .object({
    // auth
    AUTH_SECRET: z.string().min(1, "AUTH_SECRET is required"),
    AUTH_OKTA_ISSUER: z.url("AUTH_OKTA_ISSUER must be a valid URL"),
    AUTH_OKTA_CLIENT_ID: z.string().min(1, "AUTH_OKTA_CLIENT_ID is required"),
    AUTH_OKTA_SECRET: z.string().min(1, "AUTH_OKTA_SECRET is required"),

    // cron
    CRON_SECRET: z.string().min(1, "CRON_SECRET is required"),

    // feedback.vercel.sh
    FEEDBACK_WEBHOOK_TOKEN: z
      .string()
      .min(1, "FEEDBACK_WEBHOOK_TOKEN is required"),

    // slack app
    SLACK_APP_VERIFICATION: z
      .string()
      .min(1, "SLACK_APP_VERIFICATION is required"),
    SLACK_BOT_TOKEN: z.string().min(1, "SLACK_BOT_TOKEN is required"),

    // external api
    EXTERNAL_API_VERIFICATION: z
      .string()
      .min(1, "EXTERNAL_API_VERIFICATION is required"),
    SLACK_DIGEST_CHANNEL_ID: z
      .string()
      .min(1, "SLACK_DIGEST_CHANNEL_ID is required"),
    SLACK_GTM_FEEDBACK_CHANNEL_ID: z
      .string()
      .min(1, "SLACK_GTM_FEEDBACK_CHANNEL_ID is required"),
    // node
    NODE_ENV: z
      .enum(["development", "production", "test"])
      .default("development"),

    // vercel
    VERCEL_ENV: z.enum(["development", "preview", "production"]).optional(),

    // snowflake
    SNOWFLAKE_DATA_ACCOUNT: z
      .string()
      .min(1, "SNOWFLAKE_DATA_ACCOUNT is required"),
    SNOWFLAKE_DATA_USER: z.string().min(1, "SNOWFLAKE_DATA_USER is required"),
    SNOWFLAKE_DATA_PASSWORD: z
      .string()
      .min(1, "SNOWFLAKE_DATA_PASSWORD is required"),
    SNOWFLAKE_DATA_ROLE: z.string().min(1, "SNOWFLAKE_DATA_ROLE is required"),
    SNOWFLAKE_DATA_WAREHOUSE: z
      .string()
      .min(1, "SNOWFLAKE_DATA_WAREHOUSE is required"),

    // vercel blob storage
    BLOB_READ_WRITE_TOKEN: z
      .string()
      .min(1, "BLOB_READ_WRITE_TOKEN is required")
      .optional(),

    // upstash vector
    UPSTASH_VECTOR_REST_URL: z
      .url()
      .min(1, "UPSTASH_VECTOR_REST_URL must be a valid URL")
      .optional(),
    UPSTASH_VECTOR_REST_TOKEN: z.string().optional(),

    // openai
    OPENAI_API_KEY: z.string().min(1, "OPENAI_API_KEY is required"),

    // upstash redis (kv)
    KV_REST_API_URL: z.url().min(1, "KV_REST_API_URL must be a valid URL"),
    KV_REST_API_TOKEN: z.string().min(1, "KV_REST_API_TOKEN is required"),
    KV_REST_API_READ_ONLY_TOKEN: z
      .string()
      .min(1, "KV_REST_API_READ_ONLY_TOKEN is required"),
    KV_URL: z.string().min(1, "KV_URL is required"),

    // vercelforce (snowflake proxy)
    VERCELFORCE_BYPASS: z.string().optional(),

    // halo agent user id (system user for automated actions)
    HALO_USER_ID: z.string().min(1, "HALO_USER_ID is required"),
  })
  .extend(clientEnvSchema.shape);

export const SERVER_ENV = serverEnvSchema.parse(process.env);
