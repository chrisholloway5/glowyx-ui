import { wcagContrast } from "culori";
import { describe, expect, it } from "vitest";
import { readSnippet } from "./recipes";
import { readRepo } from "./repo";
import { readThemeCss } from "./theme-css";
import { tokenGroups } from "./tokens";

const css = readRepo("packages/ui/src/styles/tokens.css");
const values = (text = "") =>
  Object.fromEntries(
    [...text.matchAll(/--([\w-]+): ([^;]+);/g)].map(([, name, value]) => [name, value]),
  );
const { light, dark } = readThemeCss(css);
const modes = [light, dark];

describe("The colours of Theming by hand", () => {
  // The others, from a sixth series to the parts of a chart, have a page of their own: Variables.
  it("are all colours at the core of a theme, each once and in both modes", () => {
    const named = tokenGroups.flatMap(({ tokens }) => tokens.flatMap(({ names }) => names));
    const core = JSON.parse(readRepo("packages/ui/src/tokens/core.json")) as {
      tokens: Record<string, { type: string }>;
    };
    const colours = Object.keys(core.tokens).filter((name) => core.tokens[name]?.type === "color");
    expect(colours.length).toBeGreaterThan(30);
    expect([...named].sort()).toEqual(colours.sort());
    expect(named.filter((name) => !light[name] || !dark[name])).toEqual([]);
  });
});

describe("The example of a brand", () => {
  const brand = readSnippet("brand.css").split(".dark").map(values) as Record<string, string>[];

  it("has a dark value for each colour that it sets", () => {
    expect(Object.keys(brand[1] ?? {})).toEqual(
      Object.keys(brand[0] ?? {}).filter((name) => name !== "radius"),
    );
  });

  // With only --primary changed, the focus ring and the first series of a chart stay cobalt.
  it.each([0, 1])("can be read, and carries to the focus ring and the charts, in mode %i", (at) => {
    const mine = brand[at] ?? {};
    const theirs = modes[at] ?? {};
    const primary = mine.primary ?? "";
    expect(wcagContrast(primary, mine["primary-foreground"] ?? "")).toBeGreaterThanOrEqual(4.5);
    expect(wcagContrast(primary, theirs.background ?? "")).toBeGreaterThanOrEqual(4.5);
    expect([mine.ring, mine["chart-1"]]).toEqual(["var(--primary)", "var(--primary)"]);
    for (const surface of ["background", "card", "popover"]) {
      expect(wcagContrast(primary, theirs[surface] ?? "")).toBeGreaterThanOrEqual(3);
    }
  });
});

// What the page says of the theme's files.
describe("The theme", () => {
  it("has the corners that the page names", () => {
    const theme = readRepo("packages/ui/src/styles/theme-only.css");
    expect(light.radius).toBe("1rem");
    expect(theme).toContain("--radius-sm: calc(var(--radius) * 0.75);");
    expect(theme).toContain("--radius-xl: calc(var(--radius) * 1.25);");
  });

  it("writes the veil and the popups' shadow out, and says the mode in a number", () => {
    expect(`${light.overlay}${light["popup-shadow"]}`).not.toContain("var(");
    expect([light["glow-dark"], dark["glow-dark"]]).toEqual(["0", "1"]);
  });

  it("hangs both modes on a class alone, so that a part of a page can be dark, and one in it light", () => {
    expect(css).toMatch(/^ {2}\.dark \{/m);
    expect(css).not.toContain("html.dark");
    expect(css).toMatch(/^\.dark \{\s*color-scheme: dark;/m);
    expect(css).toMatch(/^:host\(\.dark\) \.light \{\s*color-scheme: light;/m);
  });
});
