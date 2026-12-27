"use client";

import { cn } from "cn";
import { RefreshCwIcon } from "lucide-react";
import {
  Children,
  type CSSProperties,
  createContext,
  forwardRef,
  isValidElement,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { DateSettingsProvider, useDateSettings } from "../../hooks/use-date-settings.js";
import { useInterval } from "../../hooks/use-interval.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { MoneyProvider, useMoney } from "../../hooks/use-money.js";
import { type NowRhythm, useNow } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useSteadyPending } from "../../hooks/use-steady-pending.js";
import { cardClasses } from "../../lib/card-classes.js";
import { formatDate } from "../../lib/date-format.js";
import { formatRelativeTime, nextRelativeChange } from "../../lib/relative-format.js";
import { sampleNow } from "../../lib/sample-series.js";
import { epochOf, type InstantLike, type TimeZoneId, toWallTime } from "../../lib/time-zone.js";
import { scriptRoom } from "../../lib/type-classes.js";
import { typeOf } from "../../lib/unwrap-element.js";
import {
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./card.js";
import { IconButton } from "./icon-button.js";
import { InlineMessage } from "./inline-message.js";
import {
  LoadState,
  LoadStateError,
  type LoadStateLabels,
  LoadStateLoading,
  type LoadStateOwnProps,
} from "./load-state.js";

/** `refreshing` is a load while the last figures stand. */
export type DashboardStatus = "ready" | "loading" | "refreshing" | "error";

export interface DashboardLabels {
  /** What a dashboard holds, in the sentences about all of it. Default `"Figures"`. */
  figures: string;
  /** In each card, when the whole dashboard could not be loaded. Default `"Could not be loaded"`. */
  notLoaded: string;
  /** The words of Load State, for the dashboard and for its cards. */
  states: Partial<LoadStateLabels>;
}

export interface DashboardOwnProps {
  /** The level of DashboardTitle. The titles of the cards are one below. Default `1`. */
  headingLevel?: 1 | 2 | undefined;
  /** `compact` has less space and smaller titles. Default `"comfortable"`. */
  density?: "comfortable" | "compact" | undefined;
  /** For every number and date inside. Default the visitor's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** The currency of the amounts inside, such as `"EUR"`. */
  currency?: string | undefined;
  /** Whose days they are. Default the visitor's own. */
  timeZone?: TimeZoneId | undefined;
  /**
   * The time of the request, for the server's HTML; the visitor's clock goes on from there. `sampleNow`
   * of Sample Series is a clock that stands still, as the samples count from it. Default: none, and the
   * server writes the date in place of "2 minutes ago".
   */
  now?: InstantLike | undefined;
  /** Of all cards that have no status of their own. Default `"ready"`. */
  status?: DashboardStatus | undefined;
  /** What went wrong. Its `message` is shown, or the text itself. */
  error?: unknown | undefined;
  /** Loads everything again. The button works until a promise that this returns is settled. */
  onRetry?: (() => unknown) | undefined;
  /** The words, for another language. */
  labels?: Partial<DashboardLabels> | undefined;
}

export type DashboardProps = DashboardOwnProps & Omit<PartProps<"div">, keyof DashboardOwnProps>;

interface Context extends Pick<DashboardOwnProps, "now" | "error" | "onRetry"> {
  headingLevel: 1 | 2;
  density: "comfortable" | "compact";
  status: DashboardStatus;
  /** What a card without a status of its own shows. */
  cardStatus: DashboardStatus;
  labels: DashboardLabels;
  /** Whether the figures have been there, so that a failure leaves old ones. */
  seen: boolean;
  /** What failed. It stays until a new try has worked. */
  problem: "load" | "refresh" | null;
  /** Whether a DashboardFreshness says that a refresh failed. */
  hasFreshness: boolean;
  /** Tells that there is one. Gives back what takes it away again. */
  addFreshness: () => () => void;
}

const english: DashboardLabels = {
  figures: "Figures",
  notLoaded: "Could not be loaded",
  states: {},
};

// What a card or a note that stands alone goes by.
const DashboardContext = createContext<Context>({
  headingLevel: 1,
  density: "comfortable",
  status: "ready",
  cardStatus: "ready",
  labels: english,
  seen: true,
  problem: null,
  hasFreshness: false,
  addFreshness: () => () => {},
});

export interface UseDashboardReturn {
  /** The level of a card's title. */
  cardLevel: 2 | 3;
  density: "comfortable" | "compact";
  /** What to hand to a chart or to Intl. */
  locale: Intl.LocalesArgument;
  currency: string | undefined;
  timeZone: TimeZoneId;
  /**
   * What a card has to show. It is `"error"` only while there is nothing to show: when a refresh fails it
   * is `"ready"`, as the old figures stay.
   */
  status: DashboardStatus;
  error: unknown;
  onRetry: (() => unknown) | undefined;
}

/** The settings of the Dashboard around it, for a chart or a card of your own. */
export function useDashboard(): UseDashboardReturn {
  const { headingLevel, density, cardStatus, error, onRetry } = useContext(DashboardContext);
  const { locale, timeZone } = useDateSettings();
  const { currency } = useMoney();
  const cardLevel = headingLevel === 1 ? 2 : 3;
  return { cardLevel, density, locale, currency, timeZone, status: cardStatus, error, onRetry };
}

/**
 * The time in milliseconds by the Dashboard's clock, which stands still for samples. `null` on a server
 * and until the page is hydrated when the Dashboard has no `now`.
 */
export function useDashboardNow(every?: NowRhythm): number | null {
  const { now } = useContext(DashboardContext);
  return useNow({ every, now, paused: now !== undefined && epochOf(now) === epochOf(sampleNow) });
}

/**
 * The frame of a dashboard. It lays itself out by its own width, and hands its settings and its state to
 * all that is inside. It is no landmark: it goes into the page's `main`.
 */
export const Dashboard = forwardRef<HTMLElement, DashboardProps>(function Dashboard(
  {
    headingLevel = 1,
    density = "comfortable",
    locale,
    currency,
    timeZone,
    now,
    status = "ready",
    error,
    onRetry,
    labels,
    children,
    ...props
  },
  ref,
) {
  const [seen, setSeen] = useState(false);
  const [problem, setProblem] = useState<Context["problem"]>(null);
  const [notes, setNotes] = useState(0);

  // Worked out while rendering, so that no frame shows the state before.
  // Of a first load that failed there are no figures, also when the next try calls itself a refresh.
  const seenNow = seen || status === "ready" || (status === "refreshing" && problem !== "load");
  let problemNow = problem;
  if (status === "ready") problemNow = null;
  else if (status === "error") problemNow = seen ? "refresh" : "load";
  // Old figures stay as they are when a refresh fails: that is said once, above them.
  let cardStatus = status;
  if (problemNow) cardStatus = problemNow === "load" ? "error" : "ready";
  if (seenNow !== seen) setSeen(seenNow);
  if (problemNow !== problem) setProblem(problemNow);

  const addFreshness = useCallback(() => {
    setNotes((count) => count + 1);
    return () => setNotes((count) => count - 1);
  }, []);

  const context: Context = {
    headingLevel,
    density,
    now,
    status,
    cardStatus,
    error,
    onRetry,
    labels: { ...english, ...labels },
    seen: seenNow,
    problem: problemNow,
    hasFreshness: notes > 0,
    addFreshness,
  };

  return usePart(
    "div",
    "dashboard",
    // Its width never comes from its content, so in a flex row it needs one of its own.
    "@container/dashboard w-full min-w-0 text-foreground",
    {
      ...props,
      children: (
        <DashboardContext.Provider value={context}>
          <DateSettingsProvider locale={locale} timeZone={timeZone} now={now}>
            <MoneyProvider locale={locale} currency={currency}>
              <div
                data-slot="dashboard-body"
                className={cn(
                  "box-border flex flex-col gap-(--glowyx-dashboard-gap) p-[var(--glowyx-dashboard-padding,1rem)] [--glowyx-dashboard-gap:1rem]",
                  density === "comfortable" &&
                    "@2xl/dashboard:p-[var(--glowyx-dashboard-padding,1.5rem)] @2xl/dashboard:[--glowyx-dashboard-gap:1.5rem]",
                  "print:p-0",
                )}
              >
                {children}
              </div>
            </MoneyProvider>
          </DateSettingsProvider>
        </DashboardContext.Provider>
      ),
    },
    ref,
    { "data-density": density, "data-status": status },
  );
});

export type DashboardHeaderProps = PartProps<"div">;

/** Title, description and freshness note under each other, and the actions beside them once there is room. */
export const DashboardHeader = forwardRef<HTMLElement, DashboardHeaderProps>(
  function DashboardHeader(props, ref) {
    return usePart(
      "div",
      "dashboard-header",
      cn(
        "grid grid-cols-[minmax(0,1fr)] items-center gap-x-6",
        "@2xl/dashboard:grid-cols-[minmax(0,1fr)_fit-content(60%)]",
        "[&>:not([data-slot=dashboard-actions])]:col-start-1",
      ),
      props,
      ref,
    );
  },
);

export type DashboardTitleProps = PartProps<"h1">;

/** The heading of the page, or of a part of it with `headingLevel={2}`. */
export const DashboardTitle = forwardRef<HTMLElement, DashboardTitleProps>(
  function DashboardTitle(props, ref) {
    const { headingLevel, density } = useContext(DashboardContext);
    return usePart(
      `h${headingLevel}` as "h1",
      "dashboard-title",
      cn(
        "wrap-break-word min-w-0 text-balance font-extrabold font-stretch-expanded tracking-[calc(-0.025em*var(--glowyx-text-tracking,1))]",
        scriptRoom,
        // By the dashboard's width, so that large text can't push it off a phone.
        density === "compact"
          ? "text-[min(1.5rem,10cqi)] leading-[calc(1.1+var(--glowyx-text-leading-extra,var(--glowyx-script-room,0)))]"
          : "text-[min(2.25rem,12cqi)] leading-[calc(1.1+var(--glowyx-text-leading-extra,var(--glowyx-script-room,0)))]",
      ),
      props,
      ref,
    );
  },
);

export type DashboardDescriptionProps = PartProps<"p">;

/** What the figures are about: whose they are, and which time they cover. */
export const DashboardDescription = forwardRef<HTMLElement, DashboardDescriptionProps>(
  function DashboardDescription(props, ref) {
    const { density } = useContext(DashboardContext);
    return usePart(
      "p",
      "dashboard-description",
      cn(
        "wrap-break-word mt-2 min-w-0 text-pretty text-muted-foreground",
        density === "compact" ? "text-sm" : "text-base",
      ),
      props,
      ref,
    );
  },
);

export type DashboardActionsProps = PartProps<"div">;

/** Buttons, a period, a filter. They aren't printed. */
export const DashboardActions = forwardRef<HTMLElement, DashboardActionsProps>(
  function DashboardActions(props, ref) {
    return usePart(
      "div",
      "dashboard-actions",
      "mt-4 flex min-w-0 flex-wrap items-center gap-2 @2xl/dashboard:col-start-2 @2xl/dashboard:row-span-3 @2xl/dashboard:row-start-1 @2xl/dashboard:mt-0 @2xl/dashboard:justify-end print:hidden",
      props,
      ref,
    );
  },
);

export interface DashboardGridOwnProps {
  /**
   * Whether a message stands above the cards when all of the dashboard failed. For a second grid in one
   * dashboard set it to `false`. Default `true`.
   */
  showProblem?: boolean | undefined;
}

export type DashboardGridProps = DashboardGridOwnProps & PartProps<"div">;

/** A LoadStateLoading that draws nothing: the cards have shapes of their own. */
const noSkeleton = <LoadStateLoading />;

/** What failed for the whole dashboard, once and not in every card. It also says that all is loaded. */
function DashboardProblem() {
  const { status, error, onRetry, labels, problem, hasFreshness } = useContext(DashboardContext);
  const { locale } = useDateSettings();
  // The freshness note says it itself, and nothing moves for it.
  const told = problem === "refresh" && hasFreshness;
  let known: LoadStateOwnProps["status"] = status === "loading" ? "pending" : "success";
  if (problem) known = told ? "success" : "error";
  return (
    <LoadState
      status={known}
      refetching={!told && problem !== null && status !== "error"}
      label={labels.figures}
      labels={labels.states}
      error={error}
      onRetry={onRetry}
      locale={locale}
      size="sm"
      // Out of the way while it is empty. It stays in the page, as it speaks.
      className="not-data-[status=error]:not-data-[status=stale]:absolute"
    >
      {noSkeleton}
    </LoadState>
  );
}

/**
 * The cards. Twelve columns once there is room, six beside a sidebar or on a tablet, one on a phone. A row
 * that isn't full is filled by the cards in it. What isn't a DashboardCard takes a row of its own.
 */
export const DashboardGrid = forwardRef<HTMLElement, DashboardGridProps>(function DashboardGrid(
  { showProblem = true, ...props },
  ref,
) {
  const grid = usePart(
    "div",
    "dashboard-grid",
    cn(
      // Flex and not grid: only there the last cards of a row grow into the hole of one that is gone.
      "flex flex-wrap items-stretch gap-(--glowyx-dashboard-gap,1.5rem) *:min-w-0 *:grow *:basis-full",
      // A tenth of a pixel less, or rounding would send the last card of a full row to the next.
      "@2xl/dashboard:[&>[data-slot=dashboard-card]]:basis-[calc((100%+var(--glowyx-dashboard-gap,1.5rem))*var(--glowyx-dashboard-narrow)/6-var(--glowyx-dashboard-gap,1.5rem)-0.1px)]",
      "@4xl/dashboard:[&>[data-slot=dashboard-card]]:basis-[calc((100%+var(--glowyx-dashboard-gap,1.5rem))*var(--glowyx-dashboard-span)/12-var(--glowyx-dashboard-gap,1.5rem)-0.1px)]",
      "@2xl/dashboard:[&>[data-slot=dashboard-card]]:grow-(--glowyx-dashboard-narrow) @4xl/dashboard:[&>[data-slot=dashboard-card]]:grow-(--glowyx-dashboard-span)",
    ),
    props,
    ref,
  );
  return (
    <>
      {showProblem && <DashboardProblem />}
      {grid}
    </>
  );
});

export interface DashboardCardHeaderOwnProps {
  /** The card's heading, one level below the dashboard's. */
  title?: ReactNode | undefined;
  /** One line about it. */
  description?: ReactNode | undefined;
  /** A button, a menu or a switch at the end, and below the title where there is no room beside it. */
  action?: ReactNode | undefined;
}

/** Children stand below the description. */
export type DashboardCardHeaderProps = DashboardCardHeaderOwnProps &
  Omit<PartProps<"div">, keyof DashboardCardHeaderOwnProps>;

const insets = { comfortable: "px-6", compact: "px-4" };

/** The head of a card without a `title`, for what doesn't fit in one. It stays while the card loads. */
export const DashboardCardHeader = forwardRef<HTMLElement, DashboardCardHeaderProps>(
  function DashboardCardHeader({ title, description, action, children, className, ...props }, ref) {
    const { headingLevel, density } = useContext(DashboardContext);
    const Heading = `h${headingLevel + 1}` as "h2";
    return (
      <CardHeader
        ref={ref}
        data-slot="dashboard-card-header"
        // The words want 10rem. With less beside the action, that goes below them.
        className={cn("flex flex-wrap justify-between", insets[density], className)}
        {...props}
      >
        <div data-slot="dashboard-card-words" className="flex min-w-0 grow basis-40 flex-col gap-1">
          {title != null && (
            <CardTitle
              render={<Heading>{title}</Heading>}
              className={density === "compact" ? "text-base" : undefined}
            />
          )}
          {description != null && <CardDescription>{description}</CardDescription>}
          {children}
        </div>
        {action != null && <CardAction className="max-w-full print:hidden">{action}</CardAction>}
      </CardHeader>
    );
  },
);

type Columns = 3 | 4 | 5 | 6 | 7 | 8 | 9 | 12;

export interface DashboardCardOwnProps extends DashboardCardHeaderOwnProps {
  /** How many of the twelve columns it takes. Default `4`. */
  span?: Columns | undefined;
  /** How many of the six columns of a narrower dashboard: half a row or all of it. Default `6`. */
  narrowSpan?: 3 | 6 | undefined;
  /** At the foot: one link to the full view. */
  footer?: ReactNode | undefined;
  /**
   * The card's name in what is said about its state. Default: the title when that is a text, and else the
   * dashboard's word for its figures.
   */
  label?: string | undefined;
  /** For a card that loads and fails by itself. Default the Dashboard's. */
  status?: DashboardStatus | undefined;
  /** What went wrong in this card. */
  error?: unknown | undefined;
  /** Loads this card again. Default the Dashboard's, which loads them all. */
  onRetry?: (() => unknown) | undefined;
  /** Whether there is nothing to show. Default `false`. */
  isEmpty?: boolean | undefined;
  /** The shapes that stand for the content, as high as that will be. Default four rows. */
  skeleton?: ReactNode | undefined;
  /**
   * Only the place in the grid, without a surface, a head or a state: for a Chart Panel or a Stat, which
   * brings its own. Default `false`.
   */
  bare?: boolean | undefined;
}

/** LoadStateEmpty may stand among the children, for an empty state in your own words. */
export type DashboardCardProps = DashboardCardOwnProps &
  Omit<PartProps<"section">, keyof DashboardCardOwnProps>;

/** The card's content fills what the row leaves it, so that a chart in it can grow. */
const fills =
  "flex grow flex-col [&>[data-slot=load-state-content]]:flex [&>[data-slot=load-state-content]]:grow [&>[data-slot=load-state-content]]:flex-col";

/** Of one load for twenty cards the dashboard speaks once, and not each of them. */
const silent = { loaded: () => "", error: () => "" };

const states = {
  ready: "success",
  refreshing: "success",
  loading: "pending",
  error: "error",
} as const;

/**
 * One thing to know, in a place of the grid. It is a section that is found by its heading, and has no name
 * of its own: twenty landmarks would be none.
 */
export const DashboardCard = forwardRef<HTMLElement, DashboardCardProps>(function DashboardCard(
  {
    title,
    description,
    action,
    footer,
    span = 4,
    narrowSpan = 6,
    label,
    status,
    error,
    onRetry,
    isEmpty,
    skeleton,
    bare = false,
    children,
    style,
    ...props
  },
  ref,
) {
  const { density, labels, cardStatus, ...dashboard } = useContext(DashboardContext);
  const { locale } = useDateSettings();
  const own = status !== undefined;

  const place = {
    "--glowyx-dashboard-span": span,
    "--glowyx-dashboard-narrow": narrowSpan,
    ...style,
  } as CSSProperties;

  let content = children;
  if (!bare) {
    const list = Children.toArray(children);
    const isHead = (child: ReactNode) =>
      isValidElement(child) && typeOf(child) === DashboardCardHeader;
    const hasHead = title != null || description != null || action != null;
    const name = label ?? (typeof title === "string" ? title : labels.figures);
    content = (
      <>
        {hasHead && <DashboardCardHeader title={title} description={description} action={action} />}
        {list.filter(isHead)}
        <CardContent className={cn("flex grow flex-col", insets[density])}>
          <LoadState
            status={states[status ?? cardStatus]}
            refetching={status === "refreshing"}
            isEmpty={isEmpty}
            label={name}
            labels={own ? labels.states : { ...labels.states, ...silent }}
            error={error}
            onRetry={onRetry ?? dashboard.onRetry}
            locale={locale}
            size="sm"
            rows={4}
            className={fills}
          >
            {/* One flat list, or LoadState doesn't find a LoadStateEmpty among the children. */}
            {[
              skeleton != null && <LoadStateLoading key="skeleton">{skeleton}</LoadStateLoading>,
              !own && (
                <LoadStateError key="problem">
                  <p data-slot="dashboard-card-problem" className="text-muted-foreground text-sm">
                    {labels.notLoaded}
                  </p>
                </LoadStateError>
              ),
              ...list.filter((child) => !isHead(child)),
            ]}
          </LoadState>
        </CardContent>
        {footer != null && <CardFooter className={insets[density]}>{footer}</CardFooter>}
      </>
    );
  }

  return usePart(
    "section",
    "dashboard-card",
    cn(
      "box-border break-inside-avoid",
      bare
        ? "flex min-w-0 flex-col *:grow"
        : [cardClasses, density === "compact" && "gap-3 py-4", "print:shadow-none"],
    ),
    { ...props, style: place, children: content },
    ref,
  );
});

export interface DashboardFreshnessLabels {
  /** Default `"Updated 2 minutes ago"`. */
  updated: (time: string) => string;
  /** When the figures are older than `stale`, also said. Default `"Out of date: updated 2 hours ago"`. */
  stale: (time: string) => string;
  /**
   * When a refresh failed, also said. `time` is `null` when nobody knows how old the figures are.
   * Default `"Could not be refreshed. Updated 14 minutes ago"`.
   */
  failed: (time: string | null) => string;
  /** The button's name. Default `"Refresh"`. */
  refresh: string;
  /** Said when a refresh that was asked for by hand is over. Default `"Up to date"`. */
  refreshed: string;
}

export interface DashboardFreshnessOwnProps {
  /** When the figures came: an ISO text with its zone, milliseconds or a Date. */
  updatedAt: InstantLike | null | undefined;
  /**
   * Calls `onRefresh` every so many milliseconds. It rests in a hidden tab, and catches up when that is
   * seen again. Leave it out when your query library refreshes by itself.
   */
  every?: number | undefined;
  /** From which age on it warns, in milliseconds. Default three times `every`, and without that never. */
  stale?: number | undefined;
  /**
   * Loads the figures again. The arrow turns until a promise that this returns is settled, and while the
   * Dashboard's status is `"refreshing"`. Default the Dashboard's `onRetry`; without one there is no button.
   */
  onRefresh?: ((details: { reason: "press" | "interval" }) => unknown) | undefined;
  /** The words, for another language. */
  labels?: Partial<DashboardFreshnessLabels> | undefined;
}

export type DashboardFreshnessProps = DashboardFreshnessOwnProps &
  Omit<PartProps<"div">, "children">;

const freshness: DashboardFreshnessLabels = {
  updated: (time) => `Updated ${time}`,
  stale: (time) => `Out of date: updated ${time}`,
  failed: (time) => (time ? `Could not be refreshed. Updated ${time}` : "Could not be refreshed"),
  refresh: "Refresh",
  refreshed: "Up to date",
};

/** From so many days away on, the age is written as a date. */
const threshold = 7;

/** How old the figures are. It warns when they are too old or could not be refreshed. */
export const DashboardFreshness = forwardRef<HTMLElement, DashboardFreshnessProps>(
  function DashboardFreshness(
    { updatedAt, every, stale = every && every * 3, onRefresh, labels, ...props },
    ref,
  ) {
    const say = { ...freshness, ...labels };
    const { status, seen, problem, onRetry, addFreshness } = useContext(DashboardContext);
    const { locale, timeZone } = useDateSettings();
    const { announce, region } = useAnnounce();
    const [trying, setTrying] = useState(false);
    /** The try that failed, by the figures it was for: newer ones may come by another way. */
    const [failedFor, setFailedFor] = useState<{ came: number | null } | null>(null);
    const load = onRefresh ?? onRetry;
    const canLoad = Boolean(load);

    const came = updatedAt == null ? null : epochOf(updatedAt);
    const rhythm = useCallback(
      (time: number) => {
        if (came === null) return Number.POSITIVE_INFINITY;
        const words = nextRelativeChange(came, time, { timeZone, threshold });
        const old = came + (stale ?? Number.POSITIVE_INFINITY) - time;
        return old > 0 ? Math.min(words, old) : words;
      },
      [came, stale, timeZone],
    );
    const now = useDashboardNow(rhythm);

    const busy = trying || status === "refreshing" || status === "loading";
    const failed = problem === "refresh" || (failedFor !== null && failedFor.came === came);
    const late =
      came !== null && now !== null && stale !== undefined && stale > 0 && now - came >= stale;

    let time: string | null = null;
    if (came !== null) {
      time =
        now === null
          ? formatDate(toWallTime(came, timeZone), {
              locale,
              dateStyle: "medium",
              timeStyle: "short",
            })
          : // A server's clock may be ahead of the visitor's: nothing was updated in the future.
            formatRelativeTime(Math.min(came, now), { now, locale, timeZone, threshold });
    }
    let text = "";
    if (failed) text = say.failed(time);
    else if (time !== null) text = late ? say.stale(time) : say.updated(time);

    // Before the first paint, so that the grid's message doesn't show for a moment.
    useIsomorphicLayoutEffect(addFreshness, [addFreshness]);

    /** Whether somebody pressed the button and waits for an answer. */
    const asked = useRef(false);
    const before = useRef({ busy, failed, late, came, knew: false });
    const spoken = useRef({ text, refreshed: say.refreshed });
    useEffect(() => {
      spoken.current = { text, refreshed: say.refreshed };
    });
    useEffect(() => {
      const last = before.current;
      before.current = { busy, failed, late, came, knew: came !== null && now !== null };
      // Of the first load the dashboard speaks itself.
      if (busy || !seen) return;
      if (asked.current && (last.busy || came !== last.came || failed !== last.failed)) {
        asked.current = false;
        announce(failed ? spoken.current.text : spoken.current.refreshed);
      } else if ((failed && !last.failed) || (late && !last.late && last.knew && !failed)) {
        announce(spoken.current.text);
      }
    }, [busy, failed, late, came, now, seen, announce]);

    /** It never rejects: whoever waits for it only needs to know that it is over. */
    function refresh(reason: "press" | "interval"): Promise<void> | undefined {
      if (busy || !load) return undefined;
      if (reason === "press") asked.current = true;
      const answer = load({ reason });
      if (typeof (answer as PromiseLike<unknown> | undefined)?.then !== "function") {
        setFailedFor(null);
        return undefined;
      }
      setTrying(true);
      const promise = Promise.resolve(answer);
      // A promise of its own that nobody catches: what went wrong is the caller's to hear as well.
      void promise.finally(() => {});
      const end = (failure: { came: number | null } | null) => {
        setTrying(false);
        setFailedFor(failure);
      };
      return promise.then(
        () => end(null),
        () => end({ came }),
      );
    }
    useInterval(() => refresh("interval"), (canLoad && every) || null, { whenHidden: "pause" });

    // A turn that is over at once would look like a mistake.
    const turns = useSteadyPending(busy, { delay: 0, minimum: 600 });

    return usePart(
      "div",
      "dashboard-freshness",
      "relative mt-1 flex min-h-8 min-w-0 items-center gap-1 text-muted-foreground text-sm tabular-nums",
      {
        ...props,
        children: (
          <>
            {text &&
              (failed || late ? (
                <InlineMessage tone="warning" size="md" className="text-foreground">
                  {text}
                </InlineMessage>
              ) : (
                <span data-slot="dashboard-freshness-text" className="wrap-break-word min-w-0">
                  {text}
                </span>
              ))}
            {/* Before the first load there is nothing to refresh, and a failed one has its own button. */}
            {canLoad && (seen || text) && (
              <IconButton
                label={say.refresh}
                size="sm"
                aria-disabled={busy || undefined}
                aria-busy={busy || undefined}
                onClick={() => void refresh("press")}
                className="shrink-0 print:hidden"
              >
                <RefreshCwIcon
                  className={cn(
                    turns && "animate-spin motion-reduce:animate-none motion-reduce:opacity-50",
                  )}
                />
              </IconButton>
            )}
            {region}
          </>
        ),
      },
      ref,
      { "data-stale": late || failed ? "" : undefined },
    );
  },
);
