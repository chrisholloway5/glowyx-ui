import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/order-summary.fixture");

const bar = (page: Page) => page.getByRole("button", { name: /^Order summary/ });
const total = (page: Page) => page.locator("[data-slot=order-summary-total-label]");

test("on a phone it is a bar, and what is open survives a turn of the phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPage(page);
  await expect(bar(page)).toHaveAccessibleName(/, estimated total €59\.00$/);
  await expect(page.getByText("Delivery")).toBeHidden();
  await bar(page).click();
  await expect(page.getByText("Delivery")).toBeVisible();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(bar(page)).toBeHidden();
  await expect(page.getByRole("heading", { name: "Order summary", exact: true })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 800 });
  await expect(bar(page)).toHaveAttribute("aria-expanded", "true");
  await bar(page).click();
  await expect(page.getByText("Delivery")).toBeHidden();
  await page.setViewportSize({ width: 1000, height: 800 });
  await expect(page.getByText("Delivery")).toBeVisible();
});

test("on paper all of it is there, though a sheet is narrow", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 718, height: 1000 });
  await openPage(page);
  await expect(page.getByText("Delivery")).toBeHidden();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByText("Delivery")).toBeVisible();
  await expect(page.locator("[data-slot=order-summary-chevron]")).toBeHidden();
});

test("from right to left the bar's total stands at the end too", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPage(page, { dir: "rtl" });
  const whole = await bar(page).boundingBox();
  const amount = await page.locator("[data-slot=order-summary-bar-total]").boundingBox();
  // 8px is the room inside the bar.
  expect(Math.round((amount?.x ?? 0) - (whole?.x ?? 0))).toBe(8);
});

test("the total is called estimated until every amount is known", async ({ page }) => {
  await openPage(page);
  await expect(total(page).getByText("Estimated total", { exact: true })).toBeVisible();
  await expect(total(page).getByText("Total", { exact: true })).toBeHidden();
  await page.getByRole("button", { name: "Give the address" }).click();
  await expect(total(page).getByText("Total", { exact: true })).toBeVisible();
  await expect(total(page).getByText("Estimated total", { exact: true })).toBeHidden();
  await expect(page.getByText("Free")).toBeVisible();
});

test("in large text the total goes below the title of the bar", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openPage(page);
  const [title, amount] = [
    page.locator("[data-slot=order-summary-bar-text]"),
    page.locator("[data-slot=order-summary-bar-total]"),
  ];
  const heights = async () => {
    const [above, below] = [await title.boundingBox(), await amount.boundingBox()];
    return { title: above?.height ?? 0, gap: (below?.y ?? 0) - (above?.y ?? 0) };
  };
  expect((await heights()).gap).toBeLessThan(5);
  await page.setViewportSize({ width: 280, height: 800 });
  await page.addStyleTag({ content: "html{font-size:200%}" });
  const { title: height, gap } = await heights();
  // Two words in two lines of 48px, and none of them cut.
  expect(height).toBeLessThanOrEqual(96);
  expect(gap).toBeGreaterThanOrEqual(height);
  const [bar, sum] = [
    await page.getByRole("button", { name: /^Order summary/ }).boundingBox(),
    await amount.boundingBox(),
  ];
  expect((sum?.y ?? 0) + (sum?.height ?? 0)).toBeLessThanOrEqual(
    (bar?.y ?? 0) + (bar?.height ?? 0),
  );
});
