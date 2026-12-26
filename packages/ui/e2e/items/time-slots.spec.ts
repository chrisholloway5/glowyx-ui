import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("time-slots");
const engines = { tag: "@engines" };
const boxes = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((all) =>
    all.map((el) => {
      const { left, top, right, width, height } = el.getBoundingClientRect();
      return { left, top, right, width, height, cut: el.scrollWidth > el.clientWidth + 1 };
    }),
  );

for (const story of ["Loads", "LoadsRow"])
  test(`keeps its height while other times load (${story})`, engines, async ({ page }) => {
    await open(page, story);
    const height = async () => (await boxes(page, "[data-slot=time-slots]"))[0]?.height;
    const before = await height();
    await page.getByRole("button", { name: "Load" }).click();
    await expect(page.locator("[data-slot=time-slots][aria-busy=true]")).toBeVisible();
    expect(await height()).toBeCloseTo(before ?? 0, 0);
    // Nor do they move sideways.
    const [frame] = await boxes(page, "[data-slot=time-slots]");
    const [ghost] = await boxes(page, "[data-slot=time-slot-loading]");
    expect(ghost?.left).toBeCloseTo(frame?.left ?? 0, 0);
  });

test(
  "puts two times in a row on a small phone, on a 12-hour clock too",
  engines,
  async ({ page }) => {
    await open(page, "Twelve");
    const slots = await boxes(page, "[data-slot=time-slot]");
    expect(new Set(slots.map((slot) => Math.round(slot.left))).size).toBe(2);
    // Each time in one line, in a button that a finger can hit.
    for (const slot of slots) {
      expect(slot.cut).toBe(false);
      expect(slot.height).toBeCloseTo(40, 0);
    }
  },
);

test("scrolls the row to the chosen time, and not the page", engines, async ({ page }) => {
  await open(page, "Row");
  const [room] = await boxes(page, "#room");
  const chosen = async () => (await boxes(page, "[data-slot=time-slot][data-checked]"))[0];
  await expect
    .poll(async () => (await chosen())?.right)
    .toBeLessThanOrEqual((room?.right ?? 0) + 5);
  expect((await chosen())?.left).toBeGreaterThanOrEqual(room?.left ?? 0);
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(wide).toBeLessThanOrEqual(0);
});

for (const layout of ["list", "grid", "row"]) {
  test(`confirms with the keyboard in a ${layout}`, engines, async ({ page }) => {
    await open(page, "Confirm");
    const part = page.locator(`#${layout}`);
    await part.getByRole("radio", { name: "09:00" }).click();
    await expect(part.getByRole("button", { name: "Confirm" })).toBeVisible();
    await page.keyboard.press("ArrowDown");
    const second = part.getByRole("radio", { name: "09:30" });
    await expect(second).toBeFocused();
    await expect(second).toBeChecked();
    const pair = await boxes(page, `#${layout} [data-slot=time-slots-confirm]`);
    expect(pair).toHaveLength(1);
    expect(pair[0]?.cut).toBe(false);
    expect(pair[0]?.height).toBeCloseTo(40, 0);
    await part.getByRole("button", { name: "Confirm" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("output")).toHaveText("2026-12-24T09:30:00.000Z");
  });
}
