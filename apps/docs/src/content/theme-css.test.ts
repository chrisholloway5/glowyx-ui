import { themeToCss } from "glowyx-ui";
import { describe, expect, it } from "vitest";
import { themeRule } from "../../../../scripts/theme/write-css.ts";
import { plainThemeCss, readThemeCss } from "./theme-css.ts";

const ocean = {
  light: { background: "oklch(1 0 0)", "popup-shadow": "0 12px 32px oklch(0 0 0 / 0.2)" },
  dark: { background: "oklch(0 0 0)", "popup-shadow": "0 0 #0000" },
};

describe("readThemeCss", () => {
  it("reads plain blocks, without the comments and wherever a value breaks", () => {
    const css = `/* Ocean: .dark { --background: red; } */
@layer theme {
  :host,
  :root {
    --background: oklch(1 0 0);
    --popup-shadow: 0 12px 32px
      oklch(0 0 0 / 0.2);
  }

  :host(.dark),
  .dark {
    --background: oklch(0 0 0);
    --popup-shadow: 0 0 #0000;
  }

  .app .dark {
    --background: blue;
  }
}
`;
    expect(readThemeCss(css)).toEqual(ocean);
    expect(readThemeCss(plainThemeCss(ocean))).toEqual(ocean);
  });

  it("reads the default theme's values from behind the sources", () => {
    const css = `:host, :root { --glowyx-if-light: initial; --glowyx-if-dark: ;
      --background: var(--glowyx-light-background, oklch(1 0 0));
      --popup-shadow: var(--glowyx-light-popup-shadow, 0 12px 32px oklch(0 0 0 / 0.2));
      --glowyx-base-primary: var(--primary); }
      .dark { --background: var(--glowyx-dark-background, oklch(0 0 0)); --popup-shadow: 0 0 #0000 }
      :host, :root { --radius: 1rem; }`;
    expect(readThemeCss(css)).toEqual({ ...ocean, light: { ...ocean.light, radius: "1rem" } });
  });

  it("reads a theme's own class, with what it says beside its colours", () => {
    const plain = { radius: "0.5rem", "glowyx-link-line": "underline" };
    const css = `@layer theme { ${themeRule("ocean", { ...ocean, plain })} }`;
    expect(readThemeCss(css)).toEqual({ ...ocean, light: { ...ocean.light, ...plain } });
  });

  it("finds what the library writes, whose class is that of our own files", () => {
    const theme = {
      light: { primary: "oklch(0.5 0.2 20)", ring: "oklch(0.6 0.2 20)", radius: "0.5rem" },
      dark: { primary: "oklch(0.7 0.2 20)", ring: "oklch(0.7 0.2 20)" },
    };
    expect(readThemeCss(themeToCss(theme, { name: "sample" }))).toEqual(theme);
    const { radius, ...light } = theme.light;
    const own = `@layer theme { ${themeRule("sample", { light, dark: theme.dark, plain: { radius } })} }`;
    const inOneLine = (css: string) => css.replace(/\s+/g, " ").trim();
    expect(inOneLine(themeToCss(theme, { name: "sample" }))).toBe(inOneLine(own));
  });

  it("says which mode is missing, and where", () => {
    expect(() => readThemeCss(":root { --a: 1; }", "ocean.css")).toThrow(
      "ocean.css has no `.dark {` block with tokens",
    );
  });
});
