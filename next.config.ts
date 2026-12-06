import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.pandascodingschool.com" }],
        destination: "https://pandascodingschool.com/:path*",
        permanent: true,
      },
      {
        source: "/blog/linux-ai-series",
        destination: "/blog/learn-linux-for-devops",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
