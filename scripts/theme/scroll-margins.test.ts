import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const repo = join(import.meta.dirname, "..", "..");
const folders = ["packages/ui/src", "apps/docs/src/blocks"];

/** Each scroll margin at the top that a source names, as a class, as CSS or as a variable for many elements. */
const margins =
  /scroll-mt-(?:\[[^\]\s]*\]|\([^\s"'`]*\))|scroll-margin-top:[^;}`]*|\[--glowyx-[a-z-]+-clear:[^\]\s]*\]/g;

/** These read the margin with a script, as the room that a bar takes, and lead a link to its place themselves. */
const measures = /effects\/(?:curtain-reveal|sideways-scroll|sticky-cards)\.tsx$/;

/**
 * The page's scroll padding keeps what is jumped to clear of the bars, and the browser adds a scroll margin to
 * it. So a margin for the same bars leaves out what `--glowyx-kept-top` says is kept, or a heading stops at
 * twice the height of the bars.
 */
describe("a scroll margin for the bars at the top", () => {
  it("leaves out what the page's scroll padding keeps clear", () => {
    const wrong: string[] = [];
    let seen = 0;
    for (const folder of folders) {
      for (const name of readdirSync(join(repo, folder), { recursive: true }) as string[]) {
        const file = `${folder}/${name.replaceAll("\\", "/")}`;
        if (!/\.tsx?$/.test(file) || file.includes(".test.") || measures.test(file)) continue;
        for (const [margin] of readFileSync(join(repo, file), "utf8").matchAll(margins)) {
          if (!/--glowyx-(?:inset|sticky)-top/.test(margin)) continue;
          // What stands in a bar itself takes the room off again: lib/bar-focus.ts.
          if (margin.includes("[calc(-1rem-var(")) continue;
          seen += 1;
          if (!margin.includes("var(--glowyx-kept-top,0px)")) wrong.push(`${file}: ${margin}`);
        }
      }
    }
    const right =
      "max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))";
    expect(wrong, `write ${right} for the height of the bars`).toEqual([]);
    expect(seen).toBeGreaterThan(20);
  });
});
