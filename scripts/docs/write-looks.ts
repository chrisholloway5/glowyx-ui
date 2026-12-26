/**
 * Writes apps/docs/src/generated/looks.css: the classes behind the names in apps/docs/src/site/looks.ts.
 * It asks the built package, so `npm run build` goes first, as for the site itself. `npm run dev` and
 * `build` in apps/docs run it. Git ignores what it writes.
 */
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { looks } from "../../apps/docs/src/site/looks.ts";
import { repo } from "../items/load.ts";
import { type Library, looksCss } from "./looks.ts";
import { putFiles } from "./write-files.ts";
import { LOOKS } from "./write-pages.ts";

/** Gives the number of files it changed: none, or one. */
export async function writeLooks(): Promise<number> {
  const library: Library = await import("glowyx-ui");
  return putFiles(new Map([[LOOKS, looksCss(library, looks)]]), join(repo, "apps", "docs", "src"));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  console.log(`docs looks: ${await writeLooks()} written`);
}
