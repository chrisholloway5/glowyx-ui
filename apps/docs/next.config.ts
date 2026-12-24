import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export",
  basePath: process.env.DOCS_BASE_PATH ?? "",
  trailingSlash: true,
  images: { unoptimized: true },
  // `next dev` would write a file of its own into the working tree, for either of these.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default config;
