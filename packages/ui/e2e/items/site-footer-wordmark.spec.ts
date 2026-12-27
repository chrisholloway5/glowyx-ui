import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const piece = { id: "site-footer-wordmark", show: "block" };

/** Where the page has ink in the letters' box, in parts of its width and from its lower edge. */
async function ink(page: Page) {
  const box = page.locator("footer [aria-hidden=true] > * > *").last();
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  const png = (await box.screenshot()).toString("base64");
  return page.evaluate(async (data) => {
    const picture = new Image();
    picture.src = `data:image/png;base64,${data}`;
    await picture.decode();
    const canvas = document.createElement("canvas");
    canvas.width = picture.width;
    canvas.height = picture.height;
    const pen = canvas.getContext("2d") as CanvasRenderingContext2D;
    pen.drawImage(picture, 0, 0);
    const { width, height } = canvas;
    const { data: pixels } = pen.getImageData(0, 0, width, height);
    // The brightest is the ground, in light mode.
    let ground = 0;
    for (let index = 0; index < pixels.length; index += 4)
      ground = Math.max(ground, pixels[index] ?? 0);
    let [left, right, top] = [width, 0, height];
    let atFoot = false;
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        if ((pixels[(y * width + x) * 4] ?? 255) > ground - 20) continue;
        left = Math.min(left, x);
        right = Math.max(right, x + 1);
        top = Math.min(top, y);
        if (y >= height - 2) atFoot = true;
      }
    return { left: left / width, right: 1 - right / width, top, atFoot };
  }, png);
}

const names = ["Oyu", "Sillmoor", "Wmmowoodworker", "Schweinsteiger & Oberländerhaus"];

test("a name of 3, 8, 14 or 31 letters is as wide as the window, whole at its top and cut at its foot", {
  tag: "@engines",
}, async ({ page }) => {
  for (const name of names)
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await openPiece(page, piece, { props: { wordmark: { name } } });
      const { left, right, top, atFoot } = await ink(page);
      const about = `${name} at ${width}`;
      expect(left, about).toBeLessThan(0.02);
      expect(right, about).toBeLessThan(0.02);
      expect(top, about).toBeGreaterThan(0);
      expect(atFoot, about).toBe(true);
    }
});

test("a font with narrow letters loses nothing at the top", async ({ page }) => {
  await openPiece(page, piece);
  // As narrow as a poster's: the same letters with much less room between them.
  await page.addStyleTag({ content: "[data-name] { letter-spacing: -0.3em !important }" });
  await expect.poll(async () => (await ink(page)).top).toBeGreaterThan(0);
});

test("the page is never wider than the window, and as long before the scripts as after", {
  tag: "@engines",
}, async ({ page, browser }) => {
  await openPiece(page, piece);
  const wide: number[] = [];
  for (const width of [220, 320, 390, 768, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth))
      wide.push(width);
  }
  expect(wide).toEqual([]);

  const boxOf = (one: Page) =>
    one.locator("footer").evaluate((footer) => footer.getBoundingClientRect().height);
  // What the server sends has the guess alone in it.
  const before = await page.locator("[data-name]").evaluate((letters) => letters.outerHTML);
  expect(before).toContain("--ink");
  const still = await withoutScripts(browser, page);
  expect(await boxOf(still)).toBeCloseTo(await boxOf(page), 0);
  await still.context().close();
});

test("the page lifts off the letters, which stand still, and with less motion they scroll along", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await openPiece(page, piece);
  // The footer needs a page above it.
  await page.addStyleTag({ content: "body { padding-top: 1500px !important }" });
  const way = async () => {
    const letters = page.locator("[data-name]");
    const topAt = async (up: number) => {
      await page.evaluate((back) => {
        const { scrollingElement: root } = document;
        scrollTo(0, (root?.scrollHeight ?? 0) - innerHeight - back);
      }, up);
      return letters.evaluate((one) => one.getBoundingClientRect().top);
    };
    return (await topAt(100)) - (await topAt(0));
  };
  expect(await way()).toBeCloseTo(0, 0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await way()).toBeCloseTo(100, 0);
});
