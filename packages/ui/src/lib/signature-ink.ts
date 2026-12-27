/**
 * The lines of a signature: from the places a pen has been in to one shape with soft ends, whose
 * width follows the pen. Kept as points, so that it is sharp at every size.
 * Kept free of "use client" so any module can import it.
 */

export interface InkPoint {
  x: number;
  y: number;
  /** How wide the line is here. */
  width: number;
}

/** From putting the pen down to lifting it. More than one line when the pen left the pad between. */
export type InkStroke = readonly (readonly InkPoint[])[];

export interface InkBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PenPlace {
  x: number;
  y: number;
  /** In milliseconds. */
  time: number;
  /** From 0 to 1, for a pen that knows it. A finger and a mouse draw by their speed. */
  pressure?: number | undefined;
}

/** Closer points say more about the hand's tremble, or a mouse's pixels, than about the line. */
const NEAREST = 1.5;

const between = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Collects the places of one line. A quick stroke is thinner than a slow one, as with a real pen, and
 * the width never jumps. `add` says whether the point was far enough from the last one to count.
 */
export function startLine(penWidth: number) {
  const points: InkPoint[] = [];
  let time = 0;
  return {
    points: points as readonly InkPoint[],
    add(place: PenPlace): boolean {
      const { x, y, pressure } = place;
      const last = points.at(-1);
      const distance = last ? Math.hypot(x - last.x, y - last.y) : 0;
      if (last && distance < NEAREST) return false;
      const speed = distance / Math.max(1, place.time - time);
      const wanted =
        penWidth *
        (pressure !== undefined ? 0.4 + 1.2 * pressure : between(1.3 - speed * 0.35, 0.5, 1.2));
      time = place.time;
      points.push({ x, y, width: last ? last.width + (wanted - last.width) * 0.3 : wanted });
      return true;
    },
  };
}

const write = (value: number) => String(Math.round(value * 10) / 10);
const at = (x: number, y: number) => `${write(x)} ${write(y)}`;

/** A dot, where the pen was only put down. */
function dot({ x, y, width }: InkPoint): string {
  const r = width * 0.75;
  const arc = (to: number) => `a${write(r)} ${write(r)} 0 1 1 ${write(to)} 0`;
  return `M${at(x - r, y)}${arc(2 * r)}${arc(-2 * r)}Z`;
}

/** The outline of a line that turns nowhere sharply: up its one side, round the end and back. */
function ribbon(points: readonly InkPoint[]): string {
  const sides = points.map((point, i) => {
    const from = points[i - 1] ?? point;
    const to = points[i + 1] ?? point;
    const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    const [dx, dy] = [
      ((to.y - from.y) / length) * (point.width / 2),
      ((to.x - from.x) / length) * (point.width / 2),
    ];
    return { left: [point.x + dx, point.y - dy], right: [point.x - dx, point.y + dy] } as const;
  });
  /** Bends from the middle between two points to the next, so that no corner shows. */
  const along = (side: (readonly [number, number])[]) =>
    side
      .slice(1)
      .map(([x, y], i) => {
        const [lastX, lastY] = side[i] as readonly [number, number];
        return `Q${at(lastX, lastY)} ${at((lastX + x) / 2, (lastY + y) / 2)}`;
      })
      .join("");
  const end = ([x, y]: readonly [number, number]) => `L${at(x, y)}`;
  const round = (width: number, [x, y]: readonly [number, number]) =>
    `A${write(width / 2)} ${write(width / 2)} 0 0 1 ${at(x, y)}`;

  const first = sides[0];
  const last = sides.at(-1);
  if (!first || !last) return "";
  const left = sides.map((side) => side.left);
  const right = sides.map((side) => side.right).reverse();
  return [
    `M${at(...first.left)}`,
    along(left) + end(last.left),
    round((points.at(-1) as InkPoint).width, last.right),
    along(right) + end(first.right),
    round((points[0] as InkPoint).width, first.left),
    "Z",
  ].join("");
}

/**
 * The path of a line, to be filled. All its parts run the same way round, so that nothing is left out
 * where they lie on each other.
 */
export function linePath(points: readonly InkPoint[]): string {
  const [first] = points;
  if (!first) return "";
  if (points.length === 1) return dot(first);
  // At a sharp turn the two sides would cross. There one ribbon ends and another begins, and their
  // round ends make the corner.
  const parts: string[] = [];
  let start = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = [points[i - 1], points[i], points[i + 1]] as [InkPoint, InkPoint, InkPoint];
    if ((b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y) >= 0) continue;
    parts.push(ribbon(points.slice(start, i + 1)));
    start = i;
  }
  parts.push(ribbon(points.slice(start)));
  return parts.join("");
}

export const strokePath = (stroke: InkStroke): string => stroke.map(linePath).join("");

/** How far the pen went. */
export const strokeLength = (stroke: InkStroke): number =>
  stroke.reduce(
    (sum, line) =>
      line.reduce((length, { x, y }, i) => {
        const last = line[i - 1];
        return last ? length + Math.hypot(x - last.x, y - last.y) : length;
      }, sum),
    0,
  );

/** The box around all ink, or around the places the pen was in. `null` without any. */
export function inkBox(strokes: readonly InkStroke[], placesOnly = false): InkBox | null {
  const points = strokes.flat(2);
  if (points.length === 0) return null;
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { x, y, width: thickness } of points) {
    const width = placesOnly ? 0 : thickness;
    left = Math.min(left, x - width);
    top = Math.min(top, y - width);
    right = Math.max(right, x + width);
    bottom = Math.max(bottom, y + width);
  }
  return { x: left, y: top, width: right - left, height: bottom - top };
}
