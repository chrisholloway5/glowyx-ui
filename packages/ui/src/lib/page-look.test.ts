import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { wcagContrast } from "culori";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { defaultTheme } from "../../test/themes.js";
import {
  checkPageLook,
  cssLength,
  definePageLook,
  type LookColors,
  type PageLook,
  PageLookStyle,
} from "./page-look.js";

const paper = definePageLook({
  name: "paper",
  light: { background: "oklch(0.98 0.01 85)", primary: "oklch(0.45 0.12 40)" },
  dark: { background: "oklch(0.17 0.01 60)", primary: "oklch(0.78 0.1 55)" },
  radius: "0.25rem",
  displayFont: `"Fraunces", 'Iowan Old Style', serif`,
  textFont: "var(--font-text), sans-serif",
  monoFont: "monospace",
});

const plain = { light: {}, dark: {} } satisfies Pick<PageLook, "light" | "dark">;

const written = (look: PageLook, scope?: "document" | "element") =>
  render(createElement(PageLookStyle, { look, scope })).container.querySelector("style")
    ?.textContent ?? "";

/** The selectors of the rule that sets a declaration. */
const selectorOf = (css: string, declaration: string) =>
  css
    .split("\n")
    .find((rule) => rule.includes(declaration))
    ?.split("{")[0] ?? "";

/** Whether an element of a page takes the light or the dark colours, by the last rule that has it. */
function modeOf(html: string, scope: "document" | "element" = "element") {
  const css = written(paper, scope);
  const host = document.createElement("div");
  host.innerHTML = html;
  const target = host.querySelector("[data-target]");
  const matches = (declaration: string) => target?.matches(selectorOf(css, declaration)) ?? false;
  return matches("--primary:oklch(0.78")
    ? "dark"
    : matches("--primary:oklch(0.45")
      ? "light"
      : "none";
}

describe("PageLookStyle", () => {
  it("gives the page its colours, corners and typefaces, outside of any layer", () => {
    const css = written(paper);
    expect(selectorOf(css, "--primary:oklch(0.45")).toContain(":root:not(.wireframe)");
    expect(selectorOf(css, "--primary:oklch(0.78")).toBe(".dark:not(.wireframe,.wireframe *)");
    expect(css).toContain("--radius:0.25rem;");
    expect(css).toContain("--font-sans:var(--font-text), sans-serif;font-family:var(--font-text)");
    expect(css.indexOf("@layer")).toBeGreaterThan(css.indexOf("--primary"));
  });

  it.each([
    ["light", '<div data-page-look="paper" data-target></div>'],
    ["dark", '<div class="dark"><div data-page-look="paper" data-target></div></div>'],
    ["dark", '<div class="dark" data-page-look="paper" data-target></div>'],
    ["dark", '<div data-page-look="paper"><section class="dark" data-target></section></div>'],
    [
      "light",
      '<div class="dark"><div data-page-look="paper"><p class="light" data-target></p></div></div>',
    ],
    [
      "light",
      '<div class="dark"><div class="light"><div data-page-look="paper" data-target></div></div></div>',
    ],
    [
      "dark",
      '<div class="light"><div class="dark"><div data-page-look="paper" data-target></div></div></div>',
    ],
    ["none", '<div class="dark" data-target></div>'],
    ["none", '<div class="wireframe"><div data-page-look="paper" data-target></div></div>'],
    ["none", '<div class="wireframe" data-page-look="paper" data-target></div>'],
    [
      "none",
      '<div data-page-look="paper"><div class="wireframe"><p class="dark" data-target></p></div></div>',
    ],
  ])("in an element, %s for %s", (mode, html) => {
    expect(modeOf(html)).toBe(mode);
  });

  it("writes the colours again for a dark section of the document, but not in the wireframe mode", () => {
    expect(modeOf('<section class="dark" data-target></section>', "document")).toBe("dark");
    expect(
      modeOf('<div class="wireframe"><p class="dark" data-target></p></div>', "document"),
    ).toBe("none");
  });

  it("brings a typeface with quotation marks unchanged from the server", () => {
    const html = renderToString(createElement(PageLookStyle, { look: paper }));
    expect(html).toContain(`--font-heading:"Fraunces", 'Iowan Old Style', serif;`);
  });

  it("carries a nonce", () => {
    const html = renderToString(createElement(PageLookStyle, { look: paper, nonce: "abc" }));
    expect(html).toContain('nonce="abc"');
  });

  it("takes any name", () => {
    const name = `Ink & "paper" </style> é`;
    const css = written({ ...paper, name }, "element");
    expect(css).not.toContain("</");
    const element = document.createElement("div");
    element.dataset.pageLook = name;
    expect(element.matches(selectorOf(css, "--primary:oklch(0.45"))).toBe(true);
  });

  it("leaves nothing behind", () => {
    const { unmount } = render(createElement(PageLookStyle, { look: paper }));
    expect(document.querySelectorAll("style[data-slot=page-look]")).toHaveLength(1);
    unmount();
    expect(document.querySelectorAll("style")).toHaveLength(0);
  });

  it("writes only what is given", () => {
    expect(written({ name: "x", light: { primary: undefined }, dark: {} })).toBe("");
  });
});

describe("definePageLook", () => {
  it.each([
    ["a closing tag", { textFont: "x</style><script>" }],
    ["a second declaration", { radius: "1rem;color:red" }],
    ["a bracket", { radius: "1rem}" }],
    ["an open quotation mark", { displayFont: '"Fraunces, serif' }],
    ["an open parenthesis", { displayFont: "var(--font-text" }],
    ["parentheses the wrong way round", { displayFont: "serif)(" }],
    ["an open square bracket", { textFont: "serif[" }],
    ["a length without a unit", { radius: "8" }],
    ["a comment", { monoFont: "mono/*" }],
    ["nothing", { radius: " " }],
  ])("refuses %s", (_, extra) => {
    expect(() => definePageLook({ name: "x", ...plain, ...extra })).toThrow(
      /of the look "x" can't be/,
    );
  });

  it("refuses a typeface that reads the variable it sets, which would leave none", () => {
    const own = [
      { displayFont: "var(--font-heading), serif" },
      { textFont: "var( --font-sans )" },
      { monoFont: "var(--font-mono)" },
    ];
    for (const font of own) {
      expect(() => definePageLook({ name: "x", ...plain, ...font })).toThrow(/sets itself/);
    }
    const other = { displayFont: "var(--font-sans)", textFont: "var(--font-sans-text, (serif))" };
    expect(() => definePageLook({ name: "x", ...plain, ...other })).not.toThrow();
  });

  it("refuses a colour in another form, and one without its other mode", () => {
    const wrong = "oklch(0 0 0)}</style>" as "oklch(0)";
    expect(() =>
      definePageLook({ name: "x", light: { ring: wrong }, dark: { ring: wrong } }),
    ).toThrow(/"ring" of the look "x"/);
    expect(() =>
      // @ts-expect-error A colour for the day alone.
      definePageLook({ name: "x", light: { ring: "oklch(0.5 0 0)" }, dark: {} }),
    ).toThrow(/no dark one/);
    // @ts-expect-error A look for the day alone.
    expect(() => definePageLook({ name: "x", light: {} })).toThrow();
    const misspelt = { primry: "oklch(0 0 0)" } as const;
    // @ts-expect-error No colour of ours.
    definePageLook({ name: "x", light: misspelt, dark: misspelt });
  });

  it("gives a corner of 0 a unit", () => {
    expect(["0", "0.0", "0px", "1rem"].map((value) => cssLength(value, "it"))).toEqual([
      "0rem",
      "0rem",
      "0px",
      "1rem",
    ]);
  });
});

describe("checkPageLook", () => {
  const file = readFileSync(join(import.meta.dirname, "page-look.ts"), "utf8");
  // The theme has more colours than a look: those of the tones and most of the charts' follow by themselves.
  const known = file.slice(0, file.indexOf("} as const")).matchAll(/^ {2}"?([\w-]+)"?: "oklch\(/gm);
  const names = new Set(Array.from(known, ([, name]) => name));
  const colours = (values: Readonly<Record<string, string>>) =>
    Object.fromEntries(
      Object.entries(values).filter(
        ([name, value]) => names.has(name) && value.startsWith("oklch("),
      ),
    ) as LookColors;
  const [light, dark] = [colours(defaultTheme.light), colours(defaultTheme.dark)];

  it("finds nothing in the default theme, and knows its colours", () => {
    expect(Object.keys(light)).toHaveLength(34);
    expect(checkPageLook({ name: "default", light, dark })).toEqual([]);
    expect(checkPageLook({ name: "empty", ...plain })).toEqual([]);
    // Each colour that stands in the file: a wrong one there shows as soon as the others are far off.
    for (const [mode, colors] of Object.entries({ light, dark })) {
      const source = file.split("const usualDark")[mode === "light" ? 0 : 1];
      for (const [name, value] of Object.entries(colors)) {
        expect(source).toMatch(
          new RegExp(`"?\\b${name}"?: "${value?.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&")}"`),
        );
      }
    }
  });

  it("finds a pair at 4.4:1, and says how much it lacks", () => {
    const primary = "oklch(0.578 0.22 265)";
    const look: PageLook = { name: "faint", light: { primary }, dark: {} };
    const found = checkPageLook(look).find(({ on }) => on === "background");
    const ratio = wcagContrast(primary, light.background ?? "");
    expect(ratio).toBeGreaterThan(4.35);
    expect(ratio).toBeLessThan(4.5);
    expect(found).toMatchObject({ mode: "light", color: "primary", needed: 4.5 });
    expect(found?.ratio).toBeCloseTo(ratio, 1);
  });

  it("checks what isn't text at 3:1, and the lights as words", () => {
    const found = checkPageLook({
      name: "x",
      light: { input: "oklch(0.8 0 0)", "glow-2": "oklch(0.9 0.1 90)" },
      dark: {},
    });
    expect(found.map(({ color, on, needed }) => `${color} on ${on}: ${needed}`)).toEqual([
      "input on background: 3",
      "input on card: 3",
      "input on popover: 3",
      "glow-2 on background: 4.5",
      "glow-2 on card: 4.5",
      "glow-2 on muted: 4.5",
    ]);
  });

  it("takes an app's own colours for those left out", () => {
    const look: PageLook = { name: "x", ...plain };
    const found = checkPageLook(look, { dark: { background: "oklch(0.6 0 0)" } });
    expect(found.length).toBeGreaterThan(0);
    expect(new Set(found.map(({ mode, on }) => `${mode} ${on}`))).toEqual(
      new Set(["dark background"]),
    );
  });

  it("names a colour that is none", () => {
    expect(() => checkPageLook({ name: "x", light: { ring: "oklch(red)" }, dark: {} })).toThrow(
      /"ring" of the look "x"/,
    );
  });
});
