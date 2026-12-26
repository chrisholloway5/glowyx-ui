import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/time-grid.fixture");

const slot = (page: Page, name: string) =>
  page.getByRole("gridcell", { name: `${name}`, exact: true });
const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It isn't drawn");
  return found;
};
const scroller = (page: Page) => page.locator("[data-slot=time-grid-scroll]");
const top = (page: Page) => scroller(page).evaluate((element) => element.scrollTop);
/** From the middle of one slot to the middle of another. */
async function drag(page: Page, from: Locator, to: Locator) {
  const [a, b] = [await box(from), await box(to)];
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
  await page.mouse.up();
}

test("the heads stand above their columns, also with a scrollbar and scrolled to the side", async ({
  page,
}) => {
  await open(page);
  // A classic scrollbar takes its width from the hours, not from the heads.
  await page.addStyleTag({
    content: "[data-slot=time-grid-scroll]::-webkit-scrollbar { width: 17px; height: 17px }",
  });
  const check = async () => {
    const lefts = (name: string) =>
      page
        .locator(`[data-slot=time-grid-${name}]`)
        .evaluateAll((all) => all.map((each) => Math.round(each.getBoundingClientRect().left)));
    expect(await lefts("head")).toEqual(await lefts("column"));
    expect(await lefts("all-day-cell")).toEqual(await lefts("column"));
  };
  await check();
  await page.getByRole("button", { name: "340 wide" }).click();
  await scroller(page).evaluate((element) => element.scrollBy(500, 300));
  await check();
  // They stay in sight, and so do the hours.
  const [head, hours, area] = [
    await box(page.locator("[data-slot=time-grid-header]")),
    await box(page.locator("[data-slot=time-grid-hours]")),
    await box(scroller(page)),
  ];
  expect(head.y).toBeCloseTo(area.y, 0);
  expect(hours.x).toBeCloseTo(area.x, 0);
});

test("shows seven, three or one column by its own width", async ({ page }) => {
  await open(page);
  const count = page.locator("output");
  await expect(count).toContainText("7 in sight");
  await page.getByRole("button", { name: "500 wide" }).click();
  await expect(count).toContainText("3 in sight");
  await page.getByRole("button", { name: "340 wide" }).click();
  await expect(count).toContainText("1 in sight");
  // The others are still there for the keyboard.
  await slot(page, "Monday 21 December, 09:00").focus();
  await page.keyboard.press("End");
  const [last, area] = [
    await box(slot(page, "Sunday 27 December, 09:00")),
    await box(scroller(page)),
  ];
  expect(last.x).toBeGreaterThanOrEqual(area.x + 50);
  expect(last.x + last.width).toBeLessThanOrEqual(area.x + area.width + 1);
});

test("scrolls to its start once, and not after new data", async ({ page }) => {
  await open(page);
  const head = await box(page.locator("[data-slot=time-grid-header]"));
  const nine = await box(slot(page, "Monday 21 December, 09:00"));
  expect(Math.abs(nine.y - head.y - head.height)).toBeLessThanOrEqual(1);
  await scroller(page).evaluate((element) => element.scrollTo(0, 400));
  await page.getByRole("button", { name: "New data" }).click();
  await expect(page.getByRole("button", { name: "swim" })).toBeAttached();
  // The strip for what is earlier made room above, and the browser may keep the same hours in sight.
  expect(Math.abs((await top(page)) - 400)).toBeLessThanOrEqual(27);
});

test("starts at its time also in something that was closed, or is drawn smaller as it opens", async ({
  page,
}) => {
  await open(page);
  const nine = await top(page);
  expect(nine).toBeGreaterThan(90);
  await page.getByRole("button", { name: "New one, small" }).click();
  await expect.poll(() => top(page)).toBe(nine);
  await page.getByRole("button", { name: "New one, closed" }).click();
  await page.getByTestId("round").evaluate((element) => {
    element.style.display = "block";
  });
  await expect.poll(() => top(page)).toBe(nine);
});

test("the same day stays the first one when a phone is turned", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const count = page.locator("output");
  const first = () =>
    scroller(page).evaluate((element) => {
      const start = element.getBoundingClientRect().left + 56;
      const lefts = [...element.querySelectorAll("[data-slot=time-grid-column]")].map(
        (each) => Math.abs(each.getBoundingClientRect().left - start) < 3,
      );
      return lefts.indexOf(true);
    });
  await page.getByRole("button", { name: "340 wide" }).click();
  await expect(count).toContainText("1 in sight");
  await scroller(page).evaluate((element) => {
    const [monday, , , thursday] = element.querySelectorAll("[data-slot=time-grid-column]");
    if (!monday || !thursday) throw new Error("No columns");
    const left = thursday.getBoundingClientRect().left - monday.getBoundingClientRect().left;
    element.scrollTo({ left, behavior: "instant" });
  });
  await expect.poll(first).toBe(3);
  await page.getByRole("button", { name: "500 wide" }).click();
  await expect(count).toContainText("3 in sight");
  await expect.poll(first).toBe(3);
  await page.getByRole("button", { name: "340 wide" }).click();
  await expect(count).toContainText("1 in sight");
  await expect.poll(first).toBe(3);
});

test("a strip for what is earlier lies above the first hour", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "New data" }).click();
  await scroller(page).evaluate((element) => element.scrollTo(0, 0));
  const strip = await box(page.getByRole("button", { name: "swim" }));
  const head = await box(page.locator("[data-slot=time-grid-header]"));
  const seven = await box(slot(page, "Tuesday 22 December, 07:00 swim"));
  expect(strip.height).toBeGreaterThanOrEqual(24);
  expect(strip.y).toBeGreaterThanOrEqual(head.y + head.height - 1);
  expect(strip.y + strip.height).toBeLessThanOrEqual(seven.y + 1);
  // One px below the line of 09:30.
  await page.getByRole("button", { name: "Point" }).click();
  await expect(page.getByRole("button", { name: /^Point/ })).toHaveText("Point 2020-12-23 571");
});

test("a slot that gets the focus isn't below the heads", async ({ page }) => {
  await open(page);
  await slot(page, "Monday 21 December, 09:00").focus();
  await page.keyboard.press("ArrowUp");
  await expect(slot(page, "Monday 21 December, 08:30")).toBeFocused();
  const head = await box(page.locator("[data-slot=time-grid-header]"));
  const eight = await box(slot(page, "Monday 21 December, 08:30"));
  expect(eight.y).toBeGreaterThanOrEqual(head.y + head.height - 1);
});

test("dragging marks a time in one column, also over an item", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const said = page.locator("output");
  await drag(
    page,
    slot(page, "Monday 21 December, 10:30"),
    slot(page, "Wednesday 23 December, 11:30"),
  );
  await expect(said).toContainText("2020-12-21 630-720");
  await expect(page.locator("[data-slot=time-grid-mark]")).toHaveCount(0);
  // Upwards, across an item of four hours.
  const [below, item] = [
    await box(slot(page, "Tuesday 22 December, 12:30")),
    await box(page.getByRole("button", { name: "long" })),
  ];
  await page.mouse.move(below.x + below.width - 3, below.y + 8);
  await page.mouse.down();
  await page.mouse.move(item.x + 10, item.y + 60, { steps: 4 });
  await expect(page.locator("[data-slot=time-grid-mark]")).toHaveText("11:00 – 13:00");
  await page.mouse.up();
  await expect(said).toContainText("2020-12-22 660-780");
});

test("Escape ends a drag while the button is still down", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const said = page.locator("output");
  const mark = page.locator("[data-slot=time-grid-mark]");
  const at = await box(slot(page, "Monday 21 December, 10:30"));
  await page.mouse.move(at.x + 40, at.y + 12);
  await page.mouse.down();
  await page.mouse.move(at.x + 40, at.y + 60, { steps: 4 });
  await expect(mark).toHaveText("10:30 – 12:00");
  await page.keyboard.press("Escape");
  await expect(mark).toHaveCount(0);
  await page.mouse.move(at.x + 40, at.y + 100, { steps: 4 });
  await expect(mark).toHaveCount(0);
  await page.mouse.up();
  await expect(said).toContainText("nothing");
  // The next one is a drag again.
  await drag(
    page,
    slot(page, "Monday 21 December, 10:30"),
    slot(page, "Monday 21 December, 11:30"),
  );
  await expect(said).toContainText("2020-12-21 630-720");
});

test("the free edge of a slot with an item can be pressed", async ({ page }) => {
  await open(page);
  const ten = await box(slot(page, "Tuesday 22 December, 10:30"));
  await page.mouse.click(ten.x + ten.width - 3, ten.y + 8);
  await expect(page.locator("output")).toContainText("2020-12-22 630");
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });
  test("a tap presses a slot", async ({ page }) => {
    await open(page);
    await slot(page, "Thursday 24 December, 10:00").tap();
    await expect(page.locator("output")).toContainText("2020-12-24 600");
  });
});
