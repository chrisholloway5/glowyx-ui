"use client";

import { cn } from "cn";
import { ChevronDownIcon, CircleAlertIcon, RefreshCwIcon, TriangleAlertIcon } from "lucide-react";
import { type ForwardedRef, forwardRef, useCallback, useEffect, useState } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useNow } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { formatRelativeTime, nextRelativeChange } from "../../lib/relative-format.js";
import { epochOf, type InstantLike } from "../../lib/time-zone.js";
import { Button } from "./button.js";
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "./menu.js";

export interface RefreshControlLabels {
  /** Names the group. Default "Data". */
  group: string;
  /** The button's name while nobody knows the age. Default "Refresh". */
  refresh: string;
  /** The button's name. Default "Refresh, updated 3 minutes ago". */
  name: (time: string) => string;
  /** The line beside the buttons. Default "Updated 3 min ago". */
  updated: (time: string) => string;
  /** Said before the age when it is over `staleAfter`. Default "Old". */
  old: string;
  /** While `paused`, or the page isn't looked at. Default "Paused". */
  paused: string;
  /** After a failure with a rhythm on. Default "Tries again in 2 min". */
  tries: (when: string) => string;
  /** Said after a press by hand, and shown after a failure. Default "Couldn't update". */
  failed: string;
  /** Said after a press by hand. Default "Updated". */
  done: string;
  /** The menu's button. `choice` is what `every` says. Default "How often: every minute". */
  howOften: (choice: string) => string;
  /** One entry of the menu, and what its button shows. Default "Every 5 minutes". */
  every: (time: string, count: number) => string;
  /** Default "Off". */
  off: string;
}

const words: RefreshControlLabels = {
  group: "Data",
  refresh: "Refresh",
  name: (time) => `Refresh, updated ${time}`,
  updated: (time) => `Updated ${time}`,
  old: "Old",
  paused: "Paused",
  tries: (when) => `Tries again ${when}`,
  failed: "Couldn’t update",
  done: "Updated",
  howOften: (choice) => `How often: ${choice.charAt(0).toLowerCase()}${choice.slice(1)}`,
  every: (time, count) =>
    count === 1 ? `Every ${time.replace(/^\D*\d+\s*/, "")}` : `Every ${time}`,
  off: "Off",
};

/** However often it fails, the wait is at most so many times the rhythm. */
const SLOWEST = 8;

const units = [
  ["hour", 3600],
  ["minute", 60],
  ["second", 1],
] as const;

export interface RefreshControlOwnProps {
  /** When the figures came: an ISO text with its zone, milliseconds or a Date. */
  updatedAt?: InstantLike | null | undefined;
  /** Loads the figures again. A promise makes the button load, and a rejection counts as a failure. */
  onRefresh: () => unknown;
  /** How often it loads by itself, in seconds, when you control it. 0 is off. */
  every?: number | undefined;
  /** The rhythm at first. Default `0`, off. */
  defaultEvery?: number | undefined;
  /** Runs when another rhythm is chosen. */
  onEveryChange?: ((seconds: number) => void) | undefined;
  /** The rhythms of the menu, in seconds. Default `[0, 60, 300, 900]`. */
  choices?: readonly number[] | undefined;
  /** Rests, as it does while the page is hidden. Default `false`. */
  paused?: boolean | undefined;
  /** From which age on the figures are old, in seconds. Default: never. */
  staleAfter?: number | undefined;
  /** Shows the age beside the buttons. The button says it either way. Default `true`. */
  showAge?: boolean | undefined;
  /** The height of the buttons. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** How much the buttons stand out. Default `"outline"`. */
  variant?: "outline" | "ghost" | undefined;
  /** Takes it out of use, and stops the rhythm. Default `false`. */
  disabled?: boolean | undefined;
  /** The language of the times. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The time on the server, so that its HTML says the age already. */
  now?: InstantLike | undefined;
  /** Its words, for another language. */
  labels?: Partial<RefreshControlLabels> | undefined;
}

export type RefreshControlProps = RefreshControlOwnProps &
  Omit<PartProps<"div">, keyof RefreshControlOwnProps | "children">;

const iconSizes = { sm: "icon-sm", md: "icon", lg: "icon-lg" } as const;

/**
 * Says how old the figures are, fetches new ones, and sets how often that happens by itself. It rests
 * while nobody looks, and slows down after failures. The fetching is `onRefresh`'s.
 */
export const RefreshControl = forwardRef<HTMLElement, RefreshControlProps>(function RefreshControl(
  {
    updatedAt,
    onRefresh,
    every: everyProp,
    defaultEvery = 0,
    onEveryChange,
    choices = [0, 60, 300, 900],
    paused = false,
    staleAfter,
    showAge = true,
    size = "md",
    variant = "outline",
    disabled = false,
    locale: ownLocale,
    now: serverNow,
    labels: own,
    ...props
  },
  ref,
) {
  const labels = { ...words, ...own };
  const [every, setEvery] = useControllableState<number>({
    value: everyProp,
    defaultValue: defaultEvery,
    onValueChange: onEveryChange,
    name: "every",
  });
  const came = updatedAt == null ? null : epochOf(updatedAt);

  // From when the rhythm counts. The clock of the server may be ahead: what has come isn't from later.
  const [since, setSince] = useState<number | null>(null);
  useEffect(() => {
    const time = Date.now();
    setSince(Math.min(came ?? time, time));
  }, [came]);

  /** When the last load ended, and how many failed one after the other. */
  const [last, setLast] = useState<{ at: number; failures: number } | null>(null);
  const { run, pending } = useAsyncAction(async () => onRefresh(), {
    onSuccess: () => setLast({ at: Date.now(), failures: 0 }),
    onError: () => setLast((before) => ({ at: Date.now(), failures: (before?.failures ?? 0) + 1 })),
  });
  const failures = last?.failures ?? 0;

  const [hidden, setHidden] = useState(false);
  // Counts the moments at which a timer may have slept through its time.
  const [woken, setWoken] = useState(0);
  useEffect(() => {
    const look = () => {
      setHidden(document.visibilityState === "hidden");
      setWoken((count) => count + 1);
    };
    look();
    document.addEventListener("visibilitychange", look);
    window.addEventListener("pageshow", look);
    window.addEventListener("focus", look);
    return () => {
      document.removeEventListener("visibilitychange", look);
      window.removeEventListener("pageshow", look);
      window.removeEventListener("focus", look);
    };
  }, []);

  const resting = paused || hidden;
  const runs = every > 0 && !disabled && !resting;
  const wait = every * 1000 * Math.min(2 ** failures, SLOWEST);
  const from = since && Math.max(since, last?.at ?? 0);
  useEffect(() => {
    // `woken` has the timer set again, by the clock as it is now.
    if (woken < 0 || !runs || pending || from === null) return;
    const due = from + wait;
    // A timer longer than 24 days would run out at once.
    const timer = setTimeout(
      () => void run(),
      Math.min(Math.max(0, due - Date.now()), 2 ** 31 - 1),
    );
    return () => clearTimeout(timer);
  }, [runs, pending, from, wait, woken, run]);

  const again = failures > 0 && runs && from !== null ? from + wait : null;
  const stale = came !== null && staleAfter !== undefined ? came + staleAfter * 1000 : null;
  const rhythm = useCallback(
    (time: number) => {
      let next = Number.POSITIVE_INFINITY;
      if (came !== null) next = nextRelativeChange(came, time);
      if (stale !== null && stale > time) next = Math.min(next, stale - time);
      if (again !== null) next = Math.min(next, nextRelativeChange(again, time));
      return next;
    },
    [came, stale, again],
  );
  const { locale } = useDateSettings({ locale: ownLocale });
  const now = useNow({ every: rhythm, now: serverNow });

  const relative = (moment: number, unitStyle: "long" | "short") =>
    formatRelativeTime(moment, { now: now ?? moment, locale, unitStyle });
  const known = came !== null && now !== null;
  const age = Math.min(came ?? 0, now ?? 0);
  const old = stale !== null && now !== null && now >= stale;
  const name = known
    ? `${labels.name(relative(age, "long"))}${old ? `, ${labels.old.toLowerCase()}` : ""}`
    : labels.refresh;

  const choiceOf = (seconds: number) => {
    if (seconds <= 0) return labels.off;
    const [unit, length] = units.find(([, length]) => seconds % length === 0) ?? units[2];
    const count = seconds / length;
    const time = new Intl.NumberFormat(locale, {
      style: "unit",
      unit,
      unitDisplay: "long",
    }).format(count);
    return labels.every(time, count);
  };

  const { announce, region } = useAnnounce({ delay: 100 });
  async function press() {
    const result = await run();
    if (result.ok) announce(labels.done);
    else if (result.reason === "failed") announce(labels.failed);
  }

  let state = "fresh";
  if (pending) state = "fetching";
  else if (failures > 0) state = "refused";
  else if (every > 0 && resting) state = "resting";
  else if (old) state = "old";
  else if (every <= 0) state = "off";

  return usePart(
    "div",
    "refresh-control",
    "flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm",
    {
      ...props,
      children: (
        <>
          {((showAge && came !== null) || failures > 0 || (every > 0 && paused)) && (
            <span
              data-slot="refresh-control-status"
              className="flex min-w-0 flex-wrap items-center gap-x-2 text-muted-foreground tabular-nums"
            >
              {showAge && came !== null && (
                <span
                  aria-hidden="true"
                  data-slot="refresh-control-age"
                  suppressHydrationWarning
                  className={cn(
                    "flex min-w-[min(100%,18ch)] items-center gap-1",
                    old && "font-medium text-foreground",
                  )}
                >
                  {old && (
                    <TriangleAlertIcon
                      data-slot="refresh-control-icon"
                      aria-hidden="true"
                      className="size-4 shrink-0 text-warning forced-colors:text-inherit"
                    />
                  )}
                  <span
                    data-slot="refresh-control-updated"
                    className="min-w-0 wrap-anywhere"
                    suppressHydrationWarning
                  >
                    {known &&
                      `${old ? `${labels.old} · ` : ""}${labels.updated(relative(age, "short"))}`}
                  </span>
                </span>
              )}
              {failures > 0 && (
                <span
                  data-slot="refresh-control-failure"
                  className="flex min-w-0 items-center gap-1 font-medium text-foreground"
                >
                  <CircleAlertIcon
                    data-slot="refresh-control-icon"
                    aria-hidden="true"
                    className="size-4 shrink-0 text-destructive forced-colors:text-inherit"
                  />
                  <span data-slot="refresh-control-words" className="min-w-0 wrap-anywhere">
                    {again === null || now === null
                      ? labels.failed
                      : labels.tries(relative(Math.max(again, now + 1000), "short"))}
                  </span>
                </span>
              )}
              {every > 0 && paused && (
                <span data-slot="refresh-control-paused">{labels.paused}</span>
              )}
            </span>
          )}
          {/* biome-ignore lint/a11y/useSemanticElements: a fieldset is for fields, and has no place in a toolbar */}
          <div
            data-slot="refresh-control-group"
            role="group"
            aria-label={labels.group}
            className="flex min-w-0 flex-wrap items-center gap-1"
          >
            <Button
              variant={variant}
              size={iconSizes[size]}
              aria-label={name}
              disabled={disabled || pending}
              focusableWhenDisabled={pending}
              aria-busy={pending || undefined}
              data-slot="refresh-control-button"
              onClick={() => void press()}
              suppressHydrationWarning
            >
              <span data-slot="refresh-control-icon" className="relative inline-flex">
                <RefreshCwIcon
                  data-slot="refresh-control-icon"
                  aria-hidden="true"
                  className={cn("size-4", pending && "animate-spin motion-reduce:animate-none")}
                />
                {pending && (
                  <span
                    data-slot="refresh-control-dot"
                    className="-top-1 -end-1 absolute hidden size-1.5 animate-pulse rounded-full bg-current motion-reduce:block"
                  />
                )}
              </span>
            </Button>
            <Menu>
              <MenuTrigger
                render={<Button variant={variant} size={size} />}
                disabled={disabled}
                aria-label={labels.howOften(choiceOf(every))}
                data-slot="refresh-control-rhythm"
                suppressHydrationWarning
                className="min-w-0"
              >
                <span
                  data-slot="refresh-control-choice"
                  className="min-w-0 wrap-anywhere"
                  suppressHydrationWarning
                >
                  {choiceOf(every)}
                </span>
                <ChevronDownIcon
                  data-slot="refresh-control-icon"
                  aria-hidden="true"
                  className="size-4 shrink-0"
                />
              </MenuTrigger>
              <MenuContent align="end">
                <MenuRadioGroup value={every} onValueChange={(next) => setEvery(Number(next))}>
                  {choices.map((seconds) => (
                    <MenuRadioItem key={seconds} value={seconds} closeOnClick>
                      {choiceOf(seconds)}
                    </MenuRadioItem>
                  ))}
                </MenuRadioGroup>
              </MenuContent>
            </Menu>
          </div>
          {region}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-state": state, "data-size": size },
  );
});
