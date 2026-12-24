import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

// scripts/docs/assets/code.ts writes it before a build.
const FILE = join(process.cwd(), "public", "code", "sizes.json");

let sizes: Readonly<Record<string, number>> | undefined;

/** The gzipped bytes of a piece's own code, or `undefined` where nobody has measured it, as in `next dev`. */
export function sizeOf(id: string): number | undefined {
  sizes ??= existsSync(FILE) ? (JSON.parse(readFileSync(FILE, "utf8")) as typeof sizes) : {};
  return sizes?.[id];
}
