import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { tokensOf } from "./theme-tokens";

const file = join(import.meta.dirname, "../../../../packages/ui/src/styles/tokens.css");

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

  it("reads a theme that stands on a class, and leaves out what only makes the modes nest", () => {
    const css = `@layer theme {
  :host(.theme-ocean),
  .theme-ocean {
    --glowyx-light-primary: oklch(0.5 0.1 230);
    --glowyx-dark-primary: oklch(0.8 0.1 230);
    --primary: var(--glowyx-if-light, var(--glowyx-light-primary))
      var(--glowyx-if-dark, var(--glowyx-dark-primary));
    --radius: 0.5rem;
  }
}
`;
    expect(tokensOf(css)).toEqual({
      light: { "--primary": "oklch(0.5 0.1 230)", "--radius": "0.5rem" },
      dark: { "--primary": "oklch(0.8 0.1 230)" },
    });
  });

  it("reads the default theme, whose values stand behind a comma", () => {
    const { light, dark } = tokensOf(readFileSync(file, "utf8"));
    expect(light["--primary"]).toBe("oklch(0.5 0.22 265)");
    expect(light["--radius"]).toBe("1rem");
    expect(dark["--primary"]).toMatch(/^oklch\([\d. ]+\)$/);
    expect(Object.keys(light).filter((name) => name.includes("glowyx"))).toEqual([]);
  });

  it("says which block is missing", () => {
    expect(() => tokensOf(":root { --a: 1; }")).toThrow("the theme has no `.dark {` block");
  });
});
