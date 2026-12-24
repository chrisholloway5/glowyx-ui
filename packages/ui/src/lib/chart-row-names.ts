// What a chart calls its rows, and in which order it draws them, for one that writes its own table, summary or running
// sum: ChartFrame knows both only within itself.
import { type IndexScaleKind, type IndexScaleRow, indexScale } from "./chart-scales.js";
import { formatTime } from "./chart-time.js";
import { labelOf, valueFormat } from "./chart-utils.js";

export interface ReadRowsOptions {
  /** Default "label". */
  kind?: IndexScaleKind | undefined;
  locale: Intl.LocalesArgument;
  /** For times. Default "UTC". */
  timeZone?: string | undefined;
}

/**
 * `names`: what tooltip and slider call each row of the data: its text as written, its date as exactly as the rows need,
 * or its number. `order`: the rows from left to right, without those that have no place.
 */
export function readRows(
  data: readonly object[],
  index: string,
  { kind = "label", locale, timeZone = "UTC" }: ReadRowsOptions,
): { names: string[]; order: number[] } {
  const written = data.map((row) => labelOf(row, index));
  if (kind === "label") return { names: written, order: written.map((_, row) => row) };
  const { values, rowUnit } = indexScale(
    data.map((row) => (row as Record<string, IndexScaleRow<IndexScaleKind>>)[index]),
    { kind, mode: "point", timeZone },
  );
  const number = valueFormat(locale, { maximumFractionDigits: 6 });
  return {
    names: values.map((at, row) =>
      at === null
        ? (written[row] ?? "")
        : kind === "number"
          ? number.format(at)
          : formatTime(at, rowUnit ?? "day", locale, timeZone),
    ),
    order: values
      .flatMap((at, row) => (at === null ? [] : [{ at, row }]))
      .sort((a, b) => a.at - b.at)
      .map(({ row }) => row),
  };
}
