import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./access-list-add.fixture.js";

const open = fixture("../items/access-list-add.fixture");

test("adds from the keyboard on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: "Add" }).press("Enter");
  await expect(page.getByRole("alert")).toHaveText("Choose somebody first");
  // A picker inside a Field.
  await page.getByRole("combobox", { name: "People to add" }).click();
  await page.getByRole("option", { name: "Ana" }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Add" }).press("Enter");
  await expect(page.getByText("1 added")).toBeAttached();
});
