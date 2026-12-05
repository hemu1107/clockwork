import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint: { ignoreDuringBuilds: true },
  async redirects() {
    return [
      { source: "/inbox", destination: "/approvals", permanent: false },
      { source: "/ledger", destination: "/audit", permanent: false },
    ];
  },
};

export default nextConfig;
