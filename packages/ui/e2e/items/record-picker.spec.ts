import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("record-picker");
const everywhere = { tag: "@engines" };

const field = (page: Page) => page.getByRole("combobox", { name: "Customers" });
const option = (page: Page, name: RegExp) => page.getByRole("option", { name });
const chips = (page: Page) => page.locator("[data-slot=multi-select-chip]");

async function start(page: Page) {
  await open(page, "Several");
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  await field(page).click();
}

test("creates with the keys, and follows the link of a chip", everywhere, async ({ page }) => {
  await start(page);
  await page.keyboard.type("Dune");
  await expect(option(page, /Create/)).toBeVisible();
  await page.keyboard.press("End");
  for (let step = 0; step < 3; step++) await page.keyboard.press("ArrowDown");
  await option(page, /Create/).click();
  await expect(chips(page)).toHaveCount(1);
  await expect(field(page)).toBeFocused();
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Dune" }).click();
  await expect(page).toHaveURL(/#cDune$/);
});

test("puts the facts below the title on a screen of 320 px", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await start(page);
  const row = option(page, /Aster/);
  const title = await row.locator("[data-slot=record-picker-title]").boundingBox();
  const fact = await row.locator("[data-slot=record-picker-field]").boundingBox();
  if (!title || !fact) throw new Error("not drawn");
  expect(fact.y).toBeGreaterThanOrEqual(title.y + title.height - 1);
  await row.click();
  await page.keyboard.press("Escape");
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(over).toBeLessThanOrEqual(0);
});
