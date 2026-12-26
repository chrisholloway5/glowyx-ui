"use client";

import type { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { ChevronDownIcon, RotateCcwIcon, SquareIcon } from "lucide-react";
import {
  Children,
  type ComponentPropsWithoutRef,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useElapsed } from "../../hooks/use-elapsed.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFocusWithin } from "../../hooks/use-focus-within.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useThrottledCallback } from "../../hooks/use-throttled-callback.js";
import { type DurationUnit, formatDuration } from "../../lib/duration-format.js";
import { formatElapsed, formatTokens } from "../../lib/format-usage.js";
import {
  isActive,
  type RunStatus,
  runStatusIconClasses,
  runStatusIcons,
  runStatusLabels,
  toRunStatus,
} from "../../lib/run-status.js";
import { epochOf, type InstantLike } from "../../lib/time-zone.js";
import { ShimmerText } from "../effects/shimmer-text.js";
import { Button } from "./button.js";
import { ModelMark } from "./model-mark.js";
import { Progress } from "./progress.js";

/** The words an AgentRunList writes itself. */
export interface AgentRunListLabels {
  /** The state in words. Default: "Pending", "Running", "Waiting for you", "Done", "Failed", "Stopped". */
  status: (status: RunStatus) => string;
  /** The state after a press on Stop, until the run has stopped. Default "Stopping". */
  stopping: string;
  /** Shown when nothing has come from a run for a while. Default "No news for 2 min". */
  noNews: (time: string) => string;
  /** Default "12.8K tokens". */
  tokens: (count: string) => string;
  /** The name of the bar of a run. Default "Progress of Invoice check". */
  progress: (title: string) => string;
  /** Counts the helpers of a run. Default "3 helpers, 2 done". */
  helpers: (count: number, done: number) => string;
  /** What a screen reader says when a run begins to wait. Default "Invoice check needs you." */
  needsYou: (title: string) => string;
  /** What a screen reader says when a run fails. Default "Invoice check failed." */
  failed: (title: string) => string;
  /** Default "Stop". */
  stop: string;
  /** Default "Try again". */
  retry: string;
  /** Default "Answer". */
  answer: string;
}

const english: AgentRunListLabels = {
  status: (status) => runStatusLabels[status],
  stopping: "Stopping",
  noNews: (time) => `No news for ${time}`,
  tokens: (count) => `${count} tokens`,
  progress: (title) => `Progress of ${title}`,
  helpers: (count, done) =>
    count === 1 ? `1 helper${done ? ", done" : ""}` : `${count} helpers, ${done} done`,
  needsYou: (title) => `${title} needs you.`,
  failed: (title) => `${title} failed.`,
  stop: "Stop",
  retry: "Try again",
  answer: "Answer",
};

type Layout = "list" | "grid";
type Size = "sm" | "md";

interface List {
  layout: Layout;
  size: Size;
  labels: AgentRunListLabels;
  locale: Intl.LocalesArgument | undefined;
  staleAfter: number;
  current: string | null;
  /** Opens a run. Without it their titles are plain text. */
  open: ((value: string) => void) | undefined;
}

const ListContext = createContext<List>({
  layout: "list",
  size: "md",
  labels: english,
  locale: undefined,
  staleAfter: 60_000,
  current: null,
  open: undefined,
});

/** The helpers of the run it is around. */
interface Helpers {
  count: number;
  done: number;
  /** Whether one of them, or of theirs, waits for somebody. */
  waits: boolean;
  isFolded: boolean;
  rows: ReactNode;
}

const HelpersContext = createContext<Helpers | null>(null);

/** What the list reads from a run, or from a component of the caller's that takes the same props. */
interface RunElementProps {
  value: string;
  title: string;
  status: RunStatus;
  parentId?: string | null | undefined;
}
type RunElement = ReactElement<RunElementProps>;

/** The runs among some children, those in fragments too. */
function runsIn(children: ReactNode): RunElement[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement<Partial<RunElementProps> & { children?: ReactNode }>(child)) return [];
    if (child.type === Fragment) return runsIn(child.props.children);
    const { value, status } = child.props;
    return typeof value === "string" && status !== undefined ? [child as RunElement] : [];
  });
}

/** Who has to be seen first. */
const ranks: Record<RunStatus, number> = {
  waiting: 0,
  error: 1,
  running: 2,
  pending: 3,
  done: 4,
  stopped: 4,
};

/** The runs by their parent. Those without one, or whose parent isn't there, are under `null`. */
function treeOf(runs: readonly RunElement[]): Map<string | null, RunElement[]> {
  const known = new Map(runs.map((run) => [run.props.value, run]));
  const tree = new Map<string | null, RunElement[]>();
  for (const run of known.values()) {
    let parent = run.props.parentId ?? null;
    // Up to the top. Whoever comes round to itself has no top, and would never be drawn.
    const seen = new Set<string>();
    for (let at: string | null = run.props.value; at !== null; ) {
      if (seen.has(at)) {
        parent = null;
        break;
      }
      seen.add(at);
      const above: string | null = known.get(at)?.props.parentId ?? null;
      at = above !== null && known.has(above) ? above : null;
    }
    if (parent !== null && !known.has(parent)) parent = null;
    tree.set(parent, [...(tree.get(parent) ?? []), run]);
  }
  return tree;
}

/** The helpers of a run, and theirs. */
const below = (tree: ReturnType<typeof treeOf>, value: string): RunElement[] =>
  (tree.get(value) ?? []).flatMap((run) => [run, ...below(tree, run.props.value)]);

interface Arrangement {
  /** The values of all runs, in the order they are drawn in below their parents. */
  order: readonly string[];
  /** The runs whose helpers are all done, and theirs. */
  folded: readonly string[];
}

function arrange(tree: ReturnType<typeof treeOf>, byAttention: boolean): Arrangement {
  const rankOf = (run: RunElement): number =>
    Math.min(
      ranks[toRunStatus(run.props.status)],
      // A helper that waits brings its parent up, or nobody would see it.
      ...(tree.get(run.props.value) ?? []).map(rankOf),
    );
  const all = [...tree.values()].flat();
  const folded = all
    .filter(({ props }) => {
      const helpers = below(tree, props.value);
      return (
        helpers.length > 0 && helpers.every((helper) => toRunStatus(helper.props.status) === "done")
      );
    })
    .map(({ props }) => props.value);
  const ranked = all.map((run) => ({
    value: run.props.value,
    rank: byAttention ? rankOf(run) : 0,
  }));
  return { order: ranked.sort((a, b) => a.rank - b.rank).map(({ value }) => value), folded };
}

const same = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((value, i) => value === b[i]);

/** The arrangement of before, for as long as somebody is about to press something in it. */
function hold(kept: Arrangement, fresh: Arrangement, byAttention: boolean): Arrangement {
  const isKnown = (value: string) => kept.order.includes(value);
  const order = [
    ...kept.order.filter((value) => fresh.order.includes(value)),
    ...fresh.order.filter((value) => !isKnown(value)),
  ];
  const folded = fresh.order.filter((value) =>
    (isKnown(value) ? kept : fresh).folded.includes(value),
  );
  return { order: byAttention ? order : fresh.order, folded };
}

export interface AgentRunListOwnProps {
  /** The name of the list, for screen readers. */
  label: string;
  /** Rows on one card, or a card for each run, side by side from 18rem on. Default `"list"`. */
  layout?: Layout | undefined;
  /** The room in a row. Default `"md"`. */
  size?: Size | undefined;
  /**
   * `"attention"` puts first what waits for somebody, then what failed, runs and is done. Nothing
   * moves while the pointer or the focus is in the list. Default `"none"`, the order of the children.
   */
  sort?: "attention" | "none" | undefined;
  /** The run that is open beside the list, by its `value`. `null` for none. */
  value?: string | null | undefined;
  /** The run that is open at first. Default `null`. */
  defaultValue?: string | null | undefined;
  /** Called when somebody opens a run. With it, or a value, the titles are buttons. */
  onValueChange?: ((value: string) => void) | undefined;
  /** After how many milliseconds without news a running one says so. Default `60000`. */
  staleAfter?: number | undefined;
  /** The language of the figures. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words it writes itself, for another language. */
  labels?: Partial<AgentRunListLabels> | undefined;
  /** AgentRuns. What isn't one, such as an EmptyState, shows only while there are none. */
  children?: ReactNode | undefined;
}

export type AgentRunListProps = AgentRunListOwnProps &
  Omit<PartProps<"div">, keyof AgentRunListOwnProps>;

/**
 * Agents at work side by side. It reads `value`, `title`, `status` and `parentId` of its children, so a
 * component of your own around AgentRun takes these too.
 */
export const AgentRunList = forwardRef<HTMLElement, AgentRunListProps>(function AgentRunList(
  {
    label,
    layout = "list",
    size = "md",
    sort = "none",
    value,
    defaultValue,
    onValueChange,
    staleAfter = 60_000,
    locale: ownLocale,
    labels: ownLabels,
    children,
    ...props
  },
  forwardedRef,
) {
  const labels = { ...english, ...ownLabels };
  const locale = useFormatLocale(ownLocale);
  const [current, setCurrent] = useControllableState<string | null>({
    value,
    defaultValue: defaultValue ?? null,
    // A press opens a run and never closes it, so it isn't null.
    onValueChange: onValueChange as (value: string | null) => void,
  });

  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs(forwardedRef, root);
  const [hasPointer, setHasPointer] = useState(false);
  const isHeld = useFocusWithin(root) || hasPointer;

  const runs = runsIn(children);
  const tree = treeOf(runs);
  const byAttention = sort === "attention";
  const fresh = arrange(tree, byAttention);
  const [kept, setKept] = useState(fresh);
  const shown = isHeld ? hold(kept, fresh, byAttention) : fresh;
  // In the render, so that what is held is what was last seen.
  if (!same(shown.order, kept.order) || !same(shown.folded, kept.folded)) setKept(shown);

  const { announce, region } = useAnnounce();
  const before = useRef<ReadonlyMap<string, RunStatus> | null>(null);
  /** What isn't spoken yet: the next one takes its place, and would silence it. */
  const unspoken = useRef<{ texts: string[]; at: number }>({ texts: [], at: 0 });
  useEffect(() => {
    const last = before.current;
    before.current = new Map(runs.map(({ props }) => [props.value, toRunStatus(props.status)]));
    // What is there when the page opens is read like the rest of it.
    if (!last) return;
    const news = runs.flatMap(({ props }) => {
      const status = toRunStatus(props.status);
      if (last.get(props.value) === status) return [];
      if (status === "waiting") return [labels.needsYou(props.title)];
      return status === "error" ? [labels.failed(props.title)] : [];
    });
    if (news.length === 0) return;
    // eslint-disable-next-line -- an effect asks for the time, and not the render
    const now = Date.now();
    const { texts, at } = unspoken.current;
    unspoken.current = { texts: [...(now - at < 500 ? texts : []), ...news], at: now };
    announce(unspoken.current.texts.join(" "));
  });

  const places = new Map(shown.order.map((value, place) => [value, place]));
  const placeOf = ({ props }: RunElement) => places.get(props.value) ?? 0;
  const rowsOf = (parent: string | null): ReactNode =>
    [...(tree.get(parent) ?? [])]
      .sort((a, b) => placeOf(a) - placeOf(b))
      .map((run) => {
        const { value } = run.props;
        const helpers = tree.get(value);
        return (
          <HelpersContext.Provider
            key={value}
            value={
              helpers
                ? {
                    count: helpers.length,
                    done: helpers.filter(({ props }) => toRunStatus(props.status) === "done")
                      .length,
                    waits: below(tree, value).some(
                      ({ props }) => toRunStatus(props.status) === "waiting",
                    ),
                    isFolded: shown.folded.includes(value),
                    rows: rowsOf(value),
                  }
                : null
            }
          >
            {run}
          </HelpersContext.Provider>
        );
      });

  const canOpen = value !== undefined || defaultValue !== undefined || onValueChange !== undefined;
  const list: List = {
    layout,
    size,
    labels,
    locale,
    staleAfter,
    current,
    open: canOpen ? setCurrent : undefined,
  };

  return usePart(
    "div",
    "agent-run-list",
    "relative w-full min-w-0 text-sm",
    {
      ...props,
      children: (
        <ListContext.Provider value={list}>
          {runs.length > 0 ? (
            <ul
              // biome-ignore lint/a11y/noRedundantRoles: Safari takes the role from a list without bullets.
              role="list"
              aria-label={label}
              data-slot="agent-run-list-items"
              className={cn(
                "m-0 list-none p-0",
                layout === "grid"
                  ? "grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-3"
                  : "overflow-clip rounded-(--glowyx-agent-run-list-radius,--theme(--radius-xl)) border border-border bg-card text-card-foreground shadow-foreground/6 shadow-xs",
              )}
            >
              {rowsOf(null)}
            </ul>
          ) : (
            children
          )}
          {region}
        </ListContext.Provider>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      "data-layout": layout,
      "data-size": size,
      onPointerEnter: () => setHasPointer(true),
      onPointerLeave: () => setHasPointer(false),
    },
  );
});

/** What AgentRunActions takes from its run. */
interface Run {
  status: RunStatus;
  titleId: string;
  isStopping: boolean;
  setStopping: (isStopping: boolean) => void;
}

const RunContext = createContext<Run | null>(null);

/** What a browser's timer can wait, some 24 days. A longer one would run at once. */
const LONGEST = 2 ** 31 - 1;

const unitsOf = (seconds: number): DurationUnit[] =>
  seconds < 60 ? ["second"] : seconds < 3600 ? ["minute"] : ["hour", "minute"];

/** How long nothing has come from a run that should be at work, as text, or `null`. */
function useSilence(news: string, updatedAt: InstantLike | null | undefined, isRunning: boolean) {
  const { staleAfter, locale } = useContext(ListContext);
  const at = updatedAt == null ? null : epochOf(updatedAt);
  const key = `${at} ${news}`;
  const [silence, setSilence] = useState<{ key: string; since: number } | null>(null);
  useEffect(() => {
    const since = at ?? Date.now();
    const left = Math.max(0, since + staleAfter - Date.now());
    if (!isRunning || left > LONGEST) return;
    const timer = setTimeout(() => setSilence({ key, since }), left);
    return () => clearTimeout(timer);
  }, [key, at, staleAfter, isRunning]);
  const isSilent = isRunning && silence?.key === key;
  const passed = useElapsed(isSilent ? silence.since : null);
  if (passed === null) return null;
  const seconds = Math.floor(passed / 1000);
  return formatDuration(seconds, { units: unitsOf(seconds), style: "short", locale });
}

/** The newest text, but at most one each second. One that comes with another state is there at once. */
function useCalmText(text: string | undefined, status: RunStatus): string | undefined {
  const [shown, setShown] = useState({ text, status });
  const show = useThrottledCallback(setShown, 1000);
  useEffect(() => show({ text, status }), [show, text, status]);
  return shown.status === status ? shown.text : text;
}

export interface AgentRunOwnProps {
  /** Its id, which no other run in the list has. */
  value: string;
  /** What it was asked to do, in a few words. */
  title: string;
  /** Who does it. */
  agent?: string | undefined;
  /** Where it stands. */
  status: RunStatus;
  /** What it does now, or what it waits for. A new text shows at most once a second. */
  activity?: string | undefined;
  /** How far it is, from 0 to 100. Leave it out when nobody knows: there is no bar then. */
  progress?: number | null | undefined;
  /** When it began: a Date, milliseconds or an ISO text with its zone. */
  startedAt?: InstantLike | null | undefined;
  /** When it ended. The time then stands still, on a page that is opened later too. */
  endedAt?: InstantLike | null | undefined;
  /**
   * When something last came from it. Default: when its status, activity, progress or tokens last
   * changed here.
   */
  updatedAt?: InstantLike | null | undefined;
  /** What came out, in one line. Shown once it is done or stopped. */
  result?: ReactNode | undefined;
  /** Why it failed. */
  error?: ReactNode | undefined;
  /** The model it uses. */
  model?: string | undefined;
  /** How many tokens it has used. */
  tokens?: number | null | undefined;
  /** The `value` of the run that started it. It stands under that one. */
  parentId?: string | null | undefined;
  /** The page of the run. Its title is then a link. */
  href?: string | undefined;
  /** The link of your router for the title: `<Link href="…" />`. */
  render?: useRender.ComponentProps<"a">["render"] | undefined;
  /** AgentRunActions, at the end of the row. */
  children?: ReactNode | undefined;
}

export type AgentRunProps = AgentRunOwnProps &
  Omit<ComponentPropsWithoutRef<"li">, keyof AgentRunOwnProps>;

const rowSizes: Record<Size, string> = { sm: "gap-2.5 px-3 py-2", md: "gap-3 px-4 py-3" };

/** Each has 4.5:1 for muted text on it. */
const waitingFill =
  "bg-[color-mix(in_oklab,--theme(--color-warning)_calc(18%_-_4%_*_var(--glow-dark,0)),--theme(--color-card))]";
const currentFill = "bg-[color-mix(in_oklab,--theme(--color-primary)_8%,--theme(--color-card))]";

/** One run. A press anywhere on it opens it, though the title alone is the button or the link. */
export const AgentRun = forwardRef<HTMLLIElement, AgentRunProps>(function AgentRun(
  {
    value,
    title,
    agent,
    status: statusProp,
    activity,
    progress,
    startedAt,
    endedAt,
    updatedAt,
    result,
    error,
    model,
    tokens,
    // eslint-disable-next-line -- the list has read it, and the element has no such attribute
    parentId: _parentId,
    href,
    render,
    className,
    children,
    ...props
  },
  ref,
) {
  const list = useContext(ListContext);
  const { layout, size, labels, locale, current, open } = list;
  const helpers = useContext(HelpersContext);
  const status = toRunStatus(statusProp);
  const id = useId();
  const titleId = `${id}title`;
  const helpersId = `${id}helpers`;
  const isCurrent = current === value;

  /** The state in which somebody pressed Stop: another one is the answer to it. */
  const [stoppedIn, setStoppedIn] = useState<RunStatus | null>(null);
  if (stoppedIn !== null && stoppedIn !== status) setStoppedIn(null);
  const isStopping = stoppedIn === status;
  const isWorking = status === "running" && !isStopping;

  const elapsed = useElapsed(startedAt, { endedAt, running: isActive(status) });
  const silence = useSilence(`${status} ${progress} ${tokens} ${activity}`, updatedAt, isWorking);
  const calm = useCalmText(activity, status);

  const row = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLElement>(null);
  // Stop and Try again go when it is done, and the focus would go with them.
  useFocusHandover(row, status, () => titleRef.current);

  const [ownFold, setOwnFold] = useState<boolean | null>(null);
  const isFolded = ownFold ?? helpers?.isFolded ?? false;

  const word = isStopping ? labels.stopping : labels.status(status);
  const ended = { done: result, stopped: result, error } as Partial<Record<RunStatus, ReactNode>>;
  const told = isStopping ? undefined : isActive(status) ? calm : ended[status];
  const hasTold = told != null && told !== false && told !== "";
  const isLink = href !== undefined || render !== undefined;
  const isPressable = isLink || open !== undefined;

  const name = usePart(
    isLink ? "a" : open ? "button" : "span",
    "agent-run-title",
    cn(
      "wrap-anywhere min-w-0 rounded-sm border-0 bg-transparent p-0 text-start font-medium text-foreground leading-5 no-underline focus-visible:outline-hidden",
      isPressable
        ? // The whole row takes the press, and wears the ring inside its edge, where nothing cuts it off.
          "cursor-(--glowyx-cursor-action,pointer) after:absolute after:inset-0 after:rounded-(--glowyx-agent-run-list-radius,--theme(--radius-xl)) focus-visible:after:inset-ring-(length:--glowyx-ring-width,3px) focus-visible:after:inset-ring-ring forced-colors:focus-visible:after:outline-[3px] forced-colors:focus-visible:after:-outline-offset-3 forced-colors:focus-visible:after:outline-[Highlight]"
        : "focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
    ),
    {
      ...(isLink ? { href, render } : open ? { type: "button", onClick: () => open(value) } : {}),
      children: (
        <>
          <span id={titleId}>{title}</span>{" "}
          <span data-slot="agent-run-state" className="sr-only">
            {word}
          </span>
        </>
      ),
    } as PartProps<"a">,
    titleRef as unknown as ForwardedRef<HTMLElement>,
    { "aria-current": isCurrent ? "true" : undefined, tabIndex: isPressable ? undefined : -1 },
  );

  const figures = [
    model && (
      <span
        key="model"
        data-slot="agent-run-model"
        className="inline-flex min-w-0 items-center gap-1.5"
      >
        <ModelMark name={model} size="xs" />
        <span data-slot="agent-run-model-name" className="wrap-anywhere min-w-0">
          {model}
        </span>
      </span>
    ),
    tokens != null && (
      <span key="tokens" suppressHydrationWarning>
        {labels.tokens(formatTokens(tokens, { locale }))}
      </span>
    ),
    elapsed !== null && (
      <span key="time" data-slot="agent-run-time" className="relative">
        <span aria-hidden="true" suppressHydrationWarning>
          {formatElapsed(elapsed, { locale })}
        </span>
        <span data-slot="agent-run-time-text" className="sr-only" suppressHydrationWarning>
          {formatElapsed(elapsed, { locale, long: true })}
        </span>
      </span>
    ),
  ].filter(Boolean);

  return (
    <li
      ref={ref}
      {...props}
      data-slot="agent-run"
      data-status={status}
      data-current={isCurrent ? "" : undefined}
      className={cn(
        "relative min-w-0",
        layout === "grid"
          ? "flex flex-col overflow-clip rounded-(--glowyx-agent-run-list-radius,--theme(--radius-xl)) border border-border bg-card text-card-foreground shadow-foreground/6 shadow-xs"
          : "border-border [li+&]:border-t",
        layout === "grid" && status === "waiting" && "border-warning/60",
        className,
      )}
    >
      <div
        data-slot="agent-run-head"
        className={cn(
          "relative",
          // A higher neighbour makes the card higher: its fill and its line go down to the edge.
          layout === "grid" && "grow",
          status === "waiting" ? waitingFill : isCurrent && currentFill,
          isCurrent &&
            "before:absolute before:inset-y-0 before:start-0 before:w-[3px] before:bg-primary forced-colors:before:bg-[Highlight]",
          isPressable &&
            !isCurrent &&
            status !== "waiting" &&
            "[@media(hover:hover)]:has-[[data-slot=agent-run-title]:hover]:bg-muted/60",
        )}
      >
        <div
          ref={row}
          data-slot="agent-run-row"
          className={cn("relative flex min-w-0 items-start", rowSizes[size])}
        >
          <StatusIcon status={isStopping ? "running" : status} className="mt-0.5" />
          <div
            data-slot="agent-run-body"
            className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2"
          >
            <div data-slot="agent-run-text" className="min-w-0 flex-[1_1_12rem]">
              <div
                data-slot="agent-run-heading"
                className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5"
              >
                {name}
                {agent && (
                  <span data-slot="agent-run-agent" className="wrap-anywhere text-muted-foreground">
                    {agent}
                  </span>
                )}
              </div>
              <div
                data-slot="agent-run-activity"
                // Without a text of its own it says the state, which the title has said already.
                aria-hidden={hasTold ? undefined : true}
                className={cn(
                  "wrap-anywhere text-muted-foreground",
                  status === "waiting" && "text-foreground",
                  status === "error" && hasTold && "text-destructive",
                )}
              >
                {isWorking && silence === null ? (
                  <ShimmerText className="py-0">{hasTold ? told : word}</ShimmerText>
                ) : hasTold ? (
                  told
                ) : (
                  word
                )}
              </div>
              {silence !== null && (
                <div data-slot="agent-run-silence" className="text-foreground">
                  {labels.noNews(silence)}
                </div>
              )}
            </div>
            {figures.length > 0 && (
              <div
                data-slot="agent-run-figures"
                className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-xs tabular-nums leading-5"
              >
                {figures}
              </div>
            )}
            <RunContext.Provider
              value={{
                status,
                titleId,
                isStopping,
                setStopping: (isStopping) => setStoppedIn(isStopping ? status : null),
              }}
            >
              {children}
            </RunContext.Provider>
          </div>
        </div>
        {helpers && (
          <Button
            variant="ghost"
            size="sm"
            aria-expanded={!isFolded}
            aria-controls={helpersId}
            className={cn(
              "relative -mt-1.5 mb-1.5 h-auto min-h-7 flex-wrap justify-start whitespace-normal px-2 py-1 text-start text-muted-foreground",
              size === "sm" ? "ms-6" : "ms-8",
            )}
            onClick={() => setOwnFold(!isFolded)}
          >
            <ChevronDownIcon
              aria-hidden="true"
              data-slot="agent-run-chevron"
              className={cn(
                "transition-transform duration-150 motion-reduce:transition-none",
                isFolded && "-rotate-90 rtl:rotate-90",
              )}
            />
            <span>{labels.helpers(helpers.count, helpers.done)}</span>{" "}
            {isFolded && helpers.waits && (
              <AgentRunStatus status="waiting" className="text-foreground" />
            )}
          </Button>
        )}
        {typeof progress === "number" && Number.isFinite(progress) && isActive(status) && (
          <Progress
            value={Math.min(100, Math.max(0, progress))}
            aria-label={labels.progress(title)}
            className="pointer-events-none absolute inset-x-0 bottom-0 [&>[data-slot=progress-track]]:h-0.5 [&_[data-slot]]:rounded-none forced-colors:[&>[data-slot=progress-track]]:h-1"
          />
        )}
      </div>
      {helpers && (
        <ListContext.Provider value={{ ...list, layout: "list", size: "sm" }}>
          <ul
            // biome-ignore lint/a11y/noRedundantRoles: Safari takes the role from a list without bullets.
            role="list"
            id={helpersId}
            aria-labelledby={titleId}
            hidden={isFolded}
            data-slot="agent-run-helpers"
            className={cn(
              "m-0 list-none border-border border-t p-0",
              size === "sm" ? "ps-4" : "ps-6",
              isFolded && "hidden",
            )}
          >
            {helpers.rows}
          </ul>
        </ListContext.Provider>
      )}
    </li>
  );
});

function StatusIcon({ status, className }: { status: RunStatus; className?: string }) {
  const Icon = runStatusIcons[status];
  return (
    <Icon
      aria-hidden="true"
      data-slot="agent-run-icon"
      className={cn(
        "size-4 shrink-0",
        runStatusIconClasses[status],
        // An empty square looks like a box to tick.
        status === "stopped" && "scale-75 fill-current",
        className,
      )}
    />
  );
}

export interface AgentRunStatusOwnProps {
  /** Where the run stands. A word that isn't known counts as `"pending"`. */
  status: RunStatus;
  /** The word for it. Default: that of the list, or the English one. */
  label?: string | undefined;
  /** Whether the word is seen. Screen readers have it either way. Default `true`. */
  showLabel?: boolean | undefined;
}

export type AgentRunStatusProps = AgentRunStatusOwnProps &
  Omit<PartProps<"span">, keyof AgentRunStatusOwnProps | "children">;

/** The state of a run as an icon and a word, for the run that is open beside the list. */
export const AgentRunStatus = forwardRef<HTMLElement, AgentRunStatusProps>(function AgentRunStatus(
  { status: statusProp, label, showLabel = true, ...props },
  ref,
) {
  const { labels } = useContext(ListContext);
  const status = toRunStatus(statusProp);
  return usePart(
    "span",
    "agent-run-status",
    "relative inline-flex items-center gap-1.5 text-sm",
    {
      ...props,
      children: (
        <>
          <StatusIcon status={status} />
          <span data-slot="agent-run-status-label" className={showLabel ? undefined : "sr-only"}>
            {label ?? labels.status(status)}
          </span>
        </>
      ),
    },
    ref,
    { "data-status": status },
  );
});

export interface AgentRunActionsOwnProps {
  /**
   * Stops the run. There is a Stop while it goes on. It says Stopping until `status` changes, or the
   * promise you return rejects.
   */
  onStop?: (() => unknown) | undefined;
  /** Starts it again. There is a Try again once it failed or was stopped. */
  onRetry?: (() => unknown) | undefined;
  /** Brings up what it asks. There is an Answer while it waits. */
  onAnswer?: (() => unknown) | undefined;
}

export type AgentRunActionsProps = AgentRunActionsOwnProps & PartProps<"div">;

/** Long words in another language wrap in a narrow list, whose edge would cut them off. */
const actionClasses = "h-auto min-h-8 max-w-full whitespace-normal py-1";

/**
 * The buttons of a run, those that fit its state. A handler that returns a promise keeps its button
 * busy meanwhile. Children stand before them.
 */
export const AgentRunActions = forwardRef<HTMLElement, AgentRunActionsProps>(
  function AgentRunActions({ onStop, onRetry, onAnswer, children, ...props }, ref) {
    const run = useContext(RunContext);
    if (!run) throw new Error("Glowyx UI: AgentRunActions has no AgentRun around it.");
    const { labels } = useContext(ListContext);
    const { status, titleId, isStopping, setStopping } = run;
    const id = useId();
    const [busy, setBusy] = useState<"stop" | "retry" | "answer" | null>(null);

    const press = (kind: NonNullable<typeof busy>, act: () => unknown) => {
      const answer = act();
      if (kind === "stop") setStopping(true);
      if (typeof (answer as PromiseLike<unknown> | undefined)?.then !== "function") return;
      setBusy(kind);
      Promise.resolve(answer).then(
        () => setBusy(null),
        (error: unknown) => {
          setBusy(null);
          if (kind === "stop") setStopping(false);
          // As without us: whoever watches for errors that nobody caught hears of it.
          throw error;
        },
      );
    };

    const stop = isActive(status) ? onStop : undefined;
    const retry = status === "error" || status === "stopped" ? onRetry : undefined;
    const main = stop ?? retry;
    const mainKind = stop ? "stop" : "retry";
    // "Stop" five times in a row says nothing: each has the title of its run after its own word.
    const named = (kind: string) => ({
      id: `${id}${kind}`,
      "aria-labelledby": `${id}${kind} ${titleId}`,
    });

    return usePart(
      "div",
      "agent-run-actions",
      // Above the press area of the title, which covers the row.
      "relative z-1 flex min-w-0 flex-wrap items-center gap-2 empty:hidden",
      {
        ...props,
        children: (
          <>
            {children}
            {status === "waiting" && onAnswer && !isStopping && (
              <Button
                {...named("answer")}
                size="sm"
                className={actionClasses}
                loading={busy === "answer"}
                onClick={() => press("answer", onAnswer)}
              >
                <span>{labels.answer}</span>
              </Button>
            )}
            {/* One button for both, so that the focus stays when a run has stopped. */}
            {main && (
              <Button
                {...named("main")}
                size="sm"
                variant="outline"
                className={actionClasses}
                loading={stop ? isStopping : busy === "retry"}
                onClick={() => press(mainKind, main)}
              >
                {stop ? (
                  <SquareIcon
                    aria-hidden="true"
                    data-slot="agent-run-stop-icon"
                    className="size-3 fill-current"
                  />
                ) : (
                  <RotateCcwIcon aria-hidden="true" />
                )}
                <span>{stop ? (isStopping ? labels.stopping : labels.stop) : labels.retry}</span>
              </Button>
            )}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
    );
  },
);
