import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/log-viewer.fixture");
const everywhere = { tag: "@engines" };

const box = (page: Page) => page.getByRole("region", { name: "Server" });
const settled = (page: Page) =>
  page.evaluate(async () => {
    for (let frame = 0; frame < 6; frame += 1) {
      await new Promise((done) => requestAnimationFrame(done));
      await new Promise((done) => setTimeout(done));
    }
  });
/** How far the box is from its end. */
const rest = (page: Page) =>
  box(page).evaluate((element) =>
    Math.round(element.scrollHeight - element.clientHeight - element.scrollTop),
  );
/** The first line in view, and where it stands in the box. */
const top = (page: Page) =>
  box(page).evaluate((element) => {
    const from = element.getBoundingClientRect().top;
    const row = [...element.querySelectorAll("[data-slot=log-viewer-line]")].find(
      (one) => one.getBoundingClientRect().bottom > from + 2,
    );
    return {
      text: row?.querySelector("[data-slot=log-viewer-text]")?.textContent,
      at: Math.round((row?.getBoundingClientRect().top ?? 0) - from),
    };
  });

test(
  "follows the end, lets go on scrolling up and End starts again",
  everywhere,
  async ({ page }) => {
    await open(page);
    await settled(page);
    expect(await rest(page)).toBeLessThanOrEqual(8);
    await page.getByRole("button", { name: "Add ten" }).click();
    await settled(page);
    expect(await rest(page)).toBeLessThanOrEqual(8);
    await box(page).focus();
    await page.keyboard.press("ArrowUp");
    await settled(page);
    await page.getByRole("button", { name: "Add ten" }).click();
    await settled(page);
    expect(await rest(page)).toBeGreaterThan(8);
    await expect(page.getByRole("button", { name: "10 new lines" })).toBeVisible();
    await box(page).focus();
    await page.keyboard.press("End");
    await settled(page);
    expect(await rest(page)).toBeLessThanOrEqual(8);
  },
);

test("lets go by the wheel too", everywhere, async ({ page }) => {
  await open(page);
  await settled(page);
  await box(page).hover();
  await page.mouse.wheel(0, -200);
  await expect(page.getByRole("button", { name: "Follow" })).toBeVisible();
});

test("keeps the lines in view when older ones are dropped", everywhere, async ({ page }) => {
  await open(page);
  await settled(page);
  await box(page).focus();
  for (let press = 0; press < 3; press += 1) await page.keyboard.press("PageUp");
  // Some engines glide there, and the lines are compared only once they stand still.
  await box(page).evaluate(async (element) => {
    let last = -1;
    for (let still = 0; still < 10; still = element.scrollTop === last ? still + 1 : 0) {
      last = element.scrollTop;
      await new Promise((done) => requestAnimationFrame(done));
    }
  });
  await settled(page);
  const before = await top(page);
  await page.getByRole("button", { name: "Drop and add" }).click();
  await settled(page);
  expect(await top(page)).toEqual(before);
});

test("goes to a hit that was never drawn", everywhere, async ({ page }) => {
  await open(page);
  await settled(page);
  await page.getByRole("searchbox", { name: "Search the log" }).fill("line 453");
  await page.keyboard.press("Enter");
  await settled(page);
  await expect(box(page).locator("mark[data-current]")).toBeInViewport();
});

test("stays within 320 px, long lines scroll in the box", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
