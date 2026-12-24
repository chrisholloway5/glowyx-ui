import { type Box, type BoxHandle, clampBox, moveBox, resizeBox } from "./box-geometry.js";
import type { ImageMark } from "./image-marks.js";

interface Size {
  width: number;
  height: number;
}

export interface Place {
  x: number;
  y: number;
}

/** A corner, or an end of an arrow. */
export type MarkHandle = "nw" | "ne" | "sw" | "se" | "e" | "start" | "end";

/** Clockwise from the top. */
export type ArrowDirection =
  "up" | "upper-right" | "right" | "lower-right" | "down" | "lower-left" | "left" | "upper-left";

const directions: readonly ArrowDirection[] = [
  "up",
  "upper-right",
  "right",
  "lower-right",
  "down",
  "lower-left",
  "left",
  "upper-left",
];

/** How thick a line is on a picture of this size: what ImageMarks draws with. */
export const markLine = ({ width, height }: Size) => Math.max(1, Math.max(width, height) / 250);

/** How high the letters of a text are, and from one line to the next in heights of them. */
export const markTextSize = (picture: Size) => markLine(picture) * 6.5;
export const MARK_LEADING = 1.3;

/** A tenth of a pixel is fine enough, and short to store. */
const round = (value: number) => Math.round(value * 10) / 10 + 0;

const between = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const within = ({ x, y }: Place, { width, height }: Size): Place => ({
  x: between(x, 0, width),
  y: between(y, 0, height),
});

/** Where an arrow begins and where it points. */
export function arrowEnds({ x, y, width, height, points = [] }: ImageMark): [Place, Place] {
  const [first, last] = [points[0], points.length > 1 ? points.at(-1) : undefined];
  return [
    first ? { x: first[0], y: first[1] } : { x, y },
    last ? { x: last[0], y: last[1] } : { x: x + width, y: y + height },
  ];
}

export function arrowDirection(mark: ImageMark): ArrowDirection {
  const [from, to] = arrowEnds(mark);
  const turn = Math.atan2(to.x - from.x, from.y - to.y) / (Math.PI / 4);
  return directions[(Math.round(turn) + 8) % 8] as ArrowDirection;
}

/** The upright box round a mark. That of a text has to be measured: this is what it could fill. */
export function markBox(mark: ImageMark, picture: Size): Box {
  const places =
    mark.type === "arrow"
      ? arrowEnds(mark)
      : mark.type === "pen"
        ? (mark.points ?? []).map(([x, y]) => ({ x, y }))
        : [
            { x: mark.x, y: mark.y },
            {
              x: mark.type === "text" && !mark.width ? picture.width : mark.x + mark.width,
              y: mark.y + mark.height,
            },
          ];
  if (places.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  const [xs, ys] = [places.map(({ x }) => x), places.map(({ y }) => y)];
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/** Moves all of a mark by so much, whatever it is made of. */
function shift(mark: ImageMark, dx: number, dy: number): ImageMark {
  return {
    ...mark,
    x: round(mark.x + dx),
    y: round(mark.y + dy),
    ...(mark.points && {
      points: mark.points.map(([x, y]) => [round(x + dx), round(y + dy)] as const),
    }),
  };
}

/** Moves a mark, which stops at the edges of the picture. `box` is the one round it. */
export function moveMark(mark: ImageMark, box: Box, dx: number, dy: number, picture: Size) {
  const to = moveBox(box, dx, dy, picture);
  return shift(mark, to.x - box.x, to.y - box.y);
}

/** The handles that change a mark, each at its place. A number has one size. */
export function markHandles(mark: ImageMark, box: Box): { handle: MarkHandle; at: Place }[] {
  const { x, y, width, height } = box;
  switch (mark.type) {
    case "number":
      return [];
    case "arrow": {
      const [start, end] = arrowEnds(mark);
      return [
        { handle: "start", at: start },
        { handle: "end", at: end },
      ];
    }
    case "text":
      return [{ handle: "e", at: { x: x + width, y: y + height / 2 } }];
    default:
      return [
        { handle: "nw", at: { x, y } },
        { handle: "ne", at: { x: x + width, y } },
        { handle: "sw", at: { x, y: y + height } },
        { handle: "se", at: { x: x + width, y: y + height } },
      ];
  }
}

/** Drags a handle by so much, counted from where the drag began. */
export function resizeMark(
  mark: ImageMark,
  box: Box,
  handle: MarkHandle,
  dx: number,
  dy: number,
  picture: Size,
): ImageMark {
  if (mark.type === "number") return mark;
  if (mark.type === "arrow") {
    const ends = arrowEnds(mark).map((end, i) =>
      (i === 0) === (handle === "start") ? within({ x: end.x + dx, y: end.y + dy }, picture) : end,
    ) as [Place, Place];
    const [from, to] = ends;
    // Never of no length: it could neither be seen nor taken hold of again.
    if (Math.hypot(to.x - from.x, to.y - from.y) < markLine(picture) * 4) return mark;
    return spanMark(mark, from, to);
  }
  const line = markLine(picture);
  const least = mark.type === "text" ? markTextSize(picture) * 2 : line * 3;
  const to = resizeBox(box, handle as BoxHandle, dx, dy, {
    bounds: picture,
    // One that is smaller already, such as a level stroke of a pen, keeps its size.
    minWidth: Math.min(least, Math.max(box.width, 1)),
    minHeight: Math.min(least, Math.max(box.height, 1)),
  });
  if (mark.type === "text") return { ...mark, x: round(to.x), width: round(to.width) };
  const next = { ...mark, ...rounded(to) };
  if (!mark.points) return next;
  const [wide, high] = [
    box.width > 0 ? to.width / box.width : 1,
    box.height > 0 ? to.height / box.height : 1,
  ];
  return {
    ...next,
    points: mark.points.map(
      ([x, y]) => [round(to.x + (x - box.x) * wide), round(to.y + (y - box.y) * high)] as const,
    ),
  };
}

const rounded = ({ x, y, width, height }: Box): Box => ({
  x: round(x),
  y: round(y),
  width: round(width),
  height: round(height),
});

/** An arrow from one place to another. */
// eslint-disable-next-line -- they are only kept out of the rest
function spanMark({ points: _, ...mark }: ImageMark, from: Place, to: Place): ImageMark {
  return {
    ...mark,
    x: round(from.x),
    y: round(from.y),
    width: round(to.x - from.x),
    height: round(to.y - from.y),
  };
}

const distance = (at: Place, from: Place, to: Place) => {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const along = dx * dx + dy * dy;
  const part = along ? between(((at.x - from.x) * dx + (at.y - from.y) * dy) / along, 0, 1) : 0;
  return Math.hypot(at.x - from.x - part * dx, at.y - from.y - part * dy);
};

/**
 * Leaves out the points of a stroke that lie on the way between their neighbours, to within
 * `tolerance`: a hand makes hundreds, and a few dozen draw the same line.
 */
export function thinPoints(points: readonly Place[], tolerance: number): Place[] {
  if (points.length < 3) return [...points];
  const [first, last] = [points[0] as Place, points.at(-1) as Place];
  let far = 0;
  let split = 0;
  points.forEach((point, i) => {
    const off = distance(point, first, last);
    if (off > far) {
      far = off;
      split = i;
    }
  });
  if (far <= tolerance) return [first, last];
  return [
    ...thinPoints(points.slice(0, split + 1), tolerance).slice(0, -1),
    ...thinPoints(points.slice(split), tolerance),
  ];
}

/**
 * A new mark between the places a drag went through. A text and a number take the last one. What
 * went over the edge of the picture is held at it.
 */
export function drawMark(
  type: ImageMark["type"],
  id: string,
  color: string,
  way: readonly Place[],
  picture: Size,
): ImageMark {
  const places = way.map((place) => within(place, picture));
  const [from, to] = [places[0] as Place, places.at(-1) as Place];
  const mark: ImageMark = { id, type, color, x: 0, y: 0, width: 0, height: 0 };
  switch (type) {
    case "arrow":
      return spanMark(mark, from, to);
    case "number": {
      const size = Math.min(markLine(picture) * 11, picture.width, picture.height);
      const box = { x: to.x - size / 2, y: to.y - size / 2, width: size, height: size };
      return { ...mark, ...rounded(clampBox(box, picture)) };
    }
    case "text": {
      // Enough room for a word, also close to the edge.
      const size = markTextSize(picture);
      return {
        ...mark,
        x: round(between(to.x, 0, Math.max(0, picture.width - size * 5))),
        y: round(between(to.y - size / 2, 0, Math.max(0, picture.height - size * MARK_LEADING))),
      };
    }
    case "pen": {
      const thin = thinPoints(places, markLine(picture) * 0.2);
      const points = thin.map(({ x, y }) => [round(x), round(y)] as const);
      const pen: ImageMark = { ...mark, points };
      return { ...pen, ...rounded(markBox(pen, picture)) };
    }
    default: {
      const [x, y] = [Math.min(from.x, to.x), Math.min(from.y, to.y)];
      const box = { x, y, width: Math.abs(to.x - from.x), height: Math.abs(to.y - from.y) };
      return { ...mark, ...rounded(box) };
    }
  }
}

const inside = ({ x, y, width, height }: Box, at: Place, reach: number) =>
  at.x >= x - reach && at.x <= x + width + reach && at.y >= y - reach && at.y <= y + height + reach;

/** Whether a place is on what is drawn of a mark, and not only somewhere in the box round it. */
function isOn(mark: ImageMark, box: Box, at: Place, reach: number): boolean {
  if (!inside(box, at, reach)) return false;
  if (mark.type === "arrow") return distance(at, ...arrowEnds(mark)) <= reach;
  if (mark.type === "pen") {
    const points = (mark.points ?? []).map(([x, y]) => ({ x, y }));
    return points.some((point, i) => distance(at, points[i - 1] ?? point, point) <= reach);
  }
  if (mark.type !== "box") return true;
  const { x, y, width, height } = box;
  const hole = { x: x + reach, y: y + reach, width: width - 2 * reach, height: height - 2 * reach };
  return hole.width <= 0 || hole.height <= 0 || !inside(hole, at, 0);
}

/**
 * The mark that somebody presses: the topmost one whose lines are there, else the smallest one that
 * has the place inside. `reach` is how far from a line still counts.
 */
export function markAt(
  marks: readonly ImageMark[],
  boxOf: (mark: ImageMark) => Box,
  at: Place,
  reach: number,
): ImageMark | undefined {
  const above = [...marks].reverse();
  const area = (mark: ImageMark) => boxOf(mark).width * boxOf(mark).height;
  return (
    above.find((mark) => isOn(mark, boxOf(mark), at, reach)) ??
    above
      .filter((mark) => inside(boxOf(mark), at, 0))
      .sort((one, other) => area(one) - area(other))[0]
  );
}
