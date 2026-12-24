import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { formatCss, parse } from "culori";
import { describe, expect, it } from "vitest";
import { checkPair } from "../../packages/ui/src/lib/contrast-check.ts";
import { repo } from "../items/load.ts";
import { looksOf, resolveColor } from "./resolve.ts";
import { loadGroups, type Token } from "./tokens.ts";

const folder = join(repo, "packages/ui/src/themes");
const groups = loadGroups();
const tokens = groups.flatMap((group) => group.tokens);
const looks = looksOf(
  groups,
  Object.fromEntries(
    (existsSync(folder) ? readdirSync(folder) : [])
      .filter((file) => /^theme-[\w-]+\.css$/.test(file))
      .map((file) => [file, readFileSync(join(folder, file), "utf8")]),
  ),
);

/** A see-through surface has the page, a card or a popup below it: each is a surface of its own. */
function surfaces(name: string, values: Readonly<Record<string, string>>): string[] {
  const surface = resolveColor(`var(--${name})`, values);
  const { alpha = 1, ...solid } = parse(surface) ?? { mode: "rgb", r: 0, g: 0, b: 0 };
  if (alpha === 1) return [surface];
  return ["background", "card", "popover"].map((below) =>
    resolveColor(
      `color-mix(in srgb, ${formatCss(solid)} ${alpha * 100}%, var(--${below}))`,
      values,
    ),
  );
}

function weak(values: Readonly<Record<string, string>>) {
  const check = (token: Token, use: "text" | "edge") =>
    (token[use] ?? []).flatMap((partner) =>
      surfaces(partner, values).flatMap((surface) => {
        const { ratio, passes } = checkPair(
          resolveColor(`var(--${token.name})`, values),
          surface,
          use,
        );
        return passes ? [] : [`${use} --${token.name} on --${partner}: ${ratio.toFixed(2)}`];
      }),
    );
  return tokens.flatMap((token) => [...check(token, "text"), ...check(token, "edge")]);
}

describe("the contrast of every theme", () => {
  // Text at 4.5:1 and what carries meaning at 3:1: the lists `text` and `edge` of each variable.
  it.each(looks)("is enough in $name", ({ values }) => {
    expect(weak(values)).toEqual([]);
  });

  it("is found where it isn't", () => {
    const values = { ...looks[0]?.values, "muted-foreground": "oklch(0.7 0 0)" };
    expect(weak(values)[0]).toBe("text --muted-foreground on --background: 2.60");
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
