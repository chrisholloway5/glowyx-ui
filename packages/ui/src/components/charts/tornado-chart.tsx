"use client";

import { type ForwardedRef, forwardRef, type ReactElement, type RefAttributes } from "react";
import { shownSeries, useChartFrame } from "../../hooks/chart-context.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { centredInside } from "../../lib/chart-axis-math.js";
import type { StackSpan } from "../../lib/chart-shapes.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import {
  exactFormat,
  type LabelKey,
  labelOf,
  type NumericKey,
  readValue,
  round,
} from "../../lib/chart-utils.js";
import { ChartBarLabel, ChartBars } from "./chart-bars.js";
import { type ChartBaseProps, ChartFrame, type ChartFrameText, ChartPlot } from "./chart-frame.js";

/** The words the chart writes itself, for another language. Places in braces are filled in. */
export interface TornadoChartText extends ChartFrameText {
  /** Names the distance between the two results. Default "Span". */
  span: string;
  /** The summary. Default "{base} is {value}. {name} matters most, with a span of {span}." */
  most: string;
}

const english = {
  span: "Span",
  most: "{base} is {value}. {name} matters most, with a span of {span}.",
} satisfies Partial<TornadoChartText>;

export interface TornadoChartOwnProps<T extends object = object>
  extends Omit<
    ChartBaseProps<T>,
    "timeZone" | "rowWidth" | "range" | "defaultRange" | "onRangeChange" | "text"
  > {
  /** One row for each assumption, in any order. */
  data: readonly T[];
  /** The field that names the assumptions. */
  index: LabelKey<T>;
  /** The field with the result when the assumption is low. */
  lowKey: NumericKey<T>;
  /** The field with the result when it is high. */
  highKey: NumericKey<T>;
  /** The result when every assumption is as expected. */
  base: number;
  /** Default "Base". */
  baseLabel?: string | undefined;
  /** Default "Low" and "High". */
  lowLabel?: string | undefined;
  highLabel?: string | undefined;
  /** The fields with what was assumed, as text: "3%" and "7%". */
  lowInputKey?: LabelKey<T> | undefined;
  highInputKey?: LabelKey<T> | undefined;
  /** The widest span on top, or the rows as given. Default "span". */
  sort?: "span" | "none" | undefined;
  /** Writes the results themselves, or how far they are from the base. Default "result". */
  measure?: "result" | "change" | undefined;
  /** Most rows. Of more, those with the widest spans stay, and a line below counts the others. Default 10. */
  limit?: number | undefined;
  /** That line. Default "{count} more with a smaller span". */
  otherLabel?: string | undefined;
  /** At the ends of the bars: the results, or what was assumed. Default "results". */
  labels?: "none" | "results" | "inputs" | undefined;
  /** The ends of the axis, or where the furthest result is. Two that are as far from the base put it in the middle. */
  min?: number | undefined;
  max?: number | undefined;
  text?: Partial<TornadoChartText> | undefined;
}

export type TornadoChartProps<T extends object = object> = TornadoChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<
  TornadoChartOwnProps<object>,
  "index" | "lowKey" | "highKey" | "lowInputKey" | "highInputKey" | "idKey"
> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    lowKey: string;
    highKey: string;
    lowInputKey?: string | undefined;
    highInputKey?: string | undefined;
    idKey?: never | undefined;
  };

type Pair = readonly [low: number | null, high: number | null];

/** A minus sign: beside a plus the hyphen of most languages is short and low. */
const minus = (text: string) => text.replace("-", "\u2212");

/** Between the two results, or from the base to the only one. */
function spanOf([low, high]: Pair, base: number): number | null {
  if (low === null && high === null) return null;
  return Math.abs((high ?? base) - (low ?? base));
}

/** Both halves of each row, their labels, and the line where they meet. */
function Halves({
  base,
  textAt,
}: {
  base: number;
  textAt: ((series: number, row: number) => string) | null;
}) {
  const frame = useChartFrame("TornadoChart");
  const { slot, visible, values, y, extent, ids } = frame;
  const shown = shownSeries(frame, undefined, "TornadoChart");
  const valueAt = (s: number, row: number) => values[s]?.[row] ?? null;
  /** The half that would lie under the other one: both are on one side of the base, and this one ends first. */
  const nearest = (row: number) => {
    const [a, b] = shown.map(({ index }) => (valueAt(index, row) ?? base) - base);
    if (!a || !b || a > 0 !== b > 0) return -1;
    return shown[Math.abs(a) < Math.abs(b) ? 0 : 1]?.index ?? -1;
  };
  const spansOf = (inFront: boolean) =>
    shown.map(({ index }) =>
      ids.map((_, row) => ((nearest(row) === index) === inFront ? frame.spanAt(index, row) : null)),
    );
  const { values: ends, reveal } = useChartMotion(
    shown.map(({ index }) =>
      visible.map((row) => {
        const value = valueAt(index, row);
        return value === null ? null : y(value);
      }),
    ),
    {
      ref: frame.plotRef,
      series: shown.map(({ key }) => key),
      keys: visible.map((row) => ids[row] ?? ""),
      animate: frame.animate,
    },
  );
  const middle = y(base);

  return (
    <>
      <ChartBars layout="overlaid" spans={spansOf(false)} />
      <ChartBars layout="overlaid" spans={spansOf(true)} barSize="thin" />
      <span
        data-slot={`${slot}-base`}
        aria-hidden="true"
        className="pointer-events-none absolute -top-2 bottom-0 w-0.5 -translate-x-1/2 bg-foreground [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
        style={{ left: `${round(middle)}%` }}
      />
      {textAt
        ? visible.flatMap((row, i) => {
            const { from, to } = extent(row);
            const placeOf = (s: number) => {
              const end = ends[s]?.[i] ?? null;
              return end === null ? null : middle + (end - middle) * reveal;
            };
            const near = nearest(row);
            return shown.map(({ index, key }, s) => {
              const end = placeOf(s);
              const text = textAt(index, row);
              // One that is the base has no bar to stand at.
              if (end === null || !text || valueAt(index, row) === base) return null;
              const inFront = near === index;
              return (
                <ChartBarLabel
                  key={`${row} ${key}`}
                  at={`${round((from + to) / 2)}%`}
                  // Beside a half in front goes on the other one, whose label needs its own room.
                  from={inFront ? (placeOf(1 - s) ?? middle) : middle}
                  to={end}
                  text={text}
                  placement={inFront ? "inside" : "outside"}
                />
              );
            });
          })
        : null}
    </>
  );
}

/** The base in words, above its line. */
function BaseName({ base, text }: { base: number; text: string }) {
  const { slot, y } = useChartFrame("TornadoChart");
  const at = y(base);
  return (
    <div
      data-slot={`${slot}-above-plot`}
      aria-hidden="true"
      className="@container relative h-5 [grid-area:above]"
    >
      <span
        data-slot={`${slot}-base-label`}
        dir="auto"
        className="pointer-events-none absolute top-0 max-w-full truncate rounded-sm bg-foreground px-1.5 font-medium text-background tabular-nums leading-5 [print-color-adjust:exact] forced-colors:border"
        style={{ left: `${round(at)}%`, translate: `${centredInside(at)} 0` }}
        suppressHydrationWarning
      >
        {text}
      </span>
    </div>
  );
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function TornadoChart(
  {
    data,
    index,
    lowKey,
    highKey,
    base: given,
    baseLabel = "Base",
    lowLabel = "Low",
    highLabel = "High",
    lowInputKey,
    highInputKey,
    sort = "span",
    measure = "result",
    limit = 10,
    otherLabel = "{count} more with a smaller span",
    labels = "results",
    min,
    max,
    text: ownText,
    format,
    locale: givenLocale,
    indexLabel,
    noValueLabel = "No data",
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(givenLocale);
  const text = { ...english, ...ownText };
  const change = measure === "change";
  // From here on all values are as the axis has them.
  const base = change ? 0 : given;
  const read = (row: object, key: string) => {
    const value = readValue(row, key);
    return value === null || !change ? value : value - given;
  };
  const all = data.map((row, place) => {
    const pair: Pair = [read(row, lowKey), read(row, highKey)];
    return { row, place, pair, span: spanOf(pair, base) };
  });
  const bySpan = [...all].sort((a, b) => (b.span ?? -1) - (a.span ?? -1));
  const kept = bySpan.slice(0, Math.max(1, limit));
  const rows = sort === "span" ? kept : kept.sort((a, b) => a.place - b.place);
  const others = all.length - rows.length;

  const values = [0, 1].map((s) => rows.map(({ pair }) => pair[s] ?? null));
  const results = all.flatMap(({ pair }) => pair.filter((value) => value !== null));
  const shownResults = values.flat().filter((value) => value !== null);
  const [least, most] = [Math.min(base, ...shownResults), Math.max(base, ...shownResults)];
  // The numbers at the outer ends need some of the plot.
  const air = labels === "none" ? 0 : (most - least) * 0.12;

  const signs = change ? ({ ...format, signDisplay: "exceptZero" } as const) : format;
  const number = exactFormat([...results, base], locale, signs);
  const plain = exactFormat([...results, base], locale, format);
  const textOf = (value: number | null) =>
    value === null ? noValueLabel : minus(number.format(value));
  const spanText = (span: number | null) => (span === null ? noValueLabel : plain.format(span));
  const baseText = minus(plain.format(given));
  const inputKeys = [lowInputKey, highInputKey];
  const inputOf = (row: object, s: number) => {
    const key = inputKeys[s];
    return key ? labelOf(row, key) : "";
  };
  const names = [lowLabel, highLabel];
  const first = bySpan[0];

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot="tornado-chart"
      data={rows.map(({ row }) => row)}
      index={index as never}
      series={[
        { key: "low" as never, label: lowLabel },
        { key: "high" as never, label: highLabel },
      ]}
      values={values}
      spans={(shown): (StackSpan | null)[][] =>
        shown.map((s) =>
          rows.map(({ pair }) => {
            const to = pair[s] ?? null;
            return to === null ? null : { from: base, to };
          }),
        )
      }
      mode="band"
      orientation="horizontal"
      swatch="bar"
      baseline="data"
      reach={[base, ...(least < base ? [least - air] : []), ...(most > base ? [most + air] : [])]}
      min={min === undefined ? undefined : Math.min(min, least)}
      max={max === undefined ? undefined : Math.max(max, most)}
      format={signs}
      locale={givenLocale}
      noValueLabel={noValueLabel}
      text={ownText}
      details={(row) => {
        const item = rows[row];
        if (!item) return [];
        return [
          ...item.pair.map((value, s) => {
            const input = inputOf(item.row, s);
            return {
              key: s === 0 ? "low" : "high",
              label: input ? `${names[s]} (${input})` : (names[s] ?? ""),
              value,
              text: textOf(value),
              series: s,
            };
          }),
          {
            key: "span",
            label: text.span,
            value: item.span,
            text: spanText(item.span),
            total: true,
          },
        ];
      }}
      table={{
        head: [indexLabel ?? index, lowLabel, highLabel, text.span],
        // All of them, those that aren't drawn too.
        rows: (sort === "span" ? bySpan : all).map(({ row, pair, span }) => ({
          header: labelOf(row, index),
          cells: [
            ...pair.map((value, s) => {
              const input = inputOf(row, s);
              return `${textOf(value)}${input ? ` (${input})` : ""}`;
            }),
            spanText(span),
          ],
        })),
        foot: { header: baseLabel, cells: [baseText, baseText, ""] },
      }}
      summaryText={
        first &&
        fillTemplate(text.most, {
          base: baseLabel,
          value: baseText,
          name: labelOf(first.row, index),
          span: spanText(first.span),
        })
      }
    >
      <BaseName base={base} text={`${baseLabel} ${baseText}`} />
      <ChartPlot>
        <Halves
          base={base}
          textAt={
            labels === "none"
              ? null
              : (s, row) =>
                  labels === "inputs"
                    ? inputOf(rows[row]?.row ?? {}, s)
                    : textOf(values[s]?.[row] ?? null)
          }
        />
      </ChartPlot>
      {others > 0 ? (
        <p data-slot="tornado-chart-others" className="wrap-break-word pt-2 text-muted-foreground">
          {fillTemplate(otherLabel, { count: others })}
        </p>
      ) : null}
      {children}
    </ChartFrame>
  );
});

/** Which assumption matters most: the results of a low and a high guess around one base, the widest span on top. */
export const TornadoChart = Chart as unknown as <T extends object>(
  props: TornadoChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
