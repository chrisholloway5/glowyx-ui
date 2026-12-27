import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const tag = "@engines";
const show = { id: "events-page", show: "block" };

const days = (page: Page) => page.locator("[data-day]");
const row = (page: Page, id: string) => page.locator(`li[data-event=${id}]`);
const chip = (page: Page, name: string) => page.getByRole("checkbox", { name, exact: true });
const count = (page: Page) => page.getByRole("status").filter({ hasText: /^\d+ events?/ });

async function open(page: Page, width: number, height: number, props = {}) {
  await page.setViewportSize({ width, height });
  await openPiece(page, show, { props });
}

/** Loads the page again, as somebody does who was sent its address. */
async function again(page: Page) {
  await page.reload();
  await page.locator("html[data-ready]").waitFor({ state: "attached" });
}

for (const timezoneId of ["Pacific/Auckland", "America/Los_Angeles"]) {
  test.describe(() => {
    test.use({ timezoneId });
    test(`opens on the place's own day for a reader in ${timezoneId}`, { tag }, async ({
      page,
    }) => {
      await open(page, 1280, 900);
      await expect(days(page).first()).toHaveAttribute("data-day", "2027-03-12");
      await expect(row(page, "brass").first()).toContainText("19:30 to 21:45");
      // Half past midnight stands under the evening that it belongs to.
      const friday = page.locator("section", { has: page.locator('[data-day="2027-03-12"]') });
      await expect(friday.last().locator("li[data-event=lamp-room]")).toContainText(
        "In the night to Saturday",
      );
    });
  });
}

test("keeps the calendar and the day in sight beside a long list", { tag }, async ({ page }) => {
  await open(page, 1280, 800);
  const calendar = page.getByRole("grid").first();
  await expect(calendar).toBeVisible();
  await expect(page.getByRole("button", { name: /^Filters/ })).toBeHidden();
  const list = row(page, "council").first();
  await list.evaluate((element) => {
    window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - 200);
  });
  await expect(calendar).toBeInViewport({ ratio: 0.9 });
  const heading = page.locator('[data-day="2027-03-16"]');
  await expect(heading).toBeInViewport({ ratio: 0.9 });
});

test("a day chosen far down in the calendar starts the list there, at its top", {
  tag,
}, async ({ page }) => {
  await open(page, 1280, 800);
  await row(page, "council")
    .first()
    .evaluate((element) => {
      window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - 200);
    });
  await page
    .getByRole("gridcell")
    .getByRole("button", { name: /18 March/ })
    .click();
  await expect(days(page).first()).toHaveAttribute("data-day", "2027-03-18");
  await expect(days(page).first()).toBeInViewport({ ratio: 1 });
  const top = async () => (await days(page).first().boundingBox())?.y ?? -1;
  await expect.poll(top).toBeGreaterThanOrEqual(0);
  await expect.poll(top).toBeLessThan(60);
  await expect.poll(() => page.url()).toContain("day=2027-03-18");
});

test("has the choice in the address, for the friend who is sent it", { tag }, async ({ page }) => {
  await open(page, 390, 760);
  await chip(page, "This weekend").click();
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Filters" });
  await sheet.getByRole("checkbox", { name: "Making and mending" }).click();
  await sheet.getByRole("button", { name: /^Show \d+ events?$/ }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByRole("button", { name: "Filters (1)" })).toBeFocused();
  await expect(days(page)).toHaveCount(1);
  await expect.poll(() => page.url()).toContain("when=weekend");
  await expect.poll(() => page.url()).toContain("kind=making");
  await again(page);
  await expect(days(page)).toHaveCount(1);
  await expect(row(page, "repair")).toHaveCount(1);
  await expect(chip(page, "This weekend")).toBeChecked();
  await expect(page.getByRole("button", { name: "Filters (1)" })).toBeVisible();
});

for (const { width, part, below } of [
  { width: 390, part: "days", below: "[data-day]" },
  { width: 1280, part: "calendar", below: "[data-slot=native-select]" },
]) {
  test(`moves nothing as its ${part} come at ${width} px`, { tag }, async ({ page }) => {
    let letGo = () => {};
    const isWanted = new Promise<void>((goOn) => {
      letGo = goOn;
    });
    const asked: string[] = [];
    await open(page, width, 900);
    await page.route(/events-page-(days|calendar)/, async (route) => {
      asked.push(/events-page-(\w+)/.exec(route.request().url())?.[1] ?? "");
      await isWanted;
      await route.fallback();
    });
    await again(page);
    const next = page.locator(below).filter({ visible: true }).first();
    const at = async () => (await next.boundingBox())?.y ?? -1;
    const before = await at();
    await expect.poll(() => asked).toEqual([part]);
    letGo();
    await expect(page.getByRole("button", { name: /18 March/ }).first()).toBeVisible();
    expect((await at()) - before).toBeCloseTo(0, 0);
    expect(asked).toEqual([part]);
  });
}

test("says that the filters didn't come, and fetches them with the next press", { tag }, async ({
  page,
}) => {
  await open(page, 390, 760);
  await page.route(/events-page-sheet/, (route) => route.abort());
  const button = page.getByRole("button", { name: "Filters", exact: true });
  await button.click();
  await expect(
    page.getByText("The filters can’t be loaded. Press once more.").first(),
  ).toBeVisible();
  await expect(button).toBeFocused();
  await page.unroute(/events-page-sheet/);
  await button.click();
  await expect(page.getByRole("dialog", { name: "Filters" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
});

test("brings more days, and the focus goes to the first of them", { tag }, async ({ page }) => {
  await open(page, 390, 760);
  await expect(days(page)).toHaveCount(7);
  await page.getByRole("button", { name: "Show more days" }).click();
  await expect(days(page)).toHaveCount(14);
  await expect(days(page).nth(7)).toBeFocused();
  await expect(days(page).nth(7)).toBeInViewport({ ratio: 1 });
});

test("says that a day has nothing, and what comes next", { tag }, async ({ page }) => {
  await open(page, 1280, 900);
  await page
    .getByRole("gridcell")
    .getByRole("button", { name: /23 March/ })
    .click();
  await expect(days(page).first()).not.toHaveAttribute("data-day", "2027-03-23");
  await expect(page.getByText(/^Nothing on Tuesday 23 March\. The next is on /)).toBeVisible();
});

test("puts all dates of an event under it, and counts no cancelled one", { tag }, async ({
  page,
}) => {
  await open(page, 1280, 900);
  const before = await count(page).textContent();
  const shown = await page.locator("li[data-event]").count();
  await expect(row(page, "bridge")).toContainText("Cancelled");
  await expect(row(page, "bridge").getByRole("link", { name: /^Book/ })).toHaveCount(0);
  expect(Number.parseInt(before ?? "", 10)).toBe(shown - 1);
  await page.getByRole("radio", { name: "By event" }).click();
  await expect(row(page, "repair")).toHaveCount(1);
  await row(page, "repair")
    .getByRole("button", { name: /more ?: Repair café$/ })
    .click();
  await expect(row(page, "repair").getByRole("listitem").nth(4)).toBeFocused();
});

test("is as wide as a small phone, with buttons for a thumb", { tag }, async ({ page }) => {
  await open(page, 320, 700);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(wide).toBe(320);
  const book = page.getByRole("link", { name: /^Book: Estuary Brass/ }).first();
  expect((await book.boundingBox())?.height).toBeGreaterThanOrEqual(44);
});

test("keeps the words of its links in their buttons where the text is twice as large", {
  tag,
}, async ({ page }) => {
  await open(page, 390, 844);
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  for (const name of [/^All events in your calendar/, /^More about it/]) {
    const link = page.getByRole("link", { name }).filter({ visible: true }).first();
    await expect(link).toBeVisible();
    const over = await link.evaluate((element) => element.scrollWidth - element.clientWidth);
    expect(over).toBeLessThanOrEqual(0);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("is a plain list without scripts, and has no button that does nothing", { tag }, async ({
  browser,
  page,
}) => {
  await open(page, 1280, 900);
  const plain = await withoutScripts(browser, page);
  await expect(plain.locator("[data-day]")).toHaveCount(7);
  await expect(plain.getByRole("link", { name: /^Book: Estuary Brass/ }).last()).toBeVisible();
  await expect(plain.getByRole("button")).toHaveCount(0);
  await expect(plain.getByRole("checkbox")).toHaveCount(0);
  await plain.context().close();
});
