import { describe, expect, it } from "vitest";
import type { Token, TokenGroup } from "../theme/tokens.ts";
import { makeDyes } from "./dyes.ts";
import {
  collectionOf,
  pathOf,
  type Resolve,
  readVariables,
  repeats,
  scopesOf,
} from "./variables.ts";

const token = (name: string, more: Partial<Token> = {}): Token => ({
  ...{ name, type: "color", group: "core", description: `What ${name} is for.` },
  ...more,
});

describe("where a variable goes", () => {
  it("is by what it holds", () => {
    expect(collectionOf(token("primary"))).toBe("Colours");
    expect(collectionOf(token("radius", { type: "radius" }))).toBe("Corners");
    expect(collectionOf(token("glowyx-button-height", { type: "size" }))).toBe("Sizes");
    expect(collectionOf(token("glowyx-button-gap", { type: "size" }))).toBe("Spaces");
    expect(collectionOf(token("glowyx-table-cell-x", { type: "size" }))).toBe("Spaces");
    expect(collectionOf(token("font-sans", { type: "font" }))).toBe("Type");
    expect(collectionOf(token("glowyx-title-weight", { type: "number" }))).toBe("Type");
  });
  it("is nowhere for what Figma can't hold", () => {
    expect(collectionOf(token("glowyx-ease", { type: "ease" }))).toBeUndefined();
    expect(collectionOf(token("glowyx-lift", { type: "size", group: "motion" }))).toBeUndefined();
    expect(collectionOf(token("glowyx-z", { type: "number" }))).toBeUndefined();
  });
  it("is a folder for its group, whose name isn't said twice", () => {
    expect(pathOf(token("primary"))).toBe("core/primary");
    expect(pathOf(token("glowyx-button-height", { group: "button" }))).toBe("button/height");
    expect(pathOf(token("glowyx-line", { group: "sizes" }))).toBe("sizes/line");
  });
  it("is in the lists of Figma where it helps", () => {
    expect(scopesOf(token("glowyx-button-gap", { type: "size" }))).toEqual(["GAP"]);
    expect(scopesOf(token("glowyx-button-text", { type: "size" }))).toEqual(["FONT_SIZE"]);
    expect(scopesOf(token("radius", { type: "radius" }))).toEqual(["CORNER_RADIUS"]);
  });
});

describe("a variable that repeats another", () => {
  it("is told from one that is worked out from it", () => {
    const from = (derives: string) => repeats(token("x", { derives }));
    expect(from("var(--primary)")).toBe("primary");
    expect(from("var(--ring, var(--primary))")).toBe("ring");
    expect(from("calc(var(--radius) - 2px)")).toBeUndefined();
    expect(from("var(--a) var(--b)")).toBeUndefined();
    expect(from("0.5rem")).toBeUndefined();
  });
});

describe("the variables of the kit", () => {
  const groups: TokenGroup[] = [
    {
      ...{ id: "core", title: "Core", description: "", utilities: {} },
      tokens: [
        token("primary"),
        token("ring", { derives: "var(--primary)" }),
        token("hover", { derives: "color-mix(in oklab, var(--primary), black)" }),
        token("shadow-sm", { type: "shadow" }),
        token("corner", { type: "radius" }),
        token("mark-corner", { type: "radius" }),
      ],
    } as unknown as TokenGroup,
  ];
  const day: Record<string, string> = {
    primary: "rgb(0, 0, 255)",
    ring: "rgb(0, 0, 255)",
    hover: "rgb(0, 0, 200)",
    "shadow-sm": "rgba(0, 0, 0, 0.1) 0px 1px 2px 0px",
    corner: "8px",
    "mark-corner": "33%",
  };
  const night = { ...day, primary: "rgb(150, 150, 255)", ring: "rgb(150, 150, 255)" };
  const nameIn = (value: string) => /--([\w-]+)/.exec(value)?.[1] ?? "";
  const resolve: Resolve = async (asked) => ({
    light: asked.map(([, value]) => day[nameIn(value)] ?? ""),
    dark: asked.map(([, value]) => night[nameIn(value) as keyof typeof night] ?? ""),
  });

  it("have a value by day and by night, and repeat one another only where the browser agrees", async () => {
    const dyes = makeDyes(groups[0]?.tokens ?? [], new Set());
    const { variables, effectStyles } = await readVariables(groups, dyes, resolve);
    const byName = new Map(variables.map((one) => [one.name, one]));
    expect(byName.get("primary")).toMatchObject({ light: [0, 0, 1, 1], type: "COLOR" });
    expect(byName.get("ring")).toMatchObject({ alias: "primary" });
    expect(byName.get("hover")?.alias).toBeUndefined();
    expect(byName.has("shadow-sm")).toBe(false);
    expect(byName.get("corner")).toMatchObject({ light: 8, type: "FLOAT" });
    expect(byName.has("mark-corner")).toBe(false);
    expect(effectStyles).toMatchObject([
      { name: "shadow-sm", shadows: [{ y: 1, blur: 2, inner: false, color: [0, 0, 0, 0.1] }] },
    ]);
  });
});
