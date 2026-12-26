import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("feed");

const post = (page: Page, n: number) => page.getByRole("article", { name: `Post ${n}` });
const push = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event("push")));
const anchorOf = (page: Page) =>
  page.evaluate(() => document.documentElement.style.getPropertyValue("overflow-anchor"));
const topOf = async (page: Page, n: number) =>
  Math.round((await post(page, n).boundingBox())?.y ?? -9999);
/** Two frames later, once the browser has moved the page as well if it wanted to. */
const settle = (page: Page) =>
  page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );

test.beforeEach(({ page }) => page.setViewportSize({ width: 600, height: 500 }));

test("what people read stays in its place when posts come in above, again and again", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Pushed");
  await page.evaluate(() => window.scrollTo(0, 900));
  const before = await topOf(page, 26);
  for (const first of [17, 14, 11]) {
    await push(page);
    await expect(post(page, first)).toBeAttached();
    await settle(page);
    expect(Math.abs((await topOf(page, 26)) - before)).toBeLessThanOrEqual(1);
  }
  // The browser may hold it by itself again, for whatever else changes.
  await expect.poll(() => anchorOf(page)).toBe("");
});

test("two pushes in a row, and posts taken out, leave the place as well", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Pushed");
  await page.evaluate(() => window.scrollTo(0, 1100));
  const before = await topOf(page, 28);
  await page.evaluate(async () => {
    document.dispatchEvent(new Event("push"));
    await new Promise(requestAnimationFrame);
    document.dispatchEvent(new Event("push"));
  });
  await expect(post(page, 14)).toBeAttached();
  await settle(page);
  expect(Math.abs((await topOf(page, 28)) - before)).toBeLessThanOrEqual(1);
  await expect.poll(() => anchorOf(page)).toBe("");
  // The one at the upper edge goes with those above it.
  await expect(post(page, 26)).toBeInViewport();
  await page.evaluate(() => document.dispatchEvent(new Event("remove")));
  await expect(post(page, 26)).toHaveCount(0);
  await settle(page);
  expect(Math.abs((await topOf(page, 28)) - before)).toBeLessThanOrEqual(1);
});

test("somebody above the feed sees them come, and the page doesn't move", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Pushed");
  await page.evaluate(() => window.scrollTo(0, 60));
  const before = await topOf(page, 20);
  await push(page);
  await expect(post(page, 17)).toBeAttached();
  await settle(page);
  expect(await topOf(page, 17)).toBe(before);
  expect(await page.evaluate(() => window.scrollY)).toBe(60);
});

test("the place holds in a box of its own too", { tag: "@engines" }, async ({ page }) => {
  await open(page, "PushedInABox");
  await page.getByTestId("box").evaluate((box) => box.scrollTo(0, 500));
  const before = await topOf(page, 24);
  await push(page);
  await expect(post(page, 17)).toBeAttached();
  await settle(page);
  expect(Math.abs((await topOf(page, 24)) - before)).toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("the pill stays in sight, moves nothing, and goes to the first new post", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Offered");
  await page.evaluate(() => window.scrollTo(0, 1200));
  const before = await topOf(page, 28);
  await push(page);
  const pill = page.getByRole("button", { name: "3 new" });
  await expect(pill).toBeInViewport({ ratio: 1 });
  await settle(page);
  expect(await topOf(page, 28)).toBe(before);
  await pill.click();
  await expect(post(page, 17)).toBeFocused();
  await expect(post(page, 17)).toBeInViewport({ ratio: 1 });
  await expect(pill).toHaveCount(0);
  // With room above it for the ring of the focus.
  expect(await topOf(page, 17)).toBeGreaterThanOrEqual(8);
});

test("comes back to the post that people left from", { tag: "@engines" }, async ({ page }) => {
  await open(page, "ComeBack");
  await expect(post(page, 30)).toBeFocused();
  await expect(post(page, 30)).toBeInViewport({ ratio: 1 });
  await expect(post(page, 29)).not.toBeInViewport();
});

test("Page Down brings the next post in sight, and Ctrl and End leave a feed that goes on", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Growing");
  await post(page, 1).focus();
  for (let n = 2; n <= 12; n++) {
    await expect(post(page, n)).toBeAttached();
    await page.keyboard.press("PageDown");
    await expect(post(page, n)).toBeFocused();
    await expect(post(page, n)).toBeInViewport({ ratio: 1 });
  }
  await page.keyboard.press("Control+End");
  await expect(page.getByRole("link", { name: "Below the feed" })).toBeFocused();
});

test("loads twice by itself, and then what is below the feed can be reached", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Growing");
  const end = page.getByRole("link", { name: "Below the feed" });
  for (const last of [16, 24]) {
    await end.scrollIntoViewIfNeeded();
    await expect(post(page, last)).toBeAttached();
  }
  await end.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await expect(post(page, 25)).toHaveCount(0);
  await expect(end).toBeInViewport();
  await page.getByRole("button", { name: "Load more" }).focus();
  await page.keyboard.press("Enter");
  await expect(post(page, 25)).toBeFocused();
});

test("a post taller than the window is shown from its beginning", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Tall");
  const story = (name: string) => page.getByRole("article", { name });
  await story("one").focus();
  await page.keyboard.press("PageDown");
  await expect(story("two")).toBeFocused();
  await expect.poll(async () => Math.round((await story("two").boundingBox())?.y ?? -1)).toBe(16);
});
