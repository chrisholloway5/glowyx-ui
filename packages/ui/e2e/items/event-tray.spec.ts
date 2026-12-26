import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage, type OpenOptions } from "./page.js";

const fixture = itemPage("event-tray");
const engines = { tag: "@engines" };

/** On another day than those that are shown, so that no name says "today". */
async function open(page: Page, scene: string, options?: OpenOptions) {
  await page.clock.setFixedTime("2026-12-01T09:00:00Z");
  await fixture.open(page, scene, options);
}
const list = (page: Page) => page.getByRole("region", { name: /^To plan/ });
const card = (page: Page, name: string) =>
  list(page).getByRole("button", { name: new RegExp(`^${name}`) });
const event = (page: Page, id: string) =>
  page.locator(`[data-slot=event-calendar-content] [data-event-id=${id}]`);
const told = (page: Page) => page.locator("output");
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not drawn");
  return box;
};
/** The point of a day's hour, in the middle of its column. */
async function at(page: Page, date: string, hour: number) {
  const { x, y, width, height } = await boxOf(
    page.locator(`[data-column-id="${date}"] [data-slot=time-grid-slots]`),
  );
  return { x: x + width / 2, y: y + (height * hour) / 24 };
}
const middle = async (locator: Locator) => {
  const { x, y, width, height } = await boxOf(locator);
  return { x: x + width / 2, y: y + height / 2 };
};
type Point = { x: number; y: number };
/** Leaves the button down. */
async function drag(page: Page, from: Point, to: Point) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
}

test("an item goes to its place, as long as it is", engines, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await open(page, "Column");
  const lunch = await boxOf(event(page, "lunch"));
  await drag(page, await middle(card(page, "Paint")), await at(page, "2026-12-17", 10.75));
  await expect(event(page, "gate")).toHaveAttribute("data-dragging", "");
  const { height } = await boxOf(event(page, "gate"));
  // Lunch takes an hour, and this an hour and a half.
  expect(height / lunch.height).toBeGreaterThan(1.4);
  expect(height / lunch.height).toBeLessThan(1.6);
  await page.mouse.up();
  await expect(told(page)).toContainText(/gate 2026-12-17T(09|10|11):\d\d:00Z/);
  await expect(card(page, "Paint")).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("a dashed line keeps its place while it is carried", engines, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await open(page, "Column");
  const paint = card(page, "Paint");
  const line = () =>
    paint.evaluate((element) => {
      const item = element.closest("li") as HTMLElement;
      return getComputedStyle(item, "::before").display;
    });
  expect(await line()).toBe("none");
  const from = await middle(paint);
  await drag(page, from, { x: from.x + 20, y: from.y + 30 });
  await expect.poll(line).toBe("block");
  await page.mouse.up();
  await expect.poll(line).toBe("none");
});

test("one of whole days goes above the hours", engines, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await open(page, "Column");
  const { x } = await at(page, "2026-12-16", 10);
  const allDay = page.getByText("All day").first();
  await drag(page, await middle(card(page, "Craft")), { x, y: (await middle(allDay)).y });
  await page.mouse.up();
  await expect(told(page)).toContainText("fair 2026-12-16 2026-12-17");
});

test("the keys alone take one in and out again", engines, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await open(page, "Column");
  await card(page, "Paint").focus();
  await page.keyboard.press("Space");
  await expect(event(page, "gate")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(told(page)).toContainText("gate 2026-12-15T");
  await expect(card(page, "Call")).toBeFocused();

  await event(page, "gate").focus();
  await page.keyboard.press("Delete");
  await expect(told(page)).not.toContainText("gate");
  await expect(card(page, "Paint")).toBeFocused();
});

test(
  "an event goes back over the list, and one that is fixed doesn't",
  engines,
  async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1000 });
    await open(page, "Column");
    const over = await middle(list(page));
    await drag(page, await middle(event(page, "lunch")), over);
    await expect(list(page)).toHaveAttribute("data-over", "");
    await page.mouse.up();
    await expect(told(page)).not.toContainText("lunch");
    await expect(card(page, "Lunch ?, 1 hour")).toBeVisible();
    await drag(page, await middle(event(page, "fixed")), over);
    await expect(list(page)).not.toHaveAttribute("data-over");
    await page.mouse.up();
    await expect(told(page)).toContainText("fixed");
  },
);

test("a day and a time do the same, and turn the calendar there", engines, async ({ page }) => {
  await open(page, "Column");
  await page.getByRole("button", { name: "Plan Paint the gate" }).click();
  const dialog = page.getByRole("dialog", { name: "Plan Paint the gate" });
  await dialog.getByRole("button", { name: /22 December/ }).click();
  await dialog.getByRole("button", { name: "Put in calendar" }).click();
  await expect(dialog).toBeHidden();
  await expect(told(page)).toContainText("gate 2026-12-22T09:00:00Z 2026-12-22T10:30:00Z");
  await expect(event(page, "gate")).toBeVisible();
  await expect(card(page, "Call")).toBeFocused();
});

test("a finger scrolls the list, and picks up an item where it rests", async ({
  browser,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "only Chromium takes real touches from a test");
  const context = await browser.newContext({
    ...{ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } },
  });
  const page = await context.newPage();
  await open(page, "Long");
  const items = page.locator("[data-slot=event-tray-items]");
  const session = await context.newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", points: Point[]) =>
    session.send("Input.dispatchTouchEvent", { type, touchPoints: points });
  const from = await middle(card(page, "1 "));
  const go = async (to: Point) => {
    for (let i = 1; i <= 8; i++) {
      await touch("touchMove", [
        { x: from.x + ((to.x - from.x) * i) / 8, y: from.y + ((to.y - from.y) * i) / 8 },
      ]);
    }
  };
  // At once: it is the list that goes along.
  await touch("touchStart", [from]);
  await go({ x: from.x - 200, y: from.y });
  await touch("touchEnd", []);
  await expect.poll(() => items.evaluate((list) => list.scrollLeft)).toBeGreaterThan(100);
  await expect(page.locator("[data-dragging]")).toHaveCount(0);
  // It may still roll on.
  await page.waitForTimeout(400);
  await items.evaluate((list) => list.scrollTo(0, 0));

  await touch("touchStart", [from]);
  await page.waitForTimeout(400);
  const grid = await boxOf(page.locator("[data-slot=event-calendar-content]"));
  await go({ x: grid.x + grid.width / 2, y: Math.min(800, grid.y + 300) });
  await expect(event(page, "long-1")).toHaveAttribute("data-dragging", "");
  await touch("touchEnd", []);
  await expect(told(page)).toContainText("long-1 2026-12-");
  await context.close();
});

test("nothing moves when the page comes to life", async ({ page }) => {
  const boxes = () =>
    page.locator("[data-slot^=event-tray]").evaluateAll((all) =>
      all.map((each) => {
        const { x, y, width, height } = each.getBoundingClientRect();
        return [each.getAttribute("data-slot"), ...[x, y, width, height].map(Math.round)];
      }),
    );
  for (const width of [320, 1280]) {
    for (const scene of ["Column", "Strip"]) {
      await page.setViewportSize({ width, height: 900 });
      await open(page, scene, { hydrate: "never" });
      const before = await boxes();
      await open(page, scene);
      expect(await boxes(), `${scene}, ${width}px`).toEqual(before);
    }
  }
});

for (const dir of ["ltr", "rtl"] as const) {
  test(
    `stands above the days on 320 pixels and beside them on 1280, ${dir}`,
    engines,
    async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await open(page, "Long", { dir });
      const days = page.locator("[data-slot=event-tray-beside]");
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth);
      expect(await wide()).toBe(320);
      let own = await boxOf(list(page));
      let other = await boxOf(days);
      expect(own.y + own.height).toBeLessThanOrEqual(other.y + 1);
      // Thirty long names don't push the days off the page.
      expect(own.height).toBeLessThan(260);
      const cut = () =>
        page
          .locator("[data-slot=event-tray-title], [data-slot=event-tray-label]")
          .evaluateAll(
            (all) => all.filter((each) => each.scrollWidth > each.clientWidth + 1).length,
          );
      expect(await cut()).toBe(0);

      await page.setViewportSize({ width: 1280, height: 800 });
      own = await boxOf(list(page));
      other = await boxOf(days);
      expect(Math.abs(own.y - other.y)).toBeLessThanOrEqual(1);
      if (dir === "ltr") expect(own.x).toBeLessThan(other.x);
      else expect(own.x).toBeGreaterThan(other.x);
      // It is as high as the days, and scrolls in itself.
      expect(Math.abs(own.height - other.height)).toBeLessThanOrEqual(1);
      const items = page.locator("[data-slot=event-tray-items]");
      expect(await items.evaluate((list) => list.scrollHeight > list.clientHeight)).toBe(true);
      expect(await wide()).toBe(1280);
      expect(await cut()).toBe(0);
    },
  );
}
