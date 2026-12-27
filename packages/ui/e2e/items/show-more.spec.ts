import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./show-more.fixture.js";

const open = fixture("../items/show-more.fixture");
const everywhere = { tag: "@engines" };

const contentOf = (piece: Locator) => piece.locator("[data-slot=show-more-content]");
const heightOf = (piece: Locator) =>
  contentOf(piece).evaluate((content) => Math.round(content.getBoundingClientRect().height));

test("folds after the lines it was given, and opens", everywhere, async ({ page }) => {
  await open(page);
  const long = page.getByTestId("long");
  const button = long.getByRole("button", { name: "Show more about the mill" });
  await expect(button).toHaveAttribute("aria-expanded", "false");
  // Four lines, and 4 px of room for a focus ring.
  expect(await heightOf(long)).toBe(100);
  await button.click();
  await expect(long.getByRole("button", { name: "Show less about the mill" })).toBeVisible();
  await expect.poll(() => heightOf(long)).toBeGreaterThan(400);
});

test("counts lines over several paragraphs", everywhere, async ({ page }) => {
  await open(page);
  const paragraphs = page.getByTestId("paragraphs");
  // Two lines, the space between, and one line of the next.
  const height = 3 * 24 + 12 + 4;
  // Firefox shows the space under the paragraph that it cuts off, too.
  expect([height, height + 12]).toContain(await heightOf(paragraphs));
});

test("has a button only while something is hidden", async ({ page }) => {
  await open(page);
  const short = page.getByTestId("short");
  await expect(short.getByRole("button")).toHaveCount(0);
  const frame = page.getByTestId("frame");
  await frame.evaluate((frame) => {
    frame.style.width = "150px";
  });
  await expect(short.getByRole("button", { name: "Show more" })).toBeVisible();
  await frame.evaluate((frame) => {
    frame.style.width = "1000px";
  });
  await expect(short.getByRole("button")).toHaveCount(0);
});

test("keeps the button where it is on screen when it folds", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 400 });
  await open(page);
  const long = page.getByTestId("long");
  const button = long.getByRole("button");
  await button.click();
  await expect.poll(() => heightOf(long)).toBeGreaterThan(400);
  await button.scrollIntoViewIfNeeded();
  const top = () => button.evaluate((button) => Math.round(button.getBoundingClientRect().top));
  const before = await top();
  await button.click();
  expect(await heightOf(long)).toBe(100);
  expect(Math.abs((await top()) - before)).toBeLessThanOrEqual(1);
  await expect(button).toBeInViewport();
});

test("leaves hidden links out of the way of Tab", async ({ page }) => {
  await open(page);
  const links = page.getByTestId("links");
  await links.getByRole("link", { name: "Way number 0." }).focus();
  for (let press = 0; press < 20; press += 1) {
    await page.keyboard.press("Tab");
    if (await links.getByRole("button").evaluate((button) => button === document.activeElement))
      break;
  }
  await expect(links.getByRole("button")).toBeFocused();
  expect(await page.evaluate(() => window.reasons)).toEqual([]);
  // Safari scrolls by a pixel for the last link in sight, which is taken back with the next frame.
  await expect.poll(() => contentOf(links).evaluate((content) => content.scrollTop)).toBe(0);
  await page.keyboard.press("Enter");
  await expect(links.getByRole("button", { name: "Show less" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(links.getByRole("link", { name: "Way number 19." })).toBeFocused();
});

test("opens for a link to a place in it", everywhere, async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    location.hash = "#place-17";
  });
  await expect.poll(() => page.evaluate(() => window.reasons)).toEqual(["scroll"]);
  await expect(page.locator("#place-17")).toBeInViewport();
});

test("opens when something hidden takes the focus", everywhere, async ({ page }) => {
  await open(page);
  await page.locator("#way-15").evaluate((link) => link.focus());
  await expect(page.getByTestId("links").getByRole("button", { name: "Show less" })).toBeVisible();
  expect(await page.evaluate(() => window.reasons)).toEqual(["focus"]);
  await expect(page.locator("#way-15")).toBeInViewport();
});

test("is folded before any script has run", async ({ page }) => {
  await open(page);
  const height = await page.evaluate(() => {
    const frame = document.createElement("div");
    frame.style.cssText = "width:400px;font-size:16px;line-height:24px";
    frame.innerHTML = window.fromServer;
    document.body.append(frame);
    return frame.querySelector("[data-slot=show-more-content]")?.getBoundingClientRect().height;
  });
  expect(height).toBe(100);
});

test("shows everything on paper", async ({ page }) => {
  await open(page);
  await page.emulateMedia({ media: "print" });
  const long = page.getByTestId("long");
  expect(await heightOf(long)).toBeGreaterThan(400);
  await expect(long.getByRole("button")).toBeHidden();
});
