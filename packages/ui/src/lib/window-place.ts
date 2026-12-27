/** Where a window stands, in px from the left and the upper edge of its room, in every reading direction. */
export interface WindowPlace {
  x: number;
  y: number;
}

export interface WindowSize {
  width: number;
  height: number;
}

/** A corner of the room, or its middle. Left and right are meant as they are. */
export type WindowCorner = "center" | "top-left" | "top-right" | "bottom-left" | "bottom-right";

/** The space between a window and the edges, in px, where it is put into a corner. */
export const EDGE = 16;

const between = (value: number, least: number, most: number) =>
  Math.max(least, Math.min(most, value));

/** A size within its limits, and never larger than the room, which counts for more than the smallest. */
export function fitWindow(
  size: WindowSize,
  room: WindowSize,
  min: WindowSize,
  max?: Partial<WindowSize>,
): WindowSize {
  const fit = (side: "width" | "height") =>
    Math.round(
      Math.min(
        room[side],
        between(size[side], min[side], Math.max(min[side], max?.[side] ?? Infinity)),
      ),
    );
  return { width: fit("width"), height: fit("height") };
}

/** The nearest place at which all of it is in the room. One that is larger stands at the upper left. */
export function keepInside(place: WindowPlace, size: WindowSize, room: WindowSize): WindowPlace {
  return {
    x: Math.round(between(place.x, 0, Math.max(0, room.width - size.width))),
    y: Math.round(between(place.y, 0, Math.max(0, room.height - size.height))),
  };
}

/** How far each window of a cascade stands from the one behind it, in px. */
const STEP = 40;

/**
 * The place of a window among several that lie on each other in steps, the first at the back. Where the
 * room ends below, the steps begin again further to the right, beside the heads that they would cover.
 */
export function cascadePlace(index: number, size: WindowSize, room: WindowSize): WindowPlace {
  const rows = Math.max(1, Math.floor((room.height - size.height) / STEP));
  const covered = Math.min(rows, Math.ceil(size.height / STEP));
  const row = index % rows;
  const column = Math.floor(index / rows);
  return { x: STEP * (row + 1 + column * (covered + 1)), y: STEP * (row + 1) };
}

/** The place in a corner, or in the middle. */
export function placeInCorner(
  corner: WindowCorner,
  size: WindowSize,
  room: WindowSize,
): WindowPlace {
  const right = room.width - size.width;
  const lower = room.height - size.height;
  if (corner === "center") return keepInside({ x: right / 2, y: lower / 2 }, size, room);
  return keepInside(
    {
      x: corner.endsWith("left") ? EDGE : right - EDGE,
      y: corner.startsWith("top") ? EDGE : lower - EDGE,
    },
    size,
    room,
  );
}
