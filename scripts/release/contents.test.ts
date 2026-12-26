import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { loadLibrary } from "../items/library.ts";
import { repo } from "../items/load.ts";
import { classesOf, sheets } from "../theme/effects/sheets.ts";
import { hasKit, lastRelease, stylesOf, UNTRIED } from "./contents.ts";

const read = (path: string) => readFileSync(join(repo, path), "utf8");

// What is new in the next version is counted from it. A release writes it: node scripts/release/record.ts
it("the list of what the last version holds is that of the version in the package", () => {
  const { version } = JSON.parse(read("packages/ui/package.json")) as { version: string };
  expect(lastRelease({ read }).version).toBe(version);
});

it("every ready-made style is counted once, and no second class for one", async () => {
  const counted = stylesOf(await loadLibrary());
  const all = Object.keys(sheets).flatMap(classesOf);
  const second = all.filter((name) => /^(?:radial|shadow-(?:step|role|inset))-/.test(name));
  expect(counted.map(({ count }) => count)).not.toContain(0);
  expect(counted.reduce((sum, { count }) => sum + count, 0)).toBe(all.length - second.length);
});

it("the kit for Figma counts when somebody has made it there, and not when only its plugin is", () => {
  const kit = (readme: string) => hasKit({ root: repo, read: () => readme });
  expect(kit(`It is new, and ${UNTRIED}.`)).toBe(false);
  expect(kit("A plugin that draws the kit.")).toBe(true);
  // The words are those of the readme, up to the day on which they go.
  expect(hasKit({ root: repo, read })).toBe(!read("apps/figma/README.md").includes("yet.**"));
});
