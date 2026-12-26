"use client";

import { cn } from "cn";
import { ArrowDownIcon, ArrowUpIcon, ClockIcon } from "lucide-react";
import { forwardRef, type ReactNode, useCallback, useMemo, useRef, useState } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useInView } from "../../hooks/use-in-view.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useNow } from "../../hooks/use-now.js";
import { usePageVisible } from "../../hooks/use-page-visible.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useThrottledCallback } from "../../hooks/use-throttled-callback.js";
import { epochOf, type InstantLike } from "../../lib/time-zone.js";
import { NumberText } from "./number-text.js";

type Value = number | string | null | undefined;

export interface LiveValueLabels {
  /** Read after a value that has just risen. Default `"up"`. */
  up: string;
  /** Read after one that has just fallen. Default `"down"`. */
  down: string;
  /** Read after one that is older than `staleAfter`. Default `"out of date"`. */
  stale: string;
  /** Read where there is no value. Default `"no value"`. */
  none: string;
}

export interface LiveValueOwnProps {
  /**
   * The value now. A number, also one in a string, is written in the reader's language, and any other
   * string as it is. Null, undefined and NaN show a dash.
   */
  value: Value;
  /** How the number is written, as options of Intl.NumberFormat. */
  format?: Intl.NumberFormatOptions | undefined;
  /** Default: the visitor's, once the page is awake, and en-US until then. */
  locale?: Intl.LocalesArgument | undefined;
  /** What the value is, for `announce`: `"Price"`. */
  label?: string | undefined;
  /** What shows that it has changed: a tint behind it, an arrow before it, or nothing. Default `"flash"`. */
  mark?: "flash" | "arrow" | "none" | undefined;
  /** Which way is good, and so green. With `"neither"` both look the same. Default `"up"`. */
  good?: "up" | "down" | "neither" | undefined;
  /** Milliseconds the mark stays after the last change, 350 at the least. Default `800`. */
  hold?: number | undefined;
  /** When the value was measured: an ISO text with its zone, milliseconds or a Date. */
  updatedAt?: InstantLike | null | undefined;
  /** Seconds after `updatedAt` from which on it counts as old, and is drawn paler with a clock. */
  staleAfter?: number | undefined;
  /** The time on the server, so that its HTML knows already whether the value is old. */
  now?: InstantLike | undefined;
  /**
   * What a screen reader is told by itself: nothing, each change, or the newest value every so many
   * seconds when it has changed. Default `"off"`.
   */
  announce?: "off" | "changes" | { every: number } | undefined;
  /** On which side it stands in the room that is kept for longer values. Default `"start"`. */
  align?: "start" | "end" | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /**
   * Above 0 when `value` is more than `before`, below 0 when it is less, 0 when nothing is to be marked.
   * Default: by number. Other strings are neither more nor less.
   */
  compare?: ((value: number | string, before: number | string) => number) | undefined;
  /** Words for screen readers. */
  labels?: Partial<LiveValueLabels> | undefined;
  /** Drawn in place of the written value, for a drawing of your own. */
  children?: ReactNode | undefined;
}

export type LiveValueProps = LiveValueOwnProps & Omit<PartProps<"span">, keyof LiveValueOwnProps>;

const defaultLabels: LiveValueLabels = {
  up: "up",
  down: "down",
  stale: "out of date",
  none: "no value",
};

const sizeClasses = { sm: "text-sm", md: "text-base", lg: "text-[1.75rem] leading-tight" };

/** A light that goes on and off more than three times a second can harm people. */
const SHORTEST = 350;
/** So many values are remembered for the room they took. */
const KEPT = 8;

// The tint is a shadow all round too, which takes no room and never makes a table scroll.
const flash = "bg-(--glowyx-live-value-tint) shadow-[0_0_0_0.2em_var(--glowyx-live-value-tint)]";
const tints = {
  good: "[--glowyx-live-value-tint:color-mix(in_oklab,--theme(--color-success)_calc(16%_+_12%_*_var(--glow-dark,0)),transparent)]",
  bad: "[--glowyx-live-value-tint:color-mix(in_oklab,--theme(--color-destructive)_calc(14%_+_16%_*_var(--glow-dark,0)),transparent)]",
  plain:
    "[--glowyx-live-value-tint:color-mix(in_oklab,--theme(--color-primary)_calc(14%_+_14%_*_var(--glow-dark,0)),transparent)]",
};
const inks = { good: "text-success", bad: "text-destructive", plain: "text-foreground" };

const isNumber = (value: Value): value is number | string =>
  value != null && String(value).trim() !== "" && !Number.isNaN(Number(value));
const isThere = (value: Value): value is number | string =>
  typeof value === "string" ? value.trim() !== "" : isNumber(value);

function byNumber(value: number | string, before: number | string): number {
  return isNumber(value) && isNumber(before) ? Number(value) - Number(before) : 0;
}

/**
 * A value that goes on changing: a price, the seats left, the people online. Marks for a moment that it
 * rose or fell, keeps its width, and can say when it is old.
 */
export const LiveValue = forwardRef<HTMLSpanElement, LiveValueProps>(function LiveValue(
  {
    value,
    format,
    locale: ownLocale,
    label,
    mark = "flash",
    good = "up",
    hold = 800,
    updatedAt,
    staleAfter,
    now,
    announce = "off",
    align = "start",
    size = "md",
    compare = byNumber,
    labels,
    children,
    ...props
  },
  forwardedRef,
) {
  const words = { ...defaultLabels, ...labels };
  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const isInView = useInView(root, { initial: true });
  const isPageVisible = usePageVisible();

  const locale = useFormatLocale(ownLocale);
  // As text, since options that are written in the render are new ones each time.
  const options = JSON.stringify(format ?? {});
  const formatter = useMemo(
    () => new Intl.NumberFormat(locale, JSON.parse(options)),
    [locale, options],
  );
  /** As NumberText writes it. */
  const written = (one: Value) => {
    if (!isThere(one)) return "";
    return isNumber(one) ? formatter.format(Number(one)).replace("-", "\u2212") : String(one);
  };

  const [changed, setChanged] = useState<{
    direction: "up" | "down" | undefined;
    /** When the mark goes. */
    until: number;
  } | null>(null);
  const [recent, setRecent] = useState<readonly Value[]>([value]);

  const oldAt =
    updatedAt == null || staleAfter === undefined ? null : epochOf(updatedAt) + staleAfter * 1000;
  const until = changed?.until ?? null;
  // Asked again only when the mark goes or the value gets old. All on the page share one timer.
  const every = useCallback(
    (time: number) =>
      Math.min(...[until, oldAt].map((at) => (at !== null && at > time ? at - time : 1e9))),
    [until, oldAt],
  );
  const time = useNow({ every, now });
  const isOld = time !== null && oldAt !== null && time >= oldAt && isThere(value);
  const isLit = changed !== null && time !== null && time < changed.until && mark !== "none";

  const { announce: say, region } = useAnnounce();
  // One a second at the most, or those that wait would push each other away for ever.
  const tell = useThrottledCallback(
    say,
    typeof announce === "object" ? Math.max(1, announce.every) * 1000 : 1000,
  );

  const before = useRef(value);
  const notice = useStableCallback(() => {
    const last = before.current;
    before.current = value;
    // 1.001 and 1.002 are both 1.00, and nobody would see what is marked.
    if (written(last) === written(value)) return;
    setRecent((all) => [...all, value].slice(-KEPT));
    if (!isThere(value) || !isThere(last)) {
      setChanged(null);
      return;
    }
    const more = compare(value, last);
    if (compare !== byNumber && more === 0) return;
    const direction = more > 0 ? "up" : more < 0 ? "down" : undefined;
    if (announce !== "off") {
      const seen = [label, written(value)].filter(Boolean).join(" ");
      tell(direction ? `${seen}, ${words[direction]}` : seen);
    }
    // Where nobody sees it, the newest is simply there.
    const isSeen = isInView && isPageVisible;
    setChanged(isSeen ? { direction, until: Date.now() + Math.max(SHORTEST, hold) } : null);
  });
  // Before it is painted, or the new value would stand there for a frame without its mark.
  useIsomorphicLayoutEffect(notice, [value, notice]);

  const direction = isLit ? changed.direction : undefined;
  const verdict = direction && good !== "neither" ? (direction === good ? "good" : "bad") : "plain";
  const Arrow = direction === "up" ? ArrowUpIcon : ArrowDownIcon;
  // The longest of the last ones holds the room, since all digits are as wide as each other.
  const longest = [...recent, value]
    .map(written)
    .reduce((one, other) => (other.length > one.length ? other : one));

  return usePart(
    "span",
    "live-value",
    cn(
      // Holds the hidden words, which would otherwise escape a scrolling container.
      "relative inline-flex items-baseline whitespace-nowrap font-medium tabular-nums transition-colors duration-300 motion-reduce:transition-none",
      sizeClasses[size],
      (isOld || !isThere(value)) && "text-muted-foreground",
    ),
    {
      ...props,
      children: (
        <>
          {/* Always there, so that nothing moves when something comes into it. */}
          {(mark === "arrow" || staleAfter !== undefined) && (
            <span
              data-slot="live-value-sign"
              aria-hidden="true"
              className="me-[0.2em] inline-flex size-[0.85em] shrink-0 self-center"
            >
              {isOld ? (
                <ClockIcon data-slot="live-value-clock" className="size-full" />
              ) : (
                mark === "arrow" &&
                direction && (
                  <Arrow data-slot="live-value-arrow" className={cn("size-full", inks[verdict])} />
                )
              )}
            </span>
          )}
          <span
            data-slot="live-value-figure"
            data-widest={children === undefined ? longest : undefined}
            className={cn(
              "inline-grid rounded-sm after:invisible after:content-[attr(data-widest)] *:[grid-area:1/1] after:[grid-area:1/1]",
              align === "end" && "justify-items-end",
              mark === "flash" &&
                "transition-[background-color,box-shadow] duration-500 motion-reduce:transition-none",
              isLit &&
                mark === "flash" &&
                cn(
                  flash,
                  tints[verdict],
                  "duration-150 forced-colors:outline forced-colors:outline-2",
                ),
            )}
          >
            {children ??
              (isThere(value) && !isNumber(value) ? (
                <span dir="auto">{value}</span>
              ) : (
                <NumberText
                  value={value}
                  format={format}
                  locale={ownLocale}
                  fallback={
                    <>
                      <span aria-hidden="true">{"\u2013"}</span>
                      <span data-slot="live-value-none" className="sr-only">
                        {words.none}
                      </span>
                    </>
                  }
                />
              ))}
          </span>
          {(direction || isOld) && (
            <>
              {" "}
              <span data-slot="live-value-words" className="sr-only select-none">
                {isOld ? words.stale : direction && words[direction]}
              </span>
            </>
          )}
          {announce !== "off" && region}
        </>
      ),
    },
    ref,
    {
      "data-size": size,
      "data-state": isLit ? (direction ?? "changed") : "still",
      "data-stale": isOld ? "" : undefined,
    },
  );
});
