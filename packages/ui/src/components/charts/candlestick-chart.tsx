"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useContext,
} from "react";
import {
  ChartGroupContext,
  ChartPanelContext,
  useChartActive,
  useChartFrame,
  useOwnState,
} from "../../hooks/chart-context.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import type { ChartRange } from "../../hooks/use-chart-range.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import {
  besideTicks,
  type CandlestickPeriod,
  type CandlestickPrices,
  candlestickFault,
  candlestickReach,
  candlestickView,
  candleWidth,
  lastOf,
} from "../../lib/candlestick-rows.js";
import { toneStyle } from "../../lib/chart-marks.js";
import type { TimeKey } from "../../lib/chart-sampling.js";
import { movingAverage } from "../../lib/chart-stats.js";
import { summarizeSeries } from "../../lib/chart-summary.js";
import { readTime, type TimeValue } from "../../lib/chart-time.js";
import {
  colorOf,
  exactFormat,
  type LabelKey,
  labelOf,
  type NumericKey,
  readValue,
  round,
} from "../../lib/chart-utils.js";
import { type ChartBaseProps, ChartFrame, ChartPlot } from "./chart-frame.js";
import { ChartLines } from "./chart-lines.js";

// Physical sides: right-full left-full mr-1 ml-1 left-0 right-0. A plot runs from left to right on every page.

export interface CandlestickChartOwnProps<T extends object = object> extends ChartBaseProps<T> {
  /** One row for each period, the oldest first. */
  data: readonly T[];
  /** The field that names the periods: a date as text, or any other name. */
  index: LabelKey<T> | TimeKey<T>;
  /** The fields with the four prices. Default "open", "high", "low" and "close". */
  openKey?: NumericKey<T> | undefined;
  highKey?: NumericKey<T> | undefined;
  lowKey?: NumericKey<T> | undefined;
  closeKey?: NumericKey<T> | undefined;
  /** The field with what was traded, for bars along the lower edge. */
  volumeKey?: NumericKey<T> | undefined;
  /**
   * Tinted bodies that rise and full ones that fall; rising ones empty; lines with a tick at the open and the close; or
   * only the closing prices. Default "candle".
   */
  type?: "candle" | "hollow" | "bar" | "close-line" | undefined;
  /** Rows one after the other, so that nights and weekends leave no holes, or at their true distance. Default "label". */
  indexScale?: "label" | "time" | undefined;
  /** Moving averages of the close: over how many rows, and their names. */
  averages?: readonly { size: number; label: string }[] | undefined;
  /** A line at the last close, with its price on the axis. Default true. */
  lastPrice?: boolean | undefined;
  /** Whether the axis fits the prices or begins at zero. Default "data". */
  baseline?: "data" | "zero" | undefined;
  /** How the volume is written beside a row. Default compact, such as 1.2M. */
  volumeFormat?: Intl.NumberFormatOptions | undefined;
  /** The name of the candles in a legend. Default "Price". */
  priceLabel?: string | undefined;
  openLabel?: string | undefined;
  highLabel?: string | undefined;
  lowLabel?: string | undefined;
  closeLabel?: string | undefined;
  volumeLabel?: string | undefined;
  /** From the open to the close, in percent. Default "Change". */
  changeLabel?: string | undefined;
  /** Stands for a row whose high is below its low, which isn't drawn. Default "High is below low". */
  faultLabel?: string | undefined;
  /** The name of several rows in one candle. Default "{from} to {to}, {count} rows". */
  gatheredLabel?: string | undefined;
}

export type CandlestickChartProps<T extends object = object> = CandlestickChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<
  CandlestickChartOwnProps<object>,
  "index" | "idKey" | `${keyof CandlestickPrices}Key`
> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    idKey?: string | undefined;
  } & { [K in `${keyof CandlestickPrices}Key`]?: string | undefined };

const PRICE = "price";
/** About how many ticks the frame gives an axis of each size. */
const tickCounts = { sm: 3, md: 4, lg: 6 } as const;
/** The lowest part of the plot that belongs to the volume, in percent. */
const VOLUME = 20;

const box = "absolute [print-color-adjust:exact]";
const line = cn(box, "bg-(--chart-color) forced-colors:bg-[CanvasText]");
const rising = {
  candle:
    "bg-[color-mix(in_oklab,var(--chart-color)_30%,var(--card,Canvas))] shadow-[inset_0_0_0_1px_var(--chart-color)] forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
  hollow:
    "bg-card shadow-[inset_0_0_0_1px_var(--chart-color)] forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
} as const;

/** The candles or bars, and the volume below them. */
function Candles({
  periods,
  type,
  lastPrice,
}: {
  periods: readonly CandlestickPeriod[];
  type: NonNullable<CandlestickChartOwnProps["type"]>;
  lastPrice: number | null;
}) {
  const frame = useChartFrame("CandlestickChart");
  const { slot, visible, band, series } = frame;
  const drawn = visible.filter((row) => !periods[row]?.fault);
  const places = (["open", "high", "low", "close"] as const).map((key) =>
    drawn.map((row) => {
      const price = periods[row]?.[key] ?? null;
      return price === null ? null : frame.y(price);
    }),
  );
  const { values, reveal } = useChartMotion(places, {
    ref: frame.plotRef,
    series: ["open", "high", "low", "close"],
    keys: drawn.map((row) => frame.ids[row] as string),
    animate: frame.animate,
  });
  const most = Math.max(0, ...drawn.map((row) => periods[row]?.volume ?? 0));
  // Never as high as the lowest candle, whatever the axis had room for.
  const lowest = Math.max(0, ...places.flat().map((place) => place ?? 0));
  const room = Math.max(5, Math.min(VOLUME, 98 - lowest));
  const hidden = series[0]?.hidden;
  const level = lastPrice === null ? Number.NaN : frame.y(lastPrice);

  return (
    <div
      data-slot={`${slot}-candles`}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0"
      style={
        {
          "--glowyx-candle": candleWidth(band),
          ...(reveal < 1 ? { clipPath: `inset(-1rem ${round((1 - reveal) * 100)}% -1rem 0)` } : {}),
        } as CSSProperties
      }
    >
      {drawn.map((row) => {
        const { open, close, volume } = periods[row] as CandlestickPeriod;
        if (!volume || !(volume > 0)) return null;
        return (
          <span
            key={row}
            data-slot={`${slot}-volume`}
            className={cn(
              box,
              "bottom-0 bg-[color-mix(in_oklab,var(--chart-color)_35%,transparent)] forced-colors:bg-[GrayText]",
            )}
            style={{
              ...colorOf(toneStyle(isDown(open, close) ? "down" : "up").color),
              left: `calc(${round(frame.x(row))}% - var(--glowyx-candle) / 2)`,
              width: "var(--glowyx-candle)",
              height: `${round((volume / most) * room)}%`,
              minHeight: 1,
            }}
          />
        );
      })}
      {hidden || !(level >= 0 && level <= 100) ? null : (
        <span
          data-slot={`${slot}-last-line`}
          className="absolute inset-x-0 border-foreground/40 border-t border-dashed"
          style={{ top: `${round(level)}%` }}
        />
      )}
      {hidden || type === "close-line"
        ? null
        : drawn.map((row, i) => {
            const [open, high, low, close] = values.map((list) => list[i] ?? 0) as [
              number,
              number,
              number,
              number,
            ];
            const period = periods[row] as CandlestickPeriod;
            const down = isDown(period.open, period.close);
            const x = `${round(frame.x(row))}%`;
            const color = colorOf(toneStyle(down ? "down" : "up").color);
            const top = Math.min(open, close);
            return (
              <span
                key={row}
                data-slot={`${slot}-candle`}
                data-tone={down ? "down" : "up"}
                style={color}
              >
                <span
                  data-slot={`${slot}-wick`}
                  className={cn(line, "w-px")}
                  style={{
                    left: `calc(${x} - 0.5px)`,
                    top: `${round(high)}%`,
                    height: `${round(low - high)}%`,
                    minHeight: 1,
                  }}
                />
                {type === "bar" ? (
                  [open, close].map((at, end) => (
                    <span
                      // biome-ignore lint/suspicious/noArrayIndexKey: the open and the close
                      key={end}
                      data-slot={`${slot}-${end ? "close" : "open"}`}
                      className={cn(line, "-translate-y-1/2 h-0.5")}
                      style={{
                        [end ? "left" : "right"]: end
                          ? `calc(${x} - 0.5px)`
                          : `calc(100% - ${x} - 0.5px)`,
                        top: `${round(at)}%`,
                        width: "calc(var(--glowyx-candle) / 2 + 0.5px)",
                      }}
                    />
                  ))
                ) : (
                  <span
                    data-slot={`${slot}-body`}
                    className={
                      down || open === close ? line : cn(box, rising[type as keyof typeof rising])
                    }
                    style={{
                      left: `calc(${x} - var(--glowyx-candle) / 2)`,
                      width: "var(--glowyx-candle)",
                      top: `${round(top)}%`,
                      height: `${round(Math.abs(open - close))}%`,
                      minHeight: 1,
                    }}
                  />
                )}
              </span>
            );
          })}
    </div>
  );
}

const isDown = (open: number | null, close: number | null) =>
  open !== null && close !== null && close < open;

/** The last close on the axis. It gives way to the price that the pointer is on. */
function LastPrice({
  price,
  side,
  inside,
}: {
  price: number;
  side: "start" | "end";
  inside: boolean;
}) {
  const { slot, series, spanAt, ticks, y, formatValue } = useChartFrame("CandlestickChart");
  const { row } = useChartActive("CandlestickChart");
  const at = y(price);
  const span = row === null ? null : spanAt(0, row);
  if (series[0]?.hidden || !(at >= 0 && at <= 100)) return null;
  if (span && !inside && Math.abs(y(span.to) - at) < 12) return null;
  const left = side === "start";
  return (
    <div
      aria-hidden="true"
      data-slot={`${slot}-last`}
      className="pointer-events-none relative mt-2 mb-(--chart-foot) min-h-0 [grid-area:plot]"
    >
      <span
        data-slot={`${slot}-last-price`}
        className={cn(
          "absolute -translate-y-1/2 whitespace-nowrap rounded-sm border border-foreground/40 bg-card px-1 font-medium text-foreground tabular-nums [print-color-adjust:exact]",
          inside ? (left ? "right-0" : "left-0") : left ? "right-full mr-1" : "left-full ml-1",
        )}
        style={{
          top: inside
            ? `${round(at)}%`
            : besideTicks(
                at,
                ticks.map(({ place }) => place),
              ),
        }}
      >
        <bdi>{formatValue(price, 0)}</bdi>
      </span>
    </div>
  );
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function CandlestickChart(
  {
    data,
    index,
    idKey,
    openKey = "open",
    highKey = "high",
    lowKey = "low",
    closeKey = "close",
    volumeKey,
    type = "candle",
    indexScale = "label",
    averages = [],
    lastPrice = true,
    baseline = "data",
    volumeFormat = { notation: "compact", maximumFractionDigits: 1 },
    priceLabel = "Price",
    openLabel = "Open",
    highLabel = "High",
    lowLabel = "Low",
    closeLabel = "Close",
    volumeLabel = "Volume",
    changeLabel = "Change",
    faultLabel = "High is below low",
    gatheredLabel = "{from} to {to}, {count} rows",
    noValueLabel = "No data",
    guide = "both",
    format,
    axisFormat,
    locale: givenLocale,
    timeZone = "UTC",
    range: givenRange,
    defaultRange = null,
    onRangeChange,
    annotations = [],
    value,
    defaultValue,
    onValueChange,
    indexLabel,
    text,
    valueAxis = {},
    group: shares = true,
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(givenLocale);
  const panel = useContext(ChartPanelContext);
  const group = useContext(ChartGroupContext);
  // Held here and not in the frame: how many rows show decides how many of them one candle stands for.
  const [range, setRange] = useOwnState<ChartRange>(
    givenRange !== undefined ? givenRange : (panel?.range ?? (shares ? group?.range : undefined)),
    defaultRange,
    (next) => {
      onRangeChange?.(next);
      panel?.onRangeChange?.(next);
      if (shares) group?.onRangeChange?.(next);
    },
  );

  // Held here as well: the frame has a candle's first row, and the picked one may be any of its rows.
  const picks = value !== undefined || defaultValue !== undefined || onValueChange !== undefined;
  const [picked, setPicked] = useOwnState(value, defaultValue ?? null, onValueChange);

  const closeOnly = type === "close-line";
  const prices = data.map(
    (row): CandlestickPrices => ({
      open: readValue(row, openKey),
      high: readValue(row, highKey),
      low: readValue(row, lowKey),
      close: readValue(row, closeKey),
      volume: volumeKey === undefined ? null : readValue(row, volumeKey),
    }),
  );
  const raw = data.map((row) => (row as Record<string, unknown>)[index] as TimeValue);
  const names = data.map((row) => labelOf(row, index));
  const read = raw.map((at) =>
    // A row called 7 is no moment in 1970.
    indexScale === "label" && typeof at === "number" ? null : readTime(at, timeZone),
  );
  const dated = read.every((at, i) => at !== null && (i === 0 || at >= (read[i - 1] ?? at)));
  const times = dated ? (read as number[]) : null;
  const byName = indexScale === "label";
  const { size, periods, shown, labels, short, placed, nameless } = candlestickView({
    prices,
    names,
    read,
    times,
    byName,
    closeOnly,
    range,
    annotations,
    gatheredLabel,
    locale,
    timeZone,
  });
  const ids = data.map((row, i) => (idKey === undefined ? (names[i] ?? "") : labelOf(row, idKey)));
  const rows = periods.map((period, i) => ({
    at: byName ? (short.get(i) ?? labels[i]) : raw[period.from],
    id: ids[period.from],
  }));
  /** A picked row is in the candle that has it. */
  const pickedRow = picked === null ? -1 : ids.indexOf(picked);

  const { reach, digits } = candlestickReach(
    shown.map((i) => periods[i] as CandlestickPeriod),
    {
      closeOnly,
      // Given a format, the data has no say in it, and the ticks of the axis still have to differ.
      prices: format ? [] : prices,
      baseline,
      volume: volumeKey !== undefined,
      ticks: valueAxis.ticks ?? tickCounts[props.size ?? "md"],
    },
  );
  const fixed = { minimumFractionDigits: digits, maximumFractionDigits: digits };
  const written = format ?? fixed;
  // As many digits on the axis as the price has that stands on it, or it would need more room than the axis.
  const least = Math.max(
    digits,
    new Intl.NumberFormat("en-US", written).resolvedOptions().maximumFractionDigits ?? 0,
  );
  const closes = prices.map((row) => (candlestickFault(row, closeOnly) ? null : row.close));
  // Over all rows, those before the range too, so that zooming in changes no average.
  const lines = averages.map((average) => {
    const all = movingAverage(closes, average.size);
    return periods.map(({ from, to }) => lastOf(all.slice(from, to + 1)));
  });
  const values = [periods.map(({ fault, close }) => (fault ? null : close)), ...lines];
  const last = lastPrice ? lastOf(closes) : null;

  // Words.
  const price = exactFormat(
    prices.flatMap(({ open, close }) => [open, close]),
    locale,
    written,
  );
  const percent = new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 2,
    signDisplay: "exceptZero",
  });
  const changeOf = ({ open, close }: CandlestickPrices) =>
    open && close !== null ? percent.format((close - open) / Math.abs(open)) : null;
  const say = (number: number | null, how = price) => (number === null ? null : how.format(number));
  const amount = new Intl.NumberFormat(locale, volumeFormat);
  const facts = [openLabel, highLabel, lowLabel, closeLabel, changeLabel];
  if (volumeKey !== undefined) facts.push(volumeLabel);
  /** What stands behind each of `facts`, or null. */
  const wordsOf = (period: CandlestickPeriod, volumes = amount) => [
    say(period.open),
    say(period.high),
    say(period.low),
    say(period.close),
    period.fault === "order" ? faultLabel : changeOf(period),
    say(period.volume, volumes),
  ];

  const numbers = new Intl.NumberFormat(locale);
  const side = valueAxis.side ?? "start";
  const convert = (next: ChartRange, how: (at: number, end: 0 | 1) => number): ChartRange =>
    next && byName ? [how(next[0], 0), how(next[1], 1)] : next;

  const chart = (
    <ChartFrame
      {...props}
      ref={ref}
      slot="candlestick-chart"
      data={rows}
      index={"at" as never}
      idKey={"id" as never}
      indexScale={indexScale}
      indexTicks={nameless ? undefined : [...short.values()]}
      rowText={(row) => labels[row] ?? ""}
      mode="band"
      series={[
        {
          key: PRICE as never,
          label: priceLabel,
          color: closeOnly ? "var(--chart-1)" : toneStyle("neutral").color,
          swatch: closeOnly ? "line" : "bar",
        },
        ...averages.map((average, i) => ({
          key: `average-${i}` as never,
          label: average.label,
          color: `var(--chart-${[3, 5, 2, 4, 1][i % 5]})`,
        })),
      ]}
      values={values}
      reach={reach}
      baseline={baseline}
      format={written}
      axisFormat={
        axisFormat ?? { ...written, minimumFractionDigits: least, maximumFractionDigits: least }
      }
      locale={givenLocale}
      timeZone={timeZone}
      guide={guide}
      valueAxis={valueAxis}
      group={shares}
      annotations={placed}
      text={text}
      noValueLabel={noValueLabel}
      value={
        picks
          ? pickedRow < 0
            ? picked
            : ids[periods[Math.floor(pickedRow / size)]?.from ?? 0]
          : undefined
      }
      onValueChange={picks ? setPicked : undefined}
      range={convert(range, (at) => Math.floor(at / size))}
      onRangeChange={(next) =>
        setRange(
          convert(next, (at, end) => Math.min(data.length - 1, at * size + (end ? size - 1 : 0))),
        )
      }
      details={(row, places) => {
        const words = wordsOf(periods[row] as CandlestickPeriod);
        const has = facts.flatMap((label, i) => (words[i] ? [{ label, text: words[i] }] : []));
        const own = has.length > 0 ? has : [{ label: priceLabel, text: noValueLabel }];
        return [
          ...(places.includes(0) ? own : []).map((fact) => ({
            ...fact,
            key: fact.label,
            value: null,
          })),
          ...averages.map(({ label }, i) => {
            const value = lines[i]?.[row] ?? null;
            const text = say(value) ?? noValueLabel;
            return { key: `average-${i}`, label, value, text, series: i + 1 };
          }),
        ];
      }}
      summaryText={summarizeSeries(labels, [{ label: closeLabel }], values, {
        formatValue: price.format,
        text,
      })}
      table={
        // Above that the frame has a line for each series, since nobody would read them all.
        periods.length > 500
          ? undefined
          : {
              head: [indexLabel ?? index, ...facts, ...averages.map(({ label }) => label)],
              rows: periods.map((period, i) => {
                const words = wordsOf(period, numbers);
                return {
                  header: labels[i] ?? "",
                  cells: [
                    ...facts.map((_, fact) => words[fact] ?? noValueLabel),
                    ...lines.map((list) => say(list[i] ?? null) ?? noValueLabel),
                  ],
                };
              }),
            }
      }
    >
      <ChartPlot>
        <Candles periods={periods} type={type} lastPrice={last} />
        {closeOnly ? <ChartLines keys={[PRICE]} /> : null}
        {averages.length > 0 ? (
          <ChartLines keys={averages.map((_, i) => `average-${i}`)} strokeWidth={1.5} />
        ) : null}
      </ChartPlot>
      {last === null ? null : (
        <LastPrice
          price={last}
          side={side}
          inside={valueAxis.hidden === true || valueAxis.placement === "inside"}
        />
      )}
      {children}
    </ChartFrame>
  );
  // The frame counts candles, and the others count rows. It hears of their range through this chart alone.
  const own = { range: undefined, onRangeChange: undefined };
  return (
    <ChartPanelContext.Provider value={panel && { ...panel, ...own }}>
      <ChartGroupContext.Provider value={group && { ...group, ...own }}>
        {chart}
      </ChartGroupContext.Provider>
    </ChartPanelContext.Provider>
  );
});

/** Open, high, low and close of each period, as candles, as bars or as one line. */
export const CandlestickChart = Chart as unknown as <T extends object>(
  props: CandlestickChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
