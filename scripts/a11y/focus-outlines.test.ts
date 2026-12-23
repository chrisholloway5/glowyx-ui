import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const repo = join(import.meta.dirname, "..", "..");
const files = ["packages/ui/src", "apps/docs/src"].flatMap((root) =>
  readdirSync(join(repo, root), { recursive: true, encoding: "utf8" })
    .filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name))
    .map((name) => join(root, name)),
);

/** Every `outline-hidden`, with the variants in front of it, such as `focus-visible:` or `[&_pre:focus-visible]:`. */
const outlineHidden = /([^\s"'`]*)\boutline-hidden(?=[\s"'`]|$)/g;

describe("focus outlines", () => {
  // The focus rings are shadows, which forced colours (Windows High Contrast) don't draw, so there
  // outline-hidden draws an outline instead. It draws it wherever the class applies: without a
  // focus variant, that is round every control, all the time.
  it("are drawn in forced colours only where focus is", () => {
    const found: string[] = [];
    const bare: string[] = [];
    for (const file of files) {
      for (const [match, variants = ""] of readFileSync(join(repo, file), "utf8").matchAll(
        outlineHidden,
      )) {
        found.push(match);
        if (!variants.includes("focus")) bare.push(`${file}: ${match}`);
      }
    }
    expect(found.length, "the search finds the outlines").toBeGreaterThan(5);
    expect(bare).toEqual([]);
  });
});
