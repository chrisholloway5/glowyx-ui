import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "site-header-publication", show: "block" };
const topics = ["Boats", "Workshop", "Kitchen", "Garden", "Harbour", "People", "Books", "Letters"];

/** A page to scroll through, below the header. */
const addPage = (page: Page) =>
  page.evaluate(() => {
    const article = document.createElement("article");
    article.id = "planks";
    article.innerHTML = `<h1>Two new planks</h1>${"<p style='margin:2rem 0'>Larch, and four minutes to bend it.</p>".repeat(60)}`;
    document.querySelector("header")?.parentElement?.append(article);
  });

const links = (page: Page) => page.locator("header").getByRole("link", { name: "Boats" });

test("shows a slim bar once the name has gone, and the page keeps its height", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await openPiece(page, show);
  await addPage(page);
  const height = () => page.evaluate(() => document.documentElement.scrollHeight);
  const before = await height();
  await expect(links(page)).toHaveCount(1);
  const large = await links(page).boundingBox();
  expect(large?.y).toBeGreaterThan(100);

  await page.evaluate(() => window.scrollTo(0, 900));
  await expect(links(page)).toHaveCount(1);
  await expect.poll(async () => (await links(page).boundingBox())?.y).toBeLessThan(60);
  expect(await height()).toBe(before);

  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(links(page)).toHaveCount(1);
  await expect.poll(async () => (await links(page).boundingBox())?.y).toBe(large?.y);
});

test("is passed once by Tab", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await openPiece(page, show);
  await page.locator("header a").first().focus();
  const passed: string[] = [];
  for (let at = 0; at < 30; at++) {
    const name = await page.evaluate(() => {
      const now = document.activeElement;
      return now?.closest("header") ? (now.getAttribute("href") ?? now.textContent) : null;
    });
    if (!name) break;
    passed.push(name);
    await page.keyboard.press("Tab");
  }
  expect(passed.length).toBeGreaterThan(topics.length);
  expect(passed.filter((name) => /boats/i.test(name))).toHaveLength(1);
});

for (const name of ["Ray", "Varrowby", "The Lower Varrow Valley Gazette", "港口雜誌"])
  test(`draws "${name}" as large as it goes, and never wider than the page`, async ({ page }) => {
    await openPiece(page, show, { props: { name } });
    for (const width of [320, 768, 1024, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      const wide = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        window.innerWidth,
      ]);
      expect(wide[0], `${width}`).toBeLessThanOrEqual(wide[1] as number);
    }
  });

test("begins on a phone with the current section in sight", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  const sections = topics.map((label) => ({ label, href: `/topics/${label.toLowerCase()}` }));
  await openPiece(page, show, { props: { sections, path: "/topics/letters" } });
  const row = page.getByRole("navigation", { name: "Sections", exact: true });
  const current = row.getByRole("link", { name: "Letters" });
  await expect(current).toHaveAttribute("aria-current", "page");
  await expect(current).toBeInViewport({ ratio: 0.9 });
  // Only the row has moved.
  expect(await page.evaluate(() => [window.scrollX, window.scrollY])).toEqual([0, 0]);
});

test("swaps the sections for the title while one reads", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await openPiece(page, show, { props: { article: { id: "planks", title: "Two new planks" } } });
  await addPage(page);
  const title = page.locator("header p", { hasText: "Two new planks" });
  await expect(links(page)).toBeVisible();
  await expect(title).toBeHidden();
  await page.evaluate(() => window.scrollTo(0, 1200));
  await expect(title).toBeVisible();
  await expect(links(page)).toHaveCount(0);
});

test("has every section in the phone's menu", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show);
  await page.getByRole("button", { name: "Menu" }).click();
  const sheet = page.getByRole("dialog");
  for (const name of topics) await expect(sheet.getByRole("link", { name })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(page.getByRole("button", { name: "Menu" })).toBeFocused();
});
