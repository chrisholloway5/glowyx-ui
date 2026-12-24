// The sums of Bump Chart: who stands where, on which line, and how thick a ribbon is. No state, no DOM.

type Lines<T> = readonly (readonly (T | null)[])[];

/**
 * The place of each value among those of its row, 1 for the first. Equal values share a place, and the next one is
 * skipped: 1, 2, 2, 4. `values` has one list for each series, as `places` then has.
 */
export function placesOf(values: Lines<number>, order: "highest" | "lowest"): (number | null)[][] {
  const places = values.map((line) => line.map((): number | null => null));
  const rows = Math.max(0, ...values.map((line) => line.length));
  for (let row = 0; row < rows; row++) {
    const known = values
      .flatMap((line, s) => {
        const value = line[row] ?? null;
        return value === null ? [] : [{ s, value }];
      })
      .sort((a, b) => (order === "highest" ? b.value - a.value : a.value - b.value));
    let place = 0;
    known.forEach(({ s, value }, i) => {
      if (i === 0 || value !== known[i - 1]?.value) place = i + 1;
      (places[s] as (number | null)[])[row] = place;
    });
  }
  return places;
}

/**
 * The line that each series is drawn on. It is its place, but for those that share one: they take the lines that the
 * tie leaves free, so that both dots can be read, and the one that was above stays above. What stands lower than `top`
 * has none. `order` are the rows as they follow each other, and `count` is how many lines there are.
 */
export function linesOf(
  places: Lines<number>,
  order: readonly number[],
  top: number,
): { lines: (number | null)[][]; count: number } {
  const lines = places.map((list) => list.map((): number | null => null));
  let before = new Map<number, number>();
  let count = 0;
  for (const row of order) {
    const now = new Map<number, number>();
    const lineBefore = (s: number) => before.get(s) ?? Number.MAX_VALUE;
    let last = 0;
    places
      .flatMap((list, s) => {
        const place = list[row] ?? null;
        return place === null || place > top ? [] : [{ s, place }];
      })
      .sort((a, b) => a.place - b.place || lineBefore(a.s) - lineBefore(b.s) || a.s - b.s)
      .forEach(({ s, place }) => {
        last = Math.max(place, last + 1);
        now.set(s, last);
        (lines[s] as (number | null)[])[row] = last;
        count = Math.max(count, last);
      });
    before = now;
  }
  return { lines, count: Math.ceil(count) };
}

/** The upper and the lower edge of a ribbon, in percent from the top. */
export interface Ribbon {
  top: number;
  bottom: number;
}

/**
 * Ribbons as thick as their values, those of a row below each other from the top in the order of `lines`. All rows have
 * the same scale: the fullest one fills the plot. None is thinner than `least` percent, and `gap` percent lie between two.
 */
export function ribbonsOf(
  values: Lines<number>,
  lines: Lines<number>,
  { least, gap }: { least: number; gap: number },
): (Ribbon | null)[][] {
  const ribbons = lines.map((list) => list.map((): Ribbon | null => null));
  const count = Math.max(0, ...lines.map((list) => list.length));
  const largest = Math.max(0, ...values.flatMap((line) => line.map((value) => value ?? 0)));
  const weight = (s: number, row: number) =>
    largest > 0 ? Math.max(0, values[s]?.[row] ?? 0) / largest : 0;
  const rows = Array.from({ length: count }, (_, row) =>
    lines
      .flatMap((list, s) => {
        const line = list[row] ?? null;
        return line === null ? [] : [{ s, line, weight: weight(s, row) }];
      })
      .sort((a, b) => a.line - b.line),
  );
  const most = Math.max(0, ...rows.map((row) => row.length));
  if (most === 0) return ribbons;
  // Many ribbons still get most of the plot.
  const between = most > 1 ? Math.min(gap, 30 / (most - 1)) : 0;
  const thinnest = Math.min(least, (100 - between * (most - 1)) / most);

  // Percent for a weight of 1, as the fullest row allows it. What is too thin takes its share first.
  let scale = Number.POSITIVE_INFINITY;
  for (const row of rows) {
    let thick = row;
    for (;;) {
      const room = 100 - between * (row.length - 1) - thinnest * (row.length - thick.length);
      const sum = thick.reduce((all, item) => all + item.weight, 0);
      if (!(sum > 0)) break;
      const own = room / sum;
      const rest = thick.filter((item) => item.weight * own >= thinnest);
      if (rest.length === thick.length) {
        scale = Math.min(scale, own);
        break;
      }
      thick = rest;
    }
  }
  rows.forEach((row, r) => {
    let at = 0;
    for (const { s, weight: own } of row) {
      const thickness = own > 0 ? Math.max(thinnest, own * scale) : thinnest;
      (ribbons[s] as (Ribbon | null)[])[r] = { top: at, bottom: at + thickness };
      at += thickness + between;
    }
  });
  return ribbons;
}
