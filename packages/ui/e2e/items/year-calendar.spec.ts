import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("year-calendar");

const day = (page: Page, date: string) => page.locator(`[data-date="${date}"]`);
const months = (page: Page) => page.locator("[data-slot=year-calendar-month]");
/** How many months stand in the first row. */
const columns = (page: Page) =>
  months(page).evaluateAll((all) => {
    const tops = all.map((month) => Math.round(month.getBoundingClientRect().top));
    return tops.filter((top) => top === tops[0]).length;
  });
const isWider = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

test("changes its columns by its own width", { tag: "@engines" }, async ({ page }) => {
  await open(page, "InABox");
  for (const [width, count] of [
    [900, 4],
    [700, 3],
    [500, 2],
    [320, 1],
  ] as const) {
    await page.locator("#box").evaluate((box, width) => {
      box.style.width = `${width}px`;
    }, width);
    await expect.poll(() => columns(page)).toBe(count);
    const box = await day(page, "2026-07-14").boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(24);
    expect(box?.height).toBeGreaterThanOrEqual(24);
  }
});

test("the rows of months stay in line", async ({ page }) => {
  await open(page, "InABox");
  // February has four or five weeks and March six.
  const heights = await months(page).evaluateAll((all) =>
    all.map((month) => Math.round(month.getBoundingClientRect().height)),
  );
  expect(new Set(heights).size).toBe(1);
});

test("Tab, the arrows and Enter choose a range over two months", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "InABox");
  await day(page, "2026-01-31").click();
  await expect(day(page, "2026-01-31")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(day(page, "2026-02-01")).toBeFocused();
  // The dashed band of what Enter would choose.
  await expect(page.locator("[data-slot=year-calendar-range]")).toHaveCount(2);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(page.locator("[aria-selected=true]")).toHaveCount(3);
  await expect(page.locator("[data-date][tabindex='0']")).toHaveCount(1);
});

test("shows the range under the mouse", async ({ page }) => {
  await open(page, "InABox");
  await day(page, "2026-03-30").click();
  await day(page, "2026-04-02").hover();
  await expect(page.locator("[data-slot=year-calendar-range]")).toHaveCount(4);
  await page.locator("[data-slot=year-calendar-year]").hover();
  await expect(page.locator("[data-slot=year-calendar-range]")).toHaveCount(0);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 375, height: 700 } });

  test("stays at the top, and the year stays in sight", { tag: "@engines" }, async ({ page }) => {
    await page.clock.setFixedTime("2026-07-14T10:00:00Z");
    await open(page, "OnAPage");
    await expect(day(page, "2026-07-14")).toHaveAttribute("aria-current", "date");
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await day(page, "2026-07-14").scrollIntoViewIfNeeded();
    await expect(page.locator("[data-slot=year-calendar-year]")).toBeInViewport();
    expect(await isWider(page)).toBe(false);
  });

  test("opens at the present month when it is asked to", { tag: "@engines" }, async ({ page }) => {
    await page.clock.setFixedTime("2026-07-14T10:00:00Z");
    await open(page, "AtToday");
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(500);
    const title = await months(page).nth(6).boundingBox();
    const header = await page.locator("[data-slot=year-calendar-header]").boundingBox();
    if (!title || !header) throw new Error("not drawn");
    // Below the year, and not behind it.
    expect(title.y).toBeGreaterThanOrEqual(header.y + header.height);
    expect(title.y).toBeLessThan(80);
  });
});

test("scrolls nothing where the months stand side by side", async ({ page }) => {
  await page.clock.setFixedTime("2026-07-14T10:00:00Z");
  await open(page, "AtToday");
  await expect(day(page, "2026-07-14")).toBeVisible();
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test.describe("on paper", () => {
  // What is left of an A4 page between its margins.
  test.use({ viewport: { width: 718, height: 1000 } });

  test("has four months in a row on one page", async ({ page }) => {
    await open(page, "InABox");
    await page.locator("#box").evaluate((box) => {
      box.style.width = "auto";
    });
    await page.emulateMedia({ media: "print" });
    await expect.poll(() => columns(page)).toBe(4);
    expect(await isWider(page)).toBe(false);
    const box = await page.getByRole("group", { name: "Year" }).boundingBox();
    expect(box?.height).toBeLessThan(1000);
    await expect(page.getByRole("button", { name: "Next year" })).toBeHidden();
  });
});

test("typing beside it changes nothing in it", async ({ page }) => {
  await open(page, "BesideAField");
  const changes = await page.evaluate(async () => {
    const seen: MutationRecord[] = [];
    const calendar = document.querySelector("[data-slot=year-calendar]");
    const field = document.querySelector("input");
    if (!calendar || !field) throw new Error("not drawn");
    new MutationObserver((records) => seen.push(...records)).observe(calendar, {
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    });
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    for (let i = 1; i <= 20; i += 1) {
      setValue?.call(field, "a".repeat(i));
      field.dispatchEvent(new Event("input", { bubbles: true }));
      await new Promise(requestAnimationFrame);
    }
    return seen.length;
  });
  await expect(page.getByRole("textbox")).toHaveValue("a".repeat(20));
  expect(changes).toBe(0);
});
