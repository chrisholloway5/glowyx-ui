/** The rows that Chart Brush and its presets work on: those of the chart around them, or their own. */
import type { ChartFrameView } from "../hooks/chart-context.js";
import {
  type ChartRange,
  type ChartRangeState,
  spanOfRows,
  useChartRange,
} from "../hooks/use-chart-range.js";
import { useFormatLocale } from "../hooks/use-format-locale.js";
import { distinctPlaces, heldPlaces } from "./chart-brush-math.js";
import { seriesStyle } from "./chart-marks.js";
import {
  type IndexScaleKind,
  type IndexScaleRow,
  indexScale as placeRows,
} from "./chart-scales.js";
import { fillTemplate } from "./chart-summary.js";
import { formatTime, timeUnit } from "./chart-time.js";
import { type ChartSeries, type LabelKey, labelOf, readValue } from "./chart-utils.js";

type Showing = (from: string, to: string, count: string, total: string) => string;

const english: Showing = (from, to, count, total) =>
  fillTemplate("Showing {from} to {to}, {count} of {total}", { from, to, count, total });

export interface Line {
  key: string;
  index: number;
  color: string;
  values: readonly (number | null)[];
}

interface OwnRows<T extends object> {
  data?: readonly T[] | undefined;
  index?: LabelKey<T> | undefined;
  indexScale?: IndexScaleKind | undefined;
  range?: ChartRange | undefined;
  defaultRange?: ChartRange | undefined;
  onRangeChange?: ((range: ChartRange) => void) | undefined;
  timeZone?: string | undefined;
  locale?: Intl.LocalesArgument | undefined;
  series?: readonly ChartSeries[] | undefined;
  minSpan?: number | undefined;
  showing?: Showing | undefined;
}

/** The rows of a chart, its own or the one around. */
export interface Rows {
  places: number[];
  /** The name of the row at a place. */
  name(at: number): string;
  lines: Line[];
  state: ChartRangeState;
  /** The shortest stretch, in the units of the places. */
  least: number;
  time: boolean;
  timeZone: string;
}

const leastOf = (label: boolean, places: readonly number[], steps: number) =>
  label ? steps : spanOfRows(places, steps + 1);

export function rowsOfChart(frame: ChartFrameView): Rows {
  const { places, rows } = distinctPlaces(frame.indexScale.values, frame.order);
  // Rows of an axis of names count 0, 1, 2.
  const label = frame.indexScale.values.every((at, row) => at === row);
  return {
    places,
    name: (at) => frame.rows[rows[at] ?? -1] ?? "",
    lines: frame.series
      .filter((item) => !item.hidden)
      .map((item) => ({
        key: item.key,
        index: item.index,
        color: item.color,
        values: rows.map((row) => frame.values[item.index]?.[row] ?? null),
      })),
    state: frame.range,
    least: leastOf(label, places, 2),
    time: frame.indexScale.unit !== null,
    timeZone: frame.timeZone,
  };
}

/** The rows of a brush or presets that stand by themselves, and the stretch that they keep. */
export function useOwnRows<T extends object>({
  data = [],
  index,
  series = [],
  indexScale: kind = "label",
  range,
  defaultRange,
  onRangeChange,
  timeZone = "UTC",
  locale: given,
  minSpan = 2,
  showing = english,
}: OwnRows<T>): Rows {
  const locale = useFormatLocale(given);
  const fields = data.map((row) => (index ? (row as Record<string, unknown>)[index] : undefined));
  const scale = placeRows(fields as IndexScaleRow<IndexScaleKind>[], {
    kind,
    mode: "point",
    timeZone,
  });
  const order = scale.values
    .map((_, row) => row)
    .filter((row) => scale.values[row] !== null)
    .sort((a, b) => (scale.values[a] as number) - (scale.values[b] as number));
  const { places, rows } = distinctPlaces(scale.values, order);
  const unit = kind === "time" ? timeUnit(places, timeZone) : null;
  const numbers = new Intl.NumberFormat(locale, { maximumFractionDigits: 6 });
  const name = (at: number) => {
    const place = places[at];
    if (place === undefined) return "";
    if (unit) return formatTime(place, unit, locale, timeZone);
    if (kind === "number") return numbers.format(place);
    return labelOf(data[rows[at] as number] as object, index as string);
  };
  const least = leastOf(kind === "label", places, minSpan);
  const count = new Intl.NumberFormat(locale);
  const state = useChartRange({
    full: [places[0] ?? 0, places[places.length - 1] ?? 0],
    range,
    defaultRange,
    onRangeChange,
    minSpan: least,
    textOf: (next) => {
      const [from, to] = heldPlaces(places, next);
      return showing(
        name(from),
        name(to),
        count.format(to - from + 1),
        count.format(places.length),
      );
    },
  });
  return {
    places,
    name,
    lines: series.map((item, i) => ({
      key: item.key,
      index: i,
      color: seriesStyle(i, item.color).color,
      values: rows.map((row) => readValue(data[row] as object, item.key)),
    })),
    state,
    least,
    time: kind === "time",
    timeZone,
  };
}
