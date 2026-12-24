"use client";

import { cn } from "cn";
import { ArrowDownIcon, RotateCwIcon, TriangleAlertIcon } from "lucide-react";
import {
  createContext,
  forwardRef,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useAttach } from "../../hooks/use-attach.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useSteadyPending } from "../../hooks/use-steady-pending.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { findScroller, pageOf } from "../../lib/scroll-range.js";
import { Button, type ButtonProps } from "./button.js";

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

export interface PullToRefreshLabels {
  /** While pulling, in the variant `text`. Default `"Pull to refresh"`. */
  pull: string;
  /** Once it is far enough. Default `"Release to refresh"`. */
  release: string;
  /** Default `"Refreshing"`. */
  refreshing: string;
  /** Said to screen readers at the end. Default `"Up to date"`. */
  done: string;
  /** After an error, or a function that makes it of the error. Default `"Couldn't refresh"`. */
  failed: string | ((error: unknown) => string);
  /** The button. Default `"Refresh"`. */
  button: string;
  /** In place of `pull`, once it is known when. Default `"Updated at 2:05 PM"`. */
  updated: (time: Date) => string;
}

export interface PullToRefreshOwnProps {
  /**
   * Fetches what is new and puts it in your content. The promise settles when that is done, and a
   * rejection shows the words for a failure. `signal` is aborted when this goes away.
   */
  onRefresh: (options: { signal: AbortSignal }) => Promise<unknown>;
  /** For a refresh that something else has under way, such as a tab that was pressed again. Default `false`. */
  refreshing?: boolean | undefined;
  /** An error that is kept elsewhere, as by a data library whose promise doesn't reject. */
  error?: unknown | undefined;
  /** How far the content has to come down for a refresh, in px. The finger goes a little over twice as far. Default `64`. */
  threshold?: number | undefined;
  /** The element that scrolls. Default: the nearest one around it, or the page. */
  target?: RefObject<HTMLElement | null> | undefined;
  /**
   * The button that does the same: `auto` hides it where there is only a finger, until it has the
   * focus. `none` is for a page with a PullToRefreshButton of its own. Default `"auto"`.
   */
  button?: "auto" | "always" | "none" | undefined;
  /** What stands above the content, beside the button, and stays there during a pull: a heading. */
  header?: ReactNode | undefined;
  /** `text` puts a line of words beside the ring. Default `"disc"`. */
  variant?: "disc" | "text" | undefined;
  /** When the content was last fetched, for the variant `text`. Default: the end of the last refresh. */
  updatedAt?: Date | number | undefined;
  /** Leaves the pull to the browser, and the button can't be used. Default `false`. */
  disabled?: boolean | undefined;
  /** The words it writes itself, for another language. */
  labels?: Partial<PullToRefreshLabels> | undefined;
}
export type PullToRefreshProps = PullToRefreshOwnProps & PartProps<"div">;

const defaultLabels: PullToRefreshLabels = {
  pull: "Pull to refresh",
  release: "Release to refresh",
  refreshing: "Refreshing",
  done: "Up to date",
  failed: "Couldn't refresh",
  button: "Refresh",
  // The words are English, so the time is too.
  updated: (time) =>
    `Updated at ${time.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`,
};

/** As far as the content comes down, in px, however long the finger is. */
const FARTHEST = 120;
/** How long the words for a failure stay, in ms. */
const NOTICE = 4000;
/** How long the place is still held afterwards, while pictures get their size, in ms. */
const HOLD = 500;
/** Who has scrolled no farther than this, in px, still is at the top and sees what is new come in. */
const NEAR_TOP = 60;

const ENTRIES = "ul,ol,tbody,[role=feed],[role=list],[role=log]";

/** Half the way of the finger at first, and ever less. */
const follow = (way: number, farthest: number) =>
  way <= 0 ? 0 : farthest * Math.tanh(way / 2 / farthest);

/** How many keep the browser's own pull off a box, and what stood there before. */
const kept = new WeakMap<HTMLElement, { count: number; before: string }>();
const OVERSCROLL = "overscroll-behavior-y";

function keepBrowserOff(box: HTMLElement): () => void {
  const entry = kept.get(box) ?? { count: 0, before: box.style.getPropertyValue(OVERSCROLL) };
  kept.set(box, entry);
  entry.count += 1;
  box.style.setProperty(OVERSCROLL, "contain");
  return () => {
    entry.count -= 1;
    if (entry.count > 0) return;
    kept.delete(box);
    box.style.setProperty(OVERSCROLL, entry.before);
  };
}

/** Whether something between the finger and `root` has been scrolled, which then scrolls back first. */
function isScrolledInside(from: EventTarget | null, root: Element): boolean {
  for (let box = from as Element | null; box && box !== root; box = box.parentElement) {
    if (box.scrollTop > 0) return true;
  }
  return false;
}

/**
 * Keeps what one reads where it is while new entries come in above it and `sign` opens and closes,
 * until the function it returns is called. For Safari: other browsers do it by themselves. Whoever is
 * at the top stays there, and sees them.
 */
function holdPlace(content: Element, sign: HTMLElement, box: HTMLElement, page: boolean) {
  const list = content.querySelector(ENTRIES) ?? content;
  const anchor = list.firstElementChild;
  if (!anchor || globalThis.CSS?.supports?.("overflow-anchor", "auto")) return () => {};
  const placeOf = () =>
    anchor.getBoundingClientRect().top -
    (page ? 0 : box.getBoundingClientRect().top) +
    box.scrollTop;
  // The sign has just opened.
  let place = placeOf() - sign.offsetHeight;
  const correct = () => {
    if (!anchor.isConnected) return;
    const now = placeOf();
    const moved = now - place;
    place = now;
    if (Math.abs(moved) >= 1 && box.scrollTop > NEAR_TOP) {
      box.scrollTo({ top: box.scrollTop + moved, behavior: "instant" });
    }
  };
  correct();
  // Both speak up before the next paint, so nobody sees a jump.
  const changes = new MutationObserver(correct);
  changes.observe(list, { childList: true, subtree: true });
  const sizes = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(correct);
  sizes?.observe(list);
  sizes?.observe(sign);
  return () => {
    changes.disconnect();
    sizes?.disconnect();
  };
}

interface Pull {
  refresh: () => void;
  busy: boolean;
  disabled: boolean;
  label: string;
  /** Tells that there is a button, until the function it returns is called. */
  register: () => () => void;
}
const PullContext = createContext<Pull | null>(null);

export interface PullToRefreshButtonOwnProps {
  /** Shows it only while it has the focus, for a page where people pull. Default `false`. */
  hiddenUntilFocus?: boolean | undefined;
}
export type PullToRefreshButtonProps = PullToRefreshButtonOwnProps & ButtonProps;

/** Does what a pull does, from anywhere inside PullToRefresh: from its `header`, for example. */
export const PullToRefreshButton = forwardRef<HTMLElement, PullToRefreshButtonProps>(
  function PullToRefreshButton(
    { hiddenUntilFocus = false, className, children, onClick, disabled, ...props },
    ref,
  ) {
    const pull = useContext(PullContext);
    if (!pull) throw new Error("A PullToRefreshButton goes inside a <PullToRefresh>.");
    const { register } = pull;
    useEffect(() => register(), [register]);
    return (
      <Button
        ref={ref}
        variant="ghost"
        size="sm"
        {...props}
        data-slot="pull-to-refresh-button"
        loading={pull.busy}
        disabled={disabled ?? pull.disabled}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) pull.refresh();
        }}
        className={mergeClassName(hiddenUntilFocus ? "not-focus:sr-only" : "", className)}
      >
        {children ?? (
          <>
            <RotateCwIcon aria-hidden="true" />
            {pull.label}
          </>
        )}
      </Button>
    );
  },
);

type State = "rest" | "pulling" | "ready" | "refreshing" | "error";

/** The ring closes with the pull, and turns while it works. */
function Sign({ state, words }: { state: Exclude<State, "rest">; words: string | null }) {
  const busy = state === "refreshing";
  return (
    <div
      data-slot="pull-to-refresh-sign"
      className="flex min-h-14 shrink-0 grow items-center justify-center gap-2.5 px-3 py-1 text-muted-foreground text-sm"
    >
      <span
        data-slot="pull-to-refresh-disc"
        className={cn(
          "relative grid size-9 shrink-0 place-items-center rounded-full border border-border bg-card text-primary shadow-sm in-data-[variant=text]:size-6 in-data-[variant=text]:border-0 in-data-[variant=text]:bg-transparent in-data-[variant=text]:shadow-none",
          state === "error" && "text-destructive",
        )}
      >
        {state === "error" ? (
          <TriangleAlertIcon data-slot="pull-to-refresh-icon" className="size-4" />
        ) : (
          <>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              data-slot="pull-to-refresh-ring"
              className={cn(
                "absolute inset-0 m-auto size-6",
                busy && "animate-spin motion-reduce:animate-none",
              )}
            >
              <circle
                cx={12}
                cy={12}
                r={10}
                className="opacity-15"
                data-slot="pull-to-refresh-track"
              />
              <circle
                cx={12}
                cy={12}
                r={10}
                pathLength={100}
                strokeDasharray={100}
                transform="rotate(-90 12 12)"
                style={{
                  strokeDashoffset: busy
                    ? 70
                    : "calc(100 - 100 * var(--glowyx-pull-to-refresh-share, 0))",
                }}
              />
            </svg>
            {!busy && (
              <ArrowDownIcon
                data-slot="pull-to-refresh-icon"
                className={cn(
                  "size-3 transition-[rotate] duration-150 motion-reduce:transition-none",
                  state === "ready" && "rotate-180",
                )}
              />
            )}
          </>
        )}
      </span>
      {words && (
        <span data-slot="pull-to-refresh-words" className="wrap-break-word min-w-0">
          {words}
        </span>
      )}
    </div>
  );
}

function warnOfNoButton() {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  console.warn(
    'PullToRefresh: with button="none" nobody can refresh without a finger. Put a PullToRefreshButton in it, for example in `header`.',
  );
}

/**
 * Round a feed, a list or a page: a finger that pulls it down at its top fetches what is new, and a
 * button does the same.
 */
export const PullToRefresh = forwardRef<HTMLElement, PullToRefreshProps>(function PullToRefresh(
  {
    onRefresh,
    refreshing = false,
    error,
    threshold = 64,
    target,
    button = "auto",
    header,
    variant = "disc",
    updatedAt,
    disabled = false,
    labels,
    children,
    ...props
  },
  ref,
) {
  const words = { ...defaultLabels, ...labels };
  const root = useRef<HTMLElement>(null);
  const merged = useMergedRefs<HTMLElement>(ref, root);
  const gap = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const { announce, region } = useAnnounce();
  const reduced = useReducedMotion();

  const { run, cancel, reset, pending, error: thrown } = useAsyncAction(onRefresh);
  useEffect(() => () => cancel(), [cancel]);
  // What went wrong here before is no fault of a refresh from elsewhere.
  useEffect(() => {
    if (refreshing) reset();
  }, [refreshing, reset]);
  // So that it can be seen, also when the answer is there at once.
  const busy = useSteadyPending(pending || refreshing, { delay: 0, minimum: 400 });

  const [phase, setPhase] = useState<"rest" | "pulling" | "ready">("rest");
  const [failure, setFailure] = useState<{ error: unknown } | null>(null);
  const [wasBusy, setWasBusy] = useState(busy);
  if (wasBusy !== busy) {
    setWasBusy(busy);
    const problem = thrown ?? error;
    setFailure(!busy && problem ? { error: problem } : null);
  }
  const failed = failure
    ? typeof words.failed === "function"
      ? words.failed(failure.error)
      : words.failed
    : "";
  useEffect(() => {
    if (!failure) return;
    const timer = setTimeout(() => setFailure(null), NOTICE);
    return () => clearTimeout(timer);
  }, [failure]);

  const state: State = busy ? "refreshing" : phase !== "rest" ? phase : failure ? "error" : "rest";
  // What was drawn last stays until the gap has closed.
  const [drawn, setDrawn] = useState<State>(state);
  if (state !== "rest" && state !== drawn) setDrawn(state);
  const isOpen = state === "refreshing" || state === "error";

  const [ownTime, setOwnTime] = useState<number>();
  const said = useRef(busy);
  const tell = useStableCallback(() => {
    if (!busy && !failed) setOwnTime(Date.now());
    announce(busy ? words.refreshing : failed || words.done);
  });
  useEffect(() => {
    if (said.current === busy) return;
    said.current = busy;
    tell();
  }, [busy, tell]);

  const findBox = useCallback(
    () => (target ? target.current : root.current && findScroller(root.current, "y")),
    [target],
  );

  // Before the next effect, which reads how high the gap is.
  useIsomorphicLayoutEffect(() => {
    const scroller = findBox();
    if (!busy || !gap.current || !content.current) return;
    const box = scroller ?? pageOf(content.current);
    const letGo = holdPlace(content.current, gap.current, box as HTMLElement, !scroller);
    return () => void setTimeout(letGo, HOLD);
  }, [busy, findBox]);

  // While a finger pulls, the height is the finger's. Then it goes to what the state asks for.
  const height = useRef<number | null>(null);
  const moving = useRef<Animation | undefined>(undefined);
  useIsomorphicLayoutEffect(() => {
    const element = gap.current;
    if (!element || phase !== "rest") return;
    const from = moving.current?.playState === "running" ? element.offsetHeight : height.current;
    moving.current?.cancel();
    element.style.height = "";
    const to = element.offsetHeight;
    height.current = to;
    const end = () => {
      if (!isOpen) setDrawn("rest");
    };
    // Out of sight there is nothing to see, and each step would have to be put right.
    const seen = ((findBox() ?? pageOf(element)) as Element).scrollTop <= NEAR_TOP;
    if (from === null || from === to || reduced || !seen || !element.animate) {
      end();
      return;
    }
    const animation = element.animate([{ height: `${from}px` }, { height: `${to}px` }], {
      duration: 200,
      easing: "ease-out",
    });
    animation.onfinish = end;
    moving.current = animation;
  }, [phase, isOpen, reduced, findBox]);

  const refresh = useStableCallback(() => {
    if (!disabled && !busy) void run();
  });
  const canPull = useStableCallback(() => !busy);
  const far = useStableCallback((way: number) => ({
    down: follow(way, Math.max(FARTHEST, threshold * 1.5)),
    threshold,
  }));

  const attach = useCallback(
    (element: HTMLElement) => {
      if (disabled) return undefined;
      let box: HTMLElement | undefined;
      let giveBack = () => {};
      /** Which box scrolls may only show once there is enough in it, so it is asked again each time. */
      const look = () => {
        const next = (findBox() ?? pageOf(element)) as HTMLElement;
        if (next === box) return next;
        giveBack();
        box = next;
        giveBack = keepBrowserOff(next);
        return next;
      };
      look();

      let pull: { x: number; y: number; on: boolean; ready: boolean } | null = null;
      const end = (counts: boolean) => {
        const last = pull;
        pull = null;
        if (!last?.on) return;
        setPhase("rest");
        if (counts && last.ready) refresh();
      };
      const start = (event: TouchEvent) => {
        end(false);
        const [finger, second] = event.touches;
        if (!finger || second || !canPull()) return;
        // A scroll that arrives at the top later doesn't turn into a pull.
        if (look().scrollTop >= 1 || isScrolledInside(event.target as Element, element)) return;
        pull = { x: finger.clientX, y: finger.clientY, on: false, ready: false };
      };
      const move = (event: TouchEvent) => {
        const [finger, second] = event.touches;
        if (!pull || !finger) return;
        const x = finger.clientX - pull.x;
        const y = finger.clientY - pull.y;
        // The browser scrolls by now, or something further in follows this finger.
        const taken = !event.cancelable || event.defaultPrevented;
        if (second || taken) {
          end(false);
          return;
        }
        if (!pull.on) {
          if (Math.hypot(x, y) < 4) return;
          const inside = (event.target as Element).closest?.("[data-dragging]");
          if (y <= Math.abs(x) || (inside && element.contains(inside))) {
            pull = null;
            return;
          }
          // From here, or the content would jump by what the browser has kept back.
          pull = { x: finger.clientX, y: finger.clientY, on: true, ready: false };
          moving.current?.cancel();
          setFailure(null);
          setPhase("pulling");
        }
        event.preventDefault();
        const { down, threshold } = far(finger.clientY - pull.y);
        const ready = down >= threshold;
        if (ready !== pull.ready) setPhase(ready ? "ready" : "pulling");
        pull.ready = ready;
        height.current = down;
        // Past React, which has nothing else to draw while the finger moves.
        gap.current?.style.setProperty("height", `${down}px`);
        gap.current?.style.setProperty(
          "--glowyx-pull-to-refresh-share",
          String(Math.min(1, down / threshold)),
        );
      };
      const up = () => end(true);
      const stop = () => end(false);
      element.addEventListener("touchstart", start, { passive: true });
      element.addEventListener("touchmove", move, { passive: false });
      element.addEventListener("touchend", up);
      element.addEventListener("touchcancel", stop);
      return () => {
        end(false);
        giveBack();
        element.removeEventListener("touchstart", start);
        element.removeEventListener("touchmove", move);
        element.removeEventListener("touchend", up);
        element.removeEventListener("touchcancel", stop);
      };
    },
    [disabled, findBox, canPull, refresh, far],
  );
  useAttach(root, attach);

  const buttons = useRef(0);
  const register = useCallback(() => {
    buttons.current += 1;
    return () => {
      buttons.current -= 1;
    };
  }, []);
  useEffect(() => {
    if (button === "none" && buttons.current === 0) warnOfNoButton();
  }, [button]);

  const label = words.button;
  const pull = useMemo(
    () => ({ refresh, busy, disabled, label, register }),
    [refresh, busy, disabled, label, register],
  );

  const time = updatedAt ?? ownTime;
  const lines = {
    pulling: time === undefined ? words.pull : words.updated(new Date(time)),
    ready: words.release,
    refreshing: words.refreshing,
    error: failed,
  };
  const shown = state === "rest" ? drawn : state;
  return (
    <PullContext.Provider value={pull}>
      {usePart(
        "div",
        "pull-to-refresh",
        "relative min-w-0",
        {
          ...props,
          children: (
            <>
              {(header || button !== "none") && (
                <div data-slot="pull-to-refresh-header" className="relative flex items-center">
                  {header && (
                    <div data-slot="pull-to-refresh-heading" className="min-w-0 flex-1">
                      {header}
                    </div>
                  )}
                  {button !== "none" && (
                    <PullToRefreshButton
                      className={cn(
                        "ms-auto",
                        button === "auto" && "not-any-pointer-fine:not-focus:sr-only",
                      )}
                    />
                  )}
                </div>
              )}
              <div
                ref={gap}
                aria-hidden="true"
                data-slot="pull-to-refresh-gap"
                data-open={isOpen ? "" : undefined}
                className="flex h-0 flex-col justify-end overflow-hidden data-open:h-auto"
              >
                {shown !== "rest" && (
                  <Sign
                    state={shown}
                    words={variant === "text" || shown === "error" ? lines[shown] : null}
                  />
                )}
              </div>
              <div
                ref={content}
                data-slot="pull-to-refresh-content"
                aria-busy={busy || undefined}
                // A Drawer that is pulled shut leaves this way to the content.
                data-base-ui-swipe-ignore={disabled ? undefined : "y"}
              >
                {children}
              </div>
              {region}
            </>
          ),
        },
        merged,
        { "data-state": state, "data-variant": variant },
      )}
    </PullContext.Provider>
  );
});
