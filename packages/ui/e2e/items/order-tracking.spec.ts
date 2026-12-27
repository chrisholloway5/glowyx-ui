import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const open = (page: Page, props: Record<string, unknown> = {}, more: object = {}) =>
  openPiece(page, { id: "order-tracking", show: "block" }, { props, ...more });

const title = (page: Page) => page.getByRole("heading", { level: 1 });
const parcel = (page: Page, name: string) =>
  page.getByRole("group", { name: "The parcels of this order" }).getByRole("button", { name });

test("the first screen of a phone says when it comes and where it is", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await open(page);
  await expect(title(page)).toHaveText("Arrives today, 13:00 to 15:00");
  await expect(title(page)).toBeInViewport({ ratio: 1 });
  await expect(page.locator("[aria-current=step]")).toBeInViewport({ ratio: 1 });
});

test("each parcel has an address of its own, and Back brings the one before", async ({ page }) => {
  await open(page);
  await parcel(page, "Parcel 1 of 2").click();
  await expect(title(page)).toHaveText("Delivered Monday, 12 January");
  await expect(page).toHaveURL(/[?&]parcel=1\b/);
  await expect(parcel(page, "Parcel 1 of 2")).toHaveAttribute("aria-pressed", "true");
  await page.goBack();
  await expect(title(page)).toHaveText("Arrives today, 13:00 to 15:00");
});

test("an order is found by its number and email, and is shown whole", async ({ page }) => {
  await open(page, { order: null });
  await page.getByRole("textbox", { name: "Order number" }).fill("5306");
  const email = page.getByRole("textbox", { name: "The email you ordered with" });
  await email.fill("ida@example.org");
  await email.press("Enter");
  await expect(page.locator("[data-slot=field-error]")).toContainText(
    "There is no order 5306 with this email.",
  );
  await expect(email).toBeFocused();
  await email.fill("ida@example.com");
  await email.press("Enter");
  await expect(title(page)).toHaveText("Arrives today, 13:00 to 15:00");
  await expect(title(page)).toBeFocused();
  await expect(page.getByText("Reading lamp")).toBeVisible();
});

test("the HTML that is sent for a link has no name, no street and no goods in it", async ({
  page,
}) => {
  await open(page);
  const html = await page.content();
  expect(html).not.toMatch(/Quittengasse|Tomas|Reading lamp|ida@example\.com/);
  await expect(page.getByRole("button", { name: "Is it yours? Show all of it" })).toBeVisible();
});

test("nothing runs out at 320 px with text of twice the size", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
});
