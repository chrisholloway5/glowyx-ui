import { expect, it } from "vitest";
import type { ImageMark } from "./image-marks.js";
import {
  arrowDirection,
  drawMark,
  markAt,
  markBox,
  markHandles,
  moveMark,
  resizeMark,
  thinPoints,
} from "./image-markup-edit.js";

const picture = { width: 1000, height: 500 };
const mark = (type: ImageMark["type"], more: Partial<ImageMark> = {}): ImageMark => ({
  id: type,
  type,
  color: "chart-1",
  x: 100,
  y: 100,
  width: 200,
  height: 100,
  ...more,
});
const boxOf = (one: ImageMark) => markBox(one, picture);

it("names eight directions", () => {
  const to = (width: number, height: number) => arrowDirection(mark("arrow", { width, height }));
  expect([
    to(0, -9),
    to(9, -9),
    to(9, 1),
    to(9, 9),
    to(0, 9),
    to(-9, 9),
    to(-9, 0),
    to(-9, -9),
  ]).toEqual([
    "up",
    "upper-right",
    "right",
    "lower-right",
    "down",
    "lower-left",
    "left",
    "upper-left",
  ]);
});

it("moves every kind as a whole, and stops at the edge", () => {
  const box = mark("box");
  expect(moveMark(box, boxOf(box), 900, -40, picture)).toMatchObject({ x: 800, y: 60 });
  // It points up and to the left: its box is on the other side of where it begins.
  const arrow = mark("arrow", { width: -80, height: -60 });
  expect(moveMark(arrow, boxOf(arrow), -50, 0, picture)).toMatchObject({ x: 80, width: -80 });
  const pen = mark("pen", {
    points: [
      [100, 100],
      [150, 120],
    ],
  });
  expect(moveMark(pen, boxOf(pen), 0, 500, picture).points).toEqual([
    [100, 480],
    [150, 500],
  ]);
});

it("changes the size by a handle, whose opposite stays", () => {
  const box = mark("box");
  expect(resizeMark(box, boxOf(box), "nw", 50, 20, picture)).toMatchObject({
    ...{ x: 150, y: 120, width: 150, height: 80 },
  });
  const arrow = mark("arrow");
  expect(resizeMark(arrow, boxOf(arrow), "start", 20, 0, picture)).toMatchObject({
    ...{ x: 120, y: 100, width: 180, height: 100 },
  });
  expect(resizeMark(arrow, boxOf(arrow), "end", -200, -100, picture)).toBe(arrow);
  const pen = mark("pen", {
    points: [
      [100, 100],
      [200, 150],
      [300, 200],
    ],
  });
  expect(resizeMark(pen, boxOf(pen), "se", 200, 0, picture).points).toEqual([
    [100, 100],
    [300, 150],
    [500, 200],
  ]);
  expect(markHandles(mark("number"), boxOf(mark("number")))).toEqual([]);
});

it("draws within the picture, whichever way the hand went", () => {
  const way = [
    { x: 300, y: 200 },
    { x: -50, y: 900 },
  ];
  expect(drawMark("box", "a", "chart-1", way, picture)).toMatchObject({
    ...{ x: 0, y: 200, width: 300, height: 300 },
  });
  expect(drawMark("arrow", "a", "chart-1", way, picture)).toMatchObject({
    width: -300,
    height: 300,
  });
  expect(drawMark("number", "a", "chart-1", way, picture)).toMatchObject({
    x: 0,
    y: 456,
    width: 44,
  });
});

it("keeps of a stroke only the points that bend it", () => {
  const way = Array.from({ length: 101 }, (_, i) => ({ x: i, y: i < 50 ? 0 : i - 50 }));
  expect(thinPoints(way, 0.5)).toEqual([way[0], way[50], way[100]]);
  // Round again to where it began.
  const round = [
    { x: 0, y: 0 },
    { x: 50, y: 40 },
    { x: 0, y: 0 },
  ];
  expect(thinPoints(round, 1)).toEqual(round);
});

it("finds what is drawn at a place before what only lies round it", () => {
  const frame = mark("box", { x: 0, y: 0, width: 900, height: 450 });
  const arrow = mark("arrow");
  const all = [arrow, frame];
  expect(markAt(all, boxOf, { x: 200, y: 150 }, 8)).toBe(arrow);
  expect(markAt(all, boxOf, { x: 4, y: 300 }, 8)).toBe(frame);
  // Beside the arrow's line, and inside of both boxes: the smaller one.
  expect(markAt(all, boxOf, { x: 280, y: 110 }, 8)).toBe(arrow);
  expect(markAt(all, boxOf, { x: 700, y: 300 }, 8)).toBe(frame);
  expect(markAt(all, boxOf, { x: 950, y: 480 }, 8)).toBeUndefined();
});
