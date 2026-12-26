"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { Toggle as BaseToggle } from "@base-ui/react/toggle";
import { ToggleGroup as BaseToggleGroup } from "@base-ui/react/toggle-group";
import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { weekdayNames } from "../../lib/date-format.js";
import type { Weekday } from "../../lib/date-utils.js";
import type { FieldSize } from "../../lib/field-styles.js";
import { Button } from "./button.js";
import { FormValue } from "./form-value.js";
import { RadioGroup } from "./radio-group.js";

export interface WeekdayPickerLabels {
  /** The shortcut to all days but the weekend. Default "Weekdays". */
  weekdays: string;
  /** Default "Weekend". */
  weekend: string;
  /** Default "Every day". */
  everyDay: string;
  /** Why the last day stays on, with `required`. Default "At least one day stays on." */
  lastDay: string;
}

const english: WeekdayPickerLabels = {
  weekdays: "Weekdays",
  weekend: "Weekend",
  everyDay: "Every day",
  lastDay: "At least one day stays on.",
};

export interface WeekdayPickerOwnProps {
  /**
   * How the days are written. Narrow letters are the same for two days in many languages. Screen
   * readers get the whole name. Default `"short"`.
   */
  dayStyle?: "narrow" | "short" | "long" | undefined;
  /** The height: 32, 40 or 44px. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The first day, 0 (Sunday) to 6. The values stay the same. Default: the locale's. */
  weekStartsOn?: Weekday | undefined;
  /** Buttons for the weekdays, the weekend and every day below. For several days only. Default `false`. */
  shortcuts?: boolean | undefined;
  /** Rules out some days. */
  isDayDisabled?: ((day: Weekday) => boolean) | undefined;
  /** Sent with the form: one value for each day, "1" for Monday. In a Field, set it there. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** Holds the form back without a day, and keeps the last day on. Default `false`. */
  required?: boolean | undefined;
  /** Takes it out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** The days can be read and are sent, but not changed. Default `false`. */
  readOnly?: boolean | undefined;
  /** Marks it as wrong. In a Field, use the Field's `invalid`. */
  invalid?: boolean | undefined;
  /** The language of the days. Default: the DateSettingsProvider's, else the reader's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Your own words. The names of the days come from the language. */
  labels?:
    | { [Name in keyof WeekdayPickerLabels]?: WeekdayPickerLabels[Name] | undefined }
    | undefined;
}

/** Several days, which is the default, or one. */
export type WeekdayPickerSelection =
  | {
      multiple?: true | undefined;
      /** The days, 0 (Sunday) to 6 (Saturday), when you keep them yourself. */
      value?: readonly Weekday[] | undefined;
      /** What it starts with, and goes back to when the form resets. */
      defaultValue?: readonly Weekday[] | undefined;
      /** Called with the days from 0 to 6, in this order in every language. */
      onValueChange?: ((value: Weekday[]) => void) | undefined;
    }
  | {
      multiple: false;
      value?: Weekday | null | undefined;
      defaultValue?: Weekday | null | undefined;
      onValueChange?: ((value: Weekday) => void) | undefined;
    };

export type WeekdayPickerProps = WeekdayPickerOwnProps &
  WeekdayPickerSelection &
  Omit<
    ComponentPropsWithoutRef<"div">,
    "children" | "defaultValue" | keyof WeekdayPickerOwnProps | keyof WeekdayPickerSelection
  >;

const sorted = (days: Iterable<Weekday>) => [...new Set(days)].sort((a, b) => a - b);
const isSame = (a: readonly Weekday[], b: readonly Weekday[]) =>
  String(sorted(a)) === String(sorted(b));

const dayClasses = [
  "relative inline-flex cursor-(--glowyx-cursor-action,pointer) select-none items-center justify-center whitespace-nowrap rounded-full border border-input bg-background font-medium text-foreground shadow-xs",
  "transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
  "[&:not(:disabled,[data-disabled],[data-readonly],[data-pressed],[data-checked])]:hover:bg-muted",
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
  "[&:is([data-pressed],[data-checked])]:border-(color:--glowyx-weekday-picker-fill,--theme(--color-primary)) [&:is([data-pressed],[data-checked])]:bg-(--glowyx-weekday-picker-fill,--theme(--color-primary)) [&:is([data-pressed],[data-checked])]:text-primary-foreground [&:is([data-pressed],[data-checked])]:[print-color-adjust:exact]",
  // A soft light around it, which only a dark page shows.
  "[&:is([data-pressed],[data-checked]):not(:focus-visible)]:shadow-[0_0_0.75rem_color-mix(in_oklab,var(--glowyx-weekday-picker-fill,--theme(--color-primary))_calc(45%_*_var(--glow-dark,0)),transparent)]",
  "data-readonly:cursor-default [&[data-readonly]:not([data-pressed],[data-checked])]:bg-muted [&[data-readonly]:not([data-pressed],[data-checked])]:text-muted-foreground",
  "group-data-invalid/days:border-destructive group-data-invalid/days:focus-visible:ring-destructive forced-colors:group-data-invalid/days:border-2 forced-colors:group-data-invalid/days:border-dashed",
  "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-50 data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50",
  // Forced colours take the fill away, which is all that says that a day is on.
  "forced-colors:[&:is([data-pressed],[data-checked])]:border-[Highlight] forced-colors:[&:is([data-pressed],[data-checked])]:bg-[Highlight] forced-colors:[&:is([data-pressed],[data-checked])]:text-[HighlightText] forced-colors:[&:is([data-pressed],[data-checked])]:forced-color-adjust-none forced-colors:[&:is([data-pressed],[data-checked])]:outline-[CanvasText]",
  "forced-colors:[&:is(:disabled,[data-disabled])]:border-[GrayText] forced-colors:[&:is(:disabled,[data-disabled])]:text-[GrayText] forced-colors:[&:is(:disabled,[data-disabled])]:opacity-100",
  "forced-colors:[&:is(:disabled,[data-disabled]):is([data-pressed],[data-checked])]:bg-[GrayText] forced-colors:[&:is(:disabled,[data-disabled]):is([data-pressed],[data-checked])]:text-[Canvas]",
].join(" ");

const sizes: Record<FieldSize, { round: string; long: string }> = {
  sm: {
    round:
      "h-(--glowyx-weekday-picker-height,--spacing(8)) max-w-(--glowyx-weekday-picker-height,--spacing(8)) text-xs",
    long: "min-h-(--glowyx-weekday-picker-height,--spacing(8)) px-3 text-[0.8125rem]",
  },
  md: {
    round:
      "h-(--glowyx-weekday-picker-height,--spacing(10)) max-w-(--glowyx-weekday-picker-height,--spacing(10)) text-[0.8125rem]",
    long: "min-h-(--glowyx-weekday-picker-height,--spacing(10)) px-4 text-sm",
  },
  lg: {
    round:
      "h-(--glowyx-weekday-picker-height,--spacing(11)) max-w-(--glowyx-weekday-picker-height,--spacing(11)) text-sm",
    long: "min-h-(--glowyx-weekday-picker-height,--spacing(11)) px-5 text-base",
  },
};
// Seven share a narrow row. None gets smaller than its word, so where those are long a second row begins.
const round = "min-w-min grow basis-6 px-0.5";

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

/**
 * The seven days of a week as buttons, for alarms, shifts and repeats. `aria-label` names the days, and
 * every other prop goes to the element around them.
 */
export const WeekdayPicker = forwardRef<HTMLDivElement, WeekdayPickerProps>(function WeekdayPicker(
  {
    multiple = true,
    value,
    defaultValue,
    onValueChange,
    dayStyle = "short",
    size = "md",
    weekStartsOn: ownStart,
    shortcuts = false,
    isDayDisabled,
    name,
    form,
    required = false,
    disabled = false,
    readOnly = false,
    invalid = false,
    locale: ownLocale,
    labels,
    className,
    onBlur,
    "aria-label": label,
    "aria-labelledby": labelledBy,
    "aria-describedby": describedBy,
    ...props
  },
  forwardedRef,
) {
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwardedRef, () => root.current as HTMLDivElement, []);
  const { key: resets, ref } = useFormReset(root);
  const { locale, weekStartsOn, weekend } = useDateSettings({
    locale: ownLocale,
    weekStartsOn: ownStart,
  });
  const words: WeekdayPickerLabels = {
    weekdays: labels?.weekdays ?? english.weekdays,
    weekend: labels?.weekend ?? english.weekend,
    everyDay: labels?.everyDay ?? english.everyDay,
    lastDay: labels?.lastDay ?? english.lastDay,
  };
  const { announce, region } = useAnnounce();
  const [isRefused, setIsRefused] = useState(false);

  // One day is the business of the radio group below.
  const [held, setHeld] = useResetValue(
    resets,
    multiple ? (value as readonly Weekday[] | undefined) : undefined,
    (multiple && (defaultValue as readonly Weekday[] | undefined)) || [],
    isSame,
  );
  const chosen = sorted(held);
  const week = Array.from({ length: 7 }, (_, i) => ((weekStartsOn + i) % 7) as Weekday);
  const names = weekdayNames(locale, "long", weekStartsOn);
  const shown = dayStyle === "long" ? names : weekdayNames(locale, dayStyle, weekStartsOn);
  const isOff = (day: Weekday) => isDayDisabled?.(day) === true;

  /** What stands on a day. Not an aria-label: people who speak to their computer say what they see. */
  const write = (i: number) =>
    shown[i] === names[i] ? (
      names[i]
    ) : (
      <>
        <span aria-hidden="true" data-slot="weekday-picker-text" suppressHydrationWarning>
          {shown[i]}
        </span>
        <span data-slot="weekday-picker-name" className="sr-only" suppressHydrationWarning>
          {names[i]}
        </span>
      </>
    );

  const change = (days: Iterable<Weekday>) => {
    const next = sorted(days);
    const refused = required && next.length === 0;
    setIsRefused(refused);
    if (refused) announce(words.lastDay);
    if (refused || isSame(next, chosen)) return;
    setHeld(next);
    (onValueChange as ((value: Weekday[]) => void) | undefined)?.(next);
  };

  const daysClasses = cn(
    "group/days flex w-full flex-row flex-wrap",
    dayStyle === "long" ? "gap-2" : "gap-1.5",
  );
  const look = cn(dayClasses, dayStyle === "long" ? sizes[size].long : [round, sizes[size].round]);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only hears that the focus has left
    <div
      {...props}
      ref={ref}
      data-slot="weekday-picker"
      data-size={size}
      className={cn("relative flex w-full min-w-0 flex-col gap-2", className)}
      onBlur={(event) => {
        onBlur?.(event);
        if (!event.currentTarget.contains(event.relatedTarget)) setIsRefused(false);
      }}
    >
      {multiple ? (
        <FormValue
          value={chosen.map(String)}
          name={name}
          form={form}
          required={required}
          disabled={disabled}
          readOnly={readOnly}
          focusRef={{
            get current() {
              return root.current?.querySelector<HTMLElement>("button[tabindex='0']") ?? null;
            },
          }}
        >
          {(field) => (
            // biome-ignore lint/a11y/noStaticElementInteractions: a Field has to know when one comes and goes
            <div
              data-slot="weekday-picker-field"
              className="flex flex-col gap-2"
              onFocus={field.onFocus}
              onBlur={field.onBlur}
            >
              <BaseToggleGroup
                multiple
                aria-label={label}
                aria-labelledby={labelledBy ?? (label ? undefined : field["aria-labelledby"])}
                aria-describedby={
                  [field["aria-describedby"], describedBy].filter(Boolean).join(" ") || undefined
                }
                data-slot="weekday-picker-days"
                data-invalid={invalid || field.invalid ? "" : undefined}
                className={daysClasses}
                disabled={field.disabled}
                value={chosen.map(String)}
                onValueChange={(next) => {
                  if (!readOnly) change(next.map((day) => Number(day) as Weekday));
                }}
              >
                {week.map((day, i) => (
                  <BaseToggle
                    key={day}
                    value={String(day)}
                    disabled={isOff(day)}
                    // A toggle can't say that it is read-only. This one it says, and it can be reached.
                    aria-disabled={readOnly || undefined}
                    data-readonly={readOnly ? "" : undefined}
                    data-slot="weekday-picker-day"
                    className={look}
                    suppressHydrationWarning
                  >
                    {write(i)}
                  </BaseToggle>
                ))}
              </BaseToggleGroup>
              {isRefused && (
                <p
                  aria-hidden="true"
                  data-slot="weekday-picker-note"
                  className="m-0 text-muted-foreground text-sm"
                >
                  {words.lastDay}
                </p>
              )}
              {shortcuts && (
                <div data-slot="weekday-picker-shortcuts" className="-ms-2 flex flex-wrap gap-1">
                  {(
                    [
                      ["weekdays", week.filter((day) => !weekend.includes(day))],
                      ["weekend", week.filter((day) => weekend.includes(day))],
                      ["everyDay", week],
                    ] as const
                  ).map(([key, days]) => {
                    // A day that is out of use stays as it is.
                    const next = [
                      ...days.filter((day) => !isOff(day)),
                      ...chosen.filter((day) => isOff(day)),
                    ];
                    return (
                      <Button
                        key={key}
                        type="button"
                        variant="ghost"
                        size="sm"
                        data-slot="weekday-picker-shortcut"
                        aria-pressed={next.length > 0 && isSame(next, chosen)}
                        disabled={field.disabled || readOnly}
                        className="h-7 px-2 font-normal text-muted-foreground text-xs aria-pressed:font-medium aria-pressed:text-foreground aria-pressed:underline aria-pressed:underline-offset-4"
                        onClick={() => change(next)}
                      >
                        {words[key]}
                      </Button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </FormValue>
      ) : (
        <RadioGroup<Weekday | null>
          aria-label={label}
          {...(labelledBy && { "aria-labelledby": labelledBy })}
          {...(describedBy && { "aria-describedby": describedBy })}
          data-slot="weekday-picker-days"
          {...(invalid && { "aria-invalid": true, "data-invalid": "" })}
          className={daysClasses}
          {...{ name, form, required, disabled, readOnly }}
          value={value as Weekday | null | undefined}
          defaultValue={(defaultValue as Weekday | null | undefined) ?? null}
          onValueChange={(day) => {
            (onValueChange as ((value: Weekday | null) => void) | undefined)?.(day);
          }}
        >
          {week.map((day, i) => (
            // In a Field, Base UI gives every radio the Field's own label. This one keeps it to the group.
            <BaseField.Root key={day} render={contentsOnly}>
              <BaseRadio.Root
                value={day}
                disabled={isOff(day)}
                data-slot="weekday-picker-day"
                className={look}
                suppressHydrationWarning
              >
                {write(i)}
              </BaseRadio.Root>
            </BaseField.Root>
          ))}
        </RadioGroup>
      )}
      {region}
    </div>
  );
});
