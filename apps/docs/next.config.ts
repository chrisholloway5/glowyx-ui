import type { NextConfig } from "next";

const basePath = process.env.DOCS_BASE_PATH ?? "";

const config: NextConfig = {
  output: "export",
  basePath,
  // Next.js adds the base path to links and scripts, but not to an iframe's address.
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  trailingSlash: true,
  images: { unoptimized: true },
  // `next dev` would write a file of its own into the working tree, for either of these.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default config;
