import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const render = fixture("../items/contact-log.fixture");

test("in a Field each field keeps its name, and Ctrl+Enter saves", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await render(page);
  const form = page.getByRole("form", { name: "Log a contact" });
  expect(await form.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
  await expect(page.getByRole("combobox", { name: "With" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Note" })).toBeVisible();
  await page.getByRole("checkbox", { name: "Reached" }).click();
  await expect(page.getByRole("checkbox", { name: "Reached" })).toBeChecked();
  await page.getByRole("textbox", { name: "Note" }).fill("Asked about flour");
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(page.getByRole("textbox", { name: "Note" })).toHaveValue("");
  await expect(page.getByRole("radio", { name: /telephone call/ })).toBeFocused();
});
