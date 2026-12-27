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

test("the focus goes to whoever is added, and stays where a change is refused", async ({
  page,
}) => {
  await render(page);
  await page.getByRole("button", { name: "Add somebody who pays" }).press("Enter");
  await expect(page.locator("[data-part=name]", { hasText: "Noor Aziz" })).toBeFocused();
  const stance = page.getByRole("combobox", { name: "Stance of Noor Aziz" });
  await stance.focus();
  await stance.selectOption("against");
  await expect(page.locator("[data-slot=buying-group-refused]")).toHaveText(
    "Noor Aziz: Somebody else has it open.",
  );
  await expect(stance).toHaveValue("unknown");
  await expect(stance).toBeFocused();
});
