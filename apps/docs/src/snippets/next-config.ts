import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: { optimizePackageImports: ["glowyx-ui"] },
};

export default nextConfig;
