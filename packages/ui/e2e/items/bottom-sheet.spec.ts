import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import { fingersOn } from "./fingers.js";

const load = fixture("../items/bottom-sheet.fixture");

/** A phone, and reduced motion, so that a sheet is measured where it comes to rest. */
test.use({
  contextOptions: { reducedMotion: "reduce" },
  hasTouch: true,
  isMobile: true,
  viewport: { width: 400, height: 800 },
});

async function show(page: Page, name: string) {
  await load(page, { host: "body{margin:0}" });
  await page.evaluate(() => {
    const viewport = document.createElement("meta");
    viewport.name = "viewport";
    viewport.content = "width=device-width, initial-scale=1";
    document.head.append(viewport);
  });
  await expect.poll(() => page.evaluate(() => window.innerWidth)).toBe(400);
  await page.evaluate(() => window.scrollTo(0, 100));
  await page.getByRole("button", { name, exact: true }).click();
  const sheet = page.getByRole("dialog", { name });
  await expect(sheet).toBeVisible();
  await expect.poll(() => sheet.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  return {
    sheet,
    body: sheet.locator("[data-slot=bottom-sheet-body]"),
    handle: sheet.locator("[data-slot=bottom-sheet-handle-button]"),
    done: sheet.getByRole("button", { name: "Done" }),
    /** How much of it is in sight. */
    height: async () => {
      const box = await sheet.boundingBox();
      return Math.round((page.viewportSize()?.height ?? 0) - (box?.y ?? 0));
    },
  };
}

/** Puts a finger on the element, `at` px below its top, slides it down by `distance`, and lifts it once it has rested. */
async function slide(page: Page, element: Locator, at: number, distance: number) {
  const box = await element.boundingBox();
  if (!box) throw new Error("It isn't drawn");
  const glass = await fingersOn(page);
  const finger = (type: "touchStart" | "touchMove" | "touchEnd", y?: number) =>
    glass(type, y === undefined ? [] : [{ x: 200, y }]);
  const from = box.y + at;
  await finger("touchStart", from);
  const step = Math.sign(distance) * 10;
  for (let moved = step; Math.abs(moved) <= Math.abs(distance); moved += step)
    await finger("touchMove", from + moved);
  // A flick would go further than the finger.
  await page.waitForTimeout(150);
  await finger("touchMove", from + distance);
  await finger("touchEnd");
}

test("the keyboard steps through the heights, and the buttons stay in sight at each", async ({
  page,
}) => {
  const { handle, height, done, sheet } = await show(page, "Heights");
  await expect.poll(height).toBe(200);
  await expect(done).toBeInViewport({ ratio: 1 });
  await handle.focus();
  await page.keyboard.press("ArrowUp");
  await expect.poll(height).toBe(400);
  await expect(handle).toHaveAccessibleName(/52% open/);
  await expect(done).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Enter");
  await expect.poll(height).toBe(776);
  await expect(handle).toHaveAccessibleName(/Fully open/);
  await expect(done).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Enter");
  await expect.poll(height).toBe(200);
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(page.getByRole("button", { name: "Heights" })).toBeFocused();
});

test("opening and closing leaves the page where it was", async ({ page }) => {
  const { done, sheet } = await show(page, "Heights");
  expect(await page.evaluate(() => window.scrollY)).toBe(100);
  await done.click();
  await expect(sheet).toBeHidden();
  expect(await page.evaluate(() => window.scrollY)).toBe(100);
});

test("a finger takes it to the nearest height, and off the screen", async ({ page }) => {
  const { sheet, height } = await show(page, "Heights");
  await expect.poll(height).toBe(200);
  await slide(page, sheet, 40, -180);
  await expect.poll(height).toBe(400);
  await slide(page, sheet, 40, -350);
  await expect.poll(height).toBe(776);
  await slide(page, sheet, 40, 740);
  await expect(sheet).toBeHidden();
});

test.describe("without a touch screen", () => {
  // On one, Playwright's Firefox sends no pointer events for a mouse.
  test.use({ hasTouch: false, isMobile: false });

  test("a mouse drags it by the handle, and a press on that goes up", async ({ page }) => {
    const { handle, height } = await show(page, "Heights");
    await expect.poll(height).toBe(200);
    const middle = async () => {
      const box = await handle.boundingBox();
      if (!box) throw new Error("It isn't drawn");
      return [box.x + box.width / 2, box.y + box.height / 2] as const;
    };
    const [x, y] = await middle();
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y - 190, { steps: 10 });
    await page.waitForTimeout(150);
    await page.mouse.up();
    await expect.poll(height).toBe(400);
    await page.mouse.click(...(await middle()));
    await expect.poll(height).toBe(776);
  });
});

test("a scrolled body scrolls back before the sheet moves", async ({ page }) => {
  const { handle, body, height, sheet } = await show(page, "Heights");
  await handle.focus();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await expect.poll(height).toBe(776);
  await body.evaluate((el) => el.scrollTo(0, 150));
  await slide(page, body, 60, 300);
  await expect.poll(() => body.evaluate((el) => el.scrollTop)).toBeLessThan(150);
  await expect(sheet).toBeVisible();
  expect(await height()).toBe(776);
});

for (const name of ["Low", "One"]) {
  test(`the end of the text can be reached in a sheet that stops half way: ${name}`, async ({
    page,
  }) => {
    const { handle, body, done, sheet, height } = await show(page, name);
    if (name === "Low") {
      await handle.focus();
      await page.keyboard.press("ArrowUp");
    }
    await expect.poll(height).toBe(400);
    await body.evaluate((el) => el.scrollTo(0, el.scrollHeight));
    const end = await sheet.getByText("Line 60", { exact: true }).boundingBox();
    const foot = await done.boundingBox();
    expect((end?.y ?? 900) + (end?.height ?? 0)).toBeLessThanOrEqual(foot?.y ?? 0);
  });
}

test("Tab brings up what is out of sight in a sheet without a body too", async ({ page }) => {
  const { sheet, height } = await show(page, "Bare");
  await expect.poll(height).toBe(200);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const deep = sheet.getByRole("button", { name: "Deep" });
  await expect(deep).toBeFocused();
  await expect(deep).toBeInViewport({ ratio: 1 });
});

test("one that can't be dismissed stands a swipe, Escape and a press outside", async ({ page }) => {
  const { sheet, done, height } = await show(page, "Kept");
  await expect.poll(height).toBe(776);
  await page.keyboard.press("Escape");
  await page.mouse.click(200, 8);
  await slide(page, sheet, 30, 600);
  await expect.poll(height).toBe(776);
  await done.click();
  await expect(sheet).toBeHidden();
});

test("the page behind stays in use without modal", async ({ page }) => {
  const { sheet, height } = await show(page, "Map");
  await expect.poll(height).toBe(160);
  await page.getByRole("button", { name: "Pressed 0" }).click();
  await expect(page.getByRole("button", { name: "Pressed 1" })).toBeVisible();
  await expect(sheet).toBeVisible();
  expect(await height()).toBe(160);
});

test("it keeps its height when the phone is turned", async ({ page }) => {
  const { handle, height } = await show(page, "Heights");
  await handle.focus();
  await page.keyboard.press("ArrowUp");
  await expect.poll(height).toBe(400);
  await page.setViewportSize({ width: 800, height: 400 });
  await expect.poll(height).toBe(200);
});

test("the buttons stand on the keyboard", async ({ page }) => {
  const { done } = await show(page, "Kept");
  // As Base UI writes it when a phone's keyboard lies over the page.
  await page.addStyleTag({
    content: "[data-slot=bottom-sheet-viewport]{--drawer-keyboard-inset:300px!important}",
  });
  await expect
    .poll(async () => {
      const box = await done.boundingBox();
      return box ? box.y + box.height : 0;
    })
    .toBeLessThanOrEqual(500);
  await expect(done).toBeInViewport({ ratio: 1 });
});
