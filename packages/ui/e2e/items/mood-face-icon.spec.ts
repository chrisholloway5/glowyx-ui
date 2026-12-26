import { expect, test } from "@playwright/test";
import { expectEveryChangeToEndWell, go, picture, running } from "../state-icons.js";
import { fixture } from "../support.js";

const open = fixture("../items/mood-face-icon.fixture");
const moods = ["1", "2", "3", "4", "5"];
/** Only the solid one blinks. */
const awake = { host: "[data-slot=mood-face-icon-eyes]{animation:none!important}" };

test("every change ends as if the face had always been in that mood", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, awake);
  // Nothing plays for the moods the page opens with.
  expect(await running(page)).toBe(0);
  await expectEveryChangeToEndWell(page, moods);
});

test("moods that follow each other quickly end in the last one", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, awake);
  await go(page, "4", "2", "5", "1");
  const own = await picture(page, "1");
  expect((await picture(page, "one")).differs(own)).toBeLessThan(0.002);
});

test("the mouth and the eyes move together, through the moods in between", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, awake);
  const heights = await page.getByTestId("one").evaluate(async (icon) => {
    const press = async (name: string) => {
      const buttons = Array.from(document.querySelectorAll("button"));
      buttons.find(({ textContent }) => textContent === name)?.click();
      await new Promise(requestAnimationFrame);
      return document.getAnimations();
    };
    const mouth = icon.querySelector("[data-slot=mood-face-icon-mouth]") as SVGPathElement;
    // The middle of the mouth, from the top of the face.
    const middle = () => {
      const { d } = getComputedStyle(mouth) as unknown as { d: string };
      const numbers = (d.match(/-?[\d.]+/g) ?? []).map(Number);
      return (Number(numbers[1]) + 3 * Number(numbers[3])) / 4;
    };
    const both = await press("5");
    const seen = [both.length];
    for (const time of [0, 60, 120, 249]) {
      for (const animation of both) {
        animation.pause();
        animation.currentTime = time;
      }
      seen.push(middle());
    }
    return seen;
  });
  const [count, ...middles] = heights;
  expect(count).toBe(2);
  expect(middles).toEqual([...middles].sort((a, b) => a - b));
  expect(Number(middles[0])).toBeLessThan(14.5);
  expect(Number(middles.at(-1))).toBeGreaterThan(16);
});

test("a solid face has holes for its mouth and eyes", { tag: "@engines" }, async ({ page }) => {
  await open(page, awake);
  const line = await picture(page, "5");
  const solid = await picture(page, "solid");
  // On the mouth, on an eye, and on the cheek beside them.
  const places = [
    [12, 16.25],
    [8.9, 9],
    [6, 13],
  ] as const;
  expect(places.map(([x, y]) => line.inked(x, y))).toEqual([true, true, false]);
  expect(places.map(([x, y]) => solid.inked(x, y))).toEqual([false, false, true]);
});

test("it blinks at most every six seconds, and only for a moment", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const eyes = page.getByTestId("solid").locator("[data-slot=mood-face-icon-eyes]");
  const blink = await eyes.evaluate((element) => {
    const [animation] = element.getAnimations();
    if (!animation) return;
    animation.pause();
    const every = Number(animation.effect?.getComputedTiming().duration);
    let closed = 0;
    for (let time = 0; time < every; time += 10) {
      animation.currentTime = time;
      const [, height = "1"] = getComputedStyle(element).scale.split(" ");
      if (Number(height) < 0.95) closed += 10;
    }
    return { every, closed };
  });
  expect(blink?.every).toBeGreaterThan(6000);
  expect(blink?.closed).toBeGreaterThan(50);
  expect(blink?.closed).toBeLessThan(250);
  expect(await running(page)).toBe(0);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("every change is there at once, and nothing blinks", async ({ page }) => {
    await open(page);
    for (const mood of [...moods, "solid"].reverse()) {
      await page.getByRole("button", { name: mood, exact: true }).click();
      expect(await running(page), mood).toBe(0);
      const own = await picture(page, mood);
      expect((await picture(page, "one")).differs(own), mood).toBeLessThan(0.002);
    }
  });
});
