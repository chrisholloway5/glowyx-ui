"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import { useChartCursor } from "../../hooks/use-chart-cursor.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useHierarchyView } from "../../hooks/use-hierarchy-view.js";
import type { PartProps } from "../../hooks/use-part.js";
import { arcPath, pointOnCircle, type Sector, sectorAt } from "../../lib/arc-path.js";
import { seriesStyle, shadeOf } from "../../lib/chart-marks.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { colorOf, exactFormat, round, valueFormat } from "../../lib/chart-utils.js";
import {
  type HierarchyNode,
  type HierarchyRecord,
  hierarchy,
  pathOf,
} from "../../lib/hierarchy-data.js";
import { ringStep } from "../../lib/mark-steps.js";
import { type PartitionSpan, partitionLayout } from "../../lib/partition-layout.js";
import {
  RIM,
  type SunburstPlace,
  type SunburstView,
  sunburstName,
  sunburstPlace,
  sunburstRings,
  sunburstSector,
} from "../../lib/sunburst-layout.js";
import { ChartFigure, ChartFigurePlot, type ChartFigureProps } from "./chart-figure.js";
import { ChartLegend } from "./chart-legend.js";
import { ChartTooltip } from "./chart-tooltip.js";
import { HierarchyTrail } from "./hierarchy-trail.js";
import { MarkAction } from "./mark-action.js";

/** The words the chart writes itself, for another language. Places in braces are filled in. */
export interface SunburstChartText {
  /** Names the way back above the chart, a list of buttons. Default "{label}, path". */
  path: string;
  /** Names the button that shows all steps of a long way. Default "Show the whole path". */
  wholePath: string;
  /** Names the top where the data has no name for it. Default "All". */
  top: string;
  /** Names a slice that stands for several small ones. Default "{count} more". */
  more: string;
  /** Default "{share} of all". */
  share: string;
  /** What the slider says of a slice with parts. Default "Parts: {count}". */
  parts: string;
  /** Stands below the chart before anybody was on a slice. Default "Point at a part to open it". */
  openHint: string;
  /** The button below the chart. Default "Open {name}". */
  open: string;
  /** The same where slices are picked. Default "Point at a part to select it", "Select {name}" and "Deselect {name}". */
  selectHint: string;
  select: string;
  deselect: string;
  /** Said once a branch is open. Default "{name}: {value}. Parts: {count}". */
  opened: string;
  /** The summary. Default "{name}: {value} in all. Parts: {count}. The largest is {largest} with {share}." */
  summary: string;
}

const english: SunburstChartText = {
  path: "{label}, path",
  wholePath: "Show the whole path",
  top: "All",
  more: "{count} more",
  share: "{share} of all",
  parts: "Parts: {count}",
  openHint: "Point at a part to open it",
  open: "Open {name}",
  selectHint: "Point at a part to select it",
  select: "Select {name}",
  deselect: "Deselect {name}",
  opened: "{name}: {value}. Parts: {count}",
  summary: "{name}: {value} in all. Parts: {count}. The largest is {largest} with {share}.",
};

export interface SunburstChartOwnProps extends ChartFigureProps {
  /** The whole: its children are the first ring, theirs the second. */
  data: HierarchyNode;
  /** How many rings to show at a time. A thin edge outside the last one says that a slice holds more. Default 3. */
  levels?: number | undefined;
  /** The largest slice first, or the order of the data. Default "value". */
  sort?: "value" | "none" | undefined;
  /** Neighbours of fewer degrees than this become one slice. Default 1.5. */
  least?: number | undefined;
  /** Whether a press on a slice opens it, with the way back above the chart. Default true. */
  drill?: boolean | undefined;
  /** The id of the open branch, when you hold it, and null for the top. */
  rootId?: string | null | undefined;
  defaultRootId?: string | null | undefined;
  /** Called when somebody opens a slice or goes up, with null for the top. */
  onRootIdChange?: ((rootId: string | null) => void) | undefined;
  /** The id of the picked slice. With it or `onValueChange`, and `drill={false}`, slices can be picked. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  /** Called with the picked slice, and with null when it is pressed again. */
  onValueChange?: ((value: string | null, node: HierarchyNode | null) => void) | undefined;
  /** Names on the slices that have room for them, or none. Default "auto". */
  labels?: "auto" | "none" | undefined;
  /**
   * What stands in the middle: the slice one is on, or the picked one, and else the open branch; always the open branch; or
   * nothing. With the last two a tooltip names the slice. Default "active".
   */
  center?: "active" | "total" | "none" | undefined;
  /** Whether the first ring is also named above the chart. Default false. */
  legend?: boolean | undefined;
  /** Headers in the tooltip and the table. Default "Value" and "Share". */
  valueLabel?: string | undefined;
  shareLabel?: string | undefined;
  text?: Partial<SunburstChartText> | undefined;
}

export type SunburstChartProps = SunburstChartOwnProps &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

const slot = "sunburst-chart";
/** Between two slices, in the units of the drawing, which has 100. */
const GAP = 0.5;

/** The most the plot grows to, and the same in rem. */
const widths = {
  sm: { most: "max-w-56", rem: 14 },
  md: { most: "max-w-88", rem: 22 },
  lg: { most: "max-w-128", rem: 32 },
} as const;

interface Slice {
  id: string;
  name: string;
  value: number;
  /** The record itself, or for several small ones the branch they belong to. */
  record: HierarchyRecord;
  merged: boolean;
  /** Which ring it is in. The innermost is 1. */
  level: number;
  place: SunburstPlace;
  fill: string;
  ink: string;
  /** Whether it holds more than the rings show. */
  more: boolean;
}

/** The colour of a slice: its own or that of the nearest one around it, a step lighter with each ring. */
function paint(record: HierarchyRecord, level: number) {
  let at = record;
  let steps = 0;
  while (!at.node.color && at.depth > 1 && at.parent) {
    at = at.parent;
    steps += 1;
  }
  const family = at.parent ? at.parent.children.indexOf(at) : 0;
  return shadeOf(seriesStyle(family, at.node.color).color, Math.min(steps, level - 1));
}

/** The slices of a branch, from the middle outwards within each part. */
function slicesOf(
  view: HierarchyRecord,
  levels: number,
  least: number,
  moreOf: (count: number) => string,
): Slice[] {
  const spans = partitionLayout(view, { levels, least: least / 360 });
  // A branch without parts is a ring of its own.
  const marks: PartitionSpan[] =
    spans.length > 1 ? spans.slice(1) : spans.map((span) => ({ ...span, level: 1 }));
  const around = sunburstPlace(view);
  const size = around.to - around.from;
  return marks.map(({ id, node, merged, parent, value, level, start, end }) => {
    const record = (node ?? parent) as HierarchyRecord;
    const { fill, text } = paint((node ?? merged[0]) as HierarchyRecord, level);
    return {
      id,
      record,
      value,
      level,
      fill,
      ink: text,
      name: node ? node.name : moreOf(merged.length),
      merged: !node,
      place: {
        from: around.from + size * start,
        to: around.from + size * end,
        depth: view.depth + level,
      },
      more: level >= levels && !!node?.children.some((child) => child.value > 0),
    };
  });
}

const inPercent = (units: number) => `${round(50 + units)}%`;

/** A tree as rings: the middle is the whole, and each ring outwards a level deeper. */
export const SunburstChart = forwardRef<HTMLElement, SunburstChartProps>(function SunburstChart(
  {
    data,
    levels: givenLevels = 3,
    sort = "value",
    least = 1.5,
    drill = true,
    rootId,
    defaultRootId,
    onRootIdChange,
    value,
    defaultValue,
    onValueChange,
    labels = "auto",
    center = "active",
    legend = false,
    valueLabel = "Value",
    shareLabel = "Share",
    text: ownText,
    size = "md",
    format,
    locale: given,
    indexLabel = "Part",
    noValueLabel = "No data",
    animate,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(given);
  const text = { ...english, ...ownText };
  const levels = Math.max(1, Math.round(givenLevels) || 1);
  const records = useMemo(() => hierarchy(data, { sort }), [data, sort]);
  const top = records[0] as HierarchyRecord;

  const amounts = exactFormat(
    records.map((record) => record.value),
    locale,
    format,
  );
  const plain = valueFormat(locale);
  const percent = valueFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const shareOf = (amount: number) => percent.format(top.value > 0 ? amount / top.value : 0);
  const ofAll = (amount: number) => fillTemplate(text.share, { share: shareOf(amount) });
  const nameOf = (record: HierarchyRecord) => record.name || (record === top ? text.top : "");
  /** The way to a slice from the open branch on, which is above the chart already. */
  const wayTo = (slice: Slice, from: HierarchyRecord) => {
    const names = pathOf(slice.record).slice(from.depth + 1);
    return [...names.map(nameOf), ...(slice.merged ? [slice.name] : [])].join(", ");
  };

  const plotRef = useRef<HTMLDivElement>(null);
  const { view, path, canOpen, open, up, region } = useHierarchyView({
    records,
    drill,
    rootId,
    defaultRootId,
    onRootIdChange,
    textOf: (branch) =>
      fillTemplate(text.opened, {
        name: nameOf(branch),
        value: amounts.format(branch.value),
        count: plain.format(branch.children.length),
      }),
    onLand: (id) => {
      cursor.goTo(id);
      // Under a pointer the middle names the branch that opened. Only the slider shows where it stands now.
      if (!plotRef.current?.querySelector(":focus")) cursor.hide();
    },
  });

  const { more } = text;
  const slices = useMemo(() => {
    const count = new Intl.NumberFormat(locale);
    return slicesOf(view, levels, least, (n) => fillTemplate(more, { count: count.format(n) }));
  }, [view, levels, least, more, locale]);
  const depth = slices.reduce((most, { level }) => Math.max(most, level), 1);
  const { hole, ring } = sunburstRings(depth);
  const { from, to } = useMemo(() => sunburstPlace(view), [view]);
  const target: SunburstView = { from, to, depth: view.depth, hole, ring };
  const sectors = slices.map(({ place }) => sunburstSector(place, target) as Sector);

  // Two movements: slices glide to new values, and an opened branch spreads over the circle.
  const places = [slices.map(({ place }) => place.from), slices.map(({ place }) => place.to)];
  const glide = useChartMotion(places, {
    ref: plotRef,
    series: ["from", "to"],
    keys: slices.map(({ id }) => id),
    animate,
  });
  const frame = [[from, to, view.depth, hole, ring]];
  const spread = useChartMotion(frame, {
    ref: plotRef,
    series: [slot],
    keys: ["from", "to", "depth", "hole", "ring"],
    animate,
    duration: 250,
  });
  const opening = spread.values !== frame;
  const [now] = spread.values as [[number, number, number, number, number]];
  const drawnView = { from: now[0], to: now[1], depth: now[2], hole: now[3], ring: now[4] };
  // While a branch opens, the slices from before lie beneath the new ones until these have spread.
  const [before, setBefore] = useState(slices);
  if (!opening && before !== slices) setBefore(slices);

  const canPick = !drill && (value !== undefined || defaultValue != null || !!onValueChange);
  const [picked, setPicked] = useOwnState(value, defaultValue ?? null, undefined);
  const pickedAt = canPick ? slices.findIndex(({ id }) => id === picked) : -1;
  /** What a press on a slice opens: itself, or for several small ones the branch around them. */
  const opens = ({ record }: Slice) => canOpen(record.id);
  const press = (at: number) => {
    const slice = slices[at];
    if (!slice) return;
    if (drill) return open(slice.record.id);
    if (!canPick || slice.merged) return;
    const next = slice.id === picked ? null : slice.id;
    setPicked(next);
    onValueChange?.(next, next === null ? null : slice.record.node);
  };

  /** The button below the chart goes with its branch. The slider stays, and knows where to stand in the next. */
  const toSlider = () =>
    plotRef.current
      ?.querySelector<HTMLElement>(`[data-slot="${slot}-cursor"]`)
      ?.focus({ preventScroll: true });
  /** Backspace goes up. At the top it does nothing, for there are browsers that go back a page with it. */
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    props.onKeyDown?.(event);
    const { key, altKey, ctrlKey, metaKey, defaultPrevented } = event;
    if (!drill || key !== "Backspace" || defaultPrevented || altKey || ctrlKey || metaKey) return;
    event.preventDefault();
    if (view.parent && (event.target as Element).closest(`[data-slot="${slot}-action"]`))
      toSlider();
    up();
  };

  const step = ringStep(
    slices.map(({ level, place }) => ({ level, start: place.from, end: place.to })),
  );
  const cursor = useChartCursor({
    items: slices.map(({ id }) => id),
    plotRef,
    start: Math.max(0, pickedAt),
    locate: ({ x, y, width, height }) =>
      sectorAt((x / width) * 100 - 50, (y / height) * 100 - 50, sectors),
    textAt: (at) => {
      const slice = slices[at] as Slice;
      const parts = slice.merged ? 0 : slice.record.children.length;
      return `${wayTo(slice, view) || nameOf(view)}: ${[
        amounts.format(slice.value),
        ofAll(slice.value),
        parts > 0 && fillTemplate(text.parts, { count: plain.format(parts) }),
      ]
        .filter(Boolean)
        .join(", ")}`;
    },
    step,
    onPick: drill || canPick ? press : undefined,
  });

  const active = cursor.active === null ? undefined : slices[cursor.active];
  const last = slices[cursor.index ?? pickedAt];
  const front = active ?? slices[pickedAt];
  const lit = useMemo(
    () => new Set(front ? [front.id, ...pathOf(front.record).map(({ id }) => id)] : []),
    [front],
  );

  const middle = center === "active" ? front : undefined;
  const under = sectors[cursor.active ?? -1];
  const spot =
    under && pointOnCircle((under.start + under.end) / 2, (under.inner + under.outer) / 2);
  const fades = "transition-[opacity,fill] duration-150 motion-reduce:transition-none";
  const drawing = opening
    ? [...before.filter(({ id }) => !slices.some((slice) => slice.id === id)), ...slices]
    : slices;
  const placeOf = new Map(
    slices.map(({ id, place }, i) => [
      id,
      {
        ...place,
        from: glide.values[0]?.[i] ?? place.from,
        to: glide.values[1]?.[i] ?? place.to,
      },
    ]),
  );
  const pressable = (slice: Slice) => (drill ? opens(slice) : canPick && !slice.merged);

  /** A press on the middle goes up. The slider's keys and the path above do the same. */
  const onClick = (event: MouseEvent<Element>) => {
    cursor.plot.onClick(event);
    const rect = plotRef.current?.getBoundingClientRect();
    if (!rect || event.defaultPrevented) return;
    const away = Math.hypot(
      event.clientX - rect.left - rect.width / 2,
      event.clientY - rect.top - rect.height / 2,
    );
    if (away < (hole / 100) * rect.width) up();
  };

  const largest = view.children.reduce<HierarchyRecord | undefined>(
    (best, child) => (child.value > (best?.value ?? 0) ? child : best),
    undefined,
  );
  const lastName = last && (last.merged ? nameOf(last.record) : last.name || nameOf(last.record));

  return (
    <ChartFigure
      {...props}
      onKeyDown={onKeyDown}
      ref={ref}
      slot={slot}
      empty={!(top.value > 0)}
      summaryText={
        largest
          ? fillTemplate(text.summary, {
              name: nameOf(view),
              value: amounts.format(view.value),
              count: plain.format(view.children.length),
              largest: nameOf(largest),
              share: shareOf(largest.value),
            })
          : `${nameOf(view)}: ${amounts.format(view.value)}`
      }
      table={{
        head: [indexLabel, valueLabel, shareLabel],
        rows: records.map((record) => ({
          header: record === top ? nameOf(top) : pathOf(record).slice(1).map(nameOf).join(", "),
          cells:
            record.own === null && record.children.length === 0
              ? [noValueLabel, ""]
              : [amounts.format(record.value), shareOf(record.value)],
        })),
      }}
      handle={{
        label: props.label,
        rows: slices.map((slice) => wayTo(slice, top)),
        values: [slices.map((slice) => slice.value)],
        visible: slices.map((_, i) => i),
        series: [
          {
            ...seriesStyle(0),
            key: "value",
            label: valueLabel,
            index: 0,
            hidden: false,
            dimmed: false,
            muted: false,
            axis: "start",
            swatch: "cell",
          },
        ],
        show: cursor.show,
        hide: cursor.hide,
      }}
    >
      {drill ? (
        <HierarchyTrail
          slot={slot}
          label={fillTemplate(text.path, { label: props.label })}
          path={path}
          topLabel={text.top}
          moreLabel={text.wholePath}
          onOpen={open}
        />
      ) : null}
      {legend ? (
        <ChartLegend
          swatch="dot"
          series={top.children
            .filter((child) => child.value > 0)
            .map((child) => ({
              key: child.id,
              label: nameOf(child),
              color: paint(child, 1).fill,
            }))}
        />
      ) : null}
      <div data-slot={`${slot}-room`} className={cn("mx-auto w-full", widths[size].most)}>
        <ChartFigurePlot
          slot={slot}
          label={props.label}
          cursor={{ plot: { ...cursor.plot, onClick }, input: cursor.input }}
          plotRef={plotRef}
          aspect="1"
        >
          <svg
            data-slot={`${slot}-drawing`}
            aria-hidden="true"
            viewBox="-50 -50 100 100"
            className="absolute inset-0 size-full"
          >
            {drawing.map((slice) => {
              const { id, fill, place } = slice;
              const sector = sunburstSector(placeOf.get(id) ?? place, drawnView);
              if (!sector) return null;
              const faded = lit.size > 0 && !lit.has(id);
              return (
                <path
                  key={id}
                  data-slot={`${slot}-slice`}
                  data-level={slice.level}
                  data-active={slice === active ? "" : undefined}
                  data-picked={slice === slices[pickedAt] ? "" : undefined}
                  data-dimmed={faded ? "" : undefined}
                  d={arcPath({ ...sector, outer: sector.outer - GAP, gap: GAP, corner: 0.6 })}
                  className={cn(
                    "fill-(--chart-color) data-dimmed:opacity-35 [print-color-adjust:exact] forced-colors:fill-[Canvas] forced-colors:stroke-[CanvasText] forced-colors:data-active:fill-[Highlight] [vector-effect:non-scaling-stroke]",
                    "data-picked:stroke-2 data-picked:stroke-foreground",
                    fades,
                    pressable(slice) && "cursor-(--glowyx-cursor-action,pointer)",
                  )}
                  style={colorOf(fill)}
                />
              );
            })}
            {opening
              ? null
              : slices.map(({ id, more: holds, fill }, i) =>
                  holds ? (
                    <path
                      key={id}
                      data-slot={`${slot}-edge`}
                      data-dimmed={lit.size > 0 && !lit.has(id) ? "" : undefined}
                      d={arcPath({
                        ...(sectors[i] as Sector),
                        inner: RIM + 0.2,
                        outer: 49.5,
                        gap: GAP,
                      })}
                      className={cn(
                        "fill-(--chart-color) data-dimmed:opacity-35 [print-color-adjust:exact] forced-colors:fill-[CanvasText]",
                        fades,
                      )}
                      style={colorOf(fill)}
                    />
                  ) : null,
                )}
          </svg>
          {labels === "none" || opening || glide.values !== places
            ? null
            : slices.map(({ id, name, ink }, i) => {
                const { x, y, turn, need } = sunburstName(name, sectors[i] as Sector);
                if (!name || need > widths[size].rem) return null;
                const faded = lit.size > 0 && !lit.has(id);
                return (
                  <span
                    key={id}
                    data-slot={`${slot}-name`}
                    aria-hidden="true"
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 overflow-x-clip whitespace-nowrap font-medium text-(--chart-text) text-[0.6875rem] leading-none [print-color-adjust:exact] forced-colors:text-[CanvasText]"
                    style={
                      {
                        left: inPercent(x),
                        top: inPercent(y),
                        rotate: `${round(turn)}deg`,
                        // Nothing of it shows in a plot that is narrower than it needs.
                        maxWidth: `clamp(0rem, (100cqw - ${round(need)}rem) * 999, 100cqw)`,
                        // A slice that fades is hardly darker or lighter than the card.
                        "--chart-text": faded ? "var(--card-foreground)" : ink,
                      } as CSSProperties
                    }
                  >
                    <bdi>{name}</bdi>
                  </span>
                );
              })}
          {center === "none" ? null : (
            <span
              data-slot={`${slot}-middle`}
              aria-hidden="true"
              className={cn(
                "absolute inset-0 m-auto flex flex-col items-center justify-center overflow-hidden rounded-full text-center",
                view.parent && drill
                  ? "cursor-(--glowyx-cursor-action,pointer) hover:bg-muted"
                  : "pointer-events-none",
              )}
              style={{ width: `${round(hole * 2 - 2)}%`, height: `${round(hole * 2 - 2)}%` }}
            >
              <bdi
                data-slot={`${slot}-middle-name`}
                className="wrap-anywhere line-clamp-2 max-w-[84%] text-[0.6875rem] text-muted-foreground leading-tight"
              >
                {middle ? middle.name || nameOf(middle.record) : nameOf(view)}
              </bdi>
              <bdi
                data-slot={`${slot}-middle-value`}
                className="max-w-full truncate font-semibold text-sm tabular-nums @xs:text-lg"
                suppressHydrationWarning
              >
                {amounts.format((middle ?? view).value)}
              </bdi>
              {middle || view !== top ? (
                <bdi
                  data-slot={`${slot}-middle-share`}
                  className="max-w-full truncate text-[0.6875rem] text-muted-foreground tabular-nums leading-tight"
                  suppressHydrationWarning
                >
                  {ofAll((middle ?? view).value)}
                </bdi>
              ) : null}
            </span>
          )}
          {active && spot && center !== "active" ? (
            <ChartTooltip
              x={50 + spot.x}
              y={50 + spot.y}
              title={wayTo(active, view) || nameOf(view)}
              rows={[
                {
                  label: valueLabel,
                  value: amounts.format(active.value),
                  note: shareOf(active.value),
                },
              ]}
            />
          ) : null}
        </ChartFigurePlot>
      </div>
      {drill || canPick ? (
        <MarkAction
          slot={`${slot}-action`}
          text={last ? wayTo(last, view) || nameOf(view) : drill ? text.openHint : text.selectHint}
          actionLabel={
            last && pressable(last)
              ? fillTemplate(drill ? text.open : last.id === picked ? text.deselect : text.select, {
                  name: lastName ?? "",
                })
              : undefined
          }
          onAction={() => {
            const at = slices.indexOf(last as Slice);
            if (drill) toSlider();
            press(at);
          }}
        />
      ) : null}
      {region}
    </ChartFigure>
  );
});
