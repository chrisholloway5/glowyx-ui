import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import { fingersOn } from "./fingers.js";

const open = fixture("../items/use-drag-gesture.fixture", "body { margin: 0 }");

const calls = (page: Page, axis = "x") => page.getByTestId(`${axis}-calls`);
const at = (page: Page, axis = "x") => page.getByTestId(`${axis}-at`);
const marked = (page: Page) => page.evaluate(() => String(getSelection()));
const middle = async (page: Page, words: string) => {
  const box = await page.getByText(words).boundingBox();
  if (!box) throw new Error("No box");
  return [box.x + box.width / 2, box.y + box.height / 2] as const;
};

test("leaves a click to the button inside, and takes that of a drag away", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const [x, y] = await middle(page, "Pressed 0");
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 4, y);
  await page.mouse.up();
  await expect(page.getByText("Pressed 1")).toBeVisible();

  await page.mouse.move(100, 10);
  await page.mouse.down();
  await page.mouse.move(130, 10, { steps: 6 });
  await page.mouse.move(100, 10, { steps: 6 });
  await page.mouse.up();
  await expect(calls(page)).toHaveText("start end");
  await expect(page.getByRole("link")).toHaveText("Opened 0");
  await page.mouse.click(100, 10);
  await expect(page.getByRole("link")).toHaveText("Opened 1");
});

test("follows a picture out of the element, and marks no words", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await page.mouse.move(30, 50);
  await page.mouse.down();
  await page.mouse.move(60, 50, { steps: 5 });
  await expect(page.getByTestId("x")).toHaveAttribute("data-dragging");
  // Over the words, over the button beside it, and below.
  await page.mouse.move(500, 300, { steps: 10 });
  await page.mouse.up();
  await expect(at(page)).toHaveText("464 250 right");
  expect(await marked(page)).toBe("");

  const [x, y] = await middle(page, "Some words to mark");
  await page.mouse.move(x - 40, y);
  await page.mouse.down();
  await page.mouse.move(x + 100, y + 60, { steps: 20 });
  expect(await marked(page)).toBe("");
  await page.mouse.up();
  await expect(calls(page)).toHaveText("start end start end");
  // Afterwards they can be marked again.
  await page.mouse.dblclick(x, y);
  expect((await marked(page)).trim()).not.toBe("");
});

test("marks text in a field, and leaves a slider inside to itself", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const field = await page.getByRole("textbox").boundingBox();
  if (!field) throw new Error("No box");
  await page.mouse.move(field.x + 90, field.y + 10);
  await page.mouse.down();
  await page.mouse.move(field.x + 5, field.y + 12, { steps: 5 });
  // Before it leaves the field: what is marked below it differs from system to system.
  const picked = await page
    .getByRole("textbox")
    .evaluate((el: HTMLInputElement) => (el.selectionEnd ?? 0) - (el.selectionStart ?? 0));
  await page.mouse.move(field.x + 5, field.y + 60, { steps: 5 });
  await page.mouse.up();
  expect(picked).toBeGreaterThan(3);
  await expect(calls(page, "y")).toHaveText("");

  const level = await page.getByTestId("level").boundingBox();
  if (!level) throw new Error("No box");
  await page.mouse.move(level.x + 20, level.y + 5);
  await page.mouse.down();
  await page.mouse.move(level.x + 120, level.y + 5, { steps: 5 });
  await page.mouse.up();
  await expect(calls(page)).toHaveText("");
});

test("sets how a finger scrolls, and gives that back", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const set = (axis: string) =>
    page.getByTestId(axis).evaluate((el) => getComputedStyle(el).touchAction.split(" ").sort());
  expect(await set("x")).toEqual(["pan-y", "pinch-zoom"]);
  expect(await set("y")).toEqual(["pan-x", "pinch-zoom"]);
  expect(await set("both")).toEqual(["pinch-zoom"]);
  await page.getByRole("button", { name: "Switch x" }).click();
  expect(await set("x")).toEqual(["manipulation"]);
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  /** Real touches, which the browser may take to scroll. */
  async function swipe(page: Page, [x, y]: [number, number], [dx, dy]: [number, number]) {
    const touch = await fingersOn(page);
    await touch("touchStart", [{ x, y }]);
    for (let i = 1; i <= 10; i++) {
      await touch("touchMove", [{ x: x + (dx * i) / 10, y: y + (dy * i) / 10 }]);
    }
    await touch("touchEnd", []);
  }

  test("drags along the axis from a link, and doesn't open it", async ({ page }) => {
    await open(page);
    await swipe(page, [60, 10], [100, 0]);
    await expect(at(page)).toHaveText("94 0 right");
    await expect(calls(page)).toHaveText("start end");
    await expect(page.getByRole("link")).toHaveText("Opened 0");
    // Chromium itself takes no tap right after a swipe.
    await expect(async () => {
      await page.touchscreen.tap(60, 10);
      await expect(page.getByRole("link")).not.toHaveText("Opened 0", { timeout: 300 });
    }).toPass();
  });

  test("scrolls the page across the axis, and drags nothing", async ({ page }) => {
    await open(page);
    await swipe(page, [150, 110], [0, -100]);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(50);
    await expect(calls(page)).toHaveText("");
  });

  test("drags in every direction on both axes", async ({ page }) => {
    await open(page);
    await swipe(page, [100, 340], [30, -80]);
    await expect(calls(page, "both")).toHaveText("start end");
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });
});

test("a press on its border is a press on it", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const knob = page.getByTestId("knob");
  await knob.scrollIntoViewIfNeeded();
  const { x, y } = (await knob.boundingBox()) as { x: number; y: number };
  // Each side of the border, and what is inside.
  let drags = 0;
  for (const [left, top] of [
    [12, 12],
    [3, 12],
    [21, 12],
    [12, 21],
  ] as const) {
    await page.mouse.move(x + left, y + top);
    await page.mouse.down();
    await page.mouse.move(x + left + 40, y + top, { steps: 4 });
    await page.mouse.up();
    drags += 1;
    await expect(knob).toHaveText(String(drags));
  }
});
