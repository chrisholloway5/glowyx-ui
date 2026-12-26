"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef } from "react";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useToday } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type DateParts, formatDate, formatDateRange } from "../../lib/date-format.js";
import { directionOf } from "../../lib/date-segments.js";
import { isPlainDate, orderDateRange, type PlainDate } from "../../lib/date-utils.js";
import { type InstantLike, type TimeZoneId, toWallTime } from "../../lib/time-zone.js";
import { type Tone, toneSurfaces } from "../../lib/tone-styles.js";

/** What a DateTile can write. */
export type DateTilePart = "month" | "day" | "weekday" | "year";

export interface DateTileOwnProps {
  /**
   * The day: `"2026-12-24"`, or a moment together with `timeZone`. Null and undefined draw an empty tile.
   */
  value: PlainDate | InstantLike | null | undefined;
  /** The last day, for what goes on for several: 24–26. */
  end?: PlainDate | InstantLike | null | undefined;
  /** Whose day a moment is on. A moment without it draws nothing: it would be another day elsewhere. */
  timeZone?: TimeZoneId | undefined;
  /**
   * What is written, in the tile's own order. Without the month the weekday stands on top. Default
   * `["month", "day"]`.
   */
  show?: readonly DateTilePart[] | undefined;
  /**
   * With `"year"` in `show`: `"auto"` leaves this year out, and keeps its line free so that all tiles
   * of a list are as high. Default `"always"`.
   */
  year?: "always" | "auto" | undefined;
  /** A head over a card's surface, one tint, or filled. Default `"split"`. */
  variant?: "split" | "soft" | "solid" | undefined;
  /** What it is about, which sets the colour. `"default"` is neutral. Default `"brand"`. */
  tone?: Tone | undefined;
  /** At least 44, 56 or 80px wide. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** For what is over: grey, whatever the tone. Default `false`. */
  muted?: boolean | undefined;
  /** Screen readers pass over it, because the words beside it say the date. Default `false`. */
  decorative?: boolean | undefined;
  /** What an empty tile says. Default `"TBA"`. */
  emptyLabel?: string | undefined;
  /** Default: that of DateSettingsProvider, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The time on the server, for `year="auto"` in its HTML. */
  now?: InstantLike | undefined;
}

export type DateTileProps = DateTileOwnProps & Omit<PartProps<"span">, "children">;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const said = new Set<string>();

function warn(message: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  if (said.has(message)) return;
  said.add(message);
  console.warn(`Glowyx UI: ${message}`);
}

/** The day, `null` for none, and `undefined` for what is no day. */
function dayOf(value: DateTileOwnProps["value"], zone: TimeZoneId | undefined) {
  if (value === null || value === undefined) return null;
  if (isPlainDate(value)) return value;
  try {
    if (/^\d{4}-\d\d-\d\d$/.test(String(value))) throw new Error(`${String(value)} is no day`);
    if (!zone)
      throw new Error(`${String(value)} is on another day elsewhere, so it needs a timeZone`);
    return toWallTime(value, zone).slice(0, 10);
  } catch (error) {
    warn(`DateTile draws nothing: ${(error as Error).message}.`);
    return undefined;
  }
}

const sizes = {
  sm: {
    tile: "min-w-(--glowyx-date-tile-width,--spacing(11))",
    wide: "min-w-17",
    line: "text-[0.6875rem]/4",
    day: "leading-6",
  },
  md: {
    tile: "min-w-(--glowyx-date-tile-width,--spacing(14))",
    wide: "min-w-21",
    line: "text-xs/4",
    day: "leading-8",
  },
  lg: {
    tile: "min-w-(--glowyx-date-tile-width,--spacing(20))",
    wide: "min-w-30",
    line: "text-sm/5",
    day: "leading-11",
  },
};
// The number of one day, and those of two in the same height.
const daySizes = {
  sm: ["text-lg", "text-xs"],
  md: ["text-2xl", "text-base"],
  lg: ["text-4xl", "text-xl"],
} as const;

// The edge that catches the light, which only a dark surface shows.
const edgeOfLight =
  "inset-shadow-[0_1px_0_color-mix(in_oklab,--theme(--color-foreground)_calc(16%_*_var(--glow-dark,0)),transparent)]";

/**
 * A day as a small tile, for lists of events and tickets. Screen readers get the whole date once.
 * `render` makes it a link.
 */
export const DateTile = forwardRef<HTMLElement, DateTileProps>(function DateTile(
  {
    value,
    end: ownEnd,
    timeZone,
    show = ["month", "day"],
    year = "always",
    variant = "split",
    tone = "brand",
    size = "md",
    muted = false,
    decorative = false,
    emptyLabel = "TBA",
    locale: ownLocale,
    now: ownNow,
    ...props
  },
  ref,
) {
  const {
    locale,
    now,
    timeZone: readersZone,
  } = useDateSettings({
    locale: ownLocale,
    now: ownNow,
    timeZone,
  });
  const today = useToday({ timeZone: readersZone, now });
  const first = dayOf(value, timeZone);
  const last = first && dayOf(ownEnd, timeZone);
  const { start, end } = orderDateRange({ start: first ?? null, end: last || first || null });
  const isRange = start !== end;
  const isAcross = isRange && start?.slice(0, 7) !== end?.slice(0, 7);
  const look = sizes[size];

  /** One word for the day, or one for each end where they differ. */
  const write = (parts: DateParts) => {
    if (!start || !end) return "";
    const [from, to] = [start, end].map((day) => formatDate(day, { locale, parts }));
    return from === to ? from : `${from} – ${to}`;
  };
  const number = () => {
    const [from, to] = [start, end].map((day) => {
      const text = day ? formatDate(day, { locale, parts: { day: "numeric" } }) : "";
      // Czech and Danish write "24." and Japanese "24日". The dot belongs into a sentence, the sign stays.
      return /(\p{Nd}+)\s*(\p{L}*)/u.exec(text) ?? ["", text, ""];
    });
    const dash = isAcross ? " – " : "–";
    return (
      <>
        {isRange ? `${from?.[1]}${dash}${to?.[1]}` : from?.[1]}
        {from?.[2] && (
          <span data-slot="date-tile-sign" className="text-[0.5em]/none">
            {to?.[2]}
          </span>
        )}
      </>
    );
  };
  const isThisYear =
    today === null ||
    (start?.slice(0, 4) === end?.slice(0, 4) && start?.slice(0, 4) === today.slice(0, 4));
  const has = (part: DateTilePart) => show.includes(part);
  const month = has("month") && write({ month: "short" });
  const weekday = has("weekday") && write({ weekday: "short" });
  const head = month || weekday;
  const color = muted ? "text-muted-foreground" : "";
  const quiet = variant === "solid" && !muted ? "" : "text-muted-foreground";

  const words = start && end && (
    <>
      {!decorative && (
        <span data-slot="date-tile-label" className="sr-only" suppressHydrationWarning>
          {isRange ? (
            formatDateRange({ start, end }, { locale, dateStyle: "full" })
          ) : (
            <time dateTime={start} suppressHydrationWarning>
              {formatDate(start, { locale, dateStyle: "full" })}
            </time>
          )}
        </span>
      )}
      <span
        aria-hidden="true"
        dir={directionOf(locale)}
        data-slot="date-tile-face"
        className="flex flex-1 flex-col"
      >
        {head && (
          <span
            data-slot="date-tile-head"
            className={cn(
              "px-1.5 font-medium",
              look.line,
              variant === "split"
                ? [
                    toneSurfaces.soft[muted ? "default" : tone],
                    "border-0 border-b py-0.5",
                    edgeOfLight,
                  ]
                : "pt-[0.3125rem]",
              color,
            )}
            suppressHydrationWarning
          >
            {head}
          </span>
        )}
        <span
          data-slot="date-tile-body"
          className={cn(
            "flex flex-1 flex-col justify-center",
            isRange ? "px-0.5" : "px-1",
            head ? "pb-1" : "py-1",
          )}
        >
          {has("day") && (
            <span
              data-slot="date-tile-day"
              className={cn(
                "font-semibold tabular-nums tracking-tight",
                daySizes[size][isRange ? 1 : 0],
                look.day,
              )}
              suppressHydrationWarning
            >
              {number()}
            </span>
          )}
          {month && weekday && (
            <span
              data-slot="date-tile-weekday"
              className={cn(look.line, quiet)}
              suppressHydrationWarning
            >
              {weekday}
            </span>
          )}
          {has("year") && (
            <span
              data-slot="date-tile-year"
              className={cn("tabular-nums", look.line, quiet)}
              suppressHydrationWarning
            >
              {/* A line that is free is as high as one with a year. */}
              {year === "auto" && isThisYear ? "\u00a0" : write({ year: "numeric" })}
            </span>
          )}
        </span>
      </span>
    </>
  );

  const surface = muted
    ? "border border-border bg-muted"
    : toneSurfaces[variant === "solid" ? "solid" : "soft"][tone];
  const tile = usePart(
    "span",
    "date-tile",
    cn(
      "relative inline-flex w-max shrink-0 flex-col self-start overflow-hidden whitespace-nowrap rounded-(--glowyx-date-tile-radius,--theme(--radius-lg)) text-center",
      isAcross ? look.wide : look.tile,
      start
        ? [
            variant === "split"
              ? "border border-border bg-card text-card-foreground shadow-xs"
              : surface,
            color,
          ]
        : [
            "items-center justify-center border border-input border-dashed text-muted-foreground",
            look.line,
            // As high as a month and a day.
            {
              sm: "min-h-[3.1875rem]",
              md: "min-h-[3.6875rem]",
              lg: "min-h-[4.6875rem]",
            }[size],
          ],
      "[&:is(a,button)]:cursor-(--glowyx-cursor-action,pointer) [&:is(a,button)]:no-underline [&:is(a,button)]:transition-shadow [&:is(a,button)]:duration-150 [&:is(a,button)]:hover:shadow-md motion-reduce:transition-none",
      "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    ),
    {
      ...props,
      children: words || (
        <span data-slot="date-tile-empty" className="px-1.5 font-medium">
          {emptyLabel}
        </span>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      "data-variant": variant,
      "data-size": size,
      "data-tone": tone,
      ...(muted && { "data-muted": "" }),
      ...(!start && { "data-empty": "" }),
      ...(decorative && { "aria-hidden": true }),
    },
  );
  return first === undefined ? null : tile;
});
