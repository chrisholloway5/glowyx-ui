/** Serves the docs export (apps/docs/out) on port 4320 for the Playwright smoke tests. */
import { join } from "node:path";
import { serveDir } from "../registry/serve.ts";

const out = join(import.meta.dirname, "..", "..", "apps", "docs", "out");
await serveDir(out, 4320);
console.log("docs: serving apps/docs/out on http://localhost:4320");
