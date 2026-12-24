import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/calendar-heatmap.fixture");

const chart = (page: Page, label: string) => page.getByRole("figure", { name: label, exact: true });
const day = (page: Page, label: string, date: string) =>
  chart(page, label).locator(`[data-date="${date}"]`);
const slider = (page: Page, label: string) =>
  page.getByRole("slider", { name: label, exact: true });

/** Whether a day lies whole inside the box that scrolls. */
const inView = (page: Page, date: string) =>
  day(page, "Weeks", date).evaluate((el) => {
    const cell = el.getBoundingClientRect();
    const box = el.closest('[data-slot="calendar-heatmap-scroll"]')?.getBoundingClientRect();
    return box !== undefined && cell.left >= box.left - 0.5 && cell.right <= box.right + 0.5;
  });

for (const dir of ["ltr", "rtl"] as const) {
  test(`a year begins with its newest weeks and follows the keys, ${dir}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, { dir });
    expect(await inView(page, "2026-12-31")).toBe(true);
    expect(await inView(page, "2026-01-05")).toBe(false);
    await slider(page, "Weeks").focus();
    await page.keyboard.press("Home");
    await expect(slider(page, "Weeks")).toHaveAttribute("aria-valuetext", /1 January 2026/);
    await expect.poll(() => inView(page, "2026-01-01")).toBe(true);
  });

  test(`the pointer means the day it is on, ${dir}`, async ({ page }) => {
    await open(page, { dir });
    for (const [label, date, text] of [
      ["Weeks", "2026-12-23", /23 December 2026/],
      ["Months", "2026-02-10", /10 February 2026/],
      ["Few weeks", "2026-01-01", /1 January 2026/],
    ] as const) {
      await day(page, label, date).hover();
      await expect(slider(page, label)).toHaveAttribute("aria-valuetext", text);
      // The outline lies on that very cell.
      const cell = await day(page, label, date).boundingBox();
      const outline = await chart(page, label)
        .locator('[data-slot="calendar-heatmap-active"]')
        .boundingBox();
      expect(outline?.x).toBeCloseTo(cell?.x ?? 0, 0);
      expect(outline?.y).toBeCloseTo(cell?.y ?? 0, 0);
    }
  });
}

test("a few weeks stand at the start, beside their names", async ({ page }) => {
  await open(page);
  const name = await chart(page, "Few weeks")
    .locator('[data-slot="calendar-heatmap-weekday"]')
    .first()
    .boundingBox();
  // 5 January was the first Monday.
  const cell = await day(page, "Few weeks", "2026-01-05").boundingBox();
  expect((cell?.x ?? 0) - (name?.x ?? 0)).toBeLessThan(80);
  const middle = (box: typeof cell) => (box ? box.y + box.height / 2 : 0);
  expect(Math.abs(middle(cell) - middle(name))).toBeLessThan(1);
});

test("the number stays before its unit in a right-to-left page", async ({ page }) => {
  await open(page, { dir: "rtl" });
  await day(page, "Months", "2026-02-10").hover();
  const label = page.locator('[data-slot="chart-tooltip-label"]');
  await expect(label).toContainText("4 km");
  const [number, unit] = await label.evaluate((el) => {
    const text = el.firstChild as Text;
    return ["4", "k"].map((letter) => {
      const range = document.createRange();
      range.setStart(text, text.data.indexOf(letter));
      range.setEnd(text, text.data.indexOf(letter) + 1);
      return range.getBoundingClientRect().left;
    });
  });
  expect(number).toBeLessThan(unit ?? 0);
});
