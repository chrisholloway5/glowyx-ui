import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { type FontMetrics, fontFallbackCss, fontFallbacks } from "../../src/lib/font-fallbacks.js";
import { needs } from "./engines.js";

// Geist, from the files that Next.js brings for its own messages: no font package is installed here.
const next = dirname(createRequire(import.meta.url).resolve("next/package.json"));
const file = readFileSync(join(next, "dist/next-devtools/server/font/geist-latin.woff2"));
const webFont = `@font-face { font-family: Geist; font-weight: 100 900; src: url(data:font/woff2;base64,${file.toString("base64")}) }`;

const text =
  "The ferry leaves at seven, before the market opens, and the crossing takes a little under two hours when " +
  "the wind is kind. Most people sleep. Those who stay on deck see the lighthouse twice, once ahead and once " +
  "behind, and the harbour comes up out of the haze with its cranes and its one white church. Nobody has to " +
  "book, although in August it is wise to come early, because the lower deck fills with bicycles and crates of " +
  "apricots. Coffee is sold until it runs out. The last boat back waits for whoever is running along the pier.";

const { css } = fontFallbackCss("font-geist", { family: "Geist", from: ["Arial"] });

const open = (page: Page, rules: string, paragraphs: Record<string, string>, more = "") =>
  page.setContent(
    `<!doctype html><style>${rules} p { width: 32em; margin: 0 0 1em; font-size: 18px; ${more} }</style>${Object.entries(
      paragraphs,
    )
      .map(([id, family]) => `<p id="${id}" style='font-family: ${family}'>${text}</p>`)
      .join("")}`,
  );

const heightOf = async (page: Page, id: string) => (await sizeOf(page, id)).height;
const sizeOf = (page: Page, id: string) =>
  page.locator(`#${id}`).evaluate(async (element) => {
    await document.fonts.ready;
    const range = document.createRange();
    range.selectNodeContents(element);
    const lines = new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size;
    return { height: element.getBoundingClientRect().height, lines };
  });

for (const weight of [400, 700]) {
  test(`text has as many lines in the stand-in, and they are as high: ${weight}`, async ({
    page,
    browserName,
  }) => {
    if (weight === 700) needs("a device's font by its full name", browserName);
    await open(
      page,
      `${webFont} ${css}`,
      { web: "Geist", standIn: '"Geist Fallback"', plain: "Arial" },
      `font-weight: ${weight}`,
    );
    expect(await page.evaluate(() => document.fonts.check('18px "Geist"'))).toBe(true);
    const web = await sizeOf(page, "web");
    const standIn = await sizeOf(page, "standIn");
    expect(web.height).toBeGreaterThan(5 * 18);
    expect(standIn.lines).toBe(web.lines);
    // Firefox rounds the height of a font's line to whole pixels, but not of one that was told its height.
    const rounded = browserName === "firefox" ? 0.55 * web.lines : 0;
    expect(Math.abs(web.height - standIn.height)).toBeLessThan(1 + rounded);
    // Without it the text would jump.
    expect(Math.abs(web.height - (await heightOf(page, "plain")))).toBeGreaterThan(10);
  });
}

test("a local font that the device doesn't have is passed over for the next", {
  tag: "@engines",
}, async ({ page }) => {
  const missing: FontMetrics = { ...(fontFallbacks["font-geist"] as FontMetrics), family: "Geist" };
  const both = fontFallbackCss(missing, { from: ["Helvetica Neue", "Arial"] }).css.replaceAll(
    /Helvetica ?Neue/g,
    "Nobody Has This",
  );
  await open(page, `${css.replaceAll("Geist Fallback", "One")} ${both}`, {
    one: "One, monospace",
    two: '"Geist Fallback", monospace',
  });
  expect(await heightOf(page, "two")).toBe(await heightOf(page, "one"));
});
