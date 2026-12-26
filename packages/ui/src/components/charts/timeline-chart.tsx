"use client";

import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  type ChartFrameMark,
  type ChartGivenDetail,
  useChartActive,
  useChartFrame,
} from "../../hooks/chart-context.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { longestText } from "../../lib/chart-axis-math.js";
import { shadeOf, toneStyle } from "../../lib/chart-marks.js";
import type { TimeKey } from "../../lib/chart-sampling.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { formatTime, readTime, type TimeValue, timeUnit } from "../../lib/chart-time.js";
import { colorOf, type LabelKey, round } from "../../lib/chart-utils.js";
import type { Status } from "../../lib/status-styles.js";
import {
  itemAt,
  itemInNextLane,
  laneTracks,
  spanLength,
  type TimelineItem,
  type TimelineRowSpan,
  timelineItems,
  timelineRows,
  timelineStates,
  timelineSum,
} from "../../lib/timeline-spans.js";
import { type ChartBaseProps, ChartFrame, type ChartFrameText, ChartPlot } from "./chart-frame.js";

/** What a span can be in: running, stopped, on a break. */
export interface TimelineChartState {
  /** What the field of `stateKey` holds. */
  value: string;
  label: string;
  /** What it means, for its colour. Default the chart colour of its place. */
  tone?: Status | undefined;
  /** Any CSS colour, before `tone`. */
  color?: string | undefined;
}

/** A moment of its own on a lane, such as a delivery. */
export interface TimelineChartEvent {
  /** The name of its lane. */
  lane: string;
  at: TimeValue;
  label: string;
}

/** The words of the chart, beside those of every chart. Places in braces are filled in. */
export interface TimelineChartText extends ChartFrameText {
  /** What stands before each fact of a span. Default "State", "Name", "Start", "End", "Length" and "Time". */
  state: string;
  name: string;
  start: string;
  end: string;
  length: string;
  time: string;
  /** In place of the end of a span that has none yet. Default "Still going". */
  ongoing: string;
  /** Several that are drawn as one. Default "{count} spans" and "{count} moments". */
  spans: string;
  moments: string;
  /** The summary. Default "Lanes: {lanes}. Entries: {count}, from {from} to {to}." */
  overview: string;
  /** Default "Now: {time}." */
  now: string;
  /** In the table, for a row that isn't drawn. Default "Ends before it starts". */
  backwards: string;
}

const english = {
  state: "State",
  name: "Name",
  start: "Start",
  end: "End",
  length: "Length",
  time: "Time",
  ongoing: "Still going",
  spans: "{count} spans",
  moments: "{count} moments",
  overview: "Lanes: {lanes}. Entries: {count}, from {from} to {to}.",
  now: "Now: {time}.",
  backwards: "Ends before it starts",
};

export interface TimelineChartOwnProps<T extends object = object>
  extends Omit<
    ChartBaseProps<T>,
    | "size"
    | "format"
    | "axisFormat"
    | "guide"
    | "rowWidth"
    | "range"
    | "defaultRange"
    | "onRangeChange"
    | "text"
  > {
  /** One row for each span, in any order. */
  data: readonly T[];
  /** The field that names the lane. */
  laneKey: LabelKey<T>;
  /** The field with the start: a date, a date and time, or milliseconds. */
  startKey: TimeKey<T>;
  /** The field with the end. Null in it means still going. Without this prop every row is a moment. */
  endKey?: TimeKey<T> | undefined;
  /** The field with the state. */
  stateKey?: LabelKey<T> | undefined;
  /** The states, in the order of the legend. One that isn't listed comes after them under its own value. */
  states?: readonly TimelineChartState[] | undefined;
  /** The field with a name for each span. Default the name of its state. */
  nameKey?: LabelKey<T> | undefined;
  /**
   * The present, as you know it: a line there, and the end of what is still going. The chart never asks the clock, or the
   * server's picture would differ from the browser's. Without it such spans end where the data does. Default false.
   */
  now?: TimeValue | false | undefined;
  /** Moments beside the data, as small diamonds. */
  events?: readonly TimelineChartEvent[] | undefined;
  /** The lanes as they come in the data, by their first start, or the one with the most time first. Default "given". */
  laneOrder?: "given" | "first" | "longest" | undefined;
  /**
   * What spans at the same time do: take rows of their lane, or keep to one, where those of one state become one span.
   * Default "rows".
   */
  overlap?: "rows" | "merge" | undefined;
  /** Whether names stand in the spans, where they fit. Default "auto". */
  labels?: "auto" | "none" | undefined;
  /** How high a row is: 1, 1.5 or 2.25rem. Default "md". */
  laneHeight?: "sm" | "md" | "lg" | undefined;
  /** The stretch of time that shows. Spans that go on beyond it have an arrow at its edge. Default all. */
  range?: readonly [from: TimeValue, to: TimeValue] | null | undefined;
  /** The chart's own words, in another language. */
  text?: Partial<TimelineChartText> | undefined;
}

export type TimelineChartProps<T extends object = object> = TimelineChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

type Field = "laneKey" | "startKey" | "endKey" | "stateKey" | "nameKey" | "idKey";
/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<TimelineChartOwnProps<object>, Field> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    [K in Field]?: string | undefined;
  };

/** All in rem: the height of a row, the room between two of a lane, and that above and below them. */
const heights = { sm: 1, md: 1.5, lg: 2.25 } as const;
const GAP = 0.125;
const PAD = 0.25;

const toneColors: Record<Status, string> = {
  default: toneStyle("neutral").color,
  info: "var(--info, oklch(0.5 0.14 230))",
  success: "var(--success, oklch(0.55 0.13 150))",
  warning: "var(--warning, oklch(0.75 0.15 75))",
  error: "var(--destructive, oklch(0.58 0.2 27))",
};

/** A mark of the frame, with what it is drawn from. */
interface Mark extends ChartFrameMark, TimelineItem<TimelineRowSpan> {
  text: string;
}

const mark = "pointer-events-none absolute [print-color-adjust:exact]";

/** The spans and moments on their tracks. */
function Spans({ named, onWidth }: { named: boolean; onWidth: (width: number) => void }) {
  const frame = useChartFrame("TimelineChart");
  const { slot, plotRef, visible, series, picked } = frame;
  const marks = (frame.marks ?? []) as readonly Mark[];
  // What is too short to be seen depends on the width. The server and the first paint take 600px.
  useEffect(() => {
    const plot = plotRef.current;
    if (!plot || typeof ResizeObserver === "undefined") return;
    // In steps, or every pixel of a window that is dragged would draw all spans again.
    const observer = new ResizeObserver(() =>
      onWidth(Math.max(1, Math.round(plot.clientWidth / 16)) * 16),
    );
    observer.observe(plot);
    return () => observer.disconnect();
  }, [plotRef, onWidth]);

  const { values, reveal } = useChartMotion(
    [marks.map(({ from }) => frame.y(from)), marks.map(({ to }) => frame.y(to))],
    {
      ref: plotRef,
      series: ["from", "to"],
      keys: marks.map(({ id }) => id),
      animate: frame.animate,
    },
  );

  return (
    <div
      data-slot={`${slot}-spans`}
      aria-hidden="true"
      // Time runs from left to right on every page, and so do a name and the arrows at the two ends.
      dir="ltr"
      className="absolute inset-0"
      style={reveal < 1 ? { clipPath: `inset(0 ${round((1 - reveal) * 100)}% 0 0)` } : undefined}
    >
      {visible.map((lane) => {
        const { from, to } = frame.extent(lane);
        return (
          <span
            key={lane}
            data-slot={`${slot}-track`}
            className={cn(mark, "inset-x-0 my-0.5 bg-foreground/4")}
            style={{
              top: `${round(from)}%`,
              bottom: `${round(100 - to)}%`,
              borderRadius: "calc(var(--glowyx-timeline-chart-radius,calc(var(--radius)/4)) + 2px)",
            }}
          />
        );
      })}
      {/* Moments and short spans last, or their long neighbours would cover them. */}
      {marks
        .map((item, i) => ({ item, i }))
        .sort(
          (a, b) =>
            Number(a.item.moment) - Number(b.item.moment) ||
            (b.item.width ?? 0) - (a.item.width ?? 0),
        )
        .map(({ item, i }) => {
          const own = series[item.state];
          const color = own?.color ?? toneColors.default;
          const [start, end] = values.map((list) => list[i] ?? 0) as [number, number];
          const chosen = picked !== null && item.id === picked;
          const shared = {
            "data-series": own?.key,
            "data-count": item.spans.length > 1 ? item.spans.length : undefined,
            "data-selected": chosen ? "" : undefined,
          };
          const faded = own?.dimmed && "opacity-20";
          if (item.moment) {
            const several = item.spans.length > 1;
            return (
              <span
                key={item.id}
                {...shared}
                data-slot={`${slot}-moment`}
                className={cn(
                  mark,
                  "-translate-x-1/2 -translate-y-1/2",
                  several
                    ? "flex h-4 min-w-4 items-center justify-center rounded-full border-[1.5px] border-(--chart-color) bg-card px-0.5 font-medium text-[0.625rem] text-foreground tabular-nums"
                    : "size-2.5 rotate-45 rounded-[1px] ring-1 ring-card",
                  !several && (own?.fill ?? "bg-(--chart-color) forced-colors:bg-[CanvasText]"),
                  faded,
                )}
                style={{
                  ...colorOf(color),
                  left: `${round((start + end) / 2)}%`,
                  top: `${round(item.y)}%`,
                }}
              >
                {several ? item.spans.length : null}
              </span>
            );
          }
          const [left, right] = [Math.max(0, start), Math.min(100, end)];
          const [before, after] = [start < -1e-6, end > 100 + 1e-6];
          const solid = !own || own.fill === toneStyle("down").fill;
          const height = item.height ?? 0;
          // A name of twelve letters or more may lose its end. A shorter one is whole or gone.
          const needed = Math.min(12, longestText([item.text])) + 3;
          const [first, last] = ["from", "to"].map((at) =>
            neighbour(marks, item, at as "from" | "to"),
          );
          // Two of one state that follow each other would look like one.
          const gap = !before && first?.state === item.state ? 1 : 0;
          const corners = [before || first ? 0 : 1, after || last ? 0 : 1].map((share) =>
            share ? "var(--glowyx-timeline-chart-radius,calc(var(--radius)/4))" : "0",
          ) as [string, string];
          return (
            <span
              key={item.id}
              {...shared}
              data-slot={`${slot}-span`}
              className={cn(
                mark,
                "flex min-w-0.5 items-center overflow-hidden",
                own?.fill ?? "bg-(--chart-color) forced-colors:bg-[CanvasText]",
                faded,
              )}
              style={{
                ...colorOf(color),
                left: `calc(${round(left)}% + ${gap}px)`,
                width: `calc(${round(right - left)}% - ${gap}px)`,
                top: `${round(item.y - height / 2)}%`,
                height: `${round(height)}%`,
                borderRadius: `${corners[0]} ${corners[1]} ${corners[1]} ${corners[0]}`,
                ...(solid ? { color: shadeOf(color, 0).text } : {}),
              }}
            >
              {before ? <Arrow slot={slot} back /> : null}
              {named && item.text ? (
                <span
                  data-slot={`${slot}-room`}
                  className="flex min-w-0 overflow-hidden"
                  style={{
                    maxWidth: `clamp(0px, (${round(right - left)}cqi - ${needed}ch) * 9999, 100%)`,
                  }}
                >
                  <span
                    data-slot={`${slot}-name`}
                    className={cn(
                      "mx-1 truncate rounded-xs px-0.5 leading-4 forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]!",
                      // On stripes and dots a text needs a ground of its own.
                      !solid && "bg-card/85 text-foreground",
                    )}
                  >
                    <bdi>{item.text}</bdi>
                  </span>
                </span>
              ) : null}
              {after ? <Arrow slot={slot} /> : null}
            </span>
          );
        })}
    </div>
  );
}

/** The span of the same row that goes on at this end. */
const neighbour = (marks: readonly Mark[], item: Mark, at: "from" | "to") =>
  marks.find(
    (other) =>
      other !== item &&
      !other.moment &&
      other.lane === item.lane &&
      other.track === item.track &&
      other.from <= item[at] &&
      other.to >= item[at],
  );

/** At the edge that a span goes on beyond. */
const Arrow = ({ slot, back = false }: { slot: string; back?: boolean }) => (
  <svg
    aria-hidden="true"
    data-slot={`${slot}-arrow`}
    viewBox="0 0 6 10"
    className="h-2.5 w-1.5 shrink-0 fill-none stroke-2 stroke-current forced-colors:stroke-[Canvas]"
    style={{ marginInline: back ? "2px 0" : "auto 2px" }}
  >
    <path d={back ? "M5 1L1 5L5 9" : "M1 1L5 5L1 9"} />
  </svg>
);

/** The frame round the span one is on, and round the picked one. */
function Marked() {
  const { slot, marks, picked } = useChartFrame("TimelineChart");
  const { mark: active } = useChartActive("TimelineChart");
  const chosen = marks?.find(({ id }) => id === picked);
  return [...new Set([chosen, active])].map((one) =>
    one ? (
      <span
        key={one.id}
        data-slot={`${slot}-${one === chosen ? "selected" : "active"}`}
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute border-2 border-foreground [print-color-adjust:exact]",
          one !== chosen && "border-foreground/60 print:hidden",
        )}
        style={{
          left: `calc(${round(one.x - (one.width ?? 0) / 2)}% - 3px)`,
          top: `calc(${round(one.y - (one.height ?? 0) / 2)}% - 3px)`,
          width: `calc(${round(one.width ?? 0)}% + 6px)`,
          height: `calc(${round(one.height ?? 0)}% + 6px)`,
          borderRadius: "calc(var(--glowyx-timeline-chart-radius,calc(var(--radius)/4)) + 3px)",
        }}
      />
    ) : null,
  );
}

/** The line of the present. */
function Now({ at }: { at: number }) {
  const { slot, y } = useChartFrame("TimelineChart");
  const place = y(at);
  if (!(place >= -1e-6 && place <= 100 + 1e-6)) return null;
  return (
    <span
      data-slot={`${slot}-now`}
      aria-hidden="true"
      className={cn(
        mark,
        "inset-y-0 w-[1.5px] bg-(--glowyx-timeline-chart-now-fill,--theme(--color-primary)) forced-colors:bg-[Highlight]",
      )}
      style={{ left: `calc(${round(place)}% - 0.75px)` }}
    >
      <span
        data-slot={`${slot}-now-dot`}
        className="absolute -top-1 -inset-x-[3.25px] h-2 rounded-full bg-(--glowyx-timeline-chart-now-fill,--theme(--color-primary)) [print-color-adjust:exact] forced-colors:bg-[Highlight]"
        style={{
          boxShadow:
            "0 0 10px 2px color-mix(in oklab, var(--glowyx-timeline-chart-now-fill,var(--glow-1, var(--primary))) calc(var(--glow-dark, 0) * 70%), transparent)",
        }}
      />
    </span>
  );
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function TimelineChart(
  {
    data,
    laneKey = "",
    startKey = "",
    endKey,
    stateKey,
    states: givenStates = [],
    nameKey,
    idKey,
    now: givenNow = false,
    events = [],
    laneOrder = "given",
    overlap = "rows",
    labels = "auto",
    laneHeight = "md",
    range = null,
    text: ownText,
    locale: givenLocale,
    timeZone = "UTC",
    noValueLabel = "No data",
    indexLabel,
    valueAxis,
    summary,
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(givenLocale);
  const [width, setWidth] = useState(600);
  const text = { ...english, ...ownText };
  const read = (at: unknown) => readTime(at as TimeValue, timeZone);
  const now = givenNow === false ? null : read(givenNow);

  // Without a field for it all are in one state, named as the chart.
  const listed: readonly TimelineChartState[] =
    stateKey === undefined ? [{ value: "", label: props.label }] : givenStates;
  const { all, spans, states, laneNames, lanes, first, last, times } = timelineRows(data, {
    keys: { laneKey, startKey, endKey, stateKey, nameKey, idKey },
    states: listed,
    events,
    now,
    laneOrder,
    read,
  });

  const { tracks, counts } = laneTracks(overlap === "merge" ? [] : spans, lanes.length);
  const tall = heights[laneHeight];
  const roomOf = (lane: number) => {
    const count = counts[lane] ?? 1;
    return count * tall + (count - 1) * GAP + 2 * PAD;
  };

  // The stretch that shows. Its times tell the axis, too, whether to write hours or days.
  const ends = range?.map(read).filter((at) => at !== null) ?? [];
  const [low = first, high = last] = ends.length > 1 ? ends.sort((a, b) => a - b) : [];
  const inSight = [low, high, ...times.filter((at) => at >= low && at <= high)];
  if (ends.length < 2) {
    // The sign of a moment at the first or the last time needs room beside it.
    const beside = (high - low) * 0.04;
    for (const { from, moment } of spans) if (moment) inSight.push(from - beside, from + beside);
  }

  // Words.
  const unit = timeUnit(times, timeZone);
  // A narrow tooltip breaks before the time, and never before its AM.
  const timeText = (at: number) =>
    formatTime(at, unit, locale, timeZone).replace(/ (?=[^\d\s]+$)/, "\u00a0");
  /** The lines of a mark. Its state is one of them where its title doesn't have it already. */
  const factsOf = (item: TimelineItem<TimelineRowSpan>): ChartGivenDetail[] => {
    const several = item.spans.length > 1;
    const kinds =
      stateKey !== undefined && (several || item.spans[0]?.name) ? timelineStates(item) : [];
    const fact = (key: "state" | "start" | "end" | "length" | "time", words: string) => ({
      key,
      label: text[key],
      text: words,
      value: null,
    });
    const facts = kinds.map(({ state, count }) => {
      const label = states[state]?.label ?? "";
      return item.state >= 0
        ? { ...fact("state", label), series: state }
        : { key: `state-${state}`, label, text: String(count), value: count, series: state };
    });
    if (item.moment && !several) return [...facts, fact("time", timeText(item.from))];
    const open = item.spans.some((span) => span.open);
    return [
      ...facts,
      fact("start", timeText(item.from)),
      fact("end", open ? text.ongoing : timeText(item.to)),
      ...(item.moment ? [] : [fact("length", spanLength(timelineSum(item), locale))]),
    ];
  };

  /** What the frame's marks are, for the ways of the pointer and the arrow keys, which only get a place among them. */
  const latest = useRef<readonly Mark[]>([]);
  /** The time one keeps while going from lane to lane, and the mark it brought one to. */
  const kept = useRef<{ at: number; time: number } | null>(null);
  const picked = props.value;

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot="timeline-chart"
      data={lanes}
      index="name"
      orientation="horizontal"
      mode="band"
      valueScale="time"
      size={laneHeight}
      swatch="bar"
      series={states.map((state, i) => ({
        key: (state.value || `state-${i}`) as never,
        label: state.label,
        color: state.color ?? (state.tone && toneColors[state.tone]),
      }))}
      // Not what is drawn, which are the marks. Without any value the frame would call a stretch between two spans, or one
      // whose states are switched off, a chart without data, and take away its axes and its legend.
      values={states.map(() => lanes.map(({ first }) => (Number.isFinite(first) ? first : null)))}
      reach={times.length > 0 ? inSight : []}
      min={ends.length > 1 ? low : undefined}
      max={ends.length > 1 ? high : undefined}
      rowHeight={roomOf}
      valueAxis={{ ticks: 6, ...valueAxis }}
      locale={givenLocale}
      timeZone={timeZone}
      noValueLabel={noValueLabel}
      indexLabel={indexLabel}
      text={ownText}
      summary={summary}
      summaryText={
        spans.length > 0
          ? fillTemplate(text.overview, {
              count: new Intl.NumberFormat(locale).format(spans.length),
              lanes: lanes.length,
              from: timeText(first),
              to: timeText(last),
            })
          : ""
      }
      summaryNote={now === null ? undefined : fillTemplate(text.now, { time: timeText(now) })}
      marks={(frame) => {
        const [low, top] = frame.valueScales.start.domain;
        const pixel = (top - low) / width;
        const inSight = spans.filter(({ state }) => !frame.series[state]?.hidden);
        const marks = timelineItems(inSight, tracks, [low, top], pixel, overlap === "merge").map(
          (item): Mark => {
            const [only] = item.spans as [TimelineRowSpan];
            const { from, to } = frame.extent(item.lane);
            const rem = (to - from) / roomOf(item.lane);
            const middle = item.moment
              ? roomOf(item.lane) / 2
              : PAD + item.track * (tall + GAP) + tall / 2;
            const start = Math.max(0, frame.y(item.from));
            const end = Math.min(100, frame.y(item.to));
            const least = ((item.moment ? 12 : 2) / width) * 100;
            const count = item.spans.length;
            const words =
              count > 1
                ? fillTemplate(item.moment ? text.moments : text.spans, { count })
                : only.name || (stateKey === undefined ? "" : (states[only.state]?.label ?? ""));
            const lane = lanes[item.lane]?.name ?? "";
            return {
              ...item,
              id: item.spans.find(({ id }) => id === picked)?.id ?? only.id,
              // Its own series would make the frame leave out all of it as soon as that one is hidden.
              row: item.lane,
              series: item.state < 0 ? undefined : item.state,
              x: (start + end) / 2,
              y: from + middle * rem,
              width: Math.max(least, end - start),
              height: (item.moment ? 1 : tall) * rem,
              title: words ? `${lane}, ${words}` : lane,
              text: words,
              details: factsOf(item),
            };
          },
        );
        latest.current = marks;
        return marks;
      }}
      cursor={{
        locate: (pointer) => itemAt(latest.current, pointer),
        step: (at, key) => {
          const by = key === "ArrowDown" ? 1 : key === "ArrowUp" ? -1 : null;
          const here = latest.current[at];
          if (!by || !here) return null;
          const time = kept.current?.at === at ? kept.current.time : (here.from + here.to) / 2;
          const next = itemInNextLane(latest.current, here.lane, by, time);
          kept.current = { at: next ?? at, time };
          return next ?? at;
        },
      }}
      table={{
        head: [
          indexLabel ?? laneKey,
          ...(stateKey === undefined ? [] : [text.state]),
          ...(nameKey === undefined && events.length === 0 ? [] : [text.name]),
          ...(endKey === undefined ? [text.time] : [text.start, text.end, text.length]),
        ],
        rows: all.map(({ lane, from, to, open, state, name }) => {
          const start = from === null ? noValueLabel : timeText(from);
          return {
            header: laneNames[lane] ?? "",
            cells: [
              ...(stateKey === undefined ? [] : [states[state]?.label ?? ""]),
              ...(nameKey === undefined && events.length === 0 ? [] : [name]),
              ...(endKey === undefined
                ? [start]
                : [
                    start,
                    open ? text.ongoing : to === null ? noValueLabel : timeText(to),
                    from === null || to === null
                      ? noValueLabel
                      : to < from
                        ? text.backwards
                        : spanLength(to - from, locale),
                  ]),
            ],
          };
        }),
      }}
    >
      <ChartPlot>
        <Spans named={labels === "auto"} onWidth={setWidth} />
        {now === null ? null : <Now at={now} />}
        <Marked />
      </ChartPlot>
      {children}
    </ChartFrame>
  );
});

/** Spans of time in lanes: what each machine, person or place was doing when. */
export const TimelineChart = Chart as unknown as <T extends object>(
  props: TimelineChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
