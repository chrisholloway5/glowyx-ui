import { expect, type Page, test } from "@playwright/test";
import { leastContrast } from "./least-contrast.js";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const tag = "@engines";
const show = { id: "site-header-over-hero", show: "block" };

const bar = (page: Page) => page.locator("[data-slot=navbar]");
const isOver = (page: Page) => bar(page).evaluate((el) => el.hasAttribute("data-over"));
const scrollTo = (page: Page, y: number) => page.evaluate((to) => window.scrollTo(0, to), y);
/** Where the picture ends, from the top of the page. */
const endOfPicture = (page: Page) =>
  page
    .locator("#picture")
    .evaluate((el) => Math.round(el.getBoundingClientRect().bottom + window.scrollY));

/** Pictures are elements, and props are JSON: the drawing gets one colour. */
const paint = (page: Page, colour: string) =>
  page.evaluate((fill) => {
    const drawing = document.querySelector("#picture [role=img]");
    if (!drawing) throw new Error("No picture");
    drawing.innerHTML = `<rect width="100%" height="100%" fill="${fill}"/>`;
  }, colour);

async function open(page: Page, width: number, height: number, props = {}) {
  await page.setViewportSize({ width, height });
  await openPiece(page, show, { props });
}

for (const height of [500, 900]) {
  test(`turns solid when the picture has gone, in a window of ${height}`, { tag }, async ({
    page,
  }) => {
    await open(page, 1280, height);
    const end = await endOfPicture(page);
    expect(await isOver(page)).toBe(true);
    await scrollTo(page, end - 64 - 20);
    await page.evaluate(() => window.probes.frames(3));
    expect(await isOver(page)).toBe(true);
    await scrollTo(page, end - 64 + 4);
    await expect.poll(() => isOver(page)).toBe(false);
    await scrollTo(page, 0);
    await expect.poll(() => isOver(page)).toBe(true);
  });
}

test("changes its colours and moves nothing", { tag }, async ({ page }) => {
  await open(page, 1280, 700);
  const places = () =>
    bar(page).evaluate((el) =>
      Array.from(el.querySelectorAll("a"), (link) => {
        const { left, top, width } = link.getBoundingClientRect();
        return [left, top, width].map(Math.round);
      }),
    );
  const before = await places();
  await scrollTo(page, await endOfPicture(page));
  await expect.poll(() => isOver(page)).toBe(false);
  expect(await places()).toEqual(before);
});

test("can be read on a white and on a black picture, and on the page", async ({ page }) => {
  const words = () => [
    bar(page).getByRole("link", { name: "Reserves" }),
    bar(page).getByRole("link", { name: "Shop" }),
    bar(page).locator("[data-slot=navbar-brand]"),
  ];
  for (const [tone, colour] of [
    ["light", "#fff"],
    ["dark", "#000"],
  ] as const) {
    await open(page, 1280, 700, { tone });
    await paint(page, colour);
    for (const word of words()) {
      expect(await leastContrast(page, word)).toBeGreaterThanOrEqual(4.5);
    }
    await scrollTo(page, await endOfPicture(page));
    await expect.poll(() => isOver(page)).toBe(false);
    await page.waitForTimeout(300);
    for (const word of words()) {
      expect(await leastContrast(page, word)).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test("is solid at once with its menu open, on a phone", { tag }, async ({ page }) => {
  await open(page, 390, 800);
  await expect(bar(page).getByRole("link", { name: "Reserves" })).toBeHidden();
  await bar(page).getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("dialog").getByRole("link", { name: "Reserves" })).toBeVisible();
  expect(await isOver(page)).toBe(false);
  await page.keyboard.press("Escape");
  await expect.poll(() => isOver(page)).toBe(true);
  await expect(bar(page).getByRole("button", { name: "Menu" })).toBeFocused();
});

test("lets a press just below it through to the page", { tag }, async ({ page }) => {
  await open(page, 1280, 700);
  const hit = await page.evaluate(() => document.elementFromPoint(640, 75)?.closest("header"));
  expect(hit).toBeNull();
});

test("takes its room on a page without a picture", { tag }, async ({ page }) => {
  await open(page, 1280, 700, { over: null });
  const height = (await bar(page).boundingBox())?.height ?? 0;
  const top = await page.locator("#returned").evaluate((el) => el.getBoundingClientRect().top);
  expect(top).toBeGreaterThanOrEqual(Math.floor(height));
});

test("is solid where the picture isn't found", { tag }, async ({ page }) => {
  await open(page, 1280, 700);
  await page.locator("#picture").evaluate((el) => el.removeAttribute("id"));
  // It looks for the picture again when its own size changes.
  await page.setViewportSize({ width: 1200, height: 700 });
  await expect.poll(() => isOver(page)).toBe(false);
});

test("is solid from the start in forced colours", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await open(page, 1280, 700);
  const ground = await bar(page).evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(ground).toMatch(/^rgb\(/);
});

test("has all links without scripts, readable down the page", { tag }, async ({
  browser,
  page,
}) => {
  await open(page, 390, 800);
  const plain = await withoutScripts(browser, page);
  for (const name of ["Reserves", "Help", "Events", "Shop", "Give"]) {
    await expect(bar(plain).getByRole("link", { name })).toBeVisible();
  }
  await expect(bar(plain).getByRole("button", { name: "Menu" })).toBeHidden();
  await plain.context().close();
});
