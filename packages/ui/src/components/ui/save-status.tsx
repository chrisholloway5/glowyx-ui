"use client";

import { cn } from "cn";
import { CircleAlertIcon, CloudOffIcon, LoaderCircleIcon } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useConnection } from "../../hooks/use-connection.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useLeaveGuard } from "../../hooks/use-leave-guard.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useToday } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useSteadyPending } from "../../hooks/use-steady-pending.js";
import { formatDate, formatTimeOfDay } from "../../lib/date-format.js";
import { backoffDelay } from "../../lib/retry.js";
import { epochOf, type InstantLike, type TimeZoneId, toWallTime } from "../../lib/time-zone.js";
import { Button } from "./button.js";

/**
 * `idle`: nothing was changed yet. `pending`: a change waits for a pause in typing. `offline`: it
 * waits for the network. `error`: the last try failed, and the change is still only on the page.
 */
export type AutosaveStatus = "idle" | "pending" | "saving" | "saved" | "error" | "offline";

export interface UseAutosaveOptions<T> {
  /**
   * What the page holds now. `undefined` while it is still loading: the first other value counts as
   * saved.
   */
  value: T | undefined;
  /**
   * Sends the value, and rejects when that failed. Look at `response.ok`: `fetch` takes a 500 for a
   * success. The signal ends a request that was overtaken as the page was left, or that got no answer
   * within a minute.
   */
  save: (value: T, signal: AbortSignal) => Promise<void>;
  /** How long nothing has to change before it is saved, in milliseconds. Default `800`. */
  delay?: number | undefined;
  /**
   * Whether two values are the same. Default: by what is in them for lists and plain objects, else
   * `Object.is`.
   */
  isEqual?: ((a: T, b: T) => boolean) | undefined;
  /** `false` holds changes back, such as while they are wrong. Default `true`. */
  enabled?: boolean | undefined;
  /**
   * When the record was last saved, if the server says so: milliseconds, a Date or an ISO text with its
   * zone. The status then begins with `"saved"` instead of `"idle"`.
   */
  savedAt?: InstantLike | null | undefined;
  /** Whether the server can be reached, if you know better than the browser. Default: what that says. */
  online?: boolean | undefined;
  /**
   * Whether to try again by itself after this error. Say no where it can't get better, as for a 422.
   * Default: always.
   */
  shouldRetry?: ((error: unknown) => boolean) | undefined;
}

interface Snapshot {
  status: AutosaveStatus;
  /** When the last save came through, in milliseconds as `Date.now()` counts. `null` before that. */
  savedAt: number | null;
  /** What the last save was rejected with, or `null`. */
  error: unknown;
}

export interface UseAutosaveReturn extends Snapshot {
  /** Tries again now. Resolves with whether everything is saved. */
  retry: () => Promise<boolean>;
  /** Saves what waits, now, as before publishing. Resolves with whether everything is saved. */
  flush: () => Promise<boolean>;
}

/** In a box, since the value itself may be null. */
type Box<T> = { value: T } | null;

/** Somebody who types without a pause has something saved this often. */
const LONGEST_WAIT = 10_000;
/** After this a request counts as lost, or one that hangs would hold up all others for good. */
const TIME_LIMIT = 60_000;
/** Further tries after a failure: after 2, 8 and 30 seconds. */
const RETRIES = 3;
/** The longest a browser's timer waits. A longer one would run out at once. */
const LONGEST = 2 ** 31 - 1;

const isPlain = (value: unknown): value is Record<string, unknown> =>
  Array.isArray(value) ||
  (typeof value === "object" &&
    value !== null &&
    [Object.prototype, null].includes(Object.getPrototypeOf(value)));

/** A form's values are often an object made anew in each render, which must not be saved each time. */
function hasSame(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a instanceof Date && b instanceof Date) return Object.is(a.getTime(), b.getTime());
  if (!isPlain(a) || !isPlain(b) || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => Object.hasOwn(b, key) && hasSame(a[key], b[key]))
  );
}

/** Sends one value at a time, and always the newest. It lives longer than its component. */
function createSaver<T>(opened: InstantLike | null | undefined) {
  let options: UseAutosaveOptions<T>;
  let savedAt = opened == null ? null : epochOf(opened);
  let snapshot: Snapshot = { status: savedAt === null ? "idle" : "saved", savedAt, error: null };
  const first = snapshot;
  const listeners = new Set<() => void>();

  /** What the page holds. */
  let current: Box<T> = null;
  /** What the server has. Empty after a failure, when nobody can say how much of it arrived. */
  let known: Box<T> = null;
  let sending: { value: T; controller: AbortController; limit: unknown } | null = null;
  let failure: Box<unknown> = null;
  let tries = 0;
  /** Whether the last error may pass by itself. */
  let mayPass = true;

  let timer: ReturnType<typeof setTimeout> | undefined;
  /** When the oldest change that waits for its pause was made. `null` when none does. */
  let since: number | null = null;
  /** Its wait is over, and the request before it isn't. */
  let due = false;
  let online = true;
  let mounted = false;
  let waiters: ((saved: boolean) => void)[] = [];

  const isUnsaved = () => {
    const other = sending ?? known;
    return current !== null && !(other && (options.isEqual ?? hasSame)(current.value, other.value));
  };

  const publish = () => {
    let status: AutosaveStatus = savedAt === null ? "idle" : "saved";
    if (sending) status = "saving";
    else if (isUnsaved()) status = online ? (failure ? "error" : "pending") : "offline";
    const error = failure ? failure.value : null;
    if (
      status === snapshot.status &&
      savedAt === snapshot.savedAt &&
      Object.is(error, snapshot.error)
    )
      return;
    snapshot = { status, savedAt, error };
    for (const listener of listeners) listener();
  };

  const rest = () => {
    clearTimeout(timer);
    timer = undefined;
  };

  const answer = (saved: boolean) => {
    const asked = waiters;
    waiters = [];
    for (const resolve of asked) resolve(saved);
  };

  function settle(request: typeof sending, failed: Box<unknown>) {
    if (!request || sending !== request) return;
    clearTimeout(request.limit as number);
    sending = null;
    failure = failed;
    if (failed) {
      known = null;
      due = false;
      tries += 1;
      mayPass = options.shouldRetry?.(failed.value) ?? true;
      if (mayPass && mounted && online && tries <= RETRIES && timer === undefined) {
        // 2, 8 and 30 seconds, less a little by chance: not all pages should come back at once.
        const pause = backoffDelay(tries, { delay: 2000, factor: 4, jitter: 0.1 });
        timer = setTimeout(send, pause);
      }
      answer(false);
    } else {
      known = { value: request.value };
      tries = 0;
      savedAt = Date.now();
      // Somebody who waits for a flush wants also what was typed since.
      if (due || waiters.length > 0) send();
      if (!sending) answer(!isUnsaved());
    }
    publish();
  }

  function send() {
    rest();
    since = null;
    if (!isUnsaved() || !current) {
      due = false;
    } else if (sending) {
      due = true;
    } else if (online && options.enabled !== false) {
      due = false;
      const controller = new AbortController();
      const request = {
        value: current.value,
        controller,
        limit: setTimeout(() => {
          controller.abort();
          settle(request, { value: new Error("The server didn't answer.") });
        }, TIME_LIMIT),
      };
      sending = request;
      const fail = (reason: unknown) =>
        settle(request, { value: reason ?? new Error("The change wasn't saved.") });
      try {
        // Not in a promise of ours: a page that is being left runs nothing later.
        Promise.resolve(options.save(request.value, controller.signal)).then(
          () => settle(request, null),
          fail,
        );
      } catch (reason) {
        fail(reason);
      }
    }
    publish();
  }

  /** Saves after a pause. */
  function plan() {
    rest();
    due = false;
    if (!isUnsaved()) {
      since = null;
      publish();
      return;
    }
    const { delay = 800 } = options;
    since ??= Date.now();
    const atLast = since + Math.max(LONGEST_WAIT, delay) - Date.now();
    timer = setTimeout(send, Math.max(0, Math.min(delay, atLast, LONGEST)));
    publish();
  }

  const flush = () =>
    new Promise<boolean>((resolve) => {
      waiters.push(resolve);
      send();
      if (!sending) answer(!isUnsaved());
    });

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    read: () => snapshot,
    readOnServer: () => first,
    update(next: UseAutosaveOptions<T>, isOnline: boolean) {
      const wasHeld = options?.enabled === false;
      const wasOnline = online;
      options = next;
      online = isOnline;
      const { value } = next;
      if (value !== undefined) {
        if (!current) {
          current = { value };
          known = current;
          // The record has come only now, and its time with it.
          if (savedAt === null && next.savedAt != null) {
            savedAt = epochOf(next.savedAt);
            publish();
          }
        } else if (!(next.isEqual ?? hasSame)(current.value, value)) {
          current = { value };
          plan();
        }
      }
      if (wasHeld && next.enabled !== false && isUnsaved()) plan();
      if (online === wasOnline) return;
      tries = 0;
      if (online && isUnsaved()) send();
      else publish();
    },
    flush,
    retry() {
      tries = 0;
      return flush();
    },
    /** Somebody has gone on to something else. A failed save keeps its own time. */
    onBlur() {
      // Later: some fields put their value right as they lose the focus.
      if (since !== null)
        setTimeout(() => {
          if (since !== null) send();
        }, 0);
    },
    onVisibility() {
      if (document.visibilityState === "hidden") {
        if (since !== null) send();
      } else if (failure && mayPass) {
        // Back at the page, which may have slept: its tries were used up long ago.
        tries = 0;
        send();
      }
    },
    /** No answer comes to a page that is gone, so it doesn't wait for one. */
    onLeave() {
      if (sending && isUnsaved()) {
        clearTimeout(sending.limit as number);
        sending.controller.abort();
        sending = null;
        known = null;
      }
      send();
    },
    mount() {
      mounted = true;
      return () => {
        mounted = false;
        send();
      };
    },
  };
}

/**
 * Saves a value whenever it has changed and then rested for a moment: one request at a time, always
 * the newest value, and again when one fails. It also saves when a field loses the focus, when the
 * page is hidden or left, and when the component goes. While something isn't saved, the browser asks
 * before the page is closed. For another record, give the component another `key`.
 */
export function useAutosave<T>(options: UseAutosaveOptions<T>): UseAutosaveReturn {
  const [saver] = useState(() => createSaver<T>(options.savedAt));
  const connection = useConnection({ enabled: options.online === undefined });
  const snapshot = useSyncExternalStore(saver.subscribe, saver.read, saver.readOnServer);
  const online = options.online ?? connection.status !== "offline";

  useEffect(() => {
    document.addEventListener("focusout", saver.onBlur);
    document.addEventListener("visibilitychange", saver.onVisibility);
    window.addEventListener("pagehide", saver.onLeave);
    const unmount = saver.mount();
    return () => {
      document.removeEventListener("focusout", saver.onBlur);
      document.removeEventListener("visibilitychange", saver.onVisibility);
      window.removeEventListener("pagehide", saver.onLeave);
      unmount();
    };
  }, [saver]);

  // No dependencies on purpose: nearly every render of a field is a change, and `save` may be written
  // in the render.
  useEffect(() => saver.update(options, online));

  const { status } = snapshot;
  const unsaved = status !== "idle" && status !== "saved";
  // Links within the app only unmount the component, which saves.
  useLeaveGuard(unsaved, { links: false });
  useEffect(() => {
    if (!unsaved) return;
    // While the browser asks, the request is on its way.
    window.addEventListener("beforeunload", saver.flush);
    return () => window.removeEventListener("beforeunload", saver.flush);
  }, [saver, unsaved]);

  return { ...snapshot, retry: saver.retry, flush: saver.flush };
}

export interface SaveStatusLabels {
  /** Before the first save. Default "Not saved yet". */
  pending: string;
  /** Default "Saving…". */
  saving: string;
  /** Right after a save, and without `savedAt`. Default "Saved". */
  saved: string;
  /** From two seconds after a save on. Default "Saved 10:42", with the day when it isn't today. */
  savedAt: (time: string) => string;
  /** Default "Not saved". */
  error: string;
  /** Default "Offline, not saved yet". */
  offline: string;
  /** The button. Default "Try again". */
  retry: string;
}

export interface SaveStatusOwnProps {
  /** What useAutosave says, or your own state. */
  status: AutosaveStatus;
  /** When it was saved last: milliseconds, a Date or an ISO text with its zone. */
  savedAt?: InstantLike | null | undefined;
  /** Shows a button beside an error, and is called when somebody presses it. */
  onRetry?: (() => unknown) | undefined;
  /**
   * An icon with words, the icon alone in a place that keeps its size, or both in a pill for a page's
   * header. Default `"inline"`.
   */
  variant?: "inline" | "icon" | "badge" | undefined;
  /** 13px text and 14px icons, or 14px and 16px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The words, for another language or to say what went wrong. */
  labels?: Partial<SaveStatusLabels> | undefined;
  /** How the time is written. Default: that of DateSettingsProvider, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Default: that of DateSettingsProvider, else the visitor's. */
  timeZone?: TimeZoneId | undefined;
}

export type SaveStatusProps = SaveStatusOwnProps & Omit<PartProps<"span">, "children">;

const english: SaveStatusLabels = {
  pending: "Not saved yet",
  saving: "Saving…",
  saved: "Saved",
  savedAt: (time) => `Saved ${time}`,
  error: "Not saved",
  offline: "Offline, not saved yet",
  retry: "Try again",
};

/** How long a new "Saved" stays before the time takes its place, in milliseconds. */
const FRESH = 2000;
/** A save that is faster than this shows no spinner. */
const QUICK = 400;

function iconOf(status: AutosaveStatus, fresh: boolean, size: string): ReactNode {
  if (status === "saving")
    return (
      <LoaderCircleIcon
        aria-hidden="true"
        data-slot="save-status-spinner"
        className={cn("animate-spin motion-reduce:animate-none", size)}
      />
    );
  if (status === "error")
    return (
      <CircleAlertIcon
        aria-hidden="true"
        data-slot="save-status-alert"
        className={cn("text-destructive", size)}
      />
    );
  if (status === "offline")
    return <CloudOffIcon aria-hidden="true" data-slot="save-status-cloud" className={size} />;
  return (
    <svg
      aria-hidden="true"
      data-slot={status === "saved" ? "save-status-tick" : "save-status-dot"}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn(status === "saved" && "text-success", size)}
    >
      {status === "saved" ? (
        <path
          d="m4.5 12.5 5 5L19.5 7"
          pathLength={1}
          data-slot="save-status-stroke"
          className={cn(
            "[stroke-dasharray:1]",
            // Draws itself, but not for a save from before the page was opened.
            fresh &&
              "transition-[stroke-dashoffset] duration-300 ease-out motion-reduce:transition-none starting:[stroke-dashoffset:1]",
          )}
        />
      ) : (
        <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />
      )}
    </svg>
  );
}

/**
 * One calm sign for work that saves itself. It says "Saving" only when that takes a moment, and stays
 * as it was while somebody types.
 */
export const SaveStatus = forwardRef<HTMLSpanElement, SaveStatusProps>(function SaveStatus(
  {
    status,
    savedAt,
    onRetry,
    variant = "inline",
    size = "md",
    labels: ownLabels,
    locale: ownLocale,
    timeZone: ownZone,
    ...props
  },
  ref,
) {
  const labels = { ...english, ...ownLabels };
  const { announce, region } = useAnnounce();
  const { locale, timeZone, hourCycle } = useDateSettings({ locale: ownLocale, timeZone: ownZone });
  const today = useToday({ timeZone: ownZone && timeZone });
  const at = savedAt == null ? null : epochOf(savedAt);

  // What was shown before a save stays until the save has lasted a while: most are done by then.
  const isSaving = status === "saving";
  const [last, setLast] = useState({ status: isSaving ? null : status, at, fresh: false });
  if (!isSaving && (last.status !== status || last.at !== at)) {
    const isNew = at === null ? last.status !== "saved" : last.at !== at;
    setLast({ status, at, fresh: status === "saved" && isNew });
  }
  const steady = useSteadyPending(isSaving, { delay: last.status === null ? 0 : QUICK });
  // A try after a failure shows in the button, which would be gone from under the focus otherwise.
  const retrying = steady && last.status === "error";
  const shown = (steady && !retrying ? "saving" : last.status) ?? "saving";
  const { fresh } = last;

  // biome-ignore lint/correctness/useExhaustiveDependencies: another save starts the time anew
  useEffect(() => {
    if (!fresh) return;
    const timer = setTimeout(() => setLast((now) => ({ ...now, fresh: false })), FRESH);
    return () => clearTimeout(timer);
  }, [fresh, at]);

  /** What a screen reader has heard. Nobody wants to hear "Saved" at every pause. */
  const said = useRef({ saved: status === "saved", trouble: "", asked: false });
  // New words alone are nothing to say.
  const wordsFor = useStableCallback((which: "error" | "offline" | "saved") => labels[which]);
  useEffect(() => {
    const heard = said.current;
    if (status === "error" || status === "offline") {
      if (heard.trouble !== status || heard.asked) announce(wordsFor(status));
      said.current = { ...heard, trouble: status, asked: false };
    } else if (status === "saved") {
      if (!heard.saved || heard.trouble || heard.asked) announce(wordsFor(status));
      said.current = { saved: true, trouble: "", asked: false };
    }
  }, [status, announce, wordsFor]);

  let time: string | undefined;
  // The server knows neither the reader's clock nor their day.
  if (at !== null && today !== null) {
    const wall = toWallTime(at, timeZone);
    time = wall.startsWith(today)
      ? formatTimeOfDay(wall, { locale, hourCycle })
      : formatDate(wall, { locale, hourCycle, timeStyle: "short" });
  }
  let words = "";
  if (shown === "saved" || (shown === "pending" && at !== null)) {
    words = time === undefined || fresh ? labels.saved : labels.savedAt(time);
  } else if (shown !== "idle") words = labels[shown];

  const root = useRef<HTMLElement>(null);
  const merged = useMergedRefs<HTMLElement>(root, ref as ForwardedRef<HTMLElement>);
  const onButton = useRef(false);
  const hasButton = shown === "error" && onRetry !== undefined;
  // The button goes when its press has helped. The focus stays here, and not at the top of the page.
  useIsomorphicLayoutEffect(() => {
    if (hasButton || !onButton.current) return;
    onButton.current = false;
    root.current?.focus({ preventScroll: true });
  }, [hasButton]);
  const button = {
    loading: retrying,
    onFocus: () => {
      onButton.current = true;
    },
    onBlur: () => {
      onButton.current = false;
    },
    onClick: () => {
      said.current.asked = true;
      onRetry?.();
    },
  };

  const icon = iconOf(shown, fresh, size === "sm" ? "size-3.5" : "size-4");
  const iconOnly = variant === "icon";
  let content: ReactNode = null;
  if (iconOnly && hasButton) {
    content = (
      <Button variant="ghost" size="icon-xs" title={words} className="shrink-0" {...button}>
        {icon}
        <span data-slot="save-status-text" className="sr-only">{`${words}. ${labels.retry}`}</span>
      </Button>
    );
  } else if (shown !== "idle") {
    content = (
      <>
        <span
          data-slot="save-status-icon"
          title={iconOnly ? words : undefined}
          className="flex h-[1lh] shrink-0 items-center"
        >
          {icon}
        </span>
        <span
          data-slot="save-status-text"
          className={cn(
            iconOnly ? "sr-only" : "min-w-0 wrap-break-word",
            shown === "error" && "text-foreground",
          )}
        >
          {words}
        </span>
        {hasButton && (
          <Button
            variant="link"
            // A line high, so that it stands on the text's line. A finger gets 24px.
            className="relative h-[1lh] shrink-0 px-0 text-[length:inherit] leading-[inherit] underline after:absolute after:inset-x-0 after:-inset-y-0.5 after:content-['']"
            {...button}
          >
            {labels.retry}
          </Button>
        )}
      </>
    );
  }

  return usePart(
    "span",
    "save-status",
    cn(
      // Holds the hidden text, which would escape a box that scrolls.
      "relative inline-flex min-w-0 max-w-full items-start rounded-sm text-muted-foreground tabular-nums",
      "outline-ring focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-offset-2",
      "gap-1.5",
      size === "sm" ? "text-[0.8125rem]/5" : "text-sm/6",
      // One place, whatever stands in it. The button is wider, and reaches over its sides.
      iconOnly && ["items-center justify-center", size === "sm" ? "h-5 w-3.5" : "h-6 w-4"],
      variant === "badge" &&
        shown !== "idle" &&
        "rounded-(--glowyx-radius-control,calc(var(--radius)*4)) border border-border bg-card px-2.5 py-0.5 font-medium",
    ),
    {
      ...props,
      children: (
        <>
          {content}
          {region}
        </>
      ),
    },
    merged,
    {
      "data-status": shown,
      "data-variant": variant,
      "data-size": size,
      // Not a stop of the Tab key: it takes the focus from the button that goes.
      tabIndex: -1,
    },
  );
});
