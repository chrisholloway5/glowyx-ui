import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/data-table-pagination.fixture");

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
};
const line = (page: Page, name: string) =>
  page.getByRole("navigation", { name: `Pages of ${name}` });
const windowHeight = (page: Page) => page.evaluate(() => innerHeight);

test("another page begins at the top of the table's box", async ({ page }) => {
  await open(page);
  const scroller = page.locator("#boxed [data-slot=table-container]");
  await scroller.evaluate((el) => el.scrollTo(0, 400));
  const next = line(page, "boxed").getByRole("button", { name: "Next" });
  await next.click();
  await expect(page.getByText("boxed 26")).toBeInViewport();
  expect(await scroller.evaluate((el) => el.scrollTop)).toBe(0);
  await expect(next).toBeFocused();
});

test("and at the table's head when that has left the window", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "long 25" }).scrollIntoViewIfNeeded();
  const next = line(page, "long").getByRole("button", { name: "Next" });
  await next.click();
  await expect(page.getByRole("button", { name: "long 26" })).toBeInViewport();
  expect(Math.abs((await box(page.locator("#long"))).y)).toBeLessThan(2);
  await expect(next).toBeFocused();
});

test("a sticky line stays at the window's foot while the table is in view, and no longer", async ({
  page,
}) => {
  await open(page);
  const bar = line(page, "long");
  await page.locator("#long").evaluate((el) => el.scrollIntoView());
  await expect
    .poll(async () => Math.round((await box(bar)).y + (await box(bar)).height))
    .toBe(await windowHeight(page));
  const inset = () =>
    page.evaluate(() => document.documentElement.style.getPropertyValue("--glowyx-inset-bottom"));
  await expect.poll(inset).not.toBe("");
  // It is still there after another look, and hasn't pushed itself up.
  expect(Math.round((await box(bar)).y + (await box(bar)).height)).toBe(await windowHeight(page));

  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect(bar).not.toBeInViewport();
  await expect.poll(inset).toBe("");
});

test("a row that gets the focus isn't left under the sticky line", async ({ page }) => {
  await open(page);
  await page.locator("#long").evaluate((el) => el.scrollIntoView());
  await expect
    .poll(() => page.evaluate(() => document.documentElement.style.scrollPaddingBottom))
    .not.toBe("");
  await page.getByRole("button", { name: "long 1", exact: true }).focus();
  for (let i = 0; i < 20; i++) await page.keyboard.press("Tab");
  const focused = await box(page.locator(":focus"));
  expect(focused.y + focused.height).toBeLessThanOrEqual((await box(line(page, "long"))).y);
});
