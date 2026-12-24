import { readFileSync } from "node:fs";
import { join } from "node:path";
import { themePairs } from "glowyx-ui";
import { describe, expect, it } from "vitest";
import { tokensOf } from "../site/theme-tokens.ts";
import {
  chartTextPairs,
  edgePairs,
  inMode,
  linkPairs,
  pairsOf,
  ratioText,
  shares,
  textPairs,
} from "./pairs.ts";

const ui = join(import.meta.dirname, "../../../../packages/ui/src");
const read = (path: string) => readFileSync(join(ui, path), "utf8");
const found = (path: string, pattern: RegExp) =>
  [...read(path).matchAll(pattern)].map((match) => Number(match[1]) / 100);

describe("the pairs of a theme", () => {
  it("are all that the library asks of its themes", () => {
    const asked = (wanted: "text" | "edge") =>
      themePairs
        .filter(({ use }) => use === wanted)
        .map(({ text, surface }) => `${text.slice(2)} on ${surface.slice(2)}`);
    const names = (pairs: readonly (readonly [string, string])[]) =>
      new Set(pairs.map((pair) => pair.join(" on ")));
    // A theme says these itself. Those that the library mixes from them: make-theme.test.ts.
    expect(names([...textPairs, ...linkPairs, ...chartTextPairs])).toEqual(
      new Set([...asked("text"), "primary on muted"]),
    );
    expect(names(edgePairs)).toEqual(new Set(asked("edge")));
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
