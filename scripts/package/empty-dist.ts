/**
 * Empties packages/ui/dist before a build, so that nothing stays there of a file that is gone. Only the
 * icons may stay: scripts/icons/build.ts knows whether they are still right, and writing thousands of
 * files again takes longer than all the rest of the build.
 */
import { existsSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const dist = join(import.meta.dirname, "..", "..", "packages", "ui", "dist");
for (const name of existsSync(dist) ? readdirSync(dist) : []) {
  if (name !== "icons") rmSync(join(dist, name), { recursive: true, force: true });
}
