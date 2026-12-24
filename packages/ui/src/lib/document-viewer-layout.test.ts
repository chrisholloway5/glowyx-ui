import { expect, it } from "vitest";
import {
  layOutPages,
  mainRow,
  nextZoom,
  pageRows,
  pageScaleCss,
  placeAt,
  rowsInView,
  scrollFor,
} from "./document-viewer-layout.js";

const a4 = { width: 800, height: 1000 };
const wide = { width: 1600, height: 1000 };
const room = { width: 832, height: 600 };

it("lays facing pages as in a book, the first alone", () => {
  expect(pageRows(6, "facing", 0)).toEqual([[0], [1, 2], [3, 4], [5]]);
  expect(pageRows(3, "single", 2)).toEqual([[2]]);
  expect(pageRows(0, "facing", 0)).toEqual([]);
});

it("fits the widest row, or all of the largest page, and turns pages", () => {
  const rows = pageRows(2, "scroll", 0);
  const layout = layOutPages([a4, wide], rows, 0, "width", room);
  expect(layout.scale).toBe(0.5);
  expect(layout.rows.map(({ top, width, height }) => [top, width, height])).toEqual([
    [16, 400, 500],
    [532, 800, 500],
  ]);
  expect(layout.height).toBe(1048);
  expect(layOutPages([a4], [[0]], 0, "page", room).scale).toBeCloseTo(0.568);
  expect(layOutPages([a4], [[0]], 90, "width", room).rows[0]).toMatchObject({
    width: 800,
    height: 640,
  });
  // The gap between two pages doesn't grow with them.
  expect(layOutPages([a4, a4, a4], pageRows(3, "facing", 0), 0, 2, room).rows[1]?.width).toBe(3208);
  expect(pageScaleCss([a4, wide], rows, 0, "width")).toBe("max(0.05px, (100cqw - 32px) / 1600)");
});

it("knows what shows, and which page fills most of the window", () => {
  const layout = layOutPages([a4, a4, a4], pageRows(3, "scroll", 0), 0, 0.5, room);
  // Rows at 16, 532 and 1048, each 500 high.
  expect(rowsInView(layout, 0, 600)).toEqual([0, 1]);
  expect(rowsInView(layout, 600, 400)).toEqual([1, 1]);
  expect(mainRow(layout, 200, 600)).toBe(0);
  expect(mainRow(layout, 300, 600)).toBe(1);
});

it("finds a place again at another zoom", () => {
  const rows = pageRows(3, "scroll", 0);
  const before = layOutPages([a4, a4, a4], rows, 0, 0.5, room);
  const place = placeAt(before, room, { left: 0, top: 700 });
  expect(place).toMatchObject({ page: 1, x: 0.5, y: 0.936 });
  const after = layOutPages([a4, a4, a4], rows, 0, 2, room);
  const scroll = scrollFor(after, room, place);
  expect(placeAt(after, room, scroll)).toMatchObject({
    page: 1,
    x: expect.closeTo(0.5),
    y: expect.closeTo(0.936),
  });
});

it("goes from one step of the zoom to the next, from between two of them too", () => {
  expect(nextZoom(1, 1)).toBe(1.1);
  expect(nextZoom(1.17, -1)).toBe(1.1);
  expect(nextZoom(5, 1)).toBeNull();
  expect(nextZoom(0.2, -1)).toBeNull();
});
