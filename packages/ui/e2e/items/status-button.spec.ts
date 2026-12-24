import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/status-button.fixture");
const first = (page: Page) => page.locator("[data-slot=status-button]").first();
const rectOf = (page: Page, selector: string) =>
  page.locator(selector).evaluate((el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return { left, top, width, height };
  });

test("is as wide and as high in every status, and takes one gap in a row", async ({ page }) => {
  await open(page);
  const size = () => rectOf(page, "#row [data-slot=status-button]");
  const next = () => rectOf(page, "#next");
  const [atRest, beside] = [await size(), await next()];
  expect(beside.left).toBeCloseTo(atRest.left + atRest.width + 40, 0);
  for (const status of ["pending", "success", "error"]) {
    await page.getByRole("button", { name: status, exact: true }).click();
    await expect(first(page)).toHaveAttribute("data-status", status);
    expect(await size(), status).toEqual(atRest);
    expect(await next(), status).toEqual(beside);
  }
  // Of its four labels one can be seen.
  await expect(first(page).getByText("Not saved, try again")).toBeVisible();
  await expect(first(page).getByText("Saving")).toBeHidden();
});

test("keeps the focus while it works, and Enter in the form sends it once", async ({ page }) => {
  await open(page);
  const send = page.locator("form [data-slot=status-button]");
  await send.focus();
  await page.keyboard.press("Enter");
  await expect(send).toHaveAccessibleName("Sending");
  await expect(send).toBeFocused();
  await page.keyboard.press("Enter");
  await page.getByLabel("Town").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("output")).toHaveText("1");
});

test("long words wrap in it, and nothing it says can scroll the page", async ({ page }) => {
  await open(page);
  const wide = page.locator("[data-slot=status-button]").last();
  expect((await wide.boundingBox())?.width).toBeLessThanOrEqual(160);
  const over = await page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement;
    return scrollWidth - clientWidth;
  });
  expect(over).toBeLessThanOrEqual(0);
});
