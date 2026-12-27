/**
 * Serves the docs export (apps/docs/out) on port 4320 for the browser tests, as GitHub Pages would. What a build
 * with NEXT_PUBLIC_LIVE_URL=http://127.0.0.1:4330 has put beside it is there, as a second address.
 */
import { join } from "node:path";
import { serveDir } from "../registry/serve.ts";
import { foldersBeside } from "./other-addresses.ts";

const out = join(import.meta.dirname, "..", "..", "apps", "docs", "out");
// These first: whoever waits for port 4320 then finds everything.
for (const [at, place] of foldersBeside(out).entries())
  await serveDir(place.out, 4330 + at, "404.html");
await serveDir(out, 4320, "404.html");
console.log("docs: serving apps/docs/out on http://127.0.0.1:4320");
