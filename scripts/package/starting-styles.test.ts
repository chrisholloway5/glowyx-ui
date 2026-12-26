import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const repo = join(import.meta.dirname, "..", "..");
const files = ["packages/ui/src", "apps/docs/src/examples", "apps/docs/src/blocks"].flatMap(
  (root) =>
    readdirSync(join(repo, root), { recursive: true, encoding: "utf8" })
      .filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name))
      .map((name) => join(root, name)),
);

// Tailwind writes both ways in one line, `translate: var(--tw-translate-x) var(--tw-translate-y)`. In a starting style
// Safari doesn't know the value that a variable has by itself, and leaves the line out: it fades in and doesn't move.
it("says both ways of what comes from beside its place, or Safari only fades it in", () => {
  const found: string[] = [];
  for (const file of files) {
    for (const line of readFileSync(join(repo, file), "utf8").split("\n")) {
      if (!line.includes("starting:")) continue;
      const says = (way: string) => new RegExp(`starting:-?translate-${way}`).test(line);
      const [x, y] = [says("x-[^0]"), says("y-[^0]")];
      if ((x && !says("y-")) || (y && !says("x-"))) found.push(`${file}: ${line.trim()}`);
    }
  }
  expect(found).toEqual([]);
});
