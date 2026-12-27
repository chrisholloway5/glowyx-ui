import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import { fingersOn } from "./fingers.js";

const open = fixture("../items/editable-chart.fixture");
const chart = (page: Page, name: string) => page.getByRole("group", { name });
const slider = (page: Page, name: string, row: string) =>
  chart(page, name).getByRole("slider", { name: row });
const values = (page: Page, name: string) =>
  chart(page, name)
    .getByRole("slider")
    .evaluateAll((all) => all.map((one) => one.getAttribute("aria-valuetext")));
/** The middle of a handle. */
const spot = async (page: Page, name: string, row: string) => {
  const box = await slider(page, name, row).boundingBox();
  if (!box) throw new Error(`${row} has no handle`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};
const saved = (page: Page) => page.getByTestId("saved");

test("a drag that strays sideways moves one handle, on an axis that stands still", async ({
  page,
}) => {
  await open(page);
  const ticks = page
    .getByRole("figure", { name: "Line" })
    .locator("[data-slot=editable-chart-tick]");
  const before = await ticks.allTextContents();
  const { x, y } = await spot(page, "Line", "Apr");
  await page.mouse.move(x, y);
  await page.mouse.down();
  // Up to the edge of the window. Playwright's Firefox ends a drag that leaves it.
  await page.mouse.move(x - 200, 1, { steps: 6 });
  await expect(slider(page, "Line", "Apr")).toHaveAttribute(
    "aria-valuetext",
    before.at(-1) as string,
  );
  expect(await ticks.allTextContents()).toEqual(before);
  expect((await values(page, "Line")).slice(0, 3)).toEqual(["40", "60", "20"]);
  await expect(saved(page)).toHaveText("nothing");
  await page.mouse.up();
  await expect(saved(page)).toHaveText(`40 60 20 ${before.at(-1)}`);
  // Now there is room above it again.
  await expect.poll(() => ticks.allTextContents()).not.toEqual(before);
});

test("the handle stays under the pointer", async ({ page }) => {
  await open(page);
  const { x, y } = await spot(page, "Bars", "Feb");
  await page.mouse.move(x + 6, y + 4);
  await page.mouse.down();
  await page.mouse.move(x + 6, y - 46, { steps: 5 });
  const now = await spot(page, "Bars", "Feb");
  // A step is about two pixels.
  expect(Math.abs(now.y - (y - 50))).toBeLessThan(2.5);
  await page.keyboard.press("Escape");
  await page.mouse.up();
  expect(await values(page, "Bars")).toEqual(["40", "60", "20, locked", "80"]);
  await expect(saved(page)).toHaveText("nothing");
});

test("a click on a handle opens a field, which one Escape closes under the pointer", async ({
  page,
}) => {
  await open(page);
  const { x, y } = await spot(page, "Bars", "Feb");
  await page.mouse.click(x, y);
  const field = chart(page, "Bars").getByRole("textbox", { name: "Feb" });
  await expect(field).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(field).toBeHidden();
  await expect(slider(page, "Bars", "Feb")).toBeFocused();
  await expect(saved(page)).toHaveText("nothing");
});

test("a finger scrolls the page over the chart, and drags a handle", async ({ browser }) => {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 400, height: 700 } });
  await open(page);
  const glass = await fingersOn(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x = 0, y = 0) =>
    glass(type, type === "touchEnd" ? [] : [{ x, y }]);
  const slide = async (x: number, y: number, by: number) => {
    for (let i = 1; i <= 8; i++) await touch("touchMove", x, y + (by * i) / 8);
  };
  const start = await spot(page, "Bars", "Feb");

  // On the handle at once, and the page stays where it is.
  await touch("touchStart", start.x, start.y);
  await slide(start.x, start.y, 40);
  await touch("touchEnd");
  await expect(saved(page)).not.toHaveText("nothing");
  expect(await page.evaluate(() => scrollY)).toBe(0);
  const after = await values(page, "Bars");
  expect(Number(after[1])).toBeLessThan(50);
  expect(after[2]).toBe("20, locked");
  expect(after.reduce((sum, value) => sum + Number.parseInt(value ?? "", 10), 0)).toBe(200);

  // In the column a finger that rests takes it too.
  await touch("touchStart", start.x, start.y + 80);
  await page.waitForTimeout(450);
  await slide(start.x, start.y + 80, -30);
  await touch("touchEnd");
  await expect.poll(() => values(page, "Bars")).not.toEqual(after);
  expect(await page.evaluate(() => scrollY)).toBe(0);

  // One that doesn't scrolls.
  const last = await values(page, "Bars");
  await touch("touchStart", start.x, start.y + 80);
  await slide(start.x, start.y + 80, -120);
  await touch("touchEnd");
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(50);
  expect(await values(page, "Bars")).toEqual(last);
  await page.close();
});

test("Tab goes from value to value, and to nothing else in the chart", async ({ page }) => {
  await open(page);
  for (const row of ["Jan", "Feb", "Mar", "Apr"]) {
    await page.keyboard.press("Tab");
    await expect(slider(page, "Line", row)).toBeFocused();
  }
  await page.keyboard.press("Tab");
  await expect(slider(page, "Bars", "Jan")).toBeFocused();
});
