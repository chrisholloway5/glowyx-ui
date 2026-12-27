import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const tag = "@engines";
const open = (page: Page, props?: Readonly<Record<string, unknown>>) =>
  openPiece(page, { id: "hero-portfolio", show: "block" }, { props });
const work = (page: Page) => page.getByRole("list", { name: "New work" });

test("begins its row of work under the text, and runs out at the window's edge", {
  tag,
}, async ({ page }) => {
  for (const width of [390, 1280, 1900]) {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    const title = await page.getByRole("heading", { level: 1 }).boundingBox();
    const first = await work(page).getByRole("link").first().boundingBox();
    expect(Math.abs((first?.x ?? 0) - (title?.x ?? -9)), `${width} px`).toBeLessThan(1.5);
    const row = await work(page).boundingBox();
    expect(Math.round((row?.x ?? 0) + (row?.width ?? 0)), `${width} px`).toBe(width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test("brings a piece into view when it gets the focus, with its ring", { tag }, async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const last = work(page).getByRole("link").last();
  // It is cut by the window's edge, and browsers leave what is in sight in part where it is.
  expect((await last.boundingBox())?.x).toBeLessThan(1280);
  await work(page).getByRole("link").nth(-2).focus();
  await page.keyboard.press("Tab");
  // Safari's Tab leaves links out unless people set it otherwise. The key still says who is there.
  if (browserName === "webkit") await last.focus();
  await expect(last).toBeFocused();
  await expect
    .poll(async () => {
      const box = await last.boundingBox();
      return (box?.x ?? 0) >= 0 && (box?.x ?? 0) + (box?.width ?? 0) <= 1280;
    })
    .toBe(true);
});

test("gives each piece about the same area, whatever its shape", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const areas = await work(page)
    .locator("a > span:first-child")
    .evaluateAll((all) =>
      all.map((one) => {
        const { width, height } = one.getBoundingClientRect();
        return width * height;
      }),
    );
  expect(areas.length).toBeGreaterThan(3);
  expect(Math.max(...areas) / Math.min(...areas)).toBeLessThan(1.02);
});
