import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/popover-layout.fixture");

const trigger = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
};

async function show(page: Page, name: string) {
  await trigger(page, name).click();
  const popup = page.getByRole("dialog");
  await expect(popup).toBeVisible();
  // At rest, or it would be measured while it still grows.
  await expect.poll(() => popup.evaluate((el) => el.getAnimations().length)).toBe(0);
  return popup;
}

const middle = ({ x, y, width, height }: { x: number; y: number; width: number; height: number }) =>
  [x + width / 2, y + height / 2] as const;

test.use({ viewport: { width: 900, height: 600 } });

test("the footer and the close button stay while forty rows scroll", async ({ page }) => {
  await open(page);
  const popup = await show(page, "Long");
  const body = popup.getByRole("region", { name: "Long" });
  const apply = popup.getByRole("button", { name: "Apply" });
  await expect(apply).toBeInViewport({ ratio: 1 });
  await expect(body).toHaveAttribute("data-more-below", "");
  expect(await popup.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0);
  await body.focus();
  await page.keyboard.press("End");
  await expect(body.getByText("Row 40")).toBeInViewport({ ratio: 1 });
  await expect(body).toHaveAttribute("data-more-above", "");
  await expect(body).not.toHaveAttribute("data-more-below");
  await expect(apply).toBeInViewport({ ratio: 1 });
  await expect(popup.getByRole("button", { name: "Close" })).toBeInViewport({ ratio: 1 });
});

test("on a very low screen all of it scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 300 });
  await open(page);
  const popup = await show(page, "Long");
  expect(await popup.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeGreaterThan(300);
});

test("the arrow points at the trigger after a flip and a shift", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const popup = await show(page, "Corner");
  const arrow = await box(page.locator("[data-slot=popover-arrow]"));
  const from = await box(trigger(page, "Corner"));
  const at = await box(popup);
  // Below instead of above, and along to the right.
  expect(at.y).toBeGreaterThan(from.y + from.height);
  expect(at.x).toBeGreaterThanOrEqual(5);
  expect(middle(arrow)[0]).toBeCloseTo(middle(from)[0], -0.5);
  // Between the two, touching the popover, and 4px clear of the trigger.
  expect(arrow.y + arrow.height).toBeCloseTo(at.y, 0);
  expect(arrow.y - from.y - from.height).toBeCloseTo(4, 0);
});

test("an arrow keeps clear of the round corners at a small trigger's end", async ({ page }) => {
  await open(page);
  const popup = await show(page, "Start");
  const arrow = await box(page.locator("[data-slot=popover-arrow]"));
  expect(arrow.x - (await box(popup)).x).toBeGreaterThanOrEqual(15);
  expect(middle(arrow)[0]).toBeCloseTo(middle(await box(trigger(page, "Start")))[0], -0.5);
});

test("the arrow stands on the other side in right-to-left text", async ({ page }) => {
  await open(page);
  const popup = await box(await show(page, "Side"));
  const arrow = await box(page.locator("[data-slot=popover-arrow]"));
  const from = await box(trigger(page, "Side"));
  // The end of the line is on the left there.
  expect(popup.x + popup.width).toBeLessThan(from.x);
  expect(arrow.x).toBeCloseTo(popup.x + popup.width, 0);
  expect(arrow.width).toBeCloseTo(6, 0);
  expect(middle(arrow)[1]).toBeCloseTo(middle(from)[1], -0.5);
});

test("the size trigger follows the trigger, down to 12rem", async ({ page }) => {
  await open(page);
  const popup = await show(page, "Grows");
  const width = async () => Math.round((await box(popup)).width);
  expect(await width()).toBe(240);
  await popup.getByRole("button", { name: "Change" }).click();
  await expect.poll(width).toBe(330);
  await popup.getByRole("button", { name: "Change" }).click();
  await expect.poll(width).toBe(192);
});

test("the arrow goes when its trigger is scrolled out of sight", async ({ page }) => {
  await open(page);
  await show(page, "Start");
  const arrow = page.locator("[data-slot=popover-arrow]");
  await expect(arrow).toHaveCSS("opacity", "1");
  await page.evaluate(() => window.scrollTo(0, 400));
  await expect(arrow).toHaveCSS("opacity", "0");
});

test.describe("by touch", () => {
  test.use({ hasTouch: true });

  test("the focus starts on the popover", async ({ page }) => {
    await open(page);
    await trigger(page, "Long").tap();
    await expect(page.getByRole("dialog")).toBeFocused();
  });
});
