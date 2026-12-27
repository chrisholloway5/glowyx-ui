import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const tag = "@engines";
const show = { id: "testimonials-carousel", show: "block" };

const next = (page: Page) => page.getByRole("button", { name: "Next quote" });
const previous = (page: Page) => page.getByRole("button", { name: "Previous quote" });
const slide = (page: Page, at: number, all = 7) =>
  page.getByRole("group", { name: `${at} of ${all}`, exact: true });
const count = (page: Page, text: string) => page.locator("p[aria-hidden]", { hasText: text });
const quotes = (many: number) =>
  Array.from({ length: many }, (_, at) => ({
    id: `quote-${at}`,
    text:
      at % 2
        ? "Short."
        : "A good deal longer, so that it needs more lines than the others do. ".repeat(3),
    person: { name: `Person ${at + 1}`, role: "Volunteer" },
  }));

async function open(page: Page, width: number, props = {}) {
  await page.setViewportSize({ width, height: 800 });
  await openPiece(page, show, { props });
}

test("shows two and a half cards, and the count says seven at the end", { tag }, async ({
  page,
}) => {
  await open(page, 1280);
  await expect(slide(page, 2)).toBeInViewport({ ratio: 1 });
  await expect(slide(page, 3)).toBeInViewport({ ratio: 0.4 });
  await expect(slide(page, 4)).not.toBeInViewport();
  await expect(count(page, "1 of 7")).toBeVisible();
  await expect(previous(page)).toHaveAttribute("aria-disabled", "true");
  await next(page).focus();
  for (let press = 0; press < 7; press++) {
    if ((await next(page).getAttribute("aria-disabled")) === "true") break;
    await page.keyboard.press("Enter");
  }
  await expect(slide(page, 7)).toBeInViewport({ ratio: 1 });
  await expect(count(page, "7 of 7")).toBeVisible();
  // It stays where it was, and so does the focus.
  await expect(next(page)).toBeFocused();
  await expect(next(page)).toHaveAttribute("aria-disabled", "true");
});

test("keeps its height over all quotes, in both looks, and moves only when pressed", {
  tag,
}, async ({ page }) => {
  for (const look of ["cards", "one"]) {
    await open(page, 390, { look, quotes: quotes(5) });
    const section = page.locator("section").first();
    const height = (await section.boundingBox())?.height;
    const people = page.getByRole("group", { name: "Whose words to read" }).getByRole("button");
    for (let at = 1; at < 5; at++) {
      await (look === "one" ? people.nth(at) : next(page)).click();
      await expect(slide(page, at + 1, 5)).toBeInViewport({ ratio: 0.9 });
      expect((await section.boundingBox())?.height).toBe(height);
    }
  }
  await open(page, 1280);
  await page.waitForTimeout(1500);
  await expect(count(page, "1 of 7")).toBeVisible();
});

test("has its buttons under the thumb on a phone, and in the title's line on a desktop", {
  tag,
}, async ({ page }) => {
  const place = async () => {
    const cards = await slide(page, 1).boundingBox();
    const button = await next(page).boundingBox();
    if (!cards || !button) throw new Error("nothing there");
    return { below: button.y > cards.y + cards.height, above: button.y + button.height < cards.y };
  };
  await open(page, 390);
  expect(await place()).toEqual({ below: true, above: false });
  await expect(slide(page, 2)).toBeInViewport({ ratio: 0.05 });
  await open(page, 1280);
  expect(await place()).toEqual({ below: false, above: true });
});

test("draws no controls when all quotes are in view", { tag }, async ({ page }) => {
  await open(page, 1280, { quotes: quotes(2) });
  await expect(slide(page, 2, 2)).toBeInViewport({ ratio: 1 });
  await expect(next(page)).toHaveCount(0);
  await expect(count(page, "of 2")).toBeHidden();
  const [first, second, box] = await Promise.all([
    slide(page, 1, 2).boundingBox(),
    slide(page, 2, 2).boundingBox(),
    page.getByRole("heading").first().boundingBox(),
  ]);
  expect(first?.x).toBeCloseTo(box?.x ?? 0, 0);
  // Two take the whole width, and leave no hole where a third would be.
  expect((second?.x ?? 0) + (second?.width ?? 0)).toBeGreaterThan(1180);
});

test("goes the other way from right to left", { tag }, async ({ page }) => {
  await open(page, 1280);
  await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
  const [first, second] = [await slide(page, 1).boundingBox(), await slide(page, 2).boundingBox()];
  expect(second?.x).toBeLessThan(first?.x ?? 0);
  const [back, on] = [await previous(page).boundingBox(), await next(page).boundingBox()];
  expect(on?.x).toBeLessThan(back?.x ?? 0);
  await next(page).click();
  await expect(count(page, "2 of 7")).toBeVisible();
});

test("all quotes can be read without scripts, in both looks", { tag }, async ({
  browser,
  page,
}) => {
  for (const look of ["cards", "one"]) {
    await open(page, 390, { look });
    const plain = await withoutScripts(browser, page);
    const quotes = plain.getByRole("blockquote");
    await expect(quotes).toHaveCount(7);
    await expect(plain.getByRole("button")).toHaveCount(0);
    await quotes.last().scrollIntoViewIfNeeded();
    await expect(quotes.last()).toBeInViewport({ ratio: 0.8 });
    await plain.context().close();
  }
});

test("breaks no name where a phone has large letters", { tag }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPiece(page, show);
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  // "Customer name" has two words, so two lines at the most.
  const lines = await page
    .locator("[data-slot=testimonial-name] bdi")
    .first()
    .evaluate((element) => element.getClientRects().length);
  expect(lines).toBeLessThanOrEqual(2);
});
