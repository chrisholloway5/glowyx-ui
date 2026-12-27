import { readFileSync } from "node:fs";
import { join } from "node:path";
import { formatHex, wcagContrast } from "culori";
import { describe, expect, it } from "vitest";
import { quickest } from "../../test/quickest.js";
import { defaultTheme, defaultThemeCss } from "../../test/themes.js";
import { deriveTheme, type ThemeValues } from "./theme-derive.js";
import {
  parseTheme,
  themeToCss,
  themeToHex,
  themeToShadcn,
  themeToTokens,
} from "./theme-export.js";
import { tokenNames } from "./token-source.js";

const modes = ["light", "dark"] as const;
const plain = ({ light, dark }: ThemeValues): ThemeValues => ({ light, dark });
const themes: [string, ThemeValues][] = [
  ["a cobalt one", { primary: "#2351de" }],
  ["a yellow one", { primary: "#e6ff00", radius: 0.25 }],
  ["one on paper", { primary: "#166534", background: "#f6efe0", accent: "#d97706" }],
  ["one on black", { primary: "#ff00ee", background: "#000000", warmth: 3 }],
  ["a grey one", { primary: "#777777", radius: 0 }],
].map(([name, seed]) => [name as string, plain(deriveTheme(seed as { primary: string }))]);

/** What each form says when it is read, and what is written from that. */
const forms: [string, (theme: ThemeValues) => string][] = [
  ["our CSS for the page", (theme) => themeToCss(theme)],
  ["our CSS with a class", (theme) => themeToCss(theme, { name: "sample" })],
  ["shadcn's variables", themeToShadcn],
  ["a token file", themeToTokens],
  ["a registry item", ({ light, dark }) => JSON.stringify({ cssVars: { theme: {}, light, dark } })],
  ["two lists of values", (theme) => JSON.stringify(theme)],
];

describe("a theme that is written and read", () => {
  for (const [form, write] of forms)
    it.each(themes)(`is the same as ${form}: %s`, (_, theme) => {
      const text = write(theme);
      const read = parseTheme(text);
      expect(read.missing).toEqual({ light: [], dark: [] });
      expect(read.ignored.filter((what) => what !== "@theme inline")).toEqual([]);
      expect(read.theme).toEqual(theme);
      expect(write(read.theme)).toBe(text);
    });

  it("keeps what a theme says beside the default's names", () => {
    const more = {
      light: { "surface-sunken": "oklch(0.9 0 0)", "glowyx-chart-line-width": "3px" },
      dark: { "surface-sunken": "oklch(0.1 0 0)" },
    };
    const theme = {
      light: { ...themes[0]?.[1].light, ...more.light },
      dark: { ...themes[0]?.[1].dark, ...more.dark },
    };
    for (const [form, write] of forms) expect(parseTheme(write(theme)).theme, form).toEqual(theme);
  });

  it("reads the stylesheet of the library itself", () => {
    const css = readFileSync(join(import.meta.dirname, "../styles/tokens.css"), "utf8");
    for (const text of [css, defaultThemeCss]) {
      const { theme, missing } = parseTheme(text);
      expect(missing).toEqual({ light: [], dark: [] });
      for (const mode of modes)
        for (const [name, value] of Object.entries(theme[mode]))
          if (value.startsWith("oklch(") && defaultTheme[mode][name]?.startsWith("oklch("))
            expect(value, name).toBe(defaultTheme[mode][name]);
      expect(theme.light.primary).toBe(defaultTheme.light.primary);
      expect(theme.dark.background).toBe(defaultTheme.dark.background);
      expect(theme.light["popup-shadow"]).toBe(defaultTheme.light["popup-shadow"]);
    }
  });
});

describe("themeToCss", () => {
  const theme = {
    light: { primary: "oklch(0.5 0.2 20)", radius: "0.5rem" },
    dark: { primary: "oklch(0.7 0.2 20)" },
  };

  it("gives each colour a source for day and night, and the rest as it is", () => {
    expect(themeToCss(theme)).toBe(`@layer theme {
  :root {
    --glowyx-light-primary: oklch(0.5 0.2 20);
    --glowyx-dark-primary: oklch(0.7 0.2 20);
    --radius: 0.5rem;
  }
}
`);
  });

  it("makes a class of a name, and of no text that is none", () => {
    expect(themeToCss(theme, { name: "Ocean-2" })).toContain(".theme-Ocean-2 {");
    for (const name of ["", "a b", "a{}", "1a", "a,b", "é"])
      expect(() => themeToCss(theme, { name }), name).toThrow(/themeToCss can't make a class/);
  });

  it("gives a colour that is the same in both modes to both", () => {
    const css = themeToCss({ light: { ring: "#fff" }, dark: { border: "#000" } });
    expect(css).toContain("--glowyx-dark-ring: #fff;");
    expect(css).toContain("--glowyx-light-border: #000;");
  });

  it("keeps a corner that is stated for both modes, as other generators do it", () => {
    const { theme } = parseTheme(
      ":root { --primary: #0a7; --radius: 0.3rem } .dark { --primary: #0c9; --radius: 0.5rem }",
    );
    const css = themeToCss(theme);
    // The stylesheet of the library has no source for the corner, so it has to be set itself.
    expect(css).toMatch(
      /:root,\n {2}\.light,\n {2}\.dark \{\n {4}--radius: var\(--glowyx-if-light/,
    );
    expect(css).not.toMatch(/ --primary:/);
    expect(parseTheme(css).theme).toEqual(theme);
  });

  it("knows for which names the stylesheet of the library has a source", () => {
    const css = readFileSync(join(import.meta.dirname, "../styles/tokens.css"), "utf8");
    const read = new Set(
      [...css.matchAll(/var\(--glowyx-(?:light|dark)-([\w-]+)/g)].map(([, name = ""]) => name),
    );
    expect(read.size).toBeGreaterThan(80);
    for (const name of [...read, ...tokenNames.map((token) => token.slice(2))]) {
      const written = themeToCss({ light: { [name]: "red" }, dark: {} });
      expect(written.includes(` --${name}: `), name).toBe(!read.has(name));
    }
  });

  it("isn't misled by names that every object has, or that the modes work by", () => {
    for (const name of ["constructor", "toString", "hasOwnProperty"])
      expect(themeToCss({ light: { [name]: "red" }, dark: {} }), name).toContain(
        `--glowyx-dark-${name}: red;`,
      );
    const odd = { "glowyx-if-dark": "red", "glowyx-light-primary": "red" };
    for (const [form, write] of forms.slice(0, 4))
      expect(write({ light: odd, dark: odd }), form).not.toContain("red");
  });

  it("leaves out what is no text, as a file may have it", () => {
    const theme = { light: { ring: null, border: 5, input: "#fff" }, dark: {} };
    for (const [form, write] of forms.slice(0, 4)) {
      const css = write(theme as unknown as ThemeValues);
      expect(css, form).toContain("input");
      expect(css, form).not.toMatch(/null|light-border|"border"|--border: 5/);
    }
    expect(themeToHex(theme as unknown as ThemeValues, "light")).toEqual({ input: "#ffffff" });
  });

  it("writes no value that could end its line, in any form", () => {
    const bad = [
      // Left open, these would take the lines after them along.
      ...[
        "calc(1px",
        "[a",
        "1px)",
        '"abc',
        "it's",
        "([)]",
        "src('//a.b')",
        "image-set('//a.b' 1x)",
      ],
      ...["red; } body { display: none", "red}", "url(//a.b)", "red;", "/* x", "</style>", "a\nb"],
      ...["x@y", "x{y", "x\\y"],
    ];
    for (const value of bad)
      for (const [form, write] of forms.slice(0, 4))
        expect(write({ light: { ring: value }, dark: {} }), form).not.toContain(value);
    const css = themeToCss({ light: { "a: b; c": "red", "x}": "red" }, dark: {} });
    expect(css).toBe("@layer theme {\n  :root {\n  }\n}\n");
  });
});

describe("themeToShadcn", () => {
  it("has what such a project lacks: the Sidebar's colours, and names for Tailwind", () => {
    const css = themeToShadcn(themes[0]?.[1] as ThemeValues);
    expect(css).toMatch(/^\.light,\n:root \{\n {2}--/);
    for (const mode of [/:root \{[^}]*--sidebar: var\(--card\);/, /\.dark \{[^}]*--sidebar: var/])
      expect(css).toMatch(mode);
    expect(css).toMatch(/\.dark \{[^}]*color-scheme: dark;\n\}/);
    const names = css.slice(css.indexOf("@theme inline"));
    expect(names).toContain("--color-success: var(--success);");
    // Those are there already, and what lets something through has no name.
    for (const name of ["primary", "chart-1", "sidebar", "overlay", "radius", "popup-shadow"])
      expect(names).not.toContain(`--color-${name}:`);
    const corners = readFileSync(join(import.meta.dirname, "../styles/theme-only.css"), "utf8");
    for (const [line] of corners.matchAll(/--radius-\w+: [^;]+;/g)) expect(names).toContain(line);
  });
});

describe("themeToTokens", () => {
  it("writes colours, lengths and shadows as the format has them", () => {
    const { sets, modifiers } = JSON.parse(
      themeToTokens({
        light: {
          primary: "oklch(0.5 0.2 20 / 0.4)",
          radius: "0.5rem",
          "popup-shadow": "0 12px 32px oklch(0 0 0 / 0.2)",
          "glowyx-odd": "2em",
        },
        dark: { primary: "oklch(0.7 0.2 20)" },
      }),
    );
    const px = (value: number) => ({ value, unit: "px" });
    expect(sets.theme.sources[0].theme).toEqual({
      primary: {
        $type: "color",
        $value: { colorSpace: "oklch", components: [0.5, 0.2, 20], alpha: 0.4 },
      },
      radius: { $type: "dimension", $value: { value: 0.5, unit: "rem" } },
      "popup-shadow": {
        $type: "shadow",
        $value: {
          color: { colorSpace: "oklch", components: [0, 0, 0], alpha: 0.2 },
          ...{ offsetX: px(0), offsetY: px(12), blur: px(32), spread: px(0) },
        },
      },
    });
    expect(Object.keys(modifiers.mode.contexts.dark[0].theme)).toEqual(["primary"]);
  });
});

describe("themeToHex", () => {
  it("gives nothing but six digits, also for a colour that lets something through", () => {
    for (const [name, theme] of themes)
      for (const mode of modes) {
        const hex = themeToHex(theme, mode);
        expect(Object.keys(hex).length, name).toBeGreaterThan(70);
        for (const value of Object.values(hex)) expect(value).toMatch(/^#[\da-f]{6}$/);
        expect(hex.primary).toBe(formatHex(theme[mode].primary ?? ""));
        expect(hex).not.toHaveProperty("radius");
        expect(hex).not.toHaveProperty("popup-shadow");
      }
    const { overlay } = themeToHex(
      { light: { background: "#ffffff", overlay: "rgb(0 0 0 / 0.5)" }, dark: {} },
      "dark",
    );
    expect(overlay).toBe("#808080");
  });
});

describe("parseTheme", () => {
  it("reads a theme with bare channels, as Tailwind 3 had them", () => {
    const { theme, missing } = parseTheme(`@tailwind base;
      @layer base {
        :root { --background: 0 0% 100%; --primary: 221.2 83.2% 53.3%; --radius: 0.5rem }
        .dark { --background: 222.2 84% 4.9%; --primary: 217.2, 91.2%, 59.8%; }
      }
      @layer base { * { @apply border-border; } body { @apply bg-background; } }`);
    expect(formatHex(theme.light.primary ?? "")).toBe("#2563eb");
    expect(formatHex(theme.dark.background ?? "")).toBe("#020817");
    expect(formatHex(theme.dark.primary ?? "")).toBe("#3b82f6");
    expect(theme.light.radius).toBe("0.5rem");
    expect(missing.light).toContain("glow-1");
    expect(missing.light).not.toContain("primary");
  });

  it("reads hex, rgb, hsl, oklch in percent and names as the same colour", () => {
    for (const value of ["#2351DE", "rgb(35, 81, 222)", "rgb(35 81 222 / 100%)", "#2351deff"])
      expect(
        formatHex(parseTheme(`:root{--primary:${value}}`).theme.light.primary ?? ""),
        value,
      ).toBe("#2351de");
    const { light } = parseTheme(":root{--primary:rebeccapurple;--ring:oklch(50% .1 20deg)}").theme;
    expect(formatHex(light.primary ?? "")).toBe("#663399");
    expect(light.ring).toBe("oklch(0.5 0.1 20)");
  });

  it("knows the ways to write a night", () => {
    for (const css of [
      ".dark { --ring: red }",
      ":root.dark { --ring: red }",
      "html.dark, .x { --ring: red }",
      '[data-theme="dark"] { --ring: red }',
      "@media (prefers-color-scheme: dark) { :root { --ring: red } }",
      ":root { --ring: blue; &.dark { --ring: red } }",
      ":host(.dark) { --ring: red }",
    ]) {
      const { theme } = parseTheme(`:root { --ring: blue } ${css}`);
      expect(formatHex(theme.dark.ring ?? ""), css).toBe("#ff0000");
      expect(formatHex(theme.light.ring ?? ""), css).toBe("#0000ff");
    }
  });

  it("leaves alone what is said elsewhere, and names it", () => {
    const { theme, ignored } = parseTheme(`
      :root { --ring: blue; --font-sans: Inter, sans-serif; --ring-odd: 1px }
      .app .dark { --ring: red }
      @media print { :root { --ring: red } }
      @keyframes spin { to { --ring: red } }
      /* :root { --ring: red } */
      .note::before { content: ":root { --ring: red }" }`);
    expect(formatHex(theme.light.ring ?? "")).toBe("#0000ff");
    expect(ignored).toEqual([
      ...[".app .dark", "@media print", "@keyframes spin", ".note::before"],
      ...["--font-sans", "--ring-odd"],
    ]);
  });

  it("reads a value from behind its source, also where a formatter broke its line", () => {
    const { theme } = parseTheme(`:root { --popup-shadow: var(--glowyx-light-popup-shadow,
      0 12px 32px
      rgb(0 0 0 / 0.2)); --ring: var(--glowyx-light-ring, oklch(0.5 0.1 20)) }`);
    expect(theme.light["popup-shadow"]).toBe("0 12px 32px oklch(0 0 0 / 0.2)");
    expect(theme.light.ring).toBe("oklch(0.5 0.1 20)");
  });

  it("looks up a variable that stands for another, and stops at a circle", () => {
    const { theme, ignored } = parseTheme(`
      :root { --brand: 10 80% 40%; --primary: hsl(var(--brand)); --ring: var(--primary);
        --border: var(--input); --input: var(--border); --card: var(--nowhere) }
      .dark { --brand: 10 80% 70%; --primary: hsl(var(--brand)) }`);
    expect(formatHex(theme.light.ring ?? "")).toBe(formatHex("hsl(10 80% 40%)"));
    expect(formatHex(theme.dark.primary ?? "")).toBe(formatHex("hsl(10 80% 70%)"));
    expect(ignored).toEqual(expect.arrayContaining(["--border", "--input", "--card"]));
  });

  it("makes what is missing, to go with what is there", () => {
    const { theme, missing } = parseTheme(
      ":root{--primary:#b91c1c;--warning:#111}.dark{--primary:#f87171;--warning:#eee}",
    );
    expect(theme.light["warning-foreground"]).toBe("oklch(1 0 0)");
    expect(theme.dark["warning-foreground"]).toBe("oklch(0 0 0)");
    expect(formatHex(theme.light["glow-1"] ?? "")).not.toBe("#2351de");
    expect(missing.light.filter((name) => name !== "radius")).toEqual(missing.dark);
    expect(
      wcagContrast(theme.light.foreground ?? "", theme.light.background ?? ""),
    ).toBeGreaterThan(7);
    // Without a night at all, the whole night is made.
    const day = parseTheme(":root{--primary:#b91c1c;--radius:2px}");
    expect(day.missing.dark).toContain("primary");
    expect(day.theme.dark.background).toMatch(/^oklch\(0\.1/);
    const night = parseTheme(".dark{--primary:#f87171}");
    expect(night.missing.light).toContain("primary");
    expect(night.theme.light.background).toMatch(/^oklch\(0\.9/);
  });

  it("keeps the Sidebar's colours where they say something of their own", () => {
    const css = ":root{--card:#fff;--sidebar:#fff;--ring:red;--sidebar-ring:blue}";
    const { theme } = parseTheme(css);
    expect(theme.light).not.toHaveProperty("sidebar");
    expect(theme.light["sidebar-ring"]).toMatch(/^oklch/);
    expect(themeToShadcn(theme)).toContain(`--sidebar-ring: ${theme.light["sidebar-ring"]};`);
    expect(themeToShadcn(theme)).toContain("--sidebar: var(--card);");
  });

  it("reads the token files of others", () => {
    const { theme } = parseTheme(
      JSON.stringify({
        color: {
          primary: {
            DEFAULT: { $value: "#fff" },
            foreground: { $type: "color", $value: "#123456" },
          },
          ring: {
            $value: { colorSpace: "srgb", components: [1, 0, 0], alpha: 1, hex: "#ff0000" },
          },
          input: { $value: { colorSpace: "display-p3", components: [1, 0, 0], hex: "#fe0000" } },
          border: { $value: "{color.ring}" },
        },
        radius: { $value: { value: 8, unit: "px" } },
      }),
    );
    expect(formatHex(theme.light["primary-foreground"] ?? "")).toBe("#123456");
    expect(formatHex(theme.light.ring ?? "")).toBe("#ff0000");
    expect(formatHex(theme.light.input ?? "")).toBe("#fe0000");
    expect(theme.light.border).toBe(theme.light.ring);
    expect(theme.light.radius).toBe("8px");
  });

  describe("text from outside", () => {
    /** Every value may stand in a stylesheet as it is. */
    const expectTame = (theme: ThemeValues, what: string) => {
      for (const mode of modes)
        for (const [name, value] of Object.entries(theme[mode])) {
          expect(name, what).toMatch(/^[a-z][\w-]*$/);
          expect(value, what).toMatch(/^[\w\s.,%()/#-]*$/);
          expect(value, what).not.toMatch(/url|var|expression|javascript/i);
        }
    };

    it("refuses every value that isn't one", () => {
      for (const value of [
        ...["url(https://a.b/x.png)", "red url(x)", "image-set('x')", "expression(alert(1))"],
        ...["red } body { display: none", "#fff;}*{color:red", "</style><script>", "calc(1px * 9)"],
        ...["env(x)", "attr(x)", "'red'", "\\72 ed", "red !important", "0 0 0 0 0 red", "", "a b"],
        ...["0 1px url(x)", "0 1px 2px red, url(x)", "paint(x)", "--x", "{color.x}", "{a.b}"],
      ]) {
        const css = `:root { --ring: ${value}; } .dark { --ring: blue }`;
        const json = JSON.stringify({ light: { ring: value }, dark: { ring: "blue" } });
        for (const text of [css, json]) {
          const { theme } = parseTheme(text);
          expectTame(theme, text);
          expect(theme.light.ring, text).toMatch(/^oklch\([\d.]+ [\d.]+ [\d.]+\)$/);
        }
      }
    });

    it("keeps away from the names that every object has", () => {
      const text = `{"light":{"__proto__":"red","constructor":"red","primary":"red"},"dark":{"toString":"red"},"__proto__":{"dark":{"ring":"red"}}}`;
      const { theme, ignored } = parseTheme(text);
      expect(Object.getPrototypeOf(theme.light)).toBe(Object.prototype);
      expect(ignored).toEqual(expect.arrayContaining(["--__proto__", "--constructor"]));
      expect(({} as Record<string, unknown>).ring).toBeUndefined();
      expectTame(parseTheme(":root{--__proto__:red;--constructor:red}").theme, "css");
    });

    it("gives the default theme for a text that is none, and says that all of it is missing", () => {
      const none = plain(deriveTheme({ primary: "#2351de" }));
      for (const text of ["", "hello", "{", "{}", "[]", "null", '{"light":[]}', "}}}", "/*", '"']) {
        const { theme, missing } = parseTheme(text);
        expect(theme, text).toEqual(none);
        expect(missing.light, text).toEqual(Object.keys(none.light));
        expect(missing.dark, text).toEqual(Object.keys(none.dark));
      }
    });

    it("takes any mix of signs without an error", () => {
      let seed = 20_261_227;
      const next = (below: number) => {
        seed = (seed * 48_271) % 2_147_483_647;
        return seed % below;
      };
      const drawn = [
        ...[":root", ".dark", "{", "{", "}", "}", "--primary", "--ring", "--x", ":", ";", "(", ")"],
        ...[
          "red",
          "1px",
          "0",
          "oklch(",
          "0.5 0.1 20)",
          "var(--ring)",
          "url(",
          "/*",
          "*/",
          '"',
          "'",
        ],
        ...[
          "\\",
          ",",
          " ",
          "\n",
          "@layer x",
          "@media",
          "@theme",
          "[",
          "]",
          "$value",
          "é",
          "\u0000",
        ],
      ];
      for (let round = 0; round < 300; round++) {
        const text = Array.from({ length: next(40) }, () => drawn[next(drawn.length)]).join("");
        expectTame(parseTheme(text).theme, text);
      }
    });

    it("stays quick for text that was made to be slow", () => {
      const long = 20_000;
      const texts = [
        ..." ;{}()'\"/*,:-.0\\\n".split("").map((sign) => sign.repeat(long)),
        ...["/*", "/**/", "--a:", ":root{", ".dark,", "@media ", "var(--a", "0 ", "0,"].map((one) =>
          one.repeat(long),
        ),
        ":root{--a:1;".repeat(long),
        `:root{${Array.from({ length: long }, (_, at) => `--a${at}:var(--a${at + 1});`).join("")}}`,
        `:root{--a:${"var(--a)".repeat(60)};--ring:var(--a)}`,
        // Each name takes a long value along, and many times.
        `:root{--a:${"1".repeat(5 * long)};${tokenNames.map((name) => `${name}:${"var(--a)".repeat(55)};`).join("")}}`,
        `${'{"a":'.repeat(5000)}1${"}".repeat(5000)}`,
        `{"a":${"[".repeat(long)}`,
      ];
      for (const text of texts) {
        for (const whole of [
          text,
          `:root{--ring:${text}}`,
          `:root{--ring:oklch(${text}}`,
          `:root{--ring:0 0 ${text}`,
          JSON.stringify({ light: { ring: text, [text]: "red" }, dark: {} }),
          JSON.stringify({ a: { $value: text } }),
        ]) {
          const time = quickest(500, () => expectTame(parseTheme(whole).theme, "slow"));
          expect(time, whole.slice(0, 60)).toBeLessThan(500);
        }
      }
    });
  });
});
