import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/address-check.fixture");

test("with the keyboard: from the question to a choice, and into the form", async ({ page }) => {
  await openPage(page);
  await page.getByRole("button", { name: "Continue" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Which address is right?" })).toBeFocused();

  // The form waits for a choice.
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.locator("output")).toBeEmpty();

  await page.getByRole("radio", { name: /You typed/ }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: /The post knows/ })).toBeChecked();
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.locator("output")).toHaveText("0");
});

test("the addresses stand beside each other, and below each other on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 700 });
  await openPage(page);
  await page.getByRole("button", { name: "Continue" }).click();
  const cards = page.locator("[data-slot=choice-card]");
  await expect(cards).toHaveCount(2);
  const places = () =>
    cards.evaluateAll((all) => all.map((card) => card.getBoundingClientRect().toJSON()));
  const [left, right] = await places();
  expect(left.top).toBe(right.top);
  expect(left.height).toBe(right.height);
  await page.setViewportSize({ width: 320, height: 700 });
  await expect.poll(async () => (await places())[1].left).toBe(left.left);
  const [above, below] = await places();
  expect(below.top).toBeGreaterThan(above.bottom);
});
