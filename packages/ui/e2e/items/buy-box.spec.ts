import { expect, type Page, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("buy-box");

const bar = (page: Page) => page.locator("[data-slot=sticky-buy-bar]");
const inBar = (page: Page) => bar(page).locator("[data-slot=add-to-cart-button-button]");
const inPage = (page: Page) =>
  page.locator("[data-slot=buy-box-action] [data-slot=add-to-cart-button-button]");
const radio = (page: Page, name: string | RegExp) => page.getByRole("radio", { name, exact: true });
/** So far down that the page's own button has gone and the bar has come. */
async function goDown(page: Page) {
  await page.evaluate(() => scrollTo(0, 1500));
  await expect(inBar(page)).toBeInViewport({ ratio: 1 });
}

test("the bar leads to the missing size, and then adds what the page shows", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Coat");
  await radio(page, "Clay").click();
  await goDown(page);
  await inBar(page).click();
  await expect(radio(page, "S")).toBeFocused();
  await expect(radio(page, "S")).toBeInViewport();
  await expect(page.locator("[data-slot=field-error]")).toHaveText("Choose a size");
  await radio(page, "M").click();
  await goDown(page);
  await expect(bar(page)).toContainText("Clay, M");
  await expect(bar(page)).toContainText("€119.00");
  // Twice, as fast as a hand can.
  await inBar(page).dblclick();
  await expect(page.getByTestId("added")).toHaveText("1 Clay-M");
  await expect(inBar(page)).toContainText("Added");
  await expect(page.getByTestId("added")).toHaveText("1 Clay-M");
});

test("nothing moves when another variant brings its price and its stock", async ({ page }) => {
  await open(page, "Coat");
  const top = async () => Math.round((await inPage(page).boundingBox())?.y ?? 0);
  const before = await top();
  for (const [colour, size] of [
    ["Clay", "S"],
    ["Moss", "M"],
    ["Moss", /^L/],
  ] as const) {
    await radio(page, colour).click();
    await radio(page, size).click();
    expect(await top()).toBe(before);
  }
});

test("for what is sold out the bar leads to the email field, and the thanks take the focus", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Coat");
  await radio(page, "Moss").click();
  await radio(page, /^L/).click();
  await goDown(page);
  await inBar(page).click();
  const email = page.getByRole("textbox", { name: "Your email" });
  await expect(email).toBeFocused();
  await expect(email).toBeInViewport();
  await page.keyboard.type("ida@example.com");
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-slot=buy-box-noted]")).toBeFocused();
  await expect(page.locator("[data-slot=buy-box-noted]")).toContainText("ida@example.com");
});

test("very long words stay inside a phone of 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, "Long");
  await inPage(page).click();
  await expect(page.locator("[data-slot=inline-message]")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await goDown(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("by keyboard: Enter leads to the size and to the email field, and presses nothing there", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Coat");
  await radio(page, "Moss").click();
  await inPage(page).press("Enter");
  await expect(radio(page, "S")).toBeFocused();
  await expect(radio(page, "S")).not.toBeChecked();
  await radio(page, /^L/).click();
  await inPage(page).press("Enter");
  await expect(page.getByRole("textbox", { name: "Your email" })).toBeFocused();
  // An empty address isn't sent by the same press.
  await expect(page.locator("[data-slot=field-error]")).toHaveCount(0);
});
