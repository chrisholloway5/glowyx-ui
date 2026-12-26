import { describe, expect, it } from "vitest";
import { type Drawing, drawing, drawingIds, readDrawing } from "./drawing.ts";
import { flatten, isInside, type Point, toPathData } from "./geometry.ts";
import { difference, picture, pictureOf } from "./pictures.ts";
import { Region } from "./regions.ts";
import { art, pens, solidRegion, svg, visibleShapes } from "./styles.ts";

const make = (...shapes: unknown[]) => {
  const one = drawing(
    { id: "x", title: "X", category: "interface", tags: ["a", "b", "c", "d"], shapes },
    "x",
  );
  expect(one.problems).toEqual([]);
  return one;
};
const disc = { role: "body", circle: [12, 12, 9.75] };
const isInk = (point: Point, outline: ReturnType<Region["outline"]>) =>
  isInside(
    point,
    outline.map((subpath) => flatten(subpath)),
  );

describe("the line styles", () => {
  it("draw one geometry with three pens", () => {
    const one = make(disc, { role: "cut", line: [8.25, 12, 15.75, 12] });
    const d = "M2.25 12a9.75 9.75 0 0 1 19.5 0 9.75 9.75 0 0 1-19.5 0Zm6 0h7.5";
    expect(art(one, "outline")).toEqual({ stroke: { d, width: 1.5 } });
    expect(art(one, "thin")).toEqual({ stroke: { d, width: 1 } });
    expect(art(one, "bold")).toEqual({ stroke: { d, width: 2.25 } });
  });

  it("leave the same gap around what stands in front, in outline and bold", () => {
    const one = make(
      { role: "line", line: [2.25, 12, 21.75, 12] },
      { role: "body", circle: [18, 12, 3], clear: 1.5 },
    );
    for (const width of [pens.outline, pens.bold]) {
      const [behind] = visibleShapes(one.shapes, width);
      const end = behind?.subpaths[0]?.segments.at(-1)?.to[0] as number;
      // From the ink of the line's round tip to the ink of the circle.
      expect(18 - 3 - width / 2 - (end + width / 2)).toBeCloseTo(1.5, 2);
    }
  });

  it("keep that gap too where a shape says what stays free, as badges do", () => {
    const one = make(
      { role: "line", line: [2.25, 12, 21.75, 12] },
      { role: "line", line: [18, 9, 18, 15], clear: { rect: [15.75, 6.75, 4.5, 10.5, 0] } },
    );
    for (const width of [pens.outline, pens.bold, pens.heavy]) {
      const [behind] = visibleShapes(one.shapes, width);
      const end = behind?.subpaths[0]?.segments.at(-1)?.to[0] as number;
      expect(18 - width / 2 - (end + width / 2)).toBeCloseTo(1.5, 2);
    }
  });

  it("keep the same dots with every pen, so that a cat has both its eyes in bold", () => {
    const eyes = (x: number) =>
      make(
        { role: "dot", circle: [x, 12, 1] },
        { role: "line", line: [18, 6, 18, 18], clear: 1.5 },
      );
    for (const [x, count] of [
      [13.5, 1],
      [14.5, 0],
    ] as const) {
      for (const width of [pens.outline, pens.bold]) {
        const dots = visibleShapes(eyes(x).shapes, width).filter(({ role }) => role === "dot");
        expect(dots, `${x} with ${width}`).toHaveLength(count);
      }
    }
    const [hotel, bold] = (["outline", "bold"] as const).map((style) =>
      art(readDrawing("hotel-check"), style),
    );
    expect(bold?.fill).toBe(hotel?.fill);
  });

  it("keep no gap among the shapes of one part", () => {
    const { shapes } = make({ part: "user", clear: 1.5 });
    expect(visibleShapes(shapes, 1.5)).toEqual(shapes);
  });

  it("leave shapes to one kind of style where the drawing says so", () => {
    const one = make(disc, { role: "cut", line: [9, 12, 15, 12], only: "solid" });
    expect(art(one, "outline").stroke?.d).not.toContain("h6");
    expect(art(one, "solid").fill?.match(/M/gi)).toHaveLength(2);
  });
});

describe("the solid style", () => {
  it("fills the mass out to the ink of the outline, and cuts the lines out", () => {
    const { fill, stroke } = art(make(disc, { role: "cut", line: [9, 12, 15, 12] }), "solid");
    expect(stroke).toBeUndefined();
    expect(fill).toBe(
      "M1.5 12a10.5 10.5 0 0 1 21 0 10.5 10.5 0 0 1-21 0ZM15 11.25H9a.75.75 0 0 0 0 1.5h6a.75.75 0 0 0 0-1.5Z",
    );
  });

  it("takes a dot out of the mass and leaves one beside it filled", () => {
    const one = make(
      { role: "body", circle: [7.5, 12, 5.25] },
      { role: "dot", circle: [7.5, 12, 1.5] },
      { role: "dot", circle: [18, 12, 1.5] },
    );
    expect(art(one, "solid").fill?.match(/M/gi)).toHaveLength(3);
  });

  it("leaves a dot filled where it lies on a line beside the mass", () => {
    const { shapes } = make(
      { role: "body", rect: [3, 3, 9, 18, 0] },
      { role: "line", line: [18, 3, 18, 21] },
      { role: "dot", circle: [18, 12, 2.25] },
    );
    const outline = solidRegion(shapes).outline();
    expect(outline).toHaveLength(2);
    expect(isInk([18, 12], outline)).toBe(true);
  });

  it("takes a dot out of a dot, as the line styles do", () => {
    const { shapes } = make(
      { role: "body", circle: [6, 6, 3] },
      { role: "dot", circle: [16.5, 16.5, 4.5] },
      { role: "dot", circle: [16.5, 16.5, 1.5] },
    );
    const outline = solidRegion(shapes).outline();
    expect(isInk([16.5, 13.5], outline)).toBe(true);
    expect(isInk([16.5, 16.5], outline)).toBe(false);
  });

  it("ends a line round before what stands in front, and leaves no crumb behind it", () => {
    const { shapes } = make(
      { role: "body", circle: [7.5, 7.5, 5.25] },
      { role: "line", line: [2.25, 18, 21.75, 18] },
      { role: "dot", circle: [18, 18, 3], clear: 1.5 },
    );
    const outline = solidRegion(shapes).outline();
    // The body, the line up to the gap, and the dot: nothing of the line on its other side.
    expect(outline).toHaveLength(3);
    expect(isInk([13.4, 18], outline)).toBe(true);
    expect(isInk([13.4, 18.8], outline)).toBe(false);
  });

  it("draws a drawing without mass with a heavy pen", () => {
    const one = make({ part: "arrow" });
    expect(art(one, "solid").stroke?.width).toBe(pens.heavy);
  });
});

describe("the duotone style", () => {
  it("lays a pale mass under the outline, without its holes", () => {
    const one = make(disc, { role: "hole", circle: [12, 12, 3] });
    const { tone, stroke } = art(one, "duotone");
    expect(tone?.d.match(/M/gi)).toHaveLength(2);
    expect(stroke).toEqual(art(one, "outline").stroke);
  });

  it("gives lines alone a halo, or draws the soft ones pale", () => {
    expect(art(make({ part: "arrow" }), "duotone").tone).toMatchObject({ width: pens.halo });
    const soft = make(
      { role: "line", line: [3, 6, 21, 6] },
      { role: "line", line: [3, 18, 21, 18], soft: true },
    );
    expect(art(soft, "duotone")).toEqual({
      tone: { d: "M3 18H21", opacity: 0.4, width: 1.5 },
      stroke: { d: "M3 6H21", width: 1.5 },
    });
  });
});

describe("fine lines, for letters", () => {
  const frame = { role: "line", line: [2.25, 6, 21.75, 6] };
  const letter = {
    role: "line",
    points: [
      [9, 18],
      [9, 12],
      [12, 12],
    ],
    fine: true,
  };

  it("stay finer than the others where a style has a thicker pen", () => {
    const one = make(frame, letter);
    const { stroke, fill } = art(one, "bold");
    expect(stroke).toEqual({ d: "M2.25 6h19.5", width: pens.bold });
    const drawn = Region.stroke(one.shapes[1]?.subpaths ?? [], pens.fine);
    expect(fill).toBe(toPathData(drawn.outline()));
    expect(art(one, "solid").fill).toBe(fill);
  });

  it("are lines like all others where the pen is thin", () => {
    for (const style of ["outline", "thin"] as const) {
      expect(art(make(frame, letter), style)).toEqual({
        stroke: { d: "M2.25 6h19.5M9 18V12h3", width: pens[style] },
      });
    }
  });
});

describe("the solid style of lines alone", () => {
  it("makes them heavy, and a badge beside them as thick as beside a mass", () => {
    const line = { role: "line", line: [2.25, 6, 12, 6] };
    const one = make(line, { part: "badge-minus" });
    const { stroke, fill } = art(one, "solid");
    expect(stroke).toEqual({ d: "M2.25 6H12", width: pens.heavy });
    const badge = Region.stroke(one.shapes[1]?.subpaths ?? [], pens.beside);
    expect(fill).toBe(toPathData(badge.outline()));
  });
});

it("writes SVG files without ids, masks or styles", () => {
  const file = svg(art(readDrawing("user-plus"), "duotone"));
  expect(file).toMatch(
    /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="24" height="24" viewBox/,
  );
  expect(file).not.toMatch(/\bid=|mask|clip|style/);
});

/** The solid style as a browser would paint it, black for ink and white for what is taken out. */
async function painted({ shapes }: Drawing) {
  let inside = "";
  for (const shape of shapes) {
    if (shape.only === "lines") continue;
    // Gaps and dots need the operations that are being tested.
    if (shape.clear !== undefined || shape.role === "dot") return;
    const d = toPathData(shape.subpaths, 4);
    const color = shape.role === "cut" || shape.role === "hole" ? "#fff" : "#000";
    const width = shape.role === "line" ? pens.beside : shape.role === "hole" ? 0 : pens.outline;
    const fill = shape.role === "body" || shape.role === "hole" ? color : "none";
    inside += `<path d="${d}" fill="${fill}" stroke="${width ? color : "none"}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  // White paint is opaque too, so darkness is what counts: a filter turns it into opacity.
  return picture(
    `<filter id="f" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -1 0 0 1 0"/></filter><g filter="url(#f)">${inside}</g>`,
    192,
  );
}

it("computes the same solid picture as painting the shapes over one another", async () => {
  let compared = 0;
  for (const id of ["cloud", "cup", "file-text", "heart", "leaf", "mail", "settings", "package"]) {
    const one = readDrawing(id);
    const paint = await painted(one);
    if (!paint) continue;
    compared++;
    expect(difference(paint, await pictureOf(art(one, "solid"), 192)), id).toBeLessThan(0.01);
  }
  expect(compared).toBeGreaterThan(5);
});

it("reads every drawing of the set, and each has something to show in every style", () => {
  for (const id of drawingIds()) expect(readDrawing(id).problems, id).toEqual([]);
});

it("fits true arcs to what Skia returns", () => {
  const [outer, inner] = Region.stroke(make(disc).shapes[0]?.subpaths ?? [], 1.5).outline();
  const radii = [outer, inner].map((ring) => {
    const arcs = ring?.segments.map((one) => (one.kind === "arc" ? one.radius : 0)) ?? [];
    return Math.round((arcs[0] as number) * 100) / 100;
  });
  expect(radii.sort((a, b) => a - b)).toEqual([9, 10.5]);
});
