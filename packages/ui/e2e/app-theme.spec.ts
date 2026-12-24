import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { compile } from "tailwindcss";

/**
 * theme.css in an app with Tailwind CSS v4 and a theme of its own: the app's colours always win, in
 * whatever layer they are and whichever import comes first. Needs the package built (npm run build).
 */

const dist = join(import.meta.dirname, "..", "dist");
const tailwind = createRequire(import.meta.url).resolve("tailwindcss/index.css");

/** What Tailwind makes of the app's main stylesheet, where `./app.css` is its theme. */
async function built(main: string, app: string) {
  const { build } = await compile(main, {
    loadStylesheet: async (id, base) => {
      const file = id === "tailwindcss" ? tailwind : join(dist, id.replace("glowyx-ui/", ""));
      return { path: id, base, content: id === "./app.css" ? app : readFileSync(file, "utf8") };
    },
  });
  return build(["bg-primary", "bg-success", "bg-background"]);
}

const both = (light: string, dark: string) =>
  `:root { --background: ${light}; --primary: ${light}; } .dark { --background: ${dark}; --primary: ${dark}; }`;
const [green, lime] = ["hsl(120 100% 25%)", "hsl(120 100% 50%)"];
const mapped = (value: (name: string) => string) =>
  `--color-background: ${value("--background")}; --color-primary: ${value("--primary")};`;

const apps = {
  // What Tailwind's upgrade tool makes of a shadcn/ui app: https://ui.shadcn.com/docs/tailwind-v4
  "upgraded from v3, with bare numbers": `@theme { ${mapped((name) => `hsl(var(${name}))`)} }
    @layer base { ${both("120 100% 25%", "120 100% 50%")} }`,
  "upgraded from v3, with whole colours": `@theme { ${mapped((name) => `var(${name})`)} }
    @layer base { ${both(green, lime)} }`,
  "from shadcn/ui's template for v4": `@theme inline { ${mapped((name) => `var(${name})`)} }
    ${both(green, lime)}`,
  "with nothing but colours of its own": both(green, lime),
};

const imports = {
  above: '@import "glowyx-ui/theme.css"; @import "./app.css";',
  below: '@import "./app.css"; @import "glowyx-ui/theme.css";',
};

async function colours(page: Page) {
  return page.evaluate(() =>
    ["bg-primary", "bg-background", "bg-success"].map((name) => {
      const el = document.querySelector(`.${name}`);
      return el && getComputedStyle(el).backgroundColor;
    }),
  );
}

for (const [app, css] of Object.entries(apps)) {
  for (const [order, lines] of Object.entries(imports)) {
    test(`an app ${app} keeps its colours with our theme ${order} its own`, async ({ page }) => {
      const styles = await built(`@import "tailwindcss"; ${lines}`, css);
      await page.setContent(
        `<style>${styles}</style><i class="bg-primary"></i><i class="bg-background"></i><i class="bg-success"></i>`,
      );
      // It has no --success, so that one is ours.
      const own = "rgb(0, 128, 0)";
      expect(await colours(page)).toEqual([own, own, "oklch(0.5 0.13 150)"]);
      await page.locator("html").evaluate((html) => html.classList.add("dark"));
      const ownDark = "rgb(0, 255, 0)";
      expect(await colours(page)).toEqual([ownDark, ownDark, "oklch(0.75 0.15 150)"]);
    });
  }
}
