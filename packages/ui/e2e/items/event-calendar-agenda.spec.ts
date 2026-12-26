import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open: openScene } = itemPage("event-calendar-agenda");
const everywhere = { tag: "@engines" };

async function open(page: Page, scene: string) {
  await page.clock.setFixedTime("2036-01-10T07:00:00Z");
  await openScene(page, scene);
}
const row = (page: Page, id: string) => page.locator(`li[data-event-id="${id}"]`);
const press = (page: Page, id: string) => row(page, id).getByRole("button", { name: "Talk" });
const heading = (page: Page, date: string) => page.locator(`[data-date="${date}"]`).locator("h3");
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not drawn");
  return box;
};
const topOf = async (locator: Locator) => (await boxOf(locator)).y;
/** Scrolls without the browser's own smoothness until an element stands so far below the top. */
const scrollTo = (locator: Locator, top: number) =>
  locator.evaluate((el, top) => {
    window.scrollBy({ top: el.getBoundingClientRect().top - top, behavior: "instant" });
  }, top);

test.use({ viewport: { width: 700, height: 500 } });

test("the heading of a day stays while its events pass", everywhere, async ({ page }) => {
  await open(page, "InPage");
  await scrollTo(row(page, "2036-01-12-12"), 60);
  expect(Math.abs(await topOf(heading(page, "2036-01-12")))).toBeLessThan(1);
  // The next one pushes it out.
  await scrollTo(heading(page, "2036-01-13"), 20);
  expect(await topOf(heading(page, "2036-01-12"))).toBeLessThan(-15);
  expect(Math.abs((await topOf(heading(page, "2036-01-13"))) - 20)).toBeLessThan(1);
});

test("an event that takes the focus isn't under a heading", everywhere, async ({ page }) => {
  await open(page, "InPage");
  await scrollTo(row(page, "2036-01-13-15"), 60);
  await press(page, "2036-01-13-10").focus();
  const { y, height } = await boxOf(heading(page, "2036-01-13"));
  expect(await topOf(row(page, "2036-01-13-10"))).toBeGreaterThanOrEqual(y + height - 1);
  await expect(row(page, "2036-01-13-10")).toBeInViewport({ ratio: 1 });
});

test("what one reads stays in its place as earlier events come", everywhere, async ({ page }) => {
  await open(page, "InPage");
  const first = row(page, "2036-01-10-10");
  const before = await topOf(first);
  await expect(page.getByText("From 10 January 2036")).toBeVisible();
  await page.getByRole("button", { name: "Show earlier events" }).click();
  await expect(row(page, "2036-01-05-10")).toBeAttached();
  await expect(page.getByText("From 5 January 2036")).toBeAttached();
  expect(Math.abs((await topOf(first)) - before)).toBeLessThanOrEqual(1);
  await expect(page.getByText("15 more events")).toBeAttached();
});

test("the same in a box of its own", everywhere, async ({ page }) => {
  await open(page, "InBox");
  const first = row(page, "2036-01-10-10");
  const before = await topOf(first);
  await page.getByRole("button", { name: "Show earlier events" }).click();
  await expect(row(page, "2036-01-05-10")).toBeAttached();
  expect(Math.abs((await topOf(first)) - before)).toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  // Its heading stands at the top of the box.
  const box = await boxOf(page.getByTestId("box"));
  await page.getByTestId("box").evaluate((el) => el.scrollBy({ top: 150, behavior: "instant" }));
  expect(Math.abs((await topOf(heading(page, "2036-01-10"))) - box.y)).toBeLessThan(1);
});

test(
  "later events load by themselves twice, and then with the button",
  everywhere,
  async ({ page }) => {
    await open(page, "InPage");
    const button = page.getByRole("button", { name: "Show later events" });
    await expect(row(page, "2036-01-20-10")).toHaveCount(0);
    await button.scrollIntoViewIfNeeded();
    await expect(row(page, "2036-01-24-10")).toBeAttached();
    await button.scrollIntoViewIfNeeded();
    await expect(row(page, "2036-01-29-10")).toBeAttached();
    // Now one gets to what is below the list.
    const footer = page.getByText("The end of the page");
    await footer.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await expect(footer).toBeInViewport();
    await expect(row(page, "2036-01-30-10")).toHaveCount(0);
    await expect(page.getByText("Up to 29 January 2036")).toBeVisible();
    // With a key one goes on at the first new day.
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(row(page, "2036-01-30-10")).toBeInViewport();
    await expect(page.locator('[data-date="2036-01-30"]')).toBeFocused();
  },
);

test("the time stands above the title where there is little room", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 500 });
  await open(page, "InPage");
  const time = row(page, "2036-01-10-12").getByText("12:00 – 13:00");
  const title = row(page, "2036-01-10-12").getByText("Talk at 12", { exact: true });
  let [above, below] = [await boxOf(time), await boxOf(title)];
  expect(above.y + above.height).toBeLessThanOrEqual(below.y + 1);
  expect(Math.abs(above.x - below.x)).toBeLessThan(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  await page.setViewportSize({ width: 700, height: 500 });
  [above, below] = [await boxOf(time), await boxOf(title)];
  expect(above.x + above.width).toBeLessThan(below.x);
  expect(Math.abs(above.y - below.y)).toBeLessThan(3);
});

test(
  "the whole row takes the press, and its button one of its own",
  everywhere,
  async ({ page }) => {
    await open(page, "InPage");
    const { width, height } = await boxOf(row(page, "2036-01-10-12"));
    await row(page, "2036-01-10-12").click({ position: { x: 5, y: 4 } });
    await expect(page.locator("output")).toHaveText("2036-01-10-12");
    await row(page, "2036-01-10-15").click({ position: { x: width - 80, y: height - 4 } });
    await expect(page.locator("output")).toHaveText("2036-01-10-15");
    await row(page, "2036-01-10-12").getByRole("button", { name: "Join" }).click();
    await expect(page.locator("output")).toHaveText("Join 2036-01-10-12");
  },
);

test("is as wide as it can be in a row", async ({ page }) => {
  await open(page, "InRow");
  const { x, width } = await boxOf(page.locator("[data-slot=event-calendar-agenda]"));
  expect(x + width).toBeGreaterThan(690);
  expect(width).toBeGreaterThan(600);
});

test("a parent that shrinks to fit leaves room to read", async ({ page }) => {
  await open(page, "Shrunk");
  const { width } = await boxOf(page.locator("[data-slot=event-calendar-agenda]"));
  expect(width).toBeGreaterThan(200);
});

test("stands on paper in place of a view, with the days of that view", async ({ page }) => {
  await open(page, "OnPaper");
  await expect(page.getByText("The hours of the week")).toBeVisible();
  await expect(row(page, "2036-01-10-12")).toBeHidden();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByText("The hours of the week")).toBeHidden();
  await expect(row(page, "2036-01-10-12")).toBeVisible();
  // From Monday to Sunday, and without a button that nobody can press there.
  await expect(page.locator("h3")).toHaveCount(7);
  await expect(heading(page, "2036-01-07")).toBeVisible();
  await expect(heading(page, "2036-01-07")).toHaveCSS("position", "static");
  await expect(page.getByRole("button", { name: "Show later events" })).toHaveCount(0);
});
