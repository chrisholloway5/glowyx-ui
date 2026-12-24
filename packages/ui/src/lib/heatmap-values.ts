import { type ColorScale, type ColorScaleOptions, colorSteps } from "./chart-color-scale.js";
import { seriesStyle, shadeOf } from "./chart-marks.js";
import { fillTemplate } from "./chart-summary.js";
import { exactFormat, labelOf, readValue } from "./chart-utils.js";

/** What stands around a number: "{value} orders", or a text for each plural form of the language. */
export type ValueLabel =
  | string
  | ({ readonly other: string } & {
      readonly [rule in Intl.LDMLPluralRule]?: string | undefined;
    });

/** Writes numbers alike in cells, legend and sentences: `plain` as in a cell, `full` with its words. */
export function valueWriter(
  values: readonly (number | null)[],
  {
    locale,
    format,
    label,
  }: {
    locale: Intl.LocalesArgument;
    format?: Intl.NumberFormatOptions | undefined;
    label?: ValueLabel | undefined;
  },
): { plain: (value: number) => string; full: (value: number) => string } {
  const number = exactFormat(values, locale, format);
  // Plus 0, because Intl writes "-0".
  const plain = (value: number) => number.format(value + 0);
  if (!label) return { plain, full: plain };
  // By the digits that are written: "1.0" and "1" may take different words.
  const { minimumFractionDigits, maximumFractionDigits } = number.resolvedOptions();
  const rules =
    typeof label === "string"
      ? null
      : new Intl.PluralRules(locale, { minimumFractionDigits, maximumFractionDigits });
  return {
    plain,
    full: (value) => {
      const words =
        typeof label === "string" ? label : (label[rules?.select(value) ?? "other"] ?? label.other);
      return fillTemplate(words, { value: plain(value) });
    },
  };
}

/** A kind of cell in place of a number. */
export interface HeatmapKind {
  key: string;
  label: string;
  color?: string | undefined;
  mark?: string | undefined;
}

export interface HeatmapSum {
  /** Null where every value is missing. */
  text: string | null;
  /** Of the largest sum, 0 to 1. */
  share: number;
}

/** The sums as they are drawn: a dash where there is none. */
export const drawnSums = (sums: readonly HeatmapSum[]) =>
  sums.map(({ text, share }) => ({ text: text ?? "–", share }));

export interface HeatmapView {
  /** The rows by an id that no other has, and by name. */
  rows: { id: string; label: string }[];
  /** Row by row. Null for a missing one, and everywhere where cells hold a kind. */
  values: (number | null)[][];
  /** The place of each cell's kind among `kinds`, -1 for none. Empty without kinds. */
  kinds: number[][];
  scale: ColorScale;
  /** Whether a cell has neither a number nor a kind. */
  missing: boolean;
  /** Whether no cell has. */
  empty: boolean;
  /** Letters in the longest text of a cell. */
  letters: number;
  plain: (value: number) => string;
  /** What a cell is drawn with. */
  cellAt: (
    row: number,
    column: number,
  ) => { fill?: string; onFill?: string; text?: string; size?: number; missing?: boolean };
  /** What a cell is called in tooltip, slider and table, or null for a missing one. */
  textAt: (row: number, column: number) => string | null;
  /** The sums of the rows and of the columns without missing values, and of all. */
  sums: { rows: HeatmapSum[]; columns: HeatmapSum[]; all: string | null };
}

/** Where the highest value is and where the lowest, the first of several alike. Nothing without values. */
export function extremesOf(
  values: readonly (readonly (number | null)[])[],
): { row: number; column: number }[] {
  const places = values.flatMap((list, row) =>
    list.flatMap((value, column) => (value === null ? [] : [{ value, row, column }])),
  );
  const [first] = places;
  if (!first) return [];
  let [high, low] = [first, first];
  for (const place of places) {
    if (place.value > high.value) high = place;
    if (place.value < low.value) low = place;
  }
  return [high, low];
}

const add = (list: readonly (number | null)[]) =>
  list.reduce<number | null>((sum, value) => (value === null ? sum : (sum ?? 0) + value), null);

/** Reads the rows of a heatmap: its cells, their colours, their texts and their sums. */
export function readHeatmap(
  data: readonly object[],
  {
    index,
    idKey,
    keys,
    kinds: known,
    scale: options,
    locale,
    format,
    valueLabel,
  }: {
    index: string;
    idKey: string;
    /** The field of each column. */
    keys: readonly string[];
    kinds?: readonly HeatmapKind[] | undefined;
    scale?: ColorScaleOptions | undefined;
    locale: Intl.LocalesArgument;
    format?: Intl.NumberFormatOptions | undefined;
    valueLabel?: ValueLabel | undefined;
  },
): HeatmapView {
  const names = data.map((row) => labelOf(row, idKey));
  const taken = new Set(names);
  const seen = new Map<string, number>();
  const rows = data.map((row, at) => {
    const name = names[at] as string;
    let count = (seen.get(name) ?? 0) + 1;
    let id = name;
    // Two rows of one name are two rows all the same, and a made-up id is never the name of a third.
    while (count > 1 && taken.has(id)) {
      id = `${name} (${count})`;
      if (taken.has(id)) count++;
    }
    seen.set(name, count);
    taken.add(id);
    return { id, label: labelOf(row, index) };
  });
  const values = data.map((row) => keys.map((key) => (known ? null : readValue(row, key))));
  const kinds = known
    ? data.map((row) =>
        keys.map((key) => {
          const text = labelOf(row, key);
          return known.findIndex((kind) => kind.key === text);
        }),
      )
    : [];
  const all = values.flat();
  const scale = colorSteps(all, options);
  const { plain, full } = valueWriter(all, { locale, format, label: valueLabel });

  // A circle grows with the distance from where the scale begins to count.
  const from = options?.type === "diverging" ? (options.midpoint ?? 0) : 0;
  let furthest = 0;
  for (const value of all) {
    if (value !== null) furthest = Math.max(furthest, Math.abs(value - from));
  }

  const looks = (known ?? []).map(({ color, label, mark }, i) => {
    const { fill, text } = shadeOf(seriesStyle(i, color).color, 0);
    return { fill, onFill: text, text: mark ?? label };
  });
  const cells = values.map((list, row) =>
    list.map((value, column) => {
      if (known) return looks[kinds[row]?.[column] ?? -1] ?? { missing: true };
      const step = scale.stepOf(value);
      if (value === null || step === null) return { missing: true };
      return {
        fill: scale.colors[step] as string,
        onFill: scale.onColors[step] as string,
        text: plain(value),
        size: furthest > 0 ? Math.sqrt(Math.abs(value - from) / furthest) : 0,
      };
    }),
  );
  let letters = 0;
  let missing = false;
  let empty = true;
  for (const cell of cells.flat()) {
    const text = "text" in cell ? cell.text : undefined;
    if (text !== undefined) {
      empty = false;
      letters = Math.max(letters, text.length);
    } else missing = true;
  }

  const sumUp = (sums: (number | null)[]) => {
    const most = Math.max(...sums.map((sum) => Math.abs(sum ?? 0)));
    return sums.map((sum) => ({
      text: sum === null ? null : plain(sum),
      share: most > 0 ? Math.abs(sum ?? 0) / most : 0,
    }));
  };
  const total = add(all);
  return {
    rows,
    values,
    kinds,
    scale,
    missing,
    empty,
    letters,
    plain,
    cellAt: (row, column) => cells[row]?.[column] ?? { missing: true },
    textAt: (row, column) => {
      if (known) return known[kinds[row]?.[column] ?? -1]?.label ?? null;
      const value = values[row]?.[column] ?? null;
      return value === null ? null : full(value);
    },
    sums: {
      rows: sumUp(values.map(add)),
      columns: sumUp(keys.map((_, column) => add(values.map((list) => list[column] ?? null)))),
      all: total === null ? null : plain(total),
    },
  };
}
