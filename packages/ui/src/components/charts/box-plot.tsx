"use client";

import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useMemo,
} from "react";
import {
  type ChartFrameMark,
  type ChartFrameView,
  shownSeries,
} from "../../hooks/chart-context.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { quartiles } from "../../lib/chart-stats.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import {
  type ChartSeries,
  exactFormat,
  type LabelKey,
  labelOf,
  type NumericKey,
  readValue,
  valueFormat,
} from "../../lib/chart-utils.js";
import { type ChartBox, ChartBoxes } from "./chart-boxes.js";
import { type ChartBaseProps, ChartFrame, type ChartFrameText, ChartPlot } from "./chart-frame.js";

/** The numbers of one box, already worked out. */
export interface BoxPlotStats {
  /** The name of the group. */
  label: string;
  /** Where the lower whisker ends. */
  low: number;
  q1: number;
  median: number;
  q3: number;
  /** Where the upper whisker ends. */
  high: number;
  /** The values beyond the whiskers. */
  outliers?: readonly number[] | undefined;
  mean?: number | undefined;
  /** How many values there were. A notch and `width="count"` need it. */
  count?: number | undefined;
}

export interface BoxPlotSplit<K extends string = string> {
  /** The field that says which of a group's boxes a row belongs to. */
  key: K;
  /** The boxes of each group, two or three. `key` is what that field holds. */
  series: readonly ChartSeries[];
}

/** The chart's own words, and those that every chart has. */
export interface BoxPlotText extends ChartFrameText {
  /** Default "Middle half". */
  middleHalf: string;
  /** Default "Whiskers". */
  whiskers: string;
  /** Default "Outliers". */
  outliers: string;
  /** Default "Mean". */
  mean: string;
  /** Before the values of a group that has too few for a box. Default "Measured". */
  measured: string;
  /** For the summary. Default "Outliers not shown: {count}." */
  outliersNotShown: string;
  /** For the summary. Default "Left out, because their numbers are out of order: {names}." */
  outOfOrder: string;
}

interface BoxPlotRows<T extends object> {
  /** One row for each value, in any order. The chart gathers the rows of a group itself. */
  data: readonly T[];
  /** The field that names the group of a row. */
  index: LabelKey<T>;
  /** The field with the value. */
  valueKey: NumericKey<T>;
  /** Draws two or three boxes in each group, such as before and after. */
  split?: BoxPlotSplit<LabelKey<T>> | undefined;
  stats?: never | undefined;
}

interface BoxPlotGiven {
  /** The numbers of each box, where a database has worked them out. They are drawn as they are. */
  stats: readonly BoxPlotStats[];
  data?: never | undefined;
  index?: never | undefined;
  valueKey?: never | undefined;
  split?: never | undefined;
}

interface BoxPlotLook extends Omit<ChartBaseProps, "guide" | "idKey" | "text"> {
  /** "horizontal" has the groups below each other, for long names. Default "vertical". */
  orientation?: "vertical" | "horizontal" | undefined;
  /**
   * "tukey" ends the whiskers at the last values within one and a half boxes of the box, and "range" at the smallest and
   * the largest value. Default "tukey".
   */
  whiskers?: "tukey" | "range" | undefined;
  /** Whether values beyond the whiskers are drawn. Those that aren't are counted in the summary. Default true. */
  outliers?: boolean | undefined;
  /** Draws every value beside its box. Default "none". */
  points?: "none" | "all" | undefined;
  /** Adds the mean as a diamond. Default false. */
  mean?: boolean | undefined;
  /** Cuts in the boxes at the median, as far as it is uncertain: two notches that don't overlap mean a difference. */
  notch?: boolean | undefined;
  /** All boxes as wide as each other, or wider with more values. Default "equal". */
  width?: "equal" | "count" | undefined;
  /** Whether the value axis fits the values or begins at zero. Default "data". */
  baseline?: "data" | "zero" | undefined;
  /** Any CSS colour, for a chart without `split`. Default the first chart colour. */
  color?: string | undefined;
  /** The chart's own words, in another language. */
  text?: Partial<BoxPlotText> | undefined;
}

export type BoxPlotOwnProps<T extends object = object> = BoxPlotLook &
  (BoxPlotRows<T> | BoxPlotGiven);

export type BoxPlotProps<T extends object = object> = BoxPlotOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue" | "color">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = BoxPlotLook &
  Omit<PartProps<"figure">, "children" | "defaultValue" | "color"> & {
    data?: readonly object[] | undefined;
    index?: string | undefined;
    valueKey?: string | undefined;
    split?: BoxPlotSplit | undefined;
    stats?: readonly BoxPlotStats[] | undefined;
  };

/** With fewer values a box would pretend to know more than it does. */
const ENOUGH = 5;
const words = {
  middleHalf: "Middle half",
  whiskers: "Whiskers",
  outliers: "Outliers",
  mean: "Mean",
  measured: "Measured",
  outliersNotShown: "Outliers not shown: {count}.",
  outOfOrder: "Left out, because their numbers are out of order: {names}.",
  median: "Median",
  values: "Values",
  between: "{from} to {to}",
  change: "{series}: medians from {lowest} at {lowestAt} to {highest} at {highestAt}.",
  same: "{series}: a median of {value} throughout.",
  one: "{series}: a median of {value} at {label}.",
};
/** The height of a group in rem, when horizontal. */
const rowHeights = { sm: 1.75, md: 2.5, lg: 3.25 } as const;
const inOrder = ({ low, q1, median, q3, high }: BoxPlotStats) =>
  [low, q1, median, q3, high].every(
    (value, i, all) => Number.isFinite(value) && (i === 0 || value >= (all[i - 1] as number)),
  );

const Chart = forwardRef<HTMLElement, ErasedProps>(function BoxPlot(
  {
    data = [],
    index = "",
    valueKey = "",
    split,
    stats,
    orientation = "vertical",
    whiskers = "tukey",
    outliers = true,
    points = "none",
    mean = false,
    notch = false,
    width = "equal",
    baseline = "data",
    color,
    text: ownText,
    noValueLabel = "No data",
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(props.locale);
  const text = { ...words, ...ownText };
  const series: readonly ChartSeries[] = split?.series ?? [
    { key: "value", label: props.label, color },
  ];

  const { names, boxes, disorder } = useMemo(() => {
    if (stats) {
      const kept = stats.map((own): ChartBox | null =>
        inOrder(own) ? { ...own, outliers: own.outliers ?? [], dots: [], few: false } : null,
      );
      return {
        names: stats.map(({ label }) => label),
        boxes: [kept],
        disorder: stats.filter((_, i) => !kept[i]).map(({ label }) => label),
      };
    }
    const groups = new Map<string, number[][]>();
    const places = split?.series.map(({ key }) => key);
    for (const row of data) {
      const place = split && places ? places.indexOf(labelOf(row, split.key)) : 0;
      const value = readValue(row, valueKey);
      if (place < 0) continue;
      const name = labelOf(row, index);
      const group = groups.get(name) ?? (places ?? [""]).map(() => []);
      groups.set(name, group);
      if (value !== null) group[place]?.push(value);
    }
    const lists = [...groups.values()];
    return {
      names: [...groups.keys()],
      boxes: (places ?? [""]).map((_, s) =>
        lists.map((group): ChartBox | null => {
          const values = group[s] ?? [];
          const few = values.length < ENOUGH;
          const found = quartiles(values, { whiskers: few ? "range" : whiskers });
          if (!found) return null;
          const seen = values.filter(
            (value) => outliers || (value >= found.low && value <= found.high),
          );
          return { ...found, dots: few || points === "all" ? seen : [], few };
        }),
      ),
      disorder: [] as string[],
    };
  }, [stats, data, index, valueKey, split, whiskers, outliers, points]);

  const all = boxes.flat().filter((box) => box !== null);
  const unseen = outliers ? 0 : all.reduce((sum, box) => sum + box.outliers.length, 0);
  const shown = useMemo(
    () =>
      outliers ? boxes : boxes.map((line) => line.map((box) => box && { ...box, outliers: [] })),
    [boxes, outliers],
  );

  // The digits that the smallest box needs: its quartiles would read alike with those that tell the medians apart.
  const [smallest] = all
    .filter(({ q1, q3 }) => q3 > q1)
    .sort((a, b) => a.q3 - a.q1 - (b.q3 - b.q1));
  const number = exactFormat(
    smallest ? [smallest.q1, smallest.q3] : all.map(({ median }) => median),
    locale,
    props.format,
  );
  const plain = valueFormat(locale);
  const between = (from: number, to: number) =>
    fillTemplate(text.between, { from: number.format(from), to: number.format(to) });
  const listOf = (values: readonly number[]) =>
    new Intl.ListFormat(locale as string, { type: "unit" }).format(
      [...values].sort((a, b) => a - b).map((value) => number.format(value)),
    );
  const detailsOf = (box: ChartBox) => {
    const line = (key: string, label: string, written: string) => ({
      key,
      label,
      value: null,
      text: written,
    });
    return [
      line("median", text.median, number.format(box.median)),
      ...(box.few
        ? [line("measured", text.measured, listOf(box.dots))]
        : [
            line("middle", text.middleHalf, between(box.q1, box.q3)),
            line("whiskers", text.whiskers, between(box.low, box.high)),
          ]),
      ...(box.outliers.length > 0
        ? [line("outliers", text.outliers, plain.format(box.outliers.length))]
        : []),
      ...(mean && box.mean !== undefined ? [line("mean", text.mean, number.format(box.mean))] : []),
      ...(box.count === undefined ? [] : [line("count", text.values, plain.format(box.count))]),
    ];
  };

  /** The boxes that the reader walks, in their order. The chart asks for them anew when a series is switched off. */
  let stops: ChartFrameMark[] = [];
  const marksOf = (frame: ChartFrameView) => {
    const seen = shownSeries(frame, undefined, "BoxPlot");
    stops = frame.visible.flatMap((row) =>
      seen.flatMap((item, s) => {
        const box = boxes[item.index]?.[row];
        if (!box) return [];
        const { from, to } = frame.extent(row);
        const width = ((to - from) * 0.8) / seen.length;
        const along = (from + to) / 2 + (s - (seen.length - 1) / 2) * width;
        const ends = [frame.y(box.low), frame.y(box.high)] as const;
        const level = (ends[0] + ends[1]) / 2;
        const length = Math.abs(ends[0] - ends[1]);
        const name = names[row] ?? "";
        return [
          {
            id: split ? `${name}/${item.key}` : name,
            row,
            series: item.index,
            title: split ? `${name}, ${item.label}` : name,
            details: detailsOf(box),
            ...(orientation === "vertical"
              ? { x: along, y: level, width, height: length }
              : { x: level, y: along, width: length, height: width }),
          },
        ];
      }),
    );
    return stops;
  };
  const upright = orientation === "vertical";
  const rowHeight =
    rowHeights[props.size ?? "md"] * Math.max(1, series.length * 0.7) + (points === "all" ? 1 : 0);

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot="box-plot"
      data={names.map((name) => ({ name }))}
      index="name"
      series={series as never}
      values={boxes.map((line) => line.map((box) => box?.median ?? null))}
      spans={(places) =>
        places.map((s) =>
          (shown[s] ?? []).map((box) => {
            if (!box) return null;
            const own = [
              box.low,
              box.high,
              ...box.outliers,
              ...(mean ? [box.mean ?? box.low] : []),
            ];
            return { from: Math.min(...own), to: Math.max(...own) };
          }),
        )
      }
      mode="band"
      orientation={orientation}
      rowHeight={rowHeight}
      baseline={baseline}
      swatch="cell"
      noValueLabel={noValueLabel}
      marks={marksOf}
      cursor={{
        start: (props.value ?? props.defaultValue) ? undefined : 0,
        // The nearest along the groups: nobody has to hit a thin whisker.
        locate: ({ x, y, width, height }) => {
          const at = (upright ? x / width : y / height) * 100;
          let nearest: number | null = null;
          let least = Number.POSITIVE_INFINITY;
          stops.forEach((stop, i) => {
            const distance = Math.abs((upright ? stop.x : stop.y) - at);
            if (distance < least) [nearest, least] = [i, distance];
          });
          return nearest;
        },
        // From group to group the reader stays with one series, or comes to the box nearest to it where that has none.
        step: (from, key) => {
          const by = key === "ArrowRight" || key === "ArrowDown" ? 1 : -1;
          const along = (key === "ArrowLeft" || key === "ArrowRight") === upright;
          const here = stops[from];
          if (!key.startsWith("Arrow") || !here) return null;
          if (!along) return stops[from + by]?.row === here.row ? from + by : from;
          const aside = ({ series }: ChartFrameMark) =>
            Math.abs((series ?? 0) - (here.series ?? 0));
          let best = here;
          for (let i = from + by; stops[i]; i += by) {
            const stop = stops[i] as ChartFrameMark;
            if (stop.row === here.row) continue;
            if (best !== here && stop.row !== best.row) break;
            if (best === here || aside(stop) < aside(best)) best = stop;
          }
          return stops.indexOf(best);
        },
      }}
      text={text}
      summaryNote={[
        unseen > 0 && fillTemplate(text.outliersNotShown, { count: plain.format(unseen) }),
        disorder.length > 0 && fillTemplate(text.outOfOrder, { names: disorder.join(", ") }),
      ]
        .filter(Boolean)
        .join(" ")}
      table={{
        head: [
          props.indexLabel ?? (index || "Group"),
          text.median,
          text.middleHalf,
          text.whiskers,
          text.outliers,
          ...(mean ? [text.mean] : []),
          text.values,
        ],
        rows: names.flatMap((name, row) =>
          series.map((item, s) => {
            const box = boxes[s]?.[row];
            const write = (written: string | undefined) => written ?? noValueLabel;
            return {
              header: split ? `${name}, ${item.label}` : name,
              cells: [
                write(box ? number.format(box.median) : undefined),
                write(box && !box.few ? between(box.q1, box.q3) : undefined),
                write(box && !box.few ? between(box.low, box.high) : undefined),
                write(box ? plain.format(box.outliers.length) : undefined),
                ...(mean
                  ? [write(box?.mean === undefined ? undefined : number.format(box.mean))]
                  : []),
                write(
                  box?.count === undefined
                    ? undefined
                    : `${plain.format(box.count)}${box.few ? `: ${listOf(box.dots)}` : ""}`,
                ),
              ],
            };
          }),
        ),
      }}
    >
      <ChartPlot>
        <ChartBoxes
          boxes={shown}
          points={points === "all" && !stats}
          mean={mean}
          notch={notch}
          byCount={width === "count"}
        />
      </ChartPlot>
      {children}
    </ChartFrame>
  );
});

/** How groups are spread: the middle, the middle half, the whiskers and what lies beyond them. */
export const BoxPlot = Chart as unknown as <T extends object>(
  props: BoxPlotProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
