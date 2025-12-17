export const appUrl =
  process.env.APP_URL ||
  (process.env.VERCEL_ENV === "production"
    ? process.env.NEXT_PUBLIC_SITE_URL
    : process.env.VERCEL_URL && process.env.VERCEL_ENV !== "development"
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000");
