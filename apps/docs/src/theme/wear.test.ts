import { readFileSync } from "node:fs";
import { join } from "node:path";
import { transform } from "lightningcss";
import { describe, expect, it } from "vitest";
import { readThemeCss } from "../content/theme-css.ts";
import { titled, titleOf, wornFile, wornFont, wornValues } from "./wear.ts";

const ours = readFileSync(
  join(import.meta.dirname, "../../../../packages/ui/src/styles/tokens.css"),
  "utf8",
);
/** Throws at CSS that a browser would drop. */
const valid = (css: string) =>
  transform({ filename: "worn.css", code: new TextEncoder().encode(css) }).warnings;

/** The form that packages/ui/src/themes/theme-<name>.css has. */
const volcano = `/* Volcano: ash and basalt. */
@layer theme {
  :host(.theme-volcano),
  .theme-volcano {
    --glowyx-light-primary: oklch(0.27 0.012 30);
    --glowyx-dark-primary: oklch(0.7 0.2 40);
    --primary: var(--glowyx-if-light, var(--glowyx-light-primary)) var(--glowyx-if-dark, var(--glowyx-dark-primary));
    --radius: 0.25rem;
  }

  .theme-volcano,
  .theme-volcano :where(.dark, .light) {
    --glowyx-shadow-control: var(--glowyx-if-dark, 0 0 24px var(--glow-1));
  }

  @media print {
    .theme-volcano {
      --glowyx-shadow-control: none;
    }
  }
}
`;

describe("a theme that the site wears", () => {
  it("keeps its two blocks, on <html> and in no layer", () => {
    const css = wornFile(ours, "theme");
    expect(css).not.toMatch(/@layer|:host|\/\*/);
    expect(css).toContain("html:root,");
    expect(css).toContain("html.dark,");
    expect(css).toContain(
      "--popup-shadow:var(--glowyx-light-popup-shadow,0 12px 32px oklch(0.18 0.02 265 / 0.2));",
    );
    expect(valid(css)).toEqual([]);
  });

  it("wears one that is a class without the class", () => {
    const css = wornFile(volcano, "theme-volcano");
    expect(css).toBe(
      "html:root{--glowyx-light-primary:oklch(0.27 0.012 30);--glowyx-dark-primary:oklch(0.7 0.2 40);--primary:var(--glowyx-if-light,var(--glowyx-light-primary)) var(--glowyx-if-dark,var(--glowyx-dark-primary));--radius:0.25rem;}html:root,html:root :where(.dark,.light){--glowyx-shadow-control:var(--glowyx-if-dark,0 0 24px var(--glow-1));}@media print{html:root{--glowyx-shadow-control:none;}}",
    );
    expect(valid(css)).toEqual([]);
  });

  it("doesn't take another theme for its own", () => {
    expect(wornFile(".theme-ink-blue{--a:1;}.theme-ink{--a:2;}", "theme-ink")).toBe(
      ".theme-ink-blue{--a:1;}html:root{--a:2;}",
    );
  });

  it("writes values as rules for both modes", () => {
    const css = wornValues(readThemeCss(ours));
    expect(css).toMatch(/^html:root,html \.light\S+\{--background:oklch\(0\.99 0\.003 260\);/);
    expect(css).toContain("}html.dark,html .dark");
    expect(valid(css)).toEqual([]);
    expect(wornValues({ light: {}, dark: {} })).toBe("");
  });

  it("carries its title", () => {
    expect(titleOf(titled("Black & White", "html{}"))).toBe("Black & White");
    expect(titleOf(titled("*/body{}", ""))).toBe("body{}");
  });
});

describe("a font that the site wears", () => {
  const faces = '@font-face{font-family:"Onest Variable";src:url(/fonts/a.woff2)}';

  it("sets everything in a single one", () => {
    expect(wornFont(faces)).toBe(
      `${faces}html:root body,html:root .font-sans,html:root :is(h1,h2,h3,h4,h5,h6){font-family:"Onest Variable",ui-sans-serif,system-ui,sans-serif}`,
    );
  });

  it("leaves a pairing as it is", () => {
    const pairing = `${faces}html:root{--font-heading:"Onest Variable"}html:root body{font-family:Lora}`;
    expect(wornFont(pairing)).toBe(pairing);
  });
});
