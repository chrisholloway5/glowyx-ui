import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/bars-loader.fixture");
const variants = ["wave", "center", "fade", "level"] as const;

const look = (page: Page, id: string) =>
  page.getByTestId(id).evaluate((root) => {
    const bar = root.querySelector("[data-slot=bars-loader-bar]") as HTMLElement;
    const fill = bar.firstElementChild as HTMLElement;
    return {
      moving: root
        .getAnimations({ subtree: true })
        .filter((animation) => animation.playState === "running").length,
      rest: getComputedStyle(bar, "::before").opacity,
      height: getComputedStyle(bar, "::before").height,
      fill: getComputedStyle(fill).visibility,
    };
  });

test("paused bars sink to a quarter, and rise again", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const playing = { moving: 4, rest: "0", height: "10px", fill: "visible" };
  for (const id of variants) expect(await look(page, id), id).toEqual(playing);

  await page.getByRole("button", { name: "Pause" }).click();
  for (const id of variants) {
    await expect
      .poll(() => look(page, id), id)
      .toEqual({ moving: 0, rest: "1", height: "10px", fill: "hidden" });
  }
  await page.getByRole("button", { name: "Play" }).click();
  for (const id of variants) await expect.poll(() => look(page, id), id).toEqual(playing);
});

test("a bar that is paused never jumps higher on its way down", async ({ page }) => {
  await open(page);
  const heights = await page.getByTestId("wave").evaluate(async (root) => {
    const fills = [...root.querySelectorAll("[data-slot=bars-loader-fill]")];
    const read = () => fills.map((fill) => fill.getBoundingClientRect().height);
    const seen: number[][] = [];
    document.querySelector("button")?.click();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const until = performance.now() + 400;
    while (performance.now() < until) {
      seen.push(read());
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    return seen;
  });
  heights.slice(1).forEach((now, frame) => {
    now.forEach((height, bar) => {
      expect(height).toBeLessThanOrEqual((heights[frame]?.[bar] ?? 0) + 0.01);
    });
  });
  // Below the quarter that stands in its place.
  for (const height of heights.at(-1) ?? []) expect(height).toBeLessThanOrEqual(10.01);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("stands still at uneven heights, and at a quarter when paused", async ({ page }) => {
    await open(page);
    const heights = () =>
      page
        .getByTestId("level")
        .locator("[data-slot=bars-loader-fill]")
        .evaluateAll((fills) =>
          fills.map((fill) => Math.round(fill.getBoundingClientRect().height)),
        );
    expect(await heights()).toEqual([24, 40, 18, 32]);
    expect((await look(page, "level")).moving).toBe(0);
    await page.getByRole("button", { name: "Pause" }).click();
    expect(await look(page, "level")).toMatchObject({ moving: 0, rest: "1", fill: "hidden" });
  });
});
