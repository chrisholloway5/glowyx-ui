import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import type { Moved } from "./icon-parts.fixture.js";

const open = fixture("../items/icon-parts.fixture");

/** Holds a part's movement at a time, and says how it looks and where it is, in units of the grid. */
const at = (page: Page, name: Moved, time: number) =>
  page.evaluate(
    ([name, time]) => {
      window.hold(name, time);
      const part = document.getElementById(name) as unknown as SVGPathElement;
      const svg = (part.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
      const box = part.getBoundingClientRect();
      const style = getComputedStyle(part);
      const unit = (value: number) => Math.round(value / 10);
      return {
        opacity: Number(style.opacity),
        left: Math.round(Number.parseFloat(style.strokeDashoffset)),
        dash: style.strokeDasharray,
        x: unit(box.x + box.width / 2 - svg.x),
        y: unit(box.y + box.height / 2 - svg.y),
      };
    },
    [name, time] as const,
  );

test("a line is unseen for its delay, draws itself and ends as a plain line", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  for (const time of [0, 50, 99])
    expect(await at(page, "draw", time)).toMatchObject({ opacity: 0 });
  expect(await at(page, "draw", 101)).toMatchObject({ opacity: 1, left: 101 });
  const middle = await at(page, "draw", 250);
  expect(middle.opacity).toBe(1);
  expect(middle.left).toBeGreaterThan(40);
  expect(middle.left).toBeLessThan(60);
  // Over: nothing of the movement is left.
  expect(await at(page, "draw", 400)).toMatchObject({ opacity: 1, left: 0, dash: "none" });
});

test("a part goes out and back, and turns around a point of the grid", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  expect(await at(page, "nudge", 0)).toMatchObject({ x: 12, y: 12 });
  expect(await at(page, "nudge", 160)).toMatchObject({ x: 15, y: 12 });
  expect(await at(page, "nudge", 400)).toMatchObject({ x: 12, y: 12 });
  // From above the centre to its right.
  expect(await at(page, "turn", 0)).toMatchObject({ x: 12, y: 8 });
  expect(await at(page, "turn", 160)).toMatchObject({ x: 16, y: 12 });
});
