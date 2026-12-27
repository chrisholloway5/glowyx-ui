import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./access-list-link.fixture.js";

const open = fixture("../items/access-list-link.fixture");

test("shows the address once the link gives something", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await page.getByRole("combobox", { name: "Anyone with the link" }).press("Enter");
  await page.getByRole("option", { name: "Can view" }).press("Enter");
  await expect(page.getByRole("textbox")).toHaveValue(/example\.com/);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
});
