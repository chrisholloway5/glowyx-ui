"use client";

import { forwardRef } from "react";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { dateFieldOrder, formatTimeOfDay } from "../../lib/date-format.js";
import type { DateSegmentProblem } from "../../lib/date-segments.js";
import { type PlainDate, type PlainTime, parseTime } from "../../lib/date-utils.js";
import type { TimeZoneId } from "../../lib/time-zone.js";
import {
  DatePartsFrame,
  type DatePartsLabels,
  type DatePartsOwnProps,
  type DatePartsProps,
  incompleteText,
} from "./date-field-parts.js";

/** Why a time can't be used. "step" is one between two steps, with `strictStep`. */
export type TimeFieldProblem = Exclude<DateSegmentProblem, "impossible"> | "step";

export interface TimeFieldLabels extends DatePartsLabels {
  /** Default "Enter 09:00 or later." The time is written already. */
  tooEarly: (min: string) => string;
  /** Default "Enter 17:00 or earlier." */
  tooLate: (max: string) => string;
  /** For limits with the night between them. Default "Enter a time from 22:00 to 06:00." */
  outside: (min: string, max: string) => string;
  /** Default "Enter a time in steps of 15 minutes." */
  step: (minutes: number) => string;
}

const english = {
  incomplete: incompleteText,
  tooEarly: (min) => `Enter ${min} or later.`,
  tooLate: (max) => `Enter ${max} or earlier.`,
  outside: (min, max) => `Enter a time from ${min} to ${max}.`,
  step: (minutes) => `Enter a time in steps of ${minutes} minutes.`,
} satisfies Partial<TimeFieldLabels>;

export interface TimeFieldOwnProps extends Omit<DatePartsOwnProps<"step">, "onInvalid"> {
  /** The value, when you keep it yourself: "14:30" or "14:30:05", on a clock to 24 whatever is shown. `null` is empty. */
  value?: PlainTime | null | undefined;
  /** What it starts with, and goes back to when the form resets. Default empty. */
  defaultValue?: PlainTime | null | undefined;
  /** The last part shown. Default `"minute"`. */
  granularity?: "hour" | "minute" | "second" | undefined;
  /** The first time allowed. After `max` it means the evening before: "22:00" to "06:00" is the night. */
  min?: PlainTime | null | undefined;
  /** The last time allowed. */
  max?: PlainTime | null | undefined;
  /** How many minutes the arrow keys add, to the next full step. Default 1. */
  minuteStep?: number | undefined;
  /** Refuses a time between two steps, which can otherwise be typed. Default `false`. */
  strictStep?: boolean | undefined;
  /** Names a time zone behind the time, such as "CET". */
  timeZone?: TimeZoneId | undefined;
  /** The day the time is on, since a zone has another name in summer. Default today. */
  date?: PlainDate | undefined;
  /** Called when the focus leaves the field, or Enter is pressed, and what stands there can't be used. */
  onInvalid?: ((reason: TimeFieldProblem) => void) | undefined;
  /** Your own words. Those you leave out are English, or a DateSettingsProvider's. */
  labels?: { [Name in keyof TimeFieldLabels]?: TimeFieldLabels[Name] | undefined } | undefined;
}

export type TimeFieldProps = Omit<DatePartsProps<"step">, keyof TimeFieldOwnProps> &
  TimeFieldOwnProps;

/**
 * A time of day typed part by part, on a clock to 12 or to 24. `aria-label`, every other prop and
 * `ref` go to the frame, which is a group. To focus the field from code, use `inputRef`.
 */
export const TimeField = forwardRef<HTMLDivElement, TimeFieldProps>(function TimeField(
  { granularity = "minute", minuteStep = 1, strictStep = false, labels, date, onInvalid, ...props },
  ref,
) {
  const { min, max } = props;
  const settings = useDateSettings({
    locale: props.locale,
    hourCycle: props.hourCycle,
    labels: { clear: labels?.clear, empty: labels?.empty },
  });
  const { locale, hourCycle } = settings;
  const say = <Name extends keyof typeof english>(name: Name) =>
    (labels?.[name] ?? english[name]) as TimeFieldLabels[Name];
  const write = (limit: PlainTime | null | undefined) =>
    limit ? formatTimeOfDay(limit, { locale, hourCycle, seconds: limit.length > 5 }) : "";

  return (
    <DatePartsFrame<"step">
      ref={ref}
      {...props}
      slot="time-field"
      tokens={dateFieldOrder(locale, granularity, { hourCycle, timeOnly: true })}
      labels={settings.labels}
      step={minuteStep}
      check={(value) =>
        strictStep && (parseTime(value)?.minutes ?? 0) % minuteStep !== 0 ? "step" : undefined
      }
      // A time that is whole is always possible.
      onInvalid={(problem) => onInvalid?.(problem as TimeFieldProblem)}
      explain={(problem, missing) => {
        if (problem === "incomplete") return say("incomplete")(missing);
        if (problem === "step") return say("step")(minuteStep);
        if (min && max && min > max) return say("outside")(write(min), write(max));
        return problem === "too-early" ? say("tooEarly")(write(min)) : say("tooLate")(write(max));
      }}
      zoneAt={(value) => (date ? `${date}T${value ?? "12:00"}` : null)}
    />
  );
});
