import { expect, test } from "@playwright/test";
import { computedColor, fixture } from "../support.js";

const open = fixture("../items/date-presets.fixture");

test.use({ viewport: { width: 360, height: 640 } });

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-24T12:00:00Z") });
  await open(page);
});

test("the marked chip of a row that scrolls is in view, and the page stays", async ({ page }) => {
  const group = page.getByRole("radiogroup", { name: "Chips" });
  const last = group.getByRole("radio", { name: "Year to date" });
  await expect(last).toBeChecked();
  await expect(last).toBeInViewport({ ratio: 0.99 });
  // In one row, which is as wide as the page at most.
  expect((await group.boundingBox())?.height).toBeLessThan(40);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  // From the last one the arrow leads to the first.
  await last.focus();
  await page.keyboard.press("ArrowRight");
  await expect(group.getByRole("radio", { name: "Today" })).toBeChecked();
  await expect(group.getByRole("radio", { name: "Today" })).toBeInViewport({ ratio: 0.99 });
});

test("long labels wrap in a narrow list", async ({ page }) => {
  const group = page.getByRole("radiogroup", { name: "Narrow" });
  for (const row of await group.getByRole("radio").all()) {
    const [inside, width] = await row.evaluate((node) => [node.scrollWidth, node.clientWidth]);
    expect(inside).toBeLessThanOrEqual(width ?? 0);
    expect((await row.boundingBox())?.height).toBeGreaterThan(32);
  }
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });

  test("the marked row can be read, also under the pointer", async ({ page }) => {
    const row = page.getByRole("radiogroup", { name: "Narrow" }).getByRole("radio").first();
    await row.click();
    await expect(row).toBeChecked();
    await expect(row).toHaveCSS("color", await computedColor(page, "HighlightText"));
    await expect(row).toHaveCSS("background-color", await computedColor(page, "Highlight"));
  });
});

test("its rows stay together beside something higher", async ({ page }) => {
  const rows = page.getByRole("radiogroup", { name: "Beside something higher" }).getByRole("radio");
  for (const height of await rows.evaluateAll((all) => all.map((row) => row.clientHeight))) {
    expect(height).toBeLessThan(50);
  }
});
