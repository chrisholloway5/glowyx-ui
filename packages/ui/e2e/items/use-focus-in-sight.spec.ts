import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-focus-in-sight.fixture");
/** A bar of 60px, and a page that glides. */
const host = "html{scroll-behavior:smooth;scroll-padding-top:60px}body{margin:0}";
test.use({ viewport: { width: 800, height: 400 } });

const y = (page: Page) => page.evaluate(() => Math.round(scrollY));
/** Whether the middle of the element is what one sees there. */
const seen = (target: Locator) =>
  target.evaluate((el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return document.elementFromPoint(left + width / 2, top + height / 2) === el;
  });
const frames = (page: Page) =>
  page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
/** After what a focus before it has started. */
const jump = async (page: Page, top: number) => {
  await frames(page);
  await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), top);
};

test("Tab back to a button that a card covers brings it into sight at once", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, { host });
  const one = page.getByRole("button", { name: "Page One" });
  await page.getByRole("textbox", { name: "Page note One" }).focus();
  // The third card lies over the first two.
  await jump(page, 1040);
  expect(await seen(one)).toBe(false);
  await page.keyboard.press("Shift+Tab");
  await expect(one).toBeFocused();
  await frames(page);
  // The page would still glide otherwise.
  expect(await seen(one)).toBe(true);
  expect(await y(page)).toBe(440);

  // Two quick ones end at the second.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await frames(page);
  expect(await seen(page.getByRole("button", { name: "Page Two" }))).toBe(true);
});

test("a click scrolls nothing, in a text field either", async ({ page }) => {
  await open(page, { host });
  await jump(page, 1000);
  await page.getByRole("textbox", { name: "Page note Three" }).click();
  await frames(page);
  expect(await y(page)).toBe(1000);
});

test("keeps clear of what the scroll padding leaves to a header", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, { host });
  await page.getByRole("textbox", { name: "Page note Three" }).focus();
  await page.keyboard.press("Tab");
  const plain = page.getByRole("button", { name: "Plain" });
  await expect(plain).toBeFocused();
  await frames(page);
  expect(Math.round((await plain.boundingBox())?.y ?? 0)).toBe(60);
});

test("scrolls the box that the cards are in, and not the page", async ({ page }) => {
  await open(page, { host });
  const panel = page.getByTestId("panel");
  await page.getByRole("textbox", { name: "Panel note One" }).focus();
  await panel.evaluate((el) => el.scrollTo(0, 600));
  await panel.scrollIntoViewIfNeeded();
  await frames(page);
  const before = await y(page);
  await page.keyboard.press("Shift+Tab");
  await frames(page);
  expect(await seen(page.getByRole("button", { name: "Panel One" }))).toBe(true);
  expect(await panel.evaluate((el) => el.scrollTop)).toBe(0);
  expect(await y(page)).toBe(before);
});
