import { flag } from "flags/next";

export const wrappedEnabled = flag({
  key: "wrapped-enabled",
  decide() {
    const now = new Date();
    const cutoffDate = new Date("2026-01-05T00:00:00.000Z");
    return now < cutoffDate;
  },
});
