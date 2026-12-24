import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/chart-patterns.fixture");

/** How dark the middle of a part is, 0 for white to 1 for the full colour: pixel by pixel, in rows. */
async function pixels(page: Page, part: string): Promise<number[][]> {
  const box = await page.getByTestId(part).boundingBox();
  if (!box) throw new Error(`${part} has no box`);
  // Clear of the outline.
  const clip = { x: Math.round(box.x) + 4, y: Math.round(box.y) + 4, width: 24, height: 24 };
  const picture = (await page.screenshot({ clip, scale: "css" })).toString("base64");
  return page.evaluate(async (picture) => {
    const image = new Image();
    image.src = `data:image/png;base64,${picture}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 24;
    const context = canvas.getContext("2d") as CanvasRenderingContext2D;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, 24, 24);
    return Array.from({ length: 24 }, (_, y) =>
      Array.from({ length: 24 }, (_, x) => 1 - (data[(y * 24 + x) * 4] as number) / 255),
    );
  }, picture);
}

/** The share of a part that has its colour. */
const cover = (rows: number[][]) => rows.flat().reduce((sum, dark) => sum + dark, 0) / 24 ** 2;

/** The parts' covers in the HTML fills: all, 30%, a third, a circle of 1.25px in 5px, two lines of 1px in 6px. */
const covers = [1, 0.3, 1 / 3, 0.196, 0.306, 1 / 3, 1 / 3, 1 / 3];

test.describe("patterns", { tag: "@engines" }, () => {
  for (const width of [320, 960]) {
    test(`cover as much as the legend's fills in a drawing ${width}px wide`, async ({ page }) => {
      await open(page);
      for (const [index, expected] of covers.entries()) {
        const rows = await pixels(page, `part-${width}-true-${index}`);
        expect(Math.abs(cover(rows) - expected), `part ${index}`).toBeLessThan(0.07);
      }
    });
  }

  test("run each their own way", async ({ page }) => {
    await open(page);
    const row = (rows: number[][], y: number) => rows[y] as number[];
    // Level stripes have rows of one shade, upright ones columns.
    const level = await pixels(page, "part-320-true-5");
    expect(new Set(row(level, 3).map((dark) => dark.toFixed(1))).size).toBe(1);
    const upright = await pixels(page, "part-320-true-6");
    expect(row(upright, 3).map((dark) => dark.toFixed(1))).toEqual(
      row(upright, 9).map((dark) => dark.toFixed(1)),
    );
    /** How alike the picture is to itself, moved a pixel down and one to the left or the right. */
    const slant = (rows: number[][], by: number) => {
      let off = 0;
      for (let y = 0; y < 23; y++) {
        for (let x = 1; x < 23; x++) {
          off += Math.abs((row(rows, y)[x] as number) - (row(rows, y + 1)[x + by] as number));
        }
      }
      return off;
    };
    const rising = await pixels(page, "part-320-true-2");
    expect(slant(rising, -1)).toBeLessThan(slant(rising, 1) / 2);
    const falling = await pixels(page, "part-320-true-7");
    expect(slant(falling, 1)).toBeLessThan(slant(falling, -1) / 2);
  });

  test("hatch a mark without a value as in HTML", async ({ page }) => {
    await open(page);
    const drawn = cover(await pixels(page, "none-svg"));
    expect(drawn).toBeGreaterThan(0.03);
    expect(Math.abs(drawn - cover(await pixels(page, "none-html")))).toBeLessThan(0.07);
  });

  test("stay away from plain marks", async ({ page }) => {
    await open(page);
    for (let index = 0; index < 8; index++) {
      expect(cover(await pixels(page, `part-320-false-${index}`))).toBeGreaterThan(0.99);
    }
  });
});

test.describe("in forced colours", () => {
  test.use({ contextOptions: { forcedColors: "active" } });

  test("plain marks take the patterns too", async ({ page }) => {
    await open(page);
    for (const [index, expected] of covers.entries()) {
      const covered = cover(await pixels(page, `part-320-false-${index}`));
      // No tints there: the second is hollow.
      expect(Math.abs(covered - (index === 1 ? 0 : expected)), `part ${index}`).toBeLessThan(0.07);
    }
  });
});
