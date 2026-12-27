import { expect, type Page, test } from "@playwright/test";
import { blockFromServer } from "./block-from-server.js";
import { openPiece } from "./page.js";

const show = { id: "site-header-shop", show: "block" };
const fromServer = blockFromServer("site-header-shop");
const names = [
  "Bowls and mugs",
  "Lamps",
  "Blankets and linen",
  "Chairs",
  "From the kitchen",
  "Garden and outdoors",
  "Clothes, shoes and bags",
];

const header = (page: Page) => page.locator("header");
const row = (page: Page) => page.getByRole("navigation", { name: "Departments" });
const search = (page: Page) => page.getByRole("combobox", { name: "Search the shop" });
const away = (page: Page) => page.locator("header[data-away]");
const top = async (page: Page, selector: string) =>
  Math.round((await page.locator(selector).first().boundingBox())?.y ?? Number.NaN);

async function scrollTo(page: Page, y: number) {
  await page.evaluate((to) => window.scrollTo({ top: to, behavior: "instant" }), y);
}

test("has every department at every width: in the row, under More or in the sheet", async ({
  page,
}) => {
  await openPiece(page, show);
  for (const width of [768, 900, 1024, 1280, 1600]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(page.getByRole("button", { name: "Menu" })).toBeHidden();
    await expect
      .poll(async () => {
        const shown = (await row(page).locator("ul > li:visible").allInnerTexts()).map((word) =>
          word.trim(),
        );
        const inRow = shown.filter((word) => names.includes(word));
        const under = shown.includes("More")
          ? await page.locator("[data-slot=navigation-menu-more-item] > p").allTextContents()
          : [];
        return [...inRow, ...under];
      }, `${width}`)
      .toEqual(names);
    await expect(header(page).getByRole("link", { name: "Sale" }), `${width}`).toBeVisible();
  }
  for (const width of [320, 390, 767]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(page.getByRole("button", { name: "Menu" }), `${width}`).toBeVisible();
    await expect(search(page), `${width}`).toHaveCount(1);
  }
  await page.getByRole("button", { name: "Menu" }).click();
  const sheet = page.getByRole("dialog");
  for (const name of names) await expect(sheet.getByRole("button", { name })).toBeVisible();
  await sheet.getByRole("button", { name: "Lamps" }).click();
  await expect(sheet.getByRole("link", { name: "Reading lamps" })).toBeVisible();
  await expect(sheet.getByRole("link", { name: "Account" })).toBeVisible();
});

for (const width of [390, 1280]) {
  test(`takes the second row away on the way down at ${width} px, and moves nothing`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    await openPiece(page, show);
    const height = (await header(page).boundingBox())?.height;
    const first = (await header(page).locator("> div").first().boundingBox())?.height ?? 0;
    // While its own place in the page is still in sight, there would be a gap.
    await scrollTo(page, 40);
    await page.waitForTimeout(250);
    await expect(away(page)).toHaveCount(0);

    await scrollTo(page, 600);
    await expect(away(page)).toHaveCount(1);
    const words = await top(page, "h2");
    await expect
      .poll(async () => {
        const second = await header(page).locator("> div").nth(1).boundingBox();
        return Math.round((second?.y ?? 0) + (second?.height ?? 0)) <= Math.round(first);
      })
      .toBe(true);
    expect((await header(page).boundingBox())?.height).toBe(height);
    expect(await top(page, "h2")).toBe(words);
    // What is seen in its place can be pressed.
    const under = await page.evaluate(
      (y) => document.elementFromPoint(innerWidth / 2, y)?.closest("header") === null,
      first + 10,
    );
    expect(under).toBe(true);

    await scrollTo(page, 560);
    await expect(away(page)).toHaveCount(0);
    await expect(width === 390 ? search(page) : row(page)).toBeInViewport({ ratio: 1 });
  });
}

test("keeps the second row while somebody is in it", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await openPiece(page, show);
  const lamps = page.getByRole("button", { name: "Lamps" });
  // An open panel would be left hanging in the page.
  await lamps.click();
  await expect(page.getByRole("link", { name: "Reading lamps" })).toBeVisible();
  await scrollTo(page, 600);
  await page.waitForTimeout(250);
  await expect(away(page)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("link", { name: "Reading lamps" })).toBeHidden();

  // With the keys it comes back when the focus gets there.
  await scrollTo(page, 0);
  await search(page).focus();
  await scrollTo(page, 600);
  await expect(away(page)).toHaveCount(1);
  if (browserName === "webkit") return;
  for (let press = 0; press < 5; press++) {
    if (await lamps.evaluate((button) => button === document.activeElement)) break;
    await page.keyboard.press("Tab");
  }
  await expect(lamps).toBeFocused();
  await expect(away(page)).toHaveCount(0);
  await expect(lamps).toBeInViewport({ ratio: 1 });
});

for (const width of [390, 1280]) {
  test(`leaves the page where it is when the keys go into the header at ${width} px`, async ({
    page,
    browserName,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    await openPiece(page, show);
    await scrollTo(page, 500);
    await expect(away(page)).toHaveCount(1);
    // Safari leaves out links, unless somebody has set it otherwise.
    const stops = `button:visible, input:visible${browserName === "webkit" ? "" : ", a:visible"}`;
    const last = header(page).locator(stops).last();
    for (let press = 0; press < 16; press++) {
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => window.scrollY), `press ${press + 1}`).toBe(500);
      if (await last.evaluate((element) => element === document.activeElement)) return;
    }
    throw new Error("The keys never came to the end of the header");
  });
}

for (const width of [390, 1280]) {
  test(`leaves the page where it is while somebody types in the search at ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    await openPiece(page, show);
    // Tab, and then the mouse at another place: what was noted for the key is over.
    await page.keyboard.press("Tab");
    await scrollTo(page, 540);
    await expect(away(page)).toHaveCount(1);
    await scrollTo(page, 500);
    await expect(away(page)).toHaveCount(0);
    // A click by its name would bring the field into view first, in WebKit by moving the page.
    const field = await search(page).boundingBox();
    await page.mouse.click((field?.x ?? 0) + 60, (field?.y ?? 0) + 20);
    await expect(search(page)).toBeFocused();
    for (const letter of "lamp") {
      await page.keyboard.press(letter);
      expect(await page.evaluate(() => window.scrollY), letter).toBe(500);
    }
    await expect(page.getByRole("option").first()).toBeVisible();
    expect(await page.evaluate(() => window.scrollY)).toBe(500);
  });
}

test("takes its suggestions away with the field when a phone is turned to its side", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPiece(page, show);
  await search(page).click();
  await search(page).pressSequentially("bowl");
  await expect(page.getByRole("option").first()).toBeVisible();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.getByRole("option")).toHaveCount(0);
  await scrollTo(page, 600);
  await expect(away(page)).toHaveCount(1);
});

test("keeps room to type at the narrowest width with one row, with text twice as large", async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await openPiece(page, show);
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  // Enough for a word of six letters.
  await expect
    .poll(() =>
      search(page).evaluate((input) => {
        const { paddingLeft, paddingRight } = getComputedStyle(input);
        return input.clientWidth - Number.parseFloat(paddingLeft) - Number.parseFloat(paddingRight);
      }),
    )
    .toBeGreaterThan(90);
});

test("has one line below it when there are no departments", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await openPiece(page, show, { props: { departments: [], sale: null } });
  const first = await header(page).locator("> div").first().boundingBox();
  expect((await header(page).boundingBox())?.height).toBe(first?.height);
  // Alone in the row, the sale stands level with the logo.
  await openPiece(page, show, { props: { departments: [] } });
  const left = (name: string) =>
    header(page)
      .locator("a:visible", { hasText: name })
      .evaluate((link) => {
        const words = document.createRange();
        words.selectNodeContents(link);
        return Math.round(words.getBoundingClientRect().left);
      });
  expect(Math.abs((await left("Sale")) - (await left("Pellwick")))).toBeLessThanOrEqual(2);
});

test("lets what is jumped to clear both rows, whichever are there", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await openPiece(page, show);
  const height = (await header(page).boundingBox())?.height ?? 0;
  await scrollTo(page, 900);
  await expect(away(page)).toHaveCount(1);
  const jump = () =>
    page.evaluate(() => {
      const title = document.querySelectorAll("h2")[0] as HTMLElement;
      title.scrollIntoView({ block: "start", behavior: "instant" });
      return Math.round(title.getBoundingClientRect().top);
    });
  expect(await jump()).toBeGreaterThanOrEqual(height);
  await expect(away(page)).toHaveCount(0);
  expect(await jump()).toBeGreaterThanOrEqual(height);
});

test("suggests goods and places, and leads there with the keys", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show);
  await search(page).click();
  await search(page).pressSequentially("lamp");
  const options = page.getByRole("option");
  await expect(options.filter({ hasText: "Reading lamp" }).first()).toBeVisible();
  await expect(options.last()).toHaveText("All results for “lamp”");
  await expect(options.first()).toHaveAttribute("href", /^\/goods\//);
  await page.keyboard.press("ArrowDown");
  await Promise.all([
    page.waitForRequest((request) => /\/goods\/[a-z-]+$/.test(request.url())),
    page.keyboard.press("Enter"),
  ]);
});

test("Enter alone leads to all results, on a phone too", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show);
  await search(page).click();
  await search(page).pressSequentially("submarine & co");
  await expect(page.getByRole("option")).toHaveText(["All results for “submarine & co”"]);
  await Promise.all([
    page.waitForRequest((request) => {
      const { pathname, searchParams } = new URL(request.url());
      return pathname === "/search" && searchParams.get("q") === "submarine & co";
    }),
    page.keyboard.press("Enter"),
  ]);
});

test("without scripts it has a search and a link to each department, and nothing that does nothing", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await fromServer(page, { hydrate: "never" });
    for (const name of [...names, "Sale", "Account"]) {
      await expect(
        header(page).locator("a:visible", { hasText: name }).first(),
        name,
      ).toBeVisible();
    }
    await expect(header(page).locator("button:visible")).toHaveCount(0);
    await expect(search(page)).toHaveCount(1);
    await expect(header(page)).toHaveCSS("position", "relative");
  }
  await search(page).fill("lamp");
  await Promise.all([
    page.waitForRequest((request) => new URL(request.url()).search === "?q=lamp"),
    page.keyboard.press("Enter"),
  ]);
  await context.close();
});

test("has its height from the first frame on", async ({ page }) => {
  await page.addInitScript(() => {
    const seen = new Set<number>();
    Object.assign(window, { heights: () => [...seen] });
    const look = () => {
      const header = document.querySelector("header");
      if (header) seen.add(Math.round(header.getBoundingClientRect().height));
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  for (const width of [390, 800, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await fromServer(page, { hydrate: 300 });
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "");
    await page.waitForTimeout(300);
    const heights = await page.evaluate(() =>
      (window as unknown as { heights: () => number[] }).heights(),
    );
    expect(heights, `${width}`).toHaveLength(1);
  }
});
