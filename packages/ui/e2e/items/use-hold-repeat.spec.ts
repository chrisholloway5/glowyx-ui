import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-hold-repeat.fixture");

const count = async (page: Page) => Number(await page.getByRole("status").textContent());

test("a hold runs on, and its click isn't one more", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  // The field loses the focus to the button in the middle of the press.
  await page.getByLabel("Name").focus();
  await page.getByRole("button").hover();
  await page.mouse.down();
  await expect.poll(() => count(page)).toBeGreaterThan(4);
  // Nothing comes between letting go and the number that is read.
  await page.mouse.up();
  const held = await count(page);
  await page.waitForTimeout(150);
  expect(await count(page)).toBe(held);
  await page.getByRole("button").click();
  expect(await count(page)).toBe(held + 1);
  // Safari gives a pressed button no focus.
  await page.getByRole("button").press("Enter");
  expect(await count(page)).toBe(held + 2);
});

test("the pointer that leaves ends it", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await page.getByRole("button").hover();
  await page.mouse.down();
  await expect.poll(() => count(page)).toBeGreaterThan(1);
  await page.getByText("Elsewhere").hover();
  const left = await count(page);
  await page.waitForTimeout(150);
  expect(await count(page)).toBe(left);
  await page.mouse.up();
  expect(await count(page)).toBe(left);
});
