"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { type ChartAxisSide, useChartActive, useChartFrame } from "../../hooks/chart-context.js";
import { centredInside, firstLabels, fitLabels, labelRoom } from "../../lib/chart-axis-math.js";
import { round } from "../../lib/chart-utils.js";

// Physical sides: left-0 left-full right-full pr-2 pl-2 text-right text-left -ml-1 mr-1. A plot runs from left to right on every page, with the start axis on the left.

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

const text = "whitespace-nowrap text-muted-foreground";

/**
 * A line of its own that takes a text only if it fits: next to the first item there is room for it, or it wraps to a
 * second line, which is cut away. So a name is whole or gone, in the server's page too.
 */
const wholeOrGone = "flex h-4 flex-wrap overflow-hidden before:h-4 before:w-px before:content-['']";

interface AxisLabel {
  place: number;
  text: string;
  major?: string | undefined;
  icon?: ReactNode | undefined;
}

const sameList = (a: readonly number[], b: readonly number[]) =>
  a.length === b.length && a.every((value, i) => value === b[i]);

interface Fitting {
  shown: readonly number[];
  /** For labels in two lines: how wide each gets, in pixels. */
  widths: readonly number[];
}

/** The labels that fit, once a browser has measured them. Null before. */
function useFitting(
  ref: RefObject<HTMLElement | null>,
  labels: readonly AxisLabel[],
  angle: 0 | 45,
  wrap: boolean,
): Fitting | null {
  // What was measured counts only for the labels it was measured on.
  const key = `${angle}${wrap}${labels.map(({ place, text }) => `\u0000${text}\u0001${round(place)}`).join("")}`;
  const [fitting, setFitting] = useState<(Fitting & { key: string }) | null>(null);
  const latest = useRef(labels);
  // eslint-disable-next-line -- it wants what an earlier render or an event left there
  latest.current = labels;

  // Before the browser paints, or new rows would show a frame with the server's choice first.
  useBrowserLayoutEffect(() => {
    const axis = ref.current;
    if (!axis || typeof ResizeObserver === "undefined") return;
    const items = Array.from(axis.querySelectorAll<HTMLElement>("[data-label]"));
    const measure = () => {
      // For a moment in one line and as wide as they like. Nothing is painted in between.
      if (wrap) axis.dataset.measuring = "";
      const natural = items.map((item) => (angle === 45 ? item.offsetHeight : item.scrollWidth));
      if (wrap) delete axis.dataset.measuring;
      const widths = natural.map((width, i) => {
        // A turned label takes its line's height, and what a line leans to the side.
        if (angle === 45) return width * 1.2;
        if (!wrap) return width;
        // In two lines, but no narrower than its longest word.
        const label = latest.current[i]?.text ?? "";
        const word = Math.max(...label.split(/\s+/).map((part) => part.length));
        return Math.ceil(Math.max(width * 0.6, (width * word * 1.1) / (label.length || 1)));
      });
      const shown = fitLabels(
        latest.current.map(({ place }) => place),
        widths,
        axis.clientWidth,
      );
      if (!shown) return;
      setFitting((last) =>
        last?.key === key && sameList(last.shown, shown) && sameList(last.widths, widths)
          ? last
          : { key, shown, widths },
      );
    };
    const observer = new ResizeObserver((entries) => {
      // A label alone waits for the next frame: in this one its size may change again, which browsers report as an error.
      if (entries.some(({ target }) => target === axis)) flushSync(measure);
      else measure();
    });
    observer.observe(axis);
    // Their text can get wider without the axis, by a font that comes late or a visitor's own letter spacing.
    for (const item of items) observer.observe(item);
    return () => observer.disconnect();
  }, [key, angle, wrap]);

  return fitting?.key === key ? fitting : null;
}

/** Labels along the lower edge: as many as fit, the last one always. */
function LowerLabels({
  slot,
  name,
  labels,
  choice = "auto",
  angle = 0,
  icons = false,
}: {
  slot: string;
  name: string;
  labels: readonly AxisLabel[];
  choice?: "auto" | "ends" | "all" | undefined;
  angle?: 0 | 45 | undefined;
  icons?: boolean | undefined;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const last = labels.length - 1;
  const listed = choice === "ends" ? labels.filter((_, i) => i === 0 || i === last) : labels;
  const wrap = choice === "all" && angle === 0;
  const fitting = useFitting(ref, listed, angle, wrap);
  const places = listed.map(({ place }) => place);
  const shown =
    fitting?.shown ?? (choice === "ends" ? places.map((_, i) => i) : firstLabels(listed.length));
  const isShown = new Set(shown);
  const room = labelRoom(places, shown);
  // The day or the year goes to the first label that shows of it.
  let known: string | undefined;
  let before: string | undefined;
  const majors = listed.flatMap(({ major, place }, i) => {
    // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
    known = major ?? known;
    if (!isShown.has(i) || !known || known === before) return [];
    before = known;
    return [{ text: known, place }];
  });

  return (
    <div
      ref={ref}
      data-slot={`${slot}-${name}-labels`}
      data-measured={fitting ? "" : undefined}
      className="@container relative"
    >
      <div
        data-slot={`${slot}-${name}-line`}
        className="relative"
        style={{ height: `${(angle ? 3.5 : wrap ? 2 : 1) + (icons ? 1.25 : 0)}rem` }}
      >
        {listed.map(({ place, text: label, icon }, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: labels are positions, and the caller's names may repeat
            key={i}
            data-slot={`${slot}-${name}-label`}
            data-label=""
            data-hidden={isShown.has(i) ? undefined : ""}
            dir="auto"
            className={cn(
              text,
              "absolute top-0 left-0",
              angle
                ? "max-w-18 origin-top-right truncate"
                : wrap
                  ? "line-clamp-2 whitespace-normal wrap-break-word text-center in-data-measuring:max-w-none! in-data-measuring:whitespace-nowrap"
                  : "truncate text-center",
              !isShown.has(i) && "invisible",
            )}
            style={
              angle
                ? // It ends under its place and rises towards it.
                  { left: `${round(place)}%`, transform: "translateX(-100%) rotate(-45deg)" }
                : {
                    left: `${round(place)}%`,
                    translate: `${centredInside(place)} 0`,
                    // Measured ones fit. Until then, and with a single one that is too long, each keeps to its share.
                    maxWidth:
                      fitting && shown.length > 1
                        ? wrap
                          ? fitting.widths[i]
                          : undefined
                        : `calc(${round(room)}cqi - ${shown.length > 1 ? 8 : 0}px)`,
                    ...(wrap ? { width: "max-content" } : {}),
                  }
            }
          >
            {icon ? (
              <span
                data-slot={`${slot}-${name}-icon`}
                className="mx-auto mb-1 flex size-4 items-center justify-center [&>svg]:size-4"
              >
                {icon}
              </span>
            ) : null}
            {label}
          </span>
        ))}
      </div>
      {listed.some(({ major }) => major) ? (
        <div data-slot={`${slot}-${name}-majors`} className="relative h-4 font-medium">
          {majors.map(({ text: major, place }, i) => {
            const next = majors[i + 1]?.place;
            return next === undefined ? (
              <span
                key={major}
                data-slot={`${slot}-${name}-major`}
                dir="ltr"
                className={cn(text, "absolute top-0 max-w-full truncate")}
                style={{ left: `${round(place)}%`, translate: `${centredInside(place)} 0` }}
              >
                <bdi>{major}</bdi>
              </span>
            ) : (
              <span
                key={major}
                data-slot={`${slot}-${name}-major`}
                // The box goes by the plot, which isn't mirrored, and only the words in it by the page.
                dir="ltr"
                className={cn(text, wholeOrGone, "absolute top-0")}
                style={{
                  left: `max(0px, ${round(place)}% - 1.25rem)`,
                  // The last one stands centred, and needs half of its room from this one.
                  width: `calc(${round(next - place)}% - ${i === majors.length - 2 ? 1.5 : 0}rem)`,
                }}
              >
                <bdi>{major}</bdi>
              </span>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export interface ChartIndexAxisProps {
  /**
   * Which names show: as many as fit, the latest always ("auto"); the first and the last; as many as fit in two lines
   * ("all"); or none. Default "auto".
   */
  labels?: "auto" | "ends" | "all" | "none" | undefined;
  /** What the axis counts, written below it. */
  title?: string | undefined;
  /** Turns long names by 45 degrees. Default 0. */
  angle?: 0 | 45 | undefined;
  /** A text field that joins neighbouring rows under one larger name, such as the quarter of a month. */
  group?: string | undefined;
  /** A 16px picture for the row of that name, such as a flag. */
  icons?: Readonly<Record<string, ReactNode>> | undefined;
}

/**
 * The names of the rows. A chart draws it; its props are the chart's `indexAxis`. `groups` are the texts of the field
 * that `group` names, one for each row, which the chart reads out of its data.
 */
export function ChartIndexAxis({
  labels = "auto",
  title,
  angle = 0,
  icons,
  groups,
}: Omit<ChartIndexAxisProps, "group"> & { groups?: readonly string[] | undefined }) {
  const frame = useChartFrame("ChartIndexAxis");
  const { slot, visible } = frame;
  const listed = frame.indexTicks.map((tick) => ({
    ...tick,
    icon: tick.row === null ? undefined : icons?.[tick.text],
  }));

  if (frame.orientation === "horizontal") {
    if (labels === "none") return null;
    return (
      <div
        aria-hidden="true"
        data-slot={`${slot}-index-axis`}
        className="pointer-events-none absolute top-0 right-full bottom-(--chart-foot) w-(--chart-gutter)"
      >
        {listed.map(({ place, text: label, icon }, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: labels are positions, and the caller's names may repeat
            key={i}
            data-slot={`${slot}-index-label`}
            dir="auto"
            className="absolute inset-x-0 flex -translate-y-1/2 items-center justify-end gap-1.5 pr-2 text-right text-muted-foreground"
            style={{ top: `${round(place)}%` }}
          >
            {icon ? (
              <span
                data-slot={`${slot}-index-icon`}
                className="flex size-4 shrink-0 items-center justify-center [&>svg]:size-4"
              >
                {icon}
              </span>
            ) : null}
            <span
              data-slot={`${slot}-index-text`}
              className={cn(
                "min-w-0 wrap-anywhere",
                frame.size === "sm" ? "line-clamp-1" : "line-clamp-2",
              )}
            >
              {label}
            </span>
          </span>
        ))}
      </div>
    );
  }

  // Neighbours with the same text, from halfway to the row before to halfway to the row after.
  const joined: { text: string; from: number; to: number }[] = [];
  if (groups) {
    visible.forEach((row, i) => {
      const at = frame.x(row);
      const next = visible[i + 1];
      const to = next === undefined ? 100 : Math.min(100, (at + frame.x(next)) / 2);
      const open = joined[joined.length - 1];
      const label = groups[row] ?? "";
      if (open?.text === label) open.to = to;
      else joined.push({ text: label, from: open?.to ?? 0, to });
    });
  }

  return (
    <div
      aria-hidden="true"
      data-slot={`${slot}-index-axis`}
      className="pointer-events-none absolute inset-x-0 bottom-0 h-(--chart-foot) pt-2"
    >
      {labels === "none" ? null : (
        <LowerLabels
          slot={slot}
          name="index"
          labels={listed}
          choice={labels}
          angle={angle}
          icons={icons !== undefined}
        />
      )}
      {joined.length > 0 ? (
        <div data-slot={`${slot}-index-groups`} className="relative mt-0.5 h-4.5">
          {joined.map(({ text: label, from, to }) => (
            <span
              key={from}
              data-slot={`${slot}-index-group`}
              dir="ltr"
              className={cn(
                text,
                wholeOrGone,
                "absolute top-0 mx-0.5 justify-center border-border border-t font-medium",
              )}
              style={{ left: `${round(from)}%`, width: `calc(${round(to - from)}% - 4px)` }}
            >
              <bdi>{label}</bdi>
            </span>
          ))}
        </div>
      ) : null}
      {title ? <AxisTitle slot={slot}>{title}</AxisTitle> : null}
    </div>
  );
}

function AxisTitle({ slot, children }: { slot: string; children: ReactNode }) {
  return (
    <div
      data-slot={`${slot}-axis-title`}
      dir="auto"
      className="h-4 truncate font-medium text-muted-foreground"
    >
      {children}
    </div>
  );
}

export interface ChartValueAxisProps {
  /** The left side of the plot or the right one, in every language. Default "start". */
  side?: ChartAxisSide | undefined;
  /** Beside the plot, or in it above the gridlines, which leaves a phone the whole width. Default "outside". */
  placement?: "outside" | "inside" | undefined;
  /** What the values are, written level above the axis. */
  title?: string | undefined;
  /** About how many stretches the ticks make. Default 3, 4 or 6, by the chart's size. */
  ticks?: number | undefined;
  /** Leaves the texts out. Default false. */
  hidden?: boolean | undefined;
  /** Small values on top, for places in a ranking or depths. Not for bars or areas, which stand on zero. Default false. */
  reverse?: boolean | undefined;
}

/** The numbers of a value axis. A chart draws it; its props are the chart's `valueAxis`. */
export function ChartValueAxis({
  side = "start",
  placement = "outside",
  title,
  hidden = false,
  scale = "start",
}: Omit<ChartValueAxisProps, "ticks" | "reverse"> & {
  /** Which of the two scales it writes. Default "start". */
  scale?: ChartAxisSide | undefined;
}) {
  const { slot, orientation, ...frame } = useChartFrame("ChartValueAxis");
  const ticks = scale === "end" ? frame.endTicks : frame.ticks;
  if (orientation === "horizontal") {
    return (
      <div
        aria-hidden="true"
        data-slot={`${slot}-value-axis`}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-(--chart-foot) pt-2"
      >
        {hidden ? null : <LowerLabels slot={slot} name="value" labels={ticks} />}
        {title ? <AxisTitle slot={slot}>{title}</AxisTitle> : null}
      </div>
    );
  }
  if (hidden) return null;
  const inside = placement === "inside";
  const left = side === "start";
  const [first, second] = ticks;
  const apart = first && second ? Math.abs(first.place - second.place) : 100;
  return (
    <div
      aria-hidden="true"
      data-slot={`${slot}-value-axis`}
      data-side={side}
      className={cn(
        "pointer-events-none absolute top-0 bottom-(--chart-foot) [container-type:size]",
        inside && "inset-x-0",
        !inside && (left ? "right-full w-(--chart-gutter)" : "left-full w-(--chart-gutter-end)"),
      )}
    >
      {ticks.map((tick, i) => (
        <span
          key={tick.value}
          data-slot={`${slot}-tick`}
          className={cn(
            text,
            "absolute inset-x-0 tabular-nums",
            i % 2 === 1 && "overflow-hidden",
            left !== inside ? "text-right" : "text-left",
            !inside && (left ? "pr-2" : "pl-2"),
          )}
          style={{
            top: `${round(tick.place)}%`,
            // In the plot it stands on its line, and the highest one hangs from it.
            translate: `0 ${inside ? (tick.place < 10 ? "0" : "-100%") : "-50%"}`,
            // In a low plot every other one goes, before they touch.
            ...(i % 2 === 1
              ? { maxHeight: `clamp(0px, (${round(apart)}cqb - 0.9rem) * 9999, 1.5rem)` }
              : {}),
          }}
        >
          {/* A right-to-left page would move a minus sign to the number's other end. */}
          <bdi
            data-slot={`${slot}-tick-text`}
            className={cn(inside && "rounded-sm bg-card/85 px-1 [print-color-adjust:exact]")}
          >
            {tick.text}
          </bdi>
        </span>
      ))}
    </div>
  );
}

export interface ChartGridProps {
  /** Which lines: at the values, at the names, both or none. Default "value". */
  lines?: "value" | "index" | "both" | "none" | undefined;
  /** Default false. */
  dashed?: boolean | undefined;
}

/** The gridlines, with a stronger one at zero when there are values below it. */
export function ChartGrid({ lines = "value", dashed = false }: ChartGridProps) {
  const frame = useChartFrame("ChartGrid");
  if (lines === "none") return null;
  const { slot } = frame;
  const upright = frame.orientation === "horizontal";
  const negative = frame.valueScales.start.domain[0] < 0;
  const ends = (place: number, across: boolean) =>
    across
      ? { x1: 0, x2: 100, y1: round(place), y2: round(place) }
      : { x1: round(place), x2: round(place), y1: 0, y2: 100 };
  const dash = dashed ? "3 3" : undefined;
  return (
    <svg
      data-slot={`${slot}-grid`}
      aria-hidden="true"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="absolute inset-0 size-full overflow-visible"
    >
      {lines === "value"
        ? null
        : frame.indexTicks.map(({ place }) => (
            <line
              key={place}
              data-slot={`${slot}-index-line`}
              {...ends(place, upright)}
              strokeDasharray={dash}
              className="stroke-border [vector-effect:non-scaling-stroke] [:where(&)]:[stroke-width:var(--glowyx-chart-grid-line,revert-layer)]"
            />
          ))}
      {lines === "index"
        ? null
        : frame.ticks.map(({ value, place }) => {
            const zero = negative && value === 0;
            return (
              <line
                key={value}
                data-slot={`${slot}-grid-line`}
                data-zero={zero ? "" : undefined}
                {...ends(place, !upright)}
                strokeDasharray={zero ? undefined : dash}
                className={cn(
                  "[vector-effect:non-scaling-stroke]",
                  zero
                    ? "stroke-foreground/30 forced-colors:stroke-[CanvasText]"
                    : "stroke-border [:where(&)]:[stroke-width:var(--glowyx-chart-grid-line,revert-layer)]",
                )}
              />
            );
          })}
    </svg>
  );
}

export interface ChartGuideProps {
  /**
   * The lines from the mark one is on: at its row, at its value, both or none. With "value" and "both" the axes say
   * where they meet them. Default "index".
   */
  show?: "index" | "value" | "both" | "none" | undefined;
}

const line =
  "pointer-events-none absolute bg-foreground/20 [print-color-adjust:exact] forced-colors:bg-[CanvasText] print:hidden";
const pill =
  "pointer-events-none absolute z-1 whitespace-nowrap rounded-sm bg-foreground px-1 text-background tabular-nums [print-color-adjust:exact] forced-colors:border print:hidden";

/** The lines of the row one is on, or its band in a chart of bars. */
export function ChartGuide({ show = "index" }: ChartGuideProps) {
  const frame = useChartFrame("ChartGuide");
  const { row, series: meant } = useChartActive("ChartGuide");
  if (row === null || show === "none") return null;
  const { slot, orientation, band } = frame;
  const at = frame.x(row);
  if (Number.isNaN(at)) return null;
  const { from, to } = frame.extent(row);
  const upright = orientation === "vertical";

  // The one that is meant, or the first with a value.
  const first = frame.series.find(
    ({ hidden, index, muted }) =>
      !hidden && !muted && (meant === null || meant === index) && frame.spanAt(index, row),
  );
  const span = first && frame.spanAt(first.index, row);
  const level = show === "index" || !first || !span ? null : frame.y(span.to, first.axis);
  const style = (place: number, across: boolean): CSSProperties =>
    across
      ? { left: 0, right: 0, height: 1, top: `${round(place)}%` }
      : { top: 0, bottom: 0, width: 1, left: `${round(place)}%`, translate: "-50% 0" };

  return (
    <>
      {show === "value" ? null : band > 0 ? (
        <span
          data-slot={`${slot}-band`}
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute border-foreground/20 bg-foreground/2 [print-color-adjust:exact] forced-colors:border-[CanvasText] print:hidden",
            upright ? "inset-y-0 border-x" : "inset-x-0 border-y",
          )}
          style={
            upright
              ? { left: `${round(from)}%`, width: `${round(to - from)}%` }
              : { top: `${round(from)}%`, height: `${round(to - from)}%` }
          }
        />
      ) : (
        <span
          data-slot={`${slot}-guide`}
          aria-hidden="true"
          className={line}
          style={style(at, !upright)}
        />
      )}
      {level === null ? null : (
        <span
          data-slot={`${slot}-value-guide`}
          aria-hidden="true"
          className={line}
          style={style(level, upright)}
        />
      )}
      {level === null || !upright || !first ? null : (
        <span
          data-slot={`${slot}-value-pill`}
          aria-hidden="true"
          className={cn(pill, first.axis === "end" ? "left-full -ml-1" : "right-full mr-1")}
          style={{ top: `${round(level)}%`, translate: "0 -50%" }}
        >
          <bdi>
            {frame.stacked
              ? frame.formatLevel((span as { to: number }).to, first.axis)
              : frame.formatValue((span as { to: number }).to, first.index)}
          </bdi>
        </span>
      )}
      {show !== "both" || !upright ? null : (
        <span
          data-slot={`${slot}-index-pill`}
          aria-hidden="true"
          dir="auto"
          className={cn(pill, "top-full mt-1.5 max-w-full truncate")}
          style={{
            left: `${round(at)}%`,
            translate: `${centredInside(at, "var(--chart-width)")} 0`,
          }}
        >
          {frame.rows[row]}
        </span>
      )}
    </>
  );
}
