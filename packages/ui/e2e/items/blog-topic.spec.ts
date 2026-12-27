import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "blog-topic", show: "block" };
const many = Array.from({ length: 40 }, (_, at) => ({
  id: `p${at}`,
  href: `#p${at}`,
  title: `Piece number ${at}`,
  published: `20${10 + Math.floor(at / 4)}-0${1 + (at % 4)}-11`,
}));

test("opens a piece from anywhere in its row", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, show);
  const row = page.getByRole("listitem").filter({ hasText: "Two new planks" });
  await row.scrollIntoViewIfNeeded();
  // On the day of its last change.
  const day = await row.locator("time").boundingBox();
  await page.mouse.click((day?.x ?? 0) + 5, (day?.y ?? 0) + 5);
  await expect(page).toHaveURL(/#two-new-planks$/);

  const pick = page.getByRole("listitem").filter({ hasText: "Three knots worth an evening" });
  await pick.scrollIntoViewIfNeeded();
  const picture = await pick.locator("svg").first().boundingBox();
  await page.mouse.click((picture?.x ?? 0) + 40, (picture?.y ?? 0) + 40);
  await expect(page).toHaveURL(/#three-knots-worth-an-evening$/);
});

test("stands on a phone in one column, and nothing is wider than the page", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  for (const width of [320, 390, 768, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    const [content, room] = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      window.innerWidth,
    ]);
    expect(content, `${width}`).toBeLessThanOrEqual(room as number);
  }
  await page.setViewportSize({ width: 390, height: 800 });
  const lefts = await page
    .getByRole("heading", { level: 2 })
    .evaluateAll((all) => all.map((heading) => Math.round(heading.getBoundingClientRect().left)));
  expect(new Set(lefts).size).toBe(1);
});

test("leads to the other pages by links", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const props = { pieces: many, picks: [], parts: [], pageHref: "#page-{page}", home: "#boats" };
  await openPiece(page, show, { props });
  const pages = page.getByRole("navigation", { name: "Pages" });
  await pages.getByRole("link", { name: "Older" }).click();
  await expect(page).toHaveURL(/#page-2$/);

  await openPiece(page, show, { props: { ...props, page: 2 } });
  await expect(page.locator("p", { hasText: "Page 2 of 2" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Send me those" })).toHaveCount(0);
  await page.getByRole("link", { name: "Back to the beginning" }).click();
  await expect(page).toHaveURL(/#boats$/);
});

test("folds a long introduction, and opens it with the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  const description = "How to find one, and how to keep it on top of the water. ".repeat(30);
  await openPiece(page, show, { props: { description } });
  const more = page.getByRole("button", { name: "Read on" });
  const before = (await page.getByRole("heading", { name: "Begin here" }).boundingBox())?.y ?? 0;
  await more.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Show less" })).toBeFocused();
  await expect
    .poll(async () => (await page.getByRole("heading", { name: "Begin here" }).boundingBox())?.y)
    .toBeGreaterThan(before + 200);
});
