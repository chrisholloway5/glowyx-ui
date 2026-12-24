import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/image-placeholder.fixture");

const size = (part: Locator) =>
  part.evaluate((el) => {
    const { width, height } = el.getBoundingClientRect();
    return [Math.round(width), Math.round(height)];
  });
const drawing = (page: Page, name: string) => page.getByTestId(name).locator("svg");
const caption = (page: Page, name: string) =>
  page.getByTestId(name).locator("[data-slot=image-placeholder-caption]");

test("keeps its ratio with nothing in it, and fills a parent without one", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  expect(await size(page.getByTestId("ratio"))).toEqual([200, 113]);
  expect(await size(page.getByTestId("fills"))).toEqual([160, 90]);
  // A height of the caller's own wins, and the drawing stays inside it.
  expect(await size(page.getByTestId("high"))).toEqual([100, 30]);
  expect((await size(drawing(page, "high")))[1]).toBeLessThanOrEqual(30);
});

test("gives up the caption first, then the drawing", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await expect(caption(page, "long")).toBeVisible();
  expect((await size(caption(page, "long")))[1]).toBeLessThanOrEqual(40);
  await expect(caption(page, "small")).toBeHidden();
  await expect(drawing(page, "small")).toBeVisible();
  expect((await size(drawing(page, "small")))[0]).toBeLessThanOrEqual(24);
  await expect(drawing(page, "tiny")).toBeHidden();
  expect(await size(page.getByTestId("tiny"))).toEqual([16, 16]);
});

test("grows for a button instead of cutting it", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const box = await page.getByTestId("control").boundingBox();
  const button = await page.getByRole("button").boundingBox();
  if (!box || !button) throw new Error("Not drawn");
  expect(button.y).toBeGreaterThanOrEqual(box.y);
  expect(button.y + button.height).toBeLessThanOrEqual(box.y + box.height);
});
