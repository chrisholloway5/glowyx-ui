import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const repo = join(import.meta.dirname, "..", "..");
const roots = ["packages/ui/src", "apps/docs/src"].map((dir) => join(repo, dir));

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

/** A ring class under any focus variant, e.g. `focus-visible:ring-ring/50` or `[&_pre:focus-visible]:ring-ring`. */
const focusRing = /[^\s"'`]*focus[^\s"'`]*:ring-([a-z][a-z0-9-]*)(\/\d+)?(?=[\s"'`]|$)/g;

describe("focus rings", () => {
  // tokens.test.ts holds ring and destructive to 3:1 against every surface. An opacity modifier
  // would blend the ring into the surface and lose that, so every focus ring uses its token as is.
  it("are drawn in a theme colour at full opacity", () => {
    const found: string[] = [];
    const faded: string[] = [];
    for (const file of roots.flatMap(sources)) {
      for (const match of readFileSync(file, "utf8").matchAll(focusRing)) {
        const where = `${relative(repo, file)}: ${match[0]}`;
        found.push(where);
        if (match[2]) faded.push(where);
      }
    }
    expect(found.length, "the search finds the focus rings").toBeGreaterThan(5);
    expect(faded).toEqual([]);
  });
});
