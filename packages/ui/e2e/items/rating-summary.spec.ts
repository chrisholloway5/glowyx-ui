import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/rating-summary.fixture");

/** How much of its track each bar covers, from the start of the track. */
const seen = (page: Page, testId: string) =>
  page
    .getByTestId(testId)
    .locator("[data-slot=rating-summary-fill]")
    .evaluateAll((fills) =>
      fills.map((fill) => {
        const track = (fill.parentElement as HTMLElement).getBoundingClientRect();
        const { left, right } = fill.getBoundingClientRect();
        const covered = Math.min(right, track.right) - Math.max(left, track.left);
        return Math.round((Math.max(covered, 0) / track.width) * 100);
      }),
    );

for (const dir of ["ltr", "rtl"] as const) {
  test(`the bars wait until they are seen, and grow to their length, ${dir}`, async ({ page }) => {
    await open(page, { dir });
    await expect.poll(() => seen(page, "first")).toEqual([50, 25, 25]);
    await expect.poll(() => seen(page, "below")).toEqual([0, 0, 0]);
    await page.getByTestId("below").scrollIntoViewIfNeeded();
    await expect.poll(() => seen(page, "below")).toEqual([50, 25, 25]);
  });
}

test("the arrow keys go from row to row, past those without reviews", async ({ page }) => {
  await open(page);
  await page.keyboard.press("Tab");
  const row = (name: RegExp) => page.getByRole("button", { name });
  await expect(row(/^5 stars/)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(row(/^2 stars/)).toBeFocused();
  await page.keyboard.press("Space");
  await expect(row(/^2 stars/)).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Space");
  await expect(row(/^2 stars/)).toHaveAttribute("aria-pressed", "false");
});
