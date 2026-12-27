import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("scope-picker");

test.use({ viewport: { width: 320, height: 640 } });

test("is chosen with the keyboard in its popover, which fits a phone", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Field");
  const trigger = page.getByRole("button", { name: /No unit chosen/ });
  await trigger.press("Enter");
  await page.getByRole("button", { name: "Show the units below Sales" }).press("Enter");
  await page.getByRole("checkbox", { name: /research unit/ }).press("Space");
  await expect(page.getByRole("checkbox", { name: /research unit/ })).toBeChecked();
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(wide).toBeLessThanOrEqual(0);
  await page.getByRole("checkbox", { name: "Sales" }).press("Shift+F10");
  await expect(page.getByRole("menuitem", { name: "Only this one" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-slot=popover-trigger]")).toBeFocused();
});

test("says at its field that a unit is missing", { tag: "@engines" }, async ({ page }) => {
  await open(page, "InForm");
  await page.getByText("Who sees it").click();
  const trigger = page.getByRole("group", { name: "Who sees it" }).getByRole("button");
  await expect(trigger).toBeFocused();
  await page.getByRole("button", { name: "Save" }).press("Enter");
  await expect(trigger).toBeFocused();
  await expect(page.getByText("Choose a unit")).toBeVisible();
  await trigger.press("Enter");
  await page.getByRole("checkbox", { name: "Sales" }).press("Space");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Save" }).press("Enter");
  await expect(page.getByTestId("sent")).toHaveText(
    '{"include":[{"id":"sales","below":true}],"except":[]}',
  );
});
