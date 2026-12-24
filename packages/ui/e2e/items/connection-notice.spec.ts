import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("connection-notice");

const notice = (page: Page) => page.getByRole("region", { name: "Connection" });
const cut = (page: Page) => page.getByRole("button", { name: "Cut" }).click();
async function boxOf(page: Page, selector: string) {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`Nothing at ${selector}`);
  return box;
}

test("the pill stands under what is fixed to the top, in the middle", async ({ page }) => {
  await open(page, "Pill");
  await cut(page);
  await expect(notice(page)).toBeVisible();
  const header = await boxOf(page, "[data-slot=banner]");
  await expect
    .poll(async () => (await boxOf(page, "[data-slot=connection-notice]")).y)
    .toBeCloseTo(header.y + header.height + 12, 0);
  const pill = await boxOf(page, "[data-slot=connection-notice]");
  const width = await page.evaluate(() => document.documentElement.clientWidth);
  expect(pill.x + pill.width / 2).toBeCloseTo(width / 2, 0);
  expect(pill.height).toBeLessThan(45);
});

test("the pill stays at the bottom while the page scrolls", async ({ page }) => {
  await open(page, "PillBelow");
  await cut(page);
  await page.evaluate(() => scrollTo(0, 600));
  const height = page.viewportSize()?.height ?? 0;
  await expect
    .poll(async () => {
      const { y, height: own } = await boxOf(page, "[data-slot=connection-notice]");
      return height - y - own;
    })
    .toBeCloseTo(12, 0);
});

for (const scene of ["Pill", "Bar"]) {
  test(`${scene}: the focus goes to the main part when the button goes with it`, async ({
    page,
  }) => {
    await open(page, scene);
    await cut(page);
    await page.getByRole("button", { name: "Try now" }).focus();
    await page.keyboard.press("Enter");
    await expect(notice(page)).toContainText("Back online");
    await expect(page.locator("main")).toBeFocused();
    await expect(notice(page)).toHaveCount(0);
  });
}

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 600 } });

  for (const scene of ["Pill", "Bar"]) {
    test(`${scene}: all of it is on the screen`, async ({ page }) => {
      await open(page, scene);
      await cut(page);
      await expect(notice(page)).toContainText("12 changes will be sent later");
      const { x, width } = (await notice(page).boundingBox()) ?? { x: -1, width: 0 };
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x + width).toBeLessThanOrEqual(320);
      await expect(page.getByRole("button", { name: "Try now" })).toBeInViewport({ ratio: 1 });
    });
  }
});
