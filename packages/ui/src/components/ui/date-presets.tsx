"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";
import {
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useToday } from "../../hooks/use-now.js";
import { formatDateRange } from "../../lib/date-format.js";
import {
  type DatePeriodSettings,
  type DatePresetOption,
  dateRangePresets,
  resolveDatePreset,
} from "../../lib/date-periods.js";
import { DatePresetsLinkContext } from "../../lib/date-presets-link.js";
import type { DateRange, PlainDate, Weekday } from "../../lib/date-utils.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import type { InstantLike, TimeZoneId } from "../../lib/time-zone.js";

export interface DatePresetsOwnProps {
  /** The dates that are chosen, when you control them. The preset with the same dates is marked. */
  value?: DateRange | null | undefined;
  /** The dates at the start, when you don't. Default `null`. */
  defaultValue?: DateRange | null | undefined;
  /**
   * Runs with the dates of the preset that somebody chose, and the preset. Save its `id` and not the
   * dates: they are others tomorrow.
   */
  onValueChange?: ((range: DateRange, preset: DatePresetOption) => void) | undefined;
  /**
   * What can be chosen: some of `dateRangePresets`, or your own. Default: all of `dateRangePresets`. A
   * preset of a single day gives a range from that day to itself.
   */
  presets?: readonly DatePresetOption[] | undefined;
  /**
   * The id of the preset to mark when several have the same dates, such as the one you saved. Without
   * it that is the one somebody pressed, else the first.
   */
  preset?: string | null | undefined;
  /** A list, or a row of chips. Default `"vertical"`. */
  orientation?: "vertical" | "horizontal" | undefined;
  /** Sets a long list in two columns. Default `1`. */
  columns?: 1 | 2 | undefined;
  /** Rows of 28 or 32px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Adds an entry that is marked while no preset has the dates. Default `false`. */
  custom?: boolean | undefined;
  /** Its text. Default `"Custom"`. */
  customLabel?: string | undefined;
  /** Runs when somebody chooses that entry: show your calendar, or move the focus there. */
  onCustom?: (() => void) | undefined;
  /** Leaves today out of the last 7 days and the like, as its numbers aren't complete. Default `false`. */
  completeDays?: boolean | undefined;
  /** The first day that can be chosen. A preset that begins before is cut, and one with nothing left is off. */
  min?: PlainDate | undefined;
  /** The last day that can be chosen. */
  max?: PlainDate | undefined;
  /** The first day of a week, 0 (Sunday) to 6. Default: that of DateSettingsProvider, else the locale's. */
  weekStartsOn?: Weekday | undefined;
  /** The month a year begins with, 1 to 12, for quarters and years. Default `1`. */
  fiscalYearStart?: DatePeriodSettings["fiscalYearStart"] | undefined;
  /** Default: that of DateSettingsProvider, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Where it is today. Default: that of DateSettingsProvider, else the visitor's. */
  timeZone?: TimeZoneId | undefined;
  /** The time on the server, for the mark in its HTML. Default: that of DateSettingsProvider. */
  now?: InstantLike | undefined;
  /** The name of the group, unless `aria-label` or `aria-labelledby` names it. Default `"Period"`. */
  label?: string | undefined;
}

export type DatePresetsProps = DatePresetsOwnProps &
  Omit<
    BaseRadioGroup.Props<string>,
    keyof DatePresetsOwnProps | "children" | "name" | "required" | "form" | "inputRef"
  >;

/** The part of a range from `min` to `max`, or `null` when nothing of it is. */
function cut({ start, end }: DateRange, min?: PlainDate, max?: PlainDate): DateRange | null {
  const from = min && (!start || start < min) ? min : start;
  const to = max && (!end || end > max) ? max : end;
  return from && to && from > to ? null : { start: from, end: to };
}

const isSame = (a: DateRange | null | undefined, b: DateRange | null | undefined) =>
  Boolean(a && b) && a?.start === b?.start && a?.end === b?.end;

const slotOf = (part: string) => `[data-slot=date-presets-${part}]`;
const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

/** No preset has it: an id is a text that somebody wrote. */
const CUSTOM = "\u0000custom";

const classes = {
  size: {
    sm: "min-h-(--glowyx-date-presets-height,--spacing(7)) text-[0.8125rem]",
    md: "min-h-(--glowyx-date-presets-height,--spacing(8)) text-sm",
  },
  item: [
    "relative flex cursor-(--glowyx-cursor-action,pointer) select-none items-center wrap-break-word py-1 leading-snug",
    "transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
    // Inside, as a row of chips that scrolls would cut it off.
    "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset",
    "data-readonly:cursor-default data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50",
    // Forced colours drop the fill, so the chosen one is drawn as a selection.
    "forced-colors:data-checked:bg-[Highlight] forced-colors:data-checked:text-[HighlightText] forced-colors:data-checked:forced-color-adjust-none",
    "forced-colors:focus-visible:outline-2 forced-colors:focus-visible:-outline-offset-4 forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-current",
    "forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
    "forced-colors:data-checked:data-disabled:bg-[GrayText] forced-colors:data-checked:data-disabled:text-[Canvas]",
  ].join(" "),
  look: {
    vertical: [
      "min-w-0 rounded-md px-3 text-muted-foreground",
      "not-data-disabled:not-data-checked:hover:text-foreground data-checked:bg-muted data-checked:font-medium data-checked:text-foreground",
    ].join(" "),
    horizontal: [
      "max-w-full shrink-0 rounded-full border border-input bg-background px-3 font-medium text-foreground",
      "not-data-disabled:not-data-checked:hover:bg-muted",
      "data-checked:border-(color:--glowyx-date-presets-fill,--theme(--color-primary)) data-checked:bg-[color-mix(in_oklab,var(--glowyx-date-presets-fill,var(--primary))_12%,var(--background))]",
    ].join(" "),
  },
};

/**
 * Ready periods such as the last 7 days. They are worked out from today when somebody chooses one, so
 * a page that was left open overnight gives the right dates.
 */
export const DatePresets = forwardRef<HTMLDivElement, DatePresetsProps>(function DatePresets(
  {
    value: ownValue,
    defaultValue = null,
    onValueChange,
    presets = dateRangePresets,
    preset: preferred,
    orientation = "vertical",
    columns = 1,
    size = "md",
    custom = false,
    customLabel = "Custom",
    onCustom,
    completeDays,
    min: ownMin,
    max: ownMax,
    weekStartsOn: ownWeekStart,
    fiscalYearStart,
    locale: ownLocale,
    timeZone: ownZone,
    now: ownNow,
    label = "Period",
    disabled: ownDisabled,
    readOnly: ownReadOnly,
    className,
    ...props
  },
  forwardedRef,
) {
  const link = useContext(DatePresetsLinkContext);
  const min = ownMin ?? link?.min;
  const max = ownMax ?? link?.max;
  const settings = useDateSettings({
    locale: ownLocale,
    timeZone: ownZone,
    now: ownNow,
    weekStartsOn: ownWeekStart,
  });
  const { locale, weekStartsOn, now } = settings;
  // Null on a server that wasn't told the time: the rows are there, and which is marked comes later.
  const today = useToday({ timeZone: settings.timeZone, now });

  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwardedRef, () => root.current as HTMLDivElement, []);
  const { key, ref } = useFormReset(root);
  const given = ownValue === undefined ? link?.value : ownValue;
  const [value, setValue] = useResetValue(key, given, defaultValue);
  const [pressed, setPressed] = useState<{ id: string; value: DateRange | null } | null>(null);

  const options = presets.map((preset) => {
    const range = today
      ? resolveDatePreset(preset.id, today, {
          // This very one, in case it has the id of one of ours.
          presets: [preset],
          weekStartsOn,
          fiscalYearStart,
          completeDays,
        })
      : null;
    return { preset, range: range && cut(range, min, max) };
  });
  const fitting = options
    .filter(({ range }) => isSame(range, value))
    .map(({ preset }) => preset.id);
  // Somebody may choose "Custom" while a preset has the dates, to change them next. It lasts until they
  // do: dates picked in a calendar mark their preset again.
  const wantsCustom =
    custom &&
    pressed?.id === CUSTOM &&
    (isSame(pressed.value, value) || (!pressed.value && !value));
  const first = [preferred, pressed?.id].find((id) => id && fitting.includes(id)) ?? fitting[0];
  const isCustom = wantsCustom || (custom && !first && today !== null && value !== null);
  const marked = isCustom ? CUSTOM : (first ?? null);

  // In a row that scrolls, the marked one is in view. By hand, as scrollIntoView moves the page too.
  // biome-ignore lint/correctness/useExhaustiveDependencies: each time another one is marked
  useEffect(() => {
    const row = root.current;
    const item = row?.querySelector(`${slotOf("item")}[data-checked]`);
    if (!row || !item) return;
    const view = row.getBoundingClientRect();
    const { left, right } = item.getBoundingClientRect();
    if (left < view.left) row.scrollLeft -= view.left - left;
    else if (right > view.right) row.scrollLeft += right - view.right;
  }, [marked]);

  const choose = (id: string) => {
    setPressed({ id, value });
    if (id === CUSTOM) {
      onCustom?.();
      link?.onCustom?.();
      return;
    }
    const found = options.find(({ preset }) => preset.id === id);
    if (!found?.range) return;
    onValueChange?.(found.range, found.preset);
    // Always: somebody who only listens mustn't cut the presets off from their calendar.
    link?.onValueChange(found.range, found.preset);
    setValue(found.range);
  };

  const itemClasses = cn(classes.item, classes.look[orientation], classes.size[size]);
  const items = options.map(({ preset, range }) => ({
    id: preset.id,
    label: preset.label,
    disabled: today !== null && range === null,
    description: (range && formatDateRange(range, { locale, dateStyle: "long" })) || undefined,
  }));
  if (custom) {
    items.push({ id: CUSTOM, label: customLabel, disabled: false, description: undefined });
  }

  return (
    // Beside a picker in a Field, these radios would take the Field's label and send its value.
    <BaseField.Root render={contentsOnly}>
      <BaseRadioGroup
        ref={ref}
        data-slot="date-presets"
        data-orientation={orientation}
        data-size={size}
        aria-label={props["aria-labelledby"] ? undefined : label}
        className={mergeClassName(
          cn(
            "relative min-w-0 max-w-full",
            orientation === "horizontal"
              ? "flex gap-2 max-sm:overflow-x-auto max-sm:[scrollbar-width:none] sm:flex-wrap max-sm:[&::-webkit-scrollbar]:hidden"
              : cn("grid content-start gap-0.5", columns === 2 ? "grid-cols-2" : "grid-cols-1"),
          ),
          className,
        )}
        {...props}
        disabled={ownDisabled ?? link?.disabled}
        readOnly={ownReadOnly ?? link?.readOnly}
        value={marked}
        onValueChange={(id) => choose(id as string)}
      >
        {items.map(({ id, label, disabled, description }) => (
          // All of them stand in one Field, and each would take its id.
          <BaseField.Item key={id} render={contentsOnly}>
            <BaseRadio.Root
              value={id}
              disabled={disabled}
              aria-description={description}
              data-slot="date-presets-item"
              className={itemClasses}
              suppressHydrationWarning
            >
              {orientation === "vertical" && (
                <span
                  aria-hidden="true"
                  data-slot="date-presets-bar"
                  className="absolute inset-y-2 start-1 hidden w-0.5 rounded-full bg-(--glowyx-date-presets-fill,--theme(--color-primary)) [print-color-adjust:exact] forced-colors:hidden! [[data-checked]>&]:block"
                />
              )}
              <span data-slot="date-presets-label" className="min-w-0">
                {label}
              </span>
            </BaseRadio.Root>
          </BaseField.Item>
        ))}
      </BaseRadioGroup>
    </BaseField.Root>
  );
});
