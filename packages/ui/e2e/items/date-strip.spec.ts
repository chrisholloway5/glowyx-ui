import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/date-strip.fixture");

/** The days that lie wholly within the row, from its start to its end. */
const inView = (strip: Locator) =>
  strip.locator("[data-slot=date-strip-scroller]").evaluate((row) => {
    const box = row.getBoundingClientRect();
    return [...row.querySelectorAll<HTMLElement>("[data-date]")]
      .filter((day) => {
        const { left, right } = day.getBoundingClientRect();
        return left >= box.left && right <= box.right;
      })
      .map((day) => day.dataset.date);
  });
const drawn = (strip: Locator) =>
  strip
    .locator("[data-date]")
    .evaluateAll((days) => days.map((day) => (day as HTMLElement).dataset.date));

const week = (first: string) =>
  Array.from({ length: 7 }, (_, i) =>
    new Date(Date.parse(first) + i * 86_400_000).toISOString().slice(0, 10),
  );

test("a page on it keeps its place while days are added on both sides", async ({ page }) => {
  await open(page);
  const strip = page.getByRole("group", { name: "Week" });
  expect(await inView(strip)).toEqual(week("2026-12-21"));
  for (const first of ["2026-12-28", "2027-01-04"]) {
    await strip.getByRole("button", { name: "Next days" }).click();
    await expect.poll(async () => (await drawn(strip))[7]).toBe(first);
    expect(await inView(strip)).toEqual(week(first));
  }
  await strip.getByRole("button", { name: "Previous days" }).click();
  await strip.getByRole("button", { name: "Previous days" }).click();
  await strip.getByRole("button", { name: "Previous days" }).click();
  await expect.poll(async () => (await drawn(strip))[7]).toBe("2026-12-14");
  expect(await inView(strip)).toEqual(week("2026-12-14"));
});

test("a swipe turns the page, and the month and the buttons follow", async ({ page }) => {
  await open(page);
  const strip = page.getByRole("group", { name: "Week" });
  const row = strip.locator("[data-slot=date-strip-scroller]");
  const swipe = () => row.evaluate((row) => row.scrollBy({ left: 180, behavior: "smooth" }));
  await swipe();
  await expect.poll(async () => (await drawn(strip))[7]).toBe("2026-12-28");
  expect(await inView(strip)).toEqual(week("2026-12-28"));
  await expect(strip.getByText("Dec 2026 to Jan 2027")).toBeVisible();
  await expect(strip.getByRole("status")).toHaveText("28 December 2026 – 3 January 2027");
  await swipe();
  await expect.poll(() => inView(strip)).toEqual(week("2027-01-04"));
  await strip.getByRole("button", { name: /^Back to 24 Dec/ }).click();
  await expect(strip.getByRole("button", { name: /24 December.*selected/ })).toBeFocused();
  expect(await inView(strip)).toEqual(week("2026-12-21"));
});

test("the keys go over the edge of a page and keep the focus in view", async ({ page }) => {
  await open(page);
  const strip = page.getByRole("group", { name: "Week" });
  await strip.getByRole("button", { name: /27 December/ }).focus();
  await page.keyboard.press("ArrowRight");
  const day = strip.getByRole("button", { name: /28 December/ });
  await expect(day).toBeFocused();
  await expect.poll(() => inView(strip)).toEqual(week("2026-12-28"));
  await page.keyboard.press("PageDown");
  await expect.poll(() => inView(strip)).toEqual(week("2027-01-04"));
  await expect(strip.getByRole("button", { name: /\b4 January/ })).toBeFocused();
});

test("as many days as fit, and from right to left", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page);
  const auto = page.getByRole("group", { name: "Auto" });
  await expect.poll(async () => (await inView(auto)).length).toBe(5);
  expect((await inView(auto))[0]).toBe("2026-12-24");
  await page.setViewportSize({ width: 600, height: 700 });
  await expect.poll(async () => (await inView(auto)).length).toBe(11);

  const turned = page.getByRole("group", { name: "Turned" });
  await turned.getByRole("button", { name: "Next days" }).click();
  await expect.poll(() => inView(turned)).toEqual(week("2026-12-28"));
  const [first, last] = await Promise.all(
    [/28 December/, /\b3 January/].map((name) =>
      turned.getByRole("button", { name }).boundingBox(),
    ),
  );
  expect(first?.x).toBeGreaterThan(last?.x ?? Number.POSITIVE_INFINITY);
});

test("the page stays when the row gets narrower and wider", async ({ page }) => {
  await open(page);
  const strip = page.getByRole("group", { name: "Week" });
  await strip.getByRole("button", { name: "Next days" }).click();
  await expect.poll(async () => (await drawn(strip))[7]).toBe("2026-12-28");
  for (const width of [321, 777, 402, 1280]) {
    await page.setViewportSize({ width, height: 700 });
    // Longer than the row takes to come to rest: it must not creep on by itself.
    await page.waitForTimeout(300);
    expect(await inView(strip), `${width}`).toEqual(week("2026-12-28"));
    expect((await drawn(strip))[7]).toBe("2026-12-28");
  }
});
