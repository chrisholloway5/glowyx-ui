import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "article-page", show: "block" };

test("marks in the contents what one reads, and leads there", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show);
  const contents = page.getByRole("navigation", { name: "In this piece" });
  await contents.getByRole("link", { name: "What went wrong" }).last().click();
  await expect(page).toHaveURL(/#what-went-wrong-2$/);
  const heading = page.locator("#what-went-wrong-2");
  await expect(heading).toBeInViewport();
  // It has come along, and says where one is.
  await expect(contents).toBeInViewport();
  await expect(contents.getByRole("link", { name: "What went wrong" }).last()).toHaveAttribute(
    "aria-current",
    /.+/,
  );
});

test("scrolls a table and code by themselves, and never the page", { tag: "@engines" }, async ({
  page,
}) => {
  await openPiece(page, show);
  for (const width of [320, 390, 768, 1024, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    const content = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(content, `${width}`).toBeLessThanOrEqual(width);
  }
  await page.setViewportSize({ width: 320, height: 800 });
  const moved = await page.locator("#two-new-planks table").evaluate((table) => {
    let box = table.parentElement;
    while (box && box.scrollWidth <= box.clientWidth) box = box.parentElement;
    if (!box || box === document.documentElement) return 0;
    box.scrollLeft = 80;
    return box.scrollLeft;
  });
  expect(moved).toBe(80);
});

test("opens a footnote where it stands, and leads to the list and back", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show);
  const list = page.locator("[role=doc-endnotes]");
  const mark = page.locator("a[role=doc-noteref]").nth(1);
  await mark.click();
  const note = page.getByRole("dialog");
  await expect(note).toContainText("Until 28 May it said 80");
  await note.getByRole("link", { name: "All notes" }).click();
  await expect(list).toBeInViewport();
  await list.locator("a[role=doc-backlink]").nth(1).click();
  await expect(mark).toBeInViewport();
  await expect(list).not.toBeInViewport();
});

test("puts the note into the text where there is no margin", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show);
  const note = page.getByRole("note", { name: "Side note" });
  const text = page.locator("#two-new-planks-text");
  const right = async () => {
    const [one, other] = [await note.boundingBox(), await text.boundingBox()];
    return (one?.x ?? 0) >= (other?.x ?? 0) + (other?.width ?? 0);
  };
  expect(await right()).toBe(true);
  await page.setViewportSize({ width: 390, height: 800 });
  await expect(note).toBeHidden();
  await page.getByRole("button", { name: /^Side note/ }).click();
  await expect(note).toBeVisible();
});

test("prints the text without what only a screen needs", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1000 });
  await openPiece(page, show);
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("[role=doc-endnotes]")).toBeVisible();
  await expect(page.locator("#two-new-planks-corrections")).toBeVisible();
  await expect(page.locator("[data-slot=table-of-contents]")).toBeHidden();
  await expect(page.locator("[data-slot=share-actions]")).toBeHidden();
  await expect(page.locator("[data-slot=scroll-progress]")).toBeHidden();
  await expect(page.getByRole("navigation", { name: "The other parts" })).toBeHidden();
});
