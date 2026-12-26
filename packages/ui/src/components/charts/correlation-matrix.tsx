"use client";

import { type ForwardedRef, forwardRef, useMemo, useRef } from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { colorSteps } from "../../lib/chart-color-scale.js";
import { seriesStyle } from "../../lib/chart-marks.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { round } from "../../lib/chart-utils.js";
import { strengthOrder } from "../../lib/correlations.js";
import { ChartFigure, type ChartFigureProps } from "./chart-figure.js";
import { ChartScaleLegend } from "./chart-scale-legend.js";
import type { MatrixCell } from "./matrix-cells.js";
import { MatrixPlot, type MatrixPointer } from "./matrix-plot.js";

/** Two measures and how strongly they move together. */
export interface CorrelationPair {
  /** Their names. */
  first: string;
  second: string;
  /** From -1 to 1, or null where nobody knows. */
  value: number | null;
  /** The value as it is written, or `noValueLabel`. */
  text: string;
  /** One of `strengthLabels`, and "" without a value. */
  strength: string;
  /** How many rows it was worked out from, where `counts` says so. */
  count: number | undefined;
  /** Whether it may be chance, by `significant`. */
  chance: boolean;
}

export interface CorrelationMatrixOwnProps extends Omit<ChartFigureProps, "animate" | "format"> {
  /** The measures. */
  names: readonly string[];
  /** A row for each measure with its correlation to each other one, -1 to 1, and null where nobody knows. One half will do. */
  matrix: readonly (readonly (number | null)[])[];
  /** The half below the diagonal, the one above, or both, which say the same twice. Default "lower". */
  part?: "lower" | "upper" | "full" | undefined;
  /** A filled cell, a circle that grows with the strength, or the number alone. Default "cell". */
  mark?: "cell" | "circle" | "number" | undefined;
  /** Whether numbers are written in the cells. "auto" does where they fit, with fewer than twelve measures. Default "auto". */
  showValues?: "auto" | "always" | "never" | undefined;
  /** Whether each measure's tie to itself has a cell, which is always 1. Default false. */
  diagonal?: boolean | undefined;
  /** The order of `names`, or related measures side by side. Default "data". */
  order?: "data" | "strength" | undefined;
  /** False for each pair that may be chance: its cell is faded and has a question mark. */
  significant?: readonly (readonly (boolean | null)[])[] | undefined;
  /** How many rows each pair was worked out from, for tooltip and slider. */
  counts?: readonly (readonly number[])[] | undefined;
  /** Default 2. */
  digits?: number | undefined;
  /** Whether the steps of colour are explained below. Default true. */
  legend?: boolean | undefined;
  /** The picked pair as "first:second", in the order of `names`. With it or `onValueChange` pairs can be picked. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  /** Called with the picked pair, and with null when it is pressed again. */
  onValueChange?: ((value: string | null, pair: CorrelationPair | null) => void) | undefined;
  /** The words for up to 0.1, 0.4, 0.7 and 1, on either side of 0. Default "none", "weak", "medium" and "strong". */
  strengthLabels?:
    | readonly [none: string, weak: string, medium: string, strong: string]
    | undefined;
  /** With places for {first} and {second}. Default "{first} and {second}". */
  pairLabel?: string | undefined;
  /** What the slider says. Default "Price and Rating: 0.62, medium, 140 rows, May be chance". */
  pairText?: ((pair: CorrelationPair) => string) | undefined;
  /** With a place for {count}. Default "{count} rows". */
  countLabel?: string | undefined;
  /** Default "May be chance". */
  chanceLabel?: string | undefined;
  /**
   * The summary for screen readers, with places for {highest}, {highestAt}, {lowest} and {lowestAt}. Default "Highest:
   * {highest} for {highestAt}. Lowest: {lowest} for {lowestAt}."
   */
  extremesLabel?: string | undefined;
  /** The button below. Default "Select {name}" and "Deselect {name}". */
  actionText?: ((name: string, picked: boolean) => string) | undefined;
  /** What stands there before a pair was pointed at. Default "Point at a cell to select it". */
  hintLabel?: string | undefined;
}

export type CorrelationMatrixProps = CorrelationMatrixOwnProps &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

const slot = "correlation-matrix";

/** The width of a cell that it doesn't grow past, in rem. */
const cellSizes = { sm: 1.75, md: 2.5, lg: 3.5 } as const;
/** From so many measures on, numbers in every cell would be a wall of digits. */
const MANY = 12;

// Always from -1 to 1. A scale that fits the data would give 0.2 the strongest colour when nothing is stronger.
const scale = colorSteps([], {
  type: "diverging",
  domain: [-1, 1],
  thresholds: [-0.7, -0.4, -0.1, 0.1, 0.4, 0.7],
});

const faded = (fill: string) => `color-mix(in oklab, ${fill} 35%, var(--card, Canvas))`;

/** From which width of a cell matrix-cells writes a text of so many letters, with a hair more. */
const roomFor = (letters: number) =>
  letters <= 5 ? 2.8 : letters <= 6 ? 3.3 : letters <= 8 ? 4.3 : 6.3;

const defaultStrengths = ["none", "weak", "medium", "strong"] as const;

const sayPair = (
  { value, text, strength, count, chance }: CorrelationPair,
  name: string,
  countText: (count: number) => string,
  chanceLabel: string,
) =>
  `${name}: ${[
    text,
    ...(value === null ? [] : [strength]),
    ...(count === undefined ? [] : [countText(count)]),
    ...(chance ? [chanceLabel] : []),
  ].join(", ")}`;

/** How strongly each pair of measures moves together, from -1 to 1. */
export const CorrelationMatrix = forwardRef<HTMLElement, CorrelationMatrixProps>(
  function CorrelationMatrix(
    {
      names,
      matrix,
      part = "lower",
      mark = "cell",
      showValues = "auto",
      diagonal = false,
      order = "data",
      significant,
      counts,
      digits = 2,
      legend = true,
      value: givenValue,
      defaultValue,
      onValueChange,
      strengthLabels = defaultStrengths,
      pairLabel = "{first} and {second}",
      pairText,
      countLabel = "{count} rows",
      chanceLabel = "May be chance",
      extremesLabel = "Highest: {highest} for {highestAt}. Lowest: {lowest} for {lowestAt}.",
      actionText = (name, picked) => `${picked ? "Deselect" : "Select"} ${name}`,
      hintLabel = "Point at a cell to select it",
      size = "md",
      locale: givenLocale,
      indexLabel = "Measure",
      noValueLabel = "No data",
      ...props
    },
    ref: ForwardedRef<HTMLElement>,
  ) {
    const locale = useFormatLocale(givenLocale);
    const pointer = useRef<MatrixPointer | null>(null);
    const n = names.length;

    const view = useMemo(() => {
      const places = Math.min(20, Math.max(0, Math.round(digits) || 0));
      const number = new Intl.NumberFormat(locale, {
        minimumFractionDigits: places,
        maximumFractionDigits: places,
      });
      const valueAt = (i: number, j: number) => {
        // One half of a matrix says all there is to say.
        const value = matrix[i]?.[j] ?? matrix[j]?.[i] ?? null;
        if (i === j && matrix[i]?.[i] === undefined) return 1;
        // Past an end by more than float noise it is no correlation.
        if (value === null || !(Math.abs(value) <= 1 + 1e-9)) return null;
        return Math.min(1, Math.max(-1, value));
      };
      const chanceAt = (i: number, j: number) =>
        valueAt(i, j) !== null && (significant?.[i]?.[j] ?? significant?.[j]?.[i]) === false;
      // Plus 0 turns -0 into 0: nobody wants to read "-0.00".
      const write = (value: number) => number.format(Number(value.toFixed(places)) + 0);
      const sorted =
        order === "strength" ? strengthOrder(n, valueAt) : Array.from({ length: n }, (_, i) => i);

      const cellAt = (row: number, column: number): MatrixCell | null => {
        if (row === column && !diagonal) return null;
        const [i, j] = [sorted[row] as number, sorted[column] as number];
        const value = valueAt(i, j);
        const step = scale.stepOf(value);
        if (value === null || step === null) return { missing: true };
        const fill = scale.colors[step] as string;
        const chance = chanceAt(i, j);
        return {
          fill: chance ? faded(fill) : fill,
          onFill: chance ? "var(--foreground, CanvasText)" : scale.onColors[step],
          // Forced colours know nothing of faded ones, and neither do all eyes.
          text: chance ? `${write(value)}?` : write(value),
          size: Math.max(0.15, Math.sqrt(Math.abs(value))),
        };
      };
      const marks = Array.from({ length: n * n }, (_, place) => place).filter((place) => {
        const [row, column] = [Math.floor(place / n), place % n];
        return part === "lower" ? column < row : part === "upper" ? column > row : column !== row;
      });
      return {
        valueAt,
        chanceAt,
        write,
        cellAt,
        places: marks,
        rows: sorted.map((i) => ({ id: `${i}`, label: names[i] as string })),
        /** The two measures of each mark, by their places in `names`: the lower one first, whatever half it is in. */
        pairs: marks.map((place) => {
          const [i, j] = [sorted[Math.floor(place / n)] as number, sorted[place % n] as number];
          return [Math.min(i, j), Math.max(i, j), i > j] as const;
        }),
      };
    }, [names, n, matrix, part, diagonal, order, significant, digits, locale]);
    const { valueAt, chanceAt, write, cellAt, places, rows, pairs } = view;
    // The other half says the same again, but the cursor has to know the two apart.
    const items = useMemo(
      () =>
        pairs.map(
          ([i, j, second]) => `${names[i]}:${names[j]}${part === "full" && second ? " again" : ""}`,
        ),
      [pairs, part, names],
    );

    const nameOf = (i: number, j: number) =>
      fillTemplate(pairLabel, { first: names[i] as string, second: names[j] as string });
    const countText = (count: number) =>
      fillTemplate(countLabel, { count: new Intl.NumberFormat(locale).format(count) });
    const textOf = (i: number, j: number) => {
      const value = valueAt(i, j);
      return value === null ? noValueLabel : write(value);
    };
    const pairAt = (index: number): CorrelationPair => {
      const [i, j] = pairs[index] ?? [0, 0];
      const value = valueAt(i, j);
      const step = scale.stepOf(value);
      return {
        first: names[i] as string,
        second: names[j] as string,
        value,
        text: textOf(i, j),
        strength: step === null ? "" : (strengthLabels[Math.abs(step - 3)] as string),
        count: counts?.[i]?.[j] ?? counts?.[j]?.[i],
        chance: chanceAt(i, j),
      };
    };
    const nameAt = (index: number) => {
      const [i, j] = pairs[index] ?? [0, 0];
      return nameOf(i, j);
    };
    const idAt = (index: number) => {
      const [i, j] = pairs[index] ?? [0, 0];
      return `${names[i]}:${names[j]}`;
    };

    const [picked, setPicked] = useOwnState(givenValue, defaultValue ?? null, undefined);
    const canPick =
      givenValue !== undefined || defaultValue !== undefined || onValueChange !== undefined;

    const all = names.map((_, i) => names.map((_, j) => valueAt(i, j)));
    const known = all.flatMap((list, i) =>
      list.flatMap((value, j) => (i < j && value !== null ? [{ value, i, j }] : [])),
    );
    const highest = known.reduce((most, pair) => (pair.value > most.value ? pair : most), {
      value: Number.NEGATIVE_INFINITY,
      i: 0,
      j: 0,
    });
    const lowest = known.reduce(
      (least, pair) => (pair.value < least.value ? pair : least),
      highest,
    );
    const missing = known.length * 2 < n * (n - 1);
    const mayBeChance = known.some(({ i, j }) => chanceAt(i, j));

    const written =
      n < MANY && showValues !== "never" && !(mark === "circle" && showValues === "auto");
    // As wide as "-0.62" needs it.
    const cell = Math.max(
      cellSizes[size],
      written ? roomFor((digits > 0 ? 3 : 2) + digits + (mayBeChance ? 1 : 0)) : 0,
    );
    // With the gaps between them, and the room around the matrix for the outline of a cell.
    const cells = round(n * (cell + 0.125) + 0.25);

    return (
      <ChartFigure
        {...props}
        ref={ref}
        slot={slot}
        empty={known.length === 0}
        summaryText={
          known.length > 1
            ? fillTemplate(extremesLabel, {
                highest: write(highest.value),
                highestAt: nameOf(highest.i, highest.j),
                lowest: write(lowest.value),
                lowestAt: nameOf(lowest.i, lowest.j),
              })
            : undefined
        }
        table={{
          head: [indexLabel, ...names],
          rows: names.map((name, i) => ({
            header: name,
            cells: names.map((_, j) => textOf(i, j)),
          })),
        }}
        handle={{
          label: props.label,
          rows: names,
          values: names.map((_, j) => all.map((list) => list[j] ?? null)),
          visible: names.map((_, i) => i),
          series: names.map((name, i) => ({
            ...seriesStyle(i),
            key: name,
            label: name,
            index: i,
            hidden: false,
            dimmed: false,
            muted: false,
            axis: "start",
            swatch: "cell",
          })),
          show: (row) => pointer.current?.show(pairs.findIndex(([i, j]) => i === row || j === row)),
          hide: () => pointer.current?.hide(),
        }}
      >
        <MatrixPlot
          {...{ slot, rows, cellAt, part, mark, items, places, nameAt, actionText, hintLabel }}
          label={props.label}
          columns={rows}
          // In a right-to-left page "-0.58" would turn into "0.58-", and "0.26?" into "?0.26".
          className="[&_[data-slot=correlation-matrix-value]]:[unicode-bidi:plaintext]"
          showValues={
            n >= MANY && showValues === "auto" && mark !== "number" ? "never" : showValues
          }
          cellRatio={Math.max(1, round(cell / cellSizes[size]))}
          maxWidth={
            part === "full"
              ? `calc(min(33cqi, ${round(Math.max(...names.map((name) => name.length)) * 0.47 + 0.5)}rem) + ${cells}rem)`
              : // The names take a quarter of it, and 5rem at least.
                `max(${round(cells / 0.75)}rem, ${cells + 5}rem)`
          }
          textAt={(index) => {
            const pair = pairAt(index);
            return pairText?.(pair) ?? sayPair(pair, nameAt(index), countText, chanceLabel);
          }}
          tooltipAt={(index) => {
            const { value, text, strength, count, chance } = pairAt(index);
            const step = scale.stepOf(value);
            const notes = [
              ...(count === undefined ? [] : [countText(count)]),
              ...(chance ? [chanceLabel] : []),
            ];
            return {
              title: nameAt(index),
              rows: [
                step === null
                  ? { label: text, value: "" }
                  : { label: strength, value: text, color: scale.colors[step], swatch: "cell" },
              ],
              note: notes.length > 0 ? notes.join(" · ") : undefined,
            };
          }}
          isPicked={picked === null ? undefined : (index) => idAt(index) === picked}
          onPick={
            canPick
              ? (index) => {
                  const next = idAt(index) === picked ? null : idAt(index);
                  setPicked(next);
                  onValueChange?.(next, next === null ? null : pairAt(index));
                }
              : undefined
          }
          pointer={pointer}
        />
        {legend ? (
          <ChartScaleLegend
            slot={`${slot}-legend`}
            scale={scale}
            format={(edge) => new Intl.NumberFormat(locale).format(edge)}
            noValue={missing}
            noValueLabel={noValueLabel}
          />
        ) : null}
        {legend && mayBeChance ? (
          <span
            data-slot={`${slot}-chance`}
            className="flex min-w-0 items-center gap-1.5 text-muted-foreground"
          >
            <span
              aria-hidden="true"
              data-slot={`${slot}-chance-swatch`}
              className="flex h-4 min-w-4 shrink-0 items-center justify-center rounded-[calc(var(--radius)/4)] text-foreground leading-none [print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText]"
              style={{ background: faded(scale.colors[6] as string) }}
            >
              ?
            </span>
            <span data-slot={`${slot}-chance-label`} className="wrap-anywhere min-w-0">
              {chanceLabel}
            </span>
          </span>
        ) : null}
      </ChartFigure>
    );
  },
);
