import { expect, type Locator, test } from "@playwright/test";
import { itemPage, testEffectPage } from "./page.js";

const everywhere = { tag: "@engines" };
const { open } = itemPage("shine-sweep");
testEffectPage("shine-sweep", open, { scene: "Again" });

const passes = (root: Locator) =>
  root.evaluate(
    (el) => el.getAnimations({ subtree: true }).filter((a) => a.playState === "running").length,
  );
/** Stops the pass at a share of its way, and says where the band's corners are beside the element. */
const holdAt = (root: Locator, share: number) =>
  root.evaluate((el, share) => {
    const [pass] = el.getAnimations({ subtree: true });
    if (!pass) throw new Error("No pass");
    pass.pause();
    pass.currentTime = Number(pass.effect?.getComputedTiming().endTime) * share;
    const band = (el.firstElementChild as Element).getBoundingClientRect();
    const box = el.getBoundingClientRect();
    return { from: band.left - box.left, to: band.right - box.left, width: box.width };
  }, share);

test(
  "a mouse sets off one pass that goes on when it leaves, and none follows on its heels",
  everywhere,
  async ({ page }) => {
    const root = await open(page, "Slow");
    const host = page.getByTestId("host");
    expect(await passes(root)).toBe(0);
    await host.hover();
    await expect.poll(() => passes(root)).toBe(1);
    await page.mouse.move(700, 5);
    expect(await passes(root)).toBe(1);
    await host.hover();
    expect(await passes(root)).toBe(1);
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  test(
    `the band is outside at both ends, corners and all: ${dir}`,
    everywhere,
    async ({ page }) => {
      const root = await open(page, "Slow", { dir });
      await page.getByTestId("host").hover();
      await expect.poll(() => passes(root)).toBe(1);
      const start = await holdAt(root, 0);
      const middle = await holdAt(root, 0.5);
      const end = await holdAt(root, 0.99999);
      const [left, right] = dir === "ltr" ? [start, end] : [end, start];
      expect(left.to).toBeLessThanOrEqual(0);
      expect(right.from).toBeGreaterThanOrEqual(right.width - 0.1);
      expect(middle.from).toBeGreaterThan(-100);
      expect(middle.to).toBeLessThan(middle.width + 100);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    },
  );
}

test(
  "the keyboard's focus sets it off, and the press reaches the button",
  everywhere,
  async ({ page }) => {
    const root = await open(page, "Slow");
    await page.keyboard.press("Tab");
    expect(await passes(root)).toBe(0);
    await page.keyboard.press("Tab");
    await expect(page.getByTestId("host")).toBeFocused();
    await expect.poll(() => passes(root)).toBe(1);

    await open(page, "Pressed");
    await page.getByRole("button").click();
    await expect(page.getByRole("button")).toHaveText("Book!");
  },
);

test("passes again and again, but not while it is scrolled away", everywhere, async ({ page }) => {
  const root = await open(page, "Again");
  // Often: once a second would fall between two passes each time.
  await expect.poll(() => passes(root), { intervals: [70] }).toBe(1);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(root).toHaveAttribute("data-paused", "");
  await expect.poll(() => passes(root), { intervals: [70] }).toBe(0);
  await page.waitForTimeout(1300);
  expect(await passes(root)).toBe(0);
});

test("waits until most of it is seen", everywhere, async ({ page }) => {
  const root = await open(page, "Below");
  await page.waitForTimeout(300);
  expect(await passes(root)).toBe(0);
  await root.scrollIntoViewIfNeeded();
  await expect.poll(() => passes(root)).toBe(1);
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });
  test("a tap presses the button and draws nothing", async ({ page }) => {
    const root = await open(page, "Slow");
    await page.getByTestId("host").tap();
    await page.waitForTimeout(200);
    expect(await passes(root)).toBe(0);
  });
});
