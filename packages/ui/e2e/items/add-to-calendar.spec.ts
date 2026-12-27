import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("add-to-calendar");
const engines = { tag: "@engines" };

const button = (page: Page) => page.getByRole("button", { name: "Add to calendar" });
/** What is saved after a press on Enter. */
const save = async (page: Page) => {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.keyboard.press("Enter"),
  ]);
  return {
    name: download.suggestedFilename(),
    text: String(await readFile(await download.path())),
  };
};

test("saves a file with the right moments, and the focus stays", engines, async ({ page }) => {
  await open(page, "File");
  await button(page).focus();
  const { name, text } = await save(page);
  expect(name).toBe("reading.ics");
  // Seven in the evening in London, in summer.
  expect(text).toContain("DTSTART:20990516T180000Z\r\nDTEND:20990516T203000Z");
  expect(text).toContain("LOCATION:Room 2");
  await expect(button(page)).toBeFocused();
  await expect(page.getByRole("status")).toHaveText("Calendar file saved");
});

test("the menu goes by the keys, and has the file first", engines, async ({ page }) => {
  await open(page, "WithMenu");
  await button(page).focus();
  await page.keyboard.press("Enter");
  const items = page.getByRole("menuitem");
  await expect(items.first()).toBeFocused();
  await expect(items).toHaveCount(5);
  const { name } = await save(page);
  expect(name).toBe("reading.ics");
  await expect(page.getByRole("menu")).toBeHidden();
  await expect(button(page)).toBeFocused();
});

test("a calendar on the web opens in a tab of its own", async ({ page, context }) => {
  await context.route(/^https:/, (route) => route.fulfill({ body: "A calendar" }));
  await open(page, "WithMenu");
  await button(page).click();
  const [tab] = await Promise.all([
    context.waitForEvent("page"),
    page.getByRole("menuitem", { name: "Google Calendar (opens in a new tab)" }).click(),
  ]);
  const { hostname, searchParams } = new URL(tab.url());
  expect(hostname).toBe("calendar.google.com");
  expect(searchParams.get("dates")).toBe("20990516T180000Z/20990516T203000Z");
  expect(await tab.evaluate(() => window.opener)).toBeNull();
  await expect(page.getByRole("menu")).toBeHidden();
});

test("a file on the server needs no script", engines, async ({ page }) => {
  await open(page, "OnServer", { hydrate: "never" });
  const link = page.locator("a[download]");
  await expect(link).toHaveText(/Add to calendar/);
  await expect(link).toHaveAttribute("href", /^data:text\/calendar/);
});

test("nothing moves when the browser finds that it is over", async ({ page }) => {
  const boxes = () =>
    page.locator("[data-slot=add-to-calendar], [data-testid=beside]").evaluateAll((all) =>
      all.map((each) => {
        const { x, y, width, height } = each.getBoundingClientRect();
        return [x, y, width, height].map(Math.round);
      }),
    );
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 700 });
    await open(page, "Over", { hydrate: "never" });
    await expect(button(page)).toBeEnabled();
    const before = await boxes();
    await open(page, "Over");
    await expect(page.getByRole("button", { name: "This event is over" })).toBeDisabled();
    expect(await boxes(), `${width}px`).toEqual(before);
  }
});

test("long words go on in a second line, on a narrow page", engines, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, "LongWords");
  const word = page.locator("[data-slot=add-to-calendar-word]");
  const box = await page.locator("[data-slot=add-to-calendar]").boundingBox();
  const inside = await word.boundingBox();
  expect(box?.height ?? 0).toBeGreaterThan(50);
  expect(inside?.y ?? 0).toBeGreaterThan(box?.y ?? 999);
  expect((inside?.y ?? 0) + (inside?.height ?? 999)).toBeLessThan(
    (box?.y ?? 0) + (box?.height ?? 0),
  );
  expect(await word.evaluate((each) => each.scrollWidth - each.clientWidth)).toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`the menu stays on a page of 320 pixels, ${dir}`, engines, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await open(page, "WithMenu", { dir });
    await button(page).click();
    const menu = await page.getByRole("menu").boundingBox();
    expect(menu?.x ?? -1).toBeGreaterThanOrEqual(0);
    expect((menu?.x ?? 0) + (menu?.width ?? 999)).toBeLessThanOrEqual(320);
    const out = await page
      .getByRole("menuitem")
      .evaluateAll((all) =>
        all
          .filter((each) => each.scrollWidth > each.clientWidth + 1)
          .map((each) => each.textContent),
      );
    expect(out).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
}
