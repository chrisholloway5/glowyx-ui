"use client";

import { forwardRef } from "react";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { type DateGranularity, dateFieldOrder, formatDate } from "../../lib/date-format.js";
import type { DateSegmentProblem } from "../../lib/date-segments.js";
import {
  type DateMatcher,
  matchesDate,
  type PlainDate,
  type PlainDateTime,
  type PlainMonth,
} from "../../lib/date-utils.js";
import type { TimeZoneId } from "../../lib/time-zone.js";
import {
  DatePartsFrame,
  type DatePartsLabels,
  type DatePartsOwnProps,
  type DatePartsProps,
  incompleteText,
} from "./date-field-parts.js";

/** Why a date can't be used. "impossible" is a 31 February, which becomes the 28th when the focus leaves. */
export type DateFieldProblem = DateSegmentProblem | "unavailable";

export interface DateFieldLabels extends DatePartsLabels {
  /** Default "This month doesn't have that many days." */
  impossible: string;
  /** Default "Enter 1 January 2026 or later." The date is written already. */
  tooEarly: (min: string) => string;
  /** Default "Enter 31 December 2026 or earlier." */
  tooLate: (max: string) => string;
  /** Default "This date isn't available." */
  unavailable: string;
}

const english = {
  incomplete: incompleteText,
  impossible: "This month doesn't have that many days.",
  tooEarly: (min) => `Enter ${min} or later.`,
  tooLate: (max) => `Enter ${max} or earlier.`,
  unavailable: "This date isn't available.",
} satisfies Partial<DateFieldLabels>;

export interface DateFieldOwnProps extends DatePartsOwnProps<"unavailable"> {
  /** The value, when you keep it yourself: "2026-12-24", or in the form `granularity` asks for. `null` is empty. */
  value?: PlainDate | PlainMonth | PlainDateTime | null | undefined;
  /** What it starts with, and goes back to when the form resets. Default empty. */
  defaultValue?: PlainDate | PlainMonth | PlainDateTime | null | undefined;
  /**
   * What the date ends with: "month" for "2026-12", "day", or "hour", "minute" and "second" for
   * "2026-12-24T14:30". Default `"day"`.
   */
  granularity?: DateGranularity | undefined;
  /** The first date allowed. An earlier one can be typed and is then wrong. */
  min?: string | null | undefined;
  /** The last date allowed. A day counts with all its hours. */
  max?: string | null | undefined;
  /** Days that can't be taken: a function, or a list of days and ranges. */
  isDateDisabled?: DateMatcher | undefined;
  /** How many minutes the arrow keys add. Others can still be typed. Default 1. */
  minuteStep?: number | undefined;
  /** Names a time zone behind the time, such as "CET". The value stays what the clock there shows. */
  timeZone?: TimeZoneId | undefined;
  /** Your own words. Those you leave out are English, or a DateSettingsProvider's. */
  labels?: { [Name in keyof DateFieldLabels]?: DateFieldLabels[Name] | undefined } | undefined;
}

export type DateFieldProps = Omit<DatePartsProps<"unavailable">, keyof DateFieldOwnProps> &
  DateFieldOwnProps;

/**
 * A date typed part by part, in the order the reader's language writes it. `aria-label`, every other
 * prop and `ref` go to the frame, which is a group. To focus the field from code, use `inputRef`.
 */
export const DateField = forwardRef<HTMLDivElement, DateFieldProps>(function DateField(
  { granularity = "day", isDateDisabled, minuteStep, labels, timeZone, ...props },
  ref,
) {
  const { min, max } = props;
  const settings = useDateSettings({
    locale: props.locale,
    hourCycle: props.hourCycle,
    labels: { clear: labels?.clear, empty: labels?.empty },
  });
  const { locale, hourCycle } = settings;
  const hasTime = granularity !== "day" && granularity !== "month";
  const say = <Name extends keyof typeof english>(name: Name) =>
    (labels?.[name] ?? english[name]) as DateFieldLabels[Name];
  const write = (limit: string | null | undefined) =>
    limit
      ? formatDate(granularity === "month" ? limit.slice(0, 7) : limit, {
          locale,
          hourCycle,
          dateStyle: "long",
          ...(hasTime && { timeStyle: "short" }),
        })
      : "";

  return (
    <DatePartsFrame<"unavailable">
      ref={ref}
      {...props}
      slot="date-field"
      tokens={dateFieldOrder(locale, granularity, { hourCycle })}
      labels={settings.labels}
      step={minuteStep}
      check={(value) =>
        matchesDate(value.slice(0, granularity === "month" ? 7 : 10), isDateDisabled)
          ? "unavailable"
          : undefined
      }
      explain={(problem, missing) => {
        switch (problem) {
          case "incomplete":
            return say("incomplete")(missing);
          case "too-early":
            return say("tooEarly")(write(min));
          case "too-late":
            return say("tooLate")(write(max));
          default:
            return say(problem);
        }
      }}
      timeZone={hasTime ? timeZone : undefined}
      zoneAt={(value) => value}
    />
  );
});
