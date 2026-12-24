import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-fullscreen.fixture");

const says = (page: Page) => expect(page.getByRole("status"));
const isFull = (page: Page) => page.evaluate(() => document.fullscreenElement !== null);

test("goes over the screen and back, also when the browser ends it", async ({ page }) => {
  await open(page);
  const button = page.getByRole("button", { name: "Full screen" });
  await button.click();
  await says(page).toHaveText("over the screen");
  await expect(button).toBeFocused();
  await button.click();
  await says(page).toHaveText("in the page");
  await button.click();
  await says(page).toHaveText("over the screen");
  // What Escape does: the browser leaves without asking the page.
  await page.evaluate(() => document.exitFullscreen());
  await says(page).toHaveText("in the page");
});

test("a list inside can be used, and closing it all leaves the screen", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Full screen" }).click();
  await says(page).toHaveText("over the screen");
  await page.getByRole("combobox").click();
  await page.getByRole("option", { name: "2" }).click();
  await expect(page.getByRole("combobox")).toHaveText("2");
  expect(await isFull(page)).toBe(true);
  await page.getByRole("button", { name: "Close the player" }).click();
  await expect(page.getByText("Closed")).toBeVisible();
  await expect.poll(() => isFull(page)).toBe(false);
});
