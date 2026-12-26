"use client";

import { cn } from "cn";
import { forwardRef, type ReactNode, useEffect, useRef, useState } from "react";
import { useElapsed } from "../../hooks/use-elapsed.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useThrottledCallback } from "../../hooks/use-throttled-callback.js";
import { useTimeout } from "../../hooks/use-timeout.js";
import { formatElapsed } from "../../lib/format-usage.js";
import { cobalt, coral } from "../../lib/glow.js";
import { handFocusOn } from "../../lib/hand-focus-on.js";
import type { InstantLike } from "../../lib/time-zone.js";
import { ShimmerText } from "../effects/shimmer-text.js";
import { Button } from "./button.js";
import { DotsLoader } from "./dots-loader.js";
import { Spinner } from "./spinner.js";

type Variant = "shimmer" | "dots" | "pulse" | "spinner";
type Size = "sm" | "md";

/** For how long at least a label is shown, and how much time is between two that are read, in milliseconds. */
const SHOWN = 600;
const READ = 5000;

export interface ThinkingIndicatorOwnProps {
  /** What is being done right now: `"Searching the handbook"`. Change it as the work goes on. Default `"Thinking"`. */
  label?: string | undefined;
  /** A second line below it, such as the file that is being read. */
  detail?: ReactNode | undefined;
  /**
   * What moves: a light that runs through the words, three dots that swell in turn, an orb that
   * glows, or a turning ring. Default `"shimmer"`, which are the dots where no words are shown.
   */
  variant?: Variant | undefined;
  /** Text of 12 or 14px. Default `"md"`. */
  size?: Size | undefined;
  /** What stands before the words, in place of the dots, the orb or the ring. `null` leaves it out. */
  icon?: ReactNode | undefined;
  /** Whether the words are shown. Without them, as in a chat between people, they are only read aloud. Default `true`. */
  showLabel?: boolean | undefined;
  /** When it began. With it, the time that has passed stands behind the words. */
  startedAt?: InstantLike | null | undefined;
  /** How long it takes until the time is worth showing, in milliseconds. Default `5000`. */
  showElapsedAfter?: number | undefined;
  /** How long it waits before it shows, in milliseconds, so that a quick answer doesn't make it flash. Default `300`. */
  delay?: number | undefined;
  /** Adds a button to stop. It works for as long as a returned promise does. */
  onStop?: (() => unknown) | undefined;
  /** What that button says. Default `"Stop"`. */
  stopLabel?: string | undefined;
  /** How the time is written. Default: the reader's own language. */
  locale?: Intl.LocalesArgument | undefined;
}

export type ThinkingIndicatorProps = ThinkingIndicatorOwnProps & Omit<PartProps<"div">, "children">;

const styles = [
  "@keyframes glowyx-thinking-indicator-in{from{opacity:0}}",
  "@keyframes glowyx-thinking-indicator-out{to{opacity:0}}",
  "@keyframes glowyx-thinking-indicator-glow{0%,100%{opacity:.55;transform:scale(.8)}50%{opacity:1;transform:scale(1)}}",
].join("");

/** As high as a line of a Message, which takes its place: 22.4 and 24px. */
const sizes = {
  sm: { gap: "gap-1.5", line: "min-h-[1.4rem] text-xs/4", small: "text-[0.6875rem]/4" },
  md: { gap: "gap-2", line: "min-h-6 text-sm/5", small: "text-xs/4" },
} as const;

/** What moves before the words. */
function Mark({ variant, size }: { variant: Exclude<Variant, "shimmer">; size: Size }) {
  if (variant === "dots") return <DotsLoader decorative variant="scale" size={size} />;
  if (variant === "spinner") return <Spinner decorative size={size === "sm" ? "xs" : "sm"} />;
  return (
    <span
      data-slot="thinking-indicator-orb"
      className="mx-0.5 size-2.5 shrink-0 rounded-full motion-safe:[animation:glowyx-thinking-indicator-glow_1.8s_ease-in-out_infinite] forced-colors:bg-[CanvasText]"
      style={{
        backgroundImage: `radial-gradient(circle at 35% 30%, ${coral}, ${cobalt} 70%)`,
        boxShadow: `0 0 0.5rem color-mix(in oklab, ${cobalt} 60%, transparent)`,
      }}
    />
  );
}

/**
 * One quiet line that says what the assistant is doing, until the answer comes. It keeps its room from
 * the start, shows itself after `delay`, and tells a screen reader about a new label at most every five
 * seconds.
 */
export const ThinkingIndicator = forwardRef<HTMLElement, ThinkingIndicatorProps>(
  function ThinkingIndicator(
    {
      label = "Thinking",
      detail,
      variant = "shimmer",
      size = "md",
      icon,
      showLabel = true,
      startedAt,
      showElapsedAfter = 5000,
      delay = 300,
      onStop,
      stopLabel = "Stop",
      locale: ownLocale,
      ...props
    },
    forwardedRef,
  ) {
    const root = useRef<HTMLElement>(null);
    const ref = useMergedRefs<HTMLElement>(root, forwardedRef);
    const locale = useFormatLocale(ownLocale);
    const elapsed = useElapsed(startedAt);

    const [shown, setShown] = useState(!(delay > 0));
    useTimeout(() => setShown(true), shown ? null : delay);

    /** The words, and those before them, which fade out in the same place. */
    const [{ now, before, turn }, setWords] = useState({ now: label, before: "", turn: 0 });
    /** The turn that has been shown for long enough to give way to another. */
    const [settled, setSettled] = useState(-1);
    useEffect(() => {
      const timer = setTimeout(() => setSettled(turn), SHOWN);
      return () => clearTimeout(timer);
    }, [turn]);
    if (settled === turn && now !== label) {
      setWords({ now: label, before: now, turn: turn + 1 });
    }

    const [read, setRead] = useState("");
    const say = useThrottledCallback((text: string) => setRead(text), READ);
    useEffect(() => {
      if (shown) say(label);
    }, [say, shown, label]);

    // It goes when the answer comes, or after a press on Stop.
    useIsomorphicLayoutEffect(() => {
      const element = root.current;
      if (element) return () => handFocusOn(element);
    }, []);

    const [stopping, setStopping] = useState(false);
    const stop = () => {
      const answer = onStop?.();
      if (typeof (answer as PromiseLike<unknown> | undefined)?.then !== "function") return;
      setStopping(true);
      void Promise.resolve(answer).finally(() => setStopping(false));
    };

    const { gap, line, small } = sizes[size];
    const isLate = elapsed !== null && elapsed >= showElapsedAfter;
    const hasDetail = detail != null && detail !== false && detail !== "";
    // The light of `shimmer` is in the words themselves.
    const moves = variant === "shimmer" ? !showLabel && "dots" : variant;

    return usePart(
      "div",
      "thinking-indicator",
      "relative min-w-0 max-w-full text-muted-foreground",
      {
        ...props,
        children: (
          <>
            {/* In the page before there is something to say, and without the seconds. */}
            <span role="status" data-slot="thinking-indicator-status" className="sr-only">
              {read}
            </span>
            <span
              data-slot="thinking-indicator-room"
              className={cn(
                "flex min-w-0",
                gap,
                shown
                  ? "transition-opacity duration-150 motion-reduce:transition-none"
                  : "invisible opacity-0",
              )}
            >
              {(icon === undefined ? moves : icon !== null) && (
                <span
                  aria-hidden="true"
                  data-slot="thinking-indicator-mark"
                  className={cn("flex shrink-0 items-center self-start [&>svg]:size-4", line)}
                >
                  {icon ?? (moves && <Mark variant={moves} size={size} />)}
                </span>
              )}
              {(showLabel || isLate || onStop || hasDetail) && (
                <span data-slot="thinking-indicator-body" className="flex min-w-0 flex-col">
                  <span
                    data-slot="thinking-indicator-line"
                    className={cn("flex min-w-0 items-center", gap, line)}
                  >
                    {showLabel && (
                      <span
                        aria-hidden="true"
                        data-slot="thinking-indicator-label"
                        title={now}
                        className="relative min-w-0 overflow-hidden"
                      >
                        {before && settled !== turn && (
                          <span
                            data-slot="thinking-indicator-before"
                            className="absolute inset-0 truncate [animation:glowyx-thinking-indicator-out_200ms_ease-out_forwards] motion-reduce:hidden"
                          >
                            {before}
                          </span>
                        )}
                        <span
                          key={turn}
                          data-slot="thinking-indicator-words"
                          className={cn(
                            "block truncate",
                            before &&
                              "motion-safe:[animation:glowyx-thinking-indicator-in_200ms_ease-out]",
                          )}
                        >
                          {variant === "shimmer" ? (
                            // Its own room at the sides would break the line in Firefox.
                            <ShimmerText className="mx-0 p-0">{now}</ShimmerText>
                          ) : (
                            now
                          )}
                        </span>
                      </span>
                    )}
                    {isLate && (
                      <span
                        data-slot="thinking-indicator-time"
                        className={cn("shrink-0 tabular-nums", small)}
                      >
                        <span aria-hidden="true">{formatElapsed(elapsed, { locale })}</span>
                        <span data-slot="thinking-indicator-spoken" className="sr-only">
                          {formatElapsed(elapsed, { locale, long: true })}
                        </span>
                      </span>
                    )}
                    {onStop && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        loading={stopping}
                        onClick={stop}
                        data-slot="thinking-indicator-stop"
                        className="-my-px h-6 shrink-0 px-2 text-xs"
                      >
                        {stopLabel}
                      </Button>
                    )}
                  </span>
                  {hasDetail && (
                    <span
                      data-slot="thinking-indicator-detail"
                      title={typeof detail === "string" ? detail : undefined}
                      className={cn("block truncate", small)}
                    >
                      {detail}
                    </span>
                  )}
                </span>
              )}
            </span>
            {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
            <style {...{ href: "glowyx-thinking-indicator", precedence: "default" }}>
              {styles}
            </style>
          </>
        ),
      },
      ref,
      { "data-variant": variant, "data-size": size },
    );
  },
);
