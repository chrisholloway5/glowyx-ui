/** The sums of Missing Data Chart: which values of a table aren't there, and which gaps come together. */

export interface MissingColumn<T = unknown> {
  id: string;
  /** Default the row's field of the column's id. */
  value?: ((row: T) => unknown) | undefined;
}

export interface MissingData {
  /** How many rows there are. */
  total: number;
  /** The holes of each column, in the order given. */
  columns: { id: string; missing: number }[];
  /** For each two columns: in how many rows both are missing. The most first; none that never are. */
  together: { ids: string[]; count: number }[];
  /** For each column, whether it is missing in each row: bit `row % 32` of word `row / 32`. */
  holes: Uint32Array[];
}

/** What a value is sorted by: a day or a time by when it is, and not by the name of its weekday. */
const sortable = (value: unknown) => (value instanceof Date ? value.getTime() : value);

/** Not there: null, undefined, "", and a number or a date that is none. 0 and false are there. */
export const isMissingValue = (value: unknown): boolean =>
  value === null || value === undefined || value === "" || Number.isNaN(sortable(value));

/** How many bits of a word are set. */
function bits(word: number): number {
  let n = word - ((word >>> 1) & 0x55555555);
  n = (n & 0x33333333) + ((n >>> 2) & 0x33333333);
  return (((n + (n >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

export function missingData<T>(
  rows: readonly T[],
  columns: readonly MissingColumn<T>[],
  isMissing: (value: unknown) => boolean = isMissingValue,
): MissingData {
  const words = Math.ceil(rows.length / 32);
  const holes = columns.map(() => new Uint32Array(words));
  const missing = columns.map(() => 0);
  // A row at a time: each is fetched from memory once, however many columns there are.
  for (let row = 0; row < rows.length; row++) {
    const one = rows[row] as T;
    for (let c = 0; c < columns.length; c++) {
      const { id, value } = columns[c] as MissingColumn<T>;
      if (!isMissing(value ? value(one) : (one as Record<string, unknown>)[id])) continue;
      const list = holes[c] as Uint32Array;
      list[row >>> 5] = (list[row >>> 5] as number) | (1 << (row & 31));
      missing[c] = (missing[c] as number) + 1;
    }
  }
  const together: MissingData["together"] = [];
  for (let a = 0; a < columns.length; a++) {
    for (let b = a + 1; b < columns.length; b++) {
      if (!missing[a] || !missing[b]) continue;
      let count = 0;
      const [first, second] = [holes[a] as Uint32Array, holes[b] as Uint32Array];
      for (let word = 0; word < words; word++) {
        count += bits((first[word] as number) & (second[word] as number));
      }
      if (count)
        together.push({
          ids: [(columns[a] as MissingColumn<T>).id, (columns[b] as MissingColumn<T>).id],
          count,
        });
    }
  }
  together.sort((a, b) => b.count - a.count);
  return {
    total: rows.length,
    columns: columns.map(({ id }, c) => ({ id, missing: missing[c] as number })),
    together,
    holes,
  };
}

export const isHole = (holes: Uint32Array, row: number) =>
  ((holes[row >>> 5] as number) & (1 << (row & 31))) !== 0;

/**
 * The strips of the drawing: at most `most`, each of rows that follow one another in `order`, and for each column
 * how much of each strip is missing, from 0 to 1.
 */
export function missingStrips(
  holes: readonly Uint32Array[],
  order: Uint32Array,
  most: number,
): number[][] {
  const count = Math.min(most, order.length);
  return holes.map((column) =>
    Array.from({ length: count }, (_, strip) => {
      const from = Math.floor((strip * order.length) / count);
      const to = Math.floor(((strip + 1) * order.length) / count);
      let gone = 0;
      for (let i = from; i < to; i++) if (isHole(column, order[i] as number)) gone++;
      return gone / (to - from);
    }),
  );
}

/**
 * The rows in the order they are drawn: as they are, by a column's value with those that are missing last, or those with
 * the same holes together.
 */
export function missingOrder<T>(
  rows: readonly T[],
  { holes }: MissingData,
  by: { value: (row: T) => unknown } | "pattern" | undefined,
  isMissing: (value: unknown) => boolean = isMissingValue,
): Uint32Array {
  const order = Uint32Array.from({ length: rows.length }, (_, row) => row);
  if (!by) return order;
  if (by === "pattern") {
    const keys = Array.from(order, (row) =>
      holes.map((column) => (isHole(column, row) ? "1" : "0")).join(""),
    );
    const many = new Map<string, number>();
    for (const key of keys) many.set(key, (many.get(key) ?? 0) + 1);
    // Those with holes first, the most common pattern on top.
    const rank = (key: string) => (key.includes("1") ? (many.get(key) as number) : -1);
    return order.sort((a, b) => {
      const [x, y] = [keys[a] as string, keys[b] as string];
      return rank(y) - rank(x) || (x < y ? 1 : x > y ? -1 : a - b);
    });
  }
  const values = rows.map(by.value);
  const gone = values.map((value) => Number(isMissing(value)));
  const keys = values.map(sortable);
  // One for all of them: made anew for each two, it took 20 s for 100,000 names.
  const { compare } = new Intl.Collator("en", { numeric: true });
  return order.sort((a, b) => {
    const apart = (gone[a] as number) - (gone[b] as number);
    // What is missing stands last, where it can't be told where it belongs.
    if (apart || gone[a]) return apart || a - b;
    const [x, y] = [keys[a], keys[b]];
    if (typeof x === "number" && typeof y === "number") return x - y || a - b;
    return compare(String(x), String(y)) || a - b;
  });
}
