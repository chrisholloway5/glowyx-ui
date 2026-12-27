import { type TableFileColumn, type ToCsvOptions, toCsv, toTsv } from "./table-file.js";

/** The numbers of a chart: what `useChartFrame()` answers fits, and what a Chart Panel has of its chart. */
export interface ChartNumbers {
  /** The names of the rows. */
  rows: readonly string[];
  series: readonly { label: string; hidden?: boolean | undefined }[];
  /** For each series one number for each row, null for a missing one. */
  values: readonly (readonly (number | null)[])[];
  /** The places of the rows that show. Without it all of them. */
  visible?: readonly number[] | undefined;
  /** What tells the rows apart, as the data has it. */
  ids?: readonly string[] | undefined;
  /** What the index axis reads the rows as. With a `unit` they are times in milliseconds. */
  indexScale?: { values: readonly (number | null)[]; unit?: string | null | undefined } | undefined;
  /** For times. Default "UTC". */
  timeZone?: string | undefined;
}

export interface ChartToCsvOptions extends ToCsvOptions {
  /** "tsv" is what spreadsheets take from the clipboard: tabs, and no byte order mark. Default "csv". */
  format?: "csv" | "tsv" | undefined;
  /** Heads the first column. Default empty, and for an element what its table has. */
  indexLabel?: string | undefined;
}

/** A time as spreadsheets read one, and the day alone where every row starts one. */
function timeWriter(times: readonly (number | null)[], timeZone: string) {
  // Swedish writes "2026-12-24 14:00:00".
  const format = new Intl.DateTimeFormat("sv-SE", {
    timeZone,
    dateStyle: "short",
    timeStyle: "medium",
  });
  const texts = times.map((time) => (time === null ? "" : format.format(time)));
  const days = texts.every((text) => !text || text.endsWith("00:00:00"));
  return (row: number) => (days ? texts[row]?.slice(0, 10) : texts[row]);
}

function ofNumbers(chart: ChartNumbers, indexLabel: string) {
  const { rows, series, values, visible, ids, indexScale, timeZone = "UTC" } = chart;
  const places = indexScale?.values ?? [];
  const time = indexScale?.unit ? timeWriter(places, timeZone) : null;
  const nameOf = (row: number) => {
    if (time) return time(row);
    // "1,000" on an axis of numbers is a thousand.
    const place = places[row];
    return place != null && String(place) === ids?.[row] ? place : rows[row];
  };
  const columns: TableFileColumn<number>[] = [
    { label: indexLabel, value: nameOf },
    ...series.flatMap(({ label, hidden }, s) =>
      hidden ? [] : [{ label, value: (row: number) => values[s]?.[row] }],
    ),
  ];
  return { rows: visible ?? rows.map((_, row) => row), columns };
}

/** The table that a chart has for screen readers, as it is written there. */
function ofTable(chart: Element, indexLabel: string | undefined) {
  const table = chart.querySelector("table:not([data-slot='chart-legend-table'])");
  if (!table) {
    throw new Error(
      "Glowyx UI: there is no table to read this chart's numbers from. Give them to `data`, or put ChartExport inside the chart.",
    );
  }
  const lines = [...table.querySelectorAll("tr")].map((row) => [...row.children]);
  const [head = [], ...body] = lines;
  const text = (cell: Element | undefined) => cell?.textContent?.trim() ?? "";
  const columns = head.map(
    (cell, i): TableFileColumn<Element[]> => ({
      label: i === 0 ? (indexLabel ?? text(cell)) : text(cell),
      value: (row) => text(row[i]),
    }),
  );
  // One cell over the whole width says how many rows aren't there.
  return { rows: body.filter((row) => row.length > 1 || head.length === 1), columns };
}

/**
 * A chart's numbers as comma-separated text, as `toCsv` writes it: safe against formulas, and with a byte order mark.
 *
 * From `useChartFrame()` they are the raw ones, of the rows and the series that show. From an element they are the texts
 * of its hidden table, such as "$1,250".
 */
export function chartToCsv(
  chart: Element | ChartNumbers,
  { format = "csv", indexLabel, ...options }: ChartToCsvOptions = {},
): string {
  const write = <Row>({
    rows,
    columns,
  }: {
    rows: readonly Row[];
    columns: TableFileColumn<Row>[];
  }) => (format === "tsv" ? toTsv(rows, columns, options) : toCsv(rows, columns, options));
  return "values" in chart
    ? write(ofNumbers(chart, indexLabel ?? ""))
    : write(ofTable(chart, indexLabel));
}
