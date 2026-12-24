import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/checkout-section.fixture");
const title = (page: Page, name: RegExp) => page.getByRole("heading", { name });
const folding = (page: Page) =>
  page.evaluate(() => document.getAnimations().filter((one) => one.playState === "running").length);

test("the next title takes the focus and stands below the header", { tag: "@engines" }, async ({
  page,
}) => {
  await openPage(page);
  await page.getByLabel("Contact field").fill("Ada");
  await page.getByRole("button", { name: "Go on from Contact" }).click();
  const delivery = title(page, /Delivery/);
  await expect(delivery).toBeFocused();
  // The step above has been folded from more than the window's height to two lines.
  await expect.poll(() => folding(page)).toBe(0);
  await expect
    .poll(() => delivery.evaluate((heading) => heading.getBoundingClientRect().top))
    .toBeGreaterThanOrEqual(60);
  await expect(delivery).toBeInViewport({ ratio: 1 });
});

test("Tab goes by what is folded or waits", async ({ page }) => {
  await openPage(page);
  await page.getByLabel("Contact field").focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Go on from Contact" })).toBeFocused();
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.closest("section"))).toBeNull();
});

test("Enter in a field that is empty shows its error, and goes on when it is filled", async ({
  page,
}) => {
  await openPage(page);
  const field = page.getByLabel("Contact field");
  await field.press("Enter");
  await expect(page.locator("[data-slot=field-error]")).toBeVisible();
  await expect(field).toBeFocused();
  await field.fill("Ada");
  await field.press("Enter");
  await expect(title(page, /Delivery/)).toBeFocused();
  await page.getByRole("button", { name: "Change Contact" }).click();
  await expect(title(page, /Contact/)).toBeFocused();
  await expect(field).toHaveValue("Ada");
});
