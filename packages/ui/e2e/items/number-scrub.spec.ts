import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/number-scrub.fixture", "body{margin:0}");
const field = (page: Page, name = "Width") => page.getByRole("textbox", { name });
const handles = (page: Page) => page.locator("[data-slot=number-scrub]");

async function middle(page: Page, at: number) {
  const box = await handles(page).nth(at).boundingBox();
  if (!box) throw new Error("no handle");
  return [box.x + box.width / 2, box.y + box.height / 2] as const;
}
const selected = (page: Page, name?: string) =>
  field(page, name).evaluate((input: HTMLInputElement) =>
    input.value.slice(input.selectionStart ?? 0, input.selectionEnd ?? 0),
  );

test("a drag changes the number and is one commit, a press selects it", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  // Under a mouse that is only played, Firefox puts a locked pointer back to the middle and counts that
  // as a move. A browser may refuse the lock, and then the drag goes on without it.
  if (browserName === "firefox") {
    await page.addInitScript(() => {
      Element.prototype.requestPointerLock = () => Promise.reject(new Error("no lock"));
    });
  }
  await open(page);
  for (const [at, name, before] of [
    [0, "Width", 320],
    [1, "Budget", 10],
  ] as const) {
    const [x, y] = await middle(page, at);
    await page.mouse.click(x, y);
    await expect(field(page, name)).toBeFocused();
    expect(await selected(page, name)).toBe(String(before));
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 60, y, { steps: 6 });
    await expect(field(page, name)).not.toHaveValue(String(before));
    await page.mouse.up();
    await expect.poll(() => page.evaluate(() => document.pointerLockElement)).toBeNull();
  }
  const now = await field(page).inputValue();
  expect(Number(now)).toBeGreaterThan(330);
  await expect(page.locator("output")).toHaveText(now);
});

test("Escape brings the number back and lets go of the pointer", async ({ page }) => {
  await open(page);
  const [x, y] = await middle(page, 0);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 40, y, { steps: 4 });
  await expect(field(page)).not.toHaveValue("320");
  await page.keyboard.press("Escape");
  await expect(field(page)).toHaveValue("320");
  await expect.poll(() => page.evaluate(() => document.pointerLockElement)).toBeNull();
  await page.mouse.move(x + 80, y, { steps: 4 });
  await page.mouse.up();
  await expect(field(page)).toHaveValue("320");
  await expect(page.locator("output")).toBeEmpty();
});

test("a sum is worked out on Enter, and the result is selected", async ({ page }) => {
  await open(page);
  await field(page).focus();
  await page.keyboard.press("End");
  await page.keyboard.type(" / 2 - 10");
  await expect(field(page)).toHaveValue("320 / 2 - 10");
  await page.keyboard.press("Enter");
  await expect(field(page)).toHaveValue("150");
  expect(await selected(page)).toBe("150");
  await expect(page.locator("output")).toHaveText("150");
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 500 } });

  test("goes sideways without scrolling, and scrolls up and down", async ({ page }) => {
    await open(page);
    const [x, y] = await middle(page, 0);
    const session = await page.context().newCDPSession(page);
    const swipe = async (dx: number, dy: number) => {
      const touch = (type: "touchStart" | "touchMove" | "touchEnd", part: number) =>
        session.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: type === "touchEnd" ? [] : [{ x: x + dx * part, y: y + dy * part }],
        });
      await touch("touchStart", 0);
      for (let i = 1; i <= 8; i++) await touch("touchMove", i / 8);
      await touch("touchEnd", 1);
    };
    await swipe(80, 0);
    await expect(field(page)).toHaveValue("360");
    expect(await page.evaluate(() => [scrollX, scrollY])).toEqual([0, 0]);
    await swipe(0, -20);
    await expect(field(page)).toHaveValue("360");
    await expect(page.locator("output")).toHaveText("360");
  });
});
