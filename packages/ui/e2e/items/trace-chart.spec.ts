import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/trace-chart.fixture");

const tree = (page: Page, name = "One request") => page.getByRole("treegrid", { name });
const row = (page: Page, id: string) => tree(page).locator(`[data-id="${id}"]`);
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("It isn't there.");
  return box;
};
const part = (at: Locator, name: string) => at.locator(`[data-slot="trace-chart-${name}"]`);

for (const dir of ["ltr", "rtl"] as const) {
  test(`bars, axis, lines and zoom lie on the same time, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 900 });
    await open(page, { dir });
    const axis = await boxOf(part(tree(page), "plot"));
    const bar = await boxOf(part(row(page, "get"), "bar"));
    expect(bar.x).toBeCloseTo(axis.x, 0);
    expect(bar.width).toBeCloseTo(axis.width, 0);
    const lines = await boxOf(part(tree(page), "lines"));
    expect(lines.x).toBeCloseTo(axis.x, 0);
    expect(lines.width).toBeCloseTo(axis.width, 0);
    const zoom = await boxOf(page.locator('[data-slot="chart-zoom"]'));
    expect(zoom.x).toBeCloseTo(axis.x, 0);
    expect(zoom.width).toBeCloseTo(axis.width, 0);
    // The longest time has its room in the chart, and before the columns.
    const time = await boxOf(part(row(page, "get"), "duration"));
    const lane = await boxOf(part(row(page, "get"), "lane"));
    expect(time.x + time.width).toBeLessThanOrEqual(lane.x + lane.width);
    // The names are at the side where reading begins.
    const name = await boxOf(part(row(page, "get"), "name"));
    expect(name.x < lane.x).toBe(dir === "ltr");
  });
}

test("below 28rem the bar stands under its name, over the whole width", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await open(page);
  const name = await boxOf(part(row(page, "auth"), "name"));
  const lane = await boxOf(part(row(page, "auth"), "lane"));
  expect(lane.y).toBeGreaterThanOrEqual(name.y + name.height - 1);
  expect(lane.width).toBeCloseTo(name.width, 0);
  await expect(part(row(page, "auth"), "cell")).toBeHidden();
  const zoom = await boxOf(page.locator('[data-slot="chart-zoom"]'));
  expect(zoom.x).toBeCloseTo((await boxOf(part(tree(page), "plot"))).x, 0);
});

test("the keyboard brings rows into view that were never drawn, below the axis", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 900 });
  await open(page);
  const many = tree(page, "Many steps");
  await many.locator('[data-id="0"]').click();
  await page.keyboard.press("End");
  const last = many.locator('[data-id="4999"]');
  await expect(last).toBeFocused();
  await expect(last).toBeInViewport({ ratio: 1 });
  expect(await many.locator("[data-id]").count()).toBeLessThan(100);
  for (let i = 0; i < 14; i++) await page.keyboard.press("ArrowUp");
  const at = many.locator('[data-id="4985"]');
  await expect(at).toBeFocused();
  const header = await boxOf(part(many, "header"));
  await expect
    .poll(async () => (await boxOf(at)).y)
    .toBeGreaterThanOrEqual(header.y + header.height - 1);
  await page.keyboard.press("Home");
  await expect(many.locator('[data-id="0"]')).toBeFocused();
  await expect(many.locator('[data-id="0"]')).toBeInViewport({ ratio: 1 });
});

test("dragging moves a zoomed axis and chooses nothing, and the names stay out of it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 900 });
  await open(page);
  await page.getByRole("button", { name: "Zoom in" }).click();
  const range = part(page.locator("main"), "range").first();
  await expect(range).toHaveText("60ms to 180ms");
  const lane = await boxOf(part(row(page, "list"), "lane"));
  const y = lane.y + lane.height / 2;
  await page.mouse.move(lane.x + 200, y);
  await page.mouse.down();
  await page.mouse.move(lane.x + 120, y, { steps: 5 });
  await page.mouse.up();
  await expect(range).not.toHaveText("60ms to 180ms");
  await expect(row(page, "list")).toHaveAttribute("aria-selected", "false");
  const moved = await range.textContent();
  const name = await boxOf(part(row(page, "list"), "name"));
  await page.mouse.move(name.x + 100, y);
  await page.mouse.down();
  await page.mouse.move(name.x + 20, y, { steps: 5 });
  await page.mouse.up();
  await expect(range).toHaveText(moved ?? "");
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`the line beside the names moves with the mouse and with keys, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 900 });
    await open(page, { dir });
    const names = part(tree(page), "names");
    const handle = tree(page).getByRole("separator");
    const before = (await boxOf(names)).width;
    const box = await boxOf(handle);
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + (dir === "ltr" ? -60 : 60), y, { steps: 4 });
    await page.mouse.up();
    await expect.poll(async () => (await boxOf(names)).width).toBeCloseTo(before - 60, 0);
    await handle.focus();
    await page.keyboard.press(dir === "ltr" ? "ArrowRight" : "ArrowLeft");
    await expect.poll(async () => (await boxOf(names)).width).toBeCloseTo(before - 50, 0);
    await handle.dblclick();
    await expect.poll(async () => (await boxOf(names)).width).toBeCloseTo(before, 0);
  });
}

test("the details stand beside the rows, and below them where that is narrow", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 900 });
  await open(page);
  const details = page.getByRole("region", { name: "Details" });
  const wide = [await boxOf(tree(page)), await boxOf(details)] as const;
  expect(wide[1].x).toBeGreaterThan(wide[0].x + wide[0].width);
  await page.setViewportSize({ width: 600, height: 900 });
  const narrow = [await boxOf(tree(page)), await boxOf(details)] as const;
  expect(narrow[1].y).toBeGreaterThanOrEqual(narrow[0].y + narrow[0].height);
});
