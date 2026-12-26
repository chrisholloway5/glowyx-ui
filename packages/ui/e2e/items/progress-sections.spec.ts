import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("progress-sections");

/** Where everything stands, in px from the start of the track. */
const places = (page: Page) =>
  page.evaluate(() => {
    const track = document.querySelector("[data-slot=progress-sections-track]") as HTMLElement;
    const box = track.getBoundingClientRect();
    const start = getComputedStyle(track).direction === "rtl" ? -box.right : box.left;
    const from = ({ left, right }: DOMRect) => (start < 0 ? -right : left) - start;
    return {
      width: box.width,
      sections: [...track.children].map((section) => {
        const own = section.getBoundingClientRect();
        const words = section.querySelector("[data-slot=progress-section-words]");
        const text = words?.getBoundingClientRect();
        return {
          at: Math.round(from(own)),
          width: own.width,
          reads: text !== undefined && own.width > 0 && text.top < own.bottom - 1,
        };
      }),
      marker: from(
        (
          document.querySelector("[data-slot=progress-marker]") as HTMLElement
        ).getBoundingClientRect(),
      ),
    };
  });

test("words show as a whole or not at all, and a little is still to be seen", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Room");
  const { width, sections, marker } = await places(page);
  const [photos, films, notes, music] = sections;
  expect(photos?.reads).toBe(true);
  expect(films?.reads).toBe(false);
  expect(notes?.reads).toBe(false);
  expect(Math.round(notes?.width ?? 0)).toBe(2);
  expect(music?.width).toBe(0);
  expect(Math.abs((photos?.width ?? 0) - width * 0.6)).toBeLessThan(4);
  // The line is 2px wide and stands on its value.
  expect(Math.abs(marker + 1 - width / 2)).toBeLessThan(1);
});

test("more than the whole fills the track and doesn't leave it", {
  tag: "@engines",
}, async ({ page }) => {
  // That it warns is for the unit tests.
  await page.addInitScript(() => {
    console.warn = () => {};
  });
  await open(page, "TooMuch");
  await expect
    .poll(async () => {
      const { width, sections } = await places(page);
      const notes = sections[2];
      return Math.round((notes?.at ?? 0) + (notes?.width ?? 0) - width);
    })
    .toBe(0);
  // 50 of the 72.1 that are there.
  await expect
    .poll(async () => {
      const { width, marker } = await places(page);
      return Math.abs(marker + 1 - (width * 50) / 72.1) < 1.5;
    })
    .toBe(true);
});

test("it begins at the right where text does", { tag: "@engines" }, async ({ page }) => {
  await open(page, "RightToLeft");
  const { width, sections, marker } = await places(page);
  expect(sections[0]?.at).toBe(0);
  expect(sections[1]?.at).toBeGreaterThan(170);
  expect(Math.abs(marker + 1 - width / 2)).toBeLessThan(2);
});
