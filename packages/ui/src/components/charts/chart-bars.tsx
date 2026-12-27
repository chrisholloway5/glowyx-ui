"use client";

import { cn } from "cn";
import type { CSSProperties } from "react";
import { shownSeries, useChartFrame } from "../../hooks/chart-context.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { longestText } from "../../lib/chart-axis-math.js";
import { type ChartTone, type FillStyle, toneStyle } from "../../lib/chart-marks.js";
import type { StackSpan } from "../../lib/chart-shapes.js";
import { colorOf, round } from "../../lib/chart-utils.js";

export type ChartBarLabels = "none" | "outside" | "inside" | "auto";

export interface ChartBarsProps {
  /** The keys of the series to draw. Default all that show. */
  keys?: readonly string[] | undefined;
  /**
   * Beside each other; on one another ("stacked"), for which the frame or the bars need `spans`; or all from the baseline in
   * the same place, the last in front ("overlaid"), such as two distributions with a "soft" fill. Default "grouped".
   */
  layout?: "grouped" | "stacked" | "overlaid" | undefined;
  /** For each of the drawn series one for each row of the data: bars that don't start at zero. Default the frame's. */
  spans?: readonly (readonly (StackSpan | null)[])[] | undefined;
  /** At most 3rem wide; 0.5rem; or the whole band. Default "auto". */
  barSize?: "auto" | "thin" | "full" | undefined;
  /** The pattern of the series, its full colour, or a tint with an edge. Default "pattern". */
  fill?: "pattern" | "solid" | "soft" | undefined;
  /** Pixels between the bars of two rows with `barSize="full"`. A narrow bar keeps three quarters of itself. Default 1. */
  gap?: number | undefined;
  /**
   * The value at a bar's end: beyond it, in it where it fits, or in it where it fits and else beyond. The parts of a stack
   * have room only within. Default "none".
   */
  labels?: ChartBarLabels | undefined;
  /** What a label says. Default the value. `series` is the place among all series, `row` that in the data. */
  labelText?: ((series: number, row: number) => string) | undefined;
  /** Colours a bar by what it means, in place of its series. */
  toneAt?: ((series: number, row: number) => ChartTone | null) | undefined;
  /** Lets the bars of a row stand back. */
  dim?: ((row: number) => boolean) | undefined;
}

const percent = (n: number) => `${round(n)}%`;
/** How thick a bar gets, upright and level, and all bars of a row together in percent of their band. */
const sizes = {
  auto: {
    column: "var(--glowyx-bar-chart-bar-width,3rem)",
    row: "var(--glowyx-bar-chart-bar-height,1.5rem)",
    share: 0.8,
  },
  thin: { column: "0.5rem", row: "0.5rem", share: 0.8 },
  full: { column: null, row: null, share: 1 },
} as const;

const plainFills: Partial<Record<NonNullable<ChartBarsProps["fill"]>, string>> = {
  solid: "bg-(--chart-color)",
  soft: "bg-[color-mix(in_oklab,var(--chart-color)_30%,transparent)] shadow-[inset_0_0_0_1.5px_var(--chart-color)]",
};

/** Rounded at the end that says the value, and at both where the bar floats. */
const corner = "var(--glowyx-chart-bar-radius, calc(var(--radius)/4))";
function cornersOf(upright: boolean, down: boolean, outer: boolean, floats: boolean): string {
  const [end, start] = [outer ? corner : "0", floats ? corner : "0"];
  // From the top left, clockwise.
  const [far, near] = down ? [start, end] : [end, start];
  return upright ? `${far} ${far} ${near} ${near}` : `${near} ${far} ${far} ${near}`;
}

export interface ChartBarLabelProps {
  /** Where the row stands along the index axis, as CSS: "calc(12.5% + 1rem)". */
  at: string;
  /** The two ends of the bar in percent, the value's last. */
  from: number;
  to: number;
  text: string;
  /** Default "outside". One "inside" isn't shown where the bar is too short for it. */
  placement?: Exclude<ChartBarLabels, "none"> | undefined;
  /** The room along the index axis, as CSS length in `cqi` of the plot. A text that needs more isn't shown. */
  room?: string | undefined;
}

/** One text at the end of one bar. It finds its side by CSS, so the server's page is right, too. */
export function ChartBarLabel({
  at,
  from,
  to,
  text,
  placement = "outside",
  room,
}: ChartBarLabelProps) {
  const { slot, orientation } = useChartFrame("ChartBarLabel");
  const length = Math.abs(to - from);
  const upright = orientation === "vertical";
  // On the screen: to the right in a horizontal chart, down in a vertical one.
  const back = to < from;
  let style: CSSProperties;
  if (upright) {
    // Up by its own height of 1rem and a little, or into the bar.
    const beyond = back ? "-1rem - 2px" : "2px";
    const within = back ? "2px" : "-1rem - 2px";
    const step = back ? "1rem + 4px" : "-1rem - 4px";
    const shift =
      placement === "outside"
        ? beyond
        : placement === "inside"
          ? within
          : // A long enough bar turns the first part into millions of pixels, and a short one into less than none.
            back
            ? `${beyond} + clamp(0px, (${percent(length)} - 1.5rem) * 9999, ${step})`
            : `${beyond} + clamp(${step}, (1.5rem - ${percent(length)}) * 9999, 0px)`;
    style = {
      left: at,
      top: `clamp(0px, ${percent(to)} + ${shift}, 100% - 1rem)`,
      translate: "-50% 0",
      maxWidth: room
        ? `clamp(0px, (${room} - ${longestText([text]) + 0.5}ch) * 9999, 20rem)`
        : undefined,
      // One that a short bar can't hold would lie on its neighbour's.
      maxHeight:
        placement === "inside" ? `clamp(0px, (${percent(length)} - 1rem) * 9999, 1rem)` : undefined,
    };
  } else {
    const beyond = back ? "-100% - 4px" : "4px";
    const within = back ? "4px" : "-100% - 4px";
    const fits = `(${round(length)}cqi - 100% - 12px) * 9999`;
    const shift =
      placement === "outside"
        ? beyond
        : placement === "inside"
          ? within
          : back
            ? `clamp(-100% - 4px, ${fits}, 4px)`
            : `clamp(-100% - 4px, -1 * ${fits}, 4px)`;
    style = {
      top: at,
      left: percent(to),
      // Never out of the plot.
      translate: `max(-${round(to)}cqi, min(${shift}, ${round(100 - to)}cqi - 100%)) -50%`,
      maxWidth:
        placement === "inside"
          ? `clamp(0px, (${round(length)}cqi - ${longestText([text]) + 0.75}ch) * 9999, 20rem)`
          : undefined,
    };
  }
  return (
    <span
      data-slot={`${slot}-bar-label`}
      aria-hidden="true"
      className="pointer-events-none absolute flex h-4 items-center justify-center overflow-hidden whitespace-nowrap rounded-xs bg-card/85 text-foreground tabular-nums leading-4 [print-color-adjust:exact]"
      style={style}
      suppressHydrationWarning
    >
      <bdi data-slot={`${slot}-bar-label-text`} className="px-0.5" suppressHydrationWarning>
        {text}
      </bdi>
    </span>
  );
}

/** Bars for the rows of a chart in mode "band", upright or level: beside each other, stacked or floating. */
export function ChartBars({
  keys,
  layout = "grouped",
  spans,
  barSize = "auto",
  fill = "pattern",
  gap = 1,
  labels = "none",
  labelText,
  toneAt,
  dim,
}: ChartBarsProps) {
  const frame = useChartFrame("ChartBars");
  const { slot, visible } = frame;
  const upright = frame.orientation === "vertical";
  const stacked = layout === "stacked";
  // All bars of a row have one place.
  const shared = layout !== "grouped";
  const series = shownSeries(frame, keys, "ChartBars");
  const spanOf = (s: number, row: number) => {
    const item = series[s];
    return item ? (spans ? (spans[s]?.[row] ?? null) : frame.spanAt(item.index, row)) : null;
  };
  const edges = (end: "from" | "to") =>
    series.map(({ axis }, s) =>
      visible.map((row) => {
        const span = spanOf(s, row);
        return span && frame.y(span[end], axis);
      }),
    );
  const { values, reveal } = useChartMotion([...edges("from"), ...edges("to")], {
    ref: frame.plotRef,
    series: ["from", "to"].flatMap((end) => series.map(({ key }) => `${end} ${key}`)),
    keys: visible.map((row) => frame.ids[row] as string),
    animate: frame.animate,
  });

  const { [upright ? "column" : "row"]: most, share } = sizes[barSize];
  const count = shared ? 1 : Math.max(1, series.length);
  const texts: (ChartBarLabelProps & { id: string })[] = [];

  const rows = visible.map((row, i) => {
    // Its own stretch, which on an axis of bins needn't be as wide as the next one's.
    const { from: left, to: right } = frame.extent(row);
    const at = (left + right) / 2;
    const band = right - left;
    const group = band * share;
    // In a stack only the two outermost ends are ends of anything.
    let highest = -1;
    let lowest = -1;
    if (stacked) {
      series.forEach((_, s) => {
        const span = spanOf(s, row);
        if (!span || span.from === span.to) return;
        if (span.to > span.from) highest = s;
        else lowest = s;
      });
    }
    const bars = series.map((item, s) => {
      const span = spanOf(s, row);
      const start = values[s]?.[i] ?? null;
      const end = values[series.length + s]?.[i] ?? null;
      // A missing bar keeps its place, so the bars beside it keep their width and side.
      if (!span || start === null || end === null) return shared ? null : <span key={item.key} />;
      const rest = frame.y(frame.base(item.axis), item.axis);
      const from = rest + (start - rest) * reveal;
      const to = rest + (end - rest) * reveal;
      const down = span.to < span.from;
      const tone = toneAt?.(item.index, row);
      const style: FillStyle = tone ? toneStyle(tone) : item;
      const floats = !stacked && Math.abs(start - rest) > 1e-6;
      const zero = span.from === span.to;
      if (labels !== "none" && (!zero || !stacked)) {
        const text = labelText
          ? labelText(item.index, row)
          : frame.formatValue(frame.values[item.index]?.[row] ?? span.to - span.from, item.index);
        const place = (s - (count - 1) / 2) * (shared ? 0 : 1);
        const share = `${round(group / count)}%`;
        const slotWidth = most
          ? `min(${share}, ${most} + var(--glowyx-bar-chart-gap,0.125rem))`
          : share;
        texts.push({
          id: `${row} ${item.key}`,
          at: place ? `calc(${percent(at)} + ${place} * ${slotWidth})` : percent(at),
          from,
          to,
          text,
          // Beyond its end the next part begins.
          placement: stacked ? "inside" : labels,
          room: `${round(band / count)}cqi`,
        });
      }
      return (
        <span
          key={item.key}
          data-slot={`${slot}-bar`}
          data-series={item.key}
          data-sign={down ? "negative" : "positive"}
          data-tone={tone ?? undefined}
          className={cn(
            "[print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText]",
            (tone ? undefined : plainFills[fill]) ?? style.fill,
            // Borders have a size of their own, and a zero draws nothing.
            zero && "border-0 bg-none forced-colors:border-0",
            shared && "col-start-1 row-start-1",
            stacked && !zero && "ring-1 ring-card",
            // The edge at the baseline holds it, because borders can make a small bar longer than its value.
            "relative",
            upright
              ? down
                ? "self-start"
                : "self-end"
              : down
                ? "justify-self-end"
                : "justify-self-start",
            item.dimmed && "opacity-20",
          )}
          style={{
            ...colorOf(style.color),
            borderRadius: cornersOf(
              upright,
              down,
              !stacked || s === highest || s === lowest,
              floats,
            ),
            ...(upright
              ? {
                  [down ? "top" : "bottom"]: percent(down ? from : 100 - from),
                  height: percent(Math.abs(to - from)),
                  minHeight: zero ? undefined : 2,
                }
              : {
                  [down ? "right" : "left"]: percent(down ? 100 - from : from),
                  width: percent(Math.abs(to - from)),
                  minWidth: zero ? undefined : 2,
                }),
          }}
        />
      );
    });
    const [start, room] = [at - group / 2, group];
    // Bars that fill their bands leave a seam, of which each gives half.
    const seam = barSize === "full" && gap > 0 ? `min(${gap}px, ${percent(room / 4)})` : null;
    const place = (side: "left" | "top", length: "width" | "height") => ({
      [side]: seam ? `calc(${percent(start)} + ${seam} / 2)` : percent(start),
      [length]: seam ? `calc(${percent(room)} - ${seam})` : percent(room),
    });
    return (
      <div
        key={row}
        data-slot={`${slot}-group`}
        // Plots don't mirror, and a grid would.
        dir="ltr"
        // Equal tracks, whatever their bars' borders take: a wider bar would look like more.
        className={cn(
          "pointer-events-none absolute grid gap-(--glowyx-bar-chart-gap,--spacing(0.5)) transition-opacity duration-150 motion-reduce:transition-none",
          upright
            ? "inset-y-0 grid-flow-col grid-rows-1 justify-center"
            : "inset-x-0 grid-cols-1 content-center",
          dim?.(row) && "opacity-30",
        )}
        style={
          upright
            ? {
                ...place("left", "width"),
                gridAutoColumns: `minmax(0.125rem, ${most ?? "1fr"})`,
              }
            : {
                ...place("top", "height"),
                gridAutoRows: `minmax(0.125rem, ${most ?? "1fr"})`,
              }
        }
      >
        {bars}
      </div>
    );
  });

  return (
    <div data-slot={`${slot}-bars`} aria-hidden="true" className="absolute inset-0">
      {rows}
      {texts.map(({ id, ...label }) => (
        <ChartBarLabel key={id} {...label} />
      ))}
    </div>
  );
}
