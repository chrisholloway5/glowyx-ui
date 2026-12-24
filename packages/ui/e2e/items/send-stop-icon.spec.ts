import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/send-stop-icon.fixture");
const press = (page: Page, name: string) => page.getByRole("button", { name }).click();

const settled = (page: Page) =>
  page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    const moving = document.getAnimations().filter((a) => a instanceof CSSTransition);
    await Promise.all(moving.map(({ finished }) => finished.catch(() => {})));
  });

/** How strongly each drawing shows. */
const shown = (page: Page) =>
  page.getByTestId("icon").evaluate((svg) =>
    ["arrow", "voice", "square", "arc"].map((part) => {
      const element = svg.querySelector(`[data-slot=send-stop-icon-${part}]`) as Element;
      return Number(getComputedStyle(element).opacity);
    }),
  );

test("shows one drawing in each state, and quick changes end in the last", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  expect(await shown(page)).toEqual([1, 0, 0, 0]);
  for (const [state, expected] of [
    ["voice", [0, 1, 0, 0]],
    ["waiting", [0, 0, 0, 1]],
    ["stop", [0, 0, 1, 0.4]],
  ] as const) {
    await press(page, state);
    await settled(page);
    expect(await shown(page), state).toEqual(expected);
  }
  await page.evaluate(() => {
    for (const button of Array.from(document.querySelectorAll("button")).slice(0, 4))
      button.click();
  });
  await settled(page);
  expect(await shown(page)).toEqual([0, 0, 1, 0.4]);
});

test("the arc goes on from waiting to stop and doesn't start anew", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await press(page, "waiting");
  const [same, running] = await page.evaluate(async () => {
    const arc = document.querySelector("[data-slot=send-stop-icon-arc]") as Element;
    const spin = () => arc.getAnimations().find((a) => a instanceof CSSAnimation);
    const before = spin();
    document.querySelectorAll("button")[3]?.click();
    await new Promise(requestAnimationFrame);
    return [spin() === before, before?.playState];
  });
  expect(same).toBe(true);
  expect(running).toBe("running");
  await press(page, "send");
  const states = await page.evaluate(() =>
    document
      .getAnimations()
      .filter((a) => a instanceof CSSAnimation)
      .map(({ playState }) => playState),
  );
  expect(states).not.toContain("running");
});

test("forward is the end of the line in both directions", async ({ page }) => {
  for (const [dir, right] of [
    ["ltr", true],
    ["rtl", false],
  ] as const) {
    await open(page, { dir });
    const points = await page.getByTestId("forward").evaluate((svg) => {
      const path = svg.querySelector("[data-slot=send-stop-icon-direction]") as SVGPathElement;
      const matrix = path.getScreenCTM() as DOMMatrix;
      // The head's tip and the shaft's other end, once turned.
      const tip = new DOMPoint(12, 5).matrixTransform(matrix);
      const end = new DOMPoint(12, 19).matrixTransform(matrix);
      return [tip.x - end.x, tip.y - end.y].map(Math.round);
    });
    expect(points[0] ?? 0, dir).toBe(right ? 56 : -56);
    expect(points[1], dir).toBeCloseTo(0);
  }
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("turns nothing and changes at once", async ({ page }) => {
    await open(page);
    await press(page, "stop");
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    expect(await shown(page)).toEqual([0, 0, 1, 0.4]);
  });
});
