import { expect, test } from "@playwright/test";
import { fingersOn } from "./fingers.js";
import { itemPage } from "./page.js";

const { open } = itemPage("use-turn-gesture");

/** A place round the middle of the picture, so many degrees from the top. */
const at = (degrees: number) => {
  const angle = (degrees * Math.PI) / 180;
  // Whole pixels: some engines round a press and not a move.
  return {
    x: Math.round(100 + 70 * Math.sin(angle)),
    y: Math.round(100 - 70 * Math.cos(angle)),
  };
};
const round = (from: number, to: number) =>
  Array.from({ length: Math.abs(to - from) / 15 }, (_, i) =>
    at(from + Math.sign(to - from) * 15 * (i + 1)),
  );

test("turns with the mouse beyond a full turn, while the element turns too @engines", async ({
  page,
}) => {
  await open(page, "Picture");
  await page.mouse.move(at(30).x, at(30).y);
  await page.mouse.down();
  await expect(page.getByTestId("turning")).toHaveText("true");
  for (const { x, y } of round(30, 480)) await page.mouse.move(x, y);
  await expect(page.getByTestId("angle")).toHaveText("450");
  for (const { x, y } of round(480, 390)) await page.mouse.move(x, y);
  await expect(page.getByTestId("angle")).toHaveText("360");
  await page.mouse.up();
  await expect(page.getByTestId("calls")).toHaveText("start end");
  await expect(page.getByTestId("turning")).toHaveText("false");
});

test("goes back to where it was with Escape @engines", async ({ page }) => {
  await open(page, "Picture");
  await page.mouse.move(at(0).x, at(0).y);
  await page.mouse.down();
  for (const { x, y } of round(0, 90)) await page.mouse.move(x, y);
  await expect(page.getByTestId("angle")).toHaveText("90");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("calls")).toHaveText("start canceled");
  await expect(page.getByTestId("angle")).toHaveText("0");
  await page.mouse.move(at(180).x, at(180).y);
  await page.mouse.up();
  await expect(page.getByTestId("angle")).toHaveText("0");
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  test("turns, and the page stays where it is @engines", async ({ page }) => {
    await open(page, "Picture");
    const touch = await fingersOn(page);
    await touch("touchStart", [at(180)]);
    for (const place of round(180, 270)) await touch("touchMove", [place]);
    await expect(page.getByTestId("angle")).toHaveText("90");
    await touch("touchEnd", []);
    await expect(page.getByTestId("calls")).toHaveText("start end");
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });
});
