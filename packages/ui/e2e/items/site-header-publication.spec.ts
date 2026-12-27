import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

// The docs show it on a page, above an article with the id "ferry".
const show = { id: "site-header-publication", show: "block" };
const topics = ["Boats", "Workshop", "Kitchen", "Garden", "Harbour", "People", "Books", "Letters"];

const links = (page: Page) => page.locator("header").getByRole("link", { name: "Boats" });

test("shows a slim bar once the name has gone, and the page keeps its height", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await openPiece(page, show);
  const height = () => page.evaluate(() => document.documentElement.scrollHeight);
  const inPage = page.getByRole("navigation", { name: "Sections", exact: true });
  const inBar = page.getByRole("navigation", { name: "Sections, in the bar" });
  const before = await height();
  const large = await inPage.boundingBox();
  expect(large?.y).toBeGreaterThan(100);
  await expect(inBar).toHaveCount(0);

  await page.evaluate(() => window.scrollTo(0, 600));
  await expect(inBar.getByRole("link", { name: "Boats" })).toBeInViewport();
  expect((await inBar.boundingBox())?.y).toBeLessThan(60);
  await expect(inPage).not.toBeInViewport();
  expect(await height()).toBe(before);

  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(inBar).toHaveCount(0);
  expect((await inPage.boundingBox())?.y).toBe(large?.y);
});

test("is passed once by Tab", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Its Tab passes by links");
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
  await openPiece(page, show, { props: { article: { id: "ferry", title: "The ferry" } } });
  const title = page.locator("header p", { hasText: "The ferry" });
  await expect(links(page)).toBeVisible();
  await expect(title).toBeHidden();
  await page.evaluate(() => window.scrollTo(0, 700));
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

test("leaves the focus where it is when somebody goes back up with the keys", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await openPiece(page, show);
  await page.evaluate(() => window.scrollTo(0, 600));
  const bar = page.getByRole("navigation", { name: "Sections, in the bar" });
  await bar.getByRole("link", { name: "Boats" }).focus();
  await page.keyboard.press("ArrowRight");
  const focused = () => page.evaluate(() => document.activeElement?.textContent);
  const name = await focused();
  expect(topics).toContain(name);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
  expect(await focused()).toBe(name);
  await expect(bar.getByRole("link", { name: name as string })).toBeInViewport();
  // Once they have gone on, nothing lies over the name.
  await page.evaluate(() => document.querySelector<HTMLElement>("article")?.focus());
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await expect(bar).toHaveCount(0);
});

test("follows the next article when one takes the place of another", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await openPiece(page, show, { props: { article: { id: "ferry", title: "The ferry" } } });
  const title = page.locator("header p", { hasText: "The ferry" });
  await page.evaluate(() => window.scrollTo(0, 700));
  await expect(title).toBeVisible();
  // As a router does with a header that stays in the layout.
  await page.evaluate(() => {
    const last = document.getElementById("ferry");
    last?.replaceWith(last.cloneNode(true));
    window.scrollTo(0, 0);
  });
  await expect(title).toBeHidden();
  await page.evaluate(() => window.scrollTo(0, 700));
  await expect(title).toBeVisible();
});

for (const [width, size, props] of [
  [390, 100, {}],
  [320, 100, {}],
  [390, 200, {}],
  [390, 200, { article: { id: "ferry", title: "The ferry will stop here again" } }],
  [320, 200, { article: { id: "ferry", title: "The ferry will stop here again" } }],
  [390, 100, { name: "The Varrow Gazette", subscribe: { label: "Abonnieren", href: "#a" } }],
] as const)
  test(`keeps the name and the menu in a bar of ${width} px at ${size} %, ${JSON.stringify(props).slice(0, 20)}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    await openPiece(page, show, { props });
    await page.addStyleTag({ content: "body{font-family:Arial!important}" });
    await page.evaluate((size) => {
      document.documentElement.style.fontSize = `${size}%`;
      window.scrollTo(0, 1400);
    }, size);
    const bar = page.locator("header [data-slot=navbar], header[data-slot=navbar]").last();
    await expect(bar.getByRole("button", { name: "Menu" })).toBeInViewport({ ratio: 1 });
    const name = bar.locator("[data-slot=navbar-brand] > span").first();
    expect(await name.evaluate((one) => one.scrollWidth - one.clientWidth)).toBeLessThan(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
