import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/month-picker.fixture", "body{margin:0}");

test("the grid stands below the field, and a choice gives the focus back", async ({ page }) => {
  await openPage(page);
  const opener = page.getByRole("button", { name: "Change month, May 2026" });
  await opener.click();
  const popup = page.getByRole("dialog", { name: "Choose a month" });
  await expect(popup).toHaveCSS("opacity", "1");
  await expect(page.getByRole("button", { name: /^May 2026/ })).toBeFocused();
  const field = await page.getByRole("group", { name: "Month", exact: true }).boundingBox();
  const box = await popup.boundingBox();
  expect(Math.abs((box?.x ?? 0) - (field?.x ?? 0))).toBeLessThanOrEqual(1);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(popup).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Change month, August 2026" })).toBeFocused();
});

test("the field is typed in while the grid is open, and the grid follows", async ({ page }) => {
  await openPage(page);
  const month = page.getByRole("spinbutton").first();
  await month.click();
  await page.keyboard.press("Alt+ArrowDown");
  const popup = page.getByRole("dialog", { name: "Choose a month" });
  await expect(popup).toBeVisible();
  await month.click();
  await page.keyboard.type("11");
  await expect(popup.getByRole("button", { name: /November 2026, selected/ })).toBeVisible();
  await expect(popup).toBeVisible();
});

test("Escape gives up half a range first, then closes", async ({ page }) => {
  await openPage(page);
  const trigger = page.getByRole("combobox", { name: "Season" });
  await trigger.click();
  const popup = page.getByRole("dialog", { name: "Choose a month" });
  await popup.getByRole("button", { name: /August 2026/ }).click();
  await popup.getByRole("button", { name: /November 2026/ }).hover();
  await expect(popup.locator("[data-slot=month-grid-cell][data-in-range]")).toHaveCount(2);
  await page.keyboard.press("Escape");
  await expect(popup.getByRole("button", { name: /April 2026, end of range/ })).toBeVisible();
  await expect(popup).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(popup).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(trigger).toContainText("February–April 2026");
});

test("the tiles share the width, and fit on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openPage(page);
  await page.getByRole("button", { name: "Change month, May 2026" }).click();
  const popup = page.getByRole("dialog", { name: "Choose a month" });
  await expect(popup).toHaveCSS("opacity", "1");
  const box = await popup.boundingBox();
  expect(box?.x).toBeGreaterThanOrEqual(0);
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(320);
  const sizes = await popup
    .locator("[data-slot=month-grid-item]")
    .evaluateAll((tiles) => tiles.map((tile) => Math.round(tile.getBoundingClientRect().width)));
  expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
});

test("a value that is too long keeps its start in a page from right to left", async ({ page }) => {
  await openPage(page);
  await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
  const value = page
    .getByRole("combobox", { name: "Season" })
    .locator("[data-slot=month-picker-trigger-value]");
  /** How far the first letter is from the left of the box, and all of it from the right. */
  const gaps = () =>
    value.evaluate((node) => {
      const range = document.createRange();
      range.setStart(node.firstChild as Node, 0);
      range.setEnd(node.firstChild as Node, 1);
      const [first, text] = [range.getBoundingClientRect(), node.getBoundingClientRect()];
      range.selectNodeContents(node);
      return {
        start: first.left - text.left,
        end: text.right - range.getBoundingClientRect().right,
      };
    });
  // With room it stands at the right, as the page reads.
  expect(Math.abs((await gaps()).end)).toBeLessThanOrEqual(1);
  await page.addStyleTag({ content: "[data-slot=field-trigger-frame]{width:130px}" });
  expect(Math.abs((await gaps()).start)).toBeLessThanOrEqual(1);
});
