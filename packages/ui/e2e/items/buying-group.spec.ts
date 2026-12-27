import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const render = fixture("../items/buying-group.fixture");

test("at 320px nothing sticks out, and the focus moves with the person", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await render(page);
  const piece = page.locator("[data-slot=buying-group]");
  await expect(piece).toBeVisible();
  expect(await piece.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
  const part = page.getByRole("combobox", { name: /^Part of/ });
  await part.focus();
  await part.selectOption("pays");
  await expect(page.getByRole("list", { name: "Pays" })).toContainText("Anastasia");
  await expect(part).toBeFocused();
});
