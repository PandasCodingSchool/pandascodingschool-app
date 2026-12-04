import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/blog/linux-ai-series",
        destination: "/blog/learn-linux-for-devops",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
