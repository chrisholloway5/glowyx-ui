import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";

/**
 * The class `wireframe`: which values an element gets from it, wherever it and `dark` stand and
 * whatever theme the page has. Needs the package built (npm run build).
 */

const styles = readFileSync(join(import.meta.dirname, "..", "dist", "styles.css"), "utf8");

const both = (light: string, dark: string) =>
  `:host, :root { --primary: ${light}; --radius: 9px } :host(.dark), .dark { --primary: ${dark} }`;
const themes = {
  "the default theme": "",
  "another of our themes": `@layer theme { ${both("red", "tomato")} }`,
  "an app's own colours": both("red", "tomato"),
};

/** What `--primary` and `--radius` are in the element called `inside`. */
const values = (page: Page) =>
  page.evaluate(() => {
    const inside = (root: Document | ShadowRoot): Element | null =>
      root.querySelector("[data-inside]") ??
      Array.from(root.querySelectorAll("*"), (el) => el.shadowRoot && inside(el.shadowRoot)).find(
        Boolean,
      ) ??
      null;
    const el = inside(document);
    if (!el) throw new Error("nothing to look at");
    const style = getComputedStyle(el);
    return [style.getPropertyValue("--primary"), style.getPropertyValue("--radius")];
  });

const light = ["oklch(42% 0 0)", "0rem"];
const dark = ["oklch(74% 0 0)", "0rem"];

const inside = "<i data-inside></i>";
const places: [place: string, html: string, body: string, expected: string[]][] = [
  ["on html", "wireframe", inside, light],
  ["on html beside dark", "dark wireframe", inside, dark],
  ["on an element", "", `<div class="wireframe">${inside}</div>`, light],
  ["on an element beside dark", "", `<div class="dark wireframe">${inside}</div>`, dark],
  ["inside a dark page", "dark", `<div class="wireframe">${inside}</div>`, dark],
  ["round a dark part", "wireframe", `<div class="dark">${inside}</div>`, dark],
];

for (const [theme, css] of Object.entries(themes)) {
  for (const [place, html, body, expected] of places) {
    test(`draws in greys ${place}, over ${theme}`, async ({ page }) => {
      await page.setContent(
        `<html class="${html}"><head><style>${styles}</style><style>${css}</style></head><body>${body}</body></html>`,
      );
      expect(await values(page)).toEqual(expected);
    });
  }

  for (const [place, host, body, expected] of [
    ["on its host", "wireframe", inside, light],
    ["on its host beside dark", "wireframe dark", inside, dark],
    ["inside a dark host", "dark", `<div class="wireframe">${inside}</div>`, dark],
    ["round a dark part", "wireframe", `<div class="dark">${inside}</div>`, dark],
  ] as const) {
    test(`does the same in a shadow root, ${place}, over ${theme}`, async ({ page }) => {
      await page.setContent(
        `<div class="${host}"><template shadowrootmode="open"><style>${styles}</style><style>${css}</style>${body}</template></div>`,
      );
      expect(await values(page)).toEqual(expected);
    });
  }
}

test("leaves what is beside it as it was", async ({ page }) => {
  await page.setContent(
    `<style>${styles}</style><div class="wireframe"></div><div>${inside}</div>`,
  );
  expect(await values(page)).toEqual(["oklch(50% .22 265)", "1rem"]);
});
