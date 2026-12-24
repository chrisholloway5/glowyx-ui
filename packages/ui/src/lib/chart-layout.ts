import type { Point } from "./chart-utils.js";

// All places are in percent of the plot, as everywhere in the charts, and all sizes in pixels: what must
// not overlap depends on both, so each function takes the plot's size. Nothing here is left to chance. A
// server and a browser draw the same picture, and the same data looks the same at every visit.

/** A plot's size in pixels. */
export interface PlotSize {
  width: number;
  height: number;
}

/** Less than anybody can see, and more than float noise. */
const HAIR = 1e-7;

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const positive = (value: unknown): value is number => isNumber(value) && value > 0;

const hasSize = ({ width, height }: PlotSize) => positive(width) && positive(height);

export interface SwarmOptions {
  /** The lane the dots stand in. */
  size: PlotSize;
  /**
   * One radius, or one for each value, where a missing one takes no room. Add half of the air you want
   * between two dots.
   */
  radius: number | readonly (number | null | undefined)[];
  /** "horizontal" when the value axis runs from side to side. Default "horizontal". */
  orientation?: "horizontal" | "vertical" | undefined;
}

export interface Swarm {
  /** The middle of each dot in percent of the lane, `null` for a missing value. */
  dots: (Point | null)[];
  /** What to multiply every radius by. Below 1 the lane had no room for full dots. */
  scale: number;
}

/** The smallest radius a dot shrinks to: 3 px across. */
const SMALLEST = 1.5;

interface Dot {
  /** Its place among the values that were given. */
  index: number;
  /** Where it stands along the value axis, in pixels. */
  along: number;
  radius: number;
}

/** How dots stand in a lane: `drawn` and `apart` multiply each radius, for the picture and for the distance kept. */
interface Lane {
  height: number;
  smallest: number;
  widest: number;
  drawn: number;
  apart: number;
}

/**
 * How far each dot lies from the middle line, or `null` when one has no room. Dots come in order of value,
 * and each takes the nearest free place.
 */
function pile(dots: readonly Dot[], { height, widest, drawn, apart }: Lane) {
  const offsets = new Float64Array(dots.length);
  /** Dots that still reach the next one, ordered by their distance from the middle line. */
  let near: number[] = [];
  const spans = new Float64Array(dots.length);
  for (let i = 0; i < dots.length; i++) {
    const { along, radius } = dots[i] as Dot;
    near = near.filter((j) => {
      const other = dots[j] as Dot;
      return along - other.along < (other.radius + widest) * apart;
    });
    let count = 0;
    for (const j of near) {
      const other = dots[j] as Dot;
      const reach = (radius + other.radius) * apart;
      const beside = along - other.along;
      // How far above or below the other dot this one has to be.
      spans[count++] = beside < reach ? Math.sqrt(reach * reach - beside * beside) : 0;
    }
    /** The first free place on one side: pushed out by every dot in the way until none is. */
    const free = (side: 1 | -1) => {
      let place = 0;
      let moved = true;
      while (moved) {
        moved = false;
        for (let k = 0; k < count; k++) {
          const at = side === 1 ? k : count - 1 - k;
          const other = offsets[near[at] as number] as number;
          const span = spans[at] as number;
          if (Math.abs(place - other) < span - HAIR) {
            place = other + side * span;
            moved = true;
          }
        }
      }
      return place;
    };
    const above = free(-1);
    const below = above === 0 ? 0 : free(1);
    const offset = below < -above - HAIR ? below : above;
    if (Math.abs(offset) + radius * drawn > height / 2 + HAIR) return null;
    offsets[i] = offset;
    let low = 0;
    let high = near.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if ((offsets[near[middle] as number] as number) < offset) low = middle + 1;
      else high = middle;
    }
    near.splice(low, 0, i);
  }
  return offsets;
}

/**
 * Whether there can be room at all. Of dots that stand within one radius along the axis, each is at least
 * √3 radii above or below the next. Quick, so that most scales need no try.
 */
function mayFit(dots: readonly Dot[], { height, smallest, widest, drawn, apart }: Lane) {
  if (2 * widest * drawn > height + HAIR) return false;
  const radius = smallest * apart;
  const most = (height - 2 * smallest * drawn) / (Math.sqrt(3) * radius) + 1 + HAIR;
  let start = 0;
  return dots.every((dot, i) => {
    while (dot.along - (dots[start] as Dot).along > radius) start++;
    return i - start + 1 <= most;
  });
}

/** Dots spread over the height of the lane in columns as wide as a dot, from the middle out. */
function columns(dots: readonly Dot[], { height, widest, drawn }: Lane) {
  const offsets = new Float64Array(dots.length);
  const diameter = 2 * widest * drawn;
  const room = Math.max(0, height - diameter);
  const columnOf = (i: number) => Math.floor((dots[i] as Dot).along / diameter);
  for (let start = 0; start < dots.length; ) {
    let end = start + 1;
    while (end < dots.length && columnOf(end) === columnOf(start)) end++;
    const count = end - start;
    const step = count > 1 ? Math.min(diameter, room / (count - 1)) : 0;
    for (let k = 0; k < count; k++) {
      const place = k % 2 === 1 ? -(k + 1) / 2 : k / 2;
      offsets[start + k] = (place + (count % 2 === 0 ? 0.5 : 0)) * step;
    }
    start = end;
  }
  return offsets;
}

/**
 * Places dots beside each other so that every value can be seen: each at its own place along the value
 * axis, and as near to the middle line as the others let it. `places` are the values on that axis in
 * percent. When the lane is too low, all dots shrink together until they fit, down to 3 px for the
 * smallest. If that isn't enough they overlap evenly, and never leave the lane. Along the axis a dot
 * stands at its value: pad the axis by a radius so that none is cut.
 *
 * Lanes that are compared should have dots of one size: take the smallest `scale` of all and call again
 * with the radius times that.
 */
export function swarm(
  places: readonly (number | null | undefined)[],
  { size, radius, orientation = "horizontal" }: SwarmOptions,
): Swarm {
  const upright = orientation === "vertical";
  const measured = hasSize(size);
  const length = measured ? (upright ? size.height : size.width) : 0;
  const height = measured ? (upright ? size.width : size.height) : 0;
  const dots: Dot[] = [];
  places.forEach((place, index) => {
    if (!isNumber(place)) return;
    const own = typeof radius === "number" ? radius : radius[index];
    dots.push({ index, along: (place / 100) * length, radius: positive(own) ? own : 0 });
  });
  dots.sort((a, b) => a.along - b.along || a.index - b.index);

  let widest = 0;
  let smallest = Number.POSITIVE_INFINITY;
  // One without a size has none to lose, and must not keep the others from shrinking.
  const sized = dots.filter((dot) => dot.radius > 0);
  for (const { radius } of sized) {
    widest = Math.max(widest, radius);
    smallest = Math.min(smallest, radius);
  }

  let scale = 1;
  let offsets: Float64Array | null = null;
  if (height > 0 && widest > 0) {
    const least = Math.min(1, SMALLEST / smallest);
    // Down in small steps until all fit. From the smallest size on only the distances shrink, so the dots
    // overlap. A crowd that needs more than that no longer has the shape of a swarm: it stands in columns.
    let apart = 1;
    while (!offsets && apart >= least / 2) {
      scale = Math.max(least, apart);
      const lane = { height, smallest, widest, drawn: scale, apart };
      if (mayFit(sized, lane)) offsets = pile(dots, lane);
      apart = apart > least ? Math.max(least, apart * 0.95) : apart * 0.95;
    }
    offsets ??= columns(dots, { height, smallest, widest, drawn: scale, apart });
  }

  const placed: (Point | null)[] = new Array(places.length).fill(null);
  dots.forEach(({ index }, i) => {
    const along = places[index] as number;
    const across = 50 + (offsets ? ((offsets[i] as number) / height) * 100 : 0);
    placed[index] = upright ? { x: across, y: along } : { x: along, y: across };
  });
  return { dots: placed, scale };
}

export type LabelSide = "end" | "start" | "above" | "below";

export interface LabelToPlace {
  /** The point it names, in percent of the plot. */
  x: number;
  y: number;
  /** The label's own size in pixels. */
  width: number;
  height: number;
  /** The radius of the point's mark in pixels. Default 4. */
  radius?: number | undefined;
  /** Labels with more weight choose first, then those that come first. Default 0. */
  weight?: number | undefined;
}

export interface PlaceLabelsOptions {
  size: PlotSize;
  /** Pixels between a mark and its label. Default 4. */
  gap?: number | undefined;
  /** Marks without a label, which no label may cover either. */
  avoid?: readonly { x: number; y: number; radius: number }[] | undefined;
}

export interface PlacedLabel {
  /** The label's upper left corner, in percent of the plot. */
  x: number;
  y: number;
  /** Where it stands beside its point. Plots aren't mirrored, so "end" is on the right in every language. */
  side: LabelSide;
}

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Boxes by the squares of the plot they lie in, so that each is compared with its neighbours only. */
function boxesIn({ width, height }: PlotSize) {
  const square = 48;
  const across = Math.ceil(width / square) + 1;
  const squares = new Map<number, Box[]>();
  const some = (box: Box, visit: (square: number) => boolean) => {
    const right = Math.floor(Math.min(width, box.right) / square);
    const bottom = Math.floor(Math.min(height, box.bottom) / square);
    for (let row = Math.floor(Math.max(0, box.top) / square); row <= bottom; row++) {
      for (let column = Math.floor(Math.max(0, box.left) / square); column <= right; column++) {
        if (visit(row * across + column)) return true;
      }
    }
    return false;
  };
  return {
    add(box: Box) {
      some(box, (key) => {
        const there = squares.get(key);
        if (there) there.push(box);
        else squares.set(key, [box]);
        return false;
      });
    },
    covers(box: Box) {
      return some(box, (key) =>
        (squares.get(key) ?? []).some(
          (other) =>
            other.left < box.right - HAIR &&
            other.right > box.left + HAIR &&
            other.top < box.bottom - HAIR &&
            other.bottom > box.top + HAIR,
        ),
      );
    },
  };
}

/**
 * Finds a side for each label where it covers no other label and no mark, and stays inside the plot: at
 * the end of its point, else at the start, above or below. A label without room is `null`. So is one
 * whose point lies outside the plot, as after a zoom.
 */
export function placeLabels(
  labels: readonly LabelToPlace[],
  { size, gap = 4, avoid = [] }: PlaceLabelsOptions,
): (PlacedLabel | null)[] {
  const placed: (PlacedLabel | null)[] = labels.map(() => null);
  if (!hasSize(size)) return placed;
  const { width: plotWidth, height: plotHeight } = size;
  const inside = ({ x, y }: Point) => x >= 0 && x <= 100 && y >= 0 && y <= 100;
  const radiusOf = (radius: number) => (positive(radius) ? radius : 0);

  const marks = boxesIn(size);
  const taken = boxesIn(size);
  for (const { x, y, radius = 4 } of [...labels, ...avoid]) {
    if (!inside({ x, y }) || radiusOf(radius) === 0) continue;
    const left = (x / 100) * plotWidth;
    const top = (y / 100) * plotHeight;
    marks.add({
      left: left - radius,
      top: top - radius,
      right: left + radius,
      bottom: top + radius,
    });
  }

  const weightOf = (i: number) => {
    const weight = labels[i]?.weight;
    return isNumber(weight) ? weight : 0;
  };
  const order = labels.map((_, i) => i).sort((a, b) => weightOf(b) - weightOf(a) || a - b);
  for (const i of order) {
    const { x, y, width, height, radius = 4 } = labels[i] as LabelToPlace;
    if (!inside({ x, y }) || !positive(width) || !positive(height)) continue;
    const pointX = (x / 100) * plotWidth;
    const pointY = (y / 100) * plotHeight;
    const away = radiusOf(radius) + radiusOf(gap);
    const sides: readonly [LabelSide, left: number, top: number][] = [
      ["end", pointX + away, pointY - height / 2],
      ["start", pointX - away - width, pointY - height / 2],
      ["above", pointX - width / 2, pointY - away - height],
      ["below", pointX - width / 2, pointY + away],
    ];
    for (const [side, left, top] of sides) {
      const box = { left, top, right: left + width, bottom: top + height };
      if (left < -HAIR || box.right > plotWidth + HAIR) continue;
      if (top < -HAIR || box.bottom > plotHeight + HAIR) continue;
      if (taken.covers(box) || marks.covers(box)) continue;
      taken.add(box);
      placed[i] = { x: (left / plotWidth) * 100, y: (top / plotHeight) * 100, side };
      break;
    }
  }
  return placed;
}

/**
 * Moves labels along one line until none covers the next, for names beside the ends of lines. `positions`
 * are their middles in pixels, in any order; the answer has the same order. `gap` is the least distance
 * between two middles, or the height of each label, of which two neighbours need half each.
 *
 * The labels keep their order and move as little as they can, all together (the least squares). Every
 * middle ends up between 0 and `max`. With more labels than room they stand closer than the gap, evenly.
 */
export function spreadLabels(
  positions: readonly number[],
  gap: number | readonly number[],
  max: number,
): number[] {
  const end = positive(max) ? max : 0;
  const wished = positions.map((position) =>
    Number.isNaN(position) ? 0 : Math.min(end, Math.max(0, position)),
  );
  const order = wished
    .map((_, i) => i)
    .sort((a, b) => (wished[a] as number) - (wished[b] as number) || a - b);
  const heightOf = (i: number) => {
    const height = typeof gap === "number" ? gap : gap[i];
    return positive(height) ? height : 0;
  };

  // Where each would stand if all touched, starting from 0.
  const stacked: number[] = [];
  order.forEach((i, k) => {
    const before = order[k - 1];
    stacked.push(
      before === undefined ? 0 : (stacked[k - 1] as number) + (heightOf(before) + heightOf(i)) / 2,
    );
  });
  const needed = stacked[stacked.length - 1] ?? 0;
  const squeeze = needed > end ? end / needed : 1;

  // Taken off its place in the stack, each label only has to be no less than the one before. Where it is
  // less, the two become one group at their mean, and a group may join the one before it in turn.
  const groups: { sum: number; count: number }[] = [];
  order.forEach((i, k) => {
    let group = { sum: (wished[i] as number) - (stacked[k] as number) * squeeze, count: 1 };
    let before = groups[groups.length - 1];
    while (before && before.sum / before.count > group.sum / group.count) {
      group = { sum: before.sum + group.sum, count: before.count + group.count };
      groups.pop();
      before = groups[groups.length - 1];
    }
    groups.push(group);
  });

  const spread = [...wished];
  const free = Math.max(0, end - needed * squeeze);
  let k = 0;
  for (const { sum, count } of groups) {
    const start = Math.min(free, Math.max(0, sum / count));
    for (const last = k + count; k < last; k++) {
      spread[order[k] as number] = Math.min(end, start + (stacked[k] as number) * squeeze);
    }
  }
  return spread;
}

export interface HexbinOptions {
  size: PlotSize;
  /** From a hexagon's middle to its corners, or half the side of a square, in pixels. */
  radius: number;
  /** Default "hexagon": a corner points up, so a cell is √3 radii wide and two high. */
  cell?: "hexagon" | "square" | undefined;
}

export interface HexbinCell {
  /** The cell's middle, in percent of the plot. At an edge it can lie up to one radius outside. */
  x: number;
  y: number;
  count: number;
  /** The rows of its points. */
  members: number[];
}

/**
 * Counts points into cells of one size that are regular on the screen, whatever the shape of the plot.
 * Points are in percent. Each belongs to the cell whose middle is nearest, on an edge to one of them only.
 * Empty cells are left out. The others come row by row from the top, each row from the left.
 */
export function hexbin(
  points: readonly { x: number | null | undefined; y: number | null | undefined }[],
  { size, radius, cell = "hexagon" }: HexbinOptions,
): HexbinCell[] {
  if (!hasSize(size) || !positive(radius)) return [];
  const hexagons = cell === "hexagon";
  const width = hexagons ? Math.sqrt(3) * radius : 2 * radius;
  const height = hexagons ? 1.5 * radius : 2 * radius;
  /** Every other row of hexagons starts half a cell further in. */
  const shift = (row: number) => (hexagons && row % 2 !== 0 ? 0.5 : 0);
  const rows = new Map<number, Map<number, number[]>>();

  points.forEach((point, index) => {
    if (!isNumber(point?.x) || !isNumber(point.y)) return;
    const x = ((point.x / 100) * size.width) / width;
    const y = ((point.y / 100) * size.height) / height;
    const upper = Math.floor(y);
    let row = hexagons ? upper : Math.round(y);
    let column = Math.round(x - shift(row));
    if (hexagons) {
      // The nearest middle is in the row above the point or in the one below.
      const distance = (r: number, c: number) =>
        ((x - c - shift(r)) * width) ** 2 + ((y - r) * height) ** 2;
      const lower = Math.round(x - shift(upper + 1));
      if (distance(upper + 1, lower) < distance(upper, column)) {
        row = upper + 1;
        column = lower;
      }
    }
    let cells = rows.get(row);
    if (!cells) {
      cells = new Map();
      rows.set(row, cells);
    }
    const members = cells.get(column);
    if (members) members.push(index);
    else cells.set(column, [index]);
  });

  const byNumber = <T>(entries: Map<number, T>) => [...entries].sort(([a], [b]) => a - b);
  return byNumber(rows).flatMap(([row, cells]) =>
    byNumber(cells).map(([column, members]) => ({
      x: (((column + shift(row)) * width) / size.width) * 100,
      y: ((row * height) / size.height) * 100,
      count: members.length,
      members,
    })),
  );
}
