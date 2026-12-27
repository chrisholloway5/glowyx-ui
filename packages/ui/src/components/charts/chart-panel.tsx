"use client";

import { cn } from "cn";
import { ChartNoAxesColumnIcon } from "lucide-react";
import {
  Children,
  createContext,
  forwardRef,
  isValidElement,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ChartGroupContext,
  type ChartHandle,
  ChartPanelContext,
  type ChartPanelValue,
} from "../../hooks/chart-context.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import type { ChartRange } from "../../hooks/use-chart-range.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useSteadyPending } from "../../hooks/use-steady-pending.js";
import { cardClasses } from "../../lib/card-classes.js";
import { statusChip, statusClasses, statusIcons } from "../../lib/status-styles.js";
import { typeOf } from "../../lib/unwrap-element.js";
import { Button } from "../ui/button.js";
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateMedia,
  EmptyStateTitle,
} from "../ui/empty-state.js";
import { ScrollBox } from "../ui/scroll-box.js";
import { SegmentedControl, SegmentedControlItem } from "../ui/segmented-control.js";
import { Stat, type StatProps } from "../ui/stat.js";
import { ChartSkeleton, type ChartSkeletonShape } from "./chart-skeleton.js";

/** `loading` has nothing to show yet, `refreshing` still shows what was there. */
export type ChartPanelStatus = "ready" | "loading" | "refreshing" | "empty" | "error";
export type ChartPanelView = "chart" | "table";

export interface ChartPanelLabels {
  /** The two choices of the switch. Default `"Chart"` and `"Table"`. */
  chart: string;
  table: string;
  /** Names the switch. Default `"View"`. */
  view: string;
  /** The button after an error. Default `"Try again"`. */
  retry: string;
  /** Said to screen readers. Default `"Loading"`. An empty text is not said. */
  loading: string;
  /** The same when new figures are there. Default `"Updated"`. */
  updated: string;
  /** How something is said of this panel among others. Default `"Visits: Updated"`. */
  announcement: (title: string, text: string) => string;
}

const english: ChartPanelLabels = {
  chart: "Chart",
  table: "Table",
  view: "View",
  retry: "Try again",
  loading: "Loading",
  updated: "Updated",
  announcement: (title, text) => `${title}: ${text}`,
};

export interface ChartPanelOwnProps {
  /** What is known of the figures. Default `"ready"`. */
  status?: ChartPanelStatus | undefined;
  /**
   * Loads the figures again after an error. The button works while `status` is `"loading"` or
   * `"refreshing"`, and until a promise that this returns is settled. Without it there is no button.
   */
  onRetry?: (() => unknown) | undefined;
  /** The same numbers as a table, such as a ChartTable. With it the header has a switch for the two. */
  table?: ReactNode | undefined;
  /** Which of the two shows, when you hold it. */
  view?: ChartPanelView | undefined;
  /** Which of the two shows to begin with. Default `"chart"`. */
  defaultView?: ChartPanelView | undefined;
  onViewChange?: ((view: ChartPanelView) => void) | undefined;
  /** The space inside, the title, and 10, 16 or 24rem for the content, as a chart's own `size`. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** A card of its own, or nothing around it, for one that stands in a card. Default `"card"`. */
  surface?: "card" | "plain" | undefined;
  /** The words, for another language. */
  labels?: Partial<ChartPanelLabels> | undefined;
}

export type ChartPanelProps = ChartPanelOwnProps & PartProps<"div">;

/** What the panel tells what is inside it. */
export interface UseChartPanelReturn {
  status: ChartPanelStatus;
  view: ChartPanelView;
  setView: (view: ChartPanelView) => void;
  /** The chart as it is drawn: its element, rows, series and values. `null` while there is none. */
  chart: ChartHandle | null;
}

interface PanelValue extends UseChartPanelReturn {
  /** What the chart reads by itself. */
  forChart: ChartPanelValue;
  size: "sm" | "md" | "lg";
  labels: ChartPanelLabels;
  table: ReactNode;
  titleId: string;
  nameBy: (id: string | undefined) => void;
  /** What was known last. A load doesn't change it. */
  before: "ready" | "empty" | "error" | undefined;
  /** Whether a load has lasted long enough for a skeleton. */
  waits: boolean;
  /** Whether a new try is on its way. The error stays until that has an answer. */
  retrying: boolean;
  retry: (() => void) | undefined;
}

const PanelContext = createContext<PanelValue | null>(null);

function usePanel(part: string): PanelValue {
  const panel = useContext(PanelContext);
  if (!panel) throw new Error(`Glowyx UI: ${part} must be inside a ChartPanel.`);
  return panel;
}

/** For a button of your own in a Chart Panel, such as one that saves the numbers. `null` outside of one. */
export function useChartPanel(): UseChartPanelReturn | null {
  return useContext(PanelContext);
}

const isBusy = (status: ChartPanelStatus) => status === "loading" || status === "refreshing";

/** Everything, in the units of any axis. A chart takes a `null` for "ask somebody else". */
const wholeRange: ChartRange = [Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY];

const spaces = {
  sm: "gap-(--glowyx-chart-panel-gap,--spacing(3))",
  md: "gap-(--glowyx-chart-panel-gap,--spacing(4))",
  lg: "gap-(--glowyx-chart-panel-gap,--spacing(5))",
};
const paddings = {
  sm: "p-(--glowyx-chart-panel-pad,--spacing(4))",
  md: "p-(--glowyx-chart-panel-pad,--spacing(5))",
  lg: "p-(--glowyx-chart-panel-pad,--spacing(6))",
};

/**
 * The frame of one chart: its title, its figure, what can be done with it, and what stands in its place
 * while it loads, when there is nothing to show and when that failed.
 */
export const ChartPanel = forwardRef<HTMLElement, ChartPanelProps>(function ChartPanel(
  {
    status = "ready",
    onRetry,
    table,
    view: givenView,
    defaultView = "chart",
    onViewChange,
    size = "md",
    surface = "card",
    labels,
    children,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const [chosen, setView] = useControllableState<ChartPanelView>({
    value: givenView,
    defaultValue: defaultView,
    onValueChange: onViewChange,
    name: "view",
  });
  const view = table == null ? "chart" : chosen;

  // The server can't know whether a title follows, and nearly always one does.
  const [namedBy, setNamedBy] = useState<string | undefined>(titleId);
  const title = useRef<string | undefined>(undefined);
  const nameBy = useCallback((id: string | undefined) => {
    title.current = id;
    setNamedBy(id);
  }, []);
  // After the title's own effect, if there is one.
  useIsomorphicLayoutEffect(() => setNamedBy(title.current), []);

  const [trying, setTrying] = useState(false);
  const [before, setBefore] = useState(isBusy(status) ? undefined : status);
  if (!isBusy(status) && status !== before) setBefore(status);
  const retrying = trying || (isBusy(status) && before === "error" && Boolean(onRetry));
  const waits = useSteadyPending(status === "loading" && !retrying, { delay: 150 });

  function retry() {
    const answer = onRetry?.();
    if (typeof (answer as PromiseLike<unknown> | undefined)?.then !== "function") return;
    setTrying(true);
    // Not caught: what went wrong is the caller's to hear.
    void Promise.resolve(answer).finally(() => setTrying(false));
  }

  // What the reader did to the chart. It outlives the chart, which goes while the table shows. A group
  // that shares it holds it for all: kept here as well, it would hide what is done to the others.
  const group = useContext(ChartGroupContext);
  const groupHasRange = group?.range !== undefined;
  const groupHasSeries = group?.hiddenSeries !== undefined;
  const [chart, setChart] = useState<ChartHandle | null>(null);
  const [range, setRange] = useState<ChartRange>();
  const [hiddenSeries, setHiddenSeries] = useState<readonly string[]>();
  const [last, setLast] = useState(status);
  if (last !== status) {
    setLast(status);
    // Other rows: a stretch of the old ones says nothing about them. After a short load the chart is still
    // there, and left to itself would go back to the first stretch it had.
    if (last === "loading") setRange(chart && range ? wholeRange : undefined);
  }
  const hasTable = table != null;
  const forChart = useMemo(
    () => ({
      titleId: namedBy,
      hasTable,
      ...(!groupHasRange && {
        range,
        onRangeChange: (next: ChartRange) => setRange(next ?? wholeRange),
      }),
      ...(!groupHasSeries && { hiddenSeries, onHiddenSeriesChange: setHiddenSeries }),
      register: setChart,
    }),
    [namedBy, hasTable, range, hiddenSeries, groupHasRange, groupHasSeries],
  );

  const panel: PanelValue = {
    status,
    view,
    setView,
    chart,
    forChart,
    size,
    labels: { ...english, ...labels } as ChartPanelLabels,
    table,
    titleId,
    nameBy,
    before,
    waits,
    retrying,
    retry: onRetry && retry,
  };

  return usePart(
    "div",
    "chart-panel",
    cn(
      "flex min-w-0 flex-col",
      surface === "card" && [cardClasses, paddings[size], "break-inside-avoid print:shadow-none"],
      spaces[size],
    ),
    {
      ...props,
      children: <PanelContext.Provider value={panel}>{children}</PanelContext.Provider>,
    },
    ref,
    {
      // Not a section with a name, which would be a landmark: a page with twenty panels has none then.
      role: "group",
      "aria-labelledby": props["aria-label"] ? undefined : namedBy,
      "data-status": status,
      "data-size": size,
    },
  );
});

export type ChartPanelHeaderProps = PartProps<"div">;

/**
 * Title, description and figure below each other, and ChartPanelActions at the end of the line, or below
 * where there is no room. The switch between chart and table stands beside the actions.
 */
export const ChartPanelHeader = forwardRef<HTMLElement, ChartPanelHeaderProps>(
  function ChartPanelHeader({ children, ...props }, ref) {
    const { table, view, setView, labels } = usePanel("ChartPanelHeader");
    const list = Children.toArray(children);
    const isActions = (child: ReactNode) =>
      isValidElement(child) && typeOf(child) === ChartPanelActions;
    const actions = list.filter(isActions);
    return usePart(
      "div",
      "chart-panel-header",
      "flex min-w-0 flex-wrap items-start justify-between gap-x-4 gap-y-3",
      {
        ...props,
        children: (
          <>
            <div
              data-slot="chart-panel-words"
              className="flex min-w-0 grow basis-40 flex-col gap-1"
            >
              {list.filter((child) => !isActions(child))}
            </div>
            {(table != null || actions.length > 0) && (
              <div
                data-slot="chart-panel-tools"
                className="flex min-w-0 max-w-full flex-wrap items-center gap-2 print:hidden"
              >
                {table != null && (
                  <SegmentedControl
                    aria-label={labels.view}
                    size="sm"
                    value={view}
                    onValueChange={(next) => setView(next)}
                  >
                    <SegmentedControlItem value="chart">{labels.chart}</SegmentedControlItem>
                    <SegmentedControlItem value="table">{labels.table}</SegmentedControlItem>
                  </SegmentedControl>
                )}
                {actions}
              </div>
            )}
          </>
        ),
      },
      ref,
    );
  },
);

export interface ChartPanelTitleOwnProps {
  /** The level of the heading. Default `3`. */
  headingLevel?: 2 | 3 | 4 | undefined;
}

export type ChartPanelTitleProps = ChartPanelTitleOwnProps & PartProps<"h3">;

const titles = { sm: "text-sm", md: "text-base", lg: "text-lg" };

/** Names the panel, and the chart in it. */
export const ChartPanelTitle = forwardRef<HTMLElement, ChartPanelTitleProps>(
  function ChartPanelTitle({ headingLevel = 3, id: ownId, ...props }, ref) {
    const { size, titleId, nameBy } = usePanel("ChartPanelTitle");
    const id = ownId ?? titleId;
    useIsomorphicLayoutEffect(() => {
      nameBy(id);
      return () => nameBy(undefined);
    }, [id, nameBy]);
    return usePart(
      `h${headingLevel}` as "h3",
      "chart-panel-title",
      cn("wrap-break-word min-w-0 font-medium", titles[size], "leading-snug"),
      { ...props, id },
      ref,
    );
  },
);

export type ChartPanelDescriptionProps = PartProps<"p">;

/** What is counted, and for when. */
export const ChartPanelDescription = forwardRef<HTMLElement, ChartPanelDescriptionProps>(
  function ChartPanelDescription(props, ref) {
    return usePart(
      "p",
      "chart-panel-description",
      "wrap-break-word min-w-0 text-muted-foreground text-sm",
      props,
      ref,
    );
  },
);

export type ChartPanelStatProps = Omit<StatProps, "loading" | "loadingLabel" | "surface">;

/** The one figure that the chart is about: a StatValue and a StatChange, in a line. */
export const ChartPanelStat = forwardRef<HTMLDivElement, ChartPanelStatProps>(
  function ChartPanelStat({ className, ...props }, ref) {
    const { size, status, before, waits, labels } = usePanel("ChartPanelStat");
    return (
      <Stat
        ref={ref}
        size={size}
        {...props}
        loading={waits}
        loadingLabel={labels.loading}
        className={cn(
          "mt-1 flex-row flex-wrap items-baseline gap-x-2.5 gap-y-0.5",
          // Of a first load nobody knows the figure yet, and a dash would say that there is none.
          status === "loading" && !before && !waits && "invisible",
          className,
        )}
      />
    );
  },
);

export type ChartPanelActionsProps = PartProps<"div">;

/** A period, a menu, a button. Straight in the ChartPanelHeader it stands at its end. Not printed. */
export const ChartPanelActions = forwardRef<HTMLElement, ChartPanelActionsProps>(
  function ChartPanelActions(props, ref) {
    return usePart(
      "div",
      "chart-panel-actions",
      "flex min-w-0 max-w-full flex-wrap items-center gap-2 print:hidden",
      props,
      ref,
    );
  },
);

/** Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */
const css = (
  <style {...{ href: "glowyx-chart-panel", precedence: "default" }}>
    {
      "@keyframes glowyx-chart-panel-bar{from{transform:translateX(calc(-100% * var(--glowyx-chart-panel-dir, 1)))}to{transform:translateX(calc(250% * var(--glowyx-chart-panel-dir, 1)))}}"
    }
  </style>
);

const areaSlot = "chart-panel-content";
/** Holds the height of the last chart for what takes its place. */
const heightName = "--glowyx-chart-panel-height";

/** Around the chart. As it goes, it leaves its height behind for what takes its place. */
function ChartStage({ className, children }: { className: string; children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  useIsomorphicLayoutEffect(() => {
    const area = stage.current?.closest<HTMLElement>(`[data-slot=${areaSlot}]`);
    // It has a height of its own, and may need another one than the last chart.
    area?.style.removeProperty(heightName);
    // This runs while the chart is still in the page, the last moment at which it can be asked.
    return () => {
      // None in a closed tab, and the panel would have none either when that opens.
      if (area?.offsetHeight) area.style.setProperty(heightName, `${area.offsetHeight}px`);
    };
  }, []);
  return (
    <div ref={stage} data-slot="chart-panel-stage" className={className}>
      {children}
    </div>
  );
}

export interface ChartPanelContentOwnProps {
  /** The shape that stands for the chart while it loads. Default `"line"`. */
  skeleton?: ChartSkeletonShape | undefined;
  /** What is said and written when `status` is `"empty"`. Default `"No data"`. */
  emptyLabel?: string | undefined;
  /** A button below that, such as one that clears a filter. */
  emptyAction?: ReactNode | undefined;
  /** What is said and written when `status` is `"error"`. Default `"Could not be loaded"`. */
  errorLabel?: string | undefined;
}

export type ChartPanelContentProps = ChartPanelContentOwnProps & PartProps<"div">;

const leastHeights = {
  sm: "min-h-[var(--glowyx-chart-panel-height,10rem)]",
  md: "min-h-[var(--glowyx-chart-panel-height,16rem)]",
  lg: "min-h-[var(--glowyx-chart-panel-height,24rem)]",
};

/** The chart, or what stands in its place at the same height. */
export const ChartPanelContent = forwardRef<HTMLElement, ChartPanelContentProps>(
  function ChartPanelContent(
    {
      skeleton = "line",
      emptyLabel = "No data",
      emptyAction,
      errorLabel = "Could not be loaded",
      children,
      ...props
    },
    ref,
  ) {
    const panel = usePanel("ChartPanelContent");
    const { status, view, size, labels, before, waits, retrying, retry } = panel;
    const { announce, region } = useAnnounce();
    const refreshes = useSteadyPending(status === "refreshing" && !retrying, { delay: 150 });

    // While a load is short the old chart stays, as it was: its rows may be gone already.
    const kept = useRef({ children, table: panel.table });
    useEffect(() => {
      if (status !== "loading") kept.current = { children, table: panel.table };
    });

    let shown: ChartPanelStatus = status;
    if (waits) shown = "loading";
    else if (retrying) shown = "error";
    else if (isBusy(status)) shown = before ?? (status === "loading" ? "loading" : "ready");

    const body = useRef<HTMLDivElement>(null);
    // Try again goes with the error, and a point of the chart with the chart.
    useFocusHandover(body, `${shown} ${view}`, () => {
      if (body.current) body.current.tabIndex = -1;
      return body.current;
    });

    const say = useStableCallback((now: ChartPanelStatus) => {
      const { loading, updated, announcement } = labels;
      const said = { loading, ready: updated, empty: emptyLabel, error: errorLabel };
      const text = now === "refreshing" ? "" : said[now];
      // An empty one takes back what still waits: that it loads is wrong by now.
      if (!text) return announce("");
      const root = body.current?.closest("[data-slot=chart-panel]");
      const title =
        root?.querySelector("[data-slot=chart-panel-title]")?.textContent ??
        root?.getAttribute("aria-label");
      announce(title ? announcement(title, text) : text);
    });
    const phase = retrying ? "loading" : status;
    const told = useRef(phase);
    useEffect(() => {
      if (told.current === phase) return;
      told.current = phase;
      say(phase);
    }, [phase, say]);

    const ErrorIcon = statusIcons.error;
    let content: ReactNode;
    if (shown === "loading") {
      content = (
        <div
          key="loading"
          data-slot="chart-panel-stage"
          // Its room is there from the start, so nothing moves when it shows.
          className={cn("flex min-w-0 grow flex-col", !waits && "invisible")}
        >
          <ChartSkeleton
            shape={view === "table" ? "rows" : skeleton}
            className="h-auto min-h-0 grow"
          />
        </div>
      );
    } else if (shown === "empty" || shown === "error") {
      const failed = shown === "error";
      content = (
        <div key={shown} data-slot="chart-panel-stage" className="flex min-w-0 grow flex-col">
          <EmptyState size="sm">
            <EmptyStateMedia variant={failed ? "bare" : "chip"}>
              {failed ? (
                <span
                  data-slot="chart-panel-chip"
                  className={cn(statusChip, statusClasses.error, "size-8 [&>svg]:size-4.5")}
                >
                  <ErrorIcon />
                </span>
              ) : (
                <ChartNoAxesColumnIcon />
              )}
            </EmptyStateMedia>
            <EmptyStateTitle render={<p />}>{failed ? errorLabel : emptyLabel}</EmptyStateTitle>
            {(failed ? retry : emptyAction != null) && (
              <EmptyStateActions>
                {failed ? (
                  <Button variant="outline" size="sm" loading={retrying} onClick={retry}>
                    {labels.retry}
                  </Button>
                ) : (
                  emptyAction
                )}
              </EmptyStateActions>
            )}
          </EmptyState>
        </div>
      );
    } else {
      // eslint-disable-next-line -- it wants what an earlier render left there
      const now = status === "loading" ? kept.current : { children, table: panel.table };
      // Greyer and not fainter: old numbers are still there to be read.
      const look = cn(
        "flex min-w-0 grow flex-col justify-center transition-[filter] duration-300 motion-reduce:transition-none",
        refreshes && "saturate-25",
      );
      content =
        view === "table" ? (
          <div key="table" data-slot="chart-panel-stage" className={look}>
            {/* It takes no part in the height, so a long table scrolls where the chart stood. */}
            <ScrollBox axis="y" label={labels.table} className="absolute inset-0 print:static">
              {now.table}
            </ScrollBox>
          </div>
        ) : (
          <ChartStage
            key="chart"
            // A chart that has only its usual height fills the panel; one with a shape of its own doesn't.
            className={cn(look, "[&>figure[class*='_h-(--glowyx-chart-frame-height']]:grow")}
          >
            {now.children}
          </ChartStage>
        );
    }

    return usePart(
      "div",
      areaSlot,
      cn("relative flex min-w-0 grow flex-col", leastHeights[size]),
      {
        ...props,
        children: (
          <>
            {refreshes && (
              <span
                aria-hidden="true"
                data-slot="chart-panel-bar"
                className="pointer-events-none absolute inset-x-0 -top-2 z-10 h-0.5 overflow-hidden rounded-full"
              >
                <span
                  data-slot="chart-panel-light"
                  className="block h-full w-2/5 animate-[glowyx-chart-panel-bar_1.4s_ease-in-out_infinite] rounded-full bg-primary motion-reduce:w-full motion-reduce:animate-none motion-reduce:opacity-60 rtl:[--glowyx-chart-panel-dir:-1] forced-colors:bg-[Highlight]"
                />
                {css}
              </span>
            )}
            {/* Not on the whole area: a busy one keeps back what the live region in it says. */}
            <div
              ref={body}
              data-slot="chart-panel-body"
              aria-busy={isBusy(phase) || undefined}
              className="flex min-w-0 grow flex-col rounded-md focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
            >
              <ChartPanelContext.Provider value={panel.forChart}>
                {content}
              </ChartPanelContext.Provider>
            </div>
            {region}
          </>
        ),
      },
      ref,
    );
  },
);

export type ChartPanelFooterProps = PartProps<"div">;

/** Below the chart: where the figures come from, or a link to all of them. */
export const ChartPanelFooter = forwardRef<HTMLElement, ChartPanelFooterProps>(
  function ChartPanelFooter(props, ref) {
    return usePart(
      "div",
      "chart-panel-footer",
      "wrap-break-word flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 text-muted-foreground text-sm",
      props,
      ref,
    );
  },
);
