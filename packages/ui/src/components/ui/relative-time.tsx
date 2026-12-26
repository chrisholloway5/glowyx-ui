"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef, type ReactNode, useCallback, useId } from "react";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useNow } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type FormatDateOptions, formatDate } from "../../lib/date-format.js";
import { isPlainDate, type PlainDate } from "../../lib/date-utils.js";
import { formatRelativeTime, nextRelativeChange } from "../../lib/relative-format.js";
import {
  epochOf,
  type InstantLike,
  type TimeZoneId,
  timeZoneLabel,
  toWallTime,
} from "../../lib/time-zone.js";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip.js";

export interface RelativeTimeOwnProps {
  /**
   * A moment (an ISO text with its zone, milliseconds or a Date) or a day such as `"2026-12-24"`, which
   * is never less than a day away. Null and undefined draw nothing.
   */
  value: InstantLike | PlainDate | null | undefined;
  /**
   * `"auto"` says it in words and writes the date from `threshold` on, `"always"` keeps the words, and
   * `"elapsed"` says how long and not when: 3d. Default `"auto"`.
   */
  format?: "auto" | "always" | "elapsed" | undefined;
  /**
   * 3 hours ago, 3 hr. ago or 3h ago. A screen reader reads the long one. Default `"long"`, and
   * `"narrow"` with `format="elapsed"`.
   */
  unitStyle?: "long" | "short" | "narrow" | undefined;
  /** `"auto"` says yesterday and tomorrow, `"always"` 1 day ago. Default `"auto"`. */
  numeric?: "auto" | "always" | undefined;
  /** From how many days away on it is the date, with `format="auto"`. Default `7`. */
  threshold?: number | undefined;
  /** How that date is written. Default `"medium"`: 24 Dec 2026. */
  dateStyle?: FormatDateOptions["dateStyle"] | undefined;
  /** `"muted"` for a time beside what matters more. Default `"default"`, the colour around it. */
  tone?: "default" | "muted" | undefined;
  /** Shows the full date and time on hover and focus, which makes it a tab stop. Default `false`. */
  tooltip?: boolean | undefined;
  /** Default: that of DateSettingsProvider, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Whose yesterday it is. Default: that of DateSettingsProvider, else the visitor's. */
  timeZone?: TimeZoneId | undefined;
  /**
   * The time on the server. With it the server's HTML says the words already. Without it that has the
   * date, and the words follow when the page is hydrated.
   */
  now?: InstantLike | undefined;
}

export type RelativeTimeProps = RelativeTimeOwnProps &
  Omit<PartProps<"time">, "children" | "dateTime">;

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

/** The day, or the moment in milliseconds. `null` for nothing, and for what is neither. */
function read(value: RelativeTimeOwnProps["value"]): PlainDate | number | null {
  if (value === null || value === undefined) return null;
  if (isPlainDate(value)) return value;
  try {
    const ms = epochOf(value);
    // Throws outside the years 1 to 9999, as with nanoseconds.
    toWallTime(ms, "UTC");
    return ms;
  } catch (error) {
    warn(`RelativeTime draws nothing: ${(error as Error).message}.`);
    return null;
  }
}

interface WordsProps
  extends Required<Pick<RelativeTimeOwnProps, "unitStyle" | "numeric" | "threshold">>,
    Pick<RelativeTimeOwnProps, "locale" | "now" | "dateStyle"> {
  value: PlainDate | number;
  timeZone: TimeZoneId;
  elapsed: boolean;
  /** For what is read, when that names the element. */
  id: string | undefined;
}

/** Only the text, so that a change of it draws nothing else again. */
function Words({ value, now, elapsed, id, ...options }: WordsProps): ReactNode {
  const { locale, timeZone, threshold, unitStyle, dateStyle } = options;
  const every = useCallback(
    // eslint-disable-next-line -- the compiler may leave this one as it is
    (time: number) => nextRelativeChange(value, time, { timeZone, threshold }),
    // eslint-disable-next-line -- the compiler may leave this one as it is
    [value, timeZone, threshold],
  );
  const time = useNow({ every, now });
  const plain = (text: string) =>
    id ? (
      <span id={id} data-slot="relative-time-value" suppressHydrationWarning>
        {text}
      </span>
    ) : (
      text
    );
  if (time === null) {
    const day = typeof value === "string" ? value : toWallTime(value, timeZone).slice(0, 10);
    return plain(formatDate(day, { locale, dateStyle }));
  }
  const seen = formatRelativeTime(value, { ...options, elapsed, now: time });
  if (unitStyle === "long" && !elapsed) return plain(seen);
  const read = formatRelativeTime(value, { ...options, unitStyle: "long", now: time });
  if (read === seen) return plain(seen);
  return (
    <>
      <span data-slot="relative-time-value" aria-hidden="true" suppressHydrationWarning>
        {seen}
      </span>
      {/* Not selected, or both would be copied. */}
      <span
        id={id}
        data-slot="relative-time-label"
        className="sr-only select-none"
        suppressHydrationWarning
      >
        {read}
      </span>
    </>
  );
}

/** How long ago or how soon something is, in the reader's language. It keeps itself up to date. */
export const RelativeTime = forwardRef<HTMLTimeElement, RelativeTimeProps>(function RelativeTime(
  { value, ...props },
  ref,
) {
  const known = read(value);
  return known === null ? null : <Time ref={ref} {...props} value={known} />;
});

const Time = forwardRef<HTMLTimeElement, RelativeTimeProps & { value: PlainDate | number }>(
  function Time(
    {
      value,
      format = "auto",
      unitStyle = format === "elapsed" ? "narrow" : "long",
      numeric = "auto",
      threshold = 7,
      dateStyle,
      tone = "default",
      tooltip = false,
      locale: ownLocale,
      timeZone: ownZone,
      now: ownNow,
      ...props
    },
    ref,
  ) {
    const settings = useDateSettings({ locale: ownLocale, timeZone: ownZone, now: ownNow });
    const { locale, timeZone, hourCycle, now } = settings;
    const id = useId();

    let full: string | undefined;
    if (tooltip) {
      full =
        typeof value === "string"
          ? formatDate(value, { locale, dateStyle: "full" })
          : `${formatDate(toWallTime(value, timeZone), {
              locale,
              dateStyle: "full",
              timeStyle: "short",
              hourCycle,
            })} ${timeZoneLabel(value, timeZone, locale, "short")}`;
    }

    const words = (
      <Words
        // A time that rests has a clock that rests too. Another value starts with a new one.
        key={value}
        id={tooltip ? id : undefined}
        value={value}
        now={now}
        elapsed={format === "elapsed"}
        threshold={format === "auto" ? threshold : Number.POSITIVE_INFINITY}
        {...{ locale, timeZone, unitStyle, numeric, dateStyle }}
      />
    );
    const time = usePart(
      "time",
      "relative-time",
      cn(
        "tabular-nums",
        // For the hidden words, which would escape a box that scrolls.
        (unitStyle !== "long" || format === "elapsed") && "relative",
        tone === "muted" && "text-muted-foreground",
        tooltip && [
          // Firefox takes the padding off the line before the margin gives it back, so in a box that is as wide
          // as its words the last one went onto a second line. A percentage is nothing while a box looks for
          // its width: there the box takes the padding in, and everywhere else the end is as the start.
          "[--glowyx-relative-time-end:--spacing(-0.5)] supports-[-moz-appearance:none]:[--glowyx-relative-time-end:max(--spacing(-0.5),-100%)]",
          "-ms-0.5 me-(--glowyx-relative-time-end) cursor-default rounded-sm px-0.5 underline decoration-muted-foreground decoration-dotted underline-offset-4",
          "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
        ],
      ),
      { ...props, children: words },
      ref as ForwardedRef<HTMLElement>,
      {
        dateTime: typeof value === "string" ? value : new Date(value).toISOString(),
        // On its own from the text around: in a right-to-left line it would be "minutes ago 3".
        dir: "auto",
        suppressHydrationWarning: true,
        // What takes the focus needs a name, and a time has none from its text. The tooltip is for the
        // eyes: a screen reader gets the same from the description.
        ...(tooltip && {
          tabIndex: 0,
          "aria-labelledby": props["aria-label"] ? undefined : id,
          "aria-description": full,
        }),
      },
    );
    if (!tooltip) return time;
    return (
      <Tooltip>
        <TooltipTrigger data-slot="relative-time" render={time} />
        <TooltipContent>{full}</TooltipContent>
      </Tooltip>
    );
  },
);
