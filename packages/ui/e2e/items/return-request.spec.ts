import { expect, type Page, test } from "@playwright/test";
import { brokenWords, openPiece } from "./page.js";

const open = (page: Page, props: Record<string, unknown> = {}, more: object = {}) =>
  openPiece(page, { id: "return-request", show: "block" }, { props, ...more });

const step = (page: Page, name: string) => page.getByRole("heading", { name });
const next = (page: Page) => page.getByRole("button", { name: "Continue" }).click();

test("four steps lead from the goods to the end, and each has the focus at its heading", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 740 });
  await open(page);
  await page.getByRole("checkbox", { name: /Rain coat/ }).click();
  await next(page);
  await expect(step(page, "What you want for it")).toBeFocused();
  await expect(step(page, "What you want for it")).toBeInViewport();
  await page.getByRole("radio", { name: /^Money back, €129\.00/ }).click();
  await next(page);
  await expect(step(page, "How it goes back")).toBeFocused();
  await page.getByRole("radio", { name: /parcel shop, free/ }).click();
  await next(page);
  await expect(step(page, "Look it over")).toBeFocused();
  await expect(page.locator("[data-slot=return-request-summary]")).toContainText("€129.00");
  await page.getByRole("button", { name: "Send the request" }).click();
  // Nothing registers it yet, so nobody is told to send anything.
  await expect(step(page, "This is where your return ends")).toBeVisible();
});

test("the browser's Back goes one step back, and a reload loses nothing", async ({ page }) => {
  await open(page);
  await page.getByRole("checkbox", { name: /Rain coat/ }).click();
  await next(page);
  await page.getByRole("radio", { name: /^Credit/ }).click();
  await next(page);
  await expect(step(page, "How it goes back")).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("radio", { name: /^Credit/ })).toBeChecked();
  await page.goBack();
  await expect(page.getByRole("checkbox", { name: /Rain coat/ })).toBeChecked();
  await page.goForward();
  await expect(step(page, "What you want for it")).toBeVisible();
  await page.waitForTimeout(400);
  await page.reload();
  await expect(page.getByText("What you entered before is filled in again.")).toBeVisible();
  await expect(page.getByRole("radio", { name: /^Credit/ })).toBeChecked();
});

test("money and credit are as large as each other", async ({ page }) => {
  await open(page);
  await page.getByRole("checkbox", { name: /Everyday shoe/ }).click();
  await next(page);
  const box = async (name: RegExp) =>
    page
      .locator("[data-slot=choice-card]", { has: page.getByRole("radio", { name }) })
      .boundingBox();
  const money = await box(/^Money back/);
  const credit = await box(/^Credit/);
  expect(money?.width).toBeCloseTo(credit?.width ?? 0, 2);
  expect(money?.y ?? 0).toBeLessThan(credit?.y ?? 0);
});

test("a guest finds the order with the number and the email", async ({ page }) => {
  await open(page, { order: null });
  await page.getByRole("textbox", { name: "Order number" }).fill("5288");
  const email = page.getByRole("textbox", { name: "Email" });
  await email.fill("ida@example.com");
  await email.press("Enter");
  await expect(step(page, "What goes back")).toBeVisible();
  await expect(page.getByText(/^Order 5288/)).toBeFocused();
});

test("nothing runs out at 320 px with text of twice the size", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await page.getByRole("checkbox", { name: /Rain coat/ }).click();
  const wide = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
  expect(await wide()).toBeLessThanOrEqual(0);
  await next(page);
  expect(await wide()).toBeLessThanOrEqual(0);
});

test("the title is whole and Continue stays in its column at 280 px with large text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 280, height: 700 });
  await open(page);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  expect(await brokenWords(page.getByRole("heading", { level: 1 }))).toEqual([]);
  const button = await page.getByRole("button", { name: "Continue" }).boundingBox();
  const column = await page.locator("[data-slot=returns-picker]").boundingBox();
  if (!button || !column) throw new Error("Both are on the page.");
  expect(button.x + button.width).toBeLessThanOrEqual(column.x + column.width + 0.5);
});
