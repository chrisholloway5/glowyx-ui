import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("activity-feed");

// The day the entries of the scenes are from. After the first picture the browser's own clock counts.
test.beforeEach(({ page }) => page.clock.setFixedTime("2026-12-24T12:00:00Z"));

const part = (page: Page | Locator, slot: string) => page.locator(`[data-slot=${slot}]`);
const rows = (page: Page) => part(page, "activity-item");
const row = (page: Page, name: string) =>
  rows(page).filter({ has: page.getByText(name, { exact: true }) });
const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("it isn't drawn");
  return box;
};
/** Without scrolling, which a click might do. */
const press = (button: Locator) => button.evaluate((button: HTMLElement) => button.click());

test("a run opens with the keyboard, and what is folded is not on the way", async ({ page }) => {
  await open(page, "Runs");
  const run = page.getByRole("button", { name: "4 files" });
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Ana Silva" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(run).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Entry 60" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");

  await page.keyboard.press("Enter");
  await expect(run).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "header.tsx" })).toBeFocused();
  await expect(part(page, "activity-run").getByRole("listitem")).toHaveCount(4);
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Space");
  await expect(run).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("link", { name: "header.tsx" })).toBeHidden();
});

for (const width of [320, 900]) {
  test(`at ${width}px nothing moves when the words take the place of the dates`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const places = () =>
      page
        .locator("[data-slot=activity-item], [data-slot=day-heading], [data-slot=show-more], p")
        .evaluateAll((parts) =>
          parts.map((part) => {
            const { y, height } = part.getBoundingClientRect();
            return `${part.getAttribute("data-slot") ?? part.textContent} ${y} ${height}`;
          }),
        );
    await open(page, "Arrival", { hydrate: "never" });
    const day = part(page, "day-heading-day").first();
    await expect(day).toHaveText("24 December 2026");
    // Two long values, and a button for each from the start.
    await expect(part(page, "show-more").getByText("Show more")).toHaveCount(2);
    const before = await places();
    await open(page, "Arrival");
    await expect(day).toHaveText("Today");
    expect(await places()).toEqual(before);
  });
}

for (const scene of ["InBox", "InPage"]) {
  test(`${scene}: what somebody reads stays where it is while entries come in above it`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 500 });
    await open(page, scene);
    const add = page.getByRole("button", { name: "Add three" });
    const read = row(page, "Entry 20");
    await read.scrollIntoViewIfNeeded();
    const { y } = await boxOf(read);
    for (const count of [3, 6]) {
      await press(add);
      await expect(rows(page)).toHaveCount(60 + count);
      // One more frame, in which a browser would put its own correction on top.
      await page.evaluate(() => new Promise((next) => requestAnimationFrame(next)));
      expect(Math.abs((await boxOf(read)).y - y)).toBeLessThan(1);
    }
  });
}

test("at the top one sees them come, and they fade in once", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "InBox");
  await page.evaluate(() => {
    // Read in the moment they come in.
    const list = document.querySelector("[data-slot=timeline]") as Element;
    new MutationObserver(() => {
      document.documentElement.dataset.fading ??= [...list.children]
        .map((row) => row.getAnimations().length)
        .slice(0, 5)
        .join(" ");
    }).observe(list, { childList: true });
  });
  await press(page.getByRole("button", { name: "Add three" }));
  await expect(row(page, "New 3")).toBeInViewport();
  expect(await page.locator("[data-box]").evaluate((box) => box.scrollTop)).toBe(0);
  await expect(page.locator("html")).toHaveAttribute("data-fading", "1 1 1 0 0");
  await expect(rows(page).first()).toHaveCSS("opacity", "1");
});

test("they don't fade for somebody who wants less motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "InBox");
  await press(page.getByRole("button", { name: "Add three" }));
  await expect(rows(page)).toHaveCount(63);
  await expect(rows(page).first()).toHaveCSS("transition-property", "none");
  await expect(rows(page).first()).toHaveCSS("opacity", "1");
});

test("a keyboard goes on from Load more to the first entry it brought, whatever day that is", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Pages");
  const more = page.getByRole("button", { name: "Load more" });
  await expect(rows(page)).toHaveCount(2);
  // B and C are one run, which D joins. So the next line of its own is E.
  await more.focus();
  await page.keyboard.press("Enter");
  await expect(row(page, "E")).toBeFocused();
  await expect(rows(page)).toHaveCount(3);
  await expect(page.getByRole("button", { name: "3 files" })).toBeVisible();

  await more.focus();
  await page.keyboard.press("Enter");
  await expect(row(page, "F")).toBeFocused();
  await expect(part(page, "day-heading-day")).toHaveText(["Today", "Yesterday"]);
  await expect(page.getByText("That's everything")).toBeVisible();
  await expect(row(page, "E")).not.toHaveAttribute("tabindex");
});

test("a parent that is as wide as its content gives it room for a sentence", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Shrunk");
  for (const around of ["flex", "inline-block", "grid"]) {
    const feed = page.locator(`[data-around="${around}"]`);
    expect((await boxOf(feed)).width).toBeGreaterThan(200);
    expect((await boxOf(part(feed, "activity-line"))).height).toBeLessThan(50);
  }
});

test("on a Card the day keeps the card's colour while entries pass under it", async ({ page }) => {
  await open(page, "OnCard", { dark: true });
  const box = page.locator("[data-box]");
  await box.evaluate((box) => box.scrollTo(0, 400));
  const heading = part(page, "day-heading").first();
  const colour = await part(page, "card").evaluate(
    (card) => getComputedStyle(card).backgroundColor,
  );
  await expect(heading).toHaveCSS("background-color", colour);
  const { y } = await boxOf(box);
  expect(Math.abs((await boxOf(heading)).y - y)).toBeLessThan(1);
});

for (const width of [220, 280, 320]) {
  test(`fits in ${width}px, with each day above its entries`, { tag: "@engines" }, async ({
    page,
  }) => {
    await open(page, "Rooms");
    const room = page.locator(`[data-room="${width}"]`);
    expect(await room.evaluate((box) => box.scrollWidth - box.clientWidth)).toBeLessThanOrEqual(0);
    const heading = await boxOf(part(room, "day-heading"));
    const items = part(room, "activity-item");
    let end = heading.y + heading.height;
    for (let at = 0; at < (await items.count()); at++) {
      const { y, height } = await boxOf(items.nth(at));
      expect(y).toBeGreaterThanOrEqual(end);
      end = y + height;
      for (const text of await part(items.nth(at), "activity-text").all()) {
        expect((await boxOf(text)).width).toBeGreaterThan(120);
      }
    }
  });
}
