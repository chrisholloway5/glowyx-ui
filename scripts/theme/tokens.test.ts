import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { colorFamilies } from "../../packages/ui/src/lib/color-scales.ts";
import { tokenNames } from "../../packages/ui/src/lib/token-source.ts";
import { loadLibrary, SOURCES } from "../items/library.ts";
import { repo } from "../items/load.ts";
import { formatted } from "../sync/files.ts";
import {
  componentGroups,
  counted,
  loadGroups,
  startOfTheme,
  type Token,
  type TokenGroup,
  tokenProblems,
  wireframeValues,
  withDefaults,
} from "./tokens.ts";
import { eitherWay, themeRule } from "./write-css.ts";
import { themeCounts, tokenSource } from "./write-lists.ts";

const groups = loadGroups();
const library = await loadLibrary();
const css = (path: string) =>
  readFileSync(join(repo, SOURCES, path), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

const token = (name: string, more: Partial<Token>): Token => ({
  name,
  group: "sample",
  type: "color",
  description: "A sample.",
  ...more,
});
const group = (...tokens: Token[]): TokenGroup => ({
  id: "sample",
  title: "Sample",
  description: "Samples.",
  tokens,
  utilities: {},
});

describe("the list of variables", () => {
  it("has nothing wrong", () => {
    expect(tokenProblems(groups, componentGroups(library.items))).toEqual([]);
  });

  it("still has the 36 that 0.1.0 came with, under the same names", () => {
    const core = groups[0];
    expect(core?.id).toBe("core");
    expect(core?.tokens.filter((each) => !each.switch).map(({ name }) => name)).toEqual([
      ...["background", "foreground", "card", "card-foreground", "popover", "popover-foreground"],
      ...["primary", "primary-foreground", "secondary", "secondary-foreground"],
      ...["muted", "muted-foreground", "accent", "accent-foreground"],
      ...["destructive", "destructive-foreground", "border", "input", "ring"],
      ...["success", "success-foreground", "warning", "warning-foreground"],
      ...["info", "info-foreground", "glow-1", "glow-2", "glow-3"],
      ...["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"],
      ...["overlay", "popup-shadow", "radius"],
    ]);
  });

  it("says what is wrong with a file, and where", () => {
    const place = "packages/ui/src/tokens/sample.json: --";
    const wrong = (...tokens: Token[]) =>
      tokenProblems([group(...tokens)]).map((line) => line.replace(place, ""));
    const colours = { light: "oklch(1 0 0)", dark: "oklch(0 0 0)", wireframe: "oklch(1 0 0)" };
    expect(wrong(token("one", colours))).toEqual([]);
    expect(wrong(token("one", colours), token("one", colours))).toEqual([
      "one is in packages/ui/src/tokens/sample.json already",
    ]);
    expect(wrong(token("one", { ...colours, description: "Short" }))).toEqual([
      "one has no sentence on what it is for, with a full stop",
    ]);
    expect(wrong(token("one", { light: "oklch(1 0 0)" }))).toEqual([
      'one needs "light" and "dark", or "value", or "derives", and one of the three only',
    ]);
    expect(wrong(token("one", { light: colours.light, dark: colours.dark }))).toEqual([
      'one has no "wireframe" value',
    ]);
    expect(wrong(token("one", { ...colours, light: "oklch(0.7 0.3 140)" }))[0]).toContain(
      "is outside sRGB",
    );
    expect(wrong(token("one", { ...colours, dark: "#000" }))[0]).toContain("isn't written as");
    expect(wrong(token("one", { ...colours, text: ["two"] }))).toEqual([
      "one names --two, which isn't in the list",
    ]);
    expect(wrong(token("one", { derives: "var(--two)" }))).toEqual([
      "one names --two, which isn't in the list",
    ]);
    expect(
      wrong(token("one", { type: "size", value: "calc(var(--one) * 2)", wireframe: "0" })),
    ).toEqual(['one reads another variable: say so under "derives"']);
  });

  it("puts the default of what is declared nowhere into every expression that reads it", () => {
    const [full] = withDefaults([
      group(
        token("base", { light: "oklch(1 0 0)", dark: "oklch(0 0 0)", wireframe: "oklch(1 0 0)" }),
        token("words", { derives: "color-mix(in oklab, var(--base) 70%, black)" }),
        token("link", { derives: "var(--words)" }),
      ),
    ]);
    expect(full?.tokens.map(({ derives }) => derives)).toEqual([
      undefined,
      "color-mix(in oklab, var(--base) 70%, black)",
      "var(--words, color-mix(in oklab, var(--base) 70%, black))",
    ]);
    expect(() =>
      withDefaults([
        group(token("a", { derives: "var(--b)" }), token("b", { derives: "var(--a)" })),
      ]),
    ).toThrow("--a reads itself");
  });

  it("takes values for a theme beside what the default theme works out, and beside nothing else", () => {
    const theme = ["oklch(0.4 0 0)", "oklch(0.8 0 0)"] as const;
    const wrong = (more: Partial<Token>) => tokenProblems([group(token("one", more))]);
    expect(wrong({ derives: "red", theme })).toEqual([]);
    expect(wrong({ value: "oklch(1 0 0)", wireframe: "oklch(1 0 0)", theme })[0]).toContain(
      'has "theme", which is for one that derives',
    );
    expect(startOfTheme([group(token("one", { derives: "red", theme }))])).toEqual({
      light: { one: theme[0] },
      dark: { one: theme[1] },
      plain: {},
    });
  });

  it("lets a default read a font of the app", () => {
    const font = { type: "font", derives: "var(--font-mono, monospace)" } as const;
    expect(tokenProblems([group(token("one", font))])).toEqual([]);
  });

  it("keeps both greys of a colour that is the same by day and by night", () => {
    const wireframe = ["oklch(0.2 0 0)", "oklch(0.8 0 0)"] as const;
    expect(wireframeValues([group(token("one", { value: "oklch(0.5 0 0)", wireframe }))])).toEqual({
      light: { one: "oklch(0.2 0 0)" },
      dark: { one: "oklch(0.8 0 0)" },
    });
  });

  it("takes a component's own from its entry", () => {
    const button = {
      id: "button",
      title: "Button",
      variables: [
        { name: "--glowyx-button-height", default: "2.5rem", description: "Its height." },
        { name: "--glowyx-card-gap", type: "size", default: "1rem", description: "Not its own." },
      ],
    } as unknown as Item;
    const own = componentGroups([button]);
    expect(own[0]?.tokens[0]).toEqual({
      name: "glowyx-button-height",
      group: "button",
      type: "size",
      description: "Its height.",
      derives: "2.5rem",
      // The root, as the entry names no other part.
      parts: ["button"],
    });
    expect(tokenProblems([], own)).toEqual([
      "apps/docs/src/content/items/button.ts: --glowyx-card-gap doesn't begin with --glowyx-button-",
    ]);
  });

  it("is counted once for each name, without the switches", () => {
    expect(tokenNames).toEqual(
      counted([...groups, ...componentGroups(library.items)]).map(({ name }) => `--${name}`),
    );
    expect(themeCounts(library).variables).toBe(tokenNames.length);
    expect(tokenSource(library)).not.toContain("--glow-dark");
  });
});

const baseUiFolder = join(repo, "node_modules/@base-ui/react");

/** What Base UI sets on its parts. */
const baseUi = new Set(
  readdirSync(baseUiFolder, { recursive: true, encoding: "utf8" })
    .filter((file) => /CssVars\.d\.ts$/.test(file))
    .flatMap((file) => readFileSync(join(baseUiFolder, file), "utf8").match(/--[\w-]+/g) ?? []),
);

/** Code without comments, where an example may stand. */
const codeOf = (path: string) => library.read(path).replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");

/**
 * The names that our own code gives a value: every one that stands anywhere but behind
 * `var(`, or behind the bracket of a class, `h-(--height)`. Of a name
 * that is put together, `--glowyx-text-${name}`, only the beginning is known.
 */
const setByCode = library.sources.flatMap((path) =>
  Array.from(
    codeOf(path).matchAll(/(?<!var\(|-\((?:[a-z]+:)?)(?<![\w-])(--[a-z][\w-]*)(?=(\$\{)?)/g),
    (found) => ({
      name: found[1] ?? "",
      beginning: found[2] !== undefined,
    }),
  ),
);
const names = new Set(setByCode.map(({ name }) => name));
const beginnings = [
  ...setByCode.filter(({ beginning }) => beginning).map(({ name }) => name),
  // Tailwind's own, and the fonts of an app.
  ...["--tw-", "--font-", "--text-", "--animate-"],
];

/** For apps to set, and not in the list yet. Take a name out here when its group is there. */
const awaited = /^--glowyx-(?:text-(?:tracking|leading-extra)|space)$/;

/** Names that nobody has, so that what stands around them is as if it weren't there. */
const nobodys = new Set(["--glowyx-none"]);

function unknownIn(path: string, known: ReadonlySet<string>): string[] {
  return Array.from(
    codeOf(path).matchAll(/(?:var\(|-\((?:[a-z]+:)?)(--[\w-]+)(?![\w-]|\$\{)/g),
    ([, name = ""]) => name,
  )
    .filter(
      (name) =>
        !known.has(name) &&
        !names.has(name) &&
        !baseUi.has(name) &&
        !nobodys.has(name) &&
        !awaited.test(name) &&
        !beginnings.some((beginning) => name.startsWith(beginning)),
    )
    .map((name) => `${path}: ${name}`);
}

describe("the variables in the sources", () => {
  it("are in the list, or set by our own code, so that a typing mistake shows", () => {
    const scales = [...colorFamilies, "white", "black"].flatMap((family) => [
      `--glowyx-${family}-on`,
      ...Array.from({ length: 12 }, (_, i) => `--glowyx-${family}-${i + 1}`),
      ...Array.from({ length: 12 }, (_, i) => `--glowyx-${family}-a${i + 1}`),
    ]);
    const known = new Set([...tokenNames, "--glow-dark", ...scales]);
    expect(library.sources.flatMap((path) => unknownIn(path, known))).toEqual([]);
  });

  it("have no name that a component gives a value for itself, which would hide the theme's", () => {
    // The core's are set on purpose: a tone gives the buttons in it another --ring.
    const roles = [
      ...groups.filter(({ id }) => id !== "core"),
      ...componentGroups(library.items),
    ].flatMap(({ tokens }) => tokens);
    const known = new Set(roles.map(({ name }) => name));
    // A prop of the same meaning says it for one of them.
    for (const name of ["aurora-blur", "gradient-text-duration", "media-text-panel"])
      known.delete(`glowyx-${name}`);
    // A field whose own `variant` says how it looks takes back what a `fields-…` class of the page says.
    const takenBack = (path: string, name: string) =>
      path.endsWith("lib/field-variants.ts") && name.startsWith("glowyx-fields-");
    const taken = library.sources.flatMap((path) =>
      Array.from(
        // `initial` gives nothing: it takes the role back to what it derives from the colours there.
        codeOf(path).matchAll(
          /(?<![\w-])--([\w-]+)["'`]?\]?\s*:(?!initial\b)|setProperty\(\s*["'`]--([\w-]+)/g,
        ),
        ([, name = "", put = ""]) => name || put,
      )
        .filter((name) => known.has(name) && !takenBack(path, name))
        .map((name) => `${path}: --${name}`),
    );
    expect(taken).toEqual([]);
  });
});

describe("the CSS", () => {
  it("declares no variable twice in a rule, and only those with a value", () => {
    const root = /:root \{([^}]*)\}/.exec(css("styles/tokens.css"))?.[1] ?? "";
    const names = Array.from(root.matchAll(/(--[\w-]+):/g), ([, name]) => name);
    expect(new Set(names).size).toBe(names.length);
    for (const { name, derives, theme } of groups.flatMap(({ tokens }) => tokens)) {
      const there = derives === undefined || theme !== undefined;
      expect(css("styles/tokens.css").includes(`  --${name}: `), name).toBe(there);
    }
  });

  it("has a theme on a class, which gives each colour its value for the mode around it", () => {
    const rule = themeRule("sample", {
      light: { primary: "oklch(0.5 0.1 150)" },
      dark: { primary: "oklch(0.8 0.1 150)" },
      plain: { radius: "0.5rem" },
    });
    expect(rule).toBe(`:host(.theme-sample),
.theme-sample {
--glowyx-light-primary: oklch(0.5 0.1 150);
--glowyx-dark-primary: oklch(0.8 0.1 150);
--primary: var(--glowyx-if-light, var(--glowyx-light-primary)) var(--glowyx-if-dark, var(--glowyx-dark-primary));
--glowyx-base-primary: ${eitherWay("var(--glowyx-light-primary)", "var(--glowyx-dark-primary)")};
--radius: 0.5rem;
}`);
    // The text on a chart's colour is worked out, unless the theme has its own.
    const chart = { "chart-1": "oklch(0.8 0.1 150)", "chart-scale-1": "oklch(0.3 0.1 150)" };
    const texts = themeRule("charts", { light: chart, dark: { ...chart, "chart-on-1": "red" } });
    expect(texts).toContain("--glowyx-light-chart-on-1: oklch(0 0 0);");
    expect(texts).toContain("--glowyx-light-chart-scale-on-1: oklch(1 0 0);");
    expect(texts).toContain("--glowyx-dark-chart-on-1: red;");
    // Half a colour would leave a part of the page without any.
    expect(() => themeRule("half", { light: { primary: "red", ring: "red" }, dark: {} })).toThrow(
      "theme-half has no value by night for: primary, ring",
    );
    expect(() => themeRule("half", { light: {}, dark: { ring: "red" } })).toThrow(
      "theme-half has no value by day for: ring",
    );
    expect(() => formatted([["theme.css", `@layer theme {\n${rule}\n}\n`]])).not.toThrow();
  });
});
