import { expect, type Page, test } from "@playwright/test";
import { computedColor, fixture } from "../support.js";
import { needs } from "./engines.js";

const open = fixture("../items/chart-canvas.fixture");

/** The pixel at a place of the canvas, in CSS pixels. */
const pixel = (page: Page, x: number, y: number) =>
  page.locator("canvas").evaluate(
    (canvas: HTMLCanvasElement, at) => {
      const ratio = canvas.width / canvas.clientWidth;
      const context = canvas.getContext("2d") as CanvasRenderingContext2D;
      return [...context.getImageData(at.x * ratio, at.y * ratio, 1, 1).data];
    },
    { x, y },
  );

/** A CSS colour as the four numbers that a canvas makes of it. */
const painted = async (page: Page, color: string) => {
  const computed = await computedColor(page, color);
  return page.evaluate((color) => {
    const context = document.createElement("canvas").getContext("2d") as CanvasRenderingContext2D;
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data];
  }, computed);
};

test("draws every shape in the token's colour, and again when a class changes the mode", async ({
  page,
}) => {
  await open(page);
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-draws", /\d/);
  const light = await painted(page, "var(--chart-1)");
  // The sixth shape is a ring, whose middle is open.
  for (const [i, x] of [40, 84, 128, 172, 216, 260, 304, 348].entries()) {
    const found = await pixel(page, x, 50);
    if (i === 5) expect(found[3]).toBe(0);
    else expect(found).toEqual(light);
  }

  const before = Number(await canvas.getAttribute("data-draws"));
  await page.evaluate(() => document.documentElement.classList.add("dark"));
  await expect(canvas).toHaveAttribute("data-draws", String(before + 1));
  const dark = await painted(page, "var(--chart-1)");
  expect(dark).not.toEqual(light);
  expect(await pixel(page, 40, 50)).toEqual(dark);

  // An attribute that changes no colour draws nothing.
  await page.evaluate(() => document.getElementById("theme")?.setAttribute("title", "x"));
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  await expect(canvas).toHaveAttribute("data-draws", String(before + 1));
});

test("follows its box to another size", async ({ page }) => {
  await open(page);
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-draws", /\d/);
  await page.locator("#theme").evaluate((box) => {
    box.style.width = "200px";
  });
  await expect
    .poll(() => canvas.evaluate((el: HTMLCanvasElement) => el.width / devicePixelRatio))
    .toBe(200);
  expect(await pixel(page, 20, 50)).toEqual(await painted(page, "var(--chart-1)"));
});

test("draws 10,000 points in 50ms, and finds one in far less than a frame", async ({
  page,
  browserName,
}) => {
  await open(page);
  const time = page.locator("#time");
  // The best of a few: the machine has other work, too.
  let [drawn, found, bare] = [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, 0];
  await expect(async () => {
    await page.getByRole("button", { name: "Measure" }).click();
    const [a = 0, b = 0, c = 0] = ((await time.textContent()) ?? "").split(" ").map(Number);
    [drawn, found, bare] = [Math.min(drawn, a), Math.min(found, b), bare ? Math.min(bare, c) : c];
    // Without a graphics card WebKit imitates one, on GitHub with few processors, and drawPoints has asked for
    // everything after 5 ms. So there it is held against the browser itself, which copies as many bare pictures. From
    // one canvas for each look, as it once was, the points took twenty times as long as those.
    const card = browserName !== "webkit" || process.platform !== "linux";
    expect(drawn).toBeLessThan(card ? 50 : Math.max(50, 4 * bare));
    expect(found).toBeLessThan(2);
  }).toPass({ timeout: 20_000 });
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });

  test("draws in the system's colour for text", async ({ page, browserName }) => {
    needs("forced colours", browserName);
    await open(page);
    await expect(page.locator("canvas")).toHaveAttribute("data-draws", /\d/);
    expect(await pixel(page, 40, 50)).toEqual(await painted(page, "CanvasText"));
  });
});
