import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage, type OpenOptions } from "./page.js";

const { open: openScene } = itemPage("appointment-picker");
const everywhere = { tag: "@engines" };

async function open(page: Page, scene: string, options?: OpenOptions) {
  await page.clock.setFixedTime("2036-03-03T08:00:00Z");
  await openScene(page, scene, options);
}
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not drawn");
  return box;
};
const slot = (page: Page | Locator, name: string) => page.locator(`[data-slot=${name}]`);
/** A day of March 2036. */
const day = (page: Page, date: string) => page.locator(`button[data-date="2036-03-${date}"]`);
const time = (page: Page, name: string) => page.getByRole("radio", { name });
const summary = (page: Page) => slot(page, "appointment-picker-summary");

test.use({ viewport: { width: 760, height: 640 } });

test("a full day scrolls beside the month, to the chosen time", everywhere, async ({ page }) => {
  await open(page, "Beside");
  const [days, times] = [
    slot(page, "appointment-picker-days"),
    slot(page, "appointment-picker-times"),
  ];
  const [left, right] = [await boxOf(days), await boxOf(times)];
  expect(right.x).toBeGreaterThanOrEqual(left.x + left.width - 1);
  expect(Math.abs(right.height - left.height)).toBeLessThan(1);
  await expect(time(page, "18:15")).toBeInViewport({ ratio: 1 });
  await expect(time(page, "18:15")).toBeChecked();
  const chosen = await boxOf(time(page, "18:15"));
  expect(chosen.y).toBeGreaterThan(right.y);
  expect(chosen.y + chosen.height).toBeLessThan(right.y + right.height);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  // Another day begins at its top.
  await day(page, "12").click();
  await day(page, "05").click();
  await expect(time(page, "18:15")).toBeInViewport({ ratio: 1 });
  await day(page, "06").click();
  await expect(time(page, "09:00")).toBeInViewport({ ratio: 1 });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 360 } });

  test("a press on a day leads to its times", everywhere, async ({ page }) => {
    await open(page, "Below");
    await expect(time(page, "14:00")).not.toBeInViewport();
    await day(page, "06").click();
    await expect(page.getByRole("heading", { name: "Thursday 6 March" })).toBeFocused();
    await expect(time(page, "14:00")).toBeInViewport({ ratio: 1 });
    // Tab goes on from there.
    await page.keyboard.press("Tab");
    await expect(time(page, "09:00")).toBeFocused();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    const next = page.getByRole("button", { name: "Next month" });
    await next.click();
    await expect(page.getByText("No free times on 1–30 April 2036.")).toBeAttached();
    expect(await page.evaluate(() => window.scrollY)).toBeLessThan(5);
  });
});

test("a month that is left behind is called off", everywhere, async ({ page }) => {
  await open(page, "Slow");
  // March is on its way for a second and a half.
  await page.getByRole("button", { name: "Next month" }).click();
  await expect(page.getByRole("heading", { name: "Wednesday 2 April" })).toBeVisible();
  await expect(page.locator("output")).toHaveText("left 2036-02");
  await expect(page.locator('button[data-date="2036-04-02"]')).toHaveAccessibleName(
    /^Wednesday,? 2 April 2036, selected, 1 free time$/,
  );
});

test("the choice stays one moment in every zone", everywhere, async ({ page }) => {
  await open(page, "Zones");
  await time(page, "00:30").click();
  await expect(summary(page)).toHaveText(/^Wednesday,? 5 March 2036,? 00:30–01:00 \(/);
  const zone = page.getByRole("combobox", { name: "Time zone" });
  await expect(zone).toHaveValue("Berlin (GMT+1)");
  await zone.fill("New York");
  await page.getByRole("option", { name: /^New York/ }).click();
  await expect(page.getByRole("heading", { name: "Tuesday 4 March" })).toBeVisible();
  await expect(time(page, "18:30")).toBeChecked();
  await expect(summary(page)).toHaveText(/^Tuesday,? 4 March 2036,? 18:30–19:00 \(/);
  await expect(zone).toBeFocused();
});

test("a time that couldn't be kept isn't sent", everywhere, async ({ page }) => {
  await open(page, "Hold");
  const book = page.getByRole("button", { name: "Book" });
  await time(page, "09:00").click();
  await expect(summary(page)).toHaveText("Keeping 09:00 for you");
  await expect(page.getByText("09:00 couldn't be kept for you.").first()).toBeVisible();
  await expect(summary(page)).toHaveText("No time chosen yet");
  await book.click();
  await expect(page.locator("output")).toHaveText("nothing");
  await expect(time(page, "09:00")).toBeFocused();
  await time(page, "11:00").click();
  await expect(summary(page)).toContainText("11:00 (GMT)");
  await expect(slot(page, "appointment-picker-problem")).toHaveCount(0);
  await book.click();
  await expect(page.locator("output")).toHaveText("start=2036-03-03T11:00:00.000Z");
});

test("the keys go from the days to the times and on", everywhere, async ({ page }) => {
  await open(page, "Zones");
  await day(page, "05").focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Thursday 6 March" })).toBeVisible();
  await expect(day(page, "06")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(time(page, "10:00")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(time(page, "10:00")).toBeChecked();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("combobox", { name: "Time zone" })).toBeFocused();
});

test("a week at a time, in a place that was closed", everywhere, async ({ page }) => {
  await open(page, "Strip");
  await page.getByRole("button", { name: "Open" }).click();
  await expect(day(page, "03")).toBeInViewport({ ratio: 1 });
  await expect(day(page, "09")).toBeInViewport({ ratio: 1 });
  const next = page.getByRole("button", { name: "Next days" });
  await next.click();
  await expect(page.getByRole("heading", { name: "Wednesday 12 March" })).toBeVisible();
  await expect(day(page, "12")).toBeInViewport({ ratio: 1 });
  await next.click();
  await expect(page.getByText("No free times on 17–23 March 2036.")).toBeVisible();
  // This button goes away with its press, and the first time has the focus.
  await page.getByRole("button", { name: "Next free time" }).press("Enter");
  await expect(page.getByRole("heading", { name: "Wednesday 26 March" })).toBeVisible();
  await expect(time(page, "09:00")).toBeFocused();
  await expect(day(page, "26")).toBeInViewport({ ratio: 1 });
});

test("the days and the times are there before the scripts", async ({ page }) => {
  await open(page, "Below", { hydrate: "never" });
  await expect(page.getByRole("heading", { name: "Monday 3 March" })).toBeVisible();
  await expect(time(page, "11:00")).toBeAttached();
  await expect(day(page, "06")).toHaveAccessibleName(/^Thursday,? 6 March 2036, 3 free times$/);
});

test("nothing sticks out in a narrow place", everywhere, async ({ page }) => {
  await open(page, "Narrow");
  const wide = await page.locator("[data-narrow]").evaluateAll((places) =>
    places.flatMap((place) => {
      const { left, right } = place.getBoundingClientRect();
      return [...place.querySelectorAll<HTMLElement>("[data-slot]:not([data-slot^=date-strip])")]
        .filter((el) => {
          const box = el.getBoundingClientRect();
          return box.width > 1 && (box.left < left - 1 || box.right > right + 1);
        })
        .map((el) => `${place.dataset.narrow} ${el.dataset.slot}`);
    }),
  );
  expect(wide).toEqual([]);
});

test("a parent that shrinks to fit leaves room for the days", async ({ page }) => {
  await open(page, "Shrunk");
  expect((await boxOf(slot(page, "appointment-picker"))).width).toBeGreaterThan(300);
});

test("right to left", everywhere, async ({ page }) => {
  await open(page, "Arabic", { dir: "rtl" });
  const days = await boxOf(slot(page, "appointment-picker-days"));
  const times = await boxOf(slot(page, "appointment-picker-times"));
  expect(times.x + times.width).toBeLessThanOrEqual(days.x + 1);
  await expect(summary(page)).toContainText("٢٠٣٦");
});

test("the parts stand where the app puts them", async ({ page }) => {
  await open(page, "Parts");
  const days = await boxOf(
    slot(page, "appointment-picker-calendar").or(slot(page, "calendar")).first(),
  );
  const times = await boxOf(slot(page, "appointment-picker-slots"));
  expect(times.x + times.width).toBeLessThanOrEqual(days.x);
  await time(page, "14:00").click();
  await expect(summary(page)).toContainText(/^Monday,? 3 March 2036/);
});
