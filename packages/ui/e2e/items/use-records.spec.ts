import { expect, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("use-records");

test("the focus, the caret and the place stay when the server's id comes", async ({ page }) => {
  await open(page, "Adding");
  await page.getByRole("button", { name: "Add" }).click();
  const field = page.getByRole("textbox").first();
  await expect(field).toHaveAccessibleName("new");
  await field.fill("Hal");
  await field.press("ArrowLeft");
  await expect(field).toHaveAccessibleName("R-2");
  await expect(field).toBeFocused();
  await page.keyboard.type("l");
  await expect(field).toHaveValue("Hall");
});
