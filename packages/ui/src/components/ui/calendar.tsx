"use client";

import { forwardRef } from "react";
import { type DateLabels, useDateSettings } from "../../hooks/use-date-settings.js";
import { type FieldGroupList, useFieldGroup } from "../../hooks/use-field-group.js";
import { clampDate, type DateMatcher, matchesDate, type PlainDate } from "../../lib/date-utils.js";
import {
  CalendarControl,
  type CalendarDivProps,
  type CalendarSharedProps,
  useShownDay,
} from "./calendar-control.js";

export interface CalendarLabels extends DateLabels {
  /** Said of the other days once `maxSelected` are chosen. Default "At most 5 days". */
  full: (max: number) => string;
  /** What a form says of a day that can't be chosen any more. Default "This day isn't available. Choose another." */
  outOfRange: string;
}

const english = {
  full: (max) => `At most ${max} ${max === 1 ? "day" : "days"}`,
  outOfRange: "This day isn't available. Choose another.",
} satisfies Partial<CalendarLabels>;

interface CalendarBaseProps extends Omit<CalendarSharedProps, "labels"> {
  /** Days that can't be chosen: a function, or a list of days and ranges. */
  isDateDisabled?: DateMatcher | undefined;
  /** The name the day is submitted under, or each of several. */
  name?: string | undefined;
  /** Your own words. Those you leave out are English, or a DateSettingsProvider's. */
  labels?: { [Name in keyof CalendarLabels]?: CalendarLabels[Name] | undefined } | undefined;
}

export interface CalendarSingleProps extends CalendarBaseProps {
  /** Several days can be chosen, and the value is a list. Default `false`. */
  multiple?: false | undefined;
  /** The chosen day, such as "2026-12-24", when you keep it yourself. `null` is none. */
  value?: PlainDate | null | undefined;
  /** The day chosen at the start, and after a reset of the form. Default none. */
  defaultValue?: PlainDate | null | undefined;
  /** Runs with the day that was pressed, and with `null` when it was the chosen one. */
  onValueChange?: ((value: PlainDate | null) => void) | undefined;
  /** With `multiple`: how many days can be chosen at most. */
  maxSelected?: never | undefined;
}

export interface CalendarMultipleProps extends CalendarBaseProps {
  /** Several days can be chosen, and the value is a list. Default `false`. */
  multiple: true;
  /** The chosen days, when you keep them yourself. */
  value?: readonly PlainDate[] | undefined;
  /** The days chosen at the start, and after a reset of the form. Default none. */
  defaultValue?: readonly PlainDate[] | undefined;
  /** Runs with all chosen days, in order of date. */
  onValueChange?: ((value: PlainDate[]) => void) | undefined;
  /** How many days can be chosen at most. */
  maxSelected?: number | undefined;
}

export type CalendarOwnProps = CalendarSingleProps | CalendarMultipleProps;

export type CalendarProps = CalendarOwnProps &
  Omit<CalendarDivProps, keyof CalendarSingleProps | keyof CalendarMultipleProps>;

/** In order of date, each day once. */
const daysOf = (value: PlainDate | readonly PlainDate[] | null): PlainDate[] =>
  typeof value === "string" ? (value ? [value] : []) : [...new Set(value ?? [])].sort();

/**
 * A month to pick a day from, or several days. Name it with an `aria-label`, or put it in a Field.
 * Every other prop goes to the frame.
 */
export const Calendar = forwardRef<HTMLDivElement, CalendarProps>(function Calendar(
  {
    multiple = false,
    value: ownValue,
    defaultValue = null,
    onValueChange,
    maxSelected = Number.POSITIVE_INFINITY,
    isDateDisabled,
    name,
    labels,
    getDayDescription,
    ...props
  },
  ref,
) {
  const { min, max, required, readOnly } = props;
  const settings = useDateSettings({ labels });
  // The words that only this calendar has come through as well, from a provider too.
  const words = { ...english, ...(settings.labels as DateLabels & Partial<CalendarLabels>) };
  const isUnavailable = (date: PlainDate) =>
    clampDate(date, min, max) !== date || matchesDate(date, isDateDisabled);

  const group = useFieldGroup({
    value: ownValue === undefined ? undefined : daysOf(ownValue),
    defaultValue: daysOf(defaultValue),
    // One name for all: that is what several values of one control have in a form.
    name: name as unknown as readonly string[] | undefined,
    required,
    disabled: props.disabled,
    readOnly,
    invalid: props.invalid,
    form: props.form,
    // Of several, days gone by can't be taken out again, so nothing could be put right.
    message: ([day]: FieldGroupList) =>
      !multiple && day && isUnavailable(day) ? words.outOfRange : undefined,
  });
  const chosen = group.value as readonly PlainDate[];
  const [shown, remember] = useShownDay(chosen);

  const isFull = multiple && chosen.length >= maxSelected;
  const isBeyond = (date: PlainDate) => isFull && !chosen.includes(date);

  const press = (date: PlainDate) => {
    const isChosen = chosen.includes(date);
    if (isChosen && required && !multiple) return;
    const others = multiple ? chosen.filter((day) => day !== date) : [];
    const next = isChosen ? others : daysOf([...others, date]);
    group.setValue(next);
    remember(next, date);
    (onValueChange as ((value: PlainDate | PlainDate[] | null) => void) | undefined)?.(
      multiple ? next : (next[0] ?? null),
    );
  };

  return (
    <CalendarControl
      ref={ref}
      {...props}
      slot="calendar"
      labels={labels}
      group={group}
      selected={shown}
      dayState={(date) => ({ selected: chosen.includes(date) })}
      onDayPress={press}
      isOut={(date) => matchesDate(date, isDateDisabled)}
      isBeyond={isBeyond}
      getDayDescription={(date) =>
        getDayDescription?.(date) ??
        (isBeyond(date) && !isUnavailable(date) ? words.full(maxSelected) : undefined)
      }
      grid={multiple ? { "aria-multiselectable": true } : undefined}
    />
  );
});
