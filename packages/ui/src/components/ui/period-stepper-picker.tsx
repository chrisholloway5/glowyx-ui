"use client";

import type { PopoverRootActions } from "@base-ui/react/popover";
import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";
import { forwardRef, type RefObject, useEffect, useRef } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { type PeriodValue, periodOf } from "../../lib/date-periods.js";
import { growingHeights, PeriodText, usePeriodStepper } from "../../lib/period-stepper-state.js";
import { runsScript } from "../../lib/script-address.js";
import { Button, type ButtonProps } from "./button.js";
import { Calendar, type CalendarProps } from "./calendar.js";
import { MonthGrid, type MonthGridProps } from "./month-picker.js";
import {
  Popover,
  PopoverContent,
  type PopoverContentProps,
  type PopoverProps,
  PopoverTrigger,
} from "./popover.js";
import { WeekCalendar, type WeekCalendarProps } from "./week-picker.js";

export interface PeriodStepperPickerOwnProps
  extends Pick<PopoverProps, "open" | "defaultOpen" | "onOpenChange">,
    Pick<PopoverContentProps, "side" | "align"> {
  /** The words in the calendars, such as `previousYear`. Those of a DateSettingsProvider hold as well. */
  labels?:
    | (CalendarProps["labels"] & WeekCalendarProps["labels"] & MonthGridProps["labels"])
    | undefined;
}

export type PeriodStepperPickerProps = PeriodStepperPickerOwnProps &
  Omit<ButtonProps, "children" | "className" | "loading" | "render" | "size"> & {
    className?: string | undefined;
  };

/** The chosen day, week or month, or the present one: where the focus begins. */
const START =
  '[data-picker-start],[data-slot=calendar-day][tabindex="0"],[data-slot=week-calendar-button][tabindex="0"]';

/**
 * In place of a PeriodStepperLabel: the period as a button, which opens a calendar of days or weeks, or a
 * grid of months, quarters or years.
 */
export const PeriodStepperPicker = forwardRef<HTMLButtonElement, PeriodStepperPickerProps>(
  function PeriodStepperPicker(
    { open, defaultOpen, onOpenChange, side, align = "center", labels, ...button },
    ref,
  ) {
    const { variant, className, disabled: ownDisabled, ...props } = button;
    const stepper = usePeriodStepper("PeriodStepperPicker");
    const { unit, value, text, size, isJoined, first, last, periods, settings, words } = stepper;
    const disabled = stepper.disabled || ownDisabled || !value;
    const actions = useRef<PopoverRootActions | null>(null);
    const popup = useRef<HTMLDivElement>(null);
    const { announce, region } = useAnnounce();

    const picked = useRef<PeriodValue | null>(null);
    const before = useRef(value);
    useEffect(() => {
      if (before.current === value) return;
      // One that was picked is said by the button, which gets the focus back.
      if (before.current && picked.current !== value) announce(text);
      before.current = value;
      picked.current = null;
    }, [value, text, announce]);
    const pick = (next: PeriodValue | null) => {
      // A press on the chosen one takes it away in a calendar. Here it only closes.
      if (next && next !== value) {
        picked.current = next;
        const press = new window.Event("pick", { cancelable: true });
        stepper.goTo(next, "picker", press);
        // Here is no link that would go there.
        const href = stepper.hrefFor?.(next);
        const leads = href !== undefined && !runsScript(href) && !press.defaultPrevented;
        if (leads) window.location.assign(href);
      }
      actions.current?.close();
    };

    const name = words.choose(unit);
    const shared = {
      ...{ "aria-label": name, size, min: first, max: last },
      ...{ locale: settings.locale, timeZone: settings.timeZone, now: settings.now },
    };
    const { weekStartsOn = 1 } = periods;
    return (
      <Popover
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={onOpenChange}
        actionsRef={actions as RefObject<PopoverRootActions | null>}
      >
        <PopoverTrigger
          ref={ref}
          data-slot="period-stepper-picker"
          disabled={disabled}
          aria-label={text ? words.change(unit, text) : name}
          className={cn(
            "min-w-0 shrink gap-1.5 whitespace-normal px-3 tabular-nums",
            growingHeights[size],
            // In a narrow place a week takes two lines, for which each size has the height.
            size === "sm" ? "leading-[1.15]" : "leading-tight",
            isJoined && "relative rounded-none border-x-0 focus-visible:z-10",
            className,
          )}
          {...props}
          render={<Button variant={variant ?? (isJoined ? "outline" : "ghost")} size={size} />}
        >
          <PeriodText />
          <ChevronDownIcon
            aria-hidden="true"
            data-slot="period-stepper-picker-icon"
            className="text-muted-foreground"
          />
        </PopoverTrigger>
        <PopoverContent
          ref={popup}
          data-slot="period-stepper-popup"
          aria-label={name}
          side={side}
          align={align}
          initialFocus={() => popup.current?.querySelector<HTMLElement>(START) ?? true}
          className="w-fit p-3"
        >
          {unit === "day" ? (
            <Calendar
              {...shared}
              caption="menus"
              labels={labels}
              weekStartsOn={periods.weekStartsOn as CalendarProps["weekStartsOn"]}
              value={value}
              onValueChange={pick}
            />
          ) : unit !== "week" ? (
            <MonthGrid
              {...shared}
              unit={unit}
              fiscalYearStart={periods.fiscalYearStart}
              labels={{ quarter: words.quarter, fiscalYear: words.fiscalYear, ...labels }}
              value={value}
              onValueChange={pick}
            />
          ) : weekStartsOn === 1 && (periods.minimalDays ?? 4) === 4 ? (
            <WeekCalendar
              {...shared}
              caption="menus"
              labels={labels}
              value={value}
              onValueChange={pick}
            />
          ) : (
            <WeekCalendar
              {...shared}
              caption="menus"
              labels={labels}
              numbering="locale"
              weekStartsOn={weekStartsOn as WeekCalendarProps["weekStartsOn"]}
              value={value ? stepper.datesOf(value) : null}
              onValueChange={(week) => pick(week && periodOf(week.start, "week", periods))}
            />
          )}
        </PopoverContent>
        {region}
      </Popover>
    );
  },
);
