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

/** Every `outline-none`, with the variants in front of it. */
const outlineNone = /([^\s"'`]*)\boutline-none(?=[\s"'`]|$)/g;

/** From a place on to the bracket that closes the list around it, or -1 when there is no list. */
function listEnd(source: string, at: number, step: 1 | -1): number {
  const [open, close] = step === 1 ? ["[", "]"] : ["]", "["];
  let depth = 0;
  for (let i = at + step; i >= 0 && i < source.length; i += step) {
    if (source[i] === open) depth++;
    if (source[i] === close && depth-- === 0) return i;
  }
  return -1;
}

/** The classes that stand with a place in the source: its string, or the whole list its string is in. */
function classesAround(source: string, at: number): string {
  const start = Math.max(...['"', "'", "`"].map((quote) => source.lastIndexOf(quote, at)));
  const end = source.indexOf(source.charAt(start), at);
  const [from, to] = [listEnd(source, start, -1), listEnd(source, end, 1)];
  const alone = source.charAt(start - 1) === "=" || from < 0 || to < 0;
  return alone ? source.slice(start, end) : source.slice(from, to);
}

/** Each `outline-none` that leaves a focus ring alone, so that forced colours show no focus at all. */
function lonelyRings(source: string): string[] {
  return Array.from(source.matchAll(outlineNone))
    .filter(({ index, 1: variants = "" }) => {
      // Whoever names forced colours has thought of them.
      if (variants.includes("forced-colors:")) return false;
      if (variants.includes("focus")) return true;
      return /focus[\w-]*:(\S+:)?ring-/.test(classesAround(source, index));
    })
    .map(([match]) => match);
}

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

  // outline-none takes the outline away in forced colours too, where the ring isn't drawn.
  it("aren't taken away beside a ring", () => {
    const found = files.flatMap((file) =>
      lonelyRings(readFileSync(join(repo, file), "utf8")).map((match) => `${file}: ${match}`),
    );
    expect(found, "use focus-visible:outline-hidden").toEqual([]);
  });

  it.each([
    ['className="outline-none focus-visible:ring-2"', 1],
    ['["p-2 outline-none", dense && "p-1", "focus-visible:ring-[3px]"]', 1],
    ['className="focus-visible:outline-none"', 1],
    ['className="focus-visible:outline-hidden focus-visible:ring-2"', 0],
    ['["forced-colors:focus-visible:outline-none", "focus-visible:ring-2"]', 0],
    ['["a outline-none"]; const other = ["focus-visible:ring-2"]', 0],
    ['<p className="outline-none" /><a className="focus-visible:ring-2" />', 0],
  ])("reads %s", (source, count) => {
    expect(lonelyRings(source)).toHaveLength(count);
  });
});
