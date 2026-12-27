import { expect, test } from "@playwright/test";
import { openPiece } from "../pieces/page.js";
import { fixture } from "../support.js";

const inForm = fixture("../items/recovery-phrase-field.fixture");

const show = { id: "recovery-phrase-field", show: "recovery-phrase-field-checked" };

test("typed words go on, the list lies over the page and the whole is checked", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await openPiece(page, show);
  const field = (at: number) => page.getByLabel(`Word ${at} of 12`, { exact: true });
  await expect(field(1)).toHaveAttribute("type", "password");
  await field(1).focus();
  await expect(field(1)).toHaveAttribute("type", "text");
  await page.keyboard.type("app");
  const below = async () => (await field(2).boundingBox())?.y;
  const before = await below();
  await expect(page.getByRole("option", { name: "apple" })).toBeVisible();
  expect(await below()).toBe(before);
  await page.getByRole("option", { name: "apple" }).click();
  await expect(field(2)).toBeFocused();
  for (const word of ["bread", "cabin", "candle", "desk", "echo", "frost", "garden"]) {
    await page.keyboard.type(`${word} `);
  }
  for (const word of ["harbor", "ivory", "jacket", "arm"]) await page.keyboard.type(`${word}\n`);
  await expect(page.getByText("The phrase is right", { exact: true }).first()).toBeVisible();
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(over).toBeLessThanOrEqual(0);
});

test("Backspace in an empty field goes back", async ({ page }) => {
  await openPiece(page, show);
  const field = (at: number) => page.getByLabel(`Word ${at} of 12`, { exact: true });
  await field(2).focus();
  await page.keyboard.press("Backspace");
  await expect(field(1)).toBeFocused();
});

test("stays usable inside a Form and a Field", { tag: "@engines" }, async ({ page }) => {
  await inForm(page);
  for (const [at, word] of ["apple", "bread", "cabin"].entries()) {
    await page.getByLabel(`Word ${at + 1} of 3`, { exact: true }).fill(word);
  }
  await expect(page.getByLabel("Word 2 of 3", { exact: true })).toHaveValue("bread");
});
