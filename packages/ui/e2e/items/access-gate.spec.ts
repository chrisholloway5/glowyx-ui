import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./access-gate.fixture.js";

const open = fixture("../items/access-gate.fixture");

test("sends nothing by Enter or a press through a greyed submit button", async ({ page }) => {
  await open(page);
  await page.getByRole("textbox").press("Enter");
  const save = page.getByRole("button", { name: "Save" });
  await save.press("Enter");
  await save.press("Space");
  await save.click({ force: true });
  await expect(page.locator("output")).toHaveText("0");
});

test("shows the reason to whoever comes to it with the keyboard", async ({ page }) => {
  await open(page);
  await page.getByRole("textbox").focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Save" })).toBeFocused();
  await expect(page.locator("[data-slot=tooltip-content]")).toHaveText("Only owners can do this");
});
