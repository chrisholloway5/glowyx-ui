/** The arithmetic behind the drawings: every length and every line in them is worked out, and none is typed. */

export type Point = readonly [x: number, y: number];
export type Stroke = readonly Point[];

const short = (value: number) => Number(value.toFixed(2));

/** Strokes as the `d` of a path. Steps from point to point are shorter to write than places. */
export function pathOf(strokes: readonly Stroke[], closed = false): string {
  return strokes
    .map((stroke) => {
      let [atX, atY] = [0, 0];
      const steps = stroke.map(([x, y], i) => {
        const [dx, dy] = [short(x - atX), short(y - atY)];
        [atX, atY] = [atX + dx, atY + dy];
        return `${i === 0 ? "M" : i === 1 ? "l" : " "}${dx} ${dy}`;
      });
      return steps.join("") + (closed ? "z" : "");
    })
    .join("");
}

export const lengthOf = (stroke: Stroke): number =>
  stroke.reduce((sum, [x, y], i) => {
    const [fromX, fromY] = stroke[i - 1] ?? [x, y];
    return sum + Math.hypot(x - fromX, y - fromY);
  }, 0);

/** Numbers from 0 to 1 that look like chance and are the same in every build. */
export function chance(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

/** What the pen does in the air from the corner through all strokes, in their order. */
export function wayBetween(strokes: readonly Stroke[]): Stroke[] {
  let from: Point = [0, 0];
  return strokes.flatMap((stroke) => {
    const [first, last] = [stroke[0], stroke.at(-1)];
    if (!first || !last) return [];
    const way: Stroke = [from, first];
    from = last;
    return [way];
  });
}

/** The strokes in the order in which the nearest end is always next, some of them the other way round. */
export function inOrder(strokes: readonly Stroke[]): Stroke[] {
  const left = [...strokes];
  const ordered: Stroke[] = [];
  let [x, y]: Point = [0, 0];
  while (left.length > 0) {
    let best = { index: 0, turned: false, way: Number.POSITIVE_INFINITY };
    for (const [index, stroke] of left.entries()) {
      for (const turned of [false, true]) {
        const [endX, endY] = (turned ? stroke.at(-1) : stroke[0]) ?? [0, 0];
        const way = Math.hypot(endX - x, endY - y);
        if (way < best.way) best = { index, turned, way };
      }
    }
    const [next = []] = left.splice(best.index, 1);
    const stroke = best.turned ? [...next].reverse() : next;
    ordered.push(stroke);
    [x, y] = stroke.at(-1) ?? [x, y];
  }
  return ordered;
}

/** A closed shape as many short lines: as many as keep within `tolerance` of the circle. */
export function circle([x, y]: Point, radius: number, tolerance = 0.05): Stroke {
  const count = Math.ceil(Math.PI / Math.acos(1 - tolerance / radius));
  return Array.from({ length: count + 1 }, (_, i): Point => {
    const angle = (i / count) * 2 * Math.PI;
    return [x + radius * Math.cos(angle), y + radius * Math.sin(angle)];
  });
}

/** Parallel lines inside a closed shape, `gap` apart, there and back in turn. */
export function hatch(shape: Stroke, gap: number, angle: number): Stroke[] {
  const turn = (by: number) => {
    const [cos, sin] = [Math.cos(by), Math.sin(by)];
    return ([x, y]: Point): Point => [x * cos - y * sin, x * sin + y * cos];
  };
  const radians = (angle * Math.PI) / 180;
  const flat = shape.map(turn(-radians));
  const heights = flat.map(([, y]) => y);
  const lines: Stroke[] = [];
  for (let y = Math.min(...heights) + gap / 2; y < Math.max(...heights); y += gap) {
    const crossings = flat
      .flatMap(([x, own], i) => {
        const [nextX, nextY] = flat[(i + 1) % flat.length] ?? [x, own];
        return own <= y !== nextY <= y ? [x + ((y - own) / (nextY - own)) * (nextX - x)] : [];
      })
      .sort((a, b) => a - b);
    for (let i = 0; i + 1 < crossings.length; i += 2) {
      const ends = [crossings[i] ?? 0, crossings[i + 1] ?? 0];
      if (lines.length % 2 === 1) ends.reverse();
      lines.push(ends.map((x): Point => [x, y]).map(turn(radians)));
    }
  }
  return lines;
}

/** One long line as few smooth curves: through every tenth point, in the direction that the line has there. */
export function smoothPathOf(points: Stroke, every = 10): string {
  const at = (index: number): Point =>
    points[Math.min(points.length - 1, Math.max(0, index))] ?? [0, 0];
  const [startX, startY] = at(0);
  let path = `M${short(startX)} ${short(startY)}`;
  let [fromX, fromY] = [short(startX), short(startY)];
  for (let i = every; i < points.length; i += every) {
    const [x, y] = at(i);
    const [[beforeX, beforeY], [afterX, afterY]] = [at(i - 1), at(i + 1)];
    // A third of the way back along the direction at its end. The curve before gives the one at its start.
    const [leanX, leanY] = [((afterX - beforeX) * every) / 6, ((afterY - beforeY) * every) / 6];
    const numbers = [x - leanX - fromX, y - leanY - fromY, x - fromX, y - fromY].map(short);
    path += `${i === every ? "s" : " "}${numbers.join(" ")}`;
    [fromX, fromY] = [fromX + (numbers[2] ?? 0), fromY + (numbers[3] ?? 0)];
  }
  return path;
}
