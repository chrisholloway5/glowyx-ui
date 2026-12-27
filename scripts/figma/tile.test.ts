import { describe, expect, it } from "vitest";
import { tiled } from "../../apps/figma/src/tile.ts";

const things = (count: number, width: number, height: number) =>
  Array.from({ length: count }, () => ({ width, height }));

describe("things on a page", () => {
  it("lie under one another, and in the next column when there is a share for it", () => {
    const { spots, width, height } = tiled(things(4, 300, 200), 20);
    expect(spots).toEqual([
      [0, 0],
      [0, 220],
      [320, 0],
      [320, 220],
    ]);
    expect([width, height]).toEqual([620, 420]);
  });

  it("are in all a bit wider than high, as a window is, whatever shape they have", () => {
    for (const [width, height] of [
      [6000, 300],
      [500, 3000],
      [1000, 1000],
    ] as const) {
      const all = tiled(things(60, width, height), 80);
      expect(all.width / all.height, `${width} by ${height}`).toBeGreaterThan(0.7);
      expect(all.width / all.height, `${width} by ${height}`).toBeLessThan(3);
    }
  });

  it("don't lie on one another when a column has narrow and wide ones", () => {
    const mixed = [
      ...[things(1, 900, 100), things(1, 100, 700), things(2, 500, 300), things(3, 50, 50)].flat(),
    ];
    const { spots } = tiled(mixed, 10);
    for (const [at, a] of mixed.entries())
      for (const [other, b] of mixed.entries()) {
        if (other <= at) continue;
        const [[ax, ay], [bx, by]] = [spots[at] ?? [0, 0], spots[other] ?? [0, 0]];
        const apart = ax + a.width < bx || bx + b.width < ax || ay + a.height < by;
        expect(apart, `${at} and ${other}`).toBe(true);
      }
  });

  it("are nowhere when there are none", () => {
    expect(tiled([], 80)).toEqual({ spots: [], width: 0, height: 0 });
  });
});
