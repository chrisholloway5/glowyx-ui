"use client";

import { cn } from "cn";
import { ChevronRightIcon } from "lucide-react";
import {
  type CSSProperties,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { type ChartFrameView, useChartActive, useChartFrame } from "../../hooks/chart-context.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useHierarchyView } from "../../hooks/use-hierarchy-view.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import type { PartProps } from "../../hooks/use-part.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { exactFormat, round, valueFormat } from "../../lib/chart-utils.js";
import { type DrillNode, drillTree } from "../../lib/drill-bar-chart-tree.js";
import type { HierarchyNode, HierarchyRecord } from "../../lib/hierarchy-data.js";
import {
  Breadcrumbs,
  BreadcrumbsItem,
  BreadcrumbsLink,
  BreadcrumbsList,
  BreadcrumbsSeparator,
} from "../ui/breadcrumbs.js";
import { Button } from "../ui/button.js";
import { type ChartBarLabels, ChartBars } from "./chart-bars.js";
import { type ChartBaseProps, ChartFrame, type ChartFrameText, ChartPlot } from "./chart-frame.js";
import { MarkAction } from "./mark-action.js";

/** The words the chart writes itself, for another language. Places in braces are filled in. */
export interface DrillBarChartText extends ChartFrameText {
  /** Names the way back, a list of buttons. Default "{label}, path". */
  path: string;
  /** Names the top where the data has no name for it. Default "All". */
  top: string;
  /** Stands below the chart before anybody was on a bar. Default "Point at a bar to open it". */
  hint: string;
  /** What the slider adds on a bar that opens. Default "can be opened". */
  opens: string;
  /** Said once a branch is open. Default "{name}: {total}. Bars: {count}". */
  opened: string;
  /** The summary. Default "{name}: {total} in all. Bars: {count}." and "The largest is {name} with {value}." */
  way: string;
  most: string;
}

const english = {
  path: "{label}, path",
  top: "All",
  hint: "Point at a bar to open it",
  opens: "can be opened",
  opened: "{name}: {total}. Bars: {count}",
  way: "{name}: {total} in all. Bars: {count}.",
  most: "The largest is {name} with {value}.",
} satisfies Partial<DrillBarChartText>;

export interface DrillBarChartOwnProps
  extends Omit<
    ChartBaseProps,
    | "legend"
    | "legendPlacement"
    | "hiddenSeries"
    | "defaultHiddenSeries"
    | "onHiddenSeriesChange"
    | "range"
    | "defaultRange"
    | "onRangeChange"
    | "value"
    | "defaultValue"
    | "onValueChange"
    | "idKey"
    | "annotations"
    | "timeZone"
    | "group"
    | "rowWidth"
    | "showLabel"
    | "text"
  > {
  /** The root: its children are the first bars, and theirs what those open into. */
  data: HierarchyNode;
  /** The id of the open branch, when you hold it, and null for the top. */
  rootId?: string | null | undefined;
  defaultRootId?: string | null | undefined;
  /** Called when somebody opens a bar or goes up, with null for the top. */
  onRootIdChange?: ((rootId: string | null) => void) | undefined;
  /** Called with the node whose bar was opened. For the bar of the smallest ones it is the branch they belong to. */
  onOpen?: ((node: HierarchyNode) => void) | undefined;
  /**
   * Fetches the children of a branch when it is first opened. They are kept. A promise that fails shows `errorLabel` and a
   * button to try again.
   */
  loadChildren?:
    | ((id: string, node: HierarchyNode) => Promise<readonly HierarchyNode[]>)
    | undefined;
  /** Whether a node without `children` has some to load. Default true for all of them, with `loadChildren`. */
  hasChildren?: ((node: HierarchyNode) => boolean) | undefined;
  /** Rows for long names, or columns, such as for periods. Default "horizontal". */
  orientation?: "horizontal" | "vertical" | undefined;
  /** The largest bar first, or the order of the data, which periods need. Default "value". */
  sort?: "value" | "none" | undefined;
  /** The values at the bars: beyond their ends, in them where they fit, or in them where they fit and else beyond. Default "auto". */
  labels?: ChartBarLabels | undefined;
  /**
   * Most bars at a time. The smallest go into one more that opens to show them. Default 12, and with `sort="none"` as many
   * as there are.
   */
  maxBars?: number | undefined;
  /** Names the bar of the smallest ones. Default "Other". */
  otherLabel?: string | undefined;
  /** Any CSS colour. A branch whose node has a `color` shows its bars in that one. Default the first chart colour. */
  color?: string | undefined;
  /** Names the values in the tooltip and the table. Default "Value". */
  valueLabel?: string | undefined;
  /** The button below the chart. Default "Open {name}". */
  openLabel?: string | undefined;
  /** Stands in the chart's place when a branch couldn't be loaded. Default "Couldn't load {name}". */
  errorLabel?: string | undefined;
  /** Default "Try again". */
  retryLabel?: string | undefined;
  text?: Partial<DrillBarChartText> | undefined;
}

export type DrillBarChartProps = DrillBarChartOwnProps &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

const slot = "drill-bar-chart";
type Branch = HierarchyRecord<DrillNode>;

/** In rem: the height of a chart with columns, and that of a row with its room, of which a level has at least four. */
const sizes = {
  sm: { upright: 13, row: 1.5 },
  md: { upright: 19, row: 2.25 },
  lg: { upright: 27, row: 3 },
} as const;
const FEWEST = 4;
/** The path above the plot, the line with the button below it, and the gaps. */
const AROUND = 5;
/** The numbers of a value axis under the rows. */
const AXIS = 1.75;
/** A level with few rows gives each this much more room at most, and leaves the rest free. */
const LOOSER = 1.25;

/** Two of one name need two places on the axis. Nobody sees or hears a zero-width space. */
function unlike(names: readonly string[]): string[] {
  const taken = new Set<string>();
  return names.map((name) => {
    let own = name;
    while (taken.has(own)) own += "\u200b";
    taken.add(own);
    return own;
  });
}

/** The way from the top to the open branch, all but the last as buttons. */
function Trail({
  path,
  label,
  topLabel,
  onOpen,
}: {
  path: readonly Branch[];
  label: string;
  topLabel: string;
  onOpen(id: string): void;
}) {
  const hereRef = useRef<HTMLSpanElement>(null);
  /** Whether the focus is on a button that is about to go. */
  const pressedRef = useRef(false);
  const last = path.length - 1;
  const here = path[last]?.id;
  // biome-ignore lint/correctness/useExhaustiveDependencies: it goes with the open branch
  useEffect(() => {
    if (pressedRef.current) hereRef.current?.focus({ preventScroll: true });
    pressedRef.current = false;
  }, [here]);
  return (
    <Breadcrumbs label={label} data-slot={`${slot}-path`} className="shrink-0">
      <BreadcrumbsList size="sm">
        {path.map(({ id, name }, i) => (
          <Fragment key={id}>
            {i > 0 ? <BreadcrumbsSeparator /> : null}
            <BreadcrumbsItem>
              {i === last ? (
                <span
                  ref={hereRef as RefObject<HTMLSpanElement>}
                  data-slot={`${slot}-here`}
                  aria-current="location"
                  tabIndex={-1}
                  dir="auto"
                  className="inline-flex min-h-6 min-w-0 items-center rounded-sm font-medium text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
                >
                  {name || topLabel}
                </span>
              ) : (
                <BreadcrumbsLink
                  render={
                    <button
                      type="button"
                      onClick={() => {
                        pressedRef.current = true;
                        onOpen(id);
                      }}
                      onBlur={() => {
                        pressedRef.current = false;
                      }}
                    />
                  }
                  dir="auto"
                  className="inline-flex min-h-6 items-center text-start"
                >
                  {name || topLabel}
                </BreadcrumbsLink>
              )}
            </BreadcrumbsItem>
          </Fragment>
        ))}
      </BreadcrumbsList>
    </Breadcrumbs>
  );
}

/** Beside the name of a bar that opens. */
function Chevron() {
  return <ChevronRightIcon data-slot={`${slot}-chevron`} className="opacity-70" />;
}

/** Shows by the pointer which bars open. In a horizontal chart their names are part of them. */
function Openers({ opens }: { opens: readonly boolean[] }) {
  const { visible, extent, orientation } = useChartFrame("DrillBarChart");
  const level = orientation === "horizontal";
  return visible.map((row) => {
    if (!opens[row]) return null;
    const { from, to } = extent(row);
    const [start, size] = [`${round(from)}%`, `${round(to - from)}%`];
    return (
      <span
        key={row}
        data-slot={`${slot}-opener`}
        aria-hidden="true"
        className="pointer-events-auto absolute cursor-(--glowyx-cursor-action,pointer)"
        style={
          level
            ? { top: start, height: size, left: "calc(-1 * var(--chart-gutter))", right: 0 }
            : { left: start, width: size, top: 0, bottom: 0 }
        }
      />
    );
  });
}

/** What the parts around the frame need of the cursor, which lives inside it. */
interface Reach {
  goTo: ((id: string) => void) | null;
  /** Tells the line below the chart which bar the reader is on, or was on last. */
  onIndex: ((index: number | null) => void) | null;
}

function Reader({ reachRef }: { reachRef: { current: Reach } }) {
  const { cursor } = useChartActive("DrillBarChart");
  const { goTo, index } = cursor;
  useEffect(() => {
    const reach = reachRef.current;
    reach.goTo = goTo;
    return () => {
      reach.goTo = null;
      reach.onIndex?.(null);
    };
  }, [reachRef, goTo]);
  useEffect(() => {
    reachRef.current.onIndex?.(index);
  }, [reachRef, index]);
  return null;
}

/** The button that opens the bar one was on last. It stays where it is while the level changes. */
function Action({
  bars,
  hint,
  openLabel,
  reachRef,
  onOpen,
}: {
  bars: readonly { name: string; id: string; opens: boolean }[];
  hint: string;
  openLabel: string;
  reachRef: { current: Reach };
  onOpen(id: string): void;
}) {
  // Kept here, so that a pointer that crosses the bars draws this line again and not the chart.
  const [index, setIndex] = useState<number | null>(null);
  useEffect(() => {
    const reach = reachRef.current;
    reach.onIndex = setIndex;
    return () => {
      reach.onIndex = null;
    };
  }, [reachRef]);
  const bar = index === null ? undefined : bars[index];
  return (
    <MarkAction
      slot={`${slot}-action`}
      text={bar?.name ?? (bars.some(({ opens }) => opens) ? hint : "")}
      actionLabel={bar?.opens ? fillTemplate(openLabel, { name: bar.name }) : undefined}
      onAction={bar && (() => onOpen(bar.id))}
    />
  );
}

/** Without word from the page, a node that has no `children` may have some. */
const always = () => true;

/** Where the arrow keys go along rows, and along columns. */
const steps: Record<"horizontal" | "vertical", Partial<Record<string, number>>> = {
  horizontal: { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 },
  vertical: { ArrowDown: -1, ArrowLeft: -1, ArrowUp: 1, ArrowRight: 1 },
};

type Load = "loading" | "failed" | readonly HierarchyNode[];

/** Bars that open into the parts they are made of, with a way back to the top. */
export const DrillBarChart = forwardRef<HTMLElement, DrillBarChartProps>(function DrillBarChart(
  {
    data,
    rootId,
    defaultRootId,
    onRootIdChange,
    onOpen,
    loadChildren,
    hasChildren = always,
    orientation = "horizontal",
    sort = "value",
    labels = "auto",
    maxBars = sort === "value" ? 12 : undefined,
    otherLabel = "Other",
    color,
    valueLabel = "Value",
    openLabel = "Open {name}",
    errorLabel = "Couldn't load {name}",
    retryLabel = "Try again",
    loading = false,
    loadingLabel = "Loading",
    emptyLabel,
    indexLabel = "Name",
    indexAxis,
    valueAxis,
    grid,
    size = "md",
    format,
    locale: given,
    noValueLabel = "No data",
    text: ownText,
    className,
    style,
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(given);
  const text = { ...english, ...ownText };
  const level = orientation === "horizontal";
  const figureRef = useRef<HTMLElement>(null);
  const reachRef = useRef<Reach>({ goTo: null, onIndex: null });

  // What was asked for, by the id of its branch. An answer that comes late waits here until its branch is opened again.
  const [loads, setLoads] = useState<ReadonlyMap<string, Load>>(() => new Map());
  const asked = useRef(new Set<string>());
  const fetches = loadChildren !== undefined;
  const records = useMemo(() => {
    const loaded = new Map<string, readonly HierarchyNode[]>();
    for (const [id, load] of loads) if (typeof load !== "string") loaded.set(id, load);
    return drillTree(data, {
      sort,
      maxBars: maxBars ?? null,
      otherLabel,
      loaded,
      hasChildren: fetches ? hasChildren : undefined,
    });
  }, [data, sort, maxBars, otherLabel, loads, fetches, hasChildren]);

  const plain = valueFormat(locale);
  const nameOf = ({ name }: Branch) => name || text.top;
  const barsOf = ({ node, children: parts }: Branch) => (node.waits ? [] : parts);
  const writeSum = (sum: number | null) =>
    sum === null ? noValueLabel : exactFormat([sum], locale, format).format(sum);
  const openedText = (branch: Branch) =>
    branch.node.waits
      ? `${nameOf(branch)}, ${loadingLabel}`
      : fillTemplate(text.opened, {
          name: nameOf(branch),
          count: plain.format(barsOf(branch).length),
          total: writeSum(branch.node.sum),
        });

  /** The way to the branch that was open before. */
  const before = useRef<readonly string[]>([]);
  const { view, path, canOpen, open, up, region } = useHierarchyView<DrillNode>({
    records,
    drill: true,
    rootId,
    defaultRootId,
    onRootIdChange,
    textOf: openedText,
    // On the way out it is the bar one comes from, and on the way in the first, where the reading begins.
    onLand: (id) => {
      const bar = before.current.includes(id) ? id : view.children[0]?.id;
      if (bar !== undefined) reachRef.current.goTo?.(bar);
    },
  });
  useEffect(() => {
    before.current = path.map(({ id }) => id);
  });
  const { announce, region: news } = useAnnounce();

  const { waits, given: node } = view.node;
  const failed = waits && loads.get(view.id) === "failed";
  const load = () => {
    const { id } = view;
    if (!loadChildren || asked.current.has(id)) return;
    asked.current.add(id);
    const settle = (state: Load) => {
      asked.current.delete(id);
      setLoads((now) => new Map(now).set(id, state));
    };
    setLoads((now) => new Map(now).set(id, "loading"));
    // In a promise of its own, so that one that throws at once has failed too.
    new Promise<readonly HierarchyNode[]>((done) => done(loadChildren(id, node))).then(
      // Somebody's server says nothing where there is nothing.
      (nodes) => settle(nodes ?? []),
      () => settle("failed"),
    );
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: once for each branch that opens, also one that failed before
  useEffect(() => {
    if (waits) load();
    // eslint-disable-next-line -- what it depends on is chosen on purpose
  }, [view.id, waits]);

  // What became of the branch that is open, for those who can't see it.
  const last = useRef({ id: view.id, waits, failed });
  const failedText = fillTemplate(errorLabel, { name: nameOf(view) });
  useEffect(() => {
    const was = last.current;
    last.current = { id: view.id, waits, failed };
    if (was.id !== view.id) return;
    if (was.waits && !waits) announce(openedText(view));
    if (!was.failed && failed) announce(failedText);
  });

  const openBar = (id: string) => {
    const bar = view.children.find((child) => child.id === id);
    if (!bar || !canOpen(id)) return;
    open(id);
    onOpen?.(bar.node.given);
  };

  const parts = barsOf(view);
  const names = unlike(parts.map(({ name }) => name));
  const sums = parts.map(({ node: { sum } }) => sum);
  const bars = parts.map(({ id, name }) => ({ id, name, opens: canOpen(id) }));
  const opens = bars.map((bar) => bar.opens);

  // A share says something only where nothing is taken away again.
  const whole = view.node.sum ?? 0;
  const shares = whole > 0 && sums.every((sum) => (sum ?? 0) >= 0);
  const percent = valueFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  const amounts = exactFormat(sums, locale, format);
  const shareOf = (row: number) => {
    const sum = sums[row] ?? null;
    return shares && sum !== null ? percent.format(sum / whole) : undefined;
  };
  const amountOf = (row: number) => {
    const sum = sums[row] ?? null;
    return sum === null ? noValueLabel : amounts.format(sum);
  };

  const largest = sums.reduce<number>(
    (best, sum, row) =>
      sum !== null && !parts[row]?.node.rest && sum > (sums[best] ?? Number.NEGATIVE_INFINITY)
        ? row
        : best,
    0,
  );
  // A folder may only know what is in it once it is opened. Without any value a chart counts as empty, and nobody could
  // open one: marks as wide as the plot keep the rows there.
  const blank = opens.includes(true) && sums.every((sum) => sum === null);
  const marksOf = ({ extent }: ChartFrameView) =>
    parts.map(({ id, name }, row) => {
      const { from, to } = extent(row);
      const [middle, thickness] = [(from + to) / 2, to - from];
      return {
        id,
        row,
        title: name,
        ...(level
          ? { x: 50, y: middle, width: 100, height: thickness }
          : { x: middle, y: 50, width: thickness, height: 100 }),
      };
    });

  const summary = [
    blank
      ? openedText(view)
      : fillTemplate(text.way, {
          name: nameOf(view),
          count: plain.format(parts.length),
          total: writeSum(view.node.sum),
        }),
    (sums[largest] ?? null) === null
      ? ""
      : fillTemplate(text.most, { name: parts[largest]?.name ?? "", value: amountOf(largest) }),
  ];

  // One height for all levels, or the page below would jump with each.
  const { upright, row } = sizes[size];
  const most = records.reduce((best, record) => Math.max(best, barsOf(record).length), FEWEST);
  // The values stand at the rows, and an axis would say them again.
  const bare = level && labels !== "none";
  const room = most * row;
  const height = level ? room + AROUND + (bare ? 0 : AXIS) : upright;
  const rowHeight = Math.min(row * LOOSER, room / Math.max(1, parts.length));
  const branchColor = [...path].reverse().find((record) => record.node.color)?.node.color;
  const icons: Record<string, ReactNode> = {};
  names.forEach((name, row) => {
    // An empty one keeps the names in line.
    icons[name] = opens[row] ? <Chevron /> : <Fragment />;
  });
  Object.assign(icons, indexAxis?.icons);

  /** Backspace goes up. At the top it does nothing, for there are browsers that go back a page with it. */
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    props.onKeyDown?.(event);
    const { target, key, altKey, ctrlKey, metaKey, defaultPrevented } = event;
    if (key !== "Backspace" || defaultPrevented || altKey || ctrlKey || metaKey) return;
    // Not where it takes a letter away, in something that was added to the chart.
    if ((target as Element).closest("input:not([type=range]), textarea, [contenteditable]")) return;
    event.preventDefault();
    if (view.parent) up();
  };

  const retry: ReactNode = failed ? (
    <div
      data-slot={`${slot}-retry`}
      className="pointer-events-none absolute inset-0 flex items-center justify-center pt-10"
    >
      <Button
        variant="outline"
        size="sm"
        className="pointer-events-auto"
        onClick={() => {
          // The button goes. The box behind it hands the focus to the bars once they are there.
          figureRef.current
            ?.querySelector<HTMLElement>(`[data-slot="${slot}-empty"]`)
            ?.focus({ preventScroll: true });
          load();
        }}
      >
        {retryLabel}
      </Button>
    </div>
  ) : null;

  return (
    <div
      data-slot={`${slot}-root`}
      className={cn(
        "flex h-(--glowyx-drill-bar-chart-height) min-w-0 flex-col gap-2 text-xs",
        // On one line whatever the bar is called: a second one would take room from the bars, which then moved away
        // under the pointer. The bar, the tooltip and the button's name have all of it.
        "[&_[data-slot=drill-bar-chart-action-text]]:truncate [&_[data-slot=drill-bar-chart-action]_button]:block [&_[data-slot=drill-bar-chart-action]_button]:truncate",
        className,
      )}
      style={{ "--glowyx-drill-bar-chart-height": `${height}rem`, ...style } as CSSProperties}
    >
      <Trail
        path={path}
        label={fillTemplate(text.path, { label: props.label })}
        topLabel={text.top}
        onOpen={open}
      />
      <div data-slot={`${slot}-body`} className="relative flex min-h-0 flex-1 flex-col">
        <ChartFrame
          {...props}
          ref={useMergedRefs(ref, figureRef)}
          slot={slot}
          data={names.map((name, row) => ({ name, id: parts[row]?.id ?? "" }))}
          index="name"
          idKey="id"
          rowText={(row) => parts[row]?.name ?? ""}
          series={[{ key: "value" as never, label: valueLabel, color: branchColor ?? color }]}
          values={[sums]}
          mode="band"
          orientation={orientation}
          rowHeight={rowHeight}
          swatch="bar"
          legend={false}
          group={false}
          indexAxis={opens.includes(true) ? { ...indexAxis, icons } : indexAxis}
          valueAxis={{ hidden: bare, ...valueAxis }}
          grid={bare ? { lines: "none", ...grid } : grid}
          noteAt={(_, row) => shareOf(row)}
          marks={blank ? marksOf : undefined}
          cursor={{
            start: 0,
            step: blank
              ? (row, key) => {
                  const by = steps[orientation][key];
                  return by ? Math.min(parts.length - 1, Math.max(0, row + by)) : null;
                }
              : undefined,
            textAt: (row) =>
              `${parts[row]?.name ?? ""}: ${[amountOf(row), shareOf(row), opens[row] && text.opens]
                .filter(Boolean)
                .join(", ")}`,
            onPick: (row) => openBar(parts[row]?.id ?? ""),
          }}
          summaryText={summary.filter(Boolean).join(" ")}
          size={size}
          format={format}
          locale={given}
          indexLabel={indexLabel}
          noValueLabel={noValueLabel}
          loading={(waits && !failed) || (loading && parts.length === 0)}
          loadingLabel={loadingLabel}
          emptyLabel={failed ? failedText : emptyLabel}
          text={ownText}
          onKeyDown={onKeyDown}
          className={cn(
            "h-auto min-h-0 flex-1",
            // Few rows stay close together, with the free room below them.
            level && "[&_[data-slot=drill-bar-chart-stage]]:grow-0",
            // All chevrons in one line between the names and the bars.
            level && "[&_[data-slot=drill-bar-chart-index-icon]]:order-1",
            failed &&
              "[&_[data-slot=drill-bar-chart-empty]]:bg-muted/50 [&_[data-slot=drill-bar-chart-empty]]:pb-10",
          )}
        >
          <ChartPlot>
            <ChartBars
              labels={labels}
              toneAt={(_, row) => (parts[row]?.node.rest ? "neutral" : null)}
            />
            <Openers opens={opens} />
          </ChartPlot>
          <Reader reachRef={reachRef} />
          {children}
        </ChartFrame>
        {retry}
      </div>
      <Action
        bars={bars}
        hint={text.hint}
        openLabel={openLabel}
        reachRef={reachRef}
        onOpen={(id) => {
          // The button goes with this level. The slider stays, and knows where to stand on the next.
          figureRef.current
            ?.querySelector<HTMLElement>(`[data-slot="${slot}-cursor"]`)
            ?.focus({ preventScroll: true });
          openBar(id);
        }}
      />
      {region}
      {news}
    </div>
  );
});
