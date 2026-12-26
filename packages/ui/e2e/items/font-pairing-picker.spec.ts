import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, type Route, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("font-pairing-picker");
test.use({ viewport: { width: 800, height: 600 } });
const engines = { tag: "@engines" };
const body = readFileSync(
  join(import.meta.dirname, "../../../../apps/docs/src/fonts/archivo.woff2"),
);
const answer = (route: Route) => route.fulfill({ contentType: "font/woff2", body });

async function hold(page: Page) {
  const held = new Map<string, Route>();
  await page.route("**/fonts/**", (route) => {
    held.set(route.request().url().split("/").at(-1) as string, route);
  });
  return held;
}

test("a card asks for its fonts only when it is near", engines, async ({ page }) => {
  const held = await hold(page);
  await open(page, "Far");
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done))));
  expect(held.size).toBe(0);
  await page.getByRole("radio").scrollIntoViewIfNeeded();
  await expect
    .poll(() => [...held.keys()].sort())
    .toEqual(["Harbour-600.woff2", "Quay-400.woff2", "Quay-600.woff2"]);
});

test("a card changes once with all its fonts, and keeps its height", engines, async ({ page }) => {
  const held = await hold(page);
  await open(page, "Two");
  await expect.poll(() => held.size).toBe(3);
  const sheet = page.locator("[data-slot=font-pairing-preview]").first();
  const card = page.locator("[data-slot=choice-card]").first();
  const title = sheet.locator("[data-slot=font-pairing-preview-title]");
  const familyOf = () => title.evaluate((el) => getComputedStyle(el).fontFamily);
  const height = (await card.boundingBox())?.height;
  const before = await familyOf();
  await answer(held.get("Harbour-600.woff2") as Route);
  await expect
    .poll(() => page.evaluate(() => [...document.fonts].map(({ family }) => family)))
    .toHaveLength(1);
  expect(await familyOf()).toBe(before);
  await answer(held.get("Quay-400.woff2") as Route);
  await answer(held.get("Quay-600.woff2") as Route);
  await expect(sheet).toHaveAttribute("data-status", "ready");
  expect(await familyOf()).toContain("Harbour");
  expect((await card.boundingBox())?.height).toBe(height);
  // Its lines have the room between them that a small page has by itself.
  const [upper, lower] = [
    await title.boundingBox(),
    await sheet.locator("[data-slot=font-pairing-preview-text]").boundingBox(),
  ];
  expect((lower?.y ?? 0) - (upper?.y ?? 0) - (upper?.height ?? 0)).toBeCloseTo(8, 0);
});

test("a press anywhere on the card chooses it, and the arrows go on", engines, async ({ page }) => {
  await page.route("**/fonts/**", answer);
  await open(page, "Two");
  const plain = page.getByRole("radio", { name: "Plain" });
  await page.locator("[data-slot=font-pairing-preview]").nth(1).click();
  await expect(plain).toBeChecked();
  await plain.focus();
  await page.keyboard.press("ArrowUp");
  await expect(page.getByRole("radio", { name: "Letter" })).toBeChecked();
});
