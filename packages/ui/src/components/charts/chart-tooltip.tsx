"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
} from "react";
import {
  type ChartActiveView,
  type ChartDetail,
  type ChartFrameView,
  type ChartSwatchKind,
  useChartActive,
  useChartFrame,
} from "../../hooks/chart-context.js";
import { centredInside } from "../../lib/chart-axis-math.js";
import { toneStyle } from "../../lib/chart-marks.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { round } from "../../lib/chart-utils.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { ChartSwatch } from "./chart-legend.js";

// Physical sides: left-(--chart-near) right-(--chart-near) left-(--chart-left). It stands beside its mark, and a plot is never mirrored.

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

export type ChartTooltipPlacement = "beside" | "top" | "mark";

/** What a chart's `tooltip` prop takes. */
export interface ChartTooltipOptions {
  /**
   * Beside the row; along the plot's upper edge, for marks that fill the plot; or above the one mark that is meant.
   * Default "beside", and "mark" in a horizontal chart.
   */
  placement?: ChartTooltipPlacement | undefined;
  /** The series' order, the largest value first, or from the top layer of a stack down. Default "series". */
  sort?: "series" | "value" | "stack" | undefined;
  /** Adds the sum of a row, here and to what the slider says. Default false. */
  total?: boolean | undefined;
  /** The key of the series that the others are set against, in percent. */
  compare?: string | undefined;
  /**
   * Most rows. Of more, the largest stay, on an axis with small values on top the smallest, and a last line counts the
   * others. A plot under 20rem has no room for more than four. Default 8.
   */
  max?: number | undefined;
  /** Lets a click, a tap or Enter hold the tooltip, whose text can then be selected and whose links work. Default false. */
  pinnable?: boolean | undefined;
  /** Your own content, below the title in place of the rows. A component in it reads them by `useChartTooltip`. */
  content?: ReactNode | undefined;
}

/** One line of a tooltip that stands outside of a ChartFrame. */
export interface ChartTooltipItem {
  key?: string | undefined;
  label: string;
  value: ReactNode;
  color?: string | undefined;
  /** Its sample. Without one the line has none. */
  swatch?: ChartSwatchKind | undefined;
  /** The place of its series, for the sample's dash or fill. Default 0. */
  index?: number | undefined;
  note?: ReactNode | undefined;
}

export interface ChartTooltipProps extends Omit<ChartTooltipOptions, "total" | "content"> {
  /** The last line of a long list. Default "{count} more". */
  moreLabel?: string | undefined;
  /** Outside of a ChartFrame: the place it belongs to, in percent of the plot around it. */
  x?: number | undefined;
  y?: number | undefined;
  /** Pixels to keep from that place. Default 12. */
  clear?: number | undefined;
  title?: ReactNode | undefined;
  rows?: readonly ChartTooltipItem[] | undefined;
  /** A line in grey below the rows. */
  note?: ReactNode | undefined;
  /** Your own content, in place of the rows. */
  children?: ReactNode | undefined;
}

/** The change from `base` to `value` in percent with an arrow. Nothing when there is no such number: from 0, or from none. */
export function ChartTooltipDelta({
  value,
  base,
  locale,
}: {
  value: number | null;
  base: number | null;
  locale?: Intl.LocalesArgument | undefined;
}) {
  if (value === null || !base) return null;
  const change = (value - base) / Math.abs(base);
  if (!Number.isFinite(change)) return null;
  const whole = Math.round(change * 100);
  const tone = whole > 0 ? "up" : whole < 0 ? "down" : "neutral";
  return (
    <span
      data-slot="chart-tooltip-delta"
      data-tone={tone}
      className="inline-flex items-center gap-0.5 whitespace-nowrap text-muted-foreground tabular-nums"
    >
      <svg
        aria-hidden="true"
        data-slot="chart-tooltip-delta-icon"
        viewBox="0 0 8 8"
        className="size-2 shrink-0 fill-(--chart-color) forced-colors:fill-[CanvasText]"
        style={{ "--chart-color": toneStyle(tone).color } as CSSProperties}
      >
        <path d={{ up: "M4 1L7.5 7H.5Z", down: "M4 7L.5 1H7.5Z", neutral: "M1 3H7V5H1Z" }[tone]} />
      </svg>
      <bdi suppressHydrationWarning>
        {new Intl.NumberFormat(locale, { style: "percent", signDisplay: "exceptZero" }).format(
          whole / 100,
        )}
      </bdi>
    </span>
  );
}

/** One line: the sample, the name, and the value at the end. */
export function ChartTooltipRow({
  item: { label, value, color, swatch, index = 0, note },
  total = false,
  strong = false,
  minor = false,
}: {
  item: ChartTooltipItem;
  /** Whether it is the sum of the lines above. Default false. */
  total?: boolean | undefined;
  /** Whether it is the one that the pointer or the keyboard is on. Default false. */
  strong?: boolean | undefined;
  /** Whether it goes in a plot under 20rem. Default false. */
  minor?: boolean | undefined;
}) {
  return (
    <div
      data-slot="chart-tooltip-row"
      data-total={total ? "" : undefined}
      className={cn(
        "flex min-w-0 items-center justify-between gap-x-4",
        strong && "font-medium",
        minor && "@max-xs:hidden",
        total && "border-border border-t pt-1 font-medium",
      )}
    >
      <span data-slot="chart-tooltip-name" className="flex min-w-0 items-center gap-1.5">
        {swatch ? <ChartSwatch swatch={swatch} index={index} color={color} /> : null}
        <span data-slot="chart-tooltip-label" className="wrap-anywhere min-w-0">
          {label}
        </span>
      </span>
      <span
        data-slot="chart-tooltip-value"
        // A long one, such as a date in full, leaves the name some room.
        className="flex max-w-[65%] shrink-0 items-center gap-1.5 text-end tabular-nums"
      >
        <bdi>{value}</bdi>
        {note ? (
          <span data-slot="chart-tooltip-row-note" className="font-normal text-muted-foreground">
            {note}
          </span>
        ) : null}
      </span>
    </div>
  );
}

export interface ChartTooltipContent {
  title: string;
  rows: { key: string; label: string; color: string; value: number | null; text: string }[];
}

/** For content of one's own: the name of the row that shows, and its values. Null while none does. */
export function useChartTooltip(): ChartTooltipContent | null {
  const { row, title, details } = useChartActive("useChartTooltip");
  if (row === null) return null;
  return {
    title,
    rows: details.map(({ key, label, value, text, series }) => ({
      key,
      label,
      value,
      text,
      color: series?.color ?? "currentColor",
    })),
  };
}

interface Anchor {
  /** Where the mark begins and ends sideways, and its upper and lower edge, in percent of what shows of the plot. */
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** The card itself, placed by CSS alone: it needs no measuring, and can't lag behind the pointer. */
function Card({
  anchor: { left, right, top, bottom },
  clear,
  placement,
  pinned = false,
  title,
  children,
}: {
  anchor: Anchor;
  clear: string;
  placement: ChartTooltipPlacement;
  pinned?: boolean | undefined;
  title: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const middle = (left + right) / 2;
  const side = placement === "beside" ? (middle < 50 ? "right" : "left") : "above";
  // Above its mark where there is more room, and else below it.
  const below = placement === "mark" && top < 50;

  // It only grows while it shows, or it would tremble as the digits change.
  useBrowserLayoutEffect(() => {
    const card = ref.current;
    if (card) card.style.minWidth = `min(${card.offsetWidth}px, 100%)`;
  });

  const edge = side === "right" ? right : 100 - left;
  const style = {
    "--chart-near": `calc(${round(edge)}cqi + ${clear})`,
    // Its own width is 100%: where it has no room beside the mark, it comes back over it, up to the plot's edge.
    "--chart-clear": "min(0px, 100cqi - var(--chart-near) - 100%)",
    "--chart-x": centredInside(middle),
    "--chart-y": below
      ? `calc(${round(bottom)}% + ${clear})`
      : `calc(${round(100 - top)}% + ${clear})`,
  } as CSSProperties;

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the click only has to stay in here
    // biome-ignore lint/a11y/noStaticElementInteractions: the same
    <div
      ref={ref}
      data-slot="chart-tooltip"
      data-side={side}
      data-placement={placement}
      data-pinned={pinned ? "" : undefined}
      {...(pinned
        ? { role: "group", "aria-labelledby": titleId }
        : // The slider says the same.
          { "aria-hidden": true })}
      className={cn(
        "wrap-break-word absolute z-10 rounded-(--glowyx-chart-tooltip-radius,--theme(--radius-lg)) border border-border bg-popover px-(--glowyx-chart-tooltip-pad,--spacing(3)) py-[calc(var(--glowyx-chart-tooltip-pad,--spacing(3))*2/3)] text-popover-foreground text-xs print:hidden",
        popupClasses.shadow,
        pinned ? "pointer-events-auto select-text" : "pointer-events-none",
        // In a narrow plot it leaves a part of the marks free, whatever is in it.
        "w-max max-w-[min(100%,max(9rem,75%))] @xs:max-w-[min(var(--glowyx-chart-tooltip-width,18rem),100%)]",
        placement === "beside" &&
          "top-0 data-[side=left]:right-(--chart-near) data-[side=right]:left-(--chart-near) data-[side=left]:translate-x-[calc(-1*var(--chart-clear))] data-[side=right]:translate-x-(--chart-clear)",
        placement !== "beside" && "left-(--chart-left) translate-x-(--chart-x)",
        placement === "top" && "top-0",
        placement === "mark" && (below ? "top-(--chart-y)" : "bottom-(--chart-y)"),
      )}
      style={{ ...style, "--chart-left": `${round(middle)}%` } as CSSProperties}
      // A press on it is none on the plot behind it.
      onClick={pinned ? (event) => event.stopPropagation() : undefined}
    >
      {title === undefined || title === "" ? null : (
        <div
          id={titleId}
          data-slot="chart-tooltip-title"
          dir="auto"
          className="text-start font-medium"
        >
          {title}
        </div>
      )}
      {children}
    </div>
  );
}

const list = "mt-1.5 flex flex-col gap-1";
/** Most rows in a plot under 20rem. One more than these stays: a line that counts it would be as high. */
const NARROW = 4;
/** The rows that a narrow plot leaves out: those after the first four in the order of `ranked`. */
const minorOf = <T,>(ranked: readonly T[]): ReadonlySet<T> =>
  new Set(ranked.length > NARROW + 1 ? ranked.slice(NARROW) : []);

function StandingTooltip({
  x = 50,
  y = 50,
  clear = 12,
  placement = "mark",
  title,
  rows = [],
  note,
  max = 8,
  moreLabel = "{count} more",
  children,
}: ChartTooltipProps) {
  const listed = rows.slice(0, max);
  const minor = minorOf(listed);
  return (
    <Card
      anchor={{ left: x, right: x, top: y, bottom: y }}
      clear={`${clear}px`}
      placement={placement}
      title={title}
    >
      {children ??
        (rows.length > 0 ? (
          <div data-slot="chart-tooltip-list" className={list}>
            {listed.map((item) => (
              <ChartTooltipRow key={item.key ?? item.label} item={item} minor={minor.has(item)} />
            ))}
            <More label={moreLabel} count={rows.length - max} minor={minor.size} />
          </div>
        ) : null)}
      {note ? <Note>{note}</Note> : null}
    </Card>
  );
}

/** Counts the rows that aren't there, and in a narrow plot the `minor` ones too. */
const More = ({ label, count, minor }: { label: string; count: number; minor: number }) => (
  <>
    {count > 0 ? (
      <div
        data-slot="chart-tooltip-more"
        className={cn("text-muted-foreground", minor > 0 && "@max-xs:hidden")}
      >
        {fillTemplate(label, { count })}
      </div>
    ) : null}
    {minor > 0 ? (
      <div data-slot="chart-tooltip-more-narrow" className="text-muted-foreground @xs:hidden">
        {fillTemplate(label, { count: Math.max(0, count) + minor })}
      </div>
    ) : null}
  </>
);

const Note = ({ children }: { children: ReactNode }) => (
  <div data-slot="chart-tooltip-note" dir="auto" className="mt-1 text-start text-muted-foreground">
    {children}
  </div>
);

/** The place of a row's marks, as far as it can be seen. */
function anchorOf(frame: ChartFrameView, active: ChartActiveView, row: number): Anchor {
  const { mark, series: meant } = active;
  if (mark) {
    const [across, down] = [(mark.width ?? 0) / 2, (mark.height ?? 0) / 2];
    return {
      left: active.inView(mark.x - across),
      right: active.inView(mark.x + across),
      top: Math.max(0, mark.y - down),
      bottom: Math.min(100, mark.y + down),
    };
  }
  const upright = frame.orientation === "vertical";
  // As wide as a group of bars, which is 80% of its band.
  const { from, to } = frame.extent(row);
  const at = (from + to) / 2;
  const half = (to - from) * 0.4;
  const ends = frame.series.flatMap(({ hidden, muted, index, axis }) => {
    const other = meant !== null && meant !== index;
    const span = hidden || muted || other ? null : frame.spanAt(index, row);
    return span ? [frame.y(span.to, axis)] : [];
  });
  const values = ends.length > 0 ? ends : [50];
  return upright
    ? {
        left: active.inView(at - half),
        right: active.inView(at + half),
        top: Math.max(0, Math.min(...values)),
        bottom: Math.min(100, Math.max(...values)),
      }
    : {
        left: Math.min(100, Math.max(...values)),
        right: Math.min(100, Math.max(...values)),
        top: at - half,
        bottom: at + half,
      };
}

function FrameTooltip({
  placement,
  sort = "series",
  compare,
  max = 8,
  moreLabel = "{count} more",
  children,
}: ChartTooltipProps) {
  const frame = useChartFrame("ChartTooltip");
  const active = useChartActive("ChartTooltip");
  const { row, details } = active;
  if (row === null || (!active.mark && Number.isNaN(frame.x(row)))) return null;

  const totals = details.filter(({ total }) => total);
  let rows = details.filter(({ total }) => !total);
  // On an axis with small values on top, such as places in a ranking, the smallest come first.
  const small = frame.detailRank === "smallest";
  const sizeOf = ({ value }: ChartDetail) =>
    value === null ? Number.NEGATIVE_INFINITY : small ? -value : value;
  // Two without a value would make NaN.
  const bySize = (a: ChartDetail, b: ChartDetail) => {
    const [first, second] = [sizeOf(a), sizeOf(b)];
    return first === second ? 0 : second - first;
  };
  // The line of the series that is meant stays, whatever its value.
  const isMeant = ({ series }: ChartDetail) =>
    active.series !== null && series?.index === active.series;
  const ranked = (frame.detailRank === "first" ? [...rows] : [...rows].sort(bySize)).sort(
    (a, b) => Number(isMeant(b)) - Number(isMeant(a)),
  );
  const rest = rows.length - max;
  if (rest > 0) {
    const kept = new Set(ranked.slice(0, max));
    rows = rows.filter((detail) => kept.has(detail));
  }
  const minor = minorOf(ranked.slice(0, max));
  if (sort === "value") rows = [...rows].sort(bySize);
  else if (sort === "stack") {
    // As the layers lie, whatever the order of the series: the top one first.
    const topOf = ({ series }: ChartDetail) => {
      const span = series && frame.spanAt(series.index, row);
      return span ? frame.y(span.to, series.axis) : Number.POSITIVE_INFINITY;
    };
    const tops = new Map(rows.map((detail) => [detail, topOf(detail)]));
    rows = [...rows].reverse().sort((a, b) => {
      const [first = 0, second = 0] = [tops.get(a), tops.get(b)];
      return first === second ? 0 : first - second;
    });
  }
  const base = compare === undefined ? null : details.find(({ key }) => key === compare)?.value;

  const itemOf = ({ key, label, value, text, note, series }: ChartDetail): ChartTooltipItem => ({
    label,
    value: text,
    color: series?.color,
    index: series?.index,
    swatch: series?.swatch,
    note:
      note ??
      (base === null || base === undefined || key === compare ? undefined : (
        <ChartTooltipDelta value={value} base={base} locale={frame.locale} />
      )),
  });
  const remarks = frame.remarks(row);

  return (
    <Card
      anchor={anchorOf(frame, active, row)}
      clear="0.75rem"
      placement={placement ?? (frame.orientation === "horizontal" ? "mark" : "beside")}
      pinned={active.pinned}
      title={active.title}
    >
      {children ?? (
        <>
          {rows.length + totals.length > 0 ? (
            <div data-slot="chart-tooltip-list" className={list}>
              {rows.map((detail) => (
                <ChartTooltipRow
                  key={detail.key}
                  item={itemOf(detail)}
                  strong={isMeant(detail) && rows.length > 1}
                  minor={minor.has(detail)}
                />
              ))}
              <More label={moreLabel} count={rest} minor={minor.size} />
              {totals.map((detail) => (
                <ChartTooltipRow key={`total ${detail.key}`} item={itemOf(detail)} total />
              ))}
            </div>
          ) : null}
          {remarks.map((remark) => (
            <Note key={remark}>{remark}</Note>
          ))}
        </>
      )}
    </Card>
  );
}

/**
 * The values of the row one is on, in a card that stays inside the plot. A chart draws it, and takes its choices as
 * `tooltip`. With an `x` and a `y` it stands anywhere: in the nearest box around it that is `relative` and `@container`.
 */
export function ChartTooltip(props: ChartTooltipProps) {
  return props.x === undefined ? <FrameTooltip {...props} /> : <StandingTooltip {...props} />;
}
