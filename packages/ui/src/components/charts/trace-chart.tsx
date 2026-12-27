"use client";

import { cn } from "cn";
import {
  BotIcon,
  ChevronRightIcon,
  ClockAlertIcon,
  SparklesIcon,
  UnlinkIcon,
  WrenchIcon,
  XIcon,
} from "lucide-react";
import {
  Children,
  type CSSProperties,
  createContext,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import {
  ChartActiveContext,
  type ChartActiveView,
  ChartContext,
  type ChartFrameView,
  useOwnState,
} from "../../hooks/chart-context.js";
import { type ChartRange, useChartRange } from "../../hooks/use-chart-range.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useResizeHandle } from "../../hooks/use-resize-handle.js";
import { useVirtualRows } from "../../hooks/use-virtual-rows.js";
import { seriesStyle } from "../../lib/chart-marks.js";
import { colorOf, round } from "../../lib/chart-utils.js";
import { findText } from "../../lib/find-text.js";
import { formatCost, formatTokens } from "../../lib/format-usage.js";
import {
  isActive,
  type RunStatus,
  runStatusIconClasses,
  runStatusIcons,
  runStatusLabels,
  toRunStatus,
} from "../../lib/run-status.js";
import {
  ownStretches,
  shiftOf,
  type TraceRow,
  traceAxis,
  traceRows,
  traceTicks,
  traceTime,
} from "../../lib/trace-chart-rows.js";
import {
  buildTrace,
  type TraceGap,
  type TraceNode,
  type TraceSpan,
  type TraceTree,
} from "../../lib/trace-tree.js";
import { typeOf } from "../../lib/unwrap-element.js";
import { Button } from "../ui/button.js";
import { SearchField } from "../ui/search-field.js";
import { SearchHighlight } from "../ui/search-highlight.js";
import { Toggle } from "../ui/toggle.js";
import { ChartFigure, type ChartFigureProps } from "./chart-figure.js";
import { ChartSwatch } from "./chart-legend.js";

/** A kind of work, by the `group` of its spans. */
export interface TraceChartGroup {
  value: string;
  label: string;
  /** A CSS colour. Default one of the chart colours, by its place. */
  color?: string | undefined;
  /** Stands before each name. Default a small shape in the colour. */
  icon?: ReactNode | undefined;
}

/** What is said of one step. The times are written out, such as "240 milliseconds". */
export interface TraceChartStep {
  name: string;
  group: string | undefined;
  duration: string;
  /** From the start of the trace. */
  start: string;
  /** Whether it has no end yet. */
  running: boolean;
  /** The word for its status, or undefined for one that is just done. */
  status: string | undefined;
  /** How many steps below it failed. */
  errors: number;
  /** Whether it is on the critical path, when that is marked. */
  critical: boolean;
  /** How much earlier it said that it started than it can have. */
  earlier: string | undefined;
  /** Whether the step it belongs to isn't there. */
  orphan: boolean;
}

/** The words of a Trace Chart and of what stands in it, for another language. */
export interface TraceChartLabels {
  /** Heads the names. Default "Step". */
  name: string;
  /** Default "Time". */
  time: string;
  /** Default "Tokens". */
  tokens: string;
  /** Default "Cost". */
  cost: string;
  /** Default "Group". */
  group: string;
  /** Names the line between the names and the bars. Default "Width of the names". */
  resize: string;
  /** What a screen reader says for a row. */
  step: (step: TraceChartStep) => string;
  /** Describes the chart. */
  summary: (trace: { count: number; errors: number; duration: string; slowest: string }) => string;
  /** The button before a name. Default "Open {name}" and "Close {name}". */
  toggle: (name: string, open: boolean) => string;
  /** On a closed step. Default "{count} failed". */
  failed: (count: number) => string;
  /** Default "Missing parent". */
  orphan: string;
  /** For steps whose parents lead back to themselves. Default "Loop". */
  cycle: string;
  /** Default "Its clock said {time} earlier". */
  earlier: (time: string) => string;
  /** Default "Critical path". */
  critical: string;
  /** Stands on a folded pause. Default "{time} without work". */
  fold: (time: string) => string;
  /** Default "No steps match". */
  noMatches: string;
  /** Names the toolbar. Default "Steps". */
  toolbar: string;
  /** Default "Search steps". */
  search: string;
  /** Default "Errors only". */
  errorsOnly: string;
  /** Default "Open all". */
  openAll: string;
  /** Default "Close all". */
  closeAll: string;
  /** What was found. Default "{found} of {count} steps". */
  found: (found: number, count: number) => string;
  /** What shows of a chart that was zoomed. Default "{from} to {to}". */
  range: (from: string, to: string) => string;
  /** Names the details. Default "Details". */
  details: string;
  /** Default "Choose a step to see its details." */
  choose: string;
  /** Default "Status". */
  status: string;
  /** Default "Starts at". */
  start: string;
  /** Default "Took". */
  duration: string;
  /** Default "By itself", the time in which none of the steps below ran. */
  ownTime: string;
  /** The words for each status. */
  statuses: Readonly<Record<RunStatus, string>>;
}

const english: TraceChartLabels = {
  name: "Step",
  time: "Time",
  tokens: "Tokens",
  cost: "Cost",
  group: "Group",
  resize: "Width of the names",
  step: (step) =>
    [
      step.name,
      step.group,
      step.running ? `${step.duration} so far` : step.duration,
      `starts at ${step.start}`,
      step.status,
      step.errors > 0 && `${step.errors} failed inside`,
      step.critical && "on the critical path",
      step.earlier && `its clock said ${step.earlier} earlier`,
      step.orphan && "missing parent",
    ]
      .filter(Boolean)
      .join(", "),
  summary: ({ count, errors, duration, slowest }) =>
    `${count} ${count === 1 ? "step" : "steps"} in ${duration}. ${slowest} took the longest by itself.${errors > 0 ? ` ${errors} failed.` : ""}`,
  toggle: (name, open) => `${open ? "Close" : "Open"} ${name}`,
  failed: (count) => `${count} failed`,
  orphan: "Missing parent",
  cycle: "Loop",
  earlier: (time) => `Its clock said ${time} earlier`,
  critical: "Critical path",
  fold: (time) => `${time} without work`,
  noMatches: "No steps match",
  toolbar: "Steps",
  search: "Search steps",
  errorsOnly: "Errors only",
  openAll: "Open all",
  closeAll: "Close all",
  found: (found, count) => `${found} of ${count} steps`,
  range: (from, to) => `${from} to ${to}`,
  details: "Details",
  choose: "Choose a step to see its details.",
  status: "Status",
  start: "Starts at",
  duration: "Took",
  ownTime: "By itself",
  statuses: runStatusLabels,
};

export interface TraceChartOwnProps
  extends Pick<
    ChartFigureProps,
    | "label"
    | "description"
    | "showLabel"
    | "summary"
    | "emptyLabel"
    | "loading"
    | "loadingLabel"
    | "locale"
  > {
  /** The steps, in any order. Of two with one id the later one counts. */
  spans: readonly TraceSpan[];
  /** What time it is on the scale of the spans, in milliseconds: how far the open ones reach. Default the last time that any span names. */
  now?: number | undefined;
  /** Which steps stand open: their ids, so many levels, or all. */
  expanded?: readonly string[] | number | "all" | undefined;
  /** Default "all". */
  defaultExpanded?: readonly string[] | number | "all" | undefined;
  /** Called with the ids of all steps that then stand open. */
  onExpandedChange?: ((expanded: string[]) => void) | undefined;
  /** The id of the chosen step. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  onValueChange?: ((value: string | null) => void) | undefined;
  /** Marks the chain of steps that decided how long it took. Default false. */
  critical?: boolean | undefined;
  /** Names, colours and icons of the kinds of work. "model", "tool" and "agent" have them, and others are named by their value. */
  groups?: readonly TraceChartGroup[] | undefined;
  /** Default "auto": each time in the unit that suits it. */
  unit?: "auto" | "ms" | "s" | undefined;
  /** What is written: the duration at the end of each bar, the others in columns after them. Default ["duration"]. */
  columns?: readonly ("duration" | "tokens" | "cost" | "group")[] | undefined;
  /** The currency of `cost`. Default "USD". */
  currency?: string | undefined;
  /** Draws a pause that is longer than all the work together as a narrow stretch. Default false. */
  foldGaps?: boolean | undefined;
  /** Shows only the steps that failed, and those above them. */
  errorsOnly?: boolean | undefined;
  /** Default false. */
  defaultErrorsOnly?: boolean | undefined;
  onErrorsOnlyChange?: ((errorsOnly: boolean) => void) | undefined;
  /** Shows only the steps with one of these words in their name, group or note, and those above them. */
  search?: string | undefined;
  /** Default "". */
  defaultSearch?: string | undefined;
  onSearchChange?: ((search: string) => void) | undefined;
  /** What shows of the time axis, in milliseconds from the start. Null shows all of it. */
  range?: ChartRange | undefined;
  defaultRange?: ChartRange | undefined;
  onRangeChange?: ((range: ChartRange) => void) | undefined;
  /** Rows of 24 or 32 px. Default "md". */
  size?: "sm" | "md" | undefined;
  /** How high the rows may get together before they scroll, as a CSS length, or "none". Default "36rem". */
  maxHeight?: string | undefined;
  /** How wide the names are to begin with, in px. Default 240. */
  nameWidth?: number | undefined;
  /** Names the groups below the chart. Default with more than one. */
  legend?: boolean | undefined;
  /** The words it writes, in another language. */
  labels?: Partial<TraceChartLabels> | undefined;
  /** A TraceChartToolbar, TraceChartDetails, a ChartZoom. */
  children?: ReactNode | undefined;
}
export type TraceChartProps = TraceChartOwnProps &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

const slot = "trace-chart";
/** The parts of a treegrid, whose rows are grids of their own here. A browser would take the roles of a <tr> with that. */
const as = {
  head: { role: "row", "aria-rowindex": 1 },
  row: { role: "row" },
  columnheader: { role: "columnheader" },
  gridcell: { role: "gridcell" },
} as const;
/** Below so many rows all are in the page, where the browser's own search finds them. */
const FEW = 200;
/** One list for good: a new one at every render would sort the groups anew. */
const none: readonly TraceChartGroup[] = [];
const known: readonly TraceChartGroup[] = [
  { value: "model", label: "Model", icon: <SparklesIcon /> },
  { value: "tool", label: "Tool", icon: <WrenchIcon /> },
  { value: "agent", label: "Agent", icon: <BotIcon /> },
];

/** A kind of work with its look. */
type Kind = TraceChartGroup & { color: string; index: number };

interface TraceView {
  tree: TraceTree;
  kindOf: (node: TraceNode) => Kind | undefined;
  statusOf: (node: TraceNode) => RunStatus;
  labels: TraceChartLabels;
  locale: string | undefined;
  write: (ms: number) => string;
  cost: (node: TraceNode) => string;
  selected: TraceNode | undefined;
  search: string;
  setSearch: (search: string) => void;
  errorsOnly: boolean;
  setErrorsOnly: (errorsOnly: boolean) => void;
  errors: number;
  /** How many steps match, or null while none are looked for. */
  found: number | null;
  /** Null when there is nothing to open. */
  allOpen: boolean | null;
  openAll: (open: boolean) => void;
  /** What shows of the time, in words. Null for all of it. */
  shown: string | null;
}

const TraceContext = createContext<TraceView | null>(null);
function useTrace(part: string): TraceView {
  const view = useContext(TraceContext);
  if (!view) throw new Error(`A ${part} goes inside a <TraceChart>.`);
  return view;
}

/** The icon of a kind of work, or its shape. */
function KindMark({ kind }: { kind: Kind }) {
  return (
    <span
      data-slot={`${slot}-kind`}
      aria-hidden="true"
      className="flex size-3.5 shrink-0 items-center justify-center text-(--chart-color) [&>svg]:size-3.5"
      style={colorOf(kind.color)}
    >
      {kind.icon ?? <ChartSwatch swatch="point" index={kind.index} color={kind.color} />}
    </span>
  );
}

function StatusMark({ status }: { status: RunStatus }) {
  const Icon = runStatusIcons[status];
  return (
    <Icon
      data-slot={`${slot}-status`}
      aria-hidden="true"
      className={cn("size-3.5 shrink-0", runStatusIconClasses[status])}
    />
  );
}

/** What is left of a stretch in what shows, in percent of it. Null when nothing is. */
type Placed = (offset: number, length: number) => { left: number; width: number } | null;

function Bar({
  node,
  color,
  place,
  least,
  folds,
  running,
  failed,
  critical,
  faded,
  text,
  size,
}: {
  node: TraceNode;
  color: string;
  place: Placed;
  /** Stretches shorter than this, in milliseconds, couldn't be seen. */
  least: number;
  folds: readonly TraceGap[];
  running: boolean;
  failed: boolean;
  critical: boolean;
  faded: boolean;
  text: string | null;
  size: "sm" | "md";
}) {
  const whole = place(node.offset, node.length);
  if (!whole) return null;
  const { left, width } = whole;
  const guessed = node.flags.includes("unfinished");
  // The text of a fold stands behind its bar. Before the bar there is always room, but at the very start.
  const end = node.offset + node.length;
  const before = left > 12 && folds.some((gap) => Math.abs(gap.offset - end) <= gap.length * 1e-3);
  return (
    <>
      <span
        data-slot={`${slot}-bar`}
        data-running={running ? "" : undefined}
        className={cn(
          "pointer-events-none absolute top-1/2 min-w-0.5 -translate-y-1/2 overflow-hidden rounded-(--glowyx-trace-chart-radius,3px) bg-[color-mix(in_oklab,var(--chart-color)_30%,transparent)] [print-color-adjust:exact] @max-md:h-2 forced-colors:border forced-colors:border-[CanvasText]",
          size === "sm"
            ? "h-(--glowyx-trace-chart-bar-height,--spacing(2.5))"
            : "h-(--glowyx-trace-chart-bar-height,--spacing(3.5))",
          // Nobody knows its end: it reaches as far as the step it belongs to.
          guessed && "border border-(--chart-color) border-dashed",
          // It goes on. A gradient and no movement, since dozens may run at a time.
          running &&
            "[mask-image:linear-gradient(to_right,black_calc(100%-min(40%,1.5rem)),rgb(0_0_0/0.25))]",
          faded && "opacity-40",
        )}
        style={{ ...colorOf(color), left: `${round(left)}%`, width: `${round(width)}%` }}
      >
        {/* In full colour where it worked itself. The rest it waited for the steps below it. */}
        {guessed
          ? null
          : ownStretches(node, least, folds).map(({ offset, length }) => {
              const own = place(offset, length);
              return own && width > 0 ? (
                <span
                  key={offset}
                  data-slot={`${slot}-own`}
                  className="absolute inset-y-0 min-w-px bg-(--chart-color) forced-colors:bg-[CanvasText]"
                  style={{
                    left: `${round(((own.left - left) / width) * 100)}%`,
                    width: `${round((own.width / width) * 100)}%`,
                  }}
                />
              ) : null;
            })}
      </span>
      {failed || critical ? (
        <span
          data-slot={critical ? `${slot}-critical` : `${slot}-failed`}
          className={cn(
            "pointer-events-none absolute h-0.5 min-w-0.5 [print-color-adjust:exact]",
            critical
              ? "bg-foreground forced-colors:bg-[Highlight]"
              : "bg-destructive forced-colors:bg-[CanvasText]",
          )}
          style={{
            left: `${round(left)}%`,
            width: `${round(width)}%`,
            top: `calc(50% + ${size === "sm" ? "var(--glowyx-trace-chart-bar-height,0.625rem)" : "var(--glowyx-trace-chart-bar-height,0.875rem)"} / 2 + 0.0625rem)`,
          }}
        />
      ) : null}
      {text === null ? null : (
        <bdi
          data-slot={`${slot}-duration`}
          className={cn(
            "pointer-events-none absolute top-1/2 whitespace-nowrap tabular-nums",
            !before && "-translate-y-1/2",
            failed ? "font-medium text-destructive" : "text-muted-foreground",
          )}
          style={
            before
              ? { left: `calc(${round(left)}% - 6px)`, transform: "translate(-100%, -50%)" }
              : { left: `calc(${round(left + width)}% + 6px)` }
          }
          suppressHydrationWarning
        >
          {text}
        </bdi>
      )}
    </>
  );
}

/** What a ChartZoom asks of the reader's place. A trace has none on its axis. */
const nowhere = {
  own: false,
  cursor: { hold: () => {} },
  hide: () => {},
} as unknown as ChartActiveView;

/** Nested steps of a request or a run on one time axis, to find where the time went. */
export const TraceChart = forwardRef<HTMLElement, TraceChartProps>(function TraceChart(
  {
    spans,
    now,
    expanded,
    defaultExpanded = "all",
    onExpandedChange,
    value,
    defaultValue = null,
    onValueChange,
    critical = false,
    groups = none,
    unit = "auto",
    columns = ["duration"],
    currency = "USD",
    foldGaps = false,
    errorsOnly: givenErrorsOnly,
    defaultErrorsOnly = false,
    onErrorsOnlyChange,
    search: givenSearch,
    defaultSearch = "",
    onSearchChange,
    range: givenRange,
    defaultRange = null,
    onRangeChange,
    size = "md",
    maxHeight = "36rem",
    nameWidth = 240,
    legend,
    labels: ownLabels,
    label,
    locale: givenLocale,
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const id = useId();
  const locale = useFormatLocale(givenLocale) as string | undefined;
  const labels: TraceChartLabels = { ...english, ...ownLabels };
  const tree = useMemo(() => buildTrace(spans, { now }), [spans, now]);
  const total = tree.end - tree.start;
  const write = (ms: number, long = false, apart?: number) =>
    traceTime(ms, { unit, locale, long, apart });

  // ---- The kinds of work: those given, then the others as they come. A new one never changes the colour of another.
  const kinds = useMemo(() => {
    const all = new Map<string, Kind>();
    const add = (group: TraceChartGroup) => {
      const index = all.size;
      all.set(group.value, { ...group, index, color: group.color ?? seriesStyle(index).color });
    };
    groups.forEach(add);
    for (const { group } of spans) {
      if (group && !all.has(group)) {
        add(known.find(({ value }) => value === group) ?? { value: group, label: group });
      }
    }
    return all;
  }, [groups, spans]);
  const kindOf = (node: TraceNode) => (node.span.group ? kinds.get(node.span.group) : undefined);
  /** One without a status has just run, unless it has no end. */
  const statusOf = ({ span, flags }: TraceNode): RunStatus => {
    if (span.status) return toRunStatus(span.status);
    return typeof span.end === "number" || flags.includes("unfinished") ? "done" : "running";
  };

  // ---- What stands open: a rule, and the steps that are the other way round. So steps that come later follow the rule.
  const [rule, setRule] = useState(defaultExpanded);
  const [turned, setTurned] = useState<ReadonlySet<string>>(new Set());
  const open = expanded ?? rule;
  // A trace has thousands of steps, and each is looked up at every key.
  const opened = useMemo(() => new Set(typeof open === "object" ? open : []), [open]);
  const asRule = (node: TraceNode) =>
    open === "all" || (typeof open === "number" ? node.depth < open : opened.has(node.id));
  const isOpen = (node: TraceNode) =>
    asRule(node) !== (expanded === undefined && turned.has(node.id));
  const parents = () => [...tree.byId.values()].filter((node) => node.children.length > 0);
  const tell = (open: (node: TraceNode) => boolean) =>
    onExpandedChange?.(parents().flatMap((node) => (open(node) ? [node.id] : [])));
  const setOpen = (target: TraceNode, open: boolean) => {
    if (isOpen(target) === open) return;
    const next = new Set(turned);
    if (!next.delete(target.id)) next.add(target.id);
    setTurned(next);
    tell((node) => (node === target ? open : isOpen(node)));
  };
  const openAll = (open: boolean) => {
    setRule(open ? "all" : []);
    setTurned(new Set());
    tell(() => open);
  };

  // ---- What is looked for.
  const [search, setSearch] = useOwnState(givenSearch, defaultSearch, onSearchChange);
  const [errorsOnly, setErrorsOnly] = useOwnState(
    givenErrorsOnly,
    defaultErrorsOnly,
    onErrorsOnlyChange,
  );
  const wanted = search.trim();
  const matches = useMemo(() => {
    if (!wanted && !errorsOnly) return undefined;
    const found = new Set<TraceNode>();
    for (const node of tree.byId.values()) {
      const { name, group, note, status } = node.span;
      if (errorsOnly && status !== "error") continue;
      const texts = [name, group && kinds.get(group)?.label, note];
      const has = (text: string | undefined) =>
        text !== undefined && findText(text, wanted, { limit: 1 }).length > 0;
      if (!wanted || texts.some(has)) found.add(node);
    }
    return found;
  }, [tree, kinds, wanted, errorsOnly]);
  const rows = traceRows(tree.roots, isOpen, matches && ((node) => matches.has(node)));

  const [picked, setPicked] = useOwnState(value, defaultValue, onValueChange);
  const path = useMemo(() => new Set(critical ? tree.path : []), [critical, tree]);

  // ---- The axis. A range is in real time, and what is drawn may have folds.
  const axis = useMemo(() => traceAxis(total, tree.gaps, foldGaps), [total, tree, foldGaps]);
  const [heldRange, setRange] = useOwnState<ChartRange>(givenRange, defaultRange, onRangeChange);
  const fold = (range: ChartRange): ChartRange => range && [axis.at(range[0]), axis.at(range[1])];
  const unfold = (range: ChartRange): ChartRange =>
    range && [axis.invert(range[0]), axis.invert(range[1])];
  const least = axis.length * 1e-5;
  /** With digits for a hundredth of what shows, or a short part of a long trace would go from 5m to 5m. */
  const rangeText = (from: number, to: number, long = false) =>
    labels.range(
      ...([from, to].map((time) => write(time, long, (to - from) / 100)) as [string, string]),
    );
  const range = useChartRange({
    full: [0, axis.length],
    range: fold(heldRange),
    onRangeChange: (next) => setRange(unfold(next)),
    minSpan: least,
    textOf: (next) => {
      const [from, to] = unfold(next) ?? [0, total];
      return rangeText(from, to, true);
    },
  });
  const [from, to] = range.range ?? [0, axis.length];
  /** The part of `axis` in percent of what shows. */
  const at = (drawn: number) => (to > from ? ((drawn - from) / (to - from)) * 100 : 0);
  const place: Placed = (offset, length) => {
    const [start, end] = [at(axis.at(offset)), at(axis.at(offset + length))];
    if (start > 100 || end < 0) return null;
    const left = Math.max(0, start);
    return { left, width: Math.min(100, end) - left };
  };
  const times = traceTicks(axis, from, to);
  const apart = Math.min(
    ...times.slice(1).map((time, i) => time - (times[i] as number)),
    to - from,
  );
  const ticks = times.map((time) => ({
    time,
    left: at(axis.at(time)),
    text: time > 0 ? write(time, false, apart) : (0).toLocaleString(locale),
  }));

  // ---- Rows, of which only those near the view are in the page when they are many.
  const scroller = useRef<HTMLDivElement>(null);
  const plotRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState<{ id: string | null; asked: number }>({
    id: null,
    asked: 0,
  });
  let index = -1;
  // One that a closed step has taken in stands for it.
  const start = tree.byId.get(current.id ?? picked ?? "");
  for (let node = start ?? null; node && index < 0; node = node.parent) {
    index = rows.findIndex((row) => row.node === node);
  }
  index = Math.max(0, index);
  const few = rows.length <= FEW;
  const virtual = useVirtualRows({
    count: rows.length,
    getKey: (i) => (rows[i] as TraceRow).node.id,
    estimate: size === "sm" ? 24 : 32,
    scroller,
    overscan: few ? rows.length : 8,
    initialCount: few ? rows.length : 40,
    keep: rows.length > 0 ? [index] : [],
  });

  const { asked } = current;
  useIsomorphicLayoutEffect(() => {
    if (asked === 0) return;
    const row = scroller.current?.querySelector<HTMLElement>("[data-current]");
    row?.focus({ preventScroll: true });
    row?.scrollIntoView?.({ block: "nearest" });
  }, [asked]);
  const go = (row: TraceRow | undefined) => {
    if (row) setCurrent({ id: row.node.id, asked: asked + 1 });
  };
  const pick = ({ node }: TraceRow) => {
    setCurrent({ id: node.id, asked });
    setPicked(node.id === picked ? null : node.id);
  };

  // ---- What a ChartZoom adds.
  const [added, setAdded] = useState<Readonly<Record<string, string>>>({});
  const contribute = useCallback<ChartFrameView["contribute"]>((key, part) => {
    setAdded((before) => {
      const next = { ...before };
      delete next[key];
      return part?.summary ? { ...next, [key]: part.summary } : next;
    });
  }, []);
  const addPlotHandlers = useCallback<ChartFrameView["addPlotHandlers"]>((handlers, options) => {
    const plot = plotRef.current;
    const how = { capture: true, ...options };
    const list = Object.entries(handlers).map(([name, handler]) => {
      const listener = (event: Event) => {
        // The names aren't on the axis, and the line beside them is dragged for itself.
        const { target } = event;
        const beside = target instanceof Element && target.closest("[data-beside]");
        if (!(beside && event.type === "pointerdown")) (handler as EventListener)(event);
      };
      plot?.addEventListener(name, listener, how);
      return [name, listener] as const;
    });
    return () => {
      for (const [name, listener] of list) plot?.removeEventListener(name, listener, how);
    };
  }, []);
  const places = [0, least / 2, least, axis.length];
  const extent = (row: number) => ({ from: at(places[row] ?? 0), to: at(places[row] ?? 0) });
  const zooms = Object.keys(added).length > 0;
  const frame = {
    slot,
    label,
    orientation: "vertical",
    mode: "point",
    size,
    order: [0, 1, 2, 3],
    visible: [0, 1, 2, 3],
    rows: [],
    series: [],
    values: [],
    marks: null,
    extent,
    range,
    plotRef,
    indexScale: {
      domain: [from, to],
      values: places,
      ticks: [],
      band: 0,
      unit: null,
      rowUnit: null,
      at: (drawn) => (typeof drawn === "number" ? at(drawn) : Number.NaN),
      invert: (percent) => from + (percent / 100) * (to - from),
      nearest: () => null,
      extent,
    },
    contribute,
    addPlotHandlers,
  } satisfies Partial<ChartFrameView> as unknown as ChartFrameView;

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const row = rows[index];
    // Ctrl with plus is the browser's own zoom.
    if (!row || event.ctrlKey || event.metaKey || event.altKey) return;
    // The line beside the names has the arrow keys for itself.
    if (!(event.target as Element).closest("[data-id]")) return;
    const { key } = event;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    if (zooms && (key === "+" || key === "=")) range.zoom(2);
    else if (zooms && (key === "-" || key === "_")) range.zoom(0.5);
    else if (zooms && key === "0") range.reset();
    // The bars run from left to right on every page.
    else if (zooms && event.shiftKey && key === "ArrowLeft") range.pan(-0.25);
    else if (zooms && event.shiftKey && key === "ArrowRight") range.pan(0.25);
    else if (key === "ArrowDown") go(rows[index + 1]);
    else if (key === "ArrowUp") go(rows[index - 1]);
    else if (key === "PageDown") go(rows[Math.min(rows.length - 1, index + 10)]);
    else if (key === "PageUp") go(rows[Math.max(0, index - 10)]);
    else if (key === "Home") go(rows[0]);
    else if (key === "End") go(rows[rows.length - 1]);
    else if (key === (rtl ? "ArrowLeft" : "ArrowRight")) {
      if (row.open) go(rows[index + 1]);
      else if (row.open === false) setOpen(row.node, true);
    } else if (key === (rtl ? "ArrowRight" : "ArrowLeft")) {
      if (row.open && !matches) setOpen(row.node, false);
      else go(rows.find(({ node }) => node === row.node.parent));
    } else if (key === "Enter" || key === " ") pick(row);
    else return;
    event.preventDefault();
  };

  // ---- Columns. Each is as wide as its longest text, so that the rows of a long trace line up.
  const [names, setNames] = useState<number | null>(null);
  const namesRef = useRef<HTMLDivElement>(null);
  const { handleProps } = useResizeHandle({
    size: names ?? nameWidth,
    min: 96,
    max: 640,
    controls: `${id}-names`,
    onResize: setNames,
    onReset: () => setNames(null),
  });
  // Until somebody drags it, it goes by the size of the text. The line has to know the pixels before it is taken hold of.
  const measure = () => {
    if (names === null) flushSync(() => setNames(namesRef.current?.offsetWidth || nameWidth));
  };
  const handle = {
    ...handleProps,
    "aria-label": labels.resize,
    onPointerEnter: measure,
    onFocus: measure,
  };
  const cost = ({ span }: TraceNode) => formatCost(span.cost, currency, { locale });
  const texts = {
    tokens: ({ span }: TraceNode) => formatTokens(span.tokens, { locale }),
    cost,
    group: (node: TraceNode) => kindOf(node)?.label ?? "",
  };
  const written = columns.filter((column) => column !== "duration");
  const wanting = written.join(" ");
  const widest = useMemo(() => {
    const most = (column: string, text: (node: TraceNode) => string) =>
      wanting.includes(column)
        ? [...tree.byId.values()].reduce((most, node) => Math.max(most, text(node).length), 0)
        : 0;
    return {
      tokens: most("tokens", ({ span }) => formatTokens(span.tokens, { locale })),
      cost: most("cost", ({ span }) => formatCost(span.cost, currency, { locale })),
      group: most("group", ({ span }) => kinds.get(span.group ?? "")?.label ?? ""),
    };
  }, [tree, kinds, wanting, currency, locale]);
  const widths = written.map((column) => Math.max(widest[column], labels[column].length));
  const withDuration = columns.includes("duration");
  // Once for each trace, and not with every key: a long one has thousands of times to write.
  const { longest, errors, slowest } = useMemo(() => {
    const all = [...tree.byId.values()];
    return {
      longest: all.reduce(
        (most, { length }) => Math.max(most, traceTime(length, { unit, locale }).length),
        0,
      ),
      errors: all.filter(({ span }) => span.status === "error").length,
      slowest: all.reduce<TraceNode | undefined>(
        (most, node) => (most && most.ownTime >= node.ownTime ? most : node),
        undefined,
      ),
    };
  }, [tree, unit, locale]);
  const room = withDuration ? longest : 0;
  const withTree = rows.some(({ node }) => node.children.length > 0 || node.parent);

  const description = [
    labels.summary({
      count: tree.byId.size,
      errors,
      duration: write(total, true),
      slowest: slowest?.span.name ?? "",
    }),
    ...Object.values(added),
  ].join(" ");
  const descriptionId = `${id}-description`;
  const hasWords = props.description !== undefined || props.summary !== false;

  const openable = tree.roots.length > 0 && tree.byId.size > tree.roots.length;
  const inSight = unfold(range.range);
  const view: TraceView = {
    tree,
    kindOf,
    statusOf,
    labels,
    locale,
    write,
    cost,
    selected: tree.byId.get(picked ?? ""),
    search,
    setSearch,
    errorsOnly,
    setErrorsOnly,
    errors,
    found: matches ? matches.size : null,
    allOpen: openable ? parents().every(isOpen) : null,
    openAll,
    shown: inSight && rangeText(...inSight),
  };
  // What stands above the rows comes before them for the keyboard too.
  const parts = Children.toArray(children);
  // `toArray` leaves out what draws nothing, and a text has no type.
  const isAfter = (part: ReactNode) => typeOf(part as ReactElement) === TraceChartDetails;

  const cells =
    "relative grid w-full min-w-0 [grid-template-columns:var(--trace-names)_minmax(0,1fr)_var(--trace-tracks)] @max-md:[grid-template-columns:minmax(0,1fr)]";
  /** The time axis inside of a row: it runs from left to right, with room for a duration at its right. */
  const lane = "ms-(--trace-before) me-(--trace-after)";
  const headed = "py-1.5 font-medium text-muted-foreground";
  const used = [...kinds.values()].filter(({ value }) =>
    spans.some(({ group }) => group === value),
  );

  return (
    <ChartFigure
      {...props}
      ref={ref}
      slot={slot}
      label={label}
      empty={tree.byId.size === 0}
      summaryText={description}
      descriptionId={descriptionId}
    >
      <TraceContext.Provider value={view}>
        <ChartContext.Provider value={frame}>
          <ChartActiveContext.Provider value={nowhere}>
            <div
              data-slot={`${slot}-stage`}
              className={cn(
                "relative grid min-h-0 min-w-0 flex-1 grid-cols-[minmax(0,1fr)] [grid-template-areas:'toolbar'_'above'_'plot'_'details'] [grid-template-rows:auto_auto_minmax(0,1fr)]",
                "@3xl:has-[>[data-slot=trace-chart-details]]:grid-cols-[minmax(0,1fr)_var(--glowyx-trace-chart-details-width,17rem)] @3xl:has-[>[data-slot=trace-chart-details]]:gap-x-4 @3xl:has-[>[data-slot=trace-chart-details]]:[grid-template-areas:'toolbar_toolbar'_'above_above'_'plot_details']",
                // The names go away where there is no room beside them: their row then has two lines.
                "[--trace-names:max(0px,min(var(--trace-wide),45%,calc((100%-28rem)*999)))] [--trace-cols:max(0px,min(var(--trace-sum),calc((100%-28rem)*999)))]",
                "[--trace-after:var(--trace-room)] [--trace-before:0px] rtl:[--trace-after:0px] rtl:[--trace-before:var(--trace-room)]",
                // A ChartZoom lies over the bars, and not over the names and the columns.
                "[&>[data-slot=chart-zoom]]:z-1 [&>[data-slot=chart-zoom]]:ms-[calc(var(--trace-names)+var(--trace-before))] [&>[data-slot=chart-zoom]]:me-[calc(var(--trace-cols)+var(--trace-after))] [&>[data-slot=chart-zoom]]:mt-0",
              )}
              style={
                {
                  "--chart-foot": "0px",
                  "--trace-wide": names === null ? `${nameWidth / 16}rem` : `${names}px`,
                  "--trace-room": room > 0 ? `calc(${room}ch + 0.75rem)` : "2px",
                  "--trace-tracks":
                    widths.map((wide) => `calc(${wide}ch + 1rem)`).join(" ") || "0px",
                  "--trace-sum": `calc(${widths.reduce((sum, wide) => sum + wide, 0)}ch + ${widths.length}rem)`,
                } as CSSProperties
              }
              suppressHydrationWarning
            >
              {parts.filter((part) => !isAfter(part))}
              <div
                data-slot={`${slot}-view`}
                className={cn(
                  "@container relative flex min-h-0 min-w-0 flex-col [grid-area:plot]",
                  rows.length === 0 && "min-h-36",
                )}
              >
                <div
                  ref={plotRef as RefObject<HTMLDivElement>}
                  role="treegrid"
                  aria-label={label}
                  aria-describedby={hasWords ? descriptionId : undefined}
                  aria-rowcount={rows.length + 1}
                  data-slot={`${slot}-grid`}
                  className="flex min-h-0 flex-1 flex-col"
                  onKeyDown={onKeyDown}
                >
                  <div
                    ref={scroller as RefObject<HTMLDivElement>}
                    role="presentation"
                    data-slot={`${slot}-scroller`}
                    className="relative flex min-h-0 flex-1 touch-pan-y flex-col overflow-y-auto overflow-x-hidden overscroll-contain print:max-h-none! print:overflow-visible"
                    style={{ maxHeight }}
                  >
                    <div
                      {...as.head}
                      data-slot={`${slot}-header`}
                      className={cn(
                        cells,
                        "top-0 z-2 shrink-0 border-border border-b bg-card [position:sticky]",
                      )}
                    >
                      <div
                        {...as.columnheader}
                        id={`${id}-names`}
                        ref={namesRef as RefObject<HTMLDivElement>}
                        data-slot={`${slot}-names`}
                        data-beside=""
                        className={cn(headed, "relative min-w-0 truncate @max-md:sr-only")}
                      >
                        {labels.name}
                        <div
                          {...handle}
                          data-slot={`${slot}-handle`}
                          className="absolute inset-y-0 end-0 flex w-6 touch-none cursor-col-resize justify-center rounded-sm before:my-1.5 before:w-px before:bg-border hover:before:bg-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset data-dragging:before:bg-primary forced-colors:before:bg-[CanvasText] forced-colors:hover:before:bg-[Highlight] forced-colors:data-dragging:before:bg-[Highlight] @max-md:hidden print:hidden"
                        />
                      </div>
                      <div
                        {...as.columnheader}
                        data-slot={`${slot}-axis`}
                        className={cn(headed, "@container/axis relative min-w-0")}
                      >
                        <span data-slot={`${slot}-time`} className="sr-only">
                          {labels.time}
                        </span>
                        <div
                          data-slot={`${slot}-plot`}
                          aria-hidden="true"
                          className={cn(lane, "relative h-4")}
                        >
                          {ticks.map(({ time, left, text }, i) => (
                            <bdi
                              key={time}
                              data-slot={`${slot}-tick`}
                              className={cn(
                                "absolute top-0 whitespace-nowrap font-normal tabular-nums",
                                // Five have no room there, and every other one goes.
                                i % 2 === 1 && ticks.length > 4 && "@max-2xs/axis:hidden",
                              )}
                              // The first stands beside the names and the last before the edge: neither goes over it.
                              style={{
                                left: `${round(left)}%`,
                                transform: `translateX(-${round(left)}%)`,
                              }}
                              suppressHydrationWarning
                            >
                              {text}
                            </bdi>
                          ))}
                        </div>
                      </div>
                      {written.map((column) => (
                        <div
                          key={column}
                          {...as.columnheader}
                          data-slot={`${slot}-column`}
                          className={cn(
                            headed,
                            "whitespace-nowrap ps-4 @max-md:hidden",
                            column !== "group" && "text-end",
                          )}
                        >
                          {labels[column]}
                        </div>
                      ))}
                    </div>
                    <div
                      role="presentation"
                      data-slot={`${slot}-body`}
                      // The lines go down as far as details beside them do.
                      className="relative shrink-0 grow"
                    >
                      <div
                        data-slot={`${slot}-lines`}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 start-[calc(var(--trace-names)+var(--trace-before))] end-[calc(var(--trace-cols)+var(--trace-after))]"
                      >
                        {(rows.length > 0 ? ticks : []).map(({ time, left }) => (
                          <span
                            key={time}
                            data-slot={`${slot}-line`}
                            className="absolute inset-y-0 w-px bg-border/60 forced-colors:bg-[CanvasText] forced-colors:opacity-25"
                            style={{ left: `${round(left)}%` }}
                          />
                        ))}
                        {axis.folds.map((gap) => {
                          const found = place(gap.offset, gap.length);
                          return found ? (
                            <span
                              key={gap.offset}
                              data-slot={`${slot}-fold`}
                              className="absolute inset-y-0 flex items-center justify-center overflow-hidden border-border border-x border-dashed bg-[repeating-linear-gradient(135deg,var(--border)_0_1px,transparent_1px_6px)] [print-color-adjust:exact]"
                              style={{
                                left: `${round(found.left)}%`,
                                width: `${round(found.width)}%`,
                              }}
                            >
                              <span
                                data-slot={`${slot}-fold-text`}
                                className="max-h-full truncate rounded-sm bg-card @max-md:hidden px-0.5 py-1 text-muted-foreground [writing-mode:vertical-rl]"
                                suppressHydrationWarning
                              >
                                {labels.fold(write(gap.length))}
                              </span>
                            </span>
                          ) : null;
                        })}
                      </div>
                      <div
                        role="presentation"
                        data-slot={`${slot}-rows`}
                        style={{ paddingTop: virtual.before, paddingBottom: virtual.after }}
                      >
                        {virtual.items.map((item) => {
                          const row = rows[item.index] as TraceRow;
                          const { node, open, match } = row;
                          const { name } = node.span;
                          const status = statusOf(node);
                          const kind = kindOf(node);
                          const running = isActive(status) && typeof node.span.end !== "number";
                          const earlier = shiftOf(node, tree.start);
                          const orphan = node.flags.includes("orphan");
                          const onPath = path.has(node.id);
                          const failed = status === "error";
                          const isCurrent = item.index === index;
                          const own = {
                            ...as.row,
                            tabIndex: isCurrent ? 0 : -1,
                            "aria-rowindex": item.index + 2,
                            "aria-level": node.depth + 1,
                            "aria-posinset": row.place,
                            "aria-setsize": row.among,
                            "aria-expanded": open ?? undefined,
                            "aria-selected": node.id === picked,
                            "aria-label": labels.step({
                              name,
                              group: kind?.label,
                              duration: write(node.length, true),
                              start: write(node.offset, true),
                              running,
                              status: status === "done" ? undefined : labels.statuses[status],
                              errors: node.errors,
                              critical: onPath,
                              earlier: earlier > 0 ? write(earlier, true) : undefined,
                              orphan,
                            }),
                            // The keys are heard on the tree.
                            onClick: () => pick(row),
                          };
                          return (
                            <div
                              key={item.key}
                              ref={item.measure}
                              {...own}
                              data-slot={`${slot}-row`}
                              data-id={node.id}
                              data-current={isCurrent ? "" : undefined}
                              data-selected={node.id === picked ? "" : undefined}
                              data-status={status}
                              className={cn(
                                cells,
                                "scroll-mt-10 cursor-(--glowyx-cursor-action,pointer) select-none items-center rounded-sm hover:bg-foreground/4 focus-visible:z-1 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset data-selected:bg-primary/10 forced-colors:data-selected:outline-2 forced-colors:data-selected:outline-[Highlight] forced-colors:data-selected:-outline-offset-2",
                                size === "sm" ? "min-h-6" : "min-h-8",
                                // The bar belongs to the name above it, and not to the next one.
                                "@max-md:pt-0.5 @max-md:pb-2",
                              )}
                              style={item.gap ? { marginTop: item.gap } : undefined}
                              suppressHydrationWarning
                            >
                              <div
                                {...as.gridcell}
                                data-slot={`${slot}-name`}
                                data-beside=""
                                className="flex min-h-6 min-w-0 items-center gap-1.5 pe-3"
                                // Deep ones stop at half of the room, or nothing would be left of their names.
                                style={{ paddingInlineStart: `min(${node.depth * 0.875}rem, 40%)` }}
                              >
                                {open === null ? (
                                  withTree ? (
                                    <span data-slot={`${slot}-leaf`} className="w-6 shrink-0" />
                                  ) : null
                                ) : (
                                  <button
                                    type="button"
                                    // Left and Right do it from the row. This is for a pointer, and a screen reader on a phone.
                                    tabIndex={-1}
                                    aria-label={labels.toggle(name, open)}
                                    disabled={matches !== undefined}
                                    data-slot={`${slot}-toggle`}
                                    className="flex size-6 shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-sm text-muted-foreground hover:bg-foreground/8 hover:text-foreground disabled:pointer-events-none"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      setOpen(node, !open);
                                      go(row);
                                    }}
                                  >
                                    <ChevronRightIcon
                                      aria-hidden="true"
                                      data-slot={`${slot}-chevron`}
                                      className={cn(
                                        "size-3.5 transition-transform duration-150 motion-reduce:transition-none",
                                        open ? "rotate-90" : "rtl:rotate-180",
                                      )}
                                    />
                                  </button>
                                )}
                                {status !== "done" ? (
                                  <StatusMark status={status} />
                                ) : kind ? (
                                  <KindMark kind={kind} />
                                ) : null}
                                <span
                                  data-slot={`${slot}-text`}
                                  title={name}
                                  // The end of a name is cut, whichever way the page runs.
                                  dir="auto"
                                  className={cn(
                                    "min-w-0 truncate py-0.5",
                                    size === "md" && "text-[0.8125rem]",
                                    match ? "text-foreground" : "text-muted-foreground",
                                    onPath && "font-medium",
                                  )}
                                >
                                  <SearchHighlight query={wanted}>{name}</SearchHighlight>
                                </span>
                                {open === false ? (
                                  <span
                                    data-slot={`${slot}-inside`}
                                    className="shrink-0 rounded-sm bg-foreground/8 px-1 text-muted-foreground tabular-nums"
                                  >
                                    <bdi>+{row.inside}</bdi>
                                  </span>
                                ) : null}
                                {open === false && node.errors > 0 ? (
                                  <span
                                    data-slot={`${slot}-errors`}
                                    title={labels.failed(node.errors)}
                                    className="flex shrink-0 items-center gap-0.5 font-medium text-destructive tabular-nums"
                                  >
                                    <XIcon
                                      aria-hidden="true"
                                      data-slot={`${slot}-error-icon`}
                                      className="size-3"
                                    />
                                    {node.errors}
                                  </span>
                                ) : null}
                                {earlier > 0 ? (
                                  <span
                                    data-slot={`${slot}-shifted`}
                                    title={labels.earlier(write(earlier))}
                                    className="shrink-0 text-muted-foreground"
                                  >
                                    <ClockAlertIcon
                                      aria-hidden="true"
                                      data-slot={`${slot}-clock`}
                                      className="size-3.5"
                                    />
                                  </span>
                                ) : null}
                                {orphan || node.flags.includes("cycle") ? (
                                  <span
                                    data-slot={`${slot}-loose`}
                                    className="flex min-w-6 items-center gap-1 text-muted-foreground"
                                  >
                                    <UnlinkIcon
                                      aria-hidden="true"
                                      data-slot={`${slot}-unlink`}
                                      className="size-3 shrink-0"
                                    />
                                    <span data-slot={`${slot}-loose-text`} className="truncate">
                                      {orphan ? labels.orphan : labels.cycle}
                                    </span>
                                  </span>
                                ) : null}
                              </div>
                              <div
                                {...as.gridcell}
                                data-slot={`${slot}-lane`}
                                className="min-w-0 self-stretch @max-md:h-3.5 @max-md:self-auto"
                              >
                                <div
                                  data-slot={`${slot}-track`}
                                  className={cn(lane, "relative h-full")}
                                >
                                  <Bar
                                    node={node}
                                    color={
                                      kind?.color ??
                                      (kinds.size > 0
                                        ? "var(--muted-foreground, currentColor)"
                                        : seriesStyle(0).color)
                                    }
                                    place={place}
                                    least={(to - from) * 1e-3}
                                    folds={axis.folds}
                                    running={running}
                                    failed={failed}
                                    critical={onPath}
                                    faded={!match}
                                    text={withDuration ? write(node.length) : null}
                                    size={size}
                                  />
                                </div>
                              </div>
                              {written.map((column) => (
                                <div
                                  key={column}
                                  {...as.gridcell}
                                  data-slot={`${slot}-cell`}
                                  className={cn(
                                    "whitespace-nowrap ps-4 text-muted-foreground tabular-nums @max-md:hidden",
                                    column !== "group" && "text-end",
                                  )}
                                  suppressHydrationWarning
                                >
                                  {texts[column](node)}
                                </div>
                              ))}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
                {rows.length === 0 ? (
                  <p
                    data-slot={`${slot}-no-matches`}
                    className="pointer-events-none absolute inset-x-0 top-16 text-center text-muted-foreground text-sm"
                  >
                    {labels.noMatches}
                  </p>
                ) : null}
              </div>
              {parts.filter(isAfter)}
            </div>
          </ChartActiveContext.Provider>
        </ChartContext.Provider>
      </TraceContext.Provider>
      {(legend ?? used.length > 1) || critical ? (
        <ul
          // biome-ignore lint/a11y/noRedundantRoles: Safari drops the role of a list without markers
          role="list"
          data-slot={`${slot}-legend`}
          className="flex list-none flex-wrap gap-x-4 gap-y-1 text-muted-foreground"
        >
          {(legend ?? used.length > 1)
            ? used.map((kind) => (
                <li
                  key={kind.value}
                  data-slot={`${slot}-legend-item`}
                  className="flex items-center gap-1.5"
                >
                  <KindMark kind={kind} />
                  {kind.label}
                </li>
              ))
            : null}
          {critical ? (
            <li data-slot={`${slot}-legend-item`} className="flex items-center gap-1.5">
              <span
                data-slot={`${slot}-legend-line`}
                aria-hidden="true"
                className="h-0.5 w-4 bg-foreground [print-color-adjust:exact] forced-colors:bg-[Highlight]"
              />
              {labels.critical}
            </li>
          ) : null}
        </ul>
      ) : null}
      <p data-slot={`${slot}-status`} role="status" className="sr-only">
        {range.announcement}
      </p>
    </ChartFigure>
  );
});

export interface TraceChartToolbarOwnProps {
  /** Your own buttons, after the others. */
  children?: ReactNode | undefined;
}
export type TraceChartToolbarProps = TraceChartToolbarOwnProps & Omit<PartProps<"div">, "children">;

/** Above a Trace Chart: a search, "Errors only", a button that opens or closes all steps, and how much time shows. */
export const TraceChartToolbar = forwardRef<HTMLElement, TraceChartToolbarProps>(
  function TraceChartToolbar({ children, ...props }, ref) {
    const trace = useTrace("TraceChartToolbar");
    const { labels, write, shown, found, allOpen, errors, tree } = trace;
    const counted = found === null ? undefined : labels.found(found, tree.byId.size);
    return usePart(
      "div",
      "trace-chart-toolbar",
      "mb-3 flex min-w-0 flex-wrap items-center gap-2 [grid-area:toolbar] print:hidden",
      {
        ...props,
        children: (
          <>
            <SearchField
              size="sm"
              value={trace.search}
              onValueChange={(next) => trace.setSearch(next)}
              placeholder={labels.search}
              aria-label={labels.search}
              resultText={counted}
              className="w-48 max-w-full"
            />
            <Toggle
              size="sm"
              variant="outline"
              pressed={trace.errorsOnly}
              onPressedChange={(next) => trace.setErrorsOnly(next)}
              // Pressed, it has to let go when the last error is gone.
              disabled={errors === 0 && !trace.errorsOnly}
            >
              {labels.errorsOnly}
              <span data-slot="trace-chart-count" className="text-muted-foreground tabular-nums">
                {errors}
              </span>
            </Toggle>
            {allOpen === null ? null : (
              <Button
                variant="ghost"
                size="sm"
                disabled={found !== null}
                focusableWhenDisabled
                onClick={() => trace.openAll(!allOpen)}
              >
                {allOpen ? labels.closeAll : labels.openAll}
              </Button>
            )}
            {children}
            <span
              data-slot="trace-chart-range"
              className="ms-auto text-muted-foreground tabular-nums"
              suppressHydrationWarning
            >
              {counted ?? shown ?? write(tree.end - tree.start)}
            </span>
          </>
        ),
      },
      ref,
      { role: "group", "aria-label": labels.toolbar },
    );
  },
);

export interface TraceChartDetailsOwnProps {
  /** What you add below, for the chosen step. */
  children?: ((node: TraceNode) => ReactNode) | undefined;
}
export type TraceChartDetailsProps = TraceChartDetailsOwnProps &
  Omit<PartProps<"section">, "children">;

/** A value of `attributes` as text. */
function textOf(value: unknown): string {
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value, null, 2) ?? String(value);
  } catch {
    // One that holds itself, or a bigint.
    return String(value);
  }
}

/** Beside a Trace Chart, or below it where that is narrow: what is known of the chosen step. */
export const TraceChartDetails = forwardRef<HTMLElement, TraceChartDetailsProps>(
  function TraceChartDetails({ children, ...props }, ref) {
    const { selected, labels, write, kindOf, statusOf, cost, locale, tree } =
      useTrace("TraceChartDetails");
    let content: ReactNode = (
      <p data-slot="trace-chart-choose" className="text-muted-foreground">
        {labels.choose}
      </p>
    );
    if (selected) {
      const { span } = selected;
      const kind = kindOf(selected);
      const status = statusOf(selected);
      const earlier = shiftOf(selected, tree.start);
      const facts: [name: string, value: ReactNode][] = [
        [
          labels.status,
          <span
            key="status"
            data-slot="trace-chart-details-status"
            className="inline-flex items-center gap-1.5"
          >
            <StatusMark status={status} />
            {labels.statuses[status]}
          </span>,
        ],
      ];
      if (kind) facts.push([labels.group, kind.label]);
      facts.push([labels.start, write(selected.offset)], [labels.duration, write(selected.length)]);
      if (selected.children.length > 0) facts.push([labels.ownTime, write(selected.ownTime)]);
      if (typeof span.tokens === "number") {
        facts.push([labels.tokens, formatTokens(span.tokens, { locale })]);
      }
      if (span.cost !== undefined && span.cost !== null) facts.push([labels.cost, cost(selected)]);
      const list = (items: readonly [name: string, value: ReactNode][], code: boolean) => (
        <dl
          data-slot="trace-chart-facts"
          className={cn("grid gap-x-3 gap-y-1.5", !code && "grid-cols-[auto_minmax(0,1fr)]")}
        >
          {items.map(([name, value]) => (
            <div
              key={name}
              data-slot="trace-chart-fact"
              className={code ? "min-w-0" : "col-span-2 grid grid-cols-subgrid"}
            >
              <dt data-slot="trace-chart-fact-name" className="wrap-anywhere text-muted-foreground">
                {name}
              </dt>
              <dd
                data-slot="trace-chart-fact-value"
                className={cn(
                  "wrap-anywhere tabular-nums",
                  code && "whitespace-pre-wrap font-mono",
                )}
                suppressHydrationWarning
              >
                {value}
              </dd>
            </div>
          ))}
        </dl>
      );
      const attributes = Object.entries(span.attributes ?? {});
      content = (
        <>
          <p
            data-slot="trace-chart-details-name"
            className="wrap-anywhere flex items-start gap-1.5 font-medium text-sm"
          >
            {kind ? (
              <span data-slot="trace-chart-details-kind" className="mt-0.75 shrink-0">
                <KindMark kind={kind} />
              </span>
            ) : null}
            <bdi data-slot="trace-chart-details-text" className="min-w-0">
              {span.name}
            </bdi>
          </p>
          {span.note ? (
            <p data-slot="trace-chart-note" className="wrap-anywhere">
              {span.note}
            </p>
          ) : null}
          {list(facts, false)}
          {earlier > 0 ? (
            <p data-slot="trace-chart-earlier" className="text-muted-foreground">
              {labels.earlier(write(earlier))}
            </p>
          ) : null}
          {attributes.length > 0 ? (
            <div data-slot="trace-chart-attributes" className="border-border border-t pt-3">
              {list(
                attributes.map(([name, value]) => [name, textOf(value)]),
                true,
              )}
            </div>
          ) : null}
          {children?.(selected)}
        </>
      );
    }
    return usePart(
      "section",
      "trace-chart-details",
      "mt-3 flex min-w-0 flex-col gap-3 self-start rounded-md border border-border bg-card p-3 text-card-foreground [grid-area:details] @3xl:mt-0",
      { ...props, children: content },
      ref,
      { "aria-label": labels.details },
    );
  },
);
