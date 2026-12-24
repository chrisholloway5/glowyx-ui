import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { tokensOf } from "../site/theme-tokens.ts";
import { edgePairs, inMode, linkPairs, pairsOf, ratioText, shares, textPairs } from "./pairs.ts";

const ui = join(import.meta.dirname, "../../../../packages/ui/src");
const read = (path: string) => readFileSync(join(ui, path), "utf8");
const found = (path: string, pattern: RegExp) =>
  [...read(path).matchAll(pattern)].map((match) => Number(match[1]) / 100);

describe("the pairs of a theme", () => {
  /** The pairs that the library's own test of its themes asks for, as "foreground on background". */
  function asked(): string[] {
    const folder = join(ui, "tokens");
    if (!existsSync(folder)) {
      const test = read("styles/tokens.test.ts");
      const list = /const pairs = \[([\s\S]*?)\] as const;/.exec(test)?.[1] ?? "";
      return [...list.matchAll(/\["([\w-]+)", "([\w-]+)"\]/g)].map(([, a, b]) => `${a} on ${b}`);
    }
    // Each variable names there what it is read on.
    const core = JSON.parse(readFileSync(join(folder, "core.json"), "utf8")) as {
      tokens: Record<string, { text?: string[] }>;
    };
    return Object.entries(core.tokens).flatMap(([name, { text = [] }]) =>
      text.map((surface) => `${name} on ${surface}`),
    );
  }

  it("are all that the library asks of its themes", () => {
    const ours = new Set([...textPairs, ...linkPairs].map((pair) => pair.join(" on ")));
    expect(asked().length).toBeGreaterThan(10);
    expect(asked().filter((pair) => !ours.has(pair))).toEqual([]);
  });

  it("hold in the default theme", () => {
    const tokens = tokensOf(read("styles/tokens.css"));
    for (const mode of ["light", "dark"] as const) {
      const pairs = pairsOf(inMode(tokens, mode));
      expect(pairs).toHaveLength(textPairs.length + edgePairs.length);
      expect(pairs.filter(({ ratio, least }) => ratio < least)).toEqual([]);
    }
  });

  it("know how much each state of a control mixes", () => {
    const button = "lib/button-variants.ts";
    expect(found(button, /--theme\(--color-primary\)_(\d+)%,transparent/g)).toEqual([
      shares.hovered,
    ]);
    expect(found(button, /--color-foreground\/(\d+)%\)\]/g)).toEqual([
      shares.pressed,
      shares.pressedLink,
      shares.pressedIconLink,
    ]);
    expect(found(button, /hover:bg-muted\/(\d+)/g)).toEqual([shares.hoveredIconLink]);
    expect(found("components/ui/toggle.tsx", /bg-primary\/(\d+)/g)).toEqual([
      ...shares.pressedToggle,
    ]);
    expect(new Set(found("components/ui/table.tsx", /selected[\]\w]*:bg-primary\/(\d+)/g))).toEqual(
      new Set([shares.selectedRow]),
    );
    expect(
      found("components/ui/progress.tsx", /motion-reduce:data-indeterminate:opacity-(\d+)/g)[0],
    ).toBe(shares.stillProgress);
    expect(found("components/charts/bar-chart.tsx", /bg-foreground\/([\d.]+)/g)).toEqual([
      shares.chartBand,
    ]);
  });

  it("leave out what isn't written as a colour, and never print more than the truth", () => {
    expect(pairsOf({ "--foreground": "black", "--background": "oklch(1 0 0)" })).toEqual([]);
    expect(ratioText(4.5799)).toBe("4.57");
  });
});
