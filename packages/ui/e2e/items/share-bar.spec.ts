import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/share-bar.fixture");
const chart = (page: Page, label: string) => page.getByRole("figure", { name: label });
/** Where the parts and the rest begin and end, from the left of the track, and how wide that is. */
const measure = (page: Page, label: string) =>
  chart(page, label)
    .locator('[data-slot="share-bar-track"]')
    .evaluate((track) => {
      const box = track.getBoundingClientRect();
      return {
        width: box.width,
        parts: [...track.children].map((part) => {
          const { left, right, width } = part.getBoundingClientRect();
          return { left: left - box.left, right: right - box.left, width };
        }),
      };
    });

test("the parts fill the bar by their shares, and the smallest can still be seen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 632, height: 600 });
  await open(page);
  const { width, parts } = await measure(page, "Storage");
  const [films, mail, photos, rest] = parts.map((part) => part.width);
  expect(parts).toHaveLength(4);
  expect(mail).toBeCloseTo(4, 0);
  expect(parts[0]?.left).toBeCloseTo(0, 0);
  expect(parts[3]?.right).toBeCloseTo(width, 0);
  // What the others share is without the smallest part, and without the gaps.
  expect((films ?? 0) / (photos ?? 1)).toBeCloseTo(3.5, 1);
  expect((photos ?? 0) / (rest ?? 1)).toBeCloseTo(200 / 99, 1);
});

test("the bar runs from the right in a right-to-left page", async ({ page }) => {
  await open(page);
  const { width, parts } = await measure(page, "From the right");
  expect(parts[0]?.right).toBeCloseTo(width, 0);
  expect(parts[3]?.left).toBeCloseTo(0, 0);
});

test("the ends are round in the parts themselves, so that an outline follows them", async ({
  page,
}) => {
  await open(page);
  const corners = (label: string) =>
    chart(page, label)
      .locator('[data-slot="share-bar-fill"], [data-slot="share-bar-rest"]')
      .evaluateAll((all) =>
        all.map((el) => {
          const { borderTopLeftRadius, borderTopRightRadius } = getComputedStyle(el);
          return [borderTopLeftRadius, borderTopRightRadius].map((r) => Number.parseFloat(r) > 0);
        }),
      );
  const none = [false, false];
  expect(await corners("Storage")).toEqual([[true, false], none, none, [false, true]]);
  expect(await corners("From the right")).toEqual([[false, true], none, none, [true, false]]);
});

test("a share is written on a part only where it fits", async ({ page }) => {
  await page.setViewportSize({ width: 632, height: 600 });
  await open(page);
  const labels = chart(page, "Storage").locator('[data-slot="share-bar-label"]');
  await expect(labels.nth(0)).toBeVisible();
  await expect(labels.nth(1)).toBeHidden();
  await expect(labels.nth(2)).toBeVisible();
  await page.setViewportSize({ width: 240, height: 600 });
  await expect(labels.nth(0)).toBeVisible();
  await expect(labels.nth(2)).toBeHidden();
});
