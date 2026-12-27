"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef, type ReactNode } from "react";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useToday } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type FormatDateOptions, formatDate } from "../../lib/date-format.js";
import { directionOf } from "../../lib/date-segments.js";
import { daysBetween, isPlainDate, type PlainDate } from "../../lib/date-utils.js";
import { dayLabel } from "../../lib/relative-format.js";
import type { InstantLike, TimeZoneId } from "../../lib/time-zone.js";

export interface DayHeadingLabels {
  /** What a screen reader says for a day with a name. Default "Today, Thursday 24 December 2026". */
  named: (day: string, date: string) => string;
  /** What stands there without a date. Default "No date". */
  noDate: string;
}

const english: DayHeadingLabels = {
  named: (day, date) => `${day}, ${date}`,
  noDate: "No date",
};

export interface DayHeadingOwnProps {
  /** The day, such as `"2026-12-24"`: the `date` of a group from `groupByDay`. `null` is its group without a time. */
  date: PlainDate | null;
  /** 1 to 6, one below the heading of the list. `null` for plain text. Default `3`. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | null | undefined;
  /** At the start, between two lines as in a chat, or a small label in the middle. Default `"plain"`. */
  variant?: "plain" | "line" | "pill" | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Keeps it at the top of what scrolls, until the next one comes. Default `false`. */
  sticky?: boolean | undefined;
  /**
   * How a day further away than six days is written. `"full"` has the weekday. The year is there only
   * when it isn't this one. Default `"long"`: 24 December.
   */
  dateStyle?: FormatDateOptions["dateStyle"] | undefined;
  /** Default: that of DateSettingsProvider, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Where it is today. Default: that of DateSettingsProvider, else the visitor's. */
  timeZone?: TimeZoneId | undefined;
  /** The time on the server. Without it the server's HTML has the date, and Today follows in the browser. */
  now?: InstantLike | undefined;
  /** Your own words. Today and Yesterday come from the language. */
  labels?: { [Name in keyof DayHeadingLabels]?: DayHeadingLabels[Name] | undefined } | undefined;
  /** What stands at the end, such as a sum or a count. */
  children?: ReactNode | undefined;
}

export type DayHeadingProps = DayHeadingOwnProps & PartProps<"div">;

const top = "top-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))]";

const line = (
  <span
    aria-hidden="true"
    data-slot="day-heading-line"
    className="min-w-4 flex-1 self-center border-border border-t"
  />
);

/** The day over a chat, a feed or a list: Today, Yesterday, a weekday or the date. It changes at midnight. */
export const DayHeading = forwardRef<HTMLElement, DayHeadingProps>(function DayHeading(
  {
    date: ownDate,
    headingLevel = 3,
    variant = "plain",
    size = "md",
    sticky = false,
    dateStyle = "long",
    locale: ownLocale,
    timeZone,
    now,
    labels,
    children,
    ...props
  },
  ref,
) {
  const settings = useDateSettings({ locale: ownLocale, timeZone, now });
  const { locale } = settings;
  const today = useToday({ timeZone: settings.timeZone, now: settings.now });
  const date = isPlainDate(ownDate) ? ownDate : null;

  let text = labels?.noDate ?? english.noDate;
  let full = text;
  if (date) {
    // Until today is known it is a day like any other, with its year.
    text = dayLabel(date, { today: today ?? "0001-01-01", locale, dateStyle });
    full = formatDate(date, { locale, dateStyle: "full" });
    // "Monday, Monday 21 December" would say it twice.
    if (today && Math.abs(daysBetween(today, date)) < 2) {
      full = (labels?.named ?? english.named)(text, full);
    }
  }

  const Heading = headingLevel ? (`h${headingLevel}` as const) : "span";
  const isPill = variant === "pill";
  const words = (
    <>
      <Heading
        data-slot="day-heading-text"
        // In an Arabic page an English "15 December" would turn into "December 15".
        dir={date ? directionOf(locale) : undefined}
        className={cn("wrap-break-word relative m-0", size === "sm" ? "text-xs" : "text-sm")}
        suppressHydrationWarning
      >
        {text === full ? (
          text
        ) : (
          <>
            <span aria-hidden="true" data-slot="day-heading-day" suppressHydrationWarning>
              {text}
            </span>
            {/* Not selected, or both would be copied. */}
            <span
              data-slot="day-heading-label"
              className="sr-only select-none"
              suppressHydrationWarning
            >
              {full}
            </span>
          </>
        )}
      </Heading>
      {variant === "line" && line}
      {children != null && (
        <span
          data-slot="day-heading-end"
          className={cn(
            // Where both don't fit side by side, both break, and between words only.
            "wrap-break-word font-normal tabular-nums",
            size === "sm" ? "text-xs" : "text-sm",
            variant === "plain" && "ms-auto text-end",
          )}
        >
          {children}
        </span>
      )}
    </>
  );
  return usePart(
    "div",
    "day-heading",
    cn(
      "flex w-full min-w-0 items-baseline gap-x-3 font-medium text-muted-foreground",
      variant === "line" && "text-center",
      isPill && "justify-center",
      sticky && [
        "sticky z-10",
        top,
        // What takes the focus on the way up stops below the heading and not under it.
        "[&~:is(a,button,input,select,textarea,[tabindex])]:scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))_+_3rem)]",
        "[&~*_:is(a,button,input,select,textarea,[tabindex])]:scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))_+_3rem)]",
        // What passes under it must not show between the words. On another surface pass its colour.
        isPill
          ? "pointer-events-none py-2 [&_:is(a,button)]:pointer-events-auto"
          : "bg-background py-2",
        variant === "plain" && "border-border border-b",
      ],
    ),
    {
      ...props,
      children: isPill ? (
        <span
          data-slot="day-heading-pill"
          className="inline-flex min-w-0 max-w-full items-baseline gap-x-2 rounded-(--glowyx-day-heading-radius,min(calc(var(--radius)*4),0.875rem)) border border-border bg-popover px-3 py-1 text-center shadow-xs"
        >
          {words}
        </span>
      ) : (
        <>
          {variant === "line" && line}
          {words}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-variant": variant, "data-size": size, ...(sticky && { "data-sticky": "" }) },
  );
});
