"use client";

import { cn } from "cn";
import { ClockIcon, TimerOffIcon } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useDeadline } from "../../hooks/use-deadline.js";
import { useEdgeInset } from "../../hooks/use-edge-inset.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { barFocusTop } from "../../lib/bar-focus.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { formatDate, formatTimeOfDay } from "../../lib/date-format.js";
import { epochOf, type InstantLike, type TimeZoneId, toWallTime } from "../../lib/time-zone.js";
import { toneSurfaces } from "../../lib/tone-styles.js";
import { Button } from "./button.js";

export interface HoldNoticeLabels {
  /** Default "Your 2 seats: kept for you until 2:35 PM". */
  held: (what: string, time: string) => string;
  /** Default "About 12 minutes left". */
  minutesLeft: (minutes: number) => string;
  /** The last two minutes, to look at: "1:45 left". A screen reader gets the minutes. */
  clock: (time: string) => string;
  /** Asked when time gets short. Default "Need longer?" */
  question: string;
  /** The button that gives more time. Default "Give me more time". */
  extend: string;
  /** Said when there is more time. Default "You have until 2:45 PM now." */
  extended: (time: string) => string;
  /** Default "We couldn't give you more time. It stays at 2:35 PM." `error` is what `onExtend` threw. */
  extendFailed: (time: string, error: unknown) => string;
  /** When it has been extended as often as it can be. Default "No more time can be added." */
  noMore: string;
  /** Default "Your 2 seats: no longer kept for you". */
  expired: (what: string) => string;
  /** What is gone and what isn't. Default "The time ended at 2:35 PM. What you have typed is still here." */
  expiredDetail: (time: string) => string;
  /** Default "See what is still free". */
  retry: string;
  /** Default "That didn't work. Try again." `error` is what `onRetry` threw. */
  retryFailed: (error: unknown) => string;
}

/** The new end, or why there is none, for people to read. */
export type HoldExtension = InstantLike | { error: string };

export interface HoldNoticeOwnProps {
  /**
   * When the hold ends, as the server said: an ISO text with its zone, a Date or milliseconds. Null
   * while nothing is held: then it takes no room.
   */
  until: InstantLike | null;
  /** What is held: "Your 2 seats", "Your table for 4". */
  what: string;
  /**
   * Asks the server for more time. Resolve with the new end, or with `{ error: "…" }` when it says no.
   * Leave it out only when more time truly can't be given: people who type slowly depend on it.
   */
  onExtend?: (() => Promise<HoldExtension>) | undefined;
  /** Called once when the time is over, but not while more is being asked for. Keep what was typed. */
  onExpire?: (() => void) | undefined;
  /** Looks whether it is still free, once the time is over. The button waits for a promise. */
  onRetry?: (() => unknown) | undefined;
  /** Gets what `onExtend` or `onRetry` threw. Without it, it goes to the console. */
  onError?: ((error: unknown) => void) | undefined;
  /** The way back once the time is over, as a link: `<a href="/seats">Choose other seats</a>`. */
  back?: ReactElement | undefined;
  /** How long before the end it asks whether more time is needed, in milliseconds. Default `120000`. */
  warnAt?: number | undefined;
  /** How often the hold has been extended before, as the server counts. Default `0`. */
  extended?: number | undefined;
  /** How often it can be extended. WCAG 2.2.1 asks for ten times at least. Default `10`. */
  maxExtends?: number | undefined;
  /** A box in the page, or a strip from edge to edge, for the top of a checkout. Default `"line"`. */
  variant?: "line" | "bar" | undefined;
  /** Stays in view at the top while the page scrolls. Default `false`. */
  sticky?: boolean | undefined;
  /** Default: that of DateSettingsProvider, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Where the clock hangs. Default: where the visitor is. A server writes UTC, and says so. */
  timeZone?: TimeZoneId | undefined;
  /** The words, for another language. */
  labels?: Partial<HoldNoticeLabels> | undefined;
}

export interface HoldNoticeProps
  extends HoldNoticeOwnProps,
    Omit<PartProps<"div">, keyof HoldNoticeOwnProps | "children"> {}

const english: HoldNoticeLabels = {
  held: (what, time) => `${what}: kept for you until ${time}`,
  minutesLeft: (minutes) =>
    minutes === 1 ? "About a minute left" : `About ${minutes} minutes left`,
  clock: (time) => `${time} left`,
  question: "Need longer?",
  extend: "Give me more time",
  extended: (time) => `You have until ${time} now.`,
  extendFailed: (time) => `We couldn't give you more time. It stays at ${time}.`,
  noMore: "No more time can be added.",
  expired: (what) => `${what}: no longer kept for you`,
  expiredDetail: (time) => `The time ended at ${time}. What you have typed is still here.`,
  retry: "See what is still free",
  retryFailed: () => "That didn't work. Try again.",
};

const SECOND = 1000;
const MINUTE = 60 * SECOND;
/** From here on it counts seconds. Before, nothing ticks at people while they type. */
const SECONDS_FROM = 2 * MINUTE;
/** Beyond this the time of day alone says it better than a number of minutes. */
const MINUTES_FROM = 90 * MINUTE;
/** From here on a time of day could be tomorrow's. */
const DAY_FROM = 12 * 60 * MINUTE;

const clockText = (ms: number) => {
  const seconds = Math.ceil(ms / SECOND);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

const variants = {
  line: "rounded-lg px-4",
  bar: "border-x-0 border-t-0 px-[max(1rem,env(safe-area-inset-left,0px),env(safe-area-inset-right,0px))]",
};

/** The page's own link, which may be a router's, with the look of a button. */
function BackLink({ link }: { link: ReactElement }) {
  const look = buttonVariants({ variant: "outline", size: "sm" });
  return usePart("a", "hold-notice-back", look, { render: link }, null);
}

/**
 * Until when something is held for somebody who is filling in a form, with a way to have longer. It
 * holds nothing itself: the server does, and `until` is what the server said. For real holds only. On
 * goods that nobody keeps it would be a false hurry.
 *
 * When the time is over it says so and offers to look again. Leave the fields around it as they are.
 */
export const HoldNotice = forwardRef<HTMLDivElement, HoldNoticeProps>(function HoldNotice(
  {
    until,
    what,
    onExtend,
    onExpire,
    onRetry,
    onError,
    back,
    warnAt = SECONDS_FROM,
    extended = 0,
    maxExtends = 10,
    variant = "line",
    sticky = false,
    locale: ownLocale,
    timeZone: ownTimeZone,
    labels,
    ...props
  },
  ref,
) {
  const words = { ...english, ...labels };
  const given = until === null ? null : epochOf(until);
  // What onExtend gave counts until the page hands down another end.
  const [moved, setMoved] = useState<{ given: number | null; end: number } | null>(null);
  const [times, setTimes] = useState({ extended, own: 0 });
  const [problem, setProblem] = useState<{ end: number; text: string } | null>(null);
  const end = moved && moved.given === given ? moved.end : given;
  const used = extended + (times.extended === extended ? times.own : 0);

  const { remaining, expired: isOver } = useDeadline(end, {
    // Each second only from a minute before anything changes with it.
    tick: (left) => (left > Math.max(warnAt, SECONDS_FROM) + MINUTE ? MINUTE : SECOND),
  });

  const hydrated = useHydrated();
  const { locale, timeZone, hourCycle } = useDateSettings({
    locale: ownLocale,
    timeZone: ownTimeZone,
  });
  const timeOf = (ms: number) => {
    const wall = toWallTime(ms, timeZone);
    if (remaining !== null && remaining > DAY_FROM) {
      const parts = { weekday: "long", hour: "numeric", minute: "2-digit" } as const;
      return formatDate(wall, { locale, hourCycle, parts });
    }
    const time = formatTimeOfDay(wall, { locale, hourCycle });
    // Before the page knows where its reader is, an hour alone would be a wrong one.
    return !hydrated && timeZone === "UTC" ? `${time} UTC` : time;
  };
  const time = end === null ? "" : timeOf(end);

  const polite = useAnnounce();
  const urgent = useAnnounce({ politeness: "assertive", delay: 100 });

  const fail = (text: string, error?: unknown) => {
    if (end !== null) setProblem({ end, text });
    urgent.announce(text);
    if (error === undefined) return;
    if (onError) onError(error);
    else console.error(error);
  };
  const extension = useAsyncAction(
    async () => {
      const answer = await onExtend?.();
      if (typeof answer === "object" && "error" in answer) return answer;
      const next = epochOf(answer as InstantLike);
      if (end !== null && next <= end) {
        throw new Error("Glowyx UI: HoldNotice's onExtend gave an end that is no later.");
      }
      // Counted from what was known at the press: the page may have counted this one itself by now.
      return { next, times: { extended, own: used - extended + 1 } };
    },
    {
      onSuccess: (answer) => {
        if ("error" in answer) {
          fail(answer.error);
          return;
        }
        setMoved({ given, end: answer.next });
        setTimes(answer.times);
      },
      onError: (error) => fail(words.extendFailed(time, error), error),
    },
  );
  const retry = useAsyncAction(async () => onRetry?.(), {
    onError: (error) => fail(words.retryFailed(error), error),
  });

  // More time may still be on its way when the old one is over.
  const isExpired = isOver && !extension.pending;
  const isWarning = !isExpired && remaining !== null && remaining <= warnAt;
  const canExtend = onExtend !== undefined && (used < maxExtends || extension.pending);
  const minutes = Math.ceil((remaining ?? 0) / MINUTE);
  const trouble = problem && problem.end === end ? problem.text : null;

  /** The end whose passing has been said. */
  const reported = useRef<number | null>(null);
  // What comes after a hold that is over or given up is another one, with extensions of its own.
  const countAnew = () => setTimes({ extended, own: 0 });
  const sayNewEnd = useStableCallback((before: number | null) => {
    if (end === null) countAnew();
    if (end === null || isExpired) return;
    const isLonger = before !== null && end > before && reported.current !== before;
    polite.announce(isLonger ? words.extended(time) : words.held(what, time));
  });
  const lastEnd = useRef(end);
  useEffect(() => {
    if (lastEnd.current === end) return;
    sayNewEnd(lastEnd.current);
    lastEnd.current = end;
  }, [end, sayNewEnd]);

  const sayWarning = useStableCallback(() => {
    const what = canExtend ? words.question : onExtend && words.noMore;
    urgent.announce([`${words.minutesLeft(minutes)}.`, what].filter(Boolean).join(" "));
  });
  const warned = useRef<number | null>(null);
  useEffect(() => {
    if (!isWarning || warned.current === end) return;
    warned.current = end;
    sayWarning();
  }, [isWarning, end, sayWarning]);

  const expire = useStableCallback((wasHeld: boolean) => {
    // What is over from the start is read with the page.
    if (wasHeld) urgent.announce(`${words.expired(what)}. ${words.expiredDetail(time)}`);
    countAnew();
    onExpire?.();
  });
  const held = useRef<number | null>(null);
  useEffect(() => {
    if (end === null || remaining === null) return;
    if (!isExpired) held.current = end;
    else if (reported.current !== end) {
      reported.current = end;
      expire(held.current === end);
    }
  }, [end, remaining, isExpired, expire]);

  const root = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const edge = useEdgeInset("top", { active: sticky && end !== null, order: 1 });
  const setRoot = useMergedRefs<HTMLElement>(ref as ForwardedRef<HTMLElement>, root, edge);
  useFocusHandover(
    root,
    `${end} ${isWarning} ${isExpired}`,
    () =>
      root.current?.querySelector<HTMLElement>("[data-slot=hold-notice-actions] :is(button,a)") ??
      text.current,
  );

  let detail: ReactNode = null;
  if (isExpired) detail = words.expiredDetail(time);
  else if (remaining !== null && remaining <= MINUTES_FROM) {
    const ask = isWarning && (canExtend ? words.question : onExtend && words.noMore);
    detail = (
      <>
        {remaining <= SECONDS_FROM ? (
          <>
            <span data-slot="hold-notice-clock" aria-hidden="true" className="tabular-nums">
              {words.clock(clockText(remaining))}
            </span>
            <span className="sr-only" data-slot="hold-notice-minutes">
              {words.minutesLeft(Math.max(1, minutes))}
            </span>
          </>
        ) : (
          <span>{words.minutesLeft(minutes)}</span>
        )}
        {ask && <span>{ask}</span>}
      </>
    );
  }
  const Icon = isExpired ? TimerOffIcon : ClockIcon;

  return usePart(
    "div",
    "hold-notice",
    end === null
      ? // Out of the flow, so that it takes no gap either. Hidden, it could say nothing.
        "absolute size-0 overflow-hidden"
      : cn(
          "wrap-break-word flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3 py-3 text-sm leading-5",
          toneSurfaces.soft[isWarning ? "warning" : "default"],
          variants[variant],
          sticky
            ? cn(
                "[position:sticky] top-[var(--glowyx-inset-before,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px)))] z-20 print:static",
                barFocusTop,
              )
            : "relative",
        ),
    {
      ...props,
      children: (
        <>
          {end !== null && (
            <>
              <div
                ref={text}
                data-slot="hold-notice-text"
                // Takes the focus when the button that had it is done.
                tabIndex={-1}
                className="flex min-w-[min(100%,14rem)] flex-1 items-start gap-3 rounded-sm outline-offset-4 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
              >
                <Icon
                  data-slot="hold-notice-icon"
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                />
                <div className="min-w-0" data-slot="hold-notice-words">
                  <p data-slot="hold-notice-title" className="font-medium">
                    {isExpired ? words.expired(what) : words.held(what, time)}
                  </p>
                  {(detail || remaining === null) && (
                    <p
                      data-slot="hold-notice-detail"
                      // The line is there before the clock runs, so that nothing moves then.
                      className="flex min-h-5 flex-wrap gap-x-3 text-muted-foreground"
                    >
                      {detail}
                    </p>
                  )}
                  {trouble && (
                    <p data-slot="hold-notice-problem" className="mt-1">
                      {trouble}
                    </p>
                  )}
                </div>
              </div>
              {isWarning && canExtend && (
                <div data-slot="hold-notice-actions" className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    loading={extension.pending}
                    onClick={() => {
                      setProblem(null);
                      void extension.run();
                    }}
                  >
                    {words.extend}
                  </Button>
                </div>
              )}
              {isExpired && (onRetry || back) && (
                <div data-slot="hold-notice-actions" className="flex flex-wrap gap-2">
                  {onRetry && (
                    <Button
                      size="sm"
                      loading={retry.pending}
                      onClick={() => {
                        setProblem(null);
                        void retry.run();
                      }}
                    >
                      {words.retry}
                    </Button>
                  )}
                  {back && <BackLink link={back} />}
                </div>
              )}
            </>
          )}
          {polite.region}
          {urgent.region}
        </>
      ),
    },
    setRoot,
    {
      "data-variant": variant,
      "data-warning": isWarning ? "" : undefined,
      "data-expired": isExpired ? "" : undefined,
    },
  );
});
