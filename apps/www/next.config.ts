import { withVercelToolbar } from "@vercel/toolbar/plugins/next";
import type { NextConfig } from "next";
import { withWorkflow } from "workflow/next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["snowflake-sdk"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.blob.vercel-storage.com",
        port: "",
        pathname: "/**",
        search: "",
      },
      {
        protocol: "https",
        hostname: "*.slack-edge.com",
        port: "",
        pathname: "/**",
        search: "",
      },
    ],
  },
  typedRoutes: true,
  cacheComponents: true,
  experimental: {
    inlineCss: true,
    turbopackFileSystemCacheForDev: true,
    staleTimes: {
      dynamic: 30,
      static: 180,
    },
  },
  async redirects() {
    return [
      {
        source: "/feedback/:slug*",
        destination: "/requests/:slug*",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/.well-known/vercel/flags",
        destination: "/api/vercel/flags",
      },
    ];
  },
};

const toolbarConfig = withVercelToolbar()(nextConfig);
const workflowConfig = withWorkflow(toolbarConfig);

export default workflowConfig;
