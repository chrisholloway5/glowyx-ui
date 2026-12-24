import { describe, expect, it } from "vitest";
import { tokensOf } from "./theme-tokens";

describe("tokensOf", () => {
  it("reads both blocks of a theme's file, without its comments", () => {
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
  }
}
`;
    expect(tokensOf(css)).toEqual({
      light: { "--background": "oklch(1 0 0)", "--popup-shadow": "0 12px 32px oklch(0 0 0 / 0.2)" },
      dark: { "--background": "oklch(0 0 0)" },
    });
  });

  it("says which block is missing", () => {
    expect(() => tokensOf(":root { --a: 1; }")).toThrow("no block for .dark");
  });
});
