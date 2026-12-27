import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-steady-value.fixture");

test("runs an effect once while the content stays", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Draw" }).click();
  await expect(page.getByTestId("draws")).toHaveText("3");
  await expect(page.getByTestId("runs")).toHaveText("1");
});
