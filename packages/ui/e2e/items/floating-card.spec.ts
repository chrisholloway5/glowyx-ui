import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/floating-card.fixture");

/** Once it has stopped moving. */
async function box(locator: Locator) {
  await locator.evaluate((el) =>
    Promise.all(el.getAnimations().map(({ finished }) => finished.catch(() => {}))),
  );
  const found = await locator.boundingBox();
  if (!found) throw new Error("It has no box");
  return { ...found, right: found.x + found.width, bottom: found.y + found.height };
}

const card = (page: Page) => page.getByRole("region", { name: "Routes are on the map" });

test("stands on a bar at the bottom, 16px from both, and gives its room back", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await open(page);
  const at = await box(card(page));
  expect(at.bottom).toBe(700 - 56 - 16);
  const width = await page.evaluate(() => document.documentElement.clientWidth);
  expect(at.right).toBe(width - 16);
  expect(at.width).toBe(352);

  const inset = () =>
    page.evaluate(() => document.documentElement.style.getPropertyValue("--glowyx-inset-bottom"));
  expect(Number.parseFloat(await inset())).toBeGreaterThan(56 + at.height);
  await page.getByRole("button", { name: "Dismiss" }).click();
  await expect(card(page)).toHaveCount(0);
  expect(await inset()).toBe("56px");
});

test("a link of the page that gets the focus isn't under it", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page);
  const at = await box(card(page));
  await page.getByRole("textbox").focus();
  for (let i = 0; i < 25; i++) await page.keyboard.press("Tab");
  const link = await box(page.locator(":focus"));
  expect(link.bottom).toBeLessThanOrEqual(at.y);
});

test("takes a third of a phone's screen at most, and nothing sticks out", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page);
  const at = await box(card(page));
  expect(at.height).toBeLessThanOrEqual(568 / 3);
  expect(at.width).toBeGreaterThanOrEqual(290);
  expect((await box(page.getByTestId("media"))).width).toBe(64);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

  await page.setViewportSize({ width: 640, height: 360 });
  await expect(page.getByTestId("media")).toBeHidden();
});

test("the cross lies on the picture and can be pressed there", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await open(page, { dir: "rtl" });
  const at = await box(card(page));
  const cross = await box(page.getByRole("button", { name: "Dismiss" }));
  const media = await box(page.getByTestId("media"));
  expect(at.x).toBeLessThan(100);
  expect(cross.x).toBeLessThan(at.x + 20);
  expect(cross.bottom).toBeLessThan(media.bottom);
  // From edge to edge within the line around the card.
  expect(media.width).toBe(at.width - 2);
});
