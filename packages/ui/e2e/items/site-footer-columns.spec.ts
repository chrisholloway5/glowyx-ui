import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "site-footer-columns", show: "block" };

const groups = ["Product", "Who it's for", "Help", "Company", "Elsewhere", "Rules"].map(
  (heading) => ({
    heading,
    links: ["One page", "Another page"].map((label) => ({ label, href: `#${heading}-${label}` })),
  }),
);

for (const many of [3, 4, 5, 6])
  test(`leaves none of ${many} groups alone in a row, at any width`, async ({ page }) => {
    await openPiece(page, show, { props: { groups: groups.slice(0, many) } });
    const alone: string[] = [];
    for (let width = 320; width <= 1600; width += 32) {
      await page.setViewportSize({ width, height: 900 });
      const rows = await page.locator("footer h2").evaluateAll((headings) => {
        const tops = headings.map((heading) => Math.round(heading.getBoundingClientRect().top));
        return [...new Set(tops)].map((top) => tops.filter((one) => one === top).length);
      });
      // Two columns can't share an odd number out: only there the last one has the row to itself.
      if (rows.at(-1) === 1 && Math.max(...rows) > 2) alone.push(`${width}: ${rows.join("+")}`);
    }
    expect(alone).toEqual([]);
  });

test("shows every link on a phone, without a button to open anything", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openPiece(page, show);
  await expect(page.locator("footer button")).toHaveCount(0);
  const hidden = await page
    .locator("footer a")
    .evaluateAll((links) => links.filter((link) => !link.getClientRects().length).length);
  expect(hidden).toBe(0);
});
