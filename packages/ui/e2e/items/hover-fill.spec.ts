import { expect, type Locator, type Page, test } from "@playwright/test";
import { contrastNextToText, itemPage, picture, testEffectPage } from "./page.js";

const { open } = itemPage("hover-fill");
testEffectPage("hover-fill", open, { scene: "Outline" });

const clip = (page: Page) =>
  page
    .locator("[data-hover-fill-front]")
    .first()
    .evaluate((el) => getComputedStyle(el).clipPath);
const boxOf = async (el: Locator) => {
  const box = await el.boundingBox();
  if (!box) throw new Error("No box");
  return box;
};
/** The centre and the radius of the disc, in percent. */
const disc = async (page: Page) => (await clip(page)).match(/-?[\d.]+(?=%)/g)?.map(Number) ?? [];

test("comes from where the pointer crosses the edge, and fills a long button wholly", async ({
  page,
}) => {
  await open(page, "Outline");
  const button = page.getByRole("button");
  const { x, y, width, height } = await boxOf(button);
  await page.mouse.move(x - 10, y + height / 2);
  await page.mouse.move(x + 2, y + height / 2);
  await expect.poll(async () => (await disc(page))[1] ?? 99).toBeLessThan(3);
  await expect(button).toHaveAttribute("data-filled");
  await expect.poll(async () => (await disc(page))[0]).toBeGreaterThan(130);
  await page.waitForTimeout(200);
  const shot = await picture(page, { x, y, width, height });
  const middle = shot.at(20, Math.round(height / 2));
  // Along the whole edge, border included, and at both ends.
  for (const [px, py] of [
    [40, 0],
    [40, height - 1],
    [width - 40, 0],
    [width - 3, height / 2],
    [2, height / 2],
  ] as const) {
    const colour = shot.at(Math.round(px), Math.round(py));
    for (const i of [0, 1, 2])
      expect(Math.abs((colour[i] ?? 0) - (middle[i] ?? 0))).toBeLessThan(25);
  }
});

test("drains to where the pointer leaves", async ({ page }) => {
  await open(page, "Outline");
  const button = page.getByRole("button");
  const { x, y, width, height } = await boxOf(button);
  await page.mouse.move(x + 2, y + height / 2);
  await page.waitForTimeout(600);
  await page.mouse.move(x + width - 2, y + height / 2);
  await page.mouse.move(x + width + 20, y + height / 2);
  await expect.poll(async () => (await disc(page))[0]).toBe(0);
  expect((await disc(page))[1]).toBeGreaterThan(95);
  await expect(button).not.toHaveAttribute("data-filled");
});

test("turns round from its present size", async ({ page }) => {
  await open(page, "Outline");
  const { x, y, height } = await boxOf(page.getByRole("button"));
  await page.locator("[data-hover-fill-front]").evaluate((el) => {
    const seen: number[] = [];
    Object.assign(window, { seen });
    const look = () => {
      seen.push(Number.parseFloat(getComputedStyle(el).clipPath.slice(7)));
      requestAnimationFrame(look);
    };
    look();
  });
  await page.mouse.move(x + 2, y + height / 2);
  await expect.poll(async () => (await disc(page))[0]).toBeGreaterThan(5);
  await page.mouse.move(x - 20, y + height / 2);
  await expect.poll(async () => (await disc(page))[0]).toBe(0);
  const seen = await page.evaluate(() => (window as unknown as { seen: number[] }).seen);
  const top = Math.max(...seen);
  // Never a jump by more than a frame or two can do.
  for (const [i, size] of seen.entries()) {
    if (i) expect(Math.abs(size - (seen[i - 1] ?? 0))).toBeLessThan(Math.max(60, top * 0.7));
  }
});

for (const dark of [false, true]) {
  test(`words can be read empty and filled, ${dark ? "dark" : "light"}`, async ({ page }) => {
    await open(page, "Outline", { dark });
    const button = page.getByRole("button");
    expect((await contrastNextToText(page, button, [0]))[0]).toBeGreaterThan(4.5);
    await button.hover();
    await expect(button).toHaveAttribute("data-filled");
    await page.waitForTimeout(700);
    expect((await contrastNextToText(page, button, [0]))[0]).toBeGreaterThan(4.5);
  });
}

test("stays filled on the page that a press has made the current one", async ({ page }) => {
  await open(page, "Current");
  const link = page.getByRole("link");
  await link.click();
  await page.mouse.move(400, 400);
  await expect(link).not.toHaveAttribute("data-filled");
  await page.waitForTimeout(400);
  const { x, y } = await boxOf(link);
  const shot = await picture(page, { x, y, width: 12, height: 12 });
  expect(shot.at(4, 4)).not.toEqual([255, 255, 255]);
  expect((await contrastNextToText(page, link, [0]))[0]).toBeGreaterThan(4.5);
});

test("fades without moving under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Outline");
  await page.getByRole("button").hover();
  const front = page.locator("[data-hover-fill-front]");
  await expect.poll(() => front.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  expect(await clip(page)).toBe("none");
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true });
  test("a tap leaves nothing behind", async ({ page }) => {
    await open(page, "Outline");
    await page.getByRole("button").tap();
    await page.waitForTimeout(300);
    await expect(page.getByRole("button")).not.toHaveAttribute("data-filled");
    expect((await disc(page))[0]).toBe(0);
  });
});
