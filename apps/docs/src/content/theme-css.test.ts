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

  it("says which mode is missing, and where", () => {
    expect(() => readThemeCss(":root { --a: 1; }", "ocean.css")).toThrow(
      "ocean.css has no `.dark {` block with tokens",
    );
  });
});
