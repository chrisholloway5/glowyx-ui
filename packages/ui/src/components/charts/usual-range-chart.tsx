"use client";

import { type ForwardedRef, forwardRef } from "react";
import { useChartFrame } from "../../hooks/chart-context.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { exactFormat } from "../../lib/chart-utils.js";
import { limitText } from "../../lib/limit-text.js";
import { toWallTime } from "../../lib/time-zone.js";
import {
  USUAL_YEARS,
  type UsualRangeDay,
  type UsualRangeOptions,
  type UsualRangePoint,
  usualRange,
  usualStanding,
} from "../../lib/usual-range-math.js";
import { type ChartBaseProps, ChartFrame, ChartPlot } from "./chart-frame.js";
import { ChartLines, ChartPath } from "./chart-lines.js";

export interface UsualRangeChartLabels {
  /** The name of the column of days. Default "Day". */
  day: string;
  /** The usual range, its middle, and the lowest and highest of all years before. */
  usual: string;
  middle: string;
  lowest: string;
  highest: string;
  /** The column that says how this year stands. Default "Compared". */
  compared: string;
  /** Default "usual {low} to {high}". */
  usualText: (low: string, high: string) => string;
  /** Default "lower than in 9 of 10 years" and "higher than in 9 of 10 years". */
  lower: (count: number, total: number, countText: string, totalText: string) => string;
  higher: (count: number, total: number, countText: string, totalText: string) => string;
  /** The summary, with a sentence from `lower` or `higher`. Default "Out of the ordinary since 3 May, …". */
  outside: (since: string, at: string, compared: string) => string;
  /** When only the latest day is outside. */
  outsideDay: (at: string, compared: string) => string;
  /** Default "Within the usual range on 12 May." */
  inside: (at: string) => string;
  /** Default "Too few earlier years for a usual range: 3, and 5 are needed." */
  few: (years: number, yearsText: string, needed: string) => string;
  /** Says how many days an average takes. Default "7-day average". */
  average: (days: number, daysText: string) => string;
}

export interface UsualRangeChartOwnProps
  extends Omit<ChartBaseProps, "data" | "text">,
    Omit<UsualRangeOptions, "history"> {
  /** One row for each day. */
  data: readonly UsualRangePoint[];
  /** The years that make the usual range. Default all before `year`. */
  history?: readonly number[] | undefined;
  /** What is drawn besides this year's line. Default all three. */
  show?: readonly ("band" | "middle" | "extremes")[] | undefined;
  /** What the values are, such as "Orders". Default "Value". */
  valueLabel?: string | undefined;
  /** Today: days after it are not this year's. Default none. */
  now?: Date | number | string | undefined;
  /** The words, for another language. Default English. */
  labels?: Partial<UsualRangeChartLabels> | undefined;
}
export type UsualRangeChartProps = UsualRangeChartOwnProps &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

const english: UsualRangeChartLabels = {
  day: "Day",
  usual: "Usual range",
  middle: "Middle",
  lowest: "Lowest before",
  highest: "Highest before",
  compared: "Compared",
  usualText: (low, high) => `usual ${low} to ${high}`,
  lower: (_, total, count, all) =>
    `lower than in ${count} of ${all} ${total === 1 ? "year" : "years"}`,
  higher: (_, total, count, all) =>
    `higher than in ${count} of ${all} ${total === 1 ? "year" : "years"}`,
  outside: (since, at, compared) => `Out of the ordinary since ${since}, ${compared} on ${at}.`,
  outsideDay: (at, compared) => `Out of the ordinary on ${at}, ${compared}.`,
  inside: (at) => `Within the usual range on ${at}.`,
  few: (_, years, needed) =>
    `Too few earlier years for a usual range: ${years}, and ${needed} are needed.`,
  average: (_, days) => `${days}-day average`,
};

/** The usual range as a band. Its two edges are lines, which forced colours keep. */
function Band({ rows }: { rows: readonly UsualRangeDay[] }) {
  const { x, y } = useChartFrame("UsualRangeChart");
  const edge = (side: "low" | "high") =>
    rows.map((row, i) => (row[side] === null ? null : { x: x(i), y: y(row[side]) }));
  return (
    <>
      <ChartPath
        points={edge("high")}
        area={edge("low") as never}
        series="band"
        strokeWidth={1}
        dash=""
      />
      <ChartPath points={edge("low")} series="band" strokeWidth={1} dash="" />
    </>
  );
}

const Chart = forwardRef<HTMLElement, UsualRangeChartProps>(function UsualRangeChart(
  {
    data,
    year,
    history,
    band,
    smooth = 7,
    yearStart,
    show = ["band", "middle", "extremes"],
    valueLabel = "Value",
    now,
    labels: own,
    format,
    noValueLabel = "No data",
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const words = { ...english, ...own } as UsualRangeChartLabels;
  const locale = useFormatLocale(props.locale);
  const today =
    now === undefined ? undefined : toWallTime(now, props.timeZone ?? "UTC").slice(0, 10);
  const known = today === undefined ? data : data.filter(({ date }) => date <= today);
  const rows = usualRange(known, { year, history, band, smooth, yearStart });

  const empty = rows.every((row) => row.now === null && row.max === null);
  const values = rows.flatMap((row) => [row.now, row.min, row.max]);
  const number = exactFormat(values, locale, format);
  const whole = new Intl.NumberFormat(locale);
  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" });
  const dayOf = (date: string) => day.format(new Date(`${date}T00:00:00Z`));
  const write = (value: number | null) => (value === null ? noValueLabel : number.format(value));
  /** A value beside the usual range never reads as one of its edges when it isn't there. */
  const nowOf = (row: UsualRangeDay) =>
    row.now === null
      ? noValueLabel
      : limitText(row.now, [row.low, row.high, row.min, row.max], number);
  const comparedOf = (row: { years: number; rank: number | null; above: number | null }) => {
    const { years, rank, above } = row;
    if (rank === null || above === null || years === 0) return "";
    const [say, count] = above >= rank ? [words.lower, above] : [words.higher, rank];
    return say(count, years, whole.format(count), whole.format(years));
  };
  const most = Math.max(0, ...rows.map((row) => row.years));
  const length = Math.max(1, Math.floor(smooth) || 1);
  const average = length > 1 ? words.average(length, whole.format(length)) : "";
  const standing = usualStanding(rows);
  const sentence =
    most < USUAL_YEARS
      ? words.few(most, whole.format(most), whole.format(USUAL_YEARS))
      : !standing?.side
        ? ""
        : standing.side === "inside"
          ? words.inside(dayOf(standing.at))
          : standing.since === standing.at
            ? words.outsideDay(dayOf(standing.at), comparedOf(standing))
            : words.outside(dayOf(standing.since), dayOf(standing.at), comparedOf(standing));

  const thisYear = rows[0]?.day.slice(0, 4) ?? "";
  const withBand = show.includes("band") && rows.some((row) => row.low !== null);
  const middle = show.includes("middle") && rows.some((row) => row.middle !== null);
  const extremes = show.includes("extremes") && rows.some((row) => row.max !== null);
  // The last is drawn in front.
  const series = [
    ...(withBand
      ? [{ key: "band", label: words.usual, color: "var(--chart-2)", swatch: "area" as const }]
      : []),
    ...(extremes
      ? [
          { key: "min", label: words.lowest, muted: true },
          { key: "max", label: words.highest, muted: true },
        ]
      : []),
    ...(middle ? [{ key: "middle", label: words.middle, color: "var(--muted-foreground)" }] : []),
    { key: "now", label: thisYear, color: "var(--chart-1)" },
  ];
  const fields = series.map((item) =>
    rows.map((row) =>
      item.key === "band" ? row.high : (row[item.key as "now" | "min" | "max" | "middle"] ?? null),
    ),
  );
  const parts = (row: UsualRangeDay) => [
    nowOf(row),
    row.low === null ? "" : words.usualText(write(row.low), write(row.high)),
    comparedOf(row),
  ];
  const columns = [words.usual, words.middle, words.lowest, words.highest] as const;

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot="usual-range-chart"
      locale={props.locale}
      format={format}
      noValueLabel={noValueLabel}
      data={empty ? [] : (rows as UsualRangeDay[])}
      index={"day" as never}
      indexScale="time"
      timeZone="UTC"
      series={series as never}
      values={fields}
      spans={(shown) =>
        shown.map((s) =>
          (fields[s] ?? []).map((value, i) => {
            if (value === null) return null;
            const from = series[s]?.key === "band" ? (rows[i]?.low ?? null) : value;
            return from === null ? null : { from, to: value };
          }),
        )
      }
      baseline="data"
      details={(i) => {
        const row = rows[i] as UsualRangeDay;
        return [
          {
            key: "now",
            label: valueLabel,
            value: row.now,
            text: nowOf(row),
            series: series.length - 1,
          },
          ...(row.low === null
            ? []
            : [
                {
                  key: "usual",
                  label: words.usual,
                  value: row.high,
                  text: words.usualText(write(row.low), write(row.high)),
                },
              ]),
          ...(comparedOf(row)
            ? [{ key: "compared", label: words.compared, value: null, text: comparedOf(row) }]
            : []),
        ];
      }}
      cursor={{
        textAt: (i) =>
          `${dayOf((rows[i] as UsualRangeDay).day)}: ${parts(rows[i] as UsualRangeDay)
            .filter(Boolean)
            .join(", ")}`,
      }}
      summaryText={[`${valueLabel}${average ? `, ${average}` : ""}.`, sentence]
        .filter(Boolean)
        .join(" ")}
      table={{
        head: [
          words.day,
          average ? `${valueLabel} (${average})` : valueLabel,
          ...columns,
          words.compared,
        ],
        rows: rows.map((row) => ({
          header: dayOf(row.day),
          cells: [
            nowOf(row),
            row.low === null ? noValueLabel : words.usualText(write(row.low), write(row.high)),
            write(row.middle),
            write(row.min),
            write(row.max),
            comparedOf(row) || noValueLabel,
          ],
        })),
      }}
    >
      <ChartPlot>
        {withBand ? <Band rows={rows} /> : null}
        <ChartLines keys={series.flatMap((item) => (item.key === "band" ? [] : [item.key]))} />
      </ChartPlot>
      {sentence ? (
        <p
          data-slot="usual-range-chart-standing"
          suppressHydrationWarning
          // The summary says it already, unless the app's own words stand there.
          aria-hidden={(props.description === undefined && props.summary !== false) || undefined}
          className="mt-2 text-sm"
        >
          {sentence}
        </p>
      ) : null}
      {children}
    </ChartFrame>
  );
});

/**
 * This year's line over the band of all years before, to see at once whether it is out of the ordinary. It foretells
 * nothing.
 */
export const UsualRangeChart = Chart;
