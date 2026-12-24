import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/horizon-chart.fixture");
const part = (page: Page, name: string) => page.locator(`[data-slot="horizon-chart-${name}"]`);
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("It has no box.");
  return box;
};

for (const width of [320, 1000]) {
  test(`each name and each value stands at its row, ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 600 });
    await open(page);
    await expect(part(page, "lane")).toHaveCount(40);
    for (const i of [0, 21, 39]) {
      const lane = await boxOf(part(page, "lane").nth(i));
      expect(lane.height).toBeCloseTo(28, 0);
      for (const name of ["name", "value"]) {
        const box = await boxOf(part(page, name).nth(i));
        expect(Math.abs(box.y + box.height / 2 - (lane.y + lane.height / 2))).toBeLessThan(1);
      }
      const name = await boxOf(part(page, "name-text").nth(i));
      const value = await boxOf(part(page, "value").nth(i));
      if (width > 448) expect(name.x + name.width).toBeLessThanOrEqual(lane.x);
      else expect(name.x).toBeGreaterThanOrEqual(lane.x);
      expect(value.x).toBeGreaterThanOrEqual(lane.x + lane.width - 1);
    }
  });
}

test("the names of the moments stay at the top while the rows scroll by", async ({ page }) => {
  await open(page);
  const box = await boxOf(page.getByTestId("box"));
  const axis = part(page, "axis-bar");
  expect((await boxOf(axis)).y).toBeGreaterThan(box.y + 20);
  await page.getByTestId("box").evaluate((element) => element.scrollTo(0, 500));
  await expect.poll(async () => Math.round((await boxOf(axis)).y - box.y)).toBe(0);
  // It lies on the rows, on a ground of its own.
  const back = await boxOf(part(page, "axis-back"));
  expect(Math.round(back.y - box.y)).toBe(0);
});

test("a row that the keyboard goes to comes into view", async ({ page }) => {
  await open(page);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const slider = page.getByRole("slider", { name: "Load" });
  await slider.focus();
  // Before the first one come all of them, and then the last.
  await page.keyboard.press("ArrowUp");
  await expect(slider).toHaveAttribute("aria-valuetext", /^Server 40, 47: /);
  await expect(part(page, "row").last()).toBeInViewport({ ratio: 1 });
  for (let i = 0; i < 15; i++) await page.keyboard.press("ArrowUp");
  await expect(slider).toHaveAttribute("aria-valuetext", /^Server 25, /);
  const [row, axis] = [await boxOf(part(page, "row").nth(24)), await boxOf(part(page, "axis-bar"))];
  expect(row.y).toBeGreaterThanOrEqual(axis.y + axis.height);
});
