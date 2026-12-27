import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "features-strip", show: "block" };
const some = (count: number) =>
  Array.from({ length: count }, (_, at) => ({
    title: `Promise number ${at + 1}`,
    text: "And its condition",
    ...(at % 2 === 0 && { href: "#more" }),
  }));

/** Where each stands, and the lines at its start and above it. */
const places = (page: Page) =>
  page.locator("section li").evaluateAll((all) =>
    all.map((one) => {
      const { left, top } = one.getBoundingClientRect();
      const { borderInlineStartWidth, borderTopWidth } = getComputedStyle(one);
      return {
        left: Math.round(left),
        top: Math.round(top),
        atStart: borderInlineStartWidth !== "0px",
        above: borderTopWidth !== "0px",
      };
    }),
  );

for (const [width, rows] of [
  [1280, { 2: 1, 3: 1, 4: 1, 5: 1 }],
  [768, { 2: 1, 3: 1, 4: 2, 5: 2 }],
  [390, { 2: 2, 3: 3, 4: 4, 5: 5 }],
] as const) {
  test(`has a line between two promises and none at the edge at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const count of [2, 3, 4, 5] as const) {
      for (const compact of [false, true]) {
        await openPiece(page, show, { props: { promises: some(count), compact } });
        const all = await places(page);
        const first = all[0] as (typeof all)[number];
        const own = compact && width === 390 ? Math.ceil(count / 2) : rows[count];
        expect(new Set(all.map(({ top }) => top)).size, `${count}`).toBe(own);
        // A line at the start where something stands before it, and one above where something stands there.
        expect(all.map(({ atStart }) => atStart)).toEqual(all.map(({ left }) => left > first.left));
        expect(all.map(({ above }) => above)).toEqual(all.map(({ top }) => top > first.top));
      }
    }
  });
}

test("gives a finger 44 pixels, and shows the focus", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const compact of [false, true]) {
    await openPiece(page, show, { props: { promises: some(5), compact } });
    for (const link of await page.getByRole("link").all()) {
      expect((await link.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
  }
  // Here WebKit's Tab passes by links.
  if (browserName === "webkit") return;
  await page.keyboard.press("Tab");
  const link = page.getByRole("link").first();
  await expect(link).toBeFocused();
  await expect(link).toHaveCSS("outline-style", "solid");
});
