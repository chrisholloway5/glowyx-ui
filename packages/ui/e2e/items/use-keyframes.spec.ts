import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-keyframes.fixture");

/** What is left on the element: its opacity, its own style, and how many animations. */
const look = () => {
  const box = document.querySelector<HTMLElement>("[data-testid=box]");
  if (!box) throw new Error("No box");
  return [getComputedStyle(box).opacity, box.style.opacity, box.getAnimations().length];
};

test("plays, and leaves the element as CSS has it", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const box = page.getByTestId("box");
  const result = page.evaluate(() => window.hook.play([{ opacity: 0.2 }, { opacity: 0.4 }]));
  await expect(box).toHaveAttribute("data-playing", "true");
  expect(await result).toBe("finished");
  await expect(box).toHaveAttribute("data-playing", "false");
  expect(await page.evaluate(look)).toEqual(["1", "1", 0]);
});

test("keeps the look of the end when asked to", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const result = await page.evaluate(() =>
    window.hook.play([{ opacity: 1 }, { opacity: 0.4 }], { fill: "forwards" }),
  );
  expect(result).toBe("finished");
  expect(await page.evaluate(look)).toEqual(["0.4", "0.4", 0]);
});

test("a second play stops the first, and wrong keyframes reject", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const results = await page.evaluate(async () => {
    const { play, cancel } = window.hook;
    const first = play({ opacity: [0, 1] }, { iterations: Infinity });
    const second = play({ opacity: [0, 1] }, { iterations: Infinity });
    const wrong = await play([{ offset: 2 }]).catch((error: Error) => error.name);
    cancel();
    return [await first, await second, wrong];
  });
  expect(results).toEqual(["canceled", "canceled", "TypeError"]);
  expect(await page.evaluate(look)).toEqual(["1", "1", 0]);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("nothing moves, and an end that stays is there at once", async ({ page }) => {
    await open(page);
    expect(await page.evaluate(() => window.hook.play({ opacity: [0, 1] }))).toBe("skipped");
    const kept = page.evaluate(() =>
      window.hook.play({ opacity: [0, 0.4] }, { fill: "forwards", duration: 60_000 }),
    );
    expect(await kept).toBe("finished");
    expect(await page.evaluate(look)).toEqual(["0.4", "0.4", 0]);
  });
});
