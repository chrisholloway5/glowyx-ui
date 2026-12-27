import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

// Reduced motion, so that a toast is measured where it settles.
test.use({ viewport: { width: 700, height: 600 }, contextOptions: { reducedMotion: "reduce" } });

const { open } = itemPage("toast-extras");

const toasts = (page: Page) => page.locator("[data-slot=toast]");
/** Where each stands, the newest first. */
const places = (page: Page) =>
  toasts(page).evaluateAll((all) =>
    all.map((toast) => {
      const { top, bottom, left, width } = toast.getBoundingClientRect();
      return { top, bottom, left, width };
    }),
  );
/** How far each looks out behind the newest, on the side the pile grows to. */
const peeks = async (page: Page, up: boolean) => {
  const [first, ...rest] = await places(page);
  return rest.map(({ top, bottom }) =>
    Math.round(up ? (first?.top ?? 0) - top : bottom - (first?.bottom ?? 0)),
  );
};

for (const [scene, up] of [
  ["Pile", true],
  ["PileAtTheTop", false],
] as const) {
  test(`${scene}: opens under the pointer without moving the toast there, and closes`, async ({
    page,
  }) => {
    await open(page, scene);
    await page.getByRole("button", { name: "Show three" }).click();
    await expect(toasts(page)).toHaveCount(3);
    await expect.poll(() => peeks(page, up)).toEqual([8, 16]);
    const closed = await places(page);

    const { left = 0, top = 0 } = closed[0] ?? {};
    await page.mouse.move(left + 60, top + 20);
    await expect.poll(async () => (await peeks(page, up))[0]).toBeGreaterThan(40);
    const opened = await places(page);
    expect(opened[0]).toEqual(closed[0]);
    // One beside the other, with 8px between them, and all as wide as each other.
    const inOrder = [...opened].sort((a, b) => a.top - b.top);
    inOrder.slice(1).forEach(({ top }, at) => {
      expect(top - (inOrder[at]?.bottom ?? 0)).toBeCloseTo(8, 0);
    });
    expect(new Set(opened.map(({ width }) => Math.round(width))).size).toBe(1);

    // Through the gap, to the button of the oldest: the pile stays open on the way.
    const later = page.getByRole("button", { name: "Later" });
    const box = await later.boundingBox();
    if (!box) throw new Error("No button");
    await page.mouse.move(box.x + 5, box.y + 5, { steps: 30 });
    expect(await places(page)).toEqual(opened);
    await page.mouse.click(box.x + 5, box.y + 5);
    await expect(toasts(page)).toHaveCount(2);

    await page.mouse.move(5, 300);
    await expect.poll(() => peeks(page, up)).toEqual([8]);
  });
}

test("a pile is a list for a keyboard that comes by F6", async ({ page }) => {
  await open(page, "Pile");
  await page.getByRole("button", { name: "Show three" }).click();
  await expect.poll(() => peeks(page, true)).toEqual([8, 16]);
  await page.keyboard.press("F6");
  await expect.poll(async () => (await peeks(page, true))[0]).toBeGreaterThan(40);
  for (const { top } of await places(page)) expect(top).toBeGreaterThanOrEqual(0);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 500 }, hasTouch: true });

  test("a tap opens the pile", async ({ page }) => {
    await open(page, "Pile");
    await page.getByRole("button", { name: "Show three" }).tap();
    await expect.poll(() => peeks(page, true)).toEqual([8, 16]);
    // Playwright's Firefox sends what a mouse would say in the same breath as the finger. A phone waits, and the page is
    // laid out by then.
    await page.evaluate(() => {
      addEventListener("touchend", () => document.body.getBoundingClientRect());
    });
    await toasts(page).first().locator("[data-slot=toast-title]").tap();
    await expect.poll(async () => (await peeks(page, true))[0]).toBeGreaterThan(40);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
  });
});

test("no toast is wider than the window when the page's text is large", async ({ page }) => {
  await open(page, "List");
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  await page.getByRole("button", { name: "Show three" }).click();
  await expect(toasts(page)).toHaveCount(3);
  const { left = -1, width = 0 } = (await places(page))[0] ?? {};
  expect(left).toBeGreaterThanOrEqual(0);
  expect(left + width).toBeLessThanOrEqual(700);
});

test.describe("the time left", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("stands still while the pointer is with the toasts, and then goes on", async ({ page }) => {
    await open(page, "List");
    await page.getByRole("button", { name: "Show three" }).click();
    const mark = page.locator("[data-slot=toast-timer-mark]");
    const time = () => mark.evaluate((el) => Number(el.getAnimations()[0]?.currentTime));
    await expect.poll(time).toBeGreaterThan(200);
    await toasts(page).first().hover();
    await expect.poll(() => mark.evaluate((el) => el.getAnimations()[0]?.playState)).toBe("paused");
    const held = await time();
    await page.waitForTimeout(300);
    expect(await time()).toBe(held);
    await page.mouse.move(5, 300);
    await expect.poll(time).toBeGreaterThan(held);
  });
});
