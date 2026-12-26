import { describe, expect, it } from "vitest";
import { cropped, cutOf, rectangleOf } from "./clips.ts";
import type { Rect } from "./page/read.ts";
import { boundsOf, moved } from "./shapes.ts";

const box: Rect = [100, 50, 200, 80];
const paneOf = (css: string) => {
  const cut = cutOf(css, box);
  return typeof cut === "object" ? rectangleOf(cut) : cut;
};

describe("a clip path", () => {
  it("that cuts nothing off is no matter", () => {
    expect(cutOf("none", box)).toBe("whole");
    expect(cutOf("inset(-16px 0px)", box)).toBe("whole");
  });
  it("around a full box cuts off what sticks out of it", () => {
    const cut = cutOf("inset(-16px 0px)", box, true);
    expect(typeof cut === "object" && rectangleOf(cut)).toEqual([0, -16, 200, 112]);
  });
  it("of four sides is a rectangle in the box", () => {
    expect(paneOf("inset(10px 20px 30px 40px)")).toEqual([40, 10, 140, 40]);
    expect(
      paneOf("polygon(25% -16px, 25% calc(100% + 16px), 75% calc(100% + 16px), 75% -16px)"),
    ).toEqual([...[50, -16, 100, 112]]);
  });
  it("of other corners is a path", () => {
    expect(cutOf("polygon(50% 0%, 100% 100%, 0% 100%)", box)).toEqual({
      data: "M 100 0 L 200 80 L 0 80 Z",
      rule: "NONZERO",
    });
    expect(paneOf("polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)")).toBeUndefined();
  });
  it("of a round shape is one too", () => {
    const at = (css: string) => {
      const cut = cutOf(css, box);
      if (typeof cut === "string") return cut;
      const { left, top, right, bottom } = boundsOf(moved(cut.data, [1, 0, 0, 1, 0, 0]));
      return [left, top, right, bottom].map(Math.round);
    };
    expect(at("circle(30px at 50% 50%)")).toEqual([70, 10, 130, 70]);
    expect(at("circle(closest-side at 50px 40px)")).toEqual([10, 0, 90, 80]);
    expect(at("circle()")).toEqual([60, 0, 140, 80]);
    expect(at("ellipse(25% 50% at 100% 0%)")).toEqual([150, -40, 250, 40]);
    expect(at("inset(4px round 8px)")).toEqual([4, 4, 196, 76]);
    expect(paneOf("inset(4px round 8px)")).toBeUndefined();
  });
  it("may be a path already", () => {
    const [data, rule] = ["M 0 20 c 40 20 80 20 100 0 V 80 H 0 Z", "NONZERO"];
    expect(cutOf(`path("${data}")`, box)).toEqual({ data, rule });
    expect(cutOf(`path(evenodd, "${data}")`, box)).toEqual({ data, rule: "EVENODD" });
    expect(paneOf('path("M 4 4 h 9 v 9 h -9 l 1 2 Z")')).toBeUndefined();
  });
  it("of another kind is said to be strange", () => {
    for (const css of ["url('#a')", "inset(4px round 8px 2px)", "polygon(1em 0, 0 0, 0 1em)"])
      expect(cutOf(css, box)).toBe("strange");
  });
  it("leaves a gradient running across the whole box", () => {
    const down = {
      kind: "linear" as const,
      transform: [
        [0, 1, 0],
        [-1, 0, 1],
      ] as const,
      stops: [],
    };
    // The lower half begins where the gradient is half done, and goes on to its end.
    const half = cropped(down, [0, 40, 200, 40], box);
    expect("transform" in half && half.transform[0]).toEqual([0, 0.5, 0.5]);
  });
});
