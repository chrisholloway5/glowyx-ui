import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-resize-handle.fixture");

const line = (page: Page) => page.getByRole("separator", { name: "Width" });
const width = (page: Page) =>
  page.locator("#pane").evaluate((el) => Math.round(el.getBoundingClientRect().width));

/** Presses the middle of the line and moves by so many px, without letting go. */
async function drag(page: Page, by: number) {
  const box = await line(page).boundingBox();
  if (!box) throw new Error("The line has no box");
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + by, y + 20, { steps: 6 });
}

test("follows the pointer over a frame, and selects no text", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await drag(page, 150);
  await expect.poll(() => width(page)).toBe(350);
  await expect(line(page)).toHaveAttribute("aria-valuenow", "350");
  expect(await page.evaluate(() => String(getSelection()))).toBe("");
  await page.mouse.up();
  await expect(page.getByText("still")).toBeVisible();
  expect(await width(page)).toBe(350);
});

test("Escape puts the old size back while it is held", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await drag(page, -60);
  await expect.poll(() => width(page)).toBe(140);
  await page.keyboard.press("Escape");
  await expect.poll(() => width(page)).toBe(200);
  await page.mouse.move(500, 60);
  await page.mouse.up();
  expect(await width(page)).toBe(200);
});

test("the line follows the arrows and the pointer from right to left", async ({ page }) => {
  await open(page, { dir: "rtl" });
  await line(page).press("ArrowLeft");
  expect(await width(page)).toBe(210);
  await drag(page, -50);
  await page.mouse.up();
  await expect.poll(() => width(page)).toBe(260);
});
