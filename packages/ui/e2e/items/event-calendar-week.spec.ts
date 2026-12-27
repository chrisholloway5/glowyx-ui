import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const load = fixture("../items/event-calendar-week.fixture");
const everywhere = { tag: "@engines" };

/** On another day than those that are shown, whose names would say that they are today. */
async function open(page: Page) {
  await page.clock.setFixedTime("2026-12-01T09:00:00Z");
  await load(page);
}
const event = (page: Page, name: string) =>
  page.getByRole("button", { name: new RegExp(`^${name}, `) });
const told = (page: Page) => page.locator("output");
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not drawn");
  return box;
};
/** The point of a day's hour, in the middle of its column. */
async function at(page: Page, date: string, hour: number, hours = [0, 24] as const) {
  const slots = page.locator(`[data-column-id="${date}"] [data-slot=time-grid-slots]`);
  const { x, y, width, height } = await boxOf(slots);
  const [first, last] = hours;
  return { x: x + width / 2, y: y + (height * (hour - first)) / (last - first) };
}
type Point = { x: number; y: number };
async function drag(page: Page, from: Point, to: Point) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 6 });
}

test("moves an event with its times, and opens nothing", everywhere, async ({ page }) => {
  await open(page);
  const from = await at(page, "2026-12-15", 12.5);
  const to = await at(page, "2026-12-17", 10.5);
  await drag(page, from, to);
  const lunch = page.locator("[data-event-id=lunch]");
  // It is there before it is let go, with an outline where it was.
  await expect(lunch).toHaveCount(1);
  await expect(lunch).toContainText("10:00 – 11:00");
  await expect(page.locator("[data-slot=event-calendar-origin]")).toHaveCount(1);
  await expect(told(page)).toContainText("lunch 2026-12-15T12:00");
  await page.mouse.up();
  await expect(told(page)).toContainText("lunch 2026-12-17T10:00 2026-12-17T11:00");
  await expect(page.getByText("Pressed: nothing")).toBeVisible();
  await event(page, "Lunch").click();
  await expect(page.getByText("Pressed: Lunch")).toBeVisible();
});

test("stretches an event at its edge", everywhere, async ({ page }) => {
  await open(page);
  const { x, y } = await at(page, "2026-12-15", 13);
  await drag(page, { x, y: y - 4 }, await at(page, "2026-12-15", 14.5));
  await page.mouse.up();
  await expect(told(page)).toContainText("lunch 2026-12-15T12:00 2026-12-15T14:30");
  const top = await at(page, "2026-12-15", 12);
  await drag(page, { x: top.x, y: top.y + 4 }, await at(page, "2026-12-15", 11));
  await page.mouse.up();
  await expect(told(page)).toContainText("lunch 2026-12-15T11:00 2026-12-15T14:30");
});

test("draws an event by dragging, and makes one with a press", everywhere, async ({ page }) => {
  await open(page);
  await drag(page, await at(page, "2026-12-14", 9.1), await at(page, "2026-12-14", 10.9));
  // The one mark that counts is the event's.
  await expect(page.locator("[data-slot=time-grid-mark]")).toBeHidden();
  await expect(page.locator("[data-dragging][data-event-id]")).toContainText("09:00 – 11:00");
  await page.mouse.up();
  await expect(told(page)).toContainText("new-9 2026-12-14T09:00:00Z 2026-12-14T11:00:00Z");
  // Within one slot too, and only once.
  const slot = await at(page, "2026-12-14", 12.05);
  await drag(page, slot, { x: slot.x, y: slot.y + 8 });
  await page.mouse.up();
  await expect(told(page)).toContainText("new-10 2026-12-14T12:00:00Z 2026-12-14T12:15:00Z");
  await expect(event(page, "Added")).toHaveCount(2);

  const free = await at(page, "2026-12-14", 14.25);
  await page.mouse.click(free.x, free.y);
  await expect(told(page)).toContainText("new-11 2026-12-14T14:00:00Z 2026-12-14T14:30:00Z");
  await expect(event(page, "Added")).toHaveCount(3);
});

test("takes an event into the row of whole days and back", everywhere, async ({ page }) => {
  await open(page);
  const row = page.locator("[data-slot=time-grid-all-day-cell]");
  const friday = await boxOf(row.nth(4));
  await drag(page, await at(page, "2026-12-15", 12.5), {
    x: friday.x + friday.width / 2,
    y: friday.y + 12,
  });
  await expect(row.locator("[data-event-id=lunch]")).toBeVisible();
  await page.mouse.up();
  await expect(told(page)).toContainText("lunch 2026-12-18 2026-12-18;");

  const bar = await boxOf(event(page, "Lunch"));
  await drag(page, { x: bar.x + 30, y: bar.y + 12 }, await at(page, "2026-12-14", 9.6));
  await page.mouse.up();
  await expect(told(page)).toContainText("lunch 2026-12-14T09:30:00Z 2026-12-14T10:30:00Z");
});

test("Escape and a refused day put an event back", everywhere, async ({ page }) => {
  await open(page);
  const from = await at(page, "2026-12-15", 12.5);
  await drag(page, from, await at(page, "2026-12-17", 10.5));
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(page.locator("[data-dragging][data-event-id]")).toHaveCount(0);
  await expect(page.getByText("Pressed: nothing")).toBeVisible();

  await drag(page, from, await at(page, "2026-12-20", 10.5));
  await expect(page.locator("[data-event-id=lunch]")).toHaveAttribute("data-refused");
  await page.mouse.up();
  await expect(told(page)).toContainText("lunch 2026-12-15T12:00 2026-12-15T13:00");
});

test("Space picks up, and neither it nor Enter opens anything", everywhere, async ({ page }) => {
  await open(page);
  await event(page, "Lunch").focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Space");
  await expect(told(page)).toContainText("lunch 2026-12-16T12:15 2026-12-16T13:15");
  await expect(event(page, "Lunch")).toBeFocused();
  await expect(page.getByText("Pressed: nothing")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Pressed: Lunch")).toBeVisible();

  // A new one from a free slot. Space puts it down, and presses nothing when it is let go.
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Shift+ArrowDown");
  await page.keyboard.press("Space");
  await expect(told(page)).toContainText("new-9 2026-12-15T12:00:00Z 2026-12-15T12:30:00Z");
  await expect(page.getByText("Pressed: Lunch")).toBeVisible();
});

test("the times of a held event fit in a narrow column", everywhere, async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "American" }).click();
  await event(page, "Lunch").focus();
  await page.keyboard.press("Space");
  const lunch = page.locator("[data-event-id=lunch]");
  const fits = async (text: Locator) => {
    const [box, own] = await Promise.all([boxOf(lunch), boxOf(text)]);
    expect(own.x).toBeGreaterThanOrEqual(box.x);
    expect(own.x + own.width).toBeLessThanOrEqual(box.x + box.width);
    expect(own.y + own.height).toBeLessThanOrEqual(box.y + box.height);
  };
  const times = lunch.locator("[data-slot=event-calendar-week-times]");
  const begin = lunch.locator("[data-slot=event-calendar-week-start]");
  // An hour has room for the time at which it begins,
  await expect(begin).toHaveText(/^12:00\sPM$/);
  await expect(times).toBeHidden();
  await fits(begin);
  // and a longer one for both, below each other.
  for (let step = 0; step < 4; step++) await page.keyboard.press("Shift+ArrowDown");
  await expect(times).toHaveText(/^12:00.+2:00\sPM$/);
  await fits(times);
});

test("a covered event comes to the front in the full width", everywhere, async ({ page }) => {
  await open(page);
  const [talk, call] = [event(page, "Long talk"), event(page, "Short call")];
  const width = async (locator: Locator) => Math.round((await boxOf(locator)).width);
  const [before, other] = [await boxOf(talk), await boxOf(call)];
  expect(before.width).toBeCloseTo(other.width, 0);
  const onTop = (locator: Locator) =>
    locator.evaluate((element) => {
      const { left, top, width } = element.getBoundingClientRect();
      const found = [0.1, 0.9].map((part) =>
        element.contains(document.elementFromPoint(left + width * part, top + 40)),
      );
      return found.every(Boolean);
    });

  await page.mouse.move(before.x + 20, before.y + 40);
  await expect.poll(() => width(talk)).toBeGreaterThan(before.width * 1.9);
  expect(await onTop(talk)).toBe(true);
  // Its neighbour is below it now, and can be reached all the same.
  await page.mouse.move(other.x + 20, other.y + 20);
  await expect.poll(() => width(talk)).toBe(Math.round(before.width));
  await page.mouse.move(other.x + 24, other.y + 22);
  await expect.poll(() => width(call)).toBeGreaterThan(before.width * 1.9);

  await page.mouse.move(5, 5);
  await expect.poll(() => width(call)).toBe(Math.round(before.width));
  await call.focus();
  // The keys make it visible as well as a pointer does.
  await page.keyboard.press("Shift");
  await expect.poll(() => width(call)).toBeGreaterThan(before.width * 1.9);
  expect(await onTop(call)).toBe(true);
  expect((await boxOf(call)).x).toBeCloseTo(before.x, 0);
});

test("the list behind a count is its own place", everywhere, async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: /^2 more, Thursday,? 17 December$/ }).click();
  const list = page.getByRole("dialog", { name: /^Thursday,? 17 December$/ });
  await expect(list.getByRole("listitem")).toHaveCount(4);
  // A press beside its events makes none in the calendar, and the arrows don't move the grid.
  await list.getByRole("heading").click();
  await page.keyboard.press("ArrowDown");
  await expect(list).toBeVisible();
  expect(await list.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  await expect(event(page, "Added")).toHaveCount(0);
  await list.getByRole("button", { name: /^Move, / }).click();
  await expect(list).toBeHidden();
  await expect(page.getByText("Pressed: Move")).toBeVisible();
  await expect(event(page, "Added")).toHaveCount(0);
});

test(
  "a press beside the open list closes it, and makes no event there",
  everywhere,
  async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: /^2 more/ }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    const free = await at(page, "2026-12-14", 9.25);
    await page.mouse.click(free.x, free.y);
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(event(page, "Added")).toHaveCount(0);
    // The next one is meant for the slot.
    await page.mouse.click(free.x, free.y);
    await expect(event(page, "Added")).toHaveCount(1);
  },
);

test(
  "an event that can't be moved stays, and nothing is drawn from it",
  everywhere,
  async ({ page }) => {
    await open(page);
    await drag(page, await at(page, "2026-12-14", 16.5), await at(page, "2026-12-14", 14.5));
    await expect(page.locator("[data-dragging]")).toHaveCount(0);
    await page.mouse.up();
    await expect(event(page, "Added")).toHaveCount(0);
    await expect(told(page)).toContainText("fixed 2026-12-14T16:00 2026-12-14T17:00");
  },
);

test("the hours open for an event outside them, below the heads", async ({ page }) => {
  await open(page);
  await page.getByRole("columnheader").nth(4).getByRole("button").click();
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(/^Friday,? 18 December 2026$/);
  // Alone, it stands in a strip itself, and can be taken from there.
  const strip = event(page, "Night shift");
  await expect(strip).toHaveText(/21:00\s*Night shift/);
  const last = await boxOf(page.locator("[data-slot=time-grid-slot]").last());
  expect((await boxOf(strip)).y).toBeGreaterThanOrEqual(last.y + last.height - 1);
  await strip.focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await expect(told(page)).toContainText("night 2026-12-18T20:45 2026-12-19T02:45");
});

test("a narrow one begins with the calendar's day, also after it was closed", async ({ page }) => {
  await open(page);
  const first = () =>
    page.locator("[data-slot=time-grid-scroll]").evaluate((box) => {
      const start = box.getBoundingClientRect().left + 56;
      const columns = [...box.querySelectorAll<HTMLElement>("[data-slot=time-grid-column]")];
      return columns.find((each) => Math.abs(each.getBoundingClientRect().left - start) < 3)
        ?.dataset.columnId;
    });
  await page.getByRole("button", { name: "Narrow" }).click();
  await page.getByRole("combobox", { name: "View" }).click();
  await page.getByRole("option", { name: "Day" }).click();
  await page.getByRole("button", { name: "Next day" }).click();
  await page.getByRole("button", { name: "Open or close" }).click();
  await page.getByRole("combobox", { name: "View", includeHidden: true }).evaluate((select) => {
    // Chosen while nobody sees it.
    const letter = new KeyboardEvent("keydown", { key: "w", bubbles: true });
    select.parentElement?.dispatchEvent(letter);
  });
  await page.getByRole("button", { name: "Open or close" }).click();
  await expect.poll(first).toBe("2026-12-17");
  // The same weekday stays in sight, and another one comes when it is chosen.
  await page.getByRole("button", { name: "Next week" }).click();
  await expect.poll(first).toBe("2026-12-24");
});

test.describe("with fingers", () => {
  test.use({ hasTouch: true });
  test("nothing sticks out of a phone", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
    // A short press on a free slot makes an event, as with a mouse.
    const { x, y } = await at(page, "2026-12-16", 9.25);
    await page.touchscreen.tap(x, y);
    await expect(told(page)).toContainText("new-9 2026-12-16T09:00:00Z 2026-12-16T09:30:00Z");
  });
});
