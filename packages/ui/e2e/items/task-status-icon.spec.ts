import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/task-status-icon.fixture");

/** Presses a button and holds every transition it starts at a time, before a frame can pass. */
const pressAndHold = (page: Page, name: string, time: number) =>
  page.evaluate(
    async ([name, time]) => {
      const buttons = Array.from(document.querySelectorAll("button"));
      buttons.find(({ textContent }) => textContent === name)?.click();
      await new Promise(requestAnimationFrame);
      for (const animation of document.getAnimations()) {
        if (!(animation instanceof CSSTransition)) continue;
        animation.pause();
        animation.currentTime = time;
      }
    },
    [name, time] as const,
  );

/** How far the ring has turned and how much of it is drawn, and how much of the first shown mark is not. */
const look = (page: Page, id: string) =>
  page.getByTestId(id).evaluate((svg) => {
    const style = (part: string) =>
      getComputedStyle(svg.querySelector(`[data-slot=task-status-icon-${part}]`) as Element);
    const { a, b } = new DOMMatrix(style("turn").transform);
    return {
      angle: Math.round((Math.atan2(b, a) * 180) / Math.PI),
      drawn: Number.parseFloat(style("arc").strokeDasharray),
      shift: Math.abs(Number.parseFloat(style("drawing").translate) || 0),
      marks: Array.from(svg.querySelectorAll("[data-slot=task-status-icon-mark]"), (mark) =>
        Number(getComputedStyle(mark).opacity),
      ).filter((opacity) => opacity > 0).length,
    };
  });

const turning = (page: Page) =>
  page.evaluate(
    () =>
      document.getAnimations().filter(({ playState, effect }) => {
        const { iterations } = effect?.getTiming() ?? {};
        return playState === "running" && iterations === Number.POSITIVE_INFINITY;
      }).length,
  );

test("the ring closes from where it is, and then the tick draws itself", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  expect((await look(page, "line")).drawn).toBe(25);
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) {
      if (animation instanceof CSSAnimation && animation.playState === "running") {
        animation.currentTime = 250;
        animation.playbackRate = 0;
      }
    }
  });
  await pressAndHold(page, "success", 100);
  const half = await look(page, "line");
  expect(half.angle).toBe(90);
  expect(half.drawn).toBeGreaterThan(25);
  expect(half.drawn).toBeLessThan(100);
  expect(half.marks).toBe(0);
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) {
      if (animation instanceof CSSTransition) animation.finish();
    }
  });
  expect(await look(page, "line")).toEqual({ angle: 90, drawn: 100, shift: 0, marks: 1 });
  expect(await turning(page)).toBe(0);
});

test("nothing plays for a task that has ended before, and a known value doesn't turn", async ({
  page,
}) => {
  await open(page);
  // The two pending rings of unknown length.
  expect(await turning(page)).toBe(2);
  expect(await look(page, "known")).toMatchObject({ angle: 0, drawn: 40 });
  expect(await look(page, "failed")).toMatchObject({ drawn: 100, marks: 2 });
  expect(
    await page.evaluate(() => document.getAnimations().some((a) => a instanceof CSSTransition)),
  ).toBe(false);
});

test("an error shakes by 2 units and stops where it was", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    const shifts: number[] = [];
    Object.assign(window, { shifts });
    const drawing = document.querySelector(
      "[data-testid=line] [data-slot=task-status-icon-drawing]",
    ) as Element;
    // The turning ring has a box of another size at each angle, the track has not.
    const track = drawing.querySelector("[data-slot=task-status-icon-track]") as Element;
    const start = track.getBoundingClientRect().x;
    document.querySelectorAll("button")[2]?.click();
    return new Promise<void>((done) => {
      requestAnimationFrame(() => {
        const shake = drawing.getAnimations()[0];
        shake?.pause();
        for (let time = 350; time < 650; time += 5) {
          if (shake) shake.currentTime = time;
          // 96 px for 24 units.
          shifts.push((track.getBoundingClientRect().x - start) / 4);
        }
        shake?.finish();
        shifts.push((track.getBoundingClientRect().x - start) / 4);
        done();
      });
    });
  });
  const shifts = await page.evaluate(() => (window as unknown as { shifts: number[] }).shifts);
  expect(Math.max(...shifts)).toBeCloseTo(2, 0);
  expect(Math.min(...shifts)).toBeCloseTo(-2, 0);
  expect(Math.abs(shifts.at(-1) ?? 9)).toBeLessThan(0.05);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("a pending ring stands still with a gap, and a change is instant", async ({ page }) => {
    await open(page);
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    expect(await look(page, "line")).toMatchObject({ angle: 0, drawn: 75 });
    await page.getByRole("button", { name: "success" }).click();
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    expect(await look(page, "line")).toEqual({ angle: 0, drawn: 100, shift: 0, marks: 1 });
  });
});
