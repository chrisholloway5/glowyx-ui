import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("backdrop");

const box = async (page: Page, selector: string) => {
  const found = await page.locator(selector).boundingBox();
  if (!found) throw new Error(`${selector} has no box`);
  return found;
};

test("the effect shows on a page with a colour, and lies under the links", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  await open(page, "Layers");
  const { x, y, width, height } = await box(page, "#backdrop");
  // Four fifths of the window, or 44rem.
  expect(height).toBe(640);
  const pixel = await page.screenshot({
    clip: { x: x + width / 2, y: y + 20, width: 1, height: 1 },
  });
  const color = await page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const context = document.createElement("canvas").getContext("2d");
    context?.drawImage(image, 0, 0);
    return [...(context?.getImageData(0, 0, 1, 1).data ?? [])].slice(0, 3);
  }, pixel.toString("base64"));
  expect(color).toEqual([255, 0, 0]);
  // Playwright refuses to click what something else covers.
  await page.getByRole("link", { name: "Come on Monday" }).click({ timeout: 2000 });
  await page.getByRole("button", { name: "Pause motion" }).click({ timeout: 2000 });
});

test("the words keep their distance from its edges", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  await open(page, "InBlock");
  const [backdrop, words] = [await box(page, "#backdrop"), await box(page, "#words")];
  expect(words.y - backdrop.y).toBe(64);
  expect(backdrop.height - words.height).toBe(128);
});

for (const scene of ["StickyInside", "StickyInFixed"]) {
  test(`what is sticky inside sticks to the window: ${scene}`, async ({ page }) => {
    await open(page, scene);
    await page.evaluate(() => window.scrollTo({ top: 900, behavior: "instant" }));
    expect((await box(page, "#sticky")).y).toBe(0);
    // A fixed layer stays in the window, as high as it is. The other one has scrolled with the page.
    const layer = await box(page, "#layer");
    if (scene === "StickyInFixed") {
      expect(layer.y).toBe(0);
      expect(layer.height).toBe(page.viewportSize()?.height);
    } else expect(layer.y).toBeLessThan(-800);
  });
}

for (const dir of ["ltr", "rtl"] as const) {
  test(`long words and soft panels don't make the page scroll sideways, ${dir}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await open(page, "LongWords", { dir });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    for (const words of await page.locator("p").all()) {
      const found = await words.boundingBox();
      expect(found?.x).toBeGreaterThanOrEqual(0);
      expect((found?.x ?? 0) + (found?.width ?? 0)).toBeLessThanOrEqual(320);
    }
  });
}

test("in a Section the layers fill it, and the words keep their line", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await open(page, "InSection");
  const [backdrop, layer] = [await box(page, "#backdrop"), await box(page, "#layer")];
  expect(layer).toEqual(backdrop);
  expect((await box(page, "#title")).x).toBe((await box(page, "#before h2")).x);
  // Its own ground: the section before it keeps the space below.
  const before = await box(page, "#before h2");
  expect(Math.round(backdrop.y - before.y - before.height)).toBe(96);
});
