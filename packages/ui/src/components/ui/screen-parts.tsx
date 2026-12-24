"use client";

import { cn } from "cn";
import { InboxIcon, SearchXIcon } from "lucide-react";
import {
  Children,
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { DateSettingsProvider, useDateSettings } from "../../hooks/use-date-settings.js";
import type { UseDraftReturn } from "../../hooks/use-draft.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type NowRhythm, useNow } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { cardClasses } from "../../lib/card-classes.js";
import { formatDate } from "../../lib/date-format.js";
import { sampleNow } from "../../lib/sample-series.js";
import { statusChip, statusClasses, statusIcons } from "../../lib/status-styles.js";
import { tabbableIn } from "../../lib/tabbable.js";
import { epochOf, type InstantLike, type TimeZoneId, toWallTime } from "../../lib/time-zone.js";
import { toneSurfaces } from "../../lib/tone-styles.js";
import { Button } from "./button.js";
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  type EmptyStateProps,
  EmptyStateTitle,
} from "./empty-state.js";
import { InlineMessage } from "./inline-message.js";
import {
  LoadState,
  LoadStateEmpty,
  LoadStateError,
  type LoadStateLabels,
  LoadStateLoading,
  type LoadStateOwnProps,
} from "./load-state.js";
import {
  PageHeader,
  PageHeaderDescription,
  type PageHeaderProps,
  PageHeaderTitle,
  PageHeaderTop,
} from "./page-header.js";
import { Skeleton } from "./skeleton.js";
import { SkeletonCards, SkeletonRows, SkeletonText } from "./skeleton-layouts.js";

/** `loading` has nothing to show yet; `refreshing` is a load while the last content stands. */
export type ScreenStatus = "ready" | "loading" | "refreshing" | "error";

export interface ScreenOwnProps {
  /** The level of the screen's title. Headings in the content are one below. Default `1`. */
  headingLevel?: 1 | 2 | undefined;
  /** What is known about the content. Default `"ready"`. */
  status?: ScreenStatus | undefined;
  /** What went wrong. Its `message` is shown, or the text itself. */
  error?: unknown | undefined;
  /**
   * Loads the content again. The button works until a promise that this returns is settled, and while
   * `status` is `"loading"` or `"refreshing"`. Without it there is no button.
   */
  onRetry?: (() => unknown) | undefined;
  /**
   * The time of the request, for the server's HTML; the visitor's clock goes on from there. `sampleNow`
   * of Sample Series is a clock that stands still, as the samples count from it: templates have it as
   * their default. Without it the clock of a Screen or a DateSettingsProvider around it holds.
   */
  now?: InstantLike | undefined;
  /** For every date inside. Default the visitor's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** Whose days they are. Default the visitor's own. */
  timeZone?: TimeZoneId | undefined;
}

/** What every template of a work screen takes, beside its data and its callbacks. */
export type ScreenProps = ScreenOwnProps &
  Omit<PartProps<"div">, keyof ScreenOwnProps | "children">;

export interface ScreenFrameOwnProps {
  /** `full` takes the room there is, `wide` at most 80rem, `reading` 48rem. Default `"full"`. */
  width?: "full" | "wide" | "reading" | undefined;
  /** Whether there is nothing to show. Default `false`. */
  isEmpty?: boolean | undefined;
  /** Whether a search or a filter is on, so that "empty" means that nothing matches. Default `false`. */
  isFiltered?: boolean | undefined;
  children?: ReactNode | undefined;
}

/** The props of Screen: those that a template passes on, and those it works out from its data. */
export type ScreenFrameProps = ScreenProps & ScreenFrameOwnProps;

interface Context extends Pick<ScreenOwnProps, "error" | "onRetry"> {
  headingLevel: 1 | 2;
  status: ScreenStatus;
  isEmpty: boolean;
  isFiltered: boolean;
}

const ScreenContext = createContext<Context>({
  headingLevel: 1,
  status: "ready",
  isEmpty: false,
  isFiltered: false,
});

export interface UseScreenReturn {
  /** The level of the screen's title. */
  headingLevel: 1 | 2;
  /** The level of a heading in the content. */
  contentLevel: 2 | 3;
  status: ScreenStatus;
  /** What to hand to Intl. */
  locale: Intl.LocalesArgument;
  timeZone: TimeZoneId;
}

/** The settings of the Screen around it, for a part of your own. */
export function useScreen(): UseScreenReturn {
  const { headingLevel, status } = useContext(ScreenContext);
  const { locale, timeZone } = useDateSettings();
  return { headingLevel, contentLevel: headingLevel === 1 ? 2 : 3, status, locale, timeZone };
}

/**
 * The time in milliseconds by the Screen's clock, which stands still for samples. `null` on a server and
 * until the page is hydrated when neither the Screen nor anything around it has a `now`.
 */
export function useScreenNow(every?: NowRhythm): number | null {
  const { now } = useDateSettings();
  return useNow({ every, now, paused: now !== undefined && epochOf(now) === epochOf(sampleNow) });
}

const widths = { full: "", wide: "max-w-7xl", reading: "max-w-3xl" };

/**
 * The frame of a work screen: its width, its space, and the state it hands to its parts. It lays itself
 * out by its own width, and is no landmark: it goes into the page's `main`.
 * `--glowyx-screen-padding` replaces the space around it, such as `0` for a screen within a page.
 */
export const Screen = forwardRef<HTMLElement, ScreenFrameProps>(function Screen(
  {
    headingLevel = 1,
    width = "full",
    status = "ready",
    error,
    onRetry,
    isEmpty = false,
    isFiltered = false,
    now,
    locale,
    timeZone,
    children,
    ...props
  },
  ref,
) {
  return usePart(
    "div",
    "screen",
    // Its width never comes from its content, so in a flex row it needs one of its own.
    "@container/screen w-full min-w-0 text-foreground",
    {
      ...props,
      children: (
        <ScreenContext.Provider
          value={{ headingLevel, status, error, onRetry, isEmpty, isFiltered }}
        >
          <DateSettingsProvider locale={locale} timeZone={timeZone} now={now}>
            <div
              data-slot="screen-body"
              className={cn(
                "relative mx-auto box-content flex min-w-0 flex-col gap-6",
                // The room is around the widths, so that `reading` is 48rem of text.
                "p-[var(--glowyx-screen-padding,1.5rem_1rem)] @3xl/screen:p-[var(--glowyx-screen-padding,2rem)] print:p-0",
                widths[width],
              )}
            >
              {children}
            </div>
          </DateSettingsProvider>
        </ScreenContext.Provider>
      ),
    },
    ref,
    { "data-width": width, "data-status": status },
  );
});

export interface ScreenHeaderOwnProps {
  /**
   * The name of the screen, a heading at its level. Without it, put a PageHeaderTitle of your own among
   * the children.
   */
  title?: ReactNode | undefined;
  /** A sentence about it. */
  description?: ReactNode | undefined;
  /** Above the title: Breadcrumbs, or a link back. */
  top?: ReactNode | undefined;
  /** Draws a grey line for a title that is a part of what is loading. Default `false`. */
  loading?: boolean | undefined;
  /** What a screen reader reads meanwhile. Default `"Loading"`. */
  loadingLabel?: string | undefined;
}

/** Children are the other parts of a Page Header: PageHeaderMeta, PageHeaderActions, PageHeaderNav. */
export type ScreenHeaderProps = ScreenHeaderOwnProps &
  Omit<PageHeaderProps, keyof ScreenHeaderOwnProps>;

/** A Page Header whose title is at the Screen's level. It stays in every state. */
export const ScreenHeader = forwardRef<HTMLElement, ScreenHeaderProps>(function ScreenHeader(
  { title, description, top, loading, loadingLabel, size, children, ...props },
  ref,
) {
  const { headingLevel } = useContext(ScreenContext);
  return (
    <PageHeader ref={ref} size={size ?? (headingLevel === 1 ? "md" : "sm")} {...props}>
      {top != null && <PageHeaderTop>{top}</PageHeaderTop>}
      {(title != null || loading) && (
        <PageHeaderTitle headingLevel={headingLevel} loading={loading} loadingLabel={loadingLabel}>
          {title}
        </PageHeaderTitle>
      )}
      {description != null && <PageHeaderDescription>{description}</PageHeaderDescription>}
      {children}
    </PageHeader>
  );
});

export type ScreenToolbarProps = PartProps<"div">;

/**
 * Search, filters and views. It stays in every state, or nobody could take back the filter that found
 * nothing. With an `aria-label` it is a group. It isn't printed.
 */
export const ScreenToolbar = forwardRef<HTMLElement, ScreenToolbarProps>(
  function ScreenToolbar(props, ref) {
    return usePart(
      "div",
      "screen-toolbar",
      // Nearer to the content than the header is: it belongs to that.
      "-mb-2 flex min-w-0 flex-wrap items-center gap-2 *:max-w-full print:hidden",
      props,
      ref,
      { role: props["aria-label"] || props["aria-labelledby"] ? "group" : undefined },
    );
  },
);

export interface ScreenEmptyOwnProps {
  /** The picture over the title. Default an empty tray. Null shows none. */
  icon?: ReactNode | undefined;
  /** What is missing, in a few words. A heading one level below the screen's. */
  title: ReactNode;
  /** Why it is empty, or what will stand here. */
  description?: ReactNode | undefined;
}

/** Children are what to do now: a Button, and perhaps a second one. */
export type ScreenEmptyProps = ScreenEmptyOwnProps &
  Omit<EmptyStateProps, keyof ScreenEmptyOwnProps>;

/** An Empty State on a card, for `empty` and `noMatches` of ScreenContent. */
export const ScreenEmpty = forwardRef<HTMLElement, ScreenEmptyProps>(function ScreenEmpty(
  { icon = <InboxIcon />, title, description, children, ...props },
  ref,
) {
  const { contentLevel } = useScreen();
  const Heading = `h${contentLevel}` as "h2";
  return (
    <EmptyState ref={ref} variant="card" {...props}>
      {icon != null && icon !== false && <EmptyStateMedia>{icon}</EmptyStateMedia>}
      <EmptyStateTitle render={<Heading>{title}</Heading>} />
      {description != null && <EmptyStateDescription>{description}</EmptyStateDescription>}
      {Children.toArray(children).length > 0 && <EmptyStateActions>{children}</EmptyStateActions>}
    </EmptyState>
  );
});

/** "Deliveries" within a sentence, but not "VAT returns". */
const inSentence = (name: string) =>
  /^\p{Lu}\p{Lu}/u.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1);

/** What ScreenContent writes and says. `name` is its `label`. */
export interface ScreenContentLabels
  extends Pick<LoadStateLabels, "loaded" | "empty" | "error" | "reason" | "stale" | "retry"> {
  /** The title when a filter leaves nothing, also said. Default `"No matching deliveries"`. */
  noMatches: (name: string) => string;
}

export interface ScreenContentOwnProps {
  /** Names the content, and is a part of what is said about it: `"Deliveries"`. */
  label: string;
  /** For when nothing exists yet: a ScreenEmpty that explains and offers the first step. */
  empty?: ReactNode | undefined;
  /** For when a filter leaves nothing: a ScreenEmpty that names the filters and can clear them. */
  noMatches?: ReactNode | undefined;
  /** For the first load: shapes as high as the content will be. Default the `table` of ScreenSkeleton. */
  skeleton?: ReactNode | undefined;
  /** The words, for another language, or to say more: `{ loaded: () => "25 deliveries" }`. */
  labels?: Partial<ScreenContentLabels> | undefined;
  /**
   * The content, or a function that draws it once it is there. A LoadStateError among it stands in for
   * the message when nothing could be loaded.
   */
  children?: (ReactNode | (() => ReactNode)) | undefined;
}

export type ScreenContentProps = ScreenContentOwnProps &
  Omit<PartProps<"div">, keyof ScreenContentOwnProps>;

/**
 * Says to Load State what the four words of a screen mean, which depends on what came before. `loading`
 * is something else that nobody has seen, unless it is the new try after a failure; and after a first
 * load that failed there is nothing that `refreshing` could leave in place.
 */
function useKnown(
  status: ScreenStatus,
): Pick<LoadStateOwnProps, "status" | "refetching" | "keepContent"> {
  const [seen, setSeen] = useState(false);
  const [problem, setProblem] = useState<"load" | "refresh" | null>(null);

  // Worked out while rendering, so that no frame shows the state before.
  let problemNow = problem;
  if (status === "ready") problemNow = null;
  else if (status === "error") problemNow = problem ?? (seen ? "refresh" : "load");
  const seenNow = problemNow ? seen : status !== "loading";
  if (seenNow !== seen) setSeen(seenNow);
  if (problemNow !== problem) setProblem(problemNow);

  const busy = status === "loading" || status === "refreshing";
  if (problemNow === "refresh") return { status: "error", refetching: busy };
  if (problemNow === "load") return { status: busy ? "pending" : "error", keepContent: false };
  if (status === "loading") return { status: "pending", keepContent: false };
  return { status: "success", refetching: busy };
}

function messageOf(error: unknown): string | undefined {
  const message =
    typeof error === "string"
      ? error
      : (error as { message?: unknown } | null | undefined)?.message;
  return typeof message === "string" && message ? message : undefined;
}

/**
 * What the screen is for, in the state it is in: the skeleton, the content, `empty`, `noMatches` or the
 * error. When a refresh fails the content stays, with a line over it. Load State says each outcome once,
 * and keeps the focus in the area when what had it goes.
 */
export const ScreenContent = forwardRef<HTMLElement, ScreenContentProps>(function ScreenContent(
  { label, empty, noMatches, skeleton, labels, children, ...props },
  ref,
) {
  const { status, error, onRetry, isEmpty, isFiltered } = useContext(ScreenContext);
  const { locale } = useDateSettings();
  const say = {
    noMatches: (name: string) => `No matching ${inSentence(name)}`,
    empty: (name: string) => `No ${inSentence(name)} yet`,
    error: (name: string) => `${name} could not be loaded`,
    reason: "Something went wrong.",
    retry: "Try again",
    ...labels,
  };
  const { noMatches: nothingFound, ...others } = say;
  const nothing = isFiltered ? nothingFound : say.empty;
  const ErrorIcon = statusIcons.error;

  return (
    <LoadState
      ref={ref}
      {...props}
      {...useKnown(status)}
      isEmpty={isEmpty}
      label={label}
      labels={{ ...others, empty: nothing }}
      error={error}
      onRetry={onRetry}
      locale={locale}
    >
      {/* One flat list, or Load State doesn't find a LoadStateError among the children. */}
      {[
        <LoadStateLoading key="skeleton">{skeleton ?? <ScreenSkeleton />}</LoadStateLoading>,
        <LoadStateEmpty key="empty">
          {(isFiltered ? noMatches : empty) ?? (
            <ScreenEmpty title={nothing(label)} {...(isFiltered && { icon: <SearchXIcon /> })} />
          )}
        </LoadStateEmpty>,
        ...(typeof children === "function" ? [children] : Children.toArray(children)),
        <LoadStateError key="error">
          {({ retry, retrying }) => (
            <ScreenEmpty
              icon={
                <span
                  data-slot="screen-error-chip"
                  className={cn(statusChip, statusClasses.error, "size-8 [&>svg]:size-4.5")}
                >
                  <ErrorIcon />
                </span>
              }
              title={say.error(label)}
              description={messageOf(error) ?? say.reason}
            >
              {onRetry && (
                <Button variant="outline" size="sm" loading={retrying} onClick={retry}>
                  {say.retry}
                </Button>
              )}
            </ScreenEmpty>
          )}
        </LoadStateError>,
      ]}
    </LoadState>
  );
});

export interface ScreenSkeletonOwnProps {
  /** What the content will be. Default `"table"`. */
  shape?: "table" | "cards" | "form" | "detail" | "board" | "calendar" | undefined;
  /**
   * How many rows, cards, fields, facts, cards in a column, or weeks. Default 6 rows, 6 cards, 5 fields,
   * 5 facts, 3 cards in a column and 5 weeks.
   */
  rows?: number | undefined;
}

export type ScreenSkeletonProps = ScreenSkeletonOwnProps & Omit<PartProps<"div">, "children">;

const usualRows = { table: 6, cards: 6, form: 5, detail: 5, board: 3, calendar: 5 };

const upTo = (count: number) =>
  Array.from({ length: Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0 }, (_, i) => i);

const panel = cn(cardClasses, "gap-0 overflow-hidden py-0");

/** A label and a box, as high as a Field with an Input. */
const field = (key: number) => (
  <div key={key} data-slot="screen-skeleton-field" className="grid gap-2">
    <Skeleton className="h-3.5 w-28 max-w-full" />
    <Skeleton className="h-10" />
  </div>
);

const shapes: Record<keyof typeof usualRows, (rows: number) => ReactNode> = {
  table: (rows) => (
    <div data-slot="screen-skeleton-panel" className={panel}>
      <div data-slot="screen-skeleton-head" className="border-border border-b px-3 py-3">
        <Skeleton className="h-3 w-24" />
      </div>
      {/* Two columns on a phone. The others stand there too, and are cut off with their room. */}
      <SkeletonRows rows={rows} columns={2} className="@2xl/screen:hidden" />
      <SkeletonRows
        rows={rows}
        columns={["2fr", "1fr", "1fr", "1fr"]}
        className="hidden @2xl/screen:block"
      />
    </div>
  ),
  cards: (rows) => <SkeletonCards count={rows} />,
  form: (rows) => (
    <div data-slot="screen-skeleton-panel" className={cn(panel, "gap-6 p-6")}>
      {upTo(rows).map(field)}
    </div>
  ),
  detail: (rows) => (
    <div
      data-slot="screen-skeleton-columns"
      className="grid gap-6 @4xl/screen:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
    >
      <div data-slot="screen-skeleton-panel" className={cn(panel, "gap-6 p-6")}>
        <Skeleton className="h-4 w-40 max-w-full" />
        <SkeletonText lines={4} size="sm" />
        <Skeleton className="h-40" />
      </div>
      <div data-slot="screen-skeleton-panel" className={cn(panel, "p-6")}>
        <Skeleton className="mb-3 h-4 w-24" />
        <SkeletonRows rows={rows} columns={2} className="-mx-3 w-auto" />
      </div>
    </div>
  ),
  board: (rows) => (
    <div
      data-slot="screen-skeleton-columns"
      className="grid items-start gap-4 @2xl/screen:grid-cols-2 @5xl/screen:grid-cols-4"
    >
      {/* As many columns as there is room for, and each shorter than the last. */}
      {["", "hidden @2xl/screen:grid", ...Array(2).fill("hidden @5xl/screen:grid")].map(
        (shown, column) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: the columns are always the same four.
            key={column}
            data-slot="screen-skeleton-column"
            className={cn("grid gap-3 rounded-xl bg-muted/50 p-3 forced-colors:border", shown)}
          >
            <Skeleton className="my-1 h-3.5 w-20" />
            {upTo(Math.max(1, rows - column)).map((card) => (
              <div key={card} data-slot="screen-skeleton-panel" className={cn(panel, "p-4")}>
                <SkeletonText lines={2} size="sm" />
              </div>
            ))}
          </div>
        ),
      )}
    </div>
  ),
  calendar: (rows) => (
    <div data-slot="screen-skeleton-panel" className={panel}>
      <div data-slot="screen-skeleton-days" className="-me-px -mb-px grid grid-cols-7">
        {upTo(rows * 7).map((day) => (
          <div
            key={day}
            data-slot="screen-skeleton-day"
            className="flex h-16 min-w-0 flex-col gap-2 border-border border-e border-b p-2 @2xl/screen:h-24"
          >
            <Skeleton className="size-4 max-w-full rounded-full" />
            {/* A few entries, in a fixed order: chance would give the server and the browser others. */}
            {day % 5 === 2 && <Skeleton className="h-3.5" />}
          </div>
        ))}
      </div>
    </div>
  ),
};

/** Shapes that stand for a whole screen's content. Hidden from screen readers. */
export const ScreenSkeleton = forwardRef<HTMLElement, ScreenSkeletonProps>(function ScreenSkeleton(
  { shape = "table", rows = usualRows[shape], ...props },
  ref,
) {
  return usePart(
    "div",
    "screen-skeleton",
    "w-full min-w-0",
    { ...props, children: shapes[shape](rows) } as PartProps<"div">,
    ref,
    { "data-shape": shape, "aria-hidden": "true" },
  );
});

export interface DraftNoticeLabels {
  /** The line, also said when it appears. Default `"There is an unsent draft from Dec 24, 2026, 2:32 PM."` */
  found: (time: string) => string;
  /** The button that fills in the form. Default `"Continue with the draft"`. */
  continue: string;
  /** The other one. Default `"Discard it"`. */
  discard: string;
  /** Said after the first. Default `"The draft is in the form"`. */
  continued: string;
  /** Said after the second. Default `"Draft discarded"`. */
  discarded: string;
}

export interface DraftNoticeOwnProps<Values extends object> {
  /** What `useDraft` gives back. */
  draft: Pick<UseDraftReturn<Values>, "found" | "restore" | "discard">;
  /** Puts the draft's values into the form. */
  onContinue: (values: Values) => void;
  /** After the draft was removed. */
  onDiscard?: (() => void) | undefined;
  /** The words, for another language. */
  labels?: Partial<DraftNoticeLabels> | undefined;
}

export type DraftNoticeProps<Values extends object> = DraftNoticeOwnProps<Values> &
  Omit<PartProps<"div">, "children">;

const draftWords: DraftNoticeLabels = {
  found: (time) => `There is an unsent draft from ${time}.`,
  continue: "Continue with the draft",
  discard: "Discard it",
  continued: "The draft is in the form",
  discarded: "Draft discarded",
};

/** What one types or chooses in, and so may still be empty. */
const textual =
  "input:not([type=checkbox],[type=radio],[type=button],[type=submit],[type=reset],[type=image],[type=range],[readonly]),textarea:not([readonly]),select";

/**
 * Offers a draft that `useDraft` has found. Put it first in the form. It takes no focus when it appears;
 * an answer takes the focus on from its button to the first field that is still empty.
 */
export const DraftNotice = forwardRef(function DraftNotice<Values extends object>(
  { draft, onContinue, onDiscard, labels, ...props }: DraftNoticeProps<Values>,
  forwardedRef: ForwardedRef<HTMLElement>,
) {
  const say = { ...draftWords, ...labels };
  const { found } = draft;
  const { locale, timeZone } = useDateSettings();
  const { announce, region } = useAnnounce();
  const notice = useRef<HTMLElement>(null);
  const ref = useMergedRefs<HTMLElement>(notice, forwardedRef);
  /** Where the focus has to go on, once the notice that has it is gone. */
  const form = useRef<Element | null>(null);

  const savedAt = found?.savedAt;
  const text =
    savedAt === undefined
      ? ""
      : say.found(
          formatDate(toWallTime(savedAt, timeZone), {
            locale,
            dateStyle: "medium",
            timeStyle: "short",
          }),
        );
  const offer = useRef(text);
  useEffect(() => {
    offer.current = text;
  });
  useEffect(() => {
    if (savedAt !== undefined) {
      announce(offer.current);
      return;
    }
    const place = form.current;
    form.current = null;
    if (!place?.isConnected) return;
    const stops = tabbableIn(place);
    const fields = stops.filter((stop) => stop.matches(textual)) as HTMLInputElement[];
    (fields.find(({ value }) => value === "") ?? fields[0] ?? stops[0])?.focus();
  }, [savedAt, announce]);

  /** Before the answer, while the notice is still there to be asked. */
  const leave = () => {
    const root = notice.current;
    const active = (root?.getRootNode() as Document | ShadowRoot | undefined)?.activeElement;
    form.current =
      active && root?.contains(active) ? (root.closest("form") ?? root.parentElement) : null;
  };

  const box = usePart(
    "div",
    "draft-notice",
    cn(
      toneSurfaces.soft.info,
      "flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg px-4 py-3 print:hidden",
    ),
    {
      ...props,
      children: (
        <>
          <InlineMessage tone="info" size="md">
            {text}
          </InlineMessage>
          <div data-slot="draft-notice-actions" className="flex min-w-0 flex-wrap gap-2">
            <Button
              size="sm"
              // Not the filled one: a form has that at its end.
              variant="outline"
              className="h-auto min-h-8 max-w-full whitespace-normal"
              onClick={() => {
                leave();
                announce(say.continued);
                onContinue(draft.restore());
              }}
            >
              {say.continue}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-auto min-h-8 max-w-full whitespace-normal"
              onClick={() => {
                leave();
                announce(say.discarded);
                draft.discard();
                onDiscard?.();
              }}
            >
              {say.discard}
            </Button>
          </div>
        </>
      ),
    },
    ref,
  );

  return (
    <>
      {found && box}
      {region}
    </>
  );
}) as <Values extends object>(
  props: DraftNoticeProps<Values> & RefAttributes<HTMLElement>,
) => ReactElement;
