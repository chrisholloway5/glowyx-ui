"use client";

import { cn } from "cn";
import { type KeyboardEvent, useRef } from "react";
import { type DateLabels, useDateSettings } from "../../hooks/use-date-settings.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { formatDate } from "../../lib/date-format.js";
import { type DateTimeRules, freeTimesOn, wallLimit } from "../../lib/date-time-picker-value.js";
import { clampDate, type PlainDate, type PlainTime } from "../../lib/date-utils.js";
import { Calendar } from "./calendar.js";
import { TimePicker, TimePickerColumns, TimePickerList } from "./time-picker.js";

/**
 * A day, and its times beside it: what Date Time Picker has in its panel, and what Event Tray asks for.
 * It has a file of its own so that a piece without a field and a zone to choose doesn't load those too.
 */

export interface TimesLabels {
  /** The name of the times. Default "Times on 24 December 2026", and "Times" while there is no day. */
  times: (date: string | null) => string;
  /** Stands in place of the times where the limits leave none. Default "No times available." */
  noTimes: string;
}

export const timesLabels: TimesLabels = {
  times: (date) => (date ? `Times on ${date}` : "Times"),
  noTimes: "No times available.",
};

// Beside each other the calendar says how high the times are, and they scroll in that room. Below it
// a list is one row that scrolls sideways, so that the popup fits a phone.
export const timesLayouts = {
  narrow: {
    box: "w-98",
    main: "@min-[23rem]:flex-row",
    side: "@min-[23rem]:relative @min-[23rem]:w-26 @min-[23rem]:flex-1 @min-[23rem]:border-s @min-[23rem]:border-t-0 @min-[23rem]:pt-0",
    list: "flex-row overflow-x-auto [scrollbar-width:none] @min-[23rem]:absolute @min-[23rem]:inset-0 @min-[23rem]:max-h-none @min-[23rem]:flex-col @min-[23rem]:overflow-x-hidden @min-[23rem]:[scrollbar-width:thin]",
    columns:
      "[&>*]:max-h-36 @min-[23rem]:absolute @min-[23rem]:inset-0 @min-[23rem]:[&>*]:max-h-none",
  },
  wide: {
    box: "w-116",
    main: "@min-[27rem]:flex-row",
    side: "@min-[27rem]:relative @min-[27rem]:w-42 @min-[27rem]:flex-1 @min-[27rem]:border-s @min-[27rem]:border-t-0 @min-[27rem]:pt-0",
    list: "",
    columns:
      "[&>*]:max-h-36 @min-[27rem]:absolute @min-[27rem]:inset-0 @min-[27rem]:[&>*]:max-h-none",
  },
};

export interface DayAndTimesProps {
  day: PlainDate | null;
  time: PlainTime | null;
  /** The day it is, once that is known: an empty list opens at the present time then. */
  today: PlainDate | undefined;
  rules: DateTimeRules;
  step: number;
  layout: (typeof timesLayouts)["narrow"];
  /** One list of times, or columns for hours and minutes. */
  isList: boolean;
  isOff?: boolean | undefined;
  readOnly?: boolean | undefined;
  onDay: (day: PlainDate) => void;
  onTime: (time: PlainTime) => void;
  /** A press on something in the list, which may be chosen already. */
  again?: ((target: EventTarget) => void) | undefined;
  /** Enter in the columns, where the keys have chosen the time already. */
  enter?: (() => void) | undefined;
}

/** It needs a container around it, whose width decides whether the times are beside the calendar. */
export function DayAndTimes({ layout, onDay, onTime, today, ...props }: DayAndTimesProps) {
  const { day, rules, isList, isOff, readOnly } = props;
  const { locale, labels } = useDateSettings();
  const words = { ...timesLabels, ...(labels as DateLabels & Partial<TimesLabels>) };
  const [first, last] = (["min", "max"] as const).map((end) => wallLimit(rules, end)?.slice(0, 10));
  return (
    <div data-slot="date-time-picker-main" className={cn("flex flex-col gap-2", layout.main)}>
      <Calendar
        aria-label={words.chooseDate}
        className="mx-auto shrink-0"
        value={day}
        // A press on the chosen day says "this one", and not "none".
        onValueChange={(next) => onDay(next ?? (day as PlainDate))}
        min={first}
        max={last}
        isDateDisabled={rules.isDateDisabled}
        disabled={isOff}
        readOnly={readOnly}
      />
      <div
        data-slot="date-time-picker-times"
        className={cn("-mx-2 border-border border-t pt-1", layout.side)}
      >
        <Times
          {...props}
          label={words.times(day && formatDate(day, { locale, dateStyle: "long" }))}
          none={words.noTimes}
          isToday={!!today && (day ?? clampDate(today, first, last)) === today}
          isReady={today !== undefined}
          onChoose={onTime}
          className={isList ? layout.list : layout.columns}
        />
      </div>
    </div>
  );
}

interface TimesProps extends Omit<DayAndTimesProps, "today" | "layout" | "onDay" | "onTime"> {
  label: string;
  none: string;
  /** Whether the dot beside the present time says something true. */
  isToday: boolean;
  /** Whether the present time is known, at which an empty list opens. */
  isReady: boolean;
  onChoose: (time: PlainTime) => void;
  className: string;
}

function Times({
  day,
  time,
  rules,
  step,
  isList,
  isOff,
  readOnly,
  isToday,
  isReady,
  label,
  none,
  onChoose,
  again,
  enter,
  className,
}: TimesProps) {
  const list = useRef<HTMLDivElement>(null);
  const isFree = day ? freeTimesOn(day, rules) : null;
  /** The limits of this day alone. */
  const [min, max] = (["min", "max"] as const).map((end) => {
    const limit = day ? wallLimit(rules, end) : undefined;
    return limit?.startsWith(`${day}T`) ? limit.slice(11) : undefined;
  });

  // The list brings the time into view from top to bottom. As a row it has to be done here.
  useIsomorphicLayoutEffect(() => {
    const row = list.current;
    const target = row?.querySelector<HTMLElement>("[data-picker-target]");
    if (!row || !target || row.contains(row.ownerDocument.activeElement)) return;
    const [box, own] = [row.getBoundingClientRect(), target.getBoundingClientRect()];
    // A popup that is still growing in measures smaller than it scrolls.
    const scale = box.width / row.offsetWidth || 1;
    row.scrollLeft += (own.left + own.width / 2 - (box.left + box.width / 2)) / scale;
  }, [time, min, max, isReady]);

  const picker = {
    value: time,
    onValueChange: (next: PlainTime | null) => next && onChoose(next),
    step,
    granularity: rules.seconds ? ("second" as const) : ("minute" as const),
    disabled: isOff,
    readOnly,
    labels: { choose: label, none },
    isTimeDisabled: isFree ? (one: PlainTime) => !isFree(one) : undefined,
  };
  return (
    // Begun anew for other limits, it opens at the chosen time again.
    <TimePicker key={`${min} ${max}`} {...picker} min={min} max={max}>
      {isList ? (
        <TimePickerList
          ref={list}
          onClick={(event) => again?.(event.target)}
          onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
            const { key, currentTarget, target } = event;
            if (event.altKey || event.ctrlKey || event.metaKey) return;
            if (key === "Enter" || key === " ") again?.(target);
            if (key !== "ArrowLeft" && key !== "ArrowRight") return;
            // Where it is a row, these are the keys one tries.
            const isForward =
              (key === "ArrowRight") === (getComputedStyle(currentTarget).direction !== "rtl");
            const option = (target as Element)[
              isForward ? "nextElementSibling" : "previousElementSibling"
            ];
            event.preventDefault();
            (option as HTMLElement | null)?.focus();
          }}
          className={cn(className, !isToday && "[&_[data-slot=time-picker-now]]:hidden")}
        />
      ) : (
        <TimePickerColumns
          onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
            if (event.key === "Enter") enter?.();
          }}
          className={className}
        />
      )}
    </TimePicker>
  );
}
