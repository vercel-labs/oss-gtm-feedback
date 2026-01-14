import { flag } from "flags/next";

/**
 * Toggle to show or hide the Leaderboard link in the sidebar.
 * The /leaderboard page remains accessible via direct URL.
 */
export const enableLeaderboard = flag({
  key: "enable-leaderboard-link",
  description: "Show the Leaderboard link in the app sidebar",
  decide() {
    return true;
  },
});

/**
 * Toggle to show or hide the "Deploy with Vercel" button in the sidebar footer.
 */
export const showDeployButton = flag({
  key: "show-deploy-button",
  description: "Show the Deploy with Vercel button in the sidebar",
  decide() {
    return true;
  },
});

/**
 * Control the placement of the global search in the header.
 * - "right": aligned to the right side of the header (default)
 * - "center": centered in the header
 */
export const searchButtonPlacement = flag<"right" | "center">({
  key: "search-button-placement",
  description: "Placement of the search button in the header",
  options: [
    { label: "Right", value: "right" },
    { label: "Center", value: "center" },
  ],
  decide() {
    return "right";
  },
});
