import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const show = fixture("../items/map-frame.fixture");
const takeOver = (page: Page) =>
  page.evaluate(() => (window as unknown as { takeOver: () => void }).takeOver());
const chart = (page: Page, label = "Visitors by city") => page.getByRole("figure", { name: label });
const plot = (page: Page) => chart(page).locator('[data-slot="city-map-plot"]');
const mark = (page: Page, city: string) => chart(page).locator(`[data-city="${city}"]`);
const middle = async (page: Page, city: string) => {
  const box = await mark(page, city).boundingBox();
  if (!box) throw new Error(`${city} has no box`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, width: box.width };
};
const settle = async (page: Page, city: string) => {
  let last = -1;
  await expect
    .poll(async () => {
      const { x } = await middle(page, city);
      const still = Math.abs(x - last) < 0.01;
      last = x;
      return still;
    })
    .toBe(true);
};

test("the server's map has its size and its marks, and nothing moves when the script comes", async ({
  page,
}) => {
  await show(page);
  const before = [await plot(page).boundingBox(), await middle(page, "Oslo")];
  await takeOver(page);
  await expect(chart(page).getByRole("button", { name: "Zoom in" })).toBeVisible();
  expect([await plot(page).boundingBox(), await middle(page, "Oslo")]).toEqual(before);
});

test("marks keep their size while the map grows, and one out of view is brought in", async ({
  page,
}) => {
  await show(page);
  await takeOver(page);
  const before = await middle(page, "Nairobi");
  const zoomIn = chart(page).getByRole("button", { name: "Zoom in" });
  for (let press = 0; press < 3; press++) await zoomIn.click();
  await settle(page, "Nairobi");
  expect((await middle(page, "Nairobi")).width).toBe(before.width);
  const box = await plot(page).boundingBox();
  if (!box) throw new Error("The plot has no box");
  const inside = ({ x, y }: { x: number; y: number }) =>
    x > box.x && x < box.x + box.width && y > box.y && y < box.y + box.height;
  expect(inside(await middle(page, "Sydney"))).toBe(false);

  await chart(page).getByRole("slider").focus();
  await page.keyboard.press("End");
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  await expect(mark(page, "Sydney")).toHaveAttribute("data-active", "");
  await expect.poll(async () => inside(await middle(page, "Sydney"))).toBe(true);
});

test("a drag moves the enlarged map and picks nothing on its way", async ({ page }) => {
  await show(page);
  await takeOver(page);
  await chart(page).getByRole("button", { name: "Zoom in" }).dblclick();
  await settle(page, "Nairobi");
  const from = await middle(page, "Nairobi");
  await page.mouse.move(from.x, from.y);
  await expect(mark(page, "Nairobi")).toHaveAttribute("data-active", "");
  await page.mouse.down();
  await page.mouse.move(from.x - 40, from.y, { steps: 4 });
  await expect(mark(page, "Nairobi")).not.toHaveAttribute("data-active", "");
  await page.mouse.move(from.x - 80, from.y, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => (await middle(page, "Nairobi")).x).toBeLessThan(from.x - 50);
});

test("on a phone the buttons stand below the map and not on it", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 1200 });
  await show(page);
  await takeOver(page);
  await chart(page).getByRole("button", { name: "Zoom in" }).click();
  const box = await plot(page).boundingBox();
  for (const name of ["Zoom in", "Move left"]) {
    const own = await chart(page).getByRole("button", { name }).boundingBox();
    expect(own?.y, name).toBeGreaterThanOrEqual((box?.y ?? 0) + (box?.height ?? 0));
  }
});
