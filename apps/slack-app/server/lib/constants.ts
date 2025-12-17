export const appUrl =
  process.env.APP_URL ||
  (process.env.VERCEL_ENV === "production"
    ? "https://feedback.vercel.zone"
    : process.env.VERCEL_URL && process.env.VERCEL_ENV !== "development"
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000");
