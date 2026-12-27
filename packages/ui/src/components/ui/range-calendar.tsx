"use client";

import { cn } from "cn";
import {
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type RefObject,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { type DateLabels, useDateSettings } from "../../hooks/use-date-settings.js";
import { type FieldGroupList, useFieldGroup } from "../../hooks/use-field-group.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { formatDate, formatDateRange } from "../../lib/date-format.js";
import {
  addDays,
  clampDate,
  type DateRange,
  daysBetween,
  matchesDate,
  orderDateRange,
  type PlainDate,
} from "../../lib/date-utils.js";
import { observeSize } from "../../lib/observe-size.js";
import {
  CalendarControl,
  type CalendarDivProps,
  type CalendarSharedProps,
  useShownDay,
} from "./calendar-control.js";
import type { CalendarDayChoice } from "./calendar-parts.js";

/** A range with both its ends, the earlier one first. */
export interface WholeDateRange {
  start: PlainDate;
  end: PlainDate;
}

/**
 * Days that can't be chosen: a list of days and ranges, or a function. That one also hears which end
 * was chosen already: `anchor` is `null` before the first press.
 */
export type RangeDateMatcher =
  | ((date: PlainDate, context: { anchor: PlainDate | null }) => boolean)
  | readonly (PlainDate | DateRange)[];

export interface RangeCalendarLabels extends DateLabels {
  /** Said behind the first day. Default "start of range". */
  rangeStart: string;
  /** Said behind the last day. Default "end of range". */
  rangeEnd: string;
  /** Said after the first press. Default "Start 24 December 2026. Choose the last day." */
  chooseEnd: (start: string) => string;
  /** Said when the range is whole. Default "24 December 2026 to 28 December 2026, 5 days". */
  chosen: (range: string, days: string) => string;
  /** Said of the calendar while the last day isn't chosen. Default "Escape gives up the first day." */
  escapeHint: string;
  /** Why a day is too near to the first one. Default "At least 3 days". */
  tooShort: (days: string) => string;
  /** Why a day is too far from the first one. Default "At most 14 days". */
  tooLong: (days: string) => string;
  /** What a form says of days that can't be chosen any more. Default "These days aren't available. Choose others." */
  outOfRange: string;
}

const english = {
  rangeStart: "start of range",
  rangeEnd: "end of range",
  chooseEnd: (start) => `Start ${start}. Choose the last day.`,
  chosen: (range, days) => `${range}, ${days}`,
  escapeHint: "Escape gives up the first day.",
  tooShort: (days) => `At least ${days}`,
  tooLong: (days) => `At most ${days}`,
  outOfRange: "These days aren't available. Choose others.",
} satisfies Partial<RangeCalendarLabels>;

export interface RangeCalendarOwnProps extends Omit<CalendarSharedProps, "labels" | "months"> {
  /**
   * The range, when you keep it yourself. `null` is none. With one end `null`, the next press chooses
   * that end.
   */
  value?: DateRange | null | undefined;
  /** The range at the start, and after a reset of the form. Default none. */
  defaultValue?: DateRange | null | undefined;
  /** Runs when both ends are chosen, with the earlier day as `start`. */
  onValueChange?: ((value: WholeDateRange) => void) | undefined;
  /**
   * Runs with the first day while the last one is still to come, and with `null` when that is over: the
   * range is whole, or was given up.
   */
  onDraftChange?: ((draft: DateRange | null) => void) | undefined;
  /** How many days a range has at least, with both its ends. Default `1`. */
  minDays?: number | undefined;
  /** How many days a range has at most, with both its ends. */
  maxDays?: number | undefined;
  /** One day can be a range: a second press on it. Default `true`. */
  allowSingleDay?: boolean | undefined;
  /** Days that can't be chosen: a list, or a function that also gets the end chosen first. */
  isDateDisabled?: RangeDateMatcher | undefined;
  /** A range may run over days that can't be chosen. Default `false`. */
  acrossDisabled?: boolean | undefined;
  /** How many months are shown, 1 to 12. Default `2`, and `1` where there is no room beside the first. */
  months?: number | undefined;
  /** Writes the range and its length below the months. Default `false`. */
  showSummary?: boolean | undefined;
  /** The names the first and the last day are submitted under. */
  names?: readonly [start: string, end: string] | undefined;
  /** Your own words. Those you leave out are English, or a DateSettingsProvider's. */
  labels?:
    | { [Name in keyof RangeCalendarLabels]?: RangeCalendarLabels[Name] | undefined }
    | undefined;
}

export type RangeCalendarProps = RangeCalendarOwnProps &
  Omit<CalendarDivProps, keyof RangeCalendarOwnProps>;

const listOf = (range: DateRange | null) => [range?.start || null, range?.end || null];

/** How wide a day is, in rem. As in calendar-parts. */
const dayWidth = { sm: 2, md: 2.25, lg: 2.75 };

/** Two months while there is room for them beside each other, else one. `null` until that is known. */
function useMonthsThatFit(
  root: RefObject<HTMLElement | null>,
  isOn: boolean,
  size: keyof typeof dayWidth,
  columns: 7 | 8,
): 1 | 2 | null {
  const [count, setCount] = useState<1 | 2 | null>(null);
  useIsomorphicLayoutEffect(() => {
    const around = root.current?.parentElement;
    if (!isOn || !around) return;
    const fit = (width: number) => {
      // Not on the page yet, or in a tab that is closed.
      if (width <= 0) return;
      const rem = Number.parseFloat(
        getComputedStyle(around.ownerDocument.documentElement).fontSize,
      );
      const wanted = (2 * columns * dayWidth[size] + 1.5) * (rem || 16);
      setCount(width >= wanted - 1 ? 2 : 1);
    };
    const style = getComputedStyle(around);
    const padding = Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.paddingRight);
    // At once, so that nobody sees the second month go. An observer speaks a little later.
    fit(around.clientWidth - (padding || 0));
    return observeSize(around, ({ width }) => fit(width), { box: "content-box" });
  }, [root, isOn, size, columns]);
  return count;
}

/**
 * A calendar to pick a first and a last day. Name it with an `aria-label`, or put it in a Field. Every
 * other prop goes to the frame.
 */
export const RangeCalendar = forwardRef<HTMLDivElement, RangeCalendarProps>(function RangeCalendar(
  {
    value: ownValue,
    defaultValue = null,
    onValueChange,
    onDraftChange,
    minDays = 1,
    maxDays = Number.POSITIVE_INFINITY,
    allowSingleDay = true,
    isDateDisabled,
    acrossDisabled = false,
    months,
    showSummary = false,
    names,
    labels,
    getDayDescription,
    footer,
    className,
    onKeyDown,
    onMouseDown,
    ...props
  },
  forwardedRef,
) {
  const { min, max, readOnly, size = "md", showWeekNumbers } = props;
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwardedRef, () => root.current as HTMLDivElement, []);
  const fitting = useMonthsThatFit(root, months === undefined, size, showWeekNumbers ? 8 : 7);
  const settings = useDateSettings({ locale: props.locale, labels });
  const { locale } = settings;
  const words = {
    ...english,
    ...(settings.labels as DateLabels & Partial<RangeCalendarLabels>),
  };
  const { announce, region } = useAnnounce();

  const isOut = (date: PlainDate, anchor: PlainDate | null) =>
    typeof isDateDisabled === "function"
      ? isDateDisabled(date, { anchor })
      : matchesDate(date, isDateDisabled);
  const isOutside = (date: PlainDate) => clampDate(date, min, max) !== date;

  const group = useFieldGroup({
    value: ownValue === undefined ? undefined : listOf(ownValue),
    defaultValue: listOf(defaultValue),
    name: names,
    required: props.required,
    disabled: props.disabled,
    readOnly,
    invalid: props.invalid,
    form: props.form,
    message: ([start, end]: FieldGroupList) =>
      (start && (isOutside(start) || isOut(start, null))) ||
      (end && (isOutside(end) || isOut(end, start ?? null)))
        ? words.outOfRange
        : undefined,
  });
  const [valueStart = null, valueEnd = null] = group.value;
  const whole =
    valueStart && valueEnd
      ? (orderDateRange({ start: valueStart, end: valueEnd }) as WholeDateRange)
      : null;
  const [shown, remember] = useShownDay(group.value);

  // A draft belongs to the value it was begun with: another one, or a reset, ends it.
  const key = `${group.resets} ${group.value}`;
  const [draft, setDraft] = useState<{ start: PlainDate; key: string } | null>(null);
  const first = draft?.key === key && !readOnly && !group.disabled ? draft.start : null;
  // What ended it may pass, such as a calendar out of use, and the draft doesn't come back then.
  if (draft && !first) setDraft(null);
  const anchor = first ?? (whole ? null : (valueStart ?? valueEnd));
  const [highlighted, setHighlighted] = useState<PlainDate | null>(null);

  const isOneDayEnough = allowSingleDay && minDays <= 1;
  const lengthFrom = (from: PlainDate, date: PlainDate) => Math.abs(daysBetween(from, date)) + 1;

  /** How far one can go from the first day before a day is in the way, looked up as far as asked. */
  const walls = new Map<1 | -1, { at: PlainDate; isWall: boolean }>();
  const isBehindWall = (from: PlainDate, date: PlainDate) => {
    const by = date > from ? 1 : -1;
    const isBefore = (a: PlainDate, b: PlainDate) => (by > 0 ? a < b : a > b);
    const seen = walls.get(by) ?? { at: from, isWall: false };
    while (!seen.isWall && isBefore(addDays(seen.at, by), date)) {
      seen.at = addDays(seen.at, by);
      // As before the first press: a night that is taken may be one to leave on, and not one to stay.
      seen.isWall = isOut(seen.at, null);
    }
    walls.set(by, seen);
    return seen.isWall && isBefore(seen.at, date);
  };

  /** Why a day can't end a range that begins with the first one. */
  const obstacleTo = (date: PlainDate): "short" | "long" | "wall" | null => {
    if (anchor === null || date === anchor) return null;
    const length = lengthFrom(anchor, date);
    if (length < minDays) return "short";
    if (length > maxDays) return "long";
    // Without days that are off nothing is in the way, however far somebody goes.
    return isDateDisabled && !acrossDisabled && isBehindWall(anchor, date) ? "wall" : null;
  };
  const isRuledOut = (date: PlainDate) => date !== anchor && isOut(date, anchor);

  const long = (date: PlainDate) => formatDate(date, { locale, dateStyle: "long" });
  const daysText = (count: number) =>
    new Intl.NumberFormat(locale, { style: "unit", unit: "day", unitDisplay: "long" }).format(
      count,
    );
  const sentence = ({ start, end }: WholeDateRange) =>
    words.chosen(
      start === end ? long(start) : words.range(long(start), long(end)),
      daysText(lengthFrom(start, end)),
    );

  const hasToldDraft = useRef(false);
  const tellDraft = (next: DateRange | null) => {
    hasToldDraft.current = next !== null;
    onDraftChange?.(next);
  };
  // Another value, a reset or `disabled` ends a draft without a press of anybody.
  const tellOfEnd = useStableCallback(() => {
    if (hasToldDraft.current) tellDraft(null);
  });
  useEffect(() => {
    if (!first) tellOfEnd();
  }, [first, tellOfEnd]);

  const giveUp = () => {
    setDraft(null);
    tellDraft(null);
  };

  const press = (date: PlainDate) => {
    if (anchor === null) {
      setDraft({ start: date, key });
      announce(words.chooseEnd(long(date)));
      tellDraft({ start: date, end: null });
      return;
    }
    if (date === anchor && !isOneDayEnough) {
      if (first) giveUp();
      return;
    }
    const range = orderDateRange({ start: anchor, end: date }) as WholeDateRange;
    const days = [range.start, range.end];
    setDraft(null);
    group.setValue(days);
    remember(days, date);
    announce(sentence(range));
    if (first) tellDraft(null);
    onValueChange?.(range);
  };

  const { departures } = group.inputProps;
  const leave = useStableCallback(() => {
    if (first) giveUp();
  });
  useEffect(() => {
    const frame = root.current;
    if (departures === 0 || !frame) return;
    // Somebody who looks something up in another window comes back to a range that is half chosen.
    const { activeElement } = frame.getRootNode() as Document | ShadowRoot;
    if (!frame.contains(activeElement)) leave();
  }, [departures, leave]);

  const isPreviewing =
    anchor !== null &&
    highlighted !== null &&
    highlighted !== anchor &&
    !readOnly &&
    !group.disabled &&
    !isOutside(highlighted) &&
    !isRuledOut(highlighted) &&
    obstacleTo(highlighted) === null;
  const drawn =
    anchor === null
      ? whole
      : (orderDateRange({
          start: anchor,
          end: isPreviewing ? highlighted : anchor,
        }) as WholeDateRange);

  const dayState = (date: PlainDate): CalendarDayChoice | undefined => {
    if (!drawn || date < drawn.start || date > drawn.end) return undefined;
    const rangeStart = date === drawn.start;
    const rangeEnd = date === drawn.end;
    const preview = anchor !== null && date !== anchor;
    return {
      selected: !preview && (rangeStart || rangeEnd),
      rangeStart,
      rangeEnd,
      rangeMiddle: !rangeStart && !rangeEnd,
      preview,
      ...(anchor === date
        ? { label: date === valueEnd && !first ? words.rangeEnd : words.rangeStart }
        : !preview &&
          (rangeStart || rangeEnd) && {
            label: [rangeStart && words.rangeStart, rangeEnd && words.rangeEnd]
              .filter(Boolean)
              .join(", "),
          }),
    };
  };

  return (
    <CalendarControl
      ref={root}
      {...props}
      slot="range-calendar"
      labels={labels}
      group={group}
      months={months ?? fitting ?? 2}
      className={cn(
        // Until a script has measured the place: a phone has no room for the second month.
        months === undefined &&
          fitting === null &&
          "max-sm:[&_:nth-child(n+2_of_[data-slot=calendar-month])]:hidden",
        className,
      )}
      selected={shown}
      dayState={dayState}
      onDayPress={press}
      onDayHighlight={setHighlighted}
      isOut={isRuledOut}
      // eslint-disable-next-line -- the walls are made to be found one by one, and each render starts anew
      isBeyond={(date) => obstacleTo(date) !== null}
      // eslint-disable-next-line -- the walls are made to be found one by one, and each render starts anew
      getDayDescription={(date) => {
        const own = getDayDescription?.(date);
        const obstacle = own || isOutside(date) || isRuledOut(date) ? null : obstacleTo(date);
        if (obstacle === "short") return words.tooShort(daysText(minDays));
        return obstacle === "long" ? words.tooLong(daysText(maxDays)) : own;
      }}
      grid={{
        "aria-multiselectable": true,
        ...(first && { "aria-description": words.escapeHint }),
      }}
      onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
        onKeyDown?.(event);
        if (event.key !== "Escape" || event.nativeEvent.isComposing || !first) return;
        // The Escape that closes the menu of the months comes by here too.
        if (event.defaultPrevented || !event.currentTarget.contains(event.target as Node)) return;
        event.preventDefault();
        // A popup around the calendar closes with the next one.
        event.stopPropagation();
        giveUp();
        announce(whole ? sentence(whole) : "");
      }}
      onMouseDown={(event: MouseEvent<HTMLDivElement>) => {
        onMouseDown?.(event);
        const target = event.target as Element;
        if (!first || event.defaultPrevented || !event.currentTarget.contains(target)) return;
        const pressed = target.closest<HTMLElement>("button, a, input, textarea, [tabindex]");
        if (pressed && !pressed.matches("button:not([role=combobox])")) return;
        // Safari gives a pressed button no focus, and a press between two days takes it from the
        // calendar. Neither is leaving it, which would give up the first day.
        event.preventDefault();
        pressed?.focus();
      }}
      footer={
        <>
          {showSummary && (
            <p
              data-slot="range-calendar-summary"
              className="m-0 flex min-h-[1lh] flex-wrap gap-x-2 px-2 text-sm"
            >
              {drawn && (
                <span
                  data-slot="range-calendar-dates"
                  className="font-medium"
                  suppressHydrationWarning
                >
                  {formatDateRange(anchor && !isPreviewing ? { start: anchor, end: null } : drawn, {
                    locale,
                  })}
                </span>
              )}{" "}
              {drawn && (anchor === null || isPreviewing) && (
                <span
                  data-slot="range-calendar-length"
                  className="text-muted-foreground"
                  suppressHydrationWarning
                >
                  {daysText(lengthFrom(drawn.start, drawn.end))}
                </span>
              )}
            </p>
          )}
          {footer}
        </>
      }
      region={region}
    />
  );
});
