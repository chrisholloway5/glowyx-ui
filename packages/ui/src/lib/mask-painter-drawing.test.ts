import { expect, it } from "vitest";
import { traceEdges } from "./mask-painter-drawing.js";

/** Rows of marks, `#` for a solid pixel and `+` for one that is half solid. */
function pixels(...rows: string[]) {
  const width = rows[0]?.length ?? 0;
  const data = new Uint8ClampedArray(width * rows.length * 4);
  [...rows.join("")].forEach((mark, at) => {
    data[at * 4 + 3] = mark === "#" ? 255 : mark === "+" ? 191 : 0;
  });
  return [data, width, rows.length] as const;
}
const extent = (line: number[]) => {
  const x = line.filter((_, at) => at % 2 === 0);
  const y = line.filter((_, at) => at % 2 === 1);
  return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)];
};

it("follows a rectangle along the edge of its pixels, with few points", () => {
  const lines = traceEdges(...pixels("......", ".####.", ".####.", ".####.", "......"));
  expect(lines).toHaveLength(1);
  expect(extent(lines[0] as number[])).toEqual([1, 1, 5, 4]);
  // Two for each corner, and the one it began with.
  expect(lines[0]?.length).toBeLessThanOrEqual(9 * 2);
});

it("closes at the picture's edge", () => {
  const lines = traceEdges(...pixels("###", "###"));
  expect(lines.map(extent)).toEqual([[0, 0, 3, 2]]);
});

it("goes round a hole, and round each part", () => {
  const lines = traceEdges(...pixels("#####.", "#...#.", "#...#.", "#####.", "......", "##...."));
  expect(lines.map(extent)).toEqual([
    [0, 0, 5, 4],
    [1, 1, 4, 3],
    [0, 5, 2, 6],
  ]);
});

it("closes every line where parts touch at a corner only", () => {
  const lines = traceEdges(...pixels("#.#", ".#.", "#.#"));
  for (const line of lines) {
    const [x, y] = line;
    const [endX, endY] = line.slice(-2);
    expect(
      Math.hypot((endX as number) - (x as number), (endY as number) - (y as number)),
    ).toBeLessThan(1.5);
  }
  expect(lines.length).toBeGreaterThan(0);
});

it("lies further out where a pixel is more solid", () => {
  const [line] = traceEdges(...pixels("....", ".#+.", ".#+.", "....")) as [number[]];
  const right = extent(line)[2] as number;
  expect(right).toBeGreaterThan(2.5);
  expect(right).toBeLessThan(3);
});

it("finds nothing where nothing is", () => {
  expect(traceEdges(...pixels("...", "..."))).toEqual([]);
});
