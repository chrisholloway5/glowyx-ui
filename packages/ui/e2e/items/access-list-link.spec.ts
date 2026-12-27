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

test("switches the password on by a press on its words, once, and closes again", async ({
  page,
}) => {
  await open(page, { dir: "rtl" });
  const right = page.getByRole("combobox", { name: "Anyone with the link" });
  await right.press("Enter");
  await page.getByRole("option", { name: "Can view" }).press("Enter");
  const password = page.getByRole("switch", { name: "Ask for a password" });
  await page.getByText("Ask for a password").click();
  await expect(password).toBeChecked();
  await page.getByText("Ask for a password").click();
  await expect(password).not.toBeChecked();
  await right.press("Enter");
  await page.getByRole("option", { name: "Gets nothing" }).press("Enter");
  await expect(password).toHaveCount(0);
  await expect(right).toBeFocused();
});
