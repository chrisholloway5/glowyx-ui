import { expect, type Page, test } from "@playwright/test";
import { SITE_URL } from "../src/content/site";
import type { NameRow } from "../src/site/find-pieces";

/** Whether anything on the page reaches past its sides. */
const tooWide = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

const WRONG = "/docs/components/dropdwn-menu/";

test.describe("an address without a page", () => {
  test("says so, and offers the page that was meant", async ({ page }) => {
    const answer = await page.goto(WRONG);
    expect(answer?.status()).toBe(404);
    await expect(page).toHaveTitle("Page not found | Glowyx UI");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
    const main = page.getByRole("main");
    await expect(main.getByText(WRONG)).toBeVisible();
    await expect(main.getByRole("status")).toHaveText("Did you mean Menu?");
    await main.getByRole("link", { name: "Menu", exact: true }).click();
    await expect(page).toHaveURL(/\/docs\/components\/menu\/$/);
  });

  test("moves nothing when the suggestion comes", async ({ page }) => {
    let send = () => {};
    const held = new Promise<void>((resolve) => {
      send = resolve;
    });
    await page.route("**/search/*.json", async (route) => {
      await held;
      await route.continue();
    });
    // Pictures are taken when the site goes online. Here the piece that is meant has one in any case.
    await page.route("**/search/components.json", async (route) => {
      await held;
      const response = await route.fetch();
      const rows = ((await response.json()) as NameRow[]).map(([id, title, words, tag, flags]) =>
        id === "menu" ? [id, title, words, tag, `${flags}p`] : [id, title, words, tag, flags],
      );
      await route.fulfill({ response, json: rows });
    });
    const picture = '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"/>';
    await page.route("**/pictures/menu-*.webp", (route) =>
      route.fulfill({ contentType: "image/svg+xml", body: picture }),
    );
    await page.goto(WRONG);
    const main = page.getByRole("main");
    await expect(main.getByText(WRONG)).toBeVisible();
    const before = await main.boundingBox();
    send();
    await expect(main.getByRole("status")).toHaveText("Did you mean Menu?");
    // The piece that was meant stands on the stage, which was as large without it.
    await expect(main.locator("[data-found] img").first()).toBeVisible();
    expect(await main.boundingBox()).toEqual(before);
  });

  test("still leads on when the names can't be fetched, and without script", async ({
    page,
    browser,
    baseURL,
  }) => {
    await page.route("**/search/*.json", (route) => route.abort());
    await page.goto(WRONG);
    await expect(page.getByRole("main").getByText(WRONG)).toBeVisible();
    await expect(page.getByRole("main").getByRole("status")).toBeEmpty();

    const context = await browser.newContext({
      javaScriptEnabled: false,
      ...(baseURL && { baseURL }),
    });
    const plain = await context.newPage();
    await plain.goto(WRONG);
    await expect(plain.getByRole("heading", { level: 1 })).toHaveText("Page not found");
    await plain.getByRole("main").getByRole("link", { name: "All components" }).click();
    await expect(plain).toHaveURL(/\/docs\/components\/$/);
    await context.close();
  });

  test("fits a small window with a long address and large text, in both directions", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(`/docs/${"a-page-that-somebody-linked-to".repeat(6)}/`);
    await expect(page.getByRole("main").locator("code")).toBeVisible();
    for (const dir of ["ltr", "rtl"]) {
      await page.evaluate((dir) => {
        document.documentElement.dir = dir;
        document.documentElement.style.fontSize = "200%";
      }, dir);
      expect(await tooWide(page), dir).toBe(false);
      // No button is cut, or wider than its place.
      const cut = await page.getByRole("main").evaluate((main) =>
        [...main.querySelectorAll("a, button")]
          .filter((el) => {
            const place = el.parentElement as HTMLElement;
            return (
              el.scrollWidth > el.clientWidth + 1 ||
              el.getBoundingClientRect().width > place.getBoundingClientRect().width + 1
            );
          })
          .map((el) => el.textContent),
      );
      expect(cut, dir).toEqual([]);
    }
  });
});

test("the head of a page says what it is, to search engines and to chats", async ({ page }) => {
  await page.goto("/docs/components/dialog/");
  const url = `${SITE_URL}/docs/components/dialog/`;
  await expect(page).toHaveTitle(/^React Dialog .+ \| Glowyx UI$/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", url);
  await expect(page.locator('link[type="text/markdown"]')).toHaveAttribute(
    "href",
    `${url}index.md`,
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\.jpg$/);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
    "content",
    "summary_large_image",
  );
  const data = await page.locator('script[type="application/ld+json"]').first().textContent();
  const [trail] = JSON.parse(data ?? "{}")["@graph"];
  expect(trail.itemListElement.at(-1)).toMatchObject({ name: "Dialog" });
});

test("a page is there as Markdown, and llms.txt and the sitemap lead to it", async ({
  request,
}) => {
  const get = async (path: string) => {
    const answer = await request.get(path);
    expect(answer.status(), path).toBe(200);
    return answer.text();
  };
  expect(await get("/docs/components/dialog/index.md")).toMatch(/^# Dialog\n/);
  expect(await get("/docs/getting-started/index.md")).toMatch(/^# Getting started\n/);
  expect(await get("/sitemap.xml")).toContain(`<loc>${SITE_URL}/docs/components/dialog/</loc>`);
  expect(await get("/llms.txt")).toContain(`${SITE_URL}/docs/components/index.md`);
});

test("the address of the docs leads to their first page, without script too", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    ...(baseURL && { baseURL }),
  });
  const page = await context.newPage();
  await page.goto("/docs/");
  await expect(page).toHaveURL(/\/docs\/getting-started\/$/);
  await context.close();
});

test("the end of a piece's page fits a small window with large text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/docs/components/dialog/");
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  const foot = page.getByRole("list", { name: "About this page" });
  await foot.scrollIntoViewIfNeeded();
  await expect(foot.getByRole("link", { name: "This page as Markdown" })).toBeVisible();
  expect(await foot.evaluate((list) => list.scrollWidth <= list.clientWidth)).toBe(true);
});
