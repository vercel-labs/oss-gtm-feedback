import { track } from "@vercel/analytics/server";

export type AllowedPropertyValues = string | number | boolean | null;
type EventArgs = Record<string, AllowedPropertyValues> & { type: string };

export async function trackEvent(args: EventArgs) {
  "use step";

  const { type, ...properties } = args;
  track(type, properties);
}
