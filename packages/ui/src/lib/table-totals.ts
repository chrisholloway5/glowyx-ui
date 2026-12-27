import { compareValues, type TableTextOptions } from "./table-model.js";

/*
 * Sums over rows. Kept free of "use client", so that a server or a worker can do them.
 */

/** The ways to make one number of many. */
export type AggregateName = "sum" | "average" | "min" | "max" | "count" | "distinct" | "median";

export interface AggregateResult {
  /** `null` when there is nothing to work it out from. Only `count` and `distinct` are 0 then. */
  value: number | null;
  /**
   * How many values were left out: for `count` and `distinct` the empty ones, for the others all that
   * are no numbers. A number in a text, "12.50", is a text.
   */
  skipped: number;
}

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

/** Nothing, as in the table: a blank text, NaN and an invalid date too. */
const isEmpty = (value: unknown): boolean =>
  value === null ||
  value === undefined ||
  (typeof value === "string" && !value.trim()) ||
  (typeof value === "number" && Number.isNaN(value)) ||
  (value instanceof Date && Number.isNaN(value.getTime()));

/** How many decimals a number is written with. */
function decimalsOf(number: number): number {
  if (Number.isInteger(number)) return 0;
  const [digits = "", power = "0"] = String(number).split("e");
  return Math.max(0, (digits.split(".")[1]?.length ?? 0) - Number(power));
}

/**
 * Adds numbers up, and carries along what each step rounds away. The sum of decimals has no more
 * decimals than they have, so 0.1 and 0.2 make 0.3.
 */
function add(numbers: readonly number[]): number {
  let sum = 0;
  let lost = 0;
  let decimals = 0;
  for (const number of numbers) {
    const next = sum + number;
    lost += Math.abs(sum) >= Math.abs(number) ? sum - next + number : number - next + sum;
    sum = next;
    decimals = Math.max(decimals, decimalsOf(number));
  }
  const exact = sum + lost;
  // Past the largest number there is, what was lost is no number any more.
  if (!Number.isFinite(exact)) return sum;
  // Plus 0, or a tiny rest below nothing would be written "-0".
  return decimals > 100 ? exact : Number(exact.toFixed(decimals)) + 0;
}

/** A share of a sum, without the last digit that a division leaves: 0.3 / 3 is 0.1. */
const divide = (sum: number, by: number) => Number((sum / by).toPrecision(15));

/** Makes a function that is given the numbers alone, and never none. */
const ofNumbers =
  (work: (numbers: number[]) => number) =>
  (values: readonly unknown[]): AggregateResult => {
    const numbers = values.filter(isNumber);
    return {
      value: numbers.length > 0 ? work(numbers) : null,
      skipped: values.length - numbers.length,
    };
  };

/** Makes a function that counts what is there. */
const ofValues =
  (work: (there: unknown[]) => number) =>
  (values: readonly unknown[]): AggregateResult => {
    const there = values.filter((value) => !isEmpty(value));
    return { value: work(there), skipped: values.length - there.length };
  };

/** Each way to make one number of many values, and how many of those had to be left out. */
export const aggregates: Readonly<
  Record<AggregateName, (values: readonly unknown[]) => AggregateResult>
> = {
  sum: ofNumbers(add),
  average: ofNumbers((numbers) => divide(add(numbers), numbers.length)),
  // Not Math.min(...numbers): a hundred thousand arguments are too many.
  min: ofNumbers((numbers) => numbers.reduce((a, b) => Math.min(a, b))),
  max: ofNumbers((numbers) => numbers.reduce((a, b) => Math.max(a, b))),
  count: ofValues((there) => there.length),
  // Two dates of the same moment are one.
  distinct: ofValues(
    (there) =>
      new Set(there.map((value) => (value instanceof Date ? `date ${value.getTime()}` : value)))
        .size,
  ),
  median: ofNumbers((numbers) => {
    const sorted = numbers.sort((a, b) => a - b);
    const middle = sorted.length >> 1;
    const upper = sorted[middle] as number;
    return sorted.length % 2 ? upper : divide(add([sorted[middle - 1] as number, upper]), 2);
  }),
};

// ---- Down and across.

/** What rows are gathered by. `null` is a row with nothing there. */
export type PivotKey = string | number | Date | null;

/** Something in the rows to gather them by, or to work out. */
export interface PivotField<Row> {
  id: string;
  label: string;
  /** What it reads from a row. For quarters or months, give that and not the day. */
  value: (row: Row) => PivotKey | undefined;
  /** `"group"` is something to gather by, `"number"` something to add up. */
  kind: "group" | "number";
  /** How a heading or a number is written. Default for a day: "Mar 14, 2026". */
  format?: ((value: string | number | Date) => string) | undefined;
  /** Puts the headings in an order of their own, such as low, medium, high. Nothing is always last. */
  compare?: ((a: string | number | Date, b: string | number | Date) => number) | undefined;
}

/** Which fields stand where. One that no longer exists is left out, and so is a second place for one. */
export interface PivotValue {
  /** The ids of the fields whose headings stand below each other, the outer one first. */
  down: readonly string[];
  /** The ids of the fields whose headings stand side by side, the outer one first. */
  across: readonly string[];
  measures: readonly { field: string; total: AggregateName }[];
}

export interface PivotOptions extends TableTextOptions {
  /** The heading of the rows with nothing in a field. Default `"None"`. */
  noValueLabel?: string | undefined;
}

export interface PivotHeading {
  value: PivotKey;
  /** The value as people read it. */
  text: string;
}

export interface PivotColumn {
  /** No other column has it. */
  key: string;
  /** Its headings, the outer one first: one for each field across. */
  path: readonly PivotHeading[];
}

export interface PivotCell extends AggregateResult {
  /** How many rows are behind it. A pair that doesn't occur has 0, and `null` for its value. */
  count: number;
}

export interface PivotRow {
  /** No other row has it. */
  key: string;
  /** Its headings, the outer one first. Fewer than there are fields down: the sum of a group. */
  path: readonly PivotHeading[];
  /** For each column, a cell for each measure. */
  cells: readonly (readonly PivotCell[])[];
  /** The whole row: a cell for each measure, worked out from the rows and not from the cells. */
  total: readonly PivotCell[];
}

/** A pivot table that is worked out. It holds data only, so a server can send it. */
export interface PivotResult {
  down: readonly { field: string; label: string }[];
  across: readonly { field: string; label: string }[];
  measures: readonly { field: string; label: string; total: AggregateName }[];
  /** None without a field across. The numbers are in each row's `total` then. */
  columns: readonly PivotColumn[];
  /** The sum of a group stands before what is in it. */
  rows: readonly PivotRow[];
  /** What stands below all rows. */
  totals: PivotRow;
}

/** What was read for one cell: how many rows, and for each measure their values. */
interface Pile {
  count: number;
  values: unknown[][];
}

/** One heading, and what is below it. */
interface Branch {
  key: string;
  value: PivotKey;
  inside: Map<string, Branch>;
  /** By the key of the column. */
  piles: Map<string, Pile>;
  all: Pile;
}

const keyOf = (value: PivotKey) => {
  if (value === null) return "none";
  // The number 1 and the text "1" are two headings.
  return value instanceof Date ? `date:${value.getTime()}` : `${typeof value}:${value}`;
};

const plain = (name: string) => name.trim().toLowerCase().replace(/\.$/, "");

/** The names of the months, and of the days from Monday on, whole and short. */
function calendars(locale: Intl.LocalesArgument = "en"): { whole: string; short: string }[][] {
  return [
    { part: "month" as const, dates: Array.from({ length: 12 }, (_, i) => Date.UTC(2024, i, 1)) },
    // A Monday.
    {
      part: "weekday" as const,
      dates: Array.from({ length: 7 }, (_, i) => Date.UTC(2024, 0, i + 1)),
    },
  ].map(({ part, dates }) => {
    const [whole, short] = (["long", "short"] as const).map(
      (style) => new Intl.DateTimeFormat(locale, { [part]: style, timeZone: "UTC" }),
    );
    return dates.map((date) => ({
      whole: plain(whole?.format(date) ?? ""),
      short: plain(short?.format(date) ?? ""),
    }));
  });
}

/** Where each of the names stands in the calendar, if all of them are months or all are days. */
function calendarOrder(names: readonly string[], locale: Intl.LocalesArgument) {
  if (names.length === 0) return undefined;
  for (const calendar of calendars(locale)) {
    const places = new Map<PivotKey, number>();
    for (const name of names) {
      const wanted = plain(name);
      const place = calendar.findIndex(({ whole, short }) => whole === wanted || short === wanted);
      // "Sept", which some write and others don't.
      const started =
        wanted.length < 3 ? [] : calendar.filter(({ whole }) => whole.startsWith(wanted));
      if (place >= 0) places.set(name, place);
      else if (started[0] && started.length === 1) places.set(name, calendar.indexOf(started[0]));
    }
    if (places.size === names.length) return places;
  }
  return undefined;
}

/**
 * Gathers rows by the fields down and across, and works out the measures for each pair, each row, each
 * group and the whole. It reads every row once and changes none.
 */
export function pivotRows<Row>(
  rows: readonly Row[],
  fields: readonly PivotField<Row>[],
  value: PivotValue,
  { locale, timeZone, noValueLabel = "None" }: PivotOptions = {},
): PivotResult {
  const find = (id: string) => fields.filter((field) => field.id === id).slice(0, 1);
  const down = [...new Set(value.down)].flatMap(find);
  const across = [...new Set(value.across)].flatMap(find).filter((field) => !down.includes(field));
  const measures = value.measures.flatMap(({ field: id, total }) =>
    find(id).map((field) => ({ field, total })),
  );

  const pile = (): Pile => ({ count: 0, values: measures.map(() => []) });
  const branch = (key: string, value: PivotKey): Branch => ({
    key,
    value,
    inside: new Map(),
    piles: new Map(),
    all: pile(),
  });
  /** Each heading of a field that occurs, once. */
  const seen = new Map<PivotField<Row>, Map<string, PivotKey>>();

  /** The way from the outermost heading to the row's own, with new ones where nobody was before. */
  const walk = (root: Branch, by: readonly PivotField<Row>[], row: Row): Branch[] => {
    const way = [root];
    let at = root;
    for (const field of by) {
      const read = field.value(row) ?? null;
      const value = isEmpty(read) ? null : read;
      const own = keyOf(value);
      let next = at.inside.get(own);
      if (!next) {
        // As JSON, or "a/b" and "c" would be the same as "a" and "b/c".
        next = branch(JSON.stringify([...(at.key ? JSON.parse(at.key) : []), own]), value);
        at.inside.set(own, next);
        const headings = seen.get(field) ?? new Map<string, PivotKey>();
        seen.set(field, headings.set(own, value));
      }
      way.push(next);
      at = next;
    }
    return way;
  };

  const side = branch("", null);
  const top = branch("", null);
  for (const row of rows) {
    const column = walk(top, across, row).at(-1)?.key ?? "";
    const numbers = measures.map(({ field }) => field.value(row));
    const put = (into: Pile) => {
      into.count += 1;
      for (const [i, values] of into.values.entries()) values.push(numbers[i]);
    };
    for (const heading of walk(side, down, row)) {
      put(heading.all);
      if (across.length === 0) continue;
      let cell = heading.piles.get(column);
      if (!cell) {
        cell = pile();
        heading.piles.set(column, cell);
      }
      put(cell);
    }
  }

  // Each value is written and put in order once, however many groups it is in.
  const days = new Intl.DateTimeFormat(locale ?? "en", { dateStyle: "medium", timeZone });
  const orderOf = (field: PivotField<Row>) => {
    const values = [...(seen.get(field)?.values() ?? [])];
    const names = values.filter((value) => typeof value === "string");
    const places = field.compare ? undefined : calendarOrder(names, locale);
    return (a: PivotKey, b: PivotKey) => {
      if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1;
      if (field.compare) return field.compare(a, b);
      const [one, other] = [places?.get(a), places?.get(b)];
      if (one !== undefined && other !== undefined) return one - other;
      return compareValues(a, b, { locale });
    };
  };
  const headingOf = (field: PivotField<Row>, value: PivotKey): PivotHeading => {
    if (value === null) return { value, text: noValueLabel };
    const text = field.format?.(value) ?? (value instanceof Date ? days.format(value) : `${value}`);
    return { value, text };
  };

  type Placed = { at: Branch; path: PivotHeading[] };
  /** All headings below one, in order, each before what is in it. */
  const spread = (root: Branch, by: readonly PivotField<Row>[]): Placed[] => {
    const orders = by.map(orderOf);
    const below = ({ at, path }: Placed): Placed[] => {
      const field = by[path.length];
      const order = orders[path.length];
      if (!field || !order) return [];
      return [...at.inside.values()]
        .sort((a, b) => order(a.value, b.value))
        .flatMap((inner) => {
          const placed = { at: inner, path: [...path, headingOf(field, inner.value)] };
          return [placed, ...below(placed)];
        });
    };
    return below({ at: root, path: [] });
  };

  const columns = spread(top, across)
    .filter(({ path }) => path.length === across.length)
    .map(({ at, path }): PivotColumn => ({ key: at.key, path }));
  const work = (from: Pile | undefined): PivotCell[] =>
    measures.map(({ total }, i) =>
      from
        ? { ...aggregates[total](from.values[i] ?? []), count: from.count }
        : { value: null, skipped: 0, count: 0 },
    );
  const rowOf = ({ at, path }: Placed): PivotRow => ({
    key: at.key,
    path,
    cells: columns.map(({ key }) => work(at.piles.get(key))),
    total: work(at.all),
  });
  const named = ({ id, label }: PivotField<Row>) => ({ field: id, label });
  return {
    down: down.map(named),
    across: across.map(named),
    measures: measures.map(({ field, total }) => ({ ...named(field), total })),
    columns,
    rows: spread(side, down).map(rowOf),
    totals: rowOf({ at: side, path: [] }),
  };
}
