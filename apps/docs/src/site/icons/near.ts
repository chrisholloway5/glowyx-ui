import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { START } from "./art.ts";

/** The icons of a list from one up to another, by their places in it. */
export type Range = readonly [from: number, to: number];

/** Icons are near as far beyond the window as this, so that scrolling finds them there. */
const BEYOND = 800;
/** Rows come and go by this many, so that a little scrolling changes nothing. */
const ROWS = 4;

const between = (value: number, least: number, most: number) =>
  Math.min(Math.max(value, least), most);

/** Which icons of a list are near the window. `top`: how far below the window's top its first row begins. */
export function rangeOf({
  count,
  columns,
  row,
  top,
  height,
}: {
  count: number;
  columns: number;
  /** Pixels, as `top` and the window's `height`. */
  row: number;
  top: number;
  height: number;
}): Range {
  const rows = Math.ceil(count / columns);
  const step = row * ROWS;
  const first = between(Math.floor((-BEYOND - top) / step) * ROWS, 0, rows);
  const last = between(Math.ceil((height + BEYOND - top) / step) * ROWS, 0, rows);
  return first < last ? [first * columns, Math.min(last * columns, count)] : [0, 0];
}

/** How many icons a list has in a row. */
export const columnsOf = (list: Element) =>
  Math.max(1, getComputedStyle(list).gridTemplateColumns.split(" ").length);

interface Near {
  /** The numbers of icons that these ranges are of. */
  counts: string;
  /** 0 until the page has been measured. */
  columns: number;
  ranges: readonly Range[];
}

/** What is near before anybody has looked: the first icons, which the HTML has. */
function startOf(counts: readonly number[], columns: number): Near {
  let left = START;
  const ranges = counts.map((count): Range => {
    const some = Math.min(count, left);
    left -= some;
    return [0, some];
  });
  return { counts: counts.join(), columns, ranges };
}

/**
 * Which icons of each `<ul>` in `root` are near the window, and how many stand in a row. The lists
 * must be as high as all of their icons, whether these are drawn or not.
 */
export function useNear(
  root: RefObject<HTMLElement | null>,
  counts: readonly number[],
): Pick<Near, "columns" | "ranges"> {
  const [near, setNear] = useState<Near>(() => startOf(counts, 0));
  const current = near.counts === counts.join() ? near : startOf(counts, near.columns);
  const latest = useRef(current);
  latest.current = current;

  const look = useRef((): Near | undefined => {
    const lists = [...(root.current?.querySelectorAll(":scope > * > ul") ?? [])];
    const [one] = lists;
    if (!one) return;
    const columns = columnsOf(one);
    const row = Number.parseFloat(getComputedStyle(one).gridAutoRows);
    const { counts, ranges } = latest.current;
    const numbers = counts.split(",").map(Number);
    if (lists.length !== numbers.length || !(row > 0)) return;
    const height = innerHeight;
    const now = lists.map((list, at) => {
      const { top } = list.getBoundingClientRect();
      return rangeOf({ count: numbers[at] as number, columns, row, top, height });
    });
    const same =
      columns === latest.current.columns &&
      now.every(([from, to], at) => from === ranges[at]?.[0] && to === ranges[at]?.[1]);
    return same ? undefined : { counts, columns, ranges: now };
  });

  // The first look gives the columns, and with them the height of each list. Then every list is where
  // it belongs, and the next look finds what is near.
  useLayoutEffect(() => {
    const next = look.current();
    if (next) setNear(next);
  });

  useEffect(() => {
    const again = () => {
      const next = look.current();
      // At once: a later frame would show empty places.
      if (next) flushSync(() => setNear(next));
    };
    const observer = new ResizeObserver(again);
    if (root.current) observer.observe(root.current);
    addEventListener("scroll", again, { passive: true });
    addEventListener("resize", again);
    return () => {
      observer.disconnect();
      removeEventListener("scroll", again);
      removeEventListener("resize", again);
    };
  }, [root]);

  return current;
}
