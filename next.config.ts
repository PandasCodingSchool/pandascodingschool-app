import type { NextConfig } from "next";
import { SITE_URL, WWW_HOST } from "./lib/site-url";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        // Canonical host: www -> apex for ALL paths. Query strings are
        // forwarded automatically by Next.js redirects.
        // statusCode 301 is used (instead of `permanent: true`, which emits 308).
        source: "/:path*",
        has: [{ type: "host", value: WWW_HOST }],
        destination: `${SITE_URL}/:path*`,
        statusCode: 301,
      },
      {
        source: "/blog/linux-ai-series",
        destination: "/blog/learn-linux-for-devops",
        permanent: true,
      },
      {
        source: "/news/introducing-claude-managed-agents-for-amazon-bedrock-preview",
        destination: "/news/claude-managed-agents-bedrock-preview-guide",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
