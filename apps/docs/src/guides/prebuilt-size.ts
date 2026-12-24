import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const built = join(process.cwd(), "..", "..", "packages", "ui", "dist", "styles.css");

/**
 * What the prebuilt stylesheet weighs, gzipped, such as "17 kB". The site's build has built the
 * package before; `next dev` may run without one, and then there is nothing to say.
 */
export function prebuiltSize(file = built): string | undefined {
  if (!existsSync(file)) return undefined;
  return `${Math.ceil(gzipSync(readFileSync(file)).length / 1000)} kB`;
}
