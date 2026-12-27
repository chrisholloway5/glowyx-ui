import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "site-footer-simple", show: "block" };

test("stands in one row on a wide page, in two on a tablet, and never sticks out", async ({
  page,
}) => {
  await openPiece(page, show);
  const footer = page.locator("footer");
  // The logo, a link, an icon and the rights, by the middle of each.
  const rows = () =>
    footer.evaluate((root) => {
      const parts = ["a", "nav a", "[data-slot=site-footer-social]", "p"].map((one) => {
        const box = root.querySelector(one)?.getBoundingClientRect();
        return box ? box.top + box.height / 2 : 0;
      });
      return new Set(parts.map((middle) => Math.round(middle / 8))).size;
    });
  for (const [width, count] of [
    [1920, 1],
    [1024, 1],
    [768, 2],
    [390, 4],
    [320, 4],
  ] as const) {
    await page.setViewportSize({ width, height: 600 });
    expect(await rows(), `${width}`).toBe(count);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(over, `${width}`).toBeLessThanOrEqual(0);
  }
});

test("breaks words that are wider than a phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const links = ["a", "b", "c"].map((end) => ({
    label: `Donaudampfschifffahrtsgesellschaftskapitänsmützenabzeichen${end}`,
    href: `/${end}`,
  }));
  for (const look of ["row", "centered"]) {
    await openPiece(page, show, { props: { look, links } });
    const { x = -1, width = 0 } = (await page.locator("footer nav").boundingBox()) ?? {};
    expect(x, look).toBeGreaterThanOrEqual(0);
    expect(x + width, look).toBeLessThanOrEqual(320);
  }
});

test("gives a thumb 44 px for each link on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show);
  const heights = await page
    .locator("footer nav li")
    .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().height));
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);
});
