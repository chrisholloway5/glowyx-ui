import type { HierarchyMark } from "./hierarchy-data.js";

/*
 * Each function here takes how the marks lie and gives the `step` of `useChartCursor`: from a mark and a key to the mark
 * that comes next. It answers with the same mark where the picture ends, so that a cursor never jumps to the other side
 * or to the next row, and with null for a key that means nothing here, which the slider then takes in its own way.
 */

/** From the place of a mark in the slider's order, and one of the slider's keys, to the place of the next one. */
export type MarkStep = (from: number, key: string) => number | null;

export interface MatrixStepOptions {
  rows: number;
  columns: number;
  /** Whether the matrix is drawn from right to left, as it is in a right-to-left page. Default false. */
  rtl?: boolean | undefined;
  /**
   * Where each mark lies, as `row * columns + column`, in the slider's order: for a matrix with places that have no cell,
   * such as a triangle or a month, or one that is read by columns. Default a mark in every place, row by row.
   */
  places?: readonly number[] | undefined;
  /** Whether a cell has something in it. With it, Page Up and Page Down go to the next one that has. */
  filled?: ((index: number) => boolean) | undefined;
}

/**
 * Steps in rows and columns. The arrows pass over places without a cell. Home and End go to the ends of the row, with Ctrl
 * to the first and the last cell, and the Page keys go up or down by a tenth of the rows.
 */
export function matrixStep({
  rows,
  columns,
  rtl = false,
  places,
  filled,
}: MatrixStepOptions): MarkStep {
  const count = places ? places.length : rows * columns;
  const at = places ? new Map(places.map((place, index) => [place, index])) : null;
  const markAt = (row: number, column: number): number | undefined => {
    const place = row * columns + column;
    return at ? at.get(place) : place;
  };

  return (from, key) => {
    const place = places ? places[from] : from;
    if (place === undefined || !(from >= 0 && from < count)) return null;
    const row = Math.floor(place / columns);
    const column = place % columns;

    /** The first mark from a place on, in steps of one row or one column. */
    const first = (y: number, x: number, down: number, along: number): number | undefined => {
      for (; y >= 0 && y < rows && x >= 0 && x < columns; y += down, x += along) {
        const mark = markAt(y, x);
        if (mark !== undefined) return mark;
      }
      return undefined;
    };

    switch (key) {
      case "ArrowUp":
        return first(row - 1, column, -1, 0) ?? from;
      case "ArrowDown":
        return first(row + 1, column, 1, 0) ?? from;
      case "ArrowLeft":
      case "ArrowRight": {
        const along = (key === "ArrowRight") === rtl ? -1 : 1;
        return first(row, column + along, 0, along) ?? from;
      }
      case "Home":
        return first(row, 0, 0, 1) ?? from;
      case "End":
        return first(row, columns - 1, 0, -1) ?? from;
      case "Control+Home":
        return 0;
      case "Control+End":
        return count - 1;
      case "PageUp":
      case "PageDown": {
        const down = key === "PageDown" ? 1 : -1;
        if (filled) {
          for (let next = from + down; next >= 0 && next < count; next += down) {
            if (filled(next)) return next;
          }
          return from;
        }
        const target = row + down * Math.max(1, Math.round(rows / 10));
        const held = Math.min(rows - 1, Math.max(0, target));
        // A place without a cell there: on to the next one that way, or else back to the last one before it.
        return first(held, column, down, 0) ?? first(held, column, -down, 0) ?? from;
      }
      default:
        return null;
    }
  };
}

/** A part of a ring. The marks of `partitionLayout` are such, once it is given a circle to divide. */
export interface RingMark {
  /** Which ring it is in, counted outwards from anywhere. */
  level: number;
  /** Where it begins, clockwise, in any unit. */
  start: number;
  end: number;
}

export interface RingStepOptions {
  /** Whether a ring goes all the way round, so that its first mark follows its last. Default true. */
  wrap?: boolean | undefined;
}

/**
 * Steps in a circle, for slices in rings and for parts stacked on spokes. Right goes round clockwise and Left back, in every
 * language, as a clock does. Up goes outwards, to the largest mark over this one, and Down inwards. Home and End go to the
 * ends of the ring, with Ctrl to the first and the last mark.
 */
export function ringStep(
  marks: readonly RingMark[],
  { wrap = true }: RingStepOptions = {},
): MarkStep {
  const rings = new Map<number, number[]>();
  marks.forEach(({ level }, index) => {
    const ring = rings.get(level);
    if (ring) ring.push(index);
    else rings.set(level, [index]);
  });
  for (const ring of rings.values()) {
    ring.sort((a, b) => (marks[a] as RingMark).start - (marks[b] as RingMark).start);
  }
  const levels = [...rings.keys()].sort((a, b) => a - b);

  return (from, key) => {
    const mark = marks[from];
    if (!mark) return null;
    const ring = rings.get(mark.level) as number[];

    if (key === "ArrowLeft" || key === "ArrowRight") {
      const next = ring.indexOf(from) + (key === "ArrowRight" ? 1 : -1);
      return ring[wrap ? (next + ring.length) % ring.length : next] ?? from;
    }
    if (key === "ArrowUp" || key === "ArrowDown") {
      const out = key === "ArrowUp" ? 1 : -1;
      // Neighbours share a border, and the noise of adding angles must not count as lying over each other.
      const least = (mark.end - mark.start) * 1e-6;
      // On to a ring further away where the nearest has nothing at this angle, such as a stack without its middle part.
      for (let i = levels.indexOf(mark.level) + out; i >= 0 && i < levels.length; i += out) {
        let best = from;
        let most = least;
        for (const index of rings.get(levels[i] as number) as number[]) {
          const { start, end } = marks[index] as RingMark;
          const shared = Math.min(end, mark.end) - Math.max(start, mark.start);
          // The first of several that are as large, but for that noise.
          if (shared > most * (1 + 1e-6)) {
            best = index;
            most = shared;
          }
        }
        if (best !== from) return best;
      }
      return from;
    }
    if (key === "Home") return ring[0] ?? from;
    if (key === "End") return ring[ring.length - 1] ?? from;
    if (key === "Control+Home") return 0;
    if (key === "Control+End") return marks.length - 1;
    return null;
  };
}

export interface TreeStepOptions {
  /** Which way the children lie from their parent. "right" is to the left where `rtl` is given. Default "down". */
  direction?: "down" | "up" | "right" | undefined;
  /** Whether the tree is drawn from right to left. Default false. */
  rtl?: boolean | undefined;
}

/**
 * Steps in a tree that a layout has drawn: its marks, with parents before their children. One arrow goes in, to the first
 * child, and the one against it out, to the parent. The other two go along the level, from one branch into the next. Home
 * and End go to the first and the last child of the same parent, with Ctrl to the first and the last mark.
 *
 * Backspace isn't answered: a chart whose branches open goes up a level with it.
 */
export function treeStep<T>(
  marks: readonly HierarchyMark<T>[],
  { direction = "down", rtl = false }: TreeStepOptions = {},
): MarkStep {
  const [start, end] = rtl ? ["ArrowRight", "ArrowLeft"] : ["ArrowLeft", "ArrowRight"];
  const [inwards, outwards, before, after] = {
    down: ["ArrowDown", "ArrowUp", start, end],
    up: ["ArrowUp", "ArrowDown", start, end],
    right: [end, start, "ArrowUp", "ArrowDown"],
  }[direction];

  return (from, key) => {
    const mark = marks[from];
    if (!mark) return null;
    /** The nearest mark that way with such a level, or the same one. */
    const next = (way: 1 | -1, fits: (other: HierarchyMark<T>) => boolean): number => {
      for (let i = from + way; i >= 0 && i < marks.length; i += way) {
        if (fits(marks[i] as HierarchyMark<T>)) return i;
      }
      return from;
    };

    switch (key) {
      case inwards: {
        // What is inside a mark comes right after it, and so does the next branch where a mark has nothing inside.
        for (let above = marks[from + 1]?.parent; above; above = above.parent) {
          if (above === mark.node) return from + 1;
        }
        return from;
      }
      case outwards: {
        // By the tree and not by the level alone: a chart may leave out the marks of some parents.
        for (let above = mark.parent; above; above = above.parent) {
          const index = next(-1, ({ node }) => node === above);
          if (index !== from) return index;
        }
        return from;
      }
      case before:
        return next(-1, ({ level }) => level === mark.level);
      case after:
        return next(1, ({ level }) => level === mark.level);
      case "Home":
        return marks.findIndex(({ parent }) => parent === mark.parent);
      case "End": {
        let last = from;
        for (let i = from + 1; i < marks.length; i++) {
          if ((marks[i] as HierarchyMark<T>).parent === mark.parent) last = i;
        }
        return last;
      }
      case "Control+Home":
        return 0;
      case "Control+End":
        return marks.length - 1;
      default:
        return null;
    }
  };
}

export interface MapStepOptions {
  /** How many times as wide as high the map is, where the points are in percent of it. Default 1. */
  aspect?: number | undefined;
}

type Way = "ArrowUp" | "ArrowRight" | "ArrowDown" | "ArrowLeft";
const WAYS: readonly string[] = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"] satisfies Way[];

/** Up to this many places the straightest way is tried: it has to be proved for each map, by all pairs of its places. */
const MOST_PROVED = 600;

/**
 * Steps between places that lie anywhere, for maps and tiles. An arrow looks in the quarter circle that it points into and
 * takes the place that is near and straight ahead. From every place the arrows lead to every other. West stays left in every
 * language. The other keys are the slider's, in the order of the marks. `null` is a mark without a place.
 */
export function mapStep(
  points: readonly ({ x: number; y: number } | null)[],
  { aspect = 1 }: MapStepOptions = {},
): MarkStep {
  let largest = 0;
  for (const point of points) {
    if (point) largest = Math.max(largest, Math.abs(point.x * aspect), Math.abs(point.y));
  }
  // Moved apart by nothing that shows, so that two cities in one place are two, and none lies right on the line between
  // two quarters, where it would belong to both keys or to neither.
  const nudge = (largest || 1) * 1e-9;
  const places = points.map((point, i) =>
    point && Number.isFinite(point.x) && Number.isFinite(point.y)
      ? { x: point.x * aspect + i * nudge, y: point.y + i * nudge * 0.37 }
      : null,
  );

  /**
   * The best place in the quarter that a key points into. `aside` is what a unit to the side costs beside one ahead. At 1,
   * whoever keeps pressing the arrow towards a place gets there: no step leads further away from it.
   */
  const look = (from: number, key: string, aside: number): number => {
    const here = places[from];
    if (!here) return from;
    const upright = key === "ArrowUp" || key === "ArrowDown";
    const sign = key === "ArrowUp" || key === "ArrowLeft" ? -1 : 1;
    let best = from;
    let least = Number.POSITIVE_INFINITY;
    for (let i = 0; i < places.length; i++) {
      const place = places[i];
      if (!place || i === from) continue;
      const ahead = (upright ? place.y - here.y : place.x - here.x) * sign;
      const beside = Math.abs(upright ? place.x - here.x : place.y - here.y);
      if (beside > ahead) continue;
      const cost = ahead + beside * aside;
      if (cost < least) {
        best = i;
        least = cost;
      }
    }
    return best;
  };

  /** Whether every place can be reached from every other when a step to the side costs so much. */
  const reachesAll = (aside: number): boolean => {
    const known = places.flatMap((place, i) => (place ? [i] : []));
    const [first] = known;
    if (first === undefined) return true;
    const ahead = places.map((): number[] => []);
    const back = places.map((): number[] => []);
    for (const from of known) {
      for (const way of WAYS) {
        const to = look(from, way, aside);
        ahead[from]?.push(to);
        back[to]?.push(from);
      }
    }
    // From the first one to all, and from all to the first one.
    return [ahead, back].every((links) => {
      const met = new Set([first]);
      for (const at of met) for (const next of links[at] ?? []) met.add(next);
      return met.size === known.length;
    });
  };

  /** Worked out at the first key: most maps are never walked by one. */
  let cost: number | undefined;
  return (from, key) => {
    if (!WAYS.includes(key) || !places[from]) return null;
    cost ??= places.length <= MOST_PROVED && reachesAll(2) ? 2 : 1;
    return look(from, key, cost);
  };
}
