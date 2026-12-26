import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("notification-center");
const everywhere = { tag: "@engines" };

const bell = (page: Page) => page.locator("[data-slot=notification-center-trigger]");
const dialog = (page: Page) => page.getByRole("dialog", { name: "Notifications" });
const body = (page: Page) => page.locator("[data-slot=notification-center-body]");
const title = (page: Page) => page.getByRole("heading", { name: "Notifications" });
const mark = (page: Page) => page.locator("[data-slot=indicator-mark]");
const link = (page: Page, name: string) => page.getByRole("link", { name: new RegExp(`${name}$`) });
const tab = (page: Page, name: string) => page.getByRole("tab", { name: new RegExp(`^${name}`) });
const top = (page: Page) => body(page).evaluate((element) => element.scrollTop);

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
}

/** It has faded or slid in: from then on it has its place and its size. */
async function drawn(page: Page) {
  await expect(dialog(page)).toBeVisible();
  const moves = (element: Element) =>
    element.matches("[data-starting-style]") || element.getAnimations().length > 0;
  await expect.poll(() => dialog(page).evaluate(moves)).toBe(false);
}
async function openBell(page: Page) {
  await bell(page).click();
  await drawn(page);
}

test("the number goes as it opens, and the rows stay unread", everywhere, async ({ page }) => {
  await open(page, "Auto");
  await expect(bell(page)).toHaveAccessibleName("Notifications, 3 new");
  await expect(mark(page)).toHaveText("3");
  await openBell(page);
  await expect(bell(page)).toHaveAccessibleName("Notifications");
  await expect(mark(page)).toHaveCount(0);
  await expect(link(page, "Message 0")).toHaveAccessibleName("Unread Message 0");
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
  await expect(bell(page)).toBeFocused();
});

test("Enter after opening does nothing by accident", everywhere, async ({ page }) => {
  await open(page, "Auto");
  await bell(page).focus();
  await page.keyboard.press("Enter");
  await drawn(page);
  await expect(title(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  await expect(page.getByTestId("all-read")).toHaveText("false");
  await expect(dialog(page)).toBeVisible();
  // The next stop is the first button.
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Mark all as read" })).toBeFocused();
});

test("a popover of 24rem that keeps to four fifths of the screen", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 500 });
  await open(page, "Auto");
  await openBell(page);
  const window = await box(dialog(page));
  expect(window.width).toBeCloseTo(384, 0);
  expect(window.height).toBeLessThanOrEqual(400.5);
  const button = await box(bell(page));
  // Its right edge is that of the bell.
  expect(Math.abs(window.x + window.width - button.x - button.width)).toBeLessThan(1.5);
  // The list scrolls, and the two ends stay.
  const foot = await box(page.locator("[data-slot=notification-center-footer]"));
  expect(foot.y + foot.height).toBeLessThanOrEqual(window.y + window.height + 0.5);
  await body(page).hover();
  await page.mouse.wheel(0, 5000);
  await expect.poll(() => top(page)).toBeGreaterThan(500);
  await expect(title(page)).toBeInViewport();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("with two rows it is as high as they are", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 800 });
  await open(page, "Few");
  await openBell(page);
  expect((await box(dialog(page))).height).toBeLessThan(260);
  expect(await body(page).evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(0);
});

test("on a phone it is a sheet of nearly the whole height", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await open(page, "Few");
  await openBell(page);
  await expect(dialog(page)).toHaveAttribute("data-mode", "sheet");
  const sheet = await box(dialog(page));
  expect(sheet.x).toBeCloseTo(0, 0);
  expect(sheet.width).toBeCloseTo(375, 0);
  // The foot stands at the bottom of the phone, however few rows there are.
  const foot = await box(page.locator("[data-slot=notification-center-footer]"));
  expect(foot.y + foot.height).toBeGreaterThan(690);
  expect(foot.y + foot.height).toBeLessThan(701);
  expect(sheet.y).toBeGreaterThan(10);
  expect(sheet.y).toBeLessThan(60);
  await expect(title(page)).toBeFocused();
});

test("a popover on a phone fits, when that is wanted", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await open(page, "Popover");
  await openBell(page);
  await expect(dialog(page)).toHaveAttribute("data-mode", "popover");
  const window = await box(dialog(page));
  expect(window.x).toBeGreaterThanOrEqual(0);
  expect(window.x + window.width).toBeLessThanOrEqual(320);
});

test("a drawer closes by its button", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 600 });
  await open(page, "InDrawer");
  await openBell(page);
  const drawer = await box(dialog(page));
  expect(drawer.x).toBeCloseTo(0, 0);
  expect(drawer.height).toBeCloseTo(600, 0);
  await expect(title(page)).toBeFocused();
  await body(page).hover();
  await page.mouse.wheel(0, 5000);
  await expect.poll(() => top(page)).toBeGreaterThan(500);
  await expect(title(page)).toBeInViewport();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(bell(page)).toBeFocused();
});

for (const [name, story] of [
  ["popover", "Auto"],
  ["drawer", "InDrawer"],
] as const) {
  test(`a link in the ${name} leads there and closes it`, everywhere, async ({ page }) => {
    await open(page, story);
    await openBell(page);
    await link(page, "Message 1").click();
    await expect(page).toHaveURL(/#Message-1$/);
    await expect(dialog(page)).toHaveCount(0);
  });
}

test("Enter on a link closes it too", everywhere, async ({ page }) => {
  await open(page, "Auto");
  await openBell(page);
  await page.getByRole("link", { name: "All notifications" }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#all$/);
  await expect(dialog(page)).toHaveCount(0);
});

test("ten that arrive together are said once", everywhere, async ({ page }) => {
  await open(page, "Live");
  // All that is written into live regions from now on.
  await page.evaluate(() => {
    const said: string[] = [];
    Object.assign(window, { said });
    new MutationObserver((changes) => {
      for (const { target } of changes) {
        const region = (target instanceof Element ? target : target.parentElement)?.closest(
          "[role=status], [aria-live]",
        );
        if (region?.textContent) said.push(region.textContent);
      }
    }).observe(document.body, { childList: true, characterData: true, subtree: true });
  });
  const swings = () =>
    page
      .locator("[data-slot=notification-center-bell]")
      .evaluate((element) => element.getAnimations().length);
  await page.getByRole("button", { name: "Ten arrive" }).click();
  await expect(mark(page)).toHaveText(/\d/);
  expect(await swings()).toBe(1);
  await expect(mark(page)).toHaveText("10");
  const said = () => page.evaluate(() => (window as never as { said: string[] }).said);
  await expect.poll(said).toEqual(["10 new notifications"]);
});

test("with reduced motion the bell stays still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Live");
  await page.getByRole("button", { name: "Ten arrive" }).click();
  await expect(mark(page)).toHaveText("10");
  const swings = await page
    .locator("[data-slot=notification-center-bell]")
    .evaluate((element) => element.getAnimations().length);
  expect(swings).toBe(0);
});

test("what comes while it is open moves no row", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 500 });
  await open(page, "Live");
  await openBell(page);
  await body(page).evaluate((element) => {
    element.scrollTop = 200;
  });
  const before = await box(link(page, "Message 14"));
  await page.getByRole("button", { name: "One more" }).click();
  const offer = page.getByRole("button", { name: "Show 1 new" });
  await expect(offer).toBeVisible();
  expect(await box(link(page, "Message 14"))).toEqual(before);
  await offer.click();
  await expect(link(page, "Message 20")).toBeInViewport();
  await expect(mark(page)).toHaveCount(0);
});

test("the first ones load as it opens, and more near the end", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 500 });
  await open(page, "Tabbed");
  await page.evaluate(() => {
    window.answer = "wait";
  });
  await openBell(page);
  const waiting = page.locator("[data-slot=notification-center-waiting]");
  await expect(waiting).toBeVisible();
  await expect(page.getByText("Nothing new")).toBeHidden();
  // Grey rows hold the room meanwhile.
  const height = (await box(dialog(page))).height;
  await page.evaluate(() => {
    window.answer = undefined;
  });
  expect(height).toBeGreaterThan(300);
  await expect(link(page, "Message 9")).toBeAttached();
  await body(page).evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await expect(link(page, "Message 29")).toBeAttached({ timeout: 10_000 });
  await expect(body(page)).toHaveAttribute("data-state", "default");
  expect(await page.evaluate(() => window.requests)).toBe(3);
});

test("a request that failed can be made again", everywhere, async ({ page }) => {
  await open(page, "Tabbed");
  await page.evaluate(() => {
    window.answer = "fail";
  });
  await openBell(page);
  const again = page.getByRole("button", { name: "Try again" });
  await expect(again).toBeVisible();
  await expect(page.getByText("Nothing new")).toBeHidden();
  // It doesn't try again by itself.
  expect(await page.evaluate(() => window.requests)).toBe(1);
  await page.evaluate(() => {
    window.answer = undefined;
  });
  await again.click();
  await expect(link(page, "Message 9")).toBeAttached();
  await expect(again).toHaveCount(0);
});

test("each tab stays where it was until it closes", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 500 });
  await open(page, "Tabbed");
  await openBell(page);
  await tab(page, "Mentions").click();
  await expect(link(page, "mentions 0")).toBeVisible();
  await body(page).evaluate((element) => {
    element.scrollTop = 300;
  });
  await tab(page, "Everything").click();
  await expect(link(page, "team 0")).toBeInViewport();
  expect(await top(page)).toBe(0);
  await tab(page, "Mentions").click();
  await expect(link(page, "mentions 0")).toBeAttached();
  expect(await top(page)).toBe(300);
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
  await openBell(page);
  await tab(page, "Mentions").click();
  await expect(link(page, "mentions 0")).toBeInViewport();
  expect(await top(page)).toBe(0);
});

test("long tabs stay in a narrow sheet", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await open(page, "Tabbed");
  await openBell(page);
  const wide = await dialog(page).evaluate((element) => element.scrollWidth - element.clientWidth);
  expect(wide).toBeLessThanOrEqual(0);
  await tab(page, "Archive").click();
  await expect(page.getByText("Nothing new")).toBeVisible();
});

test(
  "without a window the parts make a page that scrolls as a whole",
  everywhere,
  async ({ page }) => {
    await open(page, "AsPage");
    await expect(page.getByRole("heading", { level: 1, name: "Inbox" })).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(await body(page).evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(
      0,
    );
    await page.getByText("The end").scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  },
);
