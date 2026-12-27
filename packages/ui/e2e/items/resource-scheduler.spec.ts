import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage, type OpenOptions } from "./page.js";

const fixture = itemPage("resource-scheduler");
const everywhere = { tag: "@engines" };

/** On another day than those that are shown, so that no name says "today". */
async function open(page: Page, scene: string, options?: OpenOptions) {
  await page.clock.setFixedTime("2026-12-01T09:00:00Z");
  await fixture.open(page, scene, options);
}
const grid = (page: Page) => page.getByRole("grid");
const bar = (page: Page, id: string) => page.locator(`[data-event-id="${id}"]`);
/** "Bo, Thursday 17": some engines write a comma behind the weekday. */
const cell = (page: Page, name: string) =>
  page.getByRole("gridcell", { name: new RegExp(`^${name.replace(/day /, "day,? ")}`) });
const told = (page: Page) => page.locator("output");
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not drawn");
  return box;
};
const middle = async (locator: Locator, part = 0.5) => {
  const { x, y, width, height } = await boxOf(locator);
  return { x: x + width * part, y: y + height / 2 };
};
type Point = { x: number; y: number };
/** Leaves the button down. */
async function drag(page: Page, from: Point, to: Point) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
}

test("takes an event to another day and another person", everywhere, async ({ page }) => {
  await open(page, "Week");
  await drag(page, await middle(bar(page, "early")), await middle(cell(page, "Dilek, Friday 18")));
  // It is there before it is let go, with an outline where it was.
  const row = page.getByRole("row").filter({ has: page.getByRole("rowheader", { name: "Dilek" }) });
  await expect(row.locator("[data-event-id=early]")).toBeVisible();
  await expect(page.locator("[data-slot=event-calendar-origin]")).toHaveCount(1);
  await expect(told(page)).toContainText("early ana 2026-12-15T06:00");
  await page.mouse.up();
  await expect(told(page)).toContainText("early dilek 2026-12-18T06:00 2026-12-18T14:00");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("Escape and somebody who isn't free put it back", everywhere, async ({ page }) => {
  await open(page, "Week");
  const from = await middle(bar(page, "early"));
  await drag(page, from, await middle(cell(page, "Dilek, Friday 18")));
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(page.locator("[data-dragging][data-event-id]")).toHaveCount(0);
  await drag(page, from, await middle(cell(page, "Bo, Wednesday 16")));
  await expect(bar(page, "early")).toHaveAttribute("data-refused");
  await page.mouse.up();
  await expect(page.getByText(/Not free then/).first()).toBeAttached();
  await expect(told(page)).toContainText("early ana 2026-12-15T06:00 2026-12-15T14:00");
});

test("stretches an event at both ends", everywhere, async ({ page }) => {
  await open(page, "Week");
  const { x, y, width, height } = await boxOf(bar(page, "leave"));
  const line = y + height / 2;
  await drag(page, { x: x + width - 3, y: line }, await middle(cell(page, "Bo, Saturday 19")));
  await page.mouse.up();
  await expect(told(page)).toContainText("leave bo 2026-12-16 2026-12-19;");
  await drag(page, { x: x + 3, y: line }, await middle(cell(page, "Bo, Monday 14")));
  await page.mouse.up();
  await expect(told(page)).toContainText("leave bo 2026-12-14 2026-12-19;");
});

test("a press makes one day, and drawing makes more", everywhere, async ({ page }) => {
  await open(page, "Week");
  const free = await middle(cell(page, "Dilek, Tuesday 15"));
  await page.mouse.click(free.x, free.y);
  await expect(told(page)).toContainText("new-3 dilek 2026-12-15 2026-12-15;");
  await drag(
    page,
    await middle(cell(page, "Ana, Thursday 17")),
    await middle(cell(page, "Ana, Saturday 19")),
  );
  await page.mouse.up();
  await expect(told(page)).toContainText("new-4 ana 2026-12-17 2026-12-19;");
  await expect(bar(page, "new-5")).toHaveCount(0);
});

test("the keys take an event along and leave the focus on it", everywhere, async ({ page }) => {
  await open(page, "Week");
  await bar(page, "early").focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Space");
  await expect(told(page)).toContainText("early dilek 2026-12-16T06:00 2026-12-16T14:00");
  await expect(bar(page, "early")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(cell(page, "Dilek, Wednesday 16")).toBeFocused();
});

test("the panel moves it with fields, and gives the focus back", everywhere, async ({ page }) => {
  await open(page, "Week");
  await bar(page, "early").focus();
  await page.keyboard.press("Enter");
  const panel = page.getByRole("dialog", { name: "Early" });
  await expect(panel).toBeVisible();
  await panel.getByRole("combobox", { name: "Row" }).selectOption("Dilek");
  await panel.getByRole("button", { name: "Move" }).click();
  await expect(panel).toBeHidden();
  await expect(told(page)).toContainText("early dilek 2026-12-15T06:00 2026-12-15T14:00");
  await expect(bar(page, "early")).toBeFocused();
});

test("a guest arrives on the day another leaves", everywhere, async ({ page }) => {
  await open(page, "Nights");
  await drag(
    page,
    await middle(bar(page, "sato"), 0.1),
    await middle(cell(page, "Ana, Wed.* 16"), 0.75),
  );
  await page.mouse.up();
  await expect(told(page)).toContainText("sato ana 2026-12-16 2026-12-18;");
  const [okafor, sato] = [await boxOf(bar(page, "okafor")), await boxOf(bar(page, "sato"))];
  expect(Math.abs(okafor.y - sato.y)).toBeLessThan(1);
  expect(okafor.x + okafor.width).toBeLessThanOrEqual(sato.x + 1);
});

test("hours: drags by quarters, and to another row", everywhere, async ({ page }) => {
  await open(page, "Hours");
  const { x, y } = await middle(bar(page, "tour"));
  const { width } = await boxOf(cell(page, "Bo, Wednesday 16"));
  const chen = await middle(cell(page, "Chen, Wednesday 16"));
  await drag(page, { x, y }, { x: x + (width / 12) * 1.25, y: chen.y });
  await page.mouse.up();
  await expect(told(page)).toContainText("tour chen 2026-12-16T10:15 2026-12-16T12:15");
});

test("hours: brings one in from the tray", everywhere, async ({ page }) => {
  await open(page, "Hours");
  const card = page.getByRole("button", { name: /^Pallets/ }).first();
  const line = await boxOf(cell(page, "Dilek, Wednesday 16"));
  const nine = { x: line.x + (line.width * 3) / 12 + 4, y: line.y + line.height / 2 };
  await drag(page, await middle(card, 0.2), nine);
  await expect(bar(page, "pallets")).toBeVisible();
  await page.mouse.up();
  await expect(told(page)).toContainText(/pallets dilek 2026-12-16T\d\d:\d\d:00Z/);
});

test("the night in which the clocks go on has 23 hours", everywhere, async ({ page }) => {
  await open(page, "Clocks");
  const hours = page.locator("[data-slot=resource-scheduler-hour]");
  await expect(hours).toHaveCount(23);
  await expect(hours.nth(1)).toHaveText("01:00");
  await expect(hours.nth(2)).toHaveText("03:00");
  // From 1 to 4 are two hours.
  const [hour, night] = [await boxOf(hours.nth(1)), await boxOf(bar(page, "night"))];
  expect(night.width / hour.width).toBeGreaterThan(1.9);
  expect(night.width / hour.width).toBeLessThan(2.05);
});

test(
  "the night in which they go back has two hours that read the same",
  everywhere,
  async ({ page }) => {
    await open(page, "Autumn");
    const hours = page.locator("[data-slot=resource-scheduler-hour]");
    await expect(hours).toHaveCount(25);
    const tour = bar(page, "tour");
    const startOf = async (index: number) => (await boxOf(hours.nth(index))).x;
    const { y, height } = await boxOf(tour);
    // Held at its start, it goes where the pointer goes.
    for (const [index, start] of [
      [3, "2026-10-25T01:00:00Z 2026-10-25T02:00:00Z"],
      [2, "2026-10-25T00:00:00Z 2026-10-25T01:00:00Z"],
    ] as const) {
      const from = { x: (await boxOf(tour)).x + 12, y: y + height / 2 };
      await drag(page, from, { x: (await startOf(index)) + 12, y: from.y });
      await page.mouse.up();
      await expect(told(page)).toContainText(`tour ana ${start}`);
      expect(Math.abs((await boxOf(tour)).x - (await startOf(index)))).toBeLessThan(3);
    }
  },
);

test(
  "an event goes over midnight and back, by pointer and by keys",
  everywhere,
  async ({ page }) => {
    await open(page, "Midnight");
    const night = bar(page, "night");
    await expect(night).toHaveCount(1);
    await night.focus();
    await page.keyboard.press("Space");
    for (let i = 0; i < 9; i++) await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Space");
    await expect(told(page)).toContainText("night ana 2026-12-17T00:15 2026-12-17T08:15");
    await expect(night).toBeFocused();
    await expect(night).toBeInViewport();
    const { x, y, height } = await boxOf(night);
    const { width } = await boxOf(page.locator("[data-slot=resource-scheduler-hour]").first());
    await drag(
      page,
      { x: x + 30, y: y + height / 2 },
      { x: x + 30 - 2 * width, y: y + height / 2 },
    );
    await page.mouse.up();
    await expect(told(page)).toContainText("night ana 2026-12-16T22:15 2026-12-17T06:15");
  },
);

test("a whole day stays one among hours, wherever it is let go", everywhere, async ({ page }) => {
  await open(page, "Midnight");
  const from = await middle(bar(page, "leave"), 0.9);
  const row = await middle(cell(page, "Dilek, Wednesday 16"));
  await drag(page, from, { x: from.x + 40, y: row.y });
  await page.mouse.up();
  await expect(told(page)).toContainText("leave dilek 2026-12-16 2026-12-16;");
});

test("two people book one place at once, and only one gets it", everywhere, async ({ page }) => {
  await open(page, "Two");
  const place = await middle(cell(page, "Dilek, Friday 18"));
  const from = await middle(bar(page, "early"));
  const early = page
    .getByRole("row")
    .filter({ has: page.getByRole("rowheader", { name: "Ana" }) })
    .locator("[data-event-id=early]");

  // The other one books it while this one is still in the hand.
  await page.getByRole("button", { name: "The other comes later" }).click();
  await drag(page, from, place);
  await expect(bar(page, "early")).not.toHaveAttribute("data-refused");
  await expect(bar(page, "other")).toBeVisible();
  await expect(bar(page, "early")).toHaveAttribute("data-refused");
  await page.mouse.up();
  await expect(early).toBeVisible();
  await expect(page.getByText("Refused by the server")).toHaveCount(0);

  // The server hears of the other one first, and this one has been let go already.
  await open(page, "Two");
  await expect(bar(page, "early")).toBeVisible();
  await drag(page, from, place);
  await page.mouse.up();
  await expect(bar(page, "early")).toHaveAttribute("data-pending");
  // Nor can another of mine go there meanwhile.
  await drag(page, await middle(bar(page, "trip"), 0.2), place);
  await expect(bar(page, "trip")).toHaveAttribute("data-refused");
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(page.getByText("Refused by the server")).toBeVisible();
  await expect(early).toBeVisible();
  await expect(bar(page, "other")).toBeVisible();
});

test("the panel of the tray asks whose row it is", everywhere, async ({ page }) => {
  await open(page, "Hours");
  await page.getByRole("button", { name: "Plan Pallets" }).click();
  const panel = page.getByRole("dialog", { name: "Plan Pallets" });
  await panel.getByRole("combobox", { name: "Row" }).selectOption("Chen");
  await panel.getByRole("button", { name: "Put in calendar" }).click();
  await expect(panel).toBeHidden();
  await expect(told(page)).toContainText(/pallets chen 2026-12-16T\d\d:\d\d:00Z/);
});

test("names, days and the title of a long bar stay in sight", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 700 });
  await open(page, "Zoom");
  await grid(page).evaluate((box) => {
    box.scrollLeft = 6000;
  });
  const name = page.getByRole("rowheader", { name: "Dilek" });
  const { x, width } = await boxOf(name);
  const box = await boxOf(grid(page));
  expect(Math.abs(x - box.x)).toBeLessThan(2);
  const title = bar(page, "long").getByText("Long", { exact: true });
  await expect.poll(async () => (await boxOf(title)).x - (x + width)).toBeGreaterThan(0);
  expect((await boxOf(title)).x - (x + width)).toBeLessThan(30);
});

test("the day in the middle stays there when the days grow", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 700 });
  await open(page, "Zoom");
  await grid(page).evaluate((box) => {
    box.scrollLeft = 6000;
  });
  const inMiddle = () =>
    grid(page).evaluate((box) => {
      const names = box.querySelector("[data-slot=resource-scheduler-corner]");
      const { left, width, top } = box.getBoundingClientRect();
      const side = names?.getBoundingClientRect().width ?? 0;
      const x = left + side + (width - side) / 2;
      const row = box.querySelector("[data-slot=resource-scheduler-row]");
      const y = (row?.getBoundingClientRect().top ?? top) + 5;
      const found = document
        .elementsFromPoint(x, y)
        .find((one) => one.getAttribute("role") === "gridcell");
      return found?.querySelector("[data-slot=resource-scheduler-cell-name]")?.textContent ?? "";
    });
  const dayOf = (text: string) => {
    const [, day = "", month = ""] = /(\d+) (\w+)/.exec(text) ?? [];
    return Date.parse(`${day} ${month} 2026 UTC`) / 864e5;
  };
  await expect.poll(inMiddle).toMatch(/\d+ \w+/);
  const before = dayOf(await inMiddle());
  await page.getByRole("button", { name: "Closer" }).click();
  await expect.poll(async () => Math.abs(dayOf(await inMiddle()) - before)).toBeLessThanOrEqual(1);
});

test(
  "a thousand rows in a year stay light, and the keys get to the end",
  everywhere,
  async ({ page }) => {
    await open(page, "Many");
    await expect(grid(page)).toHaveAttribute("aria-rowcount", "1001");
    await cell(page, "Row 0, Wednesday 16 December").focus();
    await page.keyboard.press("Control+End");
    await expect(cell(page, "Row 999, Thursday 31 December")).toBeFocused();
    await expect(cell(page, "Row 999, Thursday 31 December")).toBeInViewport({ ratio: 0.9 });
    expect(await page.getByRole("row").count()).toBeLessThan(80);
    expect(await page.getByRole("gridcell").count()).toBeLessThan(4000);
    await page.keyboard.press("Control+Home");
    await expect(cell(page, "Row 0, Thursday 1 January")).toBeFocused();
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  test(`has room at 320 px with large text: ${dir}`, everywhere, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await open(page, "Long", { dir });
    await page.addStyleTag({ content: "html{font-size:200%}" });
    await expect
      .poll(async () => {
        const { x, width } = await boxOf(page.locator("[data-slot=resource-scheduler]"));
        return x >= 0 && x + width <= 320;
      })
      .toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
    // Each name is whole, and the bars of one row don't lie over each other.
    const cut = await page
      .getByRole("rowheader")
      .evaluateAll((all) => all.filter((one) => one.scrollWidth > one.clientWidth + 1).length);
    expect(cut).toBe(0);
    const tops = await Promise.all(
      ["one", "two", "three", "four"].map(async (id) => {
        const { y, height } = await boxOf(bar(page, id));
        return { y, end: y + height };
      }),
    );
    tops.sort((a, b) => a.y - b.y);
    for (const [i, { y }] of tops.entries()) {
      if (i > 0) expect(y).toBeGreaterThanOrEqual(tops[i - 1]?.end ?? 0);
    }
  });
}

test("from right to left a later day is further left", everywhere, async ({ page }) => {
  await open(page, "Week", { dir: "rtl" });
  const [monday, friday] = [
    await boxOf(cell(page, "Ana, Monday 14")),
    await boxOf(cell(page, "Ana, Friday 18")),
  ];
  expect(friday.x).toBeLessThan(monday.x);
  await drag(page, await middle(bar(page, "early")), await middle(cell(page, "Ana, Friday 18")));
  await page.mouse.up();
  await expect(told(page)).toContainText("early ana 2026-12-18T06:00");
  await bar(page, "early").focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Space");
  await expect(told(page)).toContainText("early ana 2026-12-17T06:00");
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 800 } });

  test(
    "a tap makes an event, and a rest picks one up",
    everywhere,
    async ({ page, browserName }) => {
      await open(page, "Week");
      const free = await middle(cell(page, "Dilek, Tuesday 15"));
      await page.touchscreen.tap(free.x, free.y);
      await expect(told(page)).toContainText("new-3 dilek 2026-12-15 2026-12-15;");
      // Only Chromium takes real touches from a test.
      if (browserName !== "chromium") return;
      const session = await page.context().newCDPSession(page);
      const touch = (type: "touchStart" | "touchMove" | "touchEnd", points: object[]) =>
        session.send("Input.dispatchTouchEvent", { type, touchPoints: points as never });
      const from = await middle(bar(page, "early"));
      const to = await middle(cell(page, "Ana, Monday 14"));
      await touch("touchStart", [from]);
      await expect(bar(page, "early")).toHaveAttribute("data-dragging", "");
      for (let i = 1; i <= 6; i++) {
        await touch("touchMove", [{ x: from.x + ((to.x - from.x) * i) / 6, y: from.y }]);
      }
      await touch("touchEnd", []);
      await expect(told(page)).toContainText("early ana 2026-12-14T06:00");
    },
  );
});
