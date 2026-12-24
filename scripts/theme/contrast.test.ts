import { parse } from "culori";
import { describe, expect, it } from "vitest";
import { checkPair } from "../../packages/ui/src/lib/contrast-check.ts";
import { everyLook, resolveColor } from "./resolve.ts";
import { loadGroups } from "./tokens.ts";
import { weakPairs } from "./weak-pairs.ts";

const groups = loadGroups();
const looks = everyLook(groups);

describe("the contrast of every theme", () => {
  // Text at 4.5:1 and what carries meaning at 3:1: the lists `text` and `edge` of each variable.
  it.each(looks)("is enough in $name", ({ values }) => {
    expect(weakPairs(groups, values)).toEqual([]);
  });

  it("is found where it isn't", () => {
    const values = { ...looks[0]?.values, "muted-foreground": "oklch(0.7 0 0)" };
    expect(weakPairs(groups, values)[0]).toBe("text --muted-foreground on --background: 2.60");
  });
});

describe("resolveColor", () => {
  const values = { primary: "#0000ff", soft: "color-mix(in srgb, var(--primary) 20%, white)" };

  it("reads a variable, and its default when nobody set it", () => {
    expect(resolveColor("var(--primary)", values)).toBe(resolveColor("blue", {}));
    expect(resolveColor("var(--none, var(--primary))", values)).toBe(resolveColor("blue", {}));
    expect(() => resolveColor("var(--none)", values)).toThrow("--none has no value and no default");
    expect(() => resolveColor("var(--a)", { a: "var(--a)" })).toThrow("--a reads itself");
  });

  it("works out a share that is a sum", () => {
    const alpha = (share: string) =>
      parse(resolveColor(`color-mix(in oklab, blue ${share}, transparent)`, { night: "1" }))?.alpha;
    expect(alpha("calc(6% * var(--strength, 1.5) * (1 + var(--night)))")).toBeCloseTo(0.18);
    expect(alpha("calc(70% + var(--glass, 85%) - 80%)")).toBeCloseTo(0.75);
    expect(alpha("calc(60% * 3)") ?? 1).toBe(1);
    expect(() => alpha("calc(6px * 2)")).toThrow('"6px" is no number');
  });

  it("mixes as a browser does", () => {
    const seen = (expression: string) => checkPair(resolveColor(expression, values), "white").ratio;
    expect(seen("var(--soft)")).toBeCloseTo(checkPair("#ccccff", "white").ratio, 2);
    expect(
      parse(resolveColor("color-mix(in oklab, blue 12%, transparent)", {}))?.alpha,
    ).toBeCloseTo(0.12);
    // The colour itself stays: only its strength goes down.
    expect(parse(resolveColor("color-mix(in oklab, blue 12%, transparent)", {}))).toMatchObject({
      l: expect.closeTo(0.452, 2),
      c: expect.closeTo(0.313, 2),
    });
  });
});
