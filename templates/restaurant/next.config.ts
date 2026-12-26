import type { NextConfig } from "next";

const config: NextConfig = {
  // For a site below a path, such as "/shop". content/site.ts puts it before every address.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
};

export default config;
