import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const load = fixture("../items/event-calendar-month.fixture");
const everywhere = { tag: "@engines" };

// The whole month is in sight, as a drag near the edge of the window scrolls the page.
test.use({ viewport: { width: 1280, height: 1000 } });

/** On another day than those that are shown, whose names would say that they are today. */
async function open(page: Page) {
  await page.clock.setFixedTime("2026-11-01T09:00:00Z");
  await load(page);
}
const day = (page: Page, date: string) => page.locator(`[role=gridcell][data-date="${date}"]`);
const pieces = (page: Page, id: string) => page.locator(`[role=grid] [data-event-id="${id}"]`);
const told = (page: Page) => page.locator("output");
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not drawn");
  return box;
};
type Point = { x: number; y: number };
const middle = async (locator: Locator): Promise<Point> => {
  const { x, y, width, height } = await boxOf(locator);
  return { x: x + width / 2, y: y + height / 2 };
};
/** An empty place of a day, below its events. */
const below = async (page: Page, date: string): Promise<Point> => {
  const { x, y, width, height } = await boxOf(day(page, date));
  return { x: x + width / 2, y: y + height - 6 };
};
async function drag(page: Page, from: Point, to: Point) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 6 });
}

test("moves an event by days and keeps its time", everywhere, async ({ page }) => {
  await open(page);
  await drag(page, await middle(pieces(page, "lunch")), await below(page, "2026-12-25"));
  // It is there before it is let go, with an outline where it was.
  await expect(day(page, "2026-12-25").locator("[data-event-id=lunch]")).toHaveCount(1);
  await expect(page.locator("[data-slot=event-calendar-origin]")).toHaveCount(1);
  await expect(told(page)).toContainText("lunch 2026-12-08T12:00");
  await page.mouse.up();
  await expect(told(page)).toContainText("lunch 2026-12-25T12:00 2026-12-25T13:00");
  await expect(page.getByText("Pressed: nothing")).toBeVisible();
  await pieces(page, "lunch").click();
  await expect(page.getByText("Pressed: Lunch")).toBeVisible();
});

test(
  "a long one is a bar over its days, and each piece moves the whole",
  everywhere,
  async ({ page }) => {
    await open(page);
    await expect(pieces(page, "trip")).toHaveCount(2);
    const [first, last] = [
      await boxOf(day(page, "2026-12-10")),
      await boxOf(day(page, "2026-12-13")),
    ];
    const bar = await boxOf(pieces(page, "trip").first());
    // From the edge of its first day to the end of the week, over the lines between the days.
    expect(bar.x - first.x).toBeLessThan(6);
    expect(Math.abs(bar.x + bar.width - (last.x + last.width))).toBeLessThan(1.5);
    // Taken by its second piece, on the 15th, and let go a day later.
    await drag(
      page,
      {
        x: (await middle(day(page, "2026-12-15"))).x,
        y: (await middle(pieces(page, "trip").last())).y,
      },
      await below(page, "2026-12-16"),
    );
    await page.mouse.up();
    await expect(told(page)).toContainText("trip 2026-12-11 2026-12-16");
    // And its end.
    const end = await boxOf(pieces(page, "trip").last());
    await drag(
      page,
      { x: end.x + end.width - 3, y: end.y + end.height / 2 },
      await below(page, "2026-12-14"),
    );
    await page.mouse.up();
    await expect(told(page)).toContainText("trip 2026-12-11 2026-12-14");
  },
);

test("draws over some days, and makes one with a press", everywhere, async ({ page }) => {
  await open(page);
  await drag(page, await below(page, "2026-12-01"), await below(page, "2026-12-03"));
  await expect(page.locator("[data-dragging][data-event-id]")).toHaveCount(1);
  await page.mouse.up();
  await expect(told(page)).toContainText("new-9 2026-12-01 2026-12-03");
  const free = await below(page, "2026-12-04");
  await page.mouse.click(free.x, free.y);
  await expect(told(page)).toContainText("new-10 2026-12-04 2026-12-04");
  // Nothing is drawn from one that can't be moved, and nothing made with a press on it.
  await drag(page, await middle(pieces(page, "fixed")), await below(page, "2026-12-24"));
  await expect(page.locator("[data-dragging]")).toHaveCount(0);
  await page.mouse.up();
  await pieces(page, "fixed").click();
  await expect(page.getByText("Pressed: Fixed")).toBeVisible();
  await expect(told(page)).not.toContainText("new-11");
});

test("Escape and a refused day put an event back", everywhere, async ({ page }) => {
  await open(page);
  await drag(page, await middle(pieces(page, "lunch")), await below(page, "2026-12-09"));
  await page.keyboard.press("Escape");
  await expect(day(page, "2026-12-08").locator("[data-event-id=lunch]")).toHaveCount(1);
  await page.mouse.up();
  await drag(page, await middle(pieces(page, "lunch")), await below(page, "2026-12-20"));
  await expect(page.locator("[data-refused]")).toHaveCount(1);
  await page.mouse.up();
  await expect(day(page, "2026-12-08").locator("[data-event-id=lunch]")).toHaveCount(1);
  await expect(told(page)).toContainText("lunch 2026-12-08T12:00 2026-12-08T13:00");
});

test(
  "counts anew what there is no room for when the height changes",
  everywhere,
  async ({ page }) => {
    await open(page);
    const busy = day(page, "2026-12-17");
    const count = busy.getByRole("button", { name: /^\d more/ });
    // Six events, and four rows in a month of five weeks.
    await expect(count).toHaveAccessibleName(/^3 more, /);
    await expect(busy.locator("[data-event-id]")).toHaveCount(3);
    await page.getByRole("button", { name: "Low" }).click();
    await expect(count).toHaveAccessibleName(/^5 more, /);
    await expect(busy.locator("[data-event-id]")).toHaveCount(1);
    // Everything is inside its day.
    const [cell, last] = [await boxOf(busy), await boxOf(count)];
    expect(last.y + last.height).toBeLessThanOrEqual(cell.y + cell.height);
    // Every month is as high as the others.
    const grid = page.getByRole("grid");
    const { height } = await boxOf(grid);
    for (const [month, weeks] of [
      ["January 2027", 5],
      ["February 2027", 4],
      ["March 2027", 5],
    ] as const) {
      await page.getByRole("button", { name: "Next month" }).click();
      await expect(page.getByRole("heading", { level: 2 })).toHaveText(month);
      await expect(grid.locator("[data-slot=event-calendar-month-week]")).toHaveCount(weeks);
      expect((await boxOf(grid)).height).toBeCloseTo(height, 0);
    }
  },
);

test("the list behind a count is its own place", everywhere, async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: /^3 more, Thursday,? 17 December$/ }).click();
  const list = page.getByRole("dialog", { name: /^Thursday,? 17 December$/ });
  await expect(list.getByRole("listitem")).toHaveCount(6);
  await list.getByRole("heading").click();
  await page.keyboard.press("ArrowDown");
  await expect(list).toBeVisible();
  // A press beside it closes it, and makes nothing there.
  const free = await below(page, "2026-12-04");
  await page.mouse.click(free.x, free.y);
  await expect(list).toBeHidden();
  await expect(told(page)).not.toContainText("new-");
});

test("the keys go through the days and into their events", everywhere, async ({ page }) => {
  await open(page);
  await day(page, "2026-12-16").focus();
  await page.keyboard.press("ArrowRight");
  await expect(day(page, "2026-12-17")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(pieces(page, "one")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(pieces(page, "two")).toBeFocused();
  // It moves by days and weeks, and nothing opens.
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowLeft");
  await expect(pieces(page, "two")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(told(page)).toContainText("two 2026-12-23T11:00 2026-12-23T12:00");
  await expect(pieces(page, "two")).toBeFocused();
  await expect(page.getByText("Pressed: nothing")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(day(page, "2026-12-23")).toBeFocused();
  // C draws a new one, and Tab leaves the month with one press.
  await page.keyboard.press("c");
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("Enter");
  await expect(told(page)).toContainText("new-9 2026-12-23 2026-12-24");
  await page.getByRole("button", { name: "Next month" }).focus();
  await page.keyboard.press("Tab");
  await expect(day(page, "2026-12-23")).toBeFocused();
});

test(
  "a narrow one has the day's list below, also after it was closed",
  everywhere,
  async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Open or close" }).click();
    await page.getByRole("button", { name: "Narrow" }).click();
    await page.getByRole("button", { name: "Open or close" }).click();
    const list = page.getByRole("group", { name: /December$/ });
    await expect(list).toHaveAccessibleName(/^Wednesday,? 16 December$/);
    await day(page, "2026-12-17").click();
    await expect(list).toHaveAccessibleName(/^Thursday,? 17 December$/);
    await expect(list.getByRole("listitem")).toHaveCount(6);
    await expect(told(page)).not.toContainText("new-");
    // From the list to another day.
    const one = list.getByRole("button", { name: /^One, / });
    await drag(page, await middle(one), await middle(day(page, "2026-12-04")));
    await expect(day(page, "2026-12-04")).toHaveAttribute("data-target", "");
    await page.mouse.up();
    await expect(told(page)).toContainText("one 2026-12-04T10:00 2026-12-04T11:00");
    await expect(list.getByRole("listitem")).toHaveCount(5);
    await list.getByRole("button", { name: /^New event, / }).click();
    await expect(told(page)).toContainText("new-9 2026-12-17 2026-12-17");
  },
);

test.describe("before anything runs", () => {
  test.use({ javaScriptEnabled: true });
  test("one form is there at a time", async ({ page }) => {
    await open(page);
    // A form that isn't drawn takes no part in the page.
    await expect(page.locator("[data-slot=event-calendar-month-list]")).toHaveCount(0);
    await page.getByRole("button", { name: "Narrow" }).click();
    await expect(page.locator("[data-slot=event-calendar-month-list]")).toHaveCount(1);
    await expect(page.locator("[data-slot=event-calendar-month-lanes]")).toHaveCount(0);
  });
});

test.describe("with fingers", () => {
  test.use({ hasTouch: true });
  test("nothing sticks out of a phone, and a press chooses a day", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
    const { x, y } = await middle(day(page, "2026-12-08"));
    await page.touchscreen.tap(x, y);
    const list = page.getByRole("group", { name: /^Tuesday,? 8 December$/ });
    await expect(list.getByRole("button", { name: /^Lunch, / })).toBeVisible();
  });
});
