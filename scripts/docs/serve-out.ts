/** Serves the docs export (apps/docs/out) on port 4320 for the browser tests, as GitHub Pages would. */
import { join } from "node:path";
import { serveDir } from "../registry/serve.ts";

const out = join(import.meta.dirname, "..", "..", "apps", "docs", "out");
await serveDir(out, 4320, "404.html");
console.log("docs: serving apps/docs/out on http://127.0.0.1:4320");
