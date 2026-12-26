import { describe, expect, it } from "vitest";
import {
  type CssGradient,
  coloursOf,
  gradientOf,
  type Spot,
  svgWay,
  turnedWay,
  type Way,
} from "./gradients.ts";

/** Where the gradient of a box is at a point of it, from 0 at its beginning to 1 at its end. */
function along(
  { kind, transform }: { kind: CssGradient["kind"]; transform: Way },
  [x, y]: readonly [number, number],
  box: Size,
) {
  const [u, v] = transform.map(([a, b, c]) => (a * x) / box[0] + (b * y) / box[1] + c) as Size;
  if (kind === "angular") return (Math.atan2(v - 0.5, u - 0.5) / (2 * Math.PI) + 1) % 1;
  return kind === "linear" ? u : 2 * Math.hypot(u - 0.5, v - 0.5);
}
type Size = [number, number];
const placesOf = ({ at }: CssGradient) => at.map((place) => Math.round(place * 1000) / 1000);
const read = (css: string, [width, height]: Size): CssGradient => {
  const found = gradientOf(css, width, height);
  if (!found) throw new Error(`${css} is no plain gradient`);
  return found;
};

describe("a gradient along a line", () => {
  const box: Size = [200, 100];
  it("runs from the first to the last of its colours", () => {
    const down = read("linear-gradient(rgb(255, 0, 0), rgb(0, 0, 255))", box);
    expect(along(down, [50, 0], box)).toBeCloseTo(0);
    expect(along(down, [150, 100], box)).toBeCloseTo(1);
    expect(down.at).toEqual([0, 1]);
  });
  it("reaches the corners when it runs aslant", () => {
    const aslant = read("linear-gradient(to right bottom, red, blue)", box);
    expect(along(aslant, [0, 0], box)).toBeCloseTo(0);
    expect(along(aslant, [200, 100], box)).toBeCloseTo(1);
    // The other two corners lie where it is half done.
    expect(along(aslant, [200, 0], box)).toBeCloseTo(0.5);
  });
  it("shares out the colours that have no place", () => {
    const places = (css: string) => placesOf(read(css, box));
    expect(places("linear-gradient(red, lime 0px, blue, black 100%, white)")).toEqual([
      ...[0, 0, 0.5, 1, 1],
    ]);
    expect(places("linear-gradient(red 40%, lime 20%, blue)")).toEqual([0.4, 0.4, 1]);
  });
  it("is made longer when its colours lie beyond its ends", () => {
    const long = read("linear-gradient(to right, red -50%, blue 150%)", box);
    expect(long.at).toEqual([0, 1]);
    expect(along(long, [0, 0], box)).toBeCloseTo(0.25);
    expect(along(long, [200, 0], box)).toBeCloseTo(0.75);
  });
});

describe("a gradient around a point", () => {
  const box: Size = [200, 100];
  it("goes as far as the corners when the sheet says nothing else", () => {
    const round = read("radial-gradient(red, blue)", box);
    expect(along(round, [100, 50], box)).toBeCloseTo(0);
    expect(along(round, [200, 100], box)).toBeCloseTo(1);
    expect(along(round, [0, 0], box)).toBeCloseTo(1);
    expect(along(round, [100 + 100 * Math.SQRT2, 50], box)).toBeCloseTo(1);
  });
  const edges: readonly (readonly [css: string, one: Size, other: Size])[] = [
    ["radial-gradient(closest-side, red, blue)", [200, 50], [100, 100]],
    ["radial-gradient(circle, red, blue)", [100, 50 + Math.hypot(100, 50)], [200, 100]],
    ["radial-gradient(circle farthest-side at 0% 0%, red, blue)", [200, 0], [0, 200]],
    ["radial-gradient(100% 75% at 50% 100%, red, blue)", [100, 25], [300, 100]],
    ["radial-gradient(24px 8px at right bottom, red, blue)", [176, 100], [200, 92]],
    ["radial-gradient(circle 40px at calc(100% - 10px) 20px, red, blue)", [150, 20], [190, 60]],
    ["radial-gradient(30px at top, red, blue)", [130, 0], [100, 30]],
  ];
  it.each(edges)("is as large as %s says", (css, one, other) => {
    for (const point of [one, other]) expect(along(read(css, box), point, box)).toBeCloseTo(1);
  });
  it("counts the places of its colours from the middle", () => {
    expect(read("radial-gradient(circle 40px, red 10px, blue 75%)", box).at).toEqual([0.25, 0.75]);
    const wide = read("radial-gradient(circle 40px, red, blue 200%)", box);
    expect(wide.at).toEqual([0, 1]);
    expect(along(wide, [180, 50], box)).toBeCloseTo(1);
  });
});

describe("a gradient round a point", () => {
  const box: Size = [200, 100];
  it("begins at the top and goes with the clock", () => {
    const cone = read("conic-gradient(red, blue)", box);
    expect(cone.kind).toBe("angular");
    const points = [
      [100, 0],
      [110, 50],
      [100, 90],
      [20, 50],
    ] as const;
    points.forEach((point, at) => {
      expect(along(cone, point, box)).toBeCloseTo(at / 4);
    });
    // As far to the side as down, whatever the box is like.
    expect(along(cone, [130, 20], box)).toBeCloseTo(1 / 8);
  });
  it("begins where the sheet says, round the point that it names", () => {
    const cone = read("conic-gradient(from 180deg at 50% 0px, red 90deg, blue 50%)", box);
    expect(cone.at).toEqual([0.25, 0.5]);
    expect(along(cone, [100, 50], box)).toBeCloseTo(0);
    expect(along(cone, [50, 0], box)).toBeCloseTo(0.25);
  });
});

describe("a gradient in a box that is turned", () => {
  /** Where a point of the plain box around it is, for a box of 40 by 20 that is turned by a quarter. */
  const quarter = [0, 1, -1, 0] as const;
  it("is turned with it", () => {
    const size: Spot = [40, 20];
    const own = read("linear-gradient(to right, red, blue)", [...size]);
    const around: Size = [20, 40];
    const turned = { kind: own.kind, transform: turnedWay(own.transform, quarter, size, around) };
    // What ran to the right now runs down.
    expect(along(turned, [10, 0], around)).toBeCloseTo(0);
    expect(along(turned, [3, 40], around)).toBeCloseTo(1);
  });
  it("is squeezed with it", () => {
    const own = read("conic-gradient(from 90deg, red, blue)", [40, 40]);
    const around: Size = [40, 20];
    const flat = {
      kind: own.kind,
      transform: turnedWay(own.transform, [1, 0, 0, 0.5], [40, 40], around),
    };
    expect(along(flat, [40, 20], around)).toBeCloseTo(1 / 8);
  });
});

describe("the text of a gradient", () => {
  it("gives its colours without what is said of its way", () => {
    expect(coloursOf("linear-gradient(135deg, rgba(0, 0, 0, 0) 0px, blue 50%)")).toEqual([
      ...["rgba(0, 0, 0, 0)", "blue"],
    ]);
    expect(coloursOf("radial-gradient(circle at 50% 0%, oklab(1 0 0 / 0.5), red)")).toEqual([
      ...["oklab(1 0 0 / 0.5)", "red"],
    ]);
  });
  it("of another kind gives nothing", () => {
    for (const css of [
      "conic-gradient(red, blue 400deg)",
      'url("a.png")',
      "linear-gradient(red, 30%, blue)",
      "radial-gradient(circle at right 10px top 20px, red, blue)",
    ])
      expect(gradientOf(css, 10, 10)).toBeUndefined();
  });
  it("says whether it begins again where it ends", () => {
    const css = "repeating-linear-gradient(90deg, red 0px, red 2px, blue 2px, blue 6px)";
    const lined = read(css, [100, 10]);
    expect(lined.repeats).toBe(true);
    expect(placesOf(lined)).toEqual([0, 0.02, 0.02, 0.06]);
  });
});

describe("a gradient of a drawing", () => {
  const plain = { matrix: [1, 0, 0, 1, 0, 0], stops: [] } as const;
  const way = (gradient: Parameters<typeof svgWay>[0], place: Parameters<typeof svgWay>[1]) => ({
    kind: gradient.kind,
    transform: svgWay(gradient, place),
  });
  // A shape of 40 by 20 in a drawing that is shown twice as large, with its corner at 100, 50.
  const shape = {
    own: [10, 5, 40, 20],
    box: [100, 50, 80, 40],
    matrix: [2, 0, 0, 2, 80, 40],
  } as const;
  const box: Size = [80, 40];

  it("is measured in the box of its shape, or in the units of the drawing", () => {
    const line = { ...plain, kind: "linear", at: [0, 0, 1, 0] } as const;
    const across = way({ ...line, units: "objectBoundingBox" }, shape);
    expect(along(across, [0, 0], box)).toBeCloseTo(0);
    expect(along(across, [80, 40], box)).toBeCloseTo(1);
    const drawn = way({ ...line, at: [10, 0, 30, 0], units: "userSpaceOnUse" }, shape);
    expect(along(drawn, [0, 0], box)).toBeCloseTo(0);
    expect(along(drawn, [40, 30], box)).toBeCloseTo(1);
  });
  it("around a point is as wide as its shape", () => {
    const round = way(
      { ...plain, kind: "radial", at: [0.5, 0.5, 0.5], units: "objectBoundingBox" },
      shape,
    );
    expect(along(round, [40, 20], box)).toBeCloseTo(0);
    expect(along(round, [80, 20], box)).toBeCloseTo(1);
    expect(along(round, [40, 40], box)).toBeCloseTo(1);
  });
  it("turns with its shape, and by itself", () => {
    // A quarter to the right: what was the left side is on top now.
    const turned = {
      own: [0, 0, 40, 20],
      box: [0, 0, 20, 40],
      matrix: [0, 1, -1, 0, 20, 0],
    } as const;
    const line = {
      ...plain,
      kind: "linear",
      at: [0, 0, 1, 0],
      units: "objectBoundingBox",
    } as const;
    const down = way(line, turned);
    expect(along(down, [10, 0], [20, 40])).toBeCloseTo(0);
    expect(along(down, [10, 40], [20, 40])).toBeCloseTo(1);
    const back = way({ ...line, matrix: [-1, 0, 0, 1, 1, 0] }, turned);
    expect(along(back, [10, 0], [20, 40])).toBeCloseTo(1);
  });
});
