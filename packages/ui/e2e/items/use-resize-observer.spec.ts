import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-resize-observer.fixture");

test("gives a canvas its size in the same frame, without a render or an error", {
  tag: "@engines",
}, async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", ({ message }) => errors.push(message));
  await open(page);
  await expect(page.locator("canvas")).toHaveJSProperty("width", 300);
  const widths = await page.getByTestId("box").evaluate(async (box) => {
    const canvas = box.querySelector("canvas") as HTMLCanvasElement;
    const seen: number[] = [];
    for (const width of [320, 340, 360]) {
      await new Promise(requestAnimationFrame);
      box.style.width = `${width}px`;
      // Its own size is written after the layout of this frame, so it is there in the next.
      await new Promise(requestAnimationFrame);
      seen.push(canvas.width);
    }
    return seen;
  });
  expect(widths).toEqual([320, 340, 360]);
  expect(await page.evaluate(() => document.body.dataset.renders)).toBe("1");
  expect(errors).toEqual([]);
});
