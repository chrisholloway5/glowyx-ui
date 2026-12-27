"use client";

import { cn } from "cn";
import { CheckIcon, ChevronDownIcon, MinusIcon } from "lucide-react";
import {
  Children,
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import {
  type DateParts,
  formatDate,
  formatDateRange,
  formatTimeOfDay,
} from "../../lib/date-format.js";
import { isPlainDate } from "../../lib/date-utils.js";
import { observeSize } from "../../lib/observe-size.js";
import { linkTo } from "../../lib/script-address.js";
import {
  epochOf,
  type InstantLike,
  type TimeZoneId,
  timeZoneLabel,
  timeZoneOffset,
  toWallTime,
} from "../../lib/time-zone.js";
import { Button } from "./button.js";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.js";
import { CopyButton } from "./copy-button.js";

export type DeliveryStepStatus = "done" | "current" | "upcoming" | "failed" | "skipped";

export interface DeliveryTrackerLabels {
  /** What a screen reader reads after each step. Default "Done", "Now", "Not yet", "Failed", "Not needed". */
  status: (status: DeliveryStepStatus) => string;
  /** The name of the list of steps. Default "Delivery progress". */
  steps: string;
  /** Default "Arrives Tuesday, January 6". A window of days is written already, too. */
  arrives: (days: string) => string;
  /** The name of the button beside the number. Default "Copy tracking number". */
  copy: string;
  /** Default "Show 4 more". */
  showMore: (count: number) => string;
  /** Default "Show fewer". */
  showFewer: string;
  /** Default "No scans yet". */
  noEvents: string;
}

export interface DeliveryTrackerStepData {
  id: string;
  /** What has to happen: "Packed". */
  label: ReactNode;
  /** When it did: a moment, or a day such as `"2027-01-04"`. Without one no time is shown. */
  at?: InstantLike | null | undefined;
  /** What there is to say about it, such as what happens next. */
  detail?: ReactNode | undefined;
  /** Set it for a step that has failed or isn't needed. For the others `current` tells. */
  status?: DeliveryStepStatus | undefined;
}

export interface DeliveryTrackerOwnProps {
  /** The steps, in order. */
  steps?: readonly DeliveryTrackerStepData[] | undefined;
  /** The id of the step it is at. Those before it are done. Null: all of them are. */
  current?: string | null | undefined;
  /**
   * Side by side or below each other. `"auto"` puts them side by side where every label fits, and
   * below each other until the page has measured that. Default `"auto"`.
   */
  orientation?: "auto" | "horizontal" | "vertical" | undefined;
  /** Marks joined by a line, or a bar in segments, which always lies. Default `"line"`. */
  variant?: "line" | "bar" | undefined;
  /** The marks and the text. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The colour of what is done. Default `"brand"`. */
  tone?: "brand" | "success" | undefined;
  /**
   * `"place"` writes each time as the clock on the spot had it, which the offset in the text tells:
   * `"2026-12-22T14:02+01:00"` is 14:02. Or one zone for all: `"Europe/Berlin"`. Default `"place"`.
   */
  timeZone?: "place" | TimeZoneId | undefined;
  /** The language of days and times. Default: that of DateSettingsProvider, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. */
  labels?: Partial<DeliveryTrackerLabels> | undefined;
  /** The parts. Without them it draws the steps alone. */
  children?: ReactNode | undefined;
}

export interface DeliveryTrackerProps
  extends DeliveryTrackerOwnProps,
    Omit<ComponentPropsWithoutRef<"div">, keyof DeliveryTrackerOwnProps> {}

const statusWords: Record<DeliveryStepStatus, string> = {
  done: "Done",
  current: "Now",
  upcoming: "Not yet",
  failed: "Failed",
  skipped: "Not needed",
};

const english: DeliveryTrackerLabels = {
  status: (status) => statusWords[status],
  steps: "Delivery progress",
  arrives: (days) => `Arrives ${days}`,
  copy: "Copy tracking number",
  showMore: (count) => `Show ${count} more`,
  showFewer: "Show fewer",
  noEvents: "No scans yet",
};

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const told = new Set<string>();

function warn(message: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  if (told.has(message)) return;
  told.add(message);
  console.warn(`Glowyx UI: DeliveryTracker ${message}`);
}

type Settings = Required<Pick<DeliveryTrackerOwnProps, "orientation" | "variant" | "size">> & {
  steps: readonly DeliveryTrackerStepData[];
  current: string | null | undefined;
  labels: DeliveryTrackerLabels;
  timeZone: string;
  locale: Intl.LocalesArgument;
  /** Speaks a change of a step. Not while the page is drawn for the first time. */
  announce: (message: string) => void;
};

const quiet = () => {};
const TrackerContext = createContext<Settings>({
  orientation: "auto",
  variant: "line",
  size: "md",
  steps: [],
  current: undefined,
  labels: english,
  timeZone: "place",
  locale: undefined,
  announce: quiet,
});

interface Moment {
  /** What the clock shows: "2026-12-22T14:02", or only the day. */
  wall: string;
  /** For the order. */
  ms: number;
  /** "GMT+1", when that clock isn't the reader's. */
  zone: string | undefined;
}

const offsetPattern = /([+-])(\d\d):(\d\d)$/;

/** What a clock showed at a moment. Null for none, and for what is none. */
function useClock(): (at: InstantLike | null | undefined) => Moment | null {
  const { timeZone, locale } = useContext(TrackerContext);
  const reader = useDateSettings().timeZone;
  return (at) => {
    if (at === null || at === undefined || at === "") return null;
    if (isPlainDate(at)) return { wall: at, ms: Date.parse(at), zone: undefined };
    try {
      const ms = epochOf(at);
      const [, sign, hours, minutes] = (typeof at === "string" && offsetPattern.exec(at)) || [];
      if (timeZone === "place" && hours) {
        const offset = Number(`${sign}1`) * (Number(hours) * 60 + Number(minutes));
        const same = offset === timeZoneOffset(ms, reader);
        const short = `GMT${sign}${Number(hours)}${minutes === "00" ? "" : `:${minutes}`}`;
        return { wall: String(at).slice(0, 16).toUpperCase(), ms, zone: same ? undefined : short };
      }
      const zone = timeZone === "place" ? reader : timeZone;
      const same = timeZoneOffset(ms, zone) === timeZoneOffset(ms, reader);
      return {
        wall: toWallTime(ms, zone),
        ms,
        zone: same ? undefined : timeZoneLabel(ms, zone, locale),
      };
    } catch (error) {
      warn(`leaves out a time: ${(error as Error).message}.`);
      return null;
    }
  };
}

const dayParts: DateParts = { day: "numeric", month: "short" };
const longDay: DateParts = { weekday: "long", day: "numeric", month: "long" };
const shortDay: DateParts = { weekday: "short", day: "numeric", month: "short" };

function Time({ moment, day }: { moment: Moment; day: boolean }) {
  const { locale } = useContext(TrackerContext);
  const { hourCycle } = useDateSettings({ locale });
  const { wall, ms, zone } = moment;
  const hasTime = wall.includes("T");
  if (!hasTime && !day) return null;
  const text = !day
    ? formatTimeOfDay(wall, { locale, hourCycle })
    : formatDate(wall, {
        locale,
        hourCycle,
        parts: hasTime ? { ...dayParts, hour: "numeric", minute: "2-digit" } : dayParts,
      });
  return (
    <time
      data-slot="delivery-tracker-time"
      dateTime={hasTime ? new Date(ms).toISOString() : wall}
      className="tabular-nums"
      suppressHydrationWarning
    >
      {text}
      {zone && (
        <span data-slot="delivery-tracker-zone" className="whitespace-nowrap text-xs">
          {` ${zone}`}
        </span>
      )}
    </time>
  );
}

const tones = {
  brand:
    "[--glowyx-delivery-tracker-fill:var(--primary)] [--glowyx-delivery-tracker-ink:var(--primary-foreground)]",
  success:
    "[--glowyx-delivery-tracker-fill:var(--success)] [--glowyx-delivery-tracker-ink:var(--success-foreground)]",
};

/**
 * How far a parcel has come. Give it `steps` and `current`, and nothing else, or put a header, the
 * steps and each scan in it.
 */
export const DeliveryTracker = forwardRef<HTMLDivElement, DeliveryTrackerProps>(
  function DeliveryTracker(
    {
      steps = [],
      current,
      orientation = "auto",
      variant = "line",
      size = "md",
      tone = "brand",
      timeZone = "place",
      locale: ownLocale,
      labels,
      className,
      children = <DeliveryTrackerSteps />,
      ...props
    },
    ref,
  ) {
    const { locale } = useDateSettings({ locale: ownLocale });
    const { announce, region } = useAnnounce();
    const context: Settings = {
      ...{ steps, current, orientation, variant, size, timeZone, locale, announce },
      labels: { ...english, ...labels },
    };
    return (
      <TrackerContext.Provider value={context}>
        <div
          ref={ref}
          data-slot="delivery-tracker"
          data-size={size}
          className={cn(
            "relative flex w-full min-w-0 flex-col gap-(--glowyx-delivery-tracker-gap,--spacing(6)) wrap-break-word text-foreground",
            tones[tone],
            className,
          )}
          {...props}
        >
          {children}
          {region}
        </div>
      </TrackerContext.Provider>
    );
  },
);

export interface DeliveryTrackerHeaderOwnProps {
  /** The most important thing in a few words. Default: when it arrives. */
  headline?: ReactNode | undefined;
  /**
   * The day it arrives, `"2027-01-06"`, or the first and the last it may. A moment counts as its day in
   * the tracker's `timeZone`.
   */
  arrives?: InstantLike | readonly [InstantLike, InstantLike] | null | undefined;
  /** Who brings it. */
  carrier?: ReactNode | undefined;
  /** The number, with a button that copies it. */
  trackingNumber?: string | undefined;
  /** The carrier's own page about the parcel. The number links to it. */
  href?: string | undefined;
  /** The level of the headline in the page. Default `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** What stands at the end, such as a Badge or a button. */
  children?: ReactNode | undefined;
}

export interface DeliveryTrackerHeaderProps
  extends DeliveryTrackerHeaderOwnProps,
    Omit<ComponentPropsWithoutRef<"div">, keyof DeliveryTrackerHeaderOwnProps> {}

/** When the parcel arrives, who brings it and its number. */
export const DeliveryTrackerHeader = forwardRef<HTMLDivElement, DeliveryTrackerHeaderProps>(
  function DeliveryTrackerHeader(
    {
      headline,
      arrives,
      carrier,
      trackingNumber,
      href,
      headingLevel = 3,
      className,
      children,
      ...props
    },
    ref,
  ) {
    const { labels, locale, size } = useContext(TrackerContext);
    const clock = useClock();
    const [start, end] = (Array.isArray(arrives) ? arrives : [arrives]).map((day) =>
      clock(day)?.wall.slice(0, 10),
    );
    let arrival: string | undefined;
    if (start && end && start !== end) {
      const days = formatDateRange({ start, end }, { locale, parts: shortDay });
      // A line may end at the dash, but not within a day.
      arrival = labels.arrives(days.replace(/([^–]) (?!–)/g, "$1\u00a0"));
    } else if (start ?? end) {
      arrival = labels.arrives(formatDate((start ?? end) as string, { locale, parts: longDay }));
    }
    const Heading = `h${headingLevel}` as const;
    const title = headline ?? arrival;
    return (
      <div
        ref={ref}
        data-slot="delivery-tracker-header"
        className={cn(
          "flex min-w-0 flex-wrap items-start justify-between gap-x-4 gap-y-2",
          className,
        )}
        {...props}
      >
        <div data-slot="delivery-tracker-heading" className="min-w-0 flex-1 basis-48">
          {title && (
            <Heading
              data-slot="delivery-tracker-headline"
              className={cn(
                "text-balance font-semibold tracking-tight",
                size === "sm" ? "text-base/6" : "text-xl/7",
              )}
              suppressHydrationWarning
            >
              {title}
            </Heading>
          )}
          {headline != null && arrival && (
            <p
              data-slot="delivery-tracker-arrival"
              className="mt-0.5 text-muted-foreground text-sm"
              suppressHydrationWarning
            >
              {arrival}
            </p>
          )}
          {(carrier || trackingNumber) && (
            <p
              data-slot="delivery-tracker-carrier"
              className="mt-1 flex min-h-6 flex-wrap items-center gap-x-2 text-muted-foreground text-sm"
            >
              {carrier && <span>{carrier}</span>}
              {trackingNumber && (
                <span
                  data-slot="delivery-tracker-number"
                  className="inline-flex min-w-0 items-center gap-1 tabular-nums"
                >
                  {href ? (
                    <a
                      {...linkTo(href)}
                      data-slot="delivery-tracker-link"
                      className="wrap-anywhere rounded-sm text-foreground underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
                    >
                      <bdi>{trackingNumber}</bdi>
                    </a>
                  ) : (
                    <bdi className="wrap-anywhere">{trackingNumber}</bdi>
                  )}
                  <CopyButton size="xs" value={trackingNumber} label={labels.copy} />
                </span>
              )}
            </p>
          )}
        </div>
        {children}
      </div>
    );
  },
);

/** What each step is. A status of its own wins. */
function statusesOf(
  steps: readonly DeliveryTrackerStepData[],
  current: string | null | undefined,
): DeliveryStepStatus[] {
  const at = steps.findIndex(({ id }) => id === current);
  if (typeof current === "string" && at < 0 && steps.length > 0) {
    const ids = steps.map(({ id }) => JSON.stringify(id)).join(", ");
    warn(`has no step ${JSON.stringify(current)}, so none is done. Its steps are ${ids}.`);
  }
  return steps.map(({ status }, i) => {
    if (status) return status;
    if (current === null || i < at) return "done";
    return i === at ? "current" : "upcoming";
  });
}

/** Side by side, each step has at least so many times the size of its text, and all together so many. */
const STEP_EMS = 7;
const ROW_EMS = 26;

/** Whether the steps of a list fit side by side with no word cut. Null while that can't be told. */
function fits(list: HTMLElement): boolean | null {
  if (!list.getClientRects().length) return null;
  const em = Number.parseFloat(getComputedStyle(list).fontSize) || 16;
  const width = list.offsetWidth;
  if (width < Math.max(ROW_EMS, list.children.length * STEP_EMS) * em) return false;
  // Laid out so for a moment, before anything is painted.
  const before = list.dataset.orientation;
  list.dataset.orientation = "horizontal";
  list.style.overflowWrap = "normal";
  const cut = [...list.querySelectorAll("[data-slot=delivery-tracker-text]")].some(
    (text) => text.scrollWidth > text.clientWidth + 1,
  );
  list.style.overflowWrap = "";
  if (before) list.dataset.orientation = before;
  return !cut;
}

export interface DeliveryTrackerStepsProps extends ComponentPropsWithoutRef<"ol"> {
  /** One DeliveryTrackerStep for each step. Without them it draws the tracker's `steps`. */
  children?: ReactNode | undefined;
}

/** The steps, as an ordered list. */
export const DeliveryTrackerSteps = forwardRef<HTMLOListElement, DeliveryTrackerStepsProps>(
  function DeliveryTrackerSteps({ className, style, children, ...props }, forwardedRef) {
    const tracker = useContext(TrackerContext);
    const { steps, current, labels, orientation, variant, size, announce } = tracker;
    const list = useRef<HTMLOListElement>(null);
    const ref = useMergedRefs(list, forwardedRef);
    const [across, setAcross] = useState(false);
    const measured = orientation === "auto" || variant === "bar";

    const measure = useStableCallback(() => {
      const next = measured && list.current ? fits(list.current) : null;
      if (next !== null) setAcross(next);
    });
    // After every render, since any may have brought other words.
    useIsomorphicLayoutEffect(measure);
    useEffect(() => {
      if (!measured || !list.current) return;
      return observeSize(list.current, measure);
    }, [measured, measure]);

    // A step that comes in later is news. Those of the first drawing aren't.
    const [drawn, setDrawn] = useState(false);
    // eslint-disable-next-line -- only an effect knows it
    useEffect(() => setDrawn(true), []);
    const context = useMemo(() => ({ drawn, announce }), [drawn, announce]);

    const statuses = statusesOf(steps, current);
    return (
      <StepsContext.Provider value={context}>
        <ol
          ref={ref}
          aria-label={labels.steps}
          data-slot="delivery-tracker-steps"
          data-orientation={
            (measured ? across : orientation === "horizontal") ? "horizontal" : "vertical"
          }
          data-variant={variant}
          className={cn(
            "group/steps w-full min-w-0 list-none",
            size === "sm"
              ? "text-[0.8125rem]/5 [--delivery-tracker-mark:var(--glowyx-delivery-tracker-mark-size,1.5rem)]"
              : "text-sm/5 [--delivery-tracker-mark:var(--glowyx-delivery-tracker-mark-size,1.75rem)]",
            variant === "bar"
              ? "relative grid gap-x-1.5 gap-y-2"
              : "flex flex-col data-[orientation=horizontal]:flex-row",
            className,
          )}
          style={
            variant === "bar"
              ? {
                  gridTemplateColumns: `repeat(${Children.toArray(children).length || steps.length || 1}, minmax(0, 1fr))`,
                  ...style,
                }
              : style
          }
          {...props}
        >
          {children ??
            // eslint-disable-next-line -- it is only kept out of the rest
            steps.map(({ id, status: _, ...step }, i) => (
              <DeliveryTrackerStep
                key={id}
                {...step}
                status={statuses[i] ?? "upcoming"}
                // Also on one that has failed.
                {...(id === current && { "aria-current": "step" })}
              />
            ))}
        </ol>
      </StepsContext.Provider>
    );
  },
);

const StepsContext = createContext<{ drawn: boolean; announce: (message: string) => void }>({
  drawn: false,
  announce: quiet,
});

export interface DeliveryTrackerStepOwnProps extends Omit<DeliveryTrackerStepData, "id"> {
  /** What has become of it. Default `"upcoming"`. */
  status?: DeliveryStepStatus | undefined;
}

export interface DeliveryTrackerStepProps
  extends DeliveryTrackerStepOwnProps,
    Omit<ComponentPropsWithoutRef<"li">, keyof DeliveryTrackerStepOwnProps | "children"> {}

const markClasses: Record<DeliveryStepStatus, string> = {
  done: "border-(--glowyx-delivery-tracker-fill) bg-(--glowyx-delivery-tracker-fill) text-(--glowyx-delivery-tracker-ink)",
  current:
    "border-2 border-(--glowyx-delivery-tracker-fill) bg-background text-(--glowyx-delivery-tracker-fill)",
  upcoming: "border-input bg-background",
  failed: "border-destructive bg-destructive text-destructive-foreground",
  skipped: "border-dashed border-input bg-background text-muted-foreground",
};

const markIcons: Record<DeliveryStepStatus, ReactNode> = {
  done: <CheckIcon strokeWidth={2.5} />,
  current: (
    <>
      <span
        data-slot="delivery-tracker-dot"
        className="size-2 rounded-full bg-current forced-colors:bg-[CanvasText]"
      />
      {/* Twice, and then the glow stands still: what moves on beside a text has to have a switch. */}
      <span
        data-slot="delivery-tracker-glow"
        className="absolute -inset-0.5 animate-pulse rounded-full ring-(--glowyx-delivery-tracker-fill)/25 ring-4 [animation-duration:2.4s] [animation-iteration-count:2] motion-reduce:animate-none"
      />
    </>
  ),
  upcoming: null,
  failed: (
    <svg
      aria-hidden="true"
      viewBox="0 0 10 10"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    >
      <path d="M5 1.6v4M5 8.4v.01" />
    </svg>
  ),
  skipped: <MinusIcon />,
};

// A line is filled once something after it has been reached, so also one behind a skipped step.
const lineClasses = [
  "absolute border-input border-s-2 start-[calc(var(--delivery-tracker-mark)/2-1px)] top-[calc(var(--delivery-tracker-mark)+0.25rem)] bottom-1",
  "group-data-[orientation=horizontal]/steps:border-s-0 group-data-[orientation=horizontal]/steps:border-t-2",
  "group-data-[orientation=horizontal]/steps:start-[calc(var(--delivery-tracker-mark)+0.375rem)] group-data-[orientation=horizontal]/steps:end-1.5",
  "group-data-[orientation=horizontal]/steps:top-[calc(var(--delivery-tracker-mark)/2-1px)] group-data-[orientation=horizontal]/steps:bottom-auto",
  "transition-colors duration-300 motion-reduce:transition-none",
  "[[data-slot=delivery-tracker-step]:last-child>&]:hidden",
  "[[data-slot=delivery-tracker-step]:has(~:is([data-status=done],[data-status=current],[data-status=failed]))>&]:border-(--glowyx-delivery-tracker-fill)",
  "[[data-slot=delivery-tracker-step][data-status=failed]>&]:border-dashed [[data-slot=delivery-tracker-step][data-status=failed]>&]:border-destructive!",
].join(" ");

// Where the labels of a bar don't fit, only the last step that was reached keeps its words, and one
// that failed: each below all of the bar. The others are still read.
const barTextClasses = [
  "group-data-[orientation=horizontal]/steps:row-start-2 group-data-[orientation=vertical]/steps:col-span-full",
  "group-data-[orientation=vertical]/steps:[[data-status=upcoming]>&]:sr-only group-data-[orientation=vertical]/steps:[[data-status=skipped]>&]:sr-only",
  "group-data-[orientation=vertical]/steps:[[data-status=done]:has(~:is([data-status=done],[data-status=current],[data-status=failed]))>&]:sr-only",
].join(" ");

const segmentClasses: Record<DeliveryStepStatus, string> = {
  done: "bg-(--glowyx-delivery-tracker-fill) forced-colors:bg-[Highlight]",
  current:
    "bg-[linear-gradient(to_right,var(--glowyx-delivery-tracker-fill)_50%,var(--muted)_50%)] rtl:bg-[linear-gradient(to_left,var(--glowyx-delivery-tracker-fill)_50%,var(--muted)_50%)] inset-ring inset-ring-(color:--glowyx-delivery-tracker-fill) shadow-[0_0_0.625rem_color-mix(in_oklab,var(--glowyx-delivery-tracker-fill)_40%,transparent)] forced-colors:border-2 forced-colors:border-[Highlight]",
  upcoming: "bg-muted inset-ring inset-ring-input forced-colors:border",
  failed: "bg-destructive forced-colors:border-2 forced-colors:border-dashed",
  skipped:
    "bg-[repeating-linear-gradient(135deg,var(--input)_0_2px,transparent_2px_6px)] inset-ring inset-ring-input forced-colors:border forced-colors:border-dotted",
};

/** One step: its mark, its name, when it was and what there is to say. */
export const DeliveryTrackerStep = forwardRef<HTMLLIElement, DeliveryTrackerStepProps>(
  function DeliveryTrackerStep(
    { status = "upcoming", label, at, detail, className, ...props },
    ref,
  ) {
    const { labels, variant, size } = useContext(TrackerContext);
    const { drawn, announce } = useContext(StepsContext);
    const moment = useClock()(at);
    const name = useRef<HTMLSpanElement>(null);
    const word = labels.status(status);

    const before = useRef(drawn ? undefined : status);
    useEffect(() => {
      if (before.current === status) return;
      before.current = status;
      // Nobody waits for what hasn't happened.
      if (status === "upcoming" || status === "skipped") return;
      announce(`${name.current?.textContent ?? ""}: ${word}`);
    }, [status, word, announce]);

    const isBar = variant === "bar";
    return (
      <li
        ref={ref}
        data-slot="delivery-tracker-step"
        data-status={status}
        aria-current={status === "current" ? "step" : undefined}
        className={cn(
          "min-w-0",
          isBar
            ? "contents"
            : [
                "relative flex gap-3 pb-6 last:pb-0",
                "group-data-[orientation=horizontal]/steps:flex-1 group-data-[orientation=horizontal]/steps:basis-0 group-data-[orientation=horizontal]/steps:flex-col group-data-[orientation=horizontal]/steps:gap-2 group-data-[orientation=horizontal]/steps:pb-0",
              ],
          className,
        )}
        {...props}
      >
        {isBar ? (
          <span
            aria-hidden="true"
            data-slot="delivery-tracker-segment"
            className={cn(
              "row-start-1 rounded-full transition-colors duration-300 [print-color-adjust:exact] motion-reduce:transition-none",
              size === "sm" ? "h-1.5" : "h-2",
              segmentClasses[status],
            )}
          />
        ) : (
          <>
            <span aria-hidden="true" data-slot="delivery-tracker-line" className={lineClasses} />
            <span
              aria-hidden="true"
              data-slot="delivery-tracker-mark"
              className={cn(
                "relative flex size-(--delivery-tracker-mark) shrink-0 items-center justify-center rounded-full border transition-colors duration-300 [print-color-adjust:exact] motion-reduce:transition-none [&>svg]:size-3.5",
                markClasses[status],
              )}
            >
              {markIcons[status]}
            </span>
          </>
        )}
        <span
          data-slot="delivery-tracker-text"
          className={cn(
            "relative flex min-w-0 flex-1 flex-col",
            isBar
              ? barTextClasses
              : [
                  size === "sm" ? "pt-0.5" : "pt-1",
                  "group-data-[orientation=horizontal]/steps:flex-none group-data-[orientation=horizontal]/steps:pe-3 group-data-[orientation=horizontal]/steps:pt-0",
                ],
          )}
        >
          <span
            data-slot="delivery-tracker-label"
            className={cn(
              "font-medium",
              (status === "upcoming" || status === "skipped") &&
                "font-normal text-muted-foreground",
              status === "failed" && "text-destructive",
            )}
          >
            <span ref={name}>{label}</span>
            <span data-slot="delivery-tracker-status" className="sr-only">{`, ${word}`}</span>
          </span>
          {moment && (
            <span data-slot="delivery-tracker-at" className="text-muted-foreground">
              <Time moment={moment} day />
            </span>
          )}
          {detail != null && detail !== "" && (
            <span data-slot="delivery-tracker-detail" className="mt-1">
              {detail}
            </span>
          )}
        </span>
      </li>
    );
  },
);

export interface DeliveryTrackerEventData {
  /** When: a moment, with the offset of the place to show its own time, or a day. */
  at: InstantLike;
  /** What happened: "Left the depot". */
  label: ReactNode;
  /** Where. */
  place?: ReactNode | undefined;
}

export interface DeliveryTrackerEventsOwnProps {
  /** Every scan, in any order. The newest is shown first. */
  events?: readonly DeliveryTrackerEventData[] | undefined;
  /** How many are shown before the rest folds. Default `3`. */
  maxVisible?: number | undefined;
  /** One DeliveryTrackerEvent for each scan, in place of `events`: in your order, and none folds. */
  children?: ReactNode | undefined;
}

export interface DeliveryTrackerEventsProps
  extends DeliveryTrackerEventsOwnProps,
    Omit<ComponentPropsWithoutRef<"div">, keyof DeliveryTrackerEventsOwnProps> {}

interface Dated extends DeliveryTrackerEventData {
  key: number;
  moment: Moment | null;
  day: string;
  /** The key of the event that its day begins with here. By zones, one day can begin twice. */
  first: number;
}

/** Whether the day stands above the events already. */
const GroupedContext = createContext(false);

/** What was scanned where and when, the newest first, day by day. */
export const DeliveryTrackerEvents = forwardRef<HTMLDivElement, DeliveryTrackerEventsProps>(
  function DeliveryTrackerEvents(
    { events = [], maxVisible = 3, className, children, ...props },
    ref,
  ) {
    const { labels, locale } = useContext(TrackerContext);
    const clock = useClock();
    const [open, setOpen] = useState(false);
    const id = useId();

    // Sorting keeps the order of what happened at the same time. What has no time stands last.
    const sorted = events
      .map((event, key): Dated => {
        const moment = clock(event.at);
        return { ...event, key, moment, day: moment?.wall.slice(0, 10) ?? "", first: key };
      })
      .sort((a, b) => (b.moment?.ms ?? -1) - (a.moment?.ms ?? -1) || a.key - b.key);
    sorted.forEach((event, i) => {
      const last = sorted[i - 1];
      if (last?.day === event.day) event.first = last.first;
    });
    const limit = Math.max(0, maxVisible);
    const rest = sorted.slice(limit);

    const draw = (some: Dated[]) => {
      const days: Dated[][] = [];
      for (const event of some) {
        const group = days.at(-1);
        if (group && group[0]?.first === event.first) group.push(event);
        else days.push([event]);
      }
      return days.map((group) => {
        const { key = 0, first = 0, day = "" } = group[0] ?? {};
        // Its heading stands above the fold.
        const goesOn = key !== first;
        const headingId = `${id}-${first}`;
        return (
          <div
            key={key}
            data-slot="delivery-tracker-day"
            className={
              goesOn ? "mt-3" : "[&:not(:first-child)]:mt-5 [[data-slot=collapsible-body]>&]:mt-5"
            }
          >
            {day && !goesOn && (
              <p
                id={headingId}
                data-slot="delivery-tracker-date"
                className="mb-2 font-medium"
                suppressHydrationWarning
              >
                {formatDate(day, { locale, parts: longDay })}
              </p>
            )}
            <ol
              aria-labelledby={day ? headingId : undefined}
              data-slot="delivery-tracker-list"
              className="flex list-none flex-col gap-3"
            >
              {group.map(({ key, at, label, place }) => (
                <DeliveryTrackerEvent key={key} {...{ at, label, place }} />
              ))}
            </ol>
          </div>
        );
      });
    };

    let content: ReactNode;
    if (children !== undefined) {
      content = (
        <ol data-slot="delivery-tracker-list" className="flex list-none flex-col gap-3">
          {children}
        </ol>
      );
    } else if (sorted.length === 0) {
      content = (
        <p data-slot="delivery-tracker-empty" className="text-muted-foreground">
          {labels.noEvents}
        </p>
      );
    } else {
      content = (
        <GroupedContext.Provider value={true}>
          {draw(sorted.slice(0, limit))}
          {rest.length > 0 && (
            <Collapsible open={open} onOpenChange={setOpen}>
              <CollapsibleContent>{draw(rest)}</CollapsibleContent>
              <CollapsibleTrigger
                render={<Button variant="link" size="sm" className="mt-3 h-6 px-0" />}
              >
                {open ? labels.showFewer : labels.showMore(rest.length)}
                <ChevronDownIcon
                  aria-hidden="true"
                  data-slot="delivery-tracker-chevron"
                  className={cn(
                    "transition-transform duration-150 motion-reduce:transition-none",
                    open && "rotate-180",
                  )}
                />
              </CollapsibleTrigger>
            </Collapsible>
          )}
        </GroupedContext.Provider>
      );
    }
    return (
      <div
        ref={ref}
        data-slot="delivery-tracker-events"
        className={cn("min-w-0 text-sm/5", className)}
        {...props}
      >
        {content}
      </div>
    );
  },
);

export interface DeliveryTrackerEventProps
  extends DeliveryTrackerEventData,
    Omit<ComponentPropsWithoutRef<"li">, keyof DeliveryTrackerEventData | "children"> {}

/** One scan. Below the heading of its day it has the time alone. */
export const DeliveryTrackerEvent = forwardRef<HTMLLIElement, DeliveryTrackerEventProps>(
  function DeliveryTrackerEvent({ at, label, place, className, ...props }, ref) {
    const grouped = useContext(GroupedContext);
    const moment = useClock()(at);
    return (
      <li
        ref={ref}
        data-slot="delivery-tracker-event"
        // At large text on a small phone the words go below the time, before one of them is cut in two.
        className={cn("flex min-w-0 flex-wrap gap-x-3", className)}
        {...props}
      >
        <span
          data-slot="delivery-tracker-when"
          className={cn("shrink-0 text-muted-foreground", grouped ? "w-16" : "w-28")}
        >
          {moment && <Time moment={moment} day={!grouped} />}
        </span>
        <span data-slot="delivery-tracker-what" className="min-w-0 flex-1 basis-24">
          <span data-slot="delivery-tracker-event-label" className="block">
            {label}
          </span>
          {place && (
            <span data-slot="delivery-tracker-place" className="block text-muted-foreground">
              {place}
            </span>
          )}
        </span>
      </li>
    );
  },
);
