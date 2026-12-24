// The names of a chart's rows, for a chart that writes its own table: ChartFrame knows them only within itself.
import { type IndexScaleKind, type IndexScaleRow, indexScale } from "./chart-scales.js";
import { formatTime } from "./chart-time.js";
import { labelOf, valueFormat } from "./chart-utils.js";

export interface RowNamesOptions {
  /** Default "label". */
  kind?: IndexScaleKind | undefined;
  locale: Intl.LocalesArgument;
  /** For times. Default "UTC". */
  timeZone?: string | undefined;
}

/** What tooltip and slider call each row: its text as written, its date as exactly as the rows need, or its number. */
export function rowNames(
  data: readonly object[],
  index: string,
  { kind = "label", locale, timeZone = "UTC" }: RowNamesOptions,
): string[] {
  const written = data.map((row) => labelOf(row, index));
  if (kind === "label") return written;
  const { values, rowUnit } = indexScale(
    data.map((row) => (row as Record<string, IndexScaleRow<IndexScaleKind>>)[index]),
    { kind, mode: "point", timeZone },
  );
  const number = valueFormat(locale, { maximumFractionDigits: 6 });
  return values.map((at, row) =>
    at === null
      ? (written[row] ?? "")
      : kind === "number"
        ? number.format(at)
        : formatTime(at, rowUnit ?? "day", locale, timeZone),
  );
}
