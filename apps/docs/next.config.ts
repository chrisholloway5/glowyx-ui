import { realpathSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import type { NextConfig } from "next";

const basePath = process.env.DOCS_BASE_PATH ?? "";

/**
 * The folder that holds the repository and its packages. In a worktree those may be links to another
 * checkout, and Turbopack finds nothing outside its root.
 */
function rootOfAll(): string {
  const next = realpathSync(join(process.cwd(), "..", "..", "node_modules", "next"));
  let folder = join(process.cwd(), "..", "..");
  while (relative(folder, next).startsWith("..")) folder = dirname(folder);
  return folder;
}

const config: NextConfig = {
  output: "export",
  basePath,
  // Next.js adds the base path to links and scripts, but not to an iframe's address.
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
    // Where a part of the site stands elsewhere (src/content/addresses.ts).
    NEXT_PUBLIC_LIVE_URL: process.env.NEXT_PUBLIC_LIVE_URL ?? "",
  },
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: { root: rootOfAll() },
  // `npm run typecheck` checks the types. A build of a thousand pages would take half a minute longer.
  typescript: { ignoreBuildErrors: true },
  // `next dev` would write a file of its own into the working tree, for either of these.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default config;
