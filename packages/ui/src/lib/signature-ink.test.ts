import { describe, expect, it } from "vitest";
import { inkBox, linePath, startLine, strokeLength, strokePath } from "./signature-ink.js";

const lineOf = (places: [number, number][], every = 10, pressure?: number) => {
  const line = startLine(2.5);
  places.forEach(([x, y], i) => {
    line.add({ x, y, time: i * every, pressure });
  });
  return line.points;
};
const straight = (step: number, every: number, pressure?: number) =>
  lineOf(
    Array.from({ length: 20 }, (_, i) => [i * step, 0]),
    every,
    pressure,
  );
const lastWidth = (points: ReturnType<typeof lineOf>) => points.at(-1)?.width ?? 0;
/** How often the outline runs round a point: 0 is outside. Curves count as their ends. */
const windings = (path: string, x: number, y: number) =>
  path
    .split("Z")
    .filter(Boolean)
    .reduce((sum, part) => {
      const ends = part.split(/(?=[MLQA])/).map((command) => {
        const numbers = command.slice(1).split(/[ ,]/).map(Number);
        return numbers.slice(-2) as [number, number];
      });
      return (
        sum +
        ends.reduce((turns, [ax, ay], i) => {
          const [bx, by] = ends[(i + 1) % ends.length] as [number, number];
          if (ay <= y === by <= y) return turns;
          const cross = ax + ((y - ay) / (by - ay)) * (bx - ax);
          return cross > x ? turns + (by > ay ? 1 : -1) : turns;
        }, 0)
      );
    }, 0);

describe("a line", () => {
  it("is thinner where the hand was quick, and follows the pressure of a pen", () => {
    expect(lastWidth(straight(3, 20))).toBeGreaterThan(lastWidth(straight(20, 5)) * 1.5);
    expect(lastWidth(straight(3, 20, 0.9))).toBeGreaterThan(lastWidth(straight(3, 20, 0.1)) * 2);
  });

  it("leaves out places that lie on each other", () => {
    const line = startLine(2.5);
    expect(line.add({ x: 1, y: 1, time: 0 })).toBe(true);
    expect(line.add({ x: 1.5, y: 1, time: 9 })).toBe(false);
    expect(line.points).toHaveLength(1);
  });

  it("draws a dot for a single place, and nothing for none", () => {
    expect(linePath(lineOf([[5, 5]]))).toMatch(/^M.*a.*a.*Z$/);
    expect(linePath([])).toBe("");
  });

  it("is ink all along, also where it turns back or crosses itself", () => {
    const back = linePath(
      lineOf([
        ...[0, 10, 20, 30].map((x): [number, number] => [x, 0]),
        ...[20, 10, 0].map((x): [number, number] => [x, 6]),
      ]),
    );
    expect(windings(back, 15, 0)).not.toBe(0);
    expect(windings(back, 15, 6)).not.toBe(0);
    expect(windings(back, 5, 3)).toBe(0);

    const loop = linePath(
      lineOf(
        Array.from({ length: 25 }, (_, i) => {
          const angle = (i / 24) * 2.4 * Math.PI;
          return [50 + 20 * Math.cos(angle), 50 + 20 * Math.sin(angle)];
        }),
      ),
    );
    // Here the line lies on itself: the windings add up and never cancel each other.
    const angle = 0.2 * Math.PI;
    expect(
      Math.abs(windings(loop, 50 + 20 * Math.cos(angle), 50 + 20 * Math.sin(angle))),
    ).toBeGreaterThan(1);
    expect(windings(loop, 50, 50)).toBe(0);
  });
});

it("measures strokes of several lines, and the box around them", () => {
  const stroke = [
    lineOf([
      [0, 0],
      [30, 40],
    ]),
    lineOf([
      [100, 0],
      [100, 10],
    ]),
  ];
  expect(strokeLength(stroke)).toBe(60);
  expect(strokePath(stroke).match(/M/g)).toHaveLength(2);
  expect(inkBox([stroke], true)).toEqual({ x: 0, y: 0, width: 100, height: 40 });
  expect(inkBox([stroke])?.x).toBeLessThan(0);
  expect(inkBox([])).toBeNull();
});
