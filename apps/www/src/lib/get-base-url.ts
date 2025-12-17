import { SERVER_ENV } from "@/lib/env.server";

export function getBaseUrl(): string {
  if (SERVER_ENV.VERCEL_ENV === "production") {
    return SERVER_ENV.NEXT_PUBLIC_SITE_URL;
  }
  if (SERVER_ENV.VERCEL_ENV === "preview" && process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return process.env.APP_URL || "http://localhost:3000";
}
