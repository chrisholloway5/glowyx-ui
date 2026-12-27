import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "email-digest", show: "block" };

test("on a phone the figures stay beside each other, and what waits is on the first screen", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openPiece(page, show, {
    props: {
      figures: [
        { value: 1204567, label: "Benachrichtigungen" },
        { value: 5, label: "new comments" },
        { value: 2, label: "people joined" },
      ],
    },
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const places = await page
    .locator("strong")
    .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().toJSON()));
  expect(places).toHaveLength(3);
  expect(new Set(places.map(({ top }) => Math.round(top))).size).toBe(1);
  // Each in one line, and none in the next one's place.
  for (const { height } of places) expect(height).toBeLessThan(40);
  expect(places[0].right).toBeLessThanOrEqual(places[1].left);
  await expect(page.getByRole("link", { name: "Approve the order" })).toBeInViewport({ ratio: 1 });
});

test("a heading stands nearer to its own part than to the one before", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1200 });
  await openPiece(page, show);
  for (const name of ["Good to know", "What comes next"]) {
    const [above, below] = await page.getByRole("heading", { name }).evaluate((heading) => {
      const { top, bottom } = heading.getBoundingClientRect();
      const before = heading.previousElementSibling?.getBoundingClientRect().bottom ?? 0;
      const after = heading.nextElementSibling?.getBoundingClientRect().top ?? 0;
      return [top - before, after - bottom];
    });
    expect(above).toBeGreaterThan((below ?? 0) * 2);
  }
});
