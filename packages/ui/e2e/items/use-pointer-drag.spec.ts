import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-pointer-drag.fixture", "body { margin: 0 }");

const at = (page: Page, name = "both") => page.getByTestId(`${name}-at`);
const calls = (page: Page, name = "both") => page.getByTestId(`${name}-calls`);

test("follows the pointer from a picture over a frame, and marks no text", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await page.mouse.move(50, 50);
  await page.mouse.down();
  await expect(at(page)).toHaveText("0.25 0.50");
  await page.mouse.move(150, 90, { steps: 5 });
  await expect(at(page)).toHaveText("0.75 0.90");
  await page.mouse.move(300, 50, { steps: 5 });
  await expect(at(page)).toHaveText("1.00 0.50");
  expect(await page.evaluate(() => String(getSelection()))).toBe("");
  await page.mouse.up();
  await expect(calls(page)).toHaveText("start end");
});

test("leaves the focus with the input that onStart gave it to", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const range = page.getByRole("slider", { name: "both" });
  await page.mouse.click(150, 80);
  await expect(range).toBeFocused();
  // Once more, now that it has the focus already.
  await page.mouse.click(120, 80);
  await expect(range).toBeFocused();
});

test("goes on where the element is once the page has scrolled", async ({ page }) => {
  await open(page);
  await page.mouse.move(50, 80);
  await page.mouse.down();
  await page.evaluate(() => scrollTo(0, 40));
  await page.mouse.move(100, 20);
  await expect(at(page)).toHaveText("0.50 0.60");
  await page.mouse.up();
});

// The pointer's capture begins with its next event, so the two end in different ways.
for (const moved of [true, false]) {
  test(`ends when the element is taken out of the page ${moved ? "during a move" : "at once"}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page);
    await page.mouse.move(50, 50);
    await page.mouse.down();
    if (moved) await page.mouse.move(55, 50);
    await expect(calls(page)).toHaveText("start");
    await page.getByTestId("both").evaluate((el) => el.remove());
    // Below both rows, clear of the frames.
    await page.mouse.move(60, 400);
    await expect(calls(page)).toHaveText("start canceled");
    await page.mouse.up();
  });
}

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  /** Real touches, which the browser may take to scroll. Chromium only. */
  async function swipe(page: Page, [x, y]: [number, number], [dx, dy]: [number, number]) {
    const session = await page.context().newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", points: object[]) =>
      session.send("Input.dispatchTouchEvent", { type, touchPoints: points as never });
    await touch("touchStart", [{ x, y }]);
    for (let i = 1; i <= 8; i++) {
      await touch("touchMove", [{ x: x + (dx * i) / 8, y: y + (dy * i) / 8 }]);
    }
    await touch("touchEnd", []);
  }

  test("drags in every direction, begun on what is inside", async ({ page }) => {
    await open(page);
    await swipe(page, [50, 90], [100, -80]);
    await expect(at(page)).toHaveText("0.75 0.10");
    await expect(calls(page)).toHaveText("start end");
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });

  test("scrolls the page across the axis, and says that the drag is off", async ({ page }) => {
    await open(page);
    await swipe(page, [50, 180], [0, -120]);
    await expect(calls(page, "sideways")).toHaveText("start canceled");
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(50);
  });

  test("drags along the axis", async ({ page }) => {
    await open(page);
    await swipe(page, [50, 150], [100, 0]);
    await expect(at(page, "sideways")).toHaveText("0.75 0.50");
    await expect(calls(page, "sideways")).toHaveText("start end");
  });

  test("a tap counts, and leaves the focus where onStart put it", async ({ page }) => {
    await open(page);
    await page.touchscreen.tap(150, 80);
    await expect(at(page)).toHaveText("0.75 0.80");
    await expect(page.getByRole("slider", { name: "both" })).toBeFocused();
  });
});
