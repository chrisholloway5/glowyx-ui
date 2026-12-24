import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("liquid-gauge");

/** Where the two texts stand, from half a second into the wave on. The second is cut by what moves. */
const texts = (page: Page) =>
  page.evaluate(async () => {
    const seen: number[] = [];
    for (let i = 0; i < 5; i++) {
      await new Promise((done) => setTimeout(done, 60));
      const [above, under] = ["value", "value-under"].map((name) =>
        document.querySelector(`[data-slot=liquid-gauge-${name}]`)?.getBoundingClientRect(),
      );
      if (!above || !under) throw new Error("There is no text.");
      seen.push(Math.abs(above.left - under.left) + Math.abs(above.top - under.top));
    }
    return Math.max(...seen);
  });
const running = (page: Page) =>
  page.evaluate(
    () =>
      document
        .getAnimations()
        .filter((one) => one instanceof CSSAnimation && one.playState === "running").length,
  );

test("the number stands still while the wave runs through it", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Wave");
  await expect.poll(() => running(page)).toBe(3);
  expect(await texts(page)).toBeLessThan(0.6);
});

test("the wave rests after five seconds, and goes on only when asked", async ({ page }) => {
  await open(page, "Wave");
  await expect.poll(() => running(page)).toBe(3);
  await page.evaluate(() => {
    for (const one of document.getAnimations()) one.finish();
  });
  expect(await running(page)).toBe(0);
  await page.getByRole("button", { name: "Play" }).click();
  await expect.poll(() => running(page)).toBe(3);
  await page.getByRole("button", { name: "Pause" }).click();
  await expect.poll(() => running(page)).toBe(0);
});
