/**
 * Writes packages/ui/dist/font-fallbacks/<font>.css, one for each font with a stand-in, after the package
 * is compiled: `node scripts/fonts/write-css.ts`. Each has the types that let TypeScript 7 accept its import.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { repo } from "../items/load.ts";
import { cssFiles } from "./css-files.ts";

const dist = join(repo, "packages/ui/dist");
const folder = join(dist, "font-fallbacks");
mkdirSync(folder, { recursive: true });
const library = await import(pathToFileURL(join(dist, "lib/font-fallbacks.js")).href);
for (const [name, css] of cssFiles(library)) {
  writeFileSync(join(folder, name), css);
  writeFileSync(join(folder, `${name}.d.ts`), "export {};\n");
}
