"use client";

import { cn } from "cn";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { forwardRef, type MouseEvent, type ReactNode } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { buttonVariants } from "../../lib/button-variants.js";
import type { PeriodUnit, PeriodValue } from "../../lib/date-periods.js";
import {
  growingHeights,
  type PeriodStepperChangeDetails,
  PeriodStepperContext,
  type PeriodStepperLabels,
  type PeriodStepperOptions,
  PeriodText,
  usePeriodStepper,
  usePeriodSteps,
} from "../../lib/period-stepper-state.js";
import { Button, type ButtonProps } from "./button.js";
import { Toggle, toggleVariants } from "./toggle.js";
import { ToggleGroup, type ToggleGroupProps } from "./toggle-group.js";

export type { PeriodStepperChangeDetails, PeriodStepperLabels };

export interface PeriodStepperOwnProps extends PeriodStepperOptions {
  /** The parts in another order. Default: the row with the arrows, the units and the way back to the present. */
  children?: ReactNode | undefined;
}

export type PeriodStepperProps = PeriodStepperOwnProps &
  Omit<PartProps<"div">, keyof PeriodStepperOwnProps>;

/** What is for the element. */
function restOf(props: PeriodStepperProps) {
  /* eslint-disable @typescript-eslint/no-unused-vars -- they are only kept out of the rest */
  const { unit, defaultUnit, onUnitChange, units, value, defaultValue, ...first } = props;
  const { onValueChange, onValueCommitted, min, max, hrefFor, renderLink, ...second } = first;
  const { format, showPartial, size, variant, disabled, labels, ...third } = second;
  const { weekStartsOn, minimalDays, fiscalYearStart, locale, timeZone, now, ...rest } = third;
  /* eslint-enable @typescript-eslint/no-unused-vars */
  return rest;
}

/**
 * Goes to the period before and after: a day, week, month, quarter or year. Without children it draws a
 * PeriodStepperRow, the units when it has some, and a PeriodStepperToday.
 */
export const PeriodStepper = forwardRef<HTMLElement, PeriodStepperProps>(
  function PeriodStepper(props, ref) {
    const { children, ...rest } = restOf(props);
    const stepper = usePeriodSteps(props);
    const root = usePart(
      "div",
      "period-stepper",
      // `relative` holds what a PeriodStepperPicker says to screen readers alone.
      "relative flex min-w-0 max-w-full flex-wrap items-center gap-x-2 gap-y-1 text-foreground",
      {
        ...rest,
        children: children ?? (
          <>
            <PeriodStepperRow />
            {props.units && <PeriodStepperUnits />}
            <PeriodStepperToday />
          </>
        ),
      },
      ref,
      {
        role: "group",
        "aria-label": stepper.words.period,
        "data-unit": stepper.unit,
        "data-size": stepper.size,
        "data-variant": props.variant ?? "plain",
        "data-disabled": stepper.disabled ? "" : undefined,
        "aria-disabled": stepper.disabled || undefined,
      },
    );
    return <PeriodStepperContext.Provider value={stepper}>{root}</PeriodStepperContext.Provider>;
  },
);

/** Ctrl, Shift or another button of the mouse opens a link elsewhere, and this page stays as it is. */
const opensElsewhere = (event: MouseEvent) =>
  event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

/** What the arrows and the way back to the present take: a button's props, which go to a link with `hrefFor`. */
type ActionProps = Omit<
  ButtonProps,
  "className" | "focusableWhenDisabled" | "loading" | "nativeButton"
> & { className?: string | undefined };

interface GoProps extends ActionProps {
  dataSlot: string;
  /** Where it leads. Without one it is out of use, but keeps the focus. */
  to: PeriodValue | null;
  onGo: (event: Event) => void;
}

const GoLink = forwardRef<HTMLElement, GoProps>(function GoLink(
  { dataSlot, to, onGo, variant, size, className, onClick, disabled, ...props },
  ref,
) {
  const { hrefFor, renderLink, value, disabled: isAllOff } = usePeriodStepper(dataSlot);
  const isOff = disabled || !to;
  // A router's link wants an address also while it is out of use.
  const target = to ?? value;
  const href = target && hrefFor?.(target);
  return usePart(
    "a",
    dataSlot,
    cn(buttonVariants({ variant, size }), className),
    {
      ...(href && renderLink && { render: renderLink({ href, value: target }) }),
      ...props,
      onClick: (event: MouseEvent<HTMLAnchorElement>) => {
        if (isOff) {
          event.preventDefault();
          return;
        }
        onClick?.(event as never);
        if (event.defaultPrevented || opensElsewhere(event)) return;
        onGo(event.nativeEvent);
        // A router's link asks React's event, which doesn't hear of it by itself.
        if (event.nativeEvent.defaultPrevented) event.preventDefault();
      },
    } as PartProps<"a">,
    ref,
    isOff
      ? {
          role: "link",
          tabIndex: isAllOff ? -1 : 0,
          "aria-disabled": "true",
          "data-disabled": "",
        }
      : { href },
  );
});

/** A button, or a link to the same place. */
const Go = forwardRef<HTMLElement, GoProps>(function Go(props, ref) {
  const { hrefFor, disabled: isAllOff } = usePeriodStepper(props.dataSlot);
  if (hrefFor) return <GoLink ref={ref} {...props} />;
  const { dataSlot, to, onGo, onClick, disabled, ...button } = props;
  return (
    <Button
      ref={ref}
      data-slot={dataSlot}
      disabled={disabled || !to}
      // The last press before a limit switches it off.
      focusableWhenDisabled={!isAllOff}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) onGo(event.nativeEvent);
      }}
      {...button}
    />
  );
});

const iconSizes = { sm: "icon-sm", md: "icon", lg: "icon-lg" } as const;

/** At a limit. In one outline with the others, only the arrow itself is faint. */
const limitClasses =
  "data-disabled:not-aria-busy:opacity-100 not-forced-colors:data-disabled:not-aria-busy:[&_svg]:opacity-50";

const Arrow = forwardRef<HTMLElement, ActionProps & { count: 1 | -1 }>(function Arrow(
  { count, disabled, className, children, ...props },
  ref,
) {
  const isBack = count < 0;
  const stepper = usePeriodStepper(isBack ? "PeriodStepperPrevious" : "PeriodStepperNext");
  const { unit, size, isJoined, words, hrefFor } = stepper;
  const slot = isBack ? "period-stepper-previous" : "period-stepper-next";
  const to = isBack ? stepper.previous : stepper.next;
  const name = isBack ? words.previous(unit) : words.next(unit);
  const Icon = isBack ? ChevronLeftIcon : ChevronRightIcon;
  return (
    <Go
      ref={ref}
      dataSlot={slot}
      to={to}
      onGo={(event) => {
        // A link goes where its address says. A button goes on from the press before.
        if (hrefFor && to) stepper.goTo(to, isBack ? "previous" : "next", event);
        else stepper.step(count, event);
      }}
      variant={isJoined ? "outline" : "ghost"}
      size={iconSizes[size]}
      aria-label={to ? `${name}, ${stepper.write(to)}` : name}
      disabled={disabled || stepper.disabled}
      className={cn(
        // Two quick taps would zoom the page.
        "touch-manipulation",
        isJoined && [
          "relative focus-visible:z-10",
          growingHeights[size],
          isBack ? "rounded-e-none" : "rounded-s-none",
        ],
        isJoined && !stepper.disabled && limitClasses,
        className,
      )}
      suppressHydrationWarning
      {...props}
    >
      {children ?? (
        <Icon aria-hidden="true" data-slot={`${slot}-icon`} className="rtl:rotate-180" />
      )}
    </Go>
  );
});

export type PeriodStepperPreviousProps = ActionProps;

/** The button to the period before. It is named by where it leads: "Previous month, November 2026". */
export const PeriodStepperPrevious = forwardRef<HTMLElement, PeriodStepperPreviousProps>(
  function PeriodStepperPrevious(props, ref) {
    return <Arrow ref={ref} count={-1} {...props} />;
  },
);

export type PeriodStepperNextProps = ActionProps;

/** The button to the period after. */
export const PeriodStepperNext = forwardRef<HTMLElement, PeriodStepperNextProps>(
  function PeriodStepperNext(props, ref) {
    return <Arrow ref={ref} count={1} {...props} />;
  },
);

/** In a narrow place a week takes two lines, for which each size has the height. */
const textSizes = {
  sm: "text-(length:--glowyx-control-text-sm,0.8125rem) leading-[1.15]",
  md: "text-(length:--glowyx-control-text-md,--theme(--text-sm)) leading-tight",
  lg: "text-(length:--glowyx-control-text-lg,--theme(--text-base)) leading-tight",
};

export type PeriodStepperLabelProps = Omit<PartProps<"div">, "children">;

/** The period in words. A new one is said to screen readers, and it is always as wide as the longest. */
export const PeriodStepperLabel = forwardRef<HTMLElement, PeriodStepperLabelProps>(
  function PeriodStepperLabel(props, ref) {
    const { size, isJoined, disabled } = usePeriodStepper("PeriodStepperLabel");
    return usePart(
      "div",
      "period-stepper-label",
      cn(
        "flex min-w-0 items-center justify-center px-1 text-center font-medium tabular-nums",
        textSizes[size],
        isJoined &&
          "border-input border-y-(length:--glowyx-button-line,var(--glowyx-line,1px)) bg-background px-3",
        disabled && "opacity-50 forced-colors:text-[GrayText] forced-colors:opacity-100",
      ),
      { ...props, children: <PeriodText isLive /> } as PartProps<"div">,
      ref,
    );
  },
);

export type PeriodStepperRowProps = PartProps<"div">;

/**
 * Keeps the arrows and what stands between them in one line, and draws their one outline with
 * `variant="joined"`. Without children it has both arrows and a PeriodStepperLabel.
 */
export const PeriodStepperRow = forwardRef<HTMLElement, PeriodStepperRowProps>(
  function PeriodStepperRow({ children, ...props }, ref) {
    const { isJoined } = usePeriodStepper("PeriodStepperRow");
    return usePart(
      "div",
      "period-stepper-row",
      cn("flex min-w-0 max-w-full", isJoined ? "items-stretch" : "items-center gap-1"),
      {
        ...props,
        children: children ?? (
          <>
            <PeriodStepperPrevious />
            <PeriodStepperLabel />
            <PeriodStepperNext />
          </>
        ),
      },
      ref,
    );
  },
);

export type PeriodStepperTodayProps = ActionProps;

/**
 * The way back to the present: "This month". While that is what is shown, the same words only say so. It
 * isn't there when `min` and `max` rule the present out.
 */
export const PeriodStepperToday = forwardRef<HTMLElement, PeriodStepperTodayProps>(
  function PeriodStepperToday({ disabled, className, children, ...props }, ref) {
    const stepper = usePeriodStepper("PeriodStepperToday");
    const { unit, value, present, isAwake } = stepper;
    if (isAwake && !present) return null;
    const isThere = isAwake && value === present;
    return (
      <Go
        ref={ref}
        dataSlot="period-stepper-today"
        to={isThere ? null : present}
        onGo={(event) => present && stepper.goTo(present, "today", event)}
        variant="ghost"
        size={stepper.size}
        disabled={disabled || stepper.disabled}
        // Somebody who has pressed it keeps the focus, and for the others there is nothing to do here.
        {...(isThere && { tabIndex: -1 })}
        className={cn(
          // A server doesn't know today, but how much room this takes.
          !isAwake && "invisible",
          isThere &&
            !stepper.disabled &&
            "text-muted-foreground data-disabled:not-aria-busy:cursor-default data-disabled:not-aria-busy:opacity-100",
          className,
        )}
        {...props}
      >
        {children ?? stepper.words.thisPeriod(unit)}
      </Go>
    );
  },
);

export type PeriodStepperUnitsProps = Omit<
  ToggleGroupProps,
  "className" | "children" | "defaultValue" | "multiple" | "onValueChange" | "value"
> & { className?: string | undefined };

/** The choice of units, one of which always holds. It has those in the stepper's `units`, or all five. */
export const PeriodStepperUnits = forwardRef<HTMLDivElement, PeriodStepperUnitsProps>(
  function PeriodStepperUnits({ variant, size: ownSize, className, ...props }, ref) {
    const stepper = usePeriodStepper("PeriodStepperUnits");
    const { unit, units, disabled, words } = stepper;
    const size = ownSize ?? stepper.size;
    const shared = { "data-slot": "period-stepper-units", "aria-label": words.unit, ...props };
    if (!stepper.hrefFor) {
      return (
        <ToggleGroup
          ref={ref}
          {...{ variant, size, className, disabled }}
          value={[unit]}
          onValueChange={([next], { event }) =>
            next && stepper.changeUnit(next as PeriodUnit, event)
          }
          {...shared}
        >
          {units.map((option) => (
            <Toggle key={option} value={option}>
              {words.units[option]}
            </Toggle>
          ))}
        </ToggleGroup>
      );
    }
    return (
      // biome-ignore lint/a11y/useSemanticElements: a fieldset is for a form
      <div
        ref={ref}
        role="group"
        className={cn(
          "flex max-w-full shrink-0 flex-wrap items-center gap-(--glowyx-toggle-group-gap,--spacing(1.5))",
          className,
        )}
        {...(shared as Omit<PartProps<"div">, "render">)}
      >
        {units.map((option) => (
          <GoLink
            key={option}
            dataSlot="period-stepper-unit"
            to={stepper.inUnit(option)}
            onGo={(event) => option !== unit && stepper.changeUnit(option, event)}
            disabled={disabled}
            data-pressed={option === unit ? "" : undefined}
            aria-current={option === unit ? "true" : undefined}
            className={toggleVariants({ variant, size })}
          >
            {words.units[option]}
          </GoLink>
        ))}
      </div>
    );
  },
);
