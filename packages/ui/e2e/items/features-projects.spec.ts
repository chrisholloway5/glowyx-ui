import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const tag = "@engines";
const open = (page: Page, props?: Readonly<Record<string, unknown>>) =>
  openPiece(page, { id: "features-projects", show: "block" }, { props });
const items = (page: Page) => page.locator("section li");
const tops = (page: Page) =>
  items(page).evaluateAll((all) => all.map((el) => Math.round(el.getBoundingClientRect().top)));

test("goes down both columns in the page's own order, and ends them near each other", {
  tag,
}, async ({ page }) => {
  for (const width of [1280, 800]) {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    const found = await tops(page);
    expect(found, `${width} px`).toEqual([...found].sort((a, b) => a - b));
    const ends = await items(page).evaluateAll((all) => {
      const boxes = all.map((el) => el.getBoundingClientRect());
      const first = Math.min(...boxes.map(({ left }) => left));
      const end = (side: DOMRect[]) => Math.max(...side.map(({ bottom }) => bottom));
      return Math.abs(
        end(boxes.filter(({ left }) => left === first)) -
          end(boxes.filter(({ left }) => left !== first)),
      );
    });
    expect(ends, `${width} px`).toBeLessThan(260);
  }
});

test("leaves the chips under the pointer when few projects are left", { tag }, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const chip = page.locator("[data-slot=choice-chip]", { hasText: "Public places" });
  await chip.scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollTo(0, 100));
  const before = await chip.boundingBox();
  await chip.click();
  await expect(items(page)).toHaveCount(1);
  expect((await chip.boundingBox())?.y).toBe(before?.y);
  await expect(page).toHaveURL(/kind=Public/);
  await page.reload();
  await expect(items(page)).toHaveCount(1);
});

test("takes a press anywhere on a project, and shows focus round all of it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page);
  await items(page)
    .first()
    .click({ position: { x: 60, y: 60 } });
  await expect(page).toHaveURL(/#long-meadow$/);
  const link = page.getByRole("link", { name: "A room for one chair" });
  // A key first, or the browser takes the focus for one of the mouse. WebKit's Tab leaves links out.
  await page.keyboard.press("Tab");
  await link.focus();
  const [ring, item] = await Promise.all([
    link.evaluate((el) => getComputedStyle(el, "::after").outlineStyle),
    link.evaluate((el) => {
      const after = getComputedStyle(el, "::after");
      const box = el.closest("li")?.getBoundingClientRect();
      return Math.abs(Number.parseFloat(after.height) - (box?.height ?? 0));
    }),
  ]);
  expect(ring).not.toBe("none");
  expect(item).toBeLessThan(2);
});
