import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const tag = "@engines";
const open = (page: Page, props?: Readonly<Record<string, unknown>>) =>
  openPiece(page, { id: "legal-page", show: "block" }, { props });
const contents = (page: Page) => page.getByRole("navigation", { name: "Contents" });
const boxOf = async (page: Page, selector: string) => {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`${selector} isn't shown.`);
  return box;
};

test("keeps the contents beside the text and marks the part one reads", { tag }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  await contents(page).getByRole("link", { name: "7. Leaving" }).click();
  await expect(page.locator("#ending")).toBeInViewport();
  await expect(contents(page)).toBeInViewport({ ratio: 1 });
  await expect(contents(page).getByRole("link", { name: "7. Leaving" })).toHaveAttribute(
    "aria-current",
    /.+/,
  );
});

test("leads from a reference to its clause, below the bar of a phone", { tag }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await open(page);
  await page.getByRole("link", { name: "clause 4.3" }).click();
  await expect(page).toHaveURL(/#late-payment$/);
  await expect(page.locator("#late-payment")).toBeInViewport({ ratio: 1 });
  const bar = await contents(page).boundingBox();
  const clause = await boxOf(page, "#late-payment");
  expect(clause.y).toBeGreaterThanOrEqual((bar?.y ?? 0) + (bar?.height ?? 0));
});

test("has the plain words beside a part, and on a phone above its clauses", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  const note = "#account aside";
  const first = "#account [data-slot=clause]:first-child";
  const wide = { note: await boxOf(page, note), first: await boxOf(page, first) };
  expect(wide.note.x).toBeGreaterThanOrEqual(wide.first.x + wide.first.width);
  expect(wide.note.y).toBeLessThan(wide.first.y);
  await page.setViewportSize({ width: 390, height: 800 });
  const small = { note: await boxOf(page, note), first: await boxOf(page, first) };
  expect(small.note.y + small.note.height).toBeLessThanOrEqual(small.first.y);
});

test("keeps lines of a length that can be read, also without words in the margin", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  const parts = [
    { id: "one", title: "One", clauses: ["A sentence that goes on for long. ".repeat(12)] },
    { id: "two", title: "Two", clauses: ["Another."] },
  ];
  await open(page, { parts, summary: [] });
  expect((await boxOf(page, "#one [data-slot=clause]")).width).toBeLessThan(780);
});

test("scrolls a long list of parts by itself", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  const parts = Array.from({ length: 45 }, (_, at) => ({
    id: `part-${at}`,
    title: `Part number ${at}`,
    clauses: ["One sentence.", "And one more."],
  }));
  await open(page, { parts, summary: [] });
  await page.locator("#part-40").evaluate((part) => part.scrollIntoView());
  await expect(contents(page).getByRole("link", { name: "41. Part number 40" })).toBeInViewport();
  expect((await contents(page).boundingBox())?.height).toBeLessThanOrEqual(600);
});

test("prints the text without what is only for the screen, and with each address", {
  tag,
}, async ({ page }) => {
  await open(page, {
    versions: [
      {
        date: "2025-06-02",
        title: "Version 2",
        text: "Other prices.",
        link: { label: "Read version 2", href: "https://example.com/terms/2" },
      },
    ],
  });
  // The dialog would stay open in some engines.
  await page.evaluate(() => {
    window.print = () => {};
  });
  await page.getByRole("button", { name: "Print or save as PDF" }).click();
  await page.emulateMedia({ media: "print" });
  await expect(contents(page)).toBeHidden();
  await expect(page.getByRole("button", { name: "Print or save as PDF" })).toBeHidden();
  await expect(page.getByRole("heading", { name: "Which law holds" })).toBeVisible();
  const after = await page
    .getByRole("link", { name: "Read version 2" })
    .evaluate((link) => getComputedStyle(link, "::after").content);
  expect(after).toContain("https://example.com/terms/2");
});
