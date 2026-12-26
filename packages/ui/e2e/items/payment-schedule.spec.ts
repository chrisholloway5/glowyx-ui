import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("payment-schedule");

/** Where every payment, row and head begins, and how high it is. */
const places = (page: Page) =>
  page.evaluate(() =>
    [
      ...document.querySelectorAll(
        "[data-slot=payment-schedule], [data-slot=payment-schedule-item], [data-slot=payment-schedule-total], tr, th",
      ),
    ].map((part) => {
      const { top, left, height } = part.getBoundingClientRect();
      return { top, left, height };
    }),
  );

for (const width of [360, 900]) {
  test(`nothing moves when the day becomes known, ${width}px wide`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.clock.setFixedTime("2027-02-15T12:00:00Z");
    // How much wider "Dec 28, 2028" is than "Feb 15, 2027" depends on the font.
    const font = { content: "body{font-family:Arial,sans-serif}" };
    await open(page, "Undated", { hydrate: "never" });
    await page.addStyleTag(font);
    await expect(page.locator("time").filter({ hasText: "Feb 15" })).toHaveCount(3);
    const before = await places(page);
    await open(page, "Undated");
    await page.addStyleTag(font);
    // The first of three parts, the first of thirteen, and one payment in each of the other three.
    await expect(page.locator("time").filter({ hasText: "Feb 15, 2027" })).toHaveCount(5);
    await expect(page.locator("[data-slot=payment-schedule-status][data-status=due]")).toHaveCount(
      5,
    );
    const after = await places(page);
    expect(after).toHaveLength(before.length);
    for (const [index, now] of after.entries()) {
      const then = before[index];
      expect(Math.abs(now.top - (then?.top ?? 0))).toBeLessThan(0.6);
      expect(Math.abs(now.height - (then?.height ?? 0))).toBeLessThan(0.6);
      // A day kept free is about as wide as the one that comes.
      expect(Math.abs(now.left - (then?.left ?? 0))).toBeLessThan(5);
    }
  });
}

test("on a phone each amount stays whole beside a long label", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, "Labelled", { host: "reset" });
  const heights = await page
    .locator("[data-slot=payment-schedule-amount]")
    .evaluateAll((amounts) => amounts.map((amount) => amount.getClientRects().length));
  expect(heights).toEqual([1, 1, 1]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole("button", { name: "How it works" }).click();
  await expect(page.getByRole("dialog", { name: "Pay in 3 parts" })).toBeInViewport({ ratio: 1 });
});
