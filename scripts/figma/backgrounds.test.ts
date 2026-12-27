import { describe, expect, it } from "vitest";
import type { SolidPaint } from "../../apps/figma/src/kit.ts";
import { patchesOf } from "./backgrounds.ts";
import type { Rect } from "./page/read.ts";

const red: SolidPaint = { kind: "solid", color: [1, 0, 0, 1], variable: "red" };
const blue: SolidPaint = { kind: "solid", color: [0, 0, 1, 1] };
const gone = ({ color: [r, g, b], variable }: SolidPaint): SolidPaint => ({
  ...{ kind: "solid", color: [r, g, b, 0] },
  ...(variable && { variable: `${variable}-0` }),
});
const box = { inside: [0, 0, 100, 40] as Rect, size: [100, 40] as const };
const plain = { size: "auto", place: "0% 0%", repeat: "repeat" };
const show = (
  css: string,
  colours: readonly (SolidPaint | undefined)[],
  laid: Partial<typeof plain> = {},
  around = box,
) => patchesOf(css, { ...plain, ...laid }, around, colours, gone);

describe("a picture of a background", () => {
  it("fills the box with its gradient", () => {
    const [only, ...others] = show("linear-gradient(to right, red, blue)", [red, blue]) ?? [];
    expect(others).toEqual([]);
    expect(only).not.toHaveProperty("part");
    expect(only?.fill).toMatchObject({
      kind: "linear",
      transform: [[1, 0, 0], expect.anything()],
      stops: [{ at: 0, variable: "red" }, { at: 1 }],
    });
  });

  it("begins inside the border, and goes on under it", () => {
    const lined = { inside: [10, 0, 80, 40] as Rect, size: [100, 40] as const };
    const [only] = show("linear-gradient(to right, red, blue)", [red, blue], {}, lined) ?? [];
    const fill = only?.fill;
    if (fill?.kind !== "linear") throw new Error("no gradient");
    const [a, , c] = fill.transform[0];
    expect([c, 0.1 * a + c, 0.9 * a + c].map((x) => Math.round(x * 1000) / 1000)).toEqual([
      ...[-0.125, 0, 1],
    ]);
  });

  it("goes to nothing in its own colour, and not through black", () => {
    const [one] = show("linear-gradient(red, transparent)", [red, undefined]) ?? [];
    expect(one?.fill).toMatchObject({ stops: [{ at: 0 }, { at: 1, variable: "red-0" }] });
    const [two] = show("linear-gradient(red, transparent, blue)", [red, undefined, blue]) ?? [];
    expect(two?.fill).toMatchObject({
      stops: [
        { at: 0 },
        { at: 0.5, variable: "red-0" },
        { at: 0.5, color: [0, 0, 1, 0] },
        { at: 1 },
      ],
    });
  });

  it("is a plain colour when all of it has that, and nothing when nothing of it can be seen", () => {
    expect(show("linear-gradient(red, red)", [red, red])).toEqual([{ fill: red }]);
    expect(show("linear-gradient(transparent, transparent)", [undefined, undefined])).toEqual([]);
  });

  it("fills only its own part when it lies there once", () => {
    // A marker that runs along the lower half of the words.
    const laid = { size: "calc(100% + 20px) 50%", place: "0% 100%", repeat: "no-repeat" };
    const [only] = show("linear-gradient(to right, red, blue)", [red, blue], laid) ?? [];
    expect(only?.part).toEqual([0, 20, 100, 20]);
    const fill = only?.fill;
    // Its last fifth lies outside the box.
    expect(fill?.kind === "linear" && fill.transform[0][0]).toBeCloseTo(100 / 120);
  });

  it("is a pattern of shapes when it is small and lies there again and again", () => {
    const stripes = "repeating-linear-gradient(90deg, red 0px, red 2px, lime 2px, lime 6px)";
    expect(show(stripes, [red, red, undefined, undefined])).toMatchObject([
      { part: [0, 0, 100, 40], fill: red, data: expect.stringMatching(/^M 0 0 L 2 0/) },
    ]);
    const dots = "radial-gradient(circle, red 1px, transparent 1px)";
    expect(show(dots, [red, undefined], { size: "5px 5px" })).toMatchObject([
      { stroke: { paint: red, weight: 2, cap: "ROUND" } },
    ]);
    const chequers = "repeating-conic-gradient(red 0deg, red 25%, blue 0deg, blue 50%)";
    expect(show(chequers, [red, red, blue, blue], { size: "8px 8px" })).toMatchObject([
      { fill: blue },
      { stroke: { paint: red, weight: 4, dash: [4, 4] } },
    ]);
  });

  it("is a shape for each stretch of a colour when it is a small gradient of plain colours", () => {
    const dashes = "linear-gradient(90deg, red 50%, transparent 50%)";
    // It is made a little narrower, so that a whole number of them lies there.
    const laid = { size: "11px 100%", repeat: "round" };
    const [only, ...others] = show(dashes, [red, undefined], laid) ?? [];
    expect(others).toEqual([]);
    expect(only?.data).toMatch(/^M 0 0 L 5.556 0 L 5.556 40 L 0 40 Z M 11.111 0 /);
  });

  it("can't be shown when it is something else", () => {
    expect(show('url("a.png")', [])).toBeUndefined();
    expect(show("conic-gradient(red, blue)", [red, blue], { size: "5px 5px" })).toBeUndefined();
    expect(show("linear-gradient(red, blue)", [red, blue], { size: "5px 5px" })).toBeUndefined();
  });
});
