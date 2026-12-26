import { expect, type Page, test } from "@playwright/test";
import { gapsIn, itemPage } from "./page.js";

const { open } = itemPage("help-panel");

const link = (page: Page) => page.getByRole("button", { name: "Help: Tax number" });
const title = (page: Page, name: string) => page.getByRole("heading", { name, exact: true });

test("stands beside a wide page, which gives it the room", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 700 });
  await open(page, "Page");
  const main = page.getByRole("main");
  const before = await main.boundingBox();
  await link(page).click();
  const panel = page.getByRole("complementary", { name: "Tax number" });
  await expect(title(page, "Tax number")).toBeFocused();
  expect((await panel.boundingBox())?.width).toBe(384);
  expect((await main.boundingBox())?.width).toBe((before?.width ?? 0) - 384);
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(link(page)).toBeFocused();
});

test("goes back to where the topic was being read", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 700 });
  await open(page, "Page");
  await link(page).click();
  const body = page.locator("[data-slot=help-panel-body]");
  await page.getByRole("button", { name: "About VAT" }).scrollIntoViewIfNeeded();
  const read = await body.evaluate((element) => element.scrollTop);
  expect(read).toBeGreaterThan(100);
  await page.getByRole("button", { name: "About VAT" }).click();
  await expect(title(page, "VAT")).toBeFocused();
  expect(await body.evaluate((element) => element.scrollTop)).toBe(0);
  await page.getByRole("button", { name: "Back" }).click();
  await expect(title(page, "Tax number")).toBeFocused();
  expect(await body.evaluate((element) => element.scrollTop)).toBe(read);
});

test("is a drawer on a narrower page, which stays in use", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 700 });
  await open(page, "Page");
  await link(page).click();
  const panel = page.getByRole("dialog", { name: "Tax number" });
  await expect(title(page, "Tax number")).toBeFocused();
  const number = page.getByRole("textbox", { name: "Number" });
  await number.click({ position: { x: 20, y: 10 } });
  await page.keyboard.type("123");
  await expect(number).toHaveValue("123");
  await expect(panel).toBeVisible();
  await page.getByRole("button", { name: "Close help" }).click();
  await expect(panel).toHaveCount(0);
  // Somebody was typing in the page, and has pressed the cross since.
  await expect(link(page)).toHaveAttribute("aria-expanded", "false");
});

test("is a sheet of two thirds on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 750 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Page");
  await link(page).click();
  const panel = page.getByRole("dialog", { name: "Tax number" });
  await expect(title(page, "Tax number")).toBeFocused();
  await expect.poll(async () => Math.round(750 - ((await panel.boundingBox())?.y ?? 0))).toBe(500);
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(link(page)).toBeFocused();
});

test("leaves somebody typing when the drawer opens by itself", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 700 });
  await open(page, "ByItself");
  const search = page.getByRole("textbox", { name: "Search" });
  await search.pressSequentially("tax", { delay: 100 });
  await expect(page.getByRole("dialog", { name: "VAT" })).toBeVisible();
  await search.press("Shift");
  await expect(search).toBeFocused();
  await expect(search).toHaveValue("tax");
});

test("keeps the focus and the place when the window gets narrower", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 700 });
  await open(page, "Page");
  await link(page).click();
  const body = page.locator("[data-slot=help-panel-body]");
  await body.evaluate((element) => element.scrollTo(0, 200));
  await page.setViewportSize({ width: 900, height: 700 });
  await expect(page.getByRole("dialog", { name: "Tax number" })).toBeVisible();
  await expect(title(page, "Tax number")).toBeFocused();
  expect(await body.evaluate((element) => element.scrollTop)).toBe(200);
});

test("its text has its gaps, whatever reset the page has", async ({ page }) => {
  for (const host of ["none", "reset"] as const) {
    await open(page, "Text", { host });
    expect(await gapsIn(page.locator("[data-slot=help-panel-text]")), host).toEqual([
      "p 0px 0px",
      "h3 20px 0px",
      "p 4px 0px",
      "ul 12px 20px",
      "li 0px 0px",
      "li 4px 0px",
    ]);
  }
});
