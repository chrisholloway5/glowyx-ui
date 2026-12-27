"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
} from "react";
import {
  type ChartFrameView,
  type ChartGivenDetail,
  useChartActive,
  useChartFrame,
} from "../../hooks/chart-context.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { longestText } from "../../lib/chart-axis-math.js";
import { seriesStyle, shadeOf, toneStyle } from "../../lib/chart-marks.js";
import { summarizeSeries } from "../../lib/chart-summary.js";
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

// Physical sides: text-left, left-0, border-l. A plot runs from left to right on every page, and so do the headings over its rows.

export interface LollipopChartOwnProps<T extends object = object>
  // There is one series: nothing to name or to switch off.
  extends Omit<
    ChartBaseProps<T>,
    "legend" | "legendPlacement" | "hiddenSeries" | "defaultHiddenSeries" | "onHiddenSeriesChange"
  > {
  /** One row for each dot, in the order to show them. The chart doesn't sort. */
  data: readonly T[];
  /** The field that names the rows. */
  index: LabelKey<T>;
  /** The field with their numbers. */
  valueKey: NumericKey<T>;
  /** What the numbers are, for the tooltip, the slider and the table. Default "Value". */
  valueLabel?: string | undefined;
  /** Any CSS colour. Default the first chart colour. */
  color?: string | undefined;
  /** Where the stems begin, such as an average. A line runs through the chart there. Default 0. */
  from?: number | undefined;
  /** The name of that line. Default its number. */
  fromLabel?: string | undefined;
  /** The field with a start for each row, in place of `from`. */
  fromKey?: NumericKey<T> | undefined;
  /** The name of the difference from the start, for tooltip, slider and table. Default "Difference". */
  differenceLabel?: string | undefined;
  /** Without stems it is a dot plot: only the places count, and the axis may begin above zero. Default true. */
  stem?: boolean | undefined;
  /** Whether the axis of a dot plot has zero, or fits the data. With stems it always has their start. Default "zero". */
  baseline?: "zero" | "data" | undefined;
  /** A field whose text puts rows together under a heading, in the order in which it first comes. */
  groupKey?: LabelKey<T> | undefined;
  /** What the headings are, for tooltip, slider and table. Default the field's name. */
  groupLabel?: string | undefined;
  /** "horizontal" has the rows below each other, and is as high as they need. Default "horizontal". */
  orientation?: "horizontal" | "vertical" | undefined;
  /** 10, 14 or 20px, or as wide as the number in it ("value"). Default "md". */
  dot?: "sm" | "md" | "lg" | "value" | undefined;
  /** The number beyond the dot, where it has room and isn't in it. Default "end". */
  labels?: "none" | "end" | undefined;
  /** The rows that stand out, by their text in the index field or by `idKey`. The others turn grey. */
  highlight?: string | readonly string[] | undefined;
  /** One colour, two for above and below the start, or one for each row. Default "series". */
  colorBy?: "series" | "sign" | "row" | undefined;
}

export type LollipopChartProps<T extends object = object> = LollipopChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<
  LollipopChartOwnProps<object>,
  "index" | "valueKey" | "fromKey" | "groupKey" | "idKey"
> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    valueKey: string;
    fromKey?: string | undefined;
    groupKey?: string | undefined;
    idKey?: string | undefined;
  };

const diameters = { sm: 10, md: 14, lg: 20, value: 20 } as const;
/** In rem, a row of dots. */
const rowHeights = { sm: 1.5, md: 1.75, lg: 2.25 } as const;
const HEADING = 2.25;
/** The air for a number above the highest dot, as a share of the values' reach: a low plot needs more of it. */
const airs = { sm: 0.25, md: 0.14, lg: 0.08 } as const;

/** What the marks have to know beside the frame. Lists have one entry for each row of the frame. */
interface Look {
  /** Where each stem begins. Null where the row has no start of its own. */
  starts: readonly (number | null)[];
  colors: readonly string[];
  lit: readonly boolean[];
  /** The heading that stands in the place of a row. */
  headings: readonly (string | undefined)[];
  grouped: boolean;
  stem: boolean;
  dot: NonNullable<ErasedProps["dot"]>;
  labels: boolean;
  /** The row's band, where the frame doesn't draw it: in one with groups. */
  band: boolean;
  noValueLabel: string;
}

const percent = (n: number) => `${round(n)}%`;
const centred = "absolute -translate-x-1/2 -translate-y-1/2";

/** One row's stem and dot, from `start` to `end` in percent of the value axis. */
function Mark({
  row,
  start,
  end,
  look,
  active = false,
}: {
  row: number;
  start: number;
  end: number;
  look: Look;
  active?: boolean | undefined;
}) {
  const { slot, orientation, band, x, values, formatValue } = useChartFrame("LollipopChart");
  const level = orientation === "horizontal";
  const { dot, stem } = look;
  const color = look.colors[row] as string;
  const lit = look.lit[row];
  const inside = dot === "value";
  const text = formatValue(values[0]?.[row] ?? 0, 0);
  // Upright rows can be narrower than a dot.
  const size = level
    ? `${diameters[dot]}px`
    : `clamp(4px, ${round(band * 0.9)}cqi, ${diameters[dot]}px)`;
  // A dot with a number covers the stem's end, and how wide it gets only the browser knows.
  const edge = inside ? "0px" : `${size} / 2`;
  const [along, length, across, thick] = level
    ? (["left", "width", "top", "height"] as const)
    : (["top", "height", "left", "width"] as const);
  const shade = shadeOf(color, 0);
  const dotStyle: CSSProperties = {
    [along]: percent(end),
    [across]: percent(x(row)),
    ...(inside
      ? {
          background: shade.fill,
          color: shade.text,
          // Near the left end it stays off the names, and still lies over its place.
          ...(level ? { translate: `max(-50%, -${round(Math.max(0, end))}cqi - 8px) -50%` } : {}),
        }
      : { width: size, height: size }),
  };
  return (
    <>
      {stem ? (
        <span
          data-slot={`${slot}-stem`}
          className={cn(
            "absolute [print-color-adjust:exact] forced-colors:bg-[CanvasText]",
            level ? "-translate-y-1/2" : "-translate-x-1/2",
            active || lit
              ? "bg-(--chart-color)"
              : "bg-[color-mix(in_oklab,var(--chart-color)_45%,transparent)]",
          )}
          style={{
            [along]: end < start ? `calc(${percent(end)} + ${edge})` : percent(start),
            [length]: `max(0px, ${percent(Math.abs(end - start))} - ${edge})`,
            [across]: percent(x(row)),
            [thick]: lit ? 3 : 2,
          }}
        />
      ) : null}
      <span
        data-slot={`${slot}-dot`}
        className={cn(
          centred,
          "rounded-full [print-color-adjust:exact]",
          inside
            ? "flex h-5 min-w-5 items-center justify-center px-1.5 font-medium tabular-nums leading-none forced-color-adjust-none"
            : "bg-(--chart-color) forced-colors:bg-[CanvasText]",
          active
            ? "shadow-[0_0_0_8px_color-mix(in_oklch,var(--chart-color)_20%,transparent)] forced-colors:outline-2 forced-colors:outline-[CanvasText] forced-colors:outline-offset-2 print:hidden"
            : "ring-1 ring-card",
        )}
        style={dotStyle}
      >
        {inside ? (
          <bdi
            data-slot={`${slot}-dot-text`}
            className="overflow-hidden whitespace-nowrap leading-4"
            style={
              level
                ? undefined
                : {
                    maxWidth: `clamp(0px, (${round(band)}cqi - ${text.length}ch - 12px) * 9999, 20rem)`,
                  }
            }
            suppressHydrationWarning
          >
            {text}
          </bdi>
        ) : null}
      </span>
    </>
  );
}

/** The number beyond a dot. One that would reach out of the plot, or over its neighbour's, isn't there. */
function EndLabel({
  row,
  end,
  back,
  look,
}: {
  row: number;
  end: number;
  back: boolean;
  look: Look;
}) {
  const { slot, orientation, band, x, values, formatValue } = useChartFrame("LollipopChart");
  const level = orientation === "horizontal";
  const text = formatValue(values[0]?.[row] ?? 0, 0);
  const clear = diameters[look.dot] / 2 + 4;
  const wide = `${longestText([text]) + 0.5}ch`;
  const room = level ? `${round(end)}cqi + 8px - ${clear}px` : `${round(band)}cqi`;
  return (
    <span
      data-slot={`${slot}-value`}
      className={cn(
        "absolute overflow-hidden whitespace-nowrap text-foreground tabular-nums leading-4 [text-shadow:0_0_2px_var(--card),0_0_2px_var(--card)]",
        look.lit[row] && "font-semibold",
      )}
      style={{
        [level ? "left" : "top"]: percent(end),
        [level ? "top" : "left"]: percent(x(row)),
        translate: level
          ? `${back ? `calc(-100% - ${clear}px)` : `${clear}px`} -50%`
          : `-50% ${back ? `${clear}px` : `calc(-100% - ${clear}px)`}`,
        maxWidth: level && !back ? undefined : `clamp(0px, (${room} - ${wide}) * 9999, 20rem)`,
      }}
      suppressHydrationWarning
    >
      <bdi suppressHydrationWarning>{text}</bdi>
    </span>
  );
}

/** A row from edge to edge, as the frame marks the one that is on or picked where the reader walks rows. */
function Band({ row, picked = false }: { row: number; picked?: boolean | undefined }) {
  const { slot, extent } = useChartFrame("LollipopChart");
  const { from, to } = extent(row);
  return (
    <span
      data-slot={`${slot}-${picked ? "selected" : "band"}`}
      className={cn(
        "absolute inset-x-0 [print-color-adjust:exact] forced-colors:border-[CanvasText]",
        picked
          ? "border-foreground/60 border-y-[1.5px] bg-foreground/6"
          : "border-foreground/20 border-y bg-foreground/2 print:hidden",
      )}
      style={{ top: percent(from), height: percent(to - from) }}
    />
  );
}

/** The row one is on, drawn once more: its stem in full, its dot with a halo. */
function Active({ look }: { look: Look }) {
  const frame = useChartFrame("LollipopChart");
  const { row } = useChartActive("LollipopChart");
  const value = row === null ? null : (frame.values[0]?.[row] ?? null);
  if (row === null || value === null) return null;
  return (
    <div
      data-slot={`${frame.slot}-active`}
      aria-hidden="true"
      className="absolute inset-0"
      style={colorOf(look.colors[row] as string)}
    >
      {look.band ? <Band row={row} /> : null}
      <Mark
        row={row}
        start={frame.y(look.starts[row] ?? value)}
        end={frame.y(value)}
        look={look}
        active
      />
    </div>
  );
}

function Lollipops(look: Look) {
  const frame = useChartFrame("LollipopChart");
  const { slot, orientation, visible, ids, picked, values, x, y } = frame;
  const level = orientation === "horizontal";
  const { starts, headings, grouped, noValueLabel } = look;
  const rows = visible.filter((row) => headings[row] === undefined);
  const places = rows.map((row) => values[0]?.[row] ?? null);
  const { values: drawn, reveal } = useChartMotion(
    [
      places.map((value, i) => (value === null ? null : y(starts[rows[i] as number] ?? value))),
      places.map((value) => (value === null ? null : y(value))),
    ],
    {
      ref: frame.plotRef,
      series: ["from", "to"],
      keys: rows.map((row) => ids[row] as string),
      animate: frame.animate,
    },
  );
  const pickedRow =
    grouped && picked !== null ? rows.find((row) => ids[row] === picked) : undefined;

  return (
    <div data-slot={`${slot}-rows`} aria-hidden="true" className="absolute inset-0">
      {pickedRow === undefined ? null : <Band row={pickedRow} picked />}
      {visible.map((row) =>
        headings[row] === undefined ? null : (
          <span
            key={row}
            data-slot={`${slot}-heading`}
            className="absolute truncate border-border border-b pb-0.5 text-left font-medium text-foreground leading-4"
            style={{
              top: percent(x(row)),
              left: "calc(var(--chart-gutter) * -1)",
              width: "calc(100% + var(--chart-gutter))",
              translate: "0 -25%",
            }}
          >
            <bdi>{headings[row]}</bdi>
          </span>
        ),
      )}
      {rows.map((row, i) => {
        const value = places[i] ?? null;
        const at = percent(x(row));
        const own = starts[row] ?? null;
        const start = drawn[0]?.[i] ?? 0;
        const end = start + ((drawn[1]?.[i] ?? start) - start) * reveal;
        // It ends at the dot, and so never runs through its number.
        const reaches = Math.min(100, Math.max(0, end));
        const line = look.stem ? null : (
          <span
            data-slot={`${slot}-hairline`}
            className={cn(
              "absolute border-input border-dotted forced-colors:border-[GrayText]",
              level ? "left-0 border-t" : "bottom-0 border-l",
            )}
            style={
              level
                ? { top: at, width: percent(reaches) }
                : { left: at, height: percent(100 - reaches) }
            }
          />
        );
        if (value === null) {
          return (
            <span key={row} data-slot={`${slot}-row`} className="contents">
              {level ? (
                <span
                  data-slot={`${slot}-missing`}
                  className="absolute whitespace-nowrap text-muted-foreground"
                  // Off the axis at the left, on every page.
                  style={{ top: at, left: percent(y(own ?? frame.base())), translate: "8px -50%" }}
                >
                  {noValueLabel}
                </span>
              ) : null}
            </span>
          );
        }
        return (
          <span
            key={row}
            data-slot={`${slot}-row`}
            data-highlighted={look.lit[row] ? "" : undefined}
            className="contents"
            style={colorOf(look.colors[row] as string)}
          >
            {line}
            <Mark row={row} start={start} end={end} look={look} />
            {look.labels ? (
              <EndLabel
                row={row}
                end={end}
                back={look.stem && own !== null && value < own}
                look={look}
              />
            ) : null}
          </span>
        );
      })}
      <Active look={look} />
    </div>
  );
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function LollipopChart(
  {
    data,
    index,
    valueKey,
    valueLabel = "Value",
    color,
    from = 0,
    fromLabel,
    fromKey,
    differenceLabel = "Difference",
    stem = true,
    baseline = "zero",
    groupKey,
    groupLabel = groupKey,
    orientation = "horizontal",
    dot = "md",
    labels = "end",
    highlight,
    colorBy = "series",
    indexAxis,
    annotations = [],
    text,
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const { size = "md", format, idKey, indexLabel = index, noValueLabel = "No data" } = props;
  const locale = useFormatLocale(props.locale);
  const level = orientation === "horizontal";

  // Level, each group begins with a row for its heading. Upright, the axis below writes the names of the groups.
  let rows = data;
  const headings: (string | undefined)[] = [];
  if (groupKey !== undefined) {
    const groups = new Map<string, object[]>();
    for (const row of data) {
      const name = labelOf(row, groupKey);
      const group = groups.get(name);
      if (group) group.push(row);
      else groups.set(name, [row]);
    }
    rows = [...groups].flatMap(([name, group]) => {
      if (level) headings.push(name);
      headings.push(...group.map(() => undefined));
      return level ? [{}, ...group] : group;
    });
  }
  const grouped = level && groupKey !== undefined;

  const values = rows.map((row) => readValue(row, valueKey));
  const starts = rows.map((row, i) =>
    headings[i] === undefined ? (fromKey === undefined ? from : readValue(row, fromKey)) : null,
  );
  const measured = fromKey !== undefined || from !== 0;
  const picked = highlight === undefined ? null : new Set([highlight].flat());
  const lit = rows.map((row) => picked?.has(labelOf(row, idKey ?? index)) ?? false);
  const series = seriesStyle(0, color);
  const colors = rows.map((_, i) => {
    if (picked && !lit[i]) return toneStyle("neutral").color;
    if (colorBy === "row") return seriesStyle(i).color;
    if (colorBy === "series") return series.color;
    const above = (values[i] ?? 0) - (starts[i] ?? from);
    return above === 0 ? toneStyle("neutral").color : toneStyle(above > 0 ? "up" : "down").color;
  });

  const number = exactFormat(values, locale, format);
  const differences = values.map((value, i) => {
    const start = starts[i] ?? null;
    return value === null || start === null ? null : value - start;
  });
  const signed = exactFormat(differences, locale, { ...format, signDisplay: "exceptZero" });
  const write = (value: number | null | undefined, how: Intl.NumberFormat) =>
    value === null || value === undefined ? noValueLabel : how.format(value);

  // Room for the numbers beyond the dots: beside the plot at the right, and on the axis everywhere else.
  const longest = longestText(values.map((value) => write(value, number)));
  const beyond = labels === "end" && dot !== "value";
  const known = values.filter((value): value is number => value !== null);
  const reached = stem ? [...known, ...starts.filter((start) => start !== null)] : known;
  const reach: number[] = [];
  if (beyond && known.length > 0) {
    const [low, high] = [Math.min(...reached), Math.max(...reached)];
    const air = (high - low) * (level ? 0.08 + longest * 0.035 : airs[size]);
    if (!level) reach.push(high + air);
    if (stem && differences.some((difference) => (difference ?? 0) < 0)) reach.push(low - air);
  }

  const details = (row: number): ChartGivenDetail[] => [
    {
      key: valueKey,
      label: valueLabel,
      value: values[row] ?? null,
      text: write(values[row], number),
      series: colorBy === "series" ? 0 : undefined,
    },
    ...(measured && differences[row] !== null
      ? [
          {
            key: "difference",
            label: differenceLabel,
            value: differences[row] ?? null,
            text: write(differences[row], signed),
          },
        ]
      : []),
    ...(groupKey === undefined
      ? []
      : [
          {
            key: "group",
            label: groupLabel ?? groupKey,
            value: null,
            text: labelOf(rows[row] ?? {}, groupKey),
          },
        ]),
  ];

  // The reader walks the dots, and never a heading. The cursor asks for the marks that the frame of this render made.
  let view: ChartFrameView | undefined;
  const heading = HEADING / rowHeights[size];
  const real = rows.flatMap((_, i) => (headings[i] === undefined ? [i] : []));

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot="lollipop-chart"
      data={rows}
      index={index as never}
      idKey={idKey as never}
      series={[{ key: valueKey as never, label: valueLabel, color }]}
      values={[values]}
      spans={() => [
        values.map((value, i) =>
          value === null ? null : { from: stem ? (starts[i] ?? value) : value, to: value },
        ),
      ]}
      mode="band"
      swatch="dot"
      orientation={orientation}
      rowHeight={(row) => rowHeights[size] * (headings[row] === undefined ? 1 : heading)}
      gutters={
        level ? { end: beyond ? longest : dot === "value" ? Math.ceil(longest / 2) : 1 } : undefined
      }
      baseline={stem ? (measured ? "data" : "zero") : baseline}
      reach={reach}
      indexAxis={groupKey === undefined || level ? indexAxis : { ...indexAxis, group: groupKey }}
      annotations={
        fromKey === undefined && from !== 0
          ? [
              { type: "line", axis: "value", at: from, label: fromLabel, dash: false },
              ...annotations,
            ]
          : annotations
      }
      activeDots={false}
      details={details}
      text={text}
      summaryText={summarizeSeries(
        real.map((i) => labelOf(rows[i] as object, index)),
        [{ label: valueLabel }],
        [real.map((i) => values[i] ?? null)],
        {
          formatValue: number.format,
          text: {
            // Rows in a ranking have no first and no last.
            change: "{series}: highest {highest} at {highestAt}, lowest {lowest} at {lowestAt}.",
            ...text,
          },
        },
      )}
      table={{
        head: [
          ...(groupKey === undefined ? [] : [groupLabel ?? groupKey]),
          indexLabel,
          valueLabel,
          ...(measured ? [differenceLabel] : []),
        ],
        rows: real.map((i) => {
          const row = rows[i] as object;
          const [header = "", ...cells] = [
            ...(groupKey === undefined ? [] : [labelOf(row, groupKey)]),
            labelOf(row, index),
            write(values[i], number),
            ...(measured ? [write(differences[i], signed)] : []),
          ];
          return { header, cells };
        }),
      }}
      marks={
        grouped
          ? (frame) => {
              view = frame;
              return frame.visible.flatMap((row) =>
                headings[row] === undefined
                  ? [
                      {
                        id: frame.ids[row] ?? "",
                        row,
                        ...frame.point(row, values[row] ?? starts[row] ?? frame.base()),
                      },
                    ]
                  : [],
              );
            }
          : undefined
      }
      cursor={
        grouped
          ? {
              locate: ({ y, height }) => {
                let nearest: number | null = null;
                let least = Number.POSITIVE_INFINITY;
                view?.marks?.forEach((mark, i) => {
                  const away = Math.abs(mark.y - (y / height) * 100);
                  if (away < least) [nearest, least] = [i, away];
                });
                return nearest;
              },
            }
          : undefined
      }
    >
      <ChartPlot>
        <Lollipops
          starts={starts}
          colors={colors}
          lit={lit}
          headings={headings}
          grouped={grouped}
          stem={stem}
          dot={dot}
          labels={beyond}
          band={grouped && !["none", "value"].includes(props.guide ?? "index")}
          noValueLabel={noValueLabel}
        />
      </ChartPlot>
      {children}
    </ChartFrame>
  );
});

/** Values as dots on thin stems, or as dots alone: a ranking of many rows that stays light. */
export const LollipopChart = Chart as unknown as <T extends object>(
  props: LollipopChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
