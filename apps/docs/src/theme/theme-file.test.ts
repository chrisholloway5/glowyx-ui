import { describe, expect, it } from "vitest";
import { tokensOf } from "./theme-file.ts";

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

  it("reads a theme that is a class, with both modes in one block", () => {
    const css = `@layer theme {
  .theme-volcano {
    --glowyx-light-primary: oklch(0.27 0.012 30);
    --glowyx-dark-primary: oklch(0.7 0.2 40);
    --glowyx-base-primary: var(--primary);
    --primary: var(--glowyx-if-light, var(--glowyx-light-primary)) var(--glowyx-if-dark, var(--glowyx-dark-primary));
    --radius: 0.25rem;
  }
  .theme-volcano,
  .theme-volcano :where(.dark, .light) {
    --glowyx-shadow-control: 0 0 24px var(--glow-1);
  }
}`;
    expect(tokensOf(css)).toEqual({
      light: {
        "--primary": "oklch(0.27 0.012 30)",
        "--radius": "0.25rem",
        "--glowyx-shadow-control": "0 0 24px var(--glow-1)",
      },
      dark: {
        "--primary": "oklch(0.7 0.2 40)",
        "--glowyx-shadow-control": "0 0 24px var(--glow-1)",
      },
    });
  });

  it("reads values that stand behind a source, and nothing of the wireframe mode", () => {
    const css = `@layer theme {
  :host, :root, .dark .light { --glowyx-if-dark: ; --primary: var(--glowyx-light-primary, oklch(0.5 0.22 265)); }
  :host(.dark), .dark { --primary: var(--glowyx-dark-primary, oklch(0.7 0.16 265)); }
}
.dark { color-scheme: dark; }
:host(.wireframe), .wireframe.wireframe { --primary: oklch(0.42 0 0); }
.wireframe.dark, .dark .wireframe { --primary: oklch(0.74 0 0); }`;
    expect(tokensOf(css)).toEqual({
      light: { "--primary": "oklch(0.5 0.22 265)" },
      dark: { "--primary": "oklch(0.7 0.16 265)" },
    });
  });

  it("says which block is missing", () => {
    expect(() => tokensOf(":root { --a: 1; }")).toThrow("no block for .dark");
  });
});
