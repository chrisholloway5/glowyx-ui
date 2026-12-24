"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
  type RefObject,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  FieldGroupInput,
  type FieldGroupList,
  type UseFieldGroupReturn,
} from "../../hooks/use-field-group.js";
import type { PlainDate } from "../../lib/date-utils.js";
import {
  type CalendarDayChoice,
  CalendarFrame,
  type CalendarFrameOwnProps,
  type CalendarMark,
  type UseCalendarMonthsOptions,
  useCalendarMonths,
} from "./calendar-parts.js";

type OwnBusiness = "selected" | "dayState" | "onDayPress" | "onDayHighlight" | "isDateDisabled";

/** What Calendar and RangeCalendar have in common. */
export interface CalendarSharedProps
  extends Omit<UseCalendarMonthsOptions, OwnBusiness>,
    Omit<CalendarFrameOwnProps, "calendar"> {
  /** What is on a day, drawn as dots under its number and said behind its date. */
  marks?:
    | ((date: PlainDate) => CalendarMark | readonly CalendarMark[] | null | undefined)
    | undefined;
  /** The id of a form that isn't around the calendar. */
  form?: string | undefined;
  /** Refuses an empty value. Default `false`. */
  required?: boolean | undefined;
  /** Marks the calendar as wrong, whatever is chosen. */
  invalid?: boolean | undefined;
}

export type CalendarDivProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  keyof CalendarSharedProps | "defaultValue" | "onChange"
>;

interface CalendarControlProps
  extends CalendarSharedProps,
    CalendarDivProps,
    Pick<UseCalendarMonthsOptions, "selected" | "onDayPress" | "onDayHighlight"> {
  slot: "calendar" | "range-calendar";
  group: Pick<UseFieldGroupReturn<FieldGroupList>, "rootProps" | "inputProps" | "disabled">;
  dayState: (date: PlainDate) => CalendarDayChoice | undefined;
  /** The app rules the day out: it is struck through. */
  isOut: (date: PlainDate) => boolean;
  /** What is chosen already leaves no room for the day: it is only faint. */
  isBeyond: (date: PlainDate) => boolean;
  /** For the table of each month. */
  grid?:
    | { "aria-multiselectable"?: true | undefined; "aria-description"?: string | undefined }
    | undefined;
  /** Stands behind the footer: what only screen readers hear. */
  region?: ReactNode | undefined;
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warnOfLimits(min: PlainDate, max: PlainDate) {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  console.error(
    `Glowyx UI: no day of this calendar can be chosen, as its min (${min}) is after its max (${max}).`,
  );
}

/**
 * The day that a calendar shows and the keys start from. A press leaves the months where they are. A
 * value from outside brings the first day along that is new in it.
 */
export function useShownDay(
  days: readonly (PlainDate | null)[],
): [shown: PlainDate | null, remember: (days: readonly PlainDate[], pressed: PlainDate) => void] {
  const [last, setLast] = useState(() => ({ days, shown: days.find(Boolean) ?? null }));
  let now = last;
  if (String(last.days) !== String(days)) {
    const added = days.find((day) => day && !last.days.includes(day)) ?? last.shown;
    now = { days, shown: days.some(Boolean) ? added : null };
    setLast(now);
  }
  return [now.shown, (days, pressed) => setLast({ days, shown: days.length > 0 ? pressed : null })];
}

/** The calendar and the form's side of it. Not for people: they take Calendar and RangeCalendar. */
export const CalendarControl = forwardRef<HTMLDivElement, CalendarControlProps>(
  function CalendarControl(
    {
      slot,
      group,
      selected,
      dayState,
      onDayPress,
      onDayHighlight,
      isOut,
      isBeyond,
      grid,
      region,
      month,
      defaultMonth,
      onMonthChange,
      months,
      step,
      min,
      max,
      today,
      getDayDescription,
      minimalDays,
      // eslint-disable-next-line -- it is only kept out of the rest
      disabled: _disabled,
      readOnly,
      locale,
      timeZone,
      weekStartsOn,
      weekend,
      hourCycle,
      now,
      system,
      labels,
      marks,
      // eslint-disable-next-line -- it is only kept out of the rest
      form: _form,
      // eslint-disable-next-line -- it is only kept out of the rest
      required: _required,
      // eslint-disable-next-line -- it is only kept out of the rest
      invalid: _invalid,
      footer,
      className,
      "aria-describedby": describedBy,
      ...props
    },
    ref,
  ) {
    const isEmpty = Boolean(min && max && min > max);
    useEffect(() => {
      if (min && max && isEmpty) warnOfLimits(min, max);
    }, [isEmpty, min, max]);

    const calendar = useCalendarMonths({
      month,
      defaultMonth,
      onMonthChange,
      months,
      step,
      min,
      max,
      today,
      getDayDescription,
      minimalDays,
      disabled: group.disabled,
      readOnly,
      locale,
      timeZone,
      weekStartsOn,
      weekend,
      hourCycle,
      now,
      system,
      labels,
      selected,
      onDayPress,
      onDayHighlight,
      isDateDisabled: (date) => isEmpty || isOut(date) || isBeyond(date),
      dayState: (date) => {
        const own = marks?.(date);
        const list = own ? (Array.isArray(own) ? own : [own]) : undefined;
        return { ...dayState(date), ...(list && { marks: list as readonly CalendarMark[] }) };
      },
    });
    const drawn: typeof calendar = {
      ...calendar,
      getDayState: (date, month) => {
        const state = calendar.getDayState(date, month);
        return { ...state, beyond: state.beyond || isEmpty || (!isOut(date) && isBeyond(date)) };
      },
      getGridProps: () => ({ ...calendar.getGridProps(), ...grid }),
    };

    // A wrong value or a press on the label leads to the one day that Tab reaches.
    const { ref: frame } = calendar;
    const focusRef = useMemo<RefObject<HTMLElement | null>>(
      () => ({
        get current() {
          return (
            frame.current?.querySelector<HTMLElement>("[data-slot=calendar-day][tabindex='0']") ??
            null
          );
        },
      }),
      [frame],
    );

    return (
      <CalendarFrame
        ref={ref}
        {...mergeProps<"div">(group.rootProps, props as ComponentPropsWithoutRef<"div">)}
        data-slot={slot}
        aria-describedby={
          [group.rootProps["aria-describedby"], describedBy].filter(Boolean).join(" ") || undefined
        }
        className={cn(
          "data-invalid:rounded-md data-invalid:outline data-invalid:outline-destructive data-invalid:outline-offset-4 forced-colors:data-invalid:outline-2 forced-colors:data-invalid:outline-dashed",
          // Faint as a whole: a faint day alone would show where the band of a range ends behind it.
          "data-disabled:[&_[data-slot=calendar-day-cell]]:opacity-50 data-disabled:[&_[data-slot=calendar-day]]:opacity-100 forced-colors:data-disabled:[&_[data-slot=calendar-day-cell]]:opacity-100",
          "data-readonly:[&_[data-slot=calendar-day]]:cursor-default",
          className,
        )}
        calendar={drawn}
        footer={
          <>
            {footer}
            {region}
            <FieldGroupInput {...group.inputProps} focusRef={focusRef} />
          </>
        }
      />
    );
  },
);
