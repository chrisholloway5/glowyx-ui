"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef, useRef, useState } from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import { useChartCursor } from "../../hooks/use-chart-cursor.js";
import { useElementSize } from "../../hooks/use-element-size.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useHeatmapPlace } from "../../hooks/use-heatmap-place.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import type { PartProps } from "../../hooks/use-part.js";
import { formatDuration } from "../../lib/duration-format.js";
import { ChartFigure, ChartFigurePlot, type ChartFigureProps } from "./chart-figure.js";
import { ChartTooltip } from "./chart-tooltip.js";
import { MarkAction } from "./mark-action.js";

export type UptimeStatus = "up" | "degraded" | "down" | "maintenance" | "none";

export interface UptimeBarItem {
  id: string;
  /** What the bar stands for, such as "14 December". */
  label: string;
  status: UptimeStatus;
  /** How long it was not well, in minutes unless `format` says otherwise. */
  value?: number | null | undefined;
  note?: string | undefined;
}

export interface UptimeBarLabels {
  time: string;
  status: string;
  value: string;
  note: string;
  hint: string;
  select: (name: string) => string;
  deselect: (name: string) => string;
  /** The number, and as it is written in the reader's language. */
  start: (count: number, written: string) => string;
  summary: (count: number, written: string, parts: string) => string;
}

export interface UptimeBarOwnProps extends Omit<ChartFigureProps, "animate"> {
  /** Oldest first. */
  items: readonly UptimeBarItem[];
  /** The words for the states. Default "Up", "Degraded", "Down", "Maintenance" and "No data". */
  statusLabels?: Partial<Record<UptimeStatus, string>> | undefined;
  /** How many bars a narrow, a middle and a wide strip show. Default 30, 60 and 90. */
  visible?: { sm: number; md: number; lg: number } | undefined;
  /** What stands at the start for each of those widths. Default "30 days ago" and so on. */
  startLabels?: { sm: string; md: string; lg: string } | undefined;
  /** Default "Today". */
  endLabel?: string | undefined;
  /** A share that you worked out, such as "99.98% in 90 days". Default none. */
  uptimeText?: string | undefined;
  /** How strong the colours are. Default "soft". */
  variant?: "soft" | "solid" | undefined;
  /** The picked bar, by its id. With it or `onValueChange` bars can be picked. */
  value?: string | null | undefined;
  /** Default none. */
  defaultValue?: string | null | undefined;
  onValueChange?: ((value: string | null) => void) | undefined;
  /** The other words. Default English. */
  labels?: Partial<UptimeBarLabels> | undefined;
}

export type UptimeBarProps = UptimeBarOwnProps &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

const slot = "uptime-bar";
const heights = { sm: "h-6", md: "h-8", lg: "h-12" } as const;
/** As high as the strip and the line under it, without and with the button: nothing jumps when the days come. */
const emptyHeights = {
  sm: ["[&>[data-slot=uptime-bar-empty]]:min-h-13", "[&>[data-slot=uptime-bar-empty]]:min-h-24"],
  md: ["[&>[data-slot=uptime-bar-empty]]:min-h-15", "[&>[data-slot=uptime-bar-empty]]:min-h-26"],
  lg: ["[&>[data-slot=uptime-bar-empty]]:min-h-19", "[&>[data-slot=uptime-bar-empty]]:min-h-30"],
} as const;
const statuses: Record<UptimeStatus, string> = {
  up: "Up",
  degraded: "Degraded",
  down: "Down",
  maintenance: "Maintenance",
  none: "No data",
};
const words: UptimeBarLabels = {
  time: "Time",
  status: "Status",
  value: "Time affected",
  note: "Note",
  hint: "Point at a bar to select it",
  select: (name) => `Select ${name}`,
  deselect: (name) => `Deselect ${name}`,
  start: (count, written) => (count === 1 ? "1 day ago" : `${written} days ago`),
  summary: (_, written, parts) => `${written} in all: ${parts}.`,
};

const fill =
  "absolute inset-x-0 rounded-xs [print-color-adjust:exact] forced-colors:bg-[CanvasText]";
const colours = {
  soft: {
    up: "bg-success/70",
    degraded: "bg-warning/80",
    down: "bg-destructive/75",
    maintenance: "bg-info/70",
  },
  solid: {
    up: "bg-success",
    degraded: "bg-warning",
    down: "bg-destructive",
    maintenance: "bg-info",
  },
} as const;

/** Where the pieces of a state stand, so that the states differ by shape and not by colour alone. */
const shapes: Record<Exclude<UptimeStatus, "none">, readonly string[]> = {
  up: ["inset-y-0"],
  degraded: ["bottom-0 h-2/3 [clip-path:polygon(0_0,20%_0,50%_35%,80%_0,100%_0,100%_100%,0_100%)]"],
  down: ["top-0 h-[38%]", "bottom-0 h-[38%]"],
  maintenance: ["top-0 h-[18%]", "top-[27%] h-[18%]", "top-[55%] h-[18%]", "bottom-0 h-[18%]"],
};

/** A thin strip of days or checks that shows when a service was up, slow or down. */
export const UptimeBar = forwardRef<HTMLElement, UptimeBarProps>(function UptimeBar(
  {
    items,
    statusLabels,
    visible = { sm: 30, md: 60, lg: 90 },
    startLabels,
    endLabel = "Today",
    uptimeText,
    variant = "soft",
    value,
    defaultValue = null,
    onValueChange,
    labels: givenLabels,
    size = "md",
    format,
    locale: given,
    indexLabel,
    noValueLabel = "No data",
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(given);
  // The button under the chart goes with the last of the data: the focus then waits in the empty box.
  const rootRef = useRef<HTMLElement>(null);
  useFocusHandover(rootRef, items, () =>
    rootRef.current?.querySelector<HTMLElement>(`[data-slot="${slot}-empty"]`),
  );
  const labels = { ...words, ...givenLabels };
  const states = { ...statuses, none: noValueLabel, ...statusLabels };
  const count = new Intl.NumberFormat(locale);
  // A state that a server has and this chart hasn't is one that nothing is known of.
  const bars = items
    .slice(-visible.lg)
    .map((item) =>
      Object.hasOwn(statuses, item.status) ? item : { ...item, status: "none" as const },
    );

  const plotRef = useRef<HTMLDivElement>(null);
  const width = useElementSize(plotRef)?.width;
  const isMirrored = () =>
    plotRef.current !== null && getComputedStyle(plotRef.current).direction === "rtl";
  const [rem, setRem] = useState(16);
  useIsomorphicLayoutEffect(() => {
    setRem(Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
  }, [width]);
  // The same widths as the classes that hide the bars: 28rem and 42rem.
  const most = !width
    ? visible.lg
    : width < 28 * rem
      ? visible.sm
      : width < 42 * rem
        ? visible.md
        : visible.lg;
  const reach = bars.slice(-most);

  const amount = (n: number | null | undefined) =>
    typeof n !== "number" || !Number.isFinite(n)
      ? undefined
      : format
        ? new Intl.NumberFormat(locale, format).format(n)
        : formatDuration(n, { unit: "minute", locale });
  const textOf = (item: UptimeBarItem) =>
    `${item.label}: ${[states[item.status], amount(item.value), item.note].filter(Boolean).join(", ")}`;

  const [picked, setPicked] = useOwnState(value, defaultValue, onValueChange);
  const canPick = value !== undefined || onValueChange !== undefined;
  const pick = (id: string) => setPicked(id === picked ? null : id);

  const cursor = useChartCursor({
    items: reach.map((item) => item.id),
    plotRef,
    start: reach.findIndex((item) => item.id === picked),
    locate: ({ x, width }) => {
      const share = isMirrored() ? 1 - x / width : x / width;
      return Math.min(reach.length - 1, Math.max(0, Math.floor(share * reach.length)));
    },
    textAt: (i) => {
      const item = reach[i];
      return item ? textOf(item) : "";
    },
    onPick: canPick ? (i) => pick(reach[i]?.id ?? "") : undefined,
    // The newest is at the end of the page, so Left and Right swap where it runs from the right. Browsers
    // don't agree on a slider with a direction of its own.
    step: (from, key) =>
      (key === "ArrowLeft" || key === "ArrowRight") && isMirrored()
        ? from + (key === "ArrowLeft" ? 1 : -1)
        : null,
  });
  const active = cursor.active === null ? undefined : reach[cursor.active];
  const last = cursor.index === null ? undefined : reach[cursor.index];

  const found = (Object.keys(statuses) as UptimeStatus[]).flatMap((status) => {
    const n = bars.filter((item) => item.status === status).length;
    return n ? [`${count.format(n)} ${states[status]}`] : [];
  });
  const startOf = (most: number) => {
    const n = Math.min(most, bars.length);
    return labels.start(n, count.format(n));
  };
  const starts = startLabels ?? {
    sm: startOf(visible.sm),
    md: startOf(visible.md),
    lg: startOf(visible.lg),
  };
  const place = useHeatmapPlace(plotRef, `${slot}-active`, cursor.active);

  return (
    <ChartFigure
      {...props}
      ref={useMergedRefs(ref, rootRef)}
      slot={slot}
      // Nothing in it has a width of its own: in a row that doesn't stretch it would be 0 wide.
      classes={cn("w-full", emptyHeights[size][canPick ? 1 : 0])}
      empty={bars.length === 0}
      summaryText={labels.summary(
        bars.length,
        count.format(bars.length),
        new Intl.ListFormat(locale, { type: "unit" }).format(found),
      )}
      table={{
        head: [indexLabel ?? labels.time, labels.status, labels.value, labels.note],
        rows: bars.map((item) => ({
          header: item.label,
          cells: [states[item.status], amount(item.value) ?? "", item.note ?? ""],
        })),
      }}
    >
      <div data-slot={`${slot}-strip`} className={cn("flex shrink-0 flex-col", heights[size])}>
        <ChartFigurePlot slot={slot} label={props.label} cursor={cursor} plotRef={plotRef}>
          <div
            data-slot={`${slot}-bars`}
            aria-hidden="true"
            className="absolute inset-0 flex justify-end gap-0.5"
          >
            {bars.map((item, i) => {
              const age = bars.length - 1 - i;
              return (
                <span
                  key={item.id}
                  data-slot={`${slot}-bar`}
                  data-status={item.status}
                  data-active={active === item ? "" : undefined}
                  data-picked={picked === item.id ? "" : undefined}
                  className={cn(
                    // Forced colours leave no shadow, and a ring is one.
                    "pointer-events-none relative min-w-px flex-1 data-picked:ring-2 data-picked:ring-foreground forced-colors:data-picked:outline-2 forced-colors:data-picked:outline-[Highlight]",
                    item.status !== "up" && item.status !== "none" && "min-w-[3px]",
                    age >= visible.md ? "@max-2xl:hidden" : age >= visible.sm && "@max-md:hidden",
                  )}
                >
                  {active === item ? (
                    <span
                      data-slot={`${slot}-active`}
                      className="absolute inset-0 bg-foreground/15 ring-1 ring-foreground"
                    />
                  ) : null}
                  {item.status === "none" ? (
                    <span
                      data-slot={`${slot}-part`}
                      className="absolute inset-0 rounded-xs border border-muted-foreground/60 forced-colors:border-[CanvasText]"
                    />
                  ) : (
                    shapes[item.status].map((shape) => (
                      <span
                        key={shape}
                        data-slot={`${slot}-part`}
                        className={cn(fill, shape, colours[variant][item.status as "up"])}
                      />
                    ))
                  )}
                </span>
              );
            })}
          </div>
          {active && place ? (
            <ChartTooltip
              // Clear of the strip, or it would hide the bar that it speaks of.
              {...place}
              title={active.label}
              rows={[
                { label: labels.status, value: states[active.status], note: amount(active.value) },
              ]}
              note={active.note}
            />
          ) : null}
        </ChartFigurePlot>
      </div>
      <div
        data-slot={`${slot}-ends`}
        className="flex min-w-0 flex-wrap items-baseline gap-x-3 text-muted-foreground"
      >
        <span data-slot={`${slot}-start`} className="min-w-0 flex-1 wrap-anywhere">
          {/* Each in a bdi, or a page from the right begins with "days ago" and ends with the number. */}
          <bdi data-slot={`${slot}-start-sm`} className="@md:hidden" suppressHydrationWarning>
            {starts.sm}
          </bdi>
          <bdi
            data-slot={`${slot}-start-md`}
            className="@max-md:hidden @2xl:hidden"
            suppressHydrationWarning
          >
            {starts.md}
          </bdi>
          <bdi data-slot={`${slot}-start-lg`} className="@max-2xl:hidden" suppressHydrationWarning>
            {starts.lg}
          </bdi>
        </span>
        {uptimeText ? (
          <bdi
            data-slot={`${slot}-uptime`}
            // In a narrow strip a line of its own, so that the two ends keep their sides.
            className="min-w-0 wrap-anywhere text-center font-medium text-foreground @max-md:order-last @max-md:basis-full"
            // A share is written the reader's way.
            suppressHydrationWarning
          >
            {uptimeText}
          </bdi>
        ) : null}
        <span data-slot={`${slot}-end-label`} className="min-w-0 flex-1 wrap-anywhere text-end">
          <bdi>{endLabel}</bdi>
        </span>
      </div>
      {canPick ? (
        <MarkAction
          slot={`${slot}-action`}
          // Set apart, or a page from the right mixes the time with the length.
          text={last ? `\u2068${textOf(last)}\u2069` : labels.hint}
          actionLabel={
            last ? (last.id === picked ? labels.deselect : labels.select)(last.label) : undefined
          }
          onAction={last ? () => pick(last.id) : undefined}
        />
      ) : null}
    </ChartFigure>
  );
});
