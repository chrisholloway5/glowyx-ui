"use client";

import { cn } from "cn";
import { ArrowRightIcon, ChevronDownIcon } from "lucide-react";
import {
  Component,
  createContext,
  Fragment,
  forwardRef,
  memo,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  DateSettingsProvider,
  type UseDateSettingsReturn,
  useDateSettings,
} from "../../hooks/use-date-settings.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useToday } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  type ActivityDay,
  type ActivityEntry,
  type ActivityFieldChange,
  type ActivityRun,
  type GroupActivitiesOptions,
  groupActivities,
} from "../../lib/activity-groups.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import { formatDate, formatTimeOfDay } from "../../lib/date-format.js";
import { isPlainDate, type PlainDate } from "../../lib/date-utils.js";
import { safeUrl } from "../../lib/safe-url.js";
import { findScroller, pageOf } from "../../lib/scroll-range.js";
import { epochOf, type InstantLike, type TimeZoneId, toWallTime } from "../../lib/time-zone.js";
import { toneRing } from "../../lib/tone-styles.js";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.js";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.js";
import { DayHeading } from "./day-heading.js";
import { LoadMore, type LoadMoreLabels, type LoadMoreOwnProps } from "./load-more.js";
import { RelativeTime } from "./relative-time.js";
import { ShowMore } from "./show-more.js";
import { Skeleton } from "./skeleton.js";
import { Timeline, TimelineContent, TimelineItem, TimelineMarker } from "./timeline.js";

type Variant = "line" | "plain" | "cards";
type Size = "sm" | "md";
type Level = 1 | 2 | 3 | 4 | 5 | 6 | null;
type RenderLink = (link: { href: string }) => ReactElement;

/** The words an ActivityFeed writes itself, with those of its LoadMore. */
export interface ActivityFeedLabels extends LoadMoreLabels {
  /** Who did what nobody did. Default `"System"`. */
  system: string;
  /** Between two targets of a merged run. Default `"and"`. */
  and: string;
  /** More than two targets. Default `"6 files"`, or `"6 items"` for those without a `plural`. */
  several: (count: number, plural: string | undefined) => string;
  /** The same thing done to the same target. Default `"3 times"`. */
  times: (count: number) => string;
  /** The name of a changed field. Default `"Status:"`. */
  field: (field: string) => string;
  /** Between the old value and the new one, for screen readers. Default `"to"`. */
  to: string;
  /** Behind an old value without a new one. Default `"removed"`. */
  removed: string;
  /** Opens a long value. Default `"Show more"`. */
  showMore: string;
  /** Folds it again. Default `"Show less"`. */
  showLess: string;
  /** Of which value, for screen readers. Default `"of Notes before the change"`. */
  ofValue: (field: string, when: "before" | "after") => string;
  /** Without an entry. Default `"No activity yet"`. */
  empty: string;
}

const english: Omit<ActivityFeedLabels, keyof LoadMoreLabels> & { loading: string } = {
  system: "System",
  and: "and",
  several: (count, plural = "items") => `${count} ${plural}`,
  times: (count) => `${count} times`,
  field: (field) => `${field}:`,
  to: "to",
  removed: "removed",
  showMore: "Show more",
  showLess: "Show less",
  ofValue: (field, when) => `of ${field} ${when} the change`,
  empty: "No activity yet",
  loading: "Loading",
};

/** What the feed settles for all that is in it. */
interface Look {
  variant: Variant;
  size: Size;
  relative: boolean;
  headingLevel: Level;
  sticky: boolean;
  words: typeof english;
  renderLink: RenderLink | undefined;
}
const LookContext = createContext<Look>({
  variant: "line",
  size: "md",
  relative: true,
  headingLevel: 3,
  sticky: true,
  words: english,
  renderLink: undefined,
});

/** What an entry knows of the group it stands in. */
interface Around extends Pick<UseDateSettingsReturn, "locale" | "hourCycle" | "timeZone"> {
  /** A heading says which day it is. */
  hasDay: boolean;
  isToday: boolean;
}
const GroupContext = createContext<Around>({
  locale: undefined,
  hourCycle: 24,
  timeZone: "UTC",
  hasDay: false,
  isToday: false,
});

const isThere = (node: ReactNode) => node != null && typeof node !== "boolean" && node !== "";

// ---- The parts of a sentence.

interface NamedProps {
  slot: string;
  href?: string | undefined;
  lang?: string | undefined;
  children: ReactNode;
}

/** A person or a target, with a link when it has an address that is safe to follow. */
function Named({ slot, href: address, lang, children }: NamedProps) {
  const { renderLink } = useContext(LookContext);
  const href = safeUrl(address)?.href;
  const link = href && renderLink?.({ href });
  return usePart(
    (href ? "a" : "span") as "a",
    slot,
    cn(
      "wrap-anywhere font-medium text-foreground",
      href &&
        "cursor-(--glowyx-cursor-action,pointer) rounded-sm underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
    ),
    {
      ...(link ? { render: link } : { href }),
      lang,
      // A name from right to left keeps its signs to itself.
      children: <bdi>{children}</bdi>,
    },
    null,
  );
}

const PLACES = /(\{actor\}|\{target\})/;

/** `{actor}` and `{target}` in their places, or the person, what they did and the target. */
function sentenceOf(action: ReactNode, who: ReactNode, what: ReactNode): ReactNode {
  if (typeof action === "string" && PLACES.test(action)) {
    return action.split(PLACES).map((part, at) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one text never change places
      <Fragment key={at}>{part === "{actor}" ? who : part === "{target}" ? what : part}</Fragment>
    ));
  }
  return (
    <>
      {who} {action}
      {what && <> {what}</>}
    </>
  );
}

/** The targets of a run, each once: two files may have one name, and what isn't a text is always another. */
function targetsOf(entries: readonly ActivityEntry[]) {
  const known = new Set<unknown>();
  return entries.flatMap(({ target }) => {
    if (!target) return [];
    const { label, href } = target;
    const key = typeof label === "string" ? JSON.stringify([label, href]) : target;
    return known.size < known.add(key).size ? [target] : [];
  });
}

function wordFor(targets: ReturnType<typeof targetsOf>): string | undefined {
  const { length } = targets;
  const [first, ...others] = targets.map(({ plural }) =>
    typeof plural === "function" ? plural(length) : plural,
  );
  return others.every((word) => word === first) ? first : undefined;
}

// ---- When it was.

/**
 * The text and its time side by side from 22rem on, and one below the other in less. Sums do it and not a
 * container query: a container has no width of its own, and would shut a popup around it.
 */
const lineClasses = "flex min-w-0 flex-wrap items-baseline gap-x-4";
const textClasses = "wrap-anywhere min-w-0 flex-[1_1_16rem]";

/** The time of an entry, as much of it as its group doesn't say. */
function When({ time }: { time: ActivityEntry["time"] | undefined }): ReactNode {
  const { relative } = useContext(LookContext);
  const { hasDay, isToday, locale, hourCycle, timeZone } = useContext(GroupContext);
  const isDay = isPlainDate(time);
  if (time === undefined || (isDay && hasDay)) return null;
  let wall: string;
  try {
    wall = isDay ? time : toWallTime(time as InstantLike, timeZone);
  } catch {
    // groupByDay and RelativeTime say so while somebody is developing.
    return null;
  }
  const clock = isDay ? undefined : formatTimeOfDay(wall, { locale, hourCycle });
  const write = (dateStyle: "full" | "medium") =>
    formatDate(wall, { locale, hourCycle, dateStyle, timeStyle: "short" });
  const title = write("full");
  return (
    <span
      data-slot="activity-time"
      // As wide as most times: what stands there before the page is hydrated may be shorter.
      className="relative min-w-[clamp(0px,(100%-22rem)*999,5rem)] text-end text-muted-foreground text-xs/5 tabular-nums"
    >
      <span data-slot="activity-comma" className="sr-only select-none">
        ,{" "}
      </span>
      {relative && (isToday || !hasDay) ? (
        <>
          <RelativeTime value={time} unitStyle="short" title={title} suppressHydrationWarning />
          {clock && (
            <span
              data-slot="activity-clock"
              className="sr-only select-none"
              suppressHydrationWarning
            >
              , {clock}
            </span>
          )}
        </>
      ) : (
        <time
          dateTime={isDay ? time : new Date(epochOf(time as InstantLike)).toISOString()}
          title={title}
          // On its own from the text around: in a right-to-left line the parts would change places.
          dir="auto"
          suppressHydrationWarning
        >
          {hasDay ? clock : write("medium")}
        </time>
      )}
    </span>
  );
}

// ---- What was changed.

export interface ActivityChangeOwnProps extends ActivityFieldChange {
  /** The words it writes itself, for another language. */
  labels?:
    | Partial<
        Pick<ActivityFeedLabels, "field" | "to" | "removed" | "showMore" | "showLess" | "ofValue">
      >
    | undefined;
}

export type ActivityChangeProps = ActivityChangeOwnProps &
  Omit<PartProps<"div">, keyof ActivityChangeOwnProps | "children">;

/**
 * More than two lines wherever it stands: a box is never wider than 56 of its zeros. So the button is
 * there from the start, and nothing moves once the page is hydrated.
 */
const isLong = (value: ReactNode): value is string =>
  typeof value === "string" && (value.length > 160 || value.split("\n").length > 2);
/** Too much to stand in one line with another value. */
const isWide = (value: ReactNode) =>
  typeof value === "string" && (value.length > 60 || value.includes("\n"));

/** One field that was changed: "Status: Draft to Paid". */
export const ActivityChange = forwardRef<HTMLElement, ActivityChangeProps>(function ActivityChange(
  { field, from, to, labels, ...props },
  ref,
) {
  const { words: outer } = useContext(LookContext);
  const words = { ...outer, ...labels };
  const hasOld = isThere(from);
  const hasNew = isThere(to);
  const isStacked = isWide(from) || isWide(to);

  const draw = (value: ReactNode, when: "before" | "after") => {
    const text = (
      <bdi
        data-slot="activity-change-value"
        // Only the value is struck out: on the `del` the line would go through the button as well.
        className={cn(
          "whitespace-pre-wrap",
          isStacked && "block",
          when === "before" && "line-through",
        )}
      >
        {value}
      </bdi>
    );
    if (!isLong(value)) return text;
    return (
      <ShowMore
        lines={2}
        tolerance={0}
        size="sm"
        moreLabel={words.showMore}
        lessLabel={words.showLess}
        hiddenLabel={words.ofValue(field, when)}
        dir="auto"
        className="max-w-[56ch]"
      >
        {text}
      </ShowMore>
    );
  };
  return usePart(
    "div",
    "activity-change",
    "wrap-anywhere min-w-0",
    {
      ...props,
      children: (
        // An English line stays one on an Arabic page: its own words say which way it runs, not the names in it.
        <span
          dir="auto"
          data-slot="activity-change-line"
          className={isStacked ? "flex flex-col gap-1" : undefined}
        >
          <span data-slot="activity-change-field" className="text-muted-foreground">
            {hasOld || hasNew ? words.field(field) : field}
          </span>
          {hasOld && (
            <>
              {" "}
              <del
                data-slot="activity-change-from"
                className={cn("text-muted-foreground no-underline", isStacked && "block")}
              >
                {draw(from, "before")}
              </del>
            </>
          )}
          {hasOld && hasNew && (
            <>
              {" "}
              <span data-slot="activity-change-word" className="sr-only select-none">
                {words.to}
              </span>
              {!isStacked && (
                <ArrowRightIcon
                  aria-hidden="true"
                  data-slot="activity-change-arrow"
                  className="mx-0.5 inline size-3.5 align-[-0.15em] text-muted-foreground rtl:-scale-x-100 [&:dir(ltr)]:scale-x-100"
                />
              )}
            </>
          )}
          {hasNew && (
            <>
              {" "}
              <ins
                data-slot="activity-change-to"
                className={cn("text-foreground no-underline", isStacked && "block")}
              >
                {draw(to, "after")}
              </ins>
            </>
          )}
          {hasOld && !hasNew && (
            <>
              {" "}
              <span data-slot="activity-change-removed" className="text-muted-foreground">
                {words.removed}
              </span>
            </>
          )}
        </span>
      ),
    },
    ref,
  );
});

// ---- One entry.

export interface ActivityItemOwnProps extends Partial<Omit<ActivityEntry, "id">> {
  /**
   * A run from `groupActivities`, drawn as one line that opens. It takes the place of the other props.
   */
  entries?: ActivityRun["entries"] | undefined;
}

export type ActivityItemProps = ActivityItemOwnProps &
  Omit<PartProps<"li">, keyof ActivityItemOwnProps | "children">;

const gaps: Record<Variant, Record<Size, string>> = {
  line: {
    sm: "[[data-orientation=vertical]>&]:not-last:pb-4",
    md: "[[data-orientation=vertical]>&]:not-last:pb-5",
  },
  plain: {
    sm: "[[data-orientation=vertical]>&]:not-last:pb-3",
    md: "[[data-orientation=vertical]>&]:not-last:pb-4",
  },
  cards: {
    sm: "p-(--glowyx-activity-feed-pad,--spacing(2.5)) [[data-orientation=vertical]>&]:not-last:pb-(--glowyx-activity-feed-pad,--spacing(2.5))",
    md: "p-(--glowyx-activity-feed-pad,--spacing(3)) [[data-orientation=vertical]>&]:not-last:pb-(--glowyx-activity-feed-pad,--spacing(3))",
  },
};
const cardClasses =
  "not-last:mb-2 rounded-(--glowyx-activity-feed-radius,var(--glowyx-radius-card,--theme(--radius-xl))) border-(length:--glowyx-line,1px) border-border bg-card text-card-foreground";

/** The disk of an icon in its colour. The icon itself keeps 3:1 on it. */
const toneClasses =
  "[--glowyx-timeline-ink:var(--glowyx-tone)] [[data-marker=icon]>:not([data-state])>&]:[--glowyx-timeline-edge:color-mix(in_oklab,var(--glowyx-tone)_35%,transparent)] [[data-marker=icon]>:not([data-state])>&]:[--glowyx-timeline-fill:color-mix(in_oklab,var(--glowyx-tone)_10%,--theme(--color-card))]";

/** Whoever did it, or the icon. The sentence says it all, so screen readers pass over it. */
function Marker({ icon, tone, actor }: Pick<ActivityEntry, "icon" | "tone" | "actor">) {
  if (isThere(icon)) {
    return (
      <TimelineMarker
        aria-hidden="true"
        className={tone && tone !== "default" ? cn(toneRing[tone], toneClasses) : undefined}
      >
        {icon}
      </TimelineMarker>
    );
  }
  return (
    <TimelineMarker aria-hidden="true">
      {actor && (
        <Avatar>
          <AvatarImage src={actor.src} alt="" />
          <AvatarFallback>{initialsOf(actor.name)}</AvatarFallback>
        </Avatar>
      )}
    </TimelineMarker>
  );
}

/** Something that happened, in one sentence. It goes inside an ActivityGroup. */
export const ActivityItem = forwardRef<HTMLLIElement, ActivityItemProps>(function ActivityItem(
  { entries, actor, action, target, time, icon, tone, detail, changes, className, ...props },
  ref,
) {
  const { variant, size, words } = useContext(LookContext);
  const alone = { actor, action, target, time, icon, tone, detail, changes };
  const first = entries?.[0] ?? alone;

  const who = (
    <Named slot="activity-actor" href={first.actor?.href} lang={first.actor?.lang}>
      {first.actor?.name ?? words.system}
    </Named>
  );
  const all = entries ?? [];
  const text = first.action;
  // A sentence of one's own may leave the target out.
  const namesTarget = !(
    typeof text === "string" &&
    PLACES.test(text) &&
    !text.includes("{target}")
  );
  const targets = namesTarget ? targetsOf(entries ?? [{ ...alone, id: "" } as ActivityEntry]) : [];
  const isMany = targets.length > 2;
  const isAgain = !isMany && all.length > Math.max(1, targets.length);

  const button = (label: string) => (
    <CollapsibleTrigger
      data-slot="activity-more"
      className="group/activity relative inline-flex cursor-(--glowyx-cursor-action,pointer) items-center gap-0.5 rounded-sm font-medium text-foreground underline-offset-4 after:absolute after:-inset-x-1 after:-inset-y-1 hover:underline print:after:hidden"
    >
      {label}
      <ChevronDownIcon
        aria-hidden="true"
        data-slot="activity-more-icon"
        className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-150 group-data-panel-open/activity:rotate-180 motion-reduce:transition-none"
      />
    </CollapsibleTrigger>
  );
  const named = targets.map(({ label, href }, at) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: at most two, which keep their places
    <Fragment key={at}>
      {at > 0 && ` ${words.and} `}
      <Named slot="activity-target" href={href}>
        {label}
      </Named>
    </Fragment>
  ));
  const what = isMany
    ? button(words.several(targets.length, wordFor(targets)))
    : named.length > 0 && named;

  const line = (
    <div data-slot="activity-line" className={cn(lineClasses, "w-full")}>
      <div data-slot="activity-text" className={cn(textClasses, "text-muted-foreground")}>
        {/* An English sentence stays one on an Arabic page: its own words say which way it runs, not the names in it. */}
        <span dir="auto">
          {sentenceOf(text, who, what)}
          {isAgain && <>, {button(words.times(all.length))}</>}
        </span>
      </div>
      <When time={first.time} />
    </div>
  );
  return (
    <TimelineItem
      ref={ref}
      data-slot="activity-item"
      {...props}
      className={cn(gaps[variant][size], variant === "cards" && cardClasses, className)}
    >
      <Marker icon={first.icon} tone={first.tone} actor={first.actor} />
      <TimelineContent>
        {isMany || isAgain ? (
          <Collapsible className="contents">
            {line}
            <CollapsibleContent className="w-full text-[length:inherit]">
              <ul
                // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without marks for no list
                role="list"
                data-slot="activity-run"
                className="mt-1.5 flex flex-col gap-1 border-border border-s ps-3"
              >
                {all.map((entry) => (
                  <li
                    key={entry.id}
                    data-slot="activity-run-entry"
                    className={cn(lineClasses, "relative text-muted-foreground")}
                  >
                    <span dir="auto" data-slot="activity-run-text" className={textClasses}>
                      {namesTarget && entry.target ? (
                        <Named slot="activity-target" href={entry.target.href}>
                          {entry.target.label}
                        </Named>
                      ) : (
                        sentenceOf(entry.action, who, null)
                      )}
                    </span>
                    <When time={entry.time} />
                  </li>
                ))}
              </ul>
            </CollapsibleContent>
          </Collapsible>
        ) : (
          line
        )}
        {first.changes && first.changes.length > 0 && (
          <ul
            // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without marks for no list
            role="list"
            data-slot="activity-changes"
            className="mt-1.5 flex min-w-0 max-w-full flex-col gap-1 rounded-md bg-muted px-3 py-2 forced-colors:border"
          >
            {first.changes.map((change, at) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: what was changed stays as it is
              <ActivityChange key={at} render={<li />} {...change} />
            ))}
          </ul>
        )}
        {isThere(first.detail) && (
          <div data-slot="activity-detail" className="mt-1.5 w-full min-w-0 text-foreground">
            {first.detail}
          </div>
        )}
      </TimelineContent>
    </TimelineItem>
  );
});

// ---- A day.

export interface ActivityGroupOwnProps {
  /**
   * The day of its heading, such as `"2026-12-24"`: the `date` of a day from `groupActivities`. Without
   * one there is no heading. `null` is for entries without a day.
   */
  date?: PlainDate | null | undefined;
  /** `ActivityItem`s. */
  children?: ReactNode | undefined;
}

export type ActivityGroupProps = ActivityGroupOwnProps &
  Omit<PartProps<"div">, keyof ActivityGroupOwnProps>;

/** The entries of one day, under its heading. It goes inside an ActivityFeed. */
export const ActivityGroup = forwardRef<HTMLElement, ActivityGroupProps>(function ActivityGroup(
  { date, children, ...props },
  ref,
) {
  const { variant, size, headingLevel, sticky } = useContext(LookContext);
  const { locale, hourCycle, timeZone, now } = useDateSettings();
  const today = useToday({ timeZone, now });
  const hasDay = Boolean(date);
  const isToday = hasDay && date === today;
  const around = useMemo(
    () => ({ locale, hourCycle, timeZone, hasDay, isToday }),
    [locale, hourCycle, timeZone, hasDay, isToday],
  );
  return usePart(
    "div",
    "activity-group",
    "flex min-w-0 flex-col gap-3",
    {
      ...props,
      children: (
        <GroupContext.Provider value={around}>
          {date !== undefined && (
            <DayHeading
              date={date}
              headingLevel={headingLevel}
              size={size}
              sticky={sticky}
              // What passes under it is on the card then.
              className="[[data-slot=card]_&]:bg-card"
            />
          )}
          <Timeline marker="icon" size={size} line={variant === "line" ? "solid" : "none"}>
            {children}
          </Timeline>
        </GroupContext.Provider>
      ),
    },
    ref,
  );
});

// ---- The feed.

interface RowProps {
  entries: ActivityRun["entries"];
  /** Came in above the others while the page was open. */
  isNew: boolean;
}

/** Drawn again only when its run has changed: a thousand of them may stand below a new one. */
const Row = memo(
  function Row({ entries, isNew }: RowProps) {
    return (
      <ActivityItem
        entries={entries}
        className={
          isNew
            ? "transition-opacity duration-500 starting:opacity-0 motion-reduce:transition-none"
            : undefined
        }
      />
    );
  },
  (before, after) =>
    before.isNew === after.isNew &&
    before.entries.length === after.entries.length &&
    before.entries.every((entry, at) => entry === after.entries[at]),
);

interface PlaceProps {
  first: string | undefined;
  root: RefObject<HTMLElement | null>;
}

/**
 * Keeps what people read where it is while entries come in above it. For Safari: other browsers do it by
 * themselves. Draws nothing. Only a class is told of the moment before React puts them in.
 */
class Place extends Component<PlaceProps> {
  override getSnapshotBeforeUpdate({ first }: PlaceProps): (() => void) | null {
    const root = this.props.root.current;
    if (!root || first === this.props.first) return null;
    if (globalThis.CSS?.supports?.("overflow-anchor", "auto")) return null;
    const box = findScroller(root, "y");
    const edge = box?.getBoundingClientRect().top ?? 0;
    const rows = [...root.querySelectorAll("[data-slot=activity-item]")];
    // Somebody at the beginning sees them come.
    if (!rows[0] || rows[0].getBoundingClientRect().top >= edge - 1) return null;
    const read = rows.find((row) => row.getBoundingClientRect().bottom > edge) ?? rows.at(-1);
    const top = read?.getBoundingClientRect().top ?? 0;
    return () => {
      if (!read?.isConnected) return;
      const by = read.getBoundingClientRect().top - top;
      (box ?? pageOf(root)).scrollBy({ top: by, behavior: "instant" });
    };
  }
  override componentDidUpdate(_: PlaceProps, __: unknown, hold: (() => void) | null): void {
    hold?.();
  }
  override render(): null {
    return null;
  }
}

/** The ids of what has come in above the others since the last change. */
function useNew(items: readonly ActivityEntry[]): ReadonlySet<string> {
  const first = items[0]?.id;
  const [known, setKnown] = useState({ first, fresh: new Set<string>() });
  if (known.first === first) return known.fresh;
  const at = items.findIndex(({ id }) => id === known.first);
  const fresh = new Set(items.slice(0, Math.max(0, at)).map(({ id }) => id));
  setKnown({ first, fresh });
  return fresh;
}

/**
 * Leads a keyboard from "Load more" to the first entry it has brought. LoadMore does so within one list, and
 * here the next entry may begin another day, or have joined the last one in its run.
 */
function useWayOn(
  root: RefObject<HTMLElement | null>,
  items: readonly ActivityEntry[],
  days: readonly ActivityDay[],
) {
  const last = useRef<string | undefined>(undefined);
  useEffect(() => {
    const before = last.current;
    last.current = items.at(-1)?.id;
    if (before === last.current) return;
    if (!root.current?.querySelector("[data-slot=load-more] :focus-visible")) return;
    const at = days
      .flatMap(({ runs }) => runs)
      .findIndex(({ entries }) => entries.some(({ id }) => id === before));
    const rows = root.current.querySelectorAll<HTMLElement>("[data-slot=activity-item]");
    const next = at < 0 ? undefined : (rows[at + 1] ?? rows[at]);
    if (!next) return;
    next.tabIndex = -1;
    next.focus();
    next.addEventListener("blur", () => next.removeAttribute("tabindex"), { once: true });
  }, [root, items, days]);
}

export interface ActivityFeedOwnProps
  extends Omit<GroupActivitiesOptions, "timeZone">,
    Partial<Pick<LoadMoreOwnProps, "onLoadMore" | "hasMore">> {
  /** What happened, the newest first. */
  items?: readonly ActivityEntry[] | undefined;
  /**
   * In place of `items`: `ActivityGroup`s with `ActivityItem`s in them, or the items alone with
   * `group="none"`.
   */
  children?: ReactNode | undefined;
  /** What it is, for screen readers. Default `"Activity"`. */
  label?: string | undefined;
  /** A line that joins the entries, only room between them, or a card for each. Default `"line"`. */
  variant?: Variant | undefined;
  /** The size of the text, 13 or 14px, and of the pictures. Default `"md"`. */
  size?: Size | undefined;
  /** Says "5 min. ago" for what happened today. With `false` it is the time of day. Default `true`. */
  relative?: boolean | undefined;
  /** The level of the days, one below the heading of the feed. `null` for plain text. Default `3`. */
  headingLevel?: Level | undefined;
  /** Keeps the day at the top of what scrolls until the next one comes. Default `true`. */
  sticky?: boolean | undefined;
  /** The first entries are on their way. Default `false`. */
  loading?: boolean | undefined;
  /** What an empty feed shows instead of `labels.empty`. */
  empty?: ReactNode | undefined;
  /** Draws the links with your router's own: `({ href }) => <Link href={href} />`. */
  renderLink?: RenderLink | undefined;
  /** Default: that of DateSettingsProvider, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Whose days they are. Default: that of DateSettingsProvider, else the visitor's. */
  timeZone?: TimeZoneId | undefined;
  /** The time on the server. Without it the server's HTML has dates, and the words follow in the browser. */
  now?: InstantLike | undefined;
  /** The words it writes itself, for another language. */
  labels?: Partial<ActivityFeedLabels> | undefined;
}

export type ActivityFeedProps = ActivityFeedOwnProps &
  Omit<PartProps<"div">, keyof ActivityFeedOwnProps | "aria-label">;

const none: readonly ActivityEntry[] = [];

/** Who did what and when: a history of people's actions, the same ones in a row merged into one. */
export const ActivityFeed = forwardRef<HTMLElement, ActivityFeedProps>(function ActivityFeed(
  {
    items = none,
    children,
    label = "Activity",
    group = "day",
    merge,
    within,
    variant = "line",
    size = "md",
    relative = true,
    headingLevel = 3,
    sticky = true,
    hasMore = false,
    onLoadMore,
    loading = false,
    empty,
    renderLink,
    locale,
    timeZone,
    now,
    labels,
    ...props
  },
  ref,
) {
  const root = useRef<HTMLElement>(null);
  const merged = useMergedRefs<HTMLElement>(ref, root);
  const look = useMemo<Look>(
    () => ({
      variant,
      size,
      relative,
      headingLevel,
      sticky,
      words: { ...english, ...labels },
      renderLink,
    }),
    [variant, size, relative, headingLevel, sticky, labels, renderLink],
  );
  const zone = useDateSettings({ timeZone }).timeZone;
  const days = useMemo(
    () => groupActivities(items, { timeZone: zone, group, merge, within }),
    [items, zone, group, merge, within],
  );
  const fresh = useNew(items);
  useWayOn(root, items, days);

  const isEmpty = !isThere(children) && days.length === 0;
  const isWaiting = isEmpty && loading;
  const inCard = variant === "cards" && cardClasses;
  const drawn = isThere(children) ? (
    group === "none" ? (
      <ActivityGroup>{children}</ActivityGroup>
    ) : (
      children
    )
  ) : (
    days.map(({ date, runs }) => (
      <ActivityGroup key={date} date={group === "none" ? undefined : date}>
        {runs.map(({ id, entries }) => (
          <Row key={id} entries={entries} isNew={fresh.has(entries[0].id)} />
        ))}
      </ActivityGroup>
    ))
  );

  return usePart(
    "div",
    "activity-feed",
    cn(
      "relative flex w-full min-w-0 flex-col gap-6 text-foreground",
      size === "sm" ? "text-[0.8125rem]/5" : "text-sm/5",
    ),
    {
      ...props,
      children: (
        <DateSettingsProvider locale={locale} timeZone={timeZone} now={now}>
          <LookContext.Provider value={look}>
            <Place first={items[0]?.id} root={root} />
            {drawn}
            {isWaiting && (
              <div data-slot="activity-feed-waiting">
                <span data-slot="activity-feed-loading" className="sr-only">
                  {look.words.loading}
                </span>
                {[0, 1, 2].map((one) => (
                  <div
                    key={one}
                    data-slot="activity-feed-skeleton"
                    className={cn("flex gap-3 not-last:pb-5", inCard, inCard && "p-3")}
                  >
                    <Skeleton
                      className={size === "sm" ? "size-6 rounded-full" : "size-7 rounded-full"}
                    />
                    <div
                      data-slot="activity-feed-skeleton-lines"
                      className="flex min-w-0 flex-1 flex-col gap-2 py-1"
                    >
                      <Skeleton className="h-3.5 w-4/5" />
                      <Skeleton className="h-3.5 w-2/5" />
                    </div>
                  </div>
                ))}
              </div>
            )}
            {isEmpty && !isWaiting && !hasMore && (
              <div
                data-slot="activity-feed-empty"
                className={cn(inCard, "py-10 text-center text-muted-foreground")}
              >
                {empty ?? look.words.empty}
              </div>
            )}
            {onLoadMore && !isWaiting && (!isEmpty || hasMore) && (
              <LoadMore
                onLoadMore={onLoadMore}
                hasMore={hasMore}
                loaded={isThere(children) ? undefined : items.length}
                loading={loading}
                labels={labels}
              />
            )}
          </LookContext.Provider>
        </DateSettingsProvider>
      ),
    },
    merged,
    { role: "group", "aria-label": label, "data-variant": variant, "data-size": size },
  );
});
