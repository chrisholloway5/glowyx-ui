import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/chart-options.fixture");
const width = (page: Page, px: number) =>
  page.evaluate((detail) => dispatchEvent(new CustomEvent("width", { detail })), px);

test("folds what has no room, without a sideways scroll, and hands the focus on", async ({
  page,
}) => {
  await open(page);
  await expect(page.getByRole("button", { name: /^Options/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Narrow" }).click();
  await page.getByRole("switch", { name: "Compare with last year" }).focus();
  const more = page.getByRole("button", { name: "Options" });
  await expect(more).toBeVisible();
  await expect(more).toBeFocused();
  await expect(page.getByRole("switch")).toHaveCount(0);
  await more.press("Enter");
  const popup = page.getByRole("dialog", { name: "Options of Sales" });
  await popup.getByRole("switch", { name: "Compare with last year" }).press("Space");
  await expect(popup.getByRole("switch")).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Options, 1 changed" })).toBeFocused();
});

test("gives the focus back when the popup closes, however it closes", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Narrow" }).click();
  const more = page.getByRole("button", { name: "Options" });
  const popup = page.getByRole("dialog", { name: "Options of Sales" });
  await more.click();
  await popup.getByText("Compare with last year").click();
  await expect(popup.getByRole("switch")).toBeChecked();
  await page.mouse.click(300, 500);
  await expect(popup).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Options, 1 changed" })).toBeFocused();
  // There is room again, and the button and its popup go.
  await page.getByRole("button", { name: "Options, 1 changed" }).press("Enter");
  await popup.getByRole("switch").focus();
  await width(page, 600);
  await expect(popup).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Options of Sales" })).toBeFocused();
});

test("keeps the focus in the popup when only one option goes back to the row", async ({ page }) => {
  await open(page);
  await width(page, 90);
  const more = page.getByRole("button", { name: "Options" });
  await more.press("Enter");
  const popup = page.getByRole("dialog", { name: "Options of Sales" });
  const period = popup.getByRole("combobox", { name: "Period" });
  const name = await popup.getByText("Period", { exact: true }).boundingBox();
  const list = await period.boundingBox();
  // The name stands beside its list, not above it.
  expect(
    Math.abs((name?.y ?? 0) + (name?.height ?? 0) / 2 - ((list?.y ?? 0) + (list?.height ?? 0) / 2)),
  ).toBeLessThan(4);
  await period.focus();
  await width(page, 360);
  await expect(period).toHaveCount(0);
  await expect(popup).toBeFocused();
});
