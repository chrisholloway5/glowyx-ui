"use client";

import { cn } from "cn";
import { createContext, forwardRef, type ReactNode, useContext, useState } from "react";
import {
  type DateLabels,
  type DateSettings,
  DateSettingsProvider,
  useDateSettings,
} from "../../hooks/use-date-settings.js";
import { useFieldGroup } from "../../hooks/use-field-group.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useToday } from "../../hooks/use-now.js";
import { formatDate, formatDateRange } from "../../lib/date-format.js";
import {
  bucketsFor,
  type DatePeriodSettings,
  type DatePresetOption,
  dateRangePresets,
  type PeriodBucket,
  type PeriodComparison,
  type PeriodSelection,
  type ResolvedPeriod,
  resolveDatePreset,
  resolvePeriod,
} from "../../lib/date-periods.js";
import { DatePresetsLinkContext } from "../../lib/date-presets-link.js";
import { countText } from "../../lib/date-range-text.js";
import {
  addDays,
  clampDate,
  type DateRange,
  daysBetween,
  type PlainDate,
} from "../../lib/date-utils.js";
import { Button } from "./button.js";
import {
  DatePopup,
  DatePopupContent,
  DatePopupTrigger,
  useDatePopup,
} from "./date-picker-parts.js";
import { DateRangeField } from "./date-range-field.js";
import { panelFooterClasses, RangePanel, useRangeView } from "./date-range-picker-parts.js";
import { Field, FieldDescription, FieldItem, FieldLabel } from "./field.js";
import type { FieldTriggerOwnProps, FieldTriggerProps } from "./field-trigger.js";
import type { PopoverContentProps, PopoverProps } from "./popover.js";
import { RadioGroup, RadioGroupItem } from "./radio-group.js";
import { RangeCalendar, type RangeCalendarLabels } from "./range-calendar.js";
import { Switch } from "./switch.js";
import { Toggle } from "./toggle.js";
import { ToggleGroup } from "./toggle-group.js";

/** What a report keeps: a preset's id or dates, the comparison, and the step of its chart. */
export type PeriodPickerValue = PeriodSelection & {
  /** The step that was chosen, with `showBuckets`. */
  bucket?: PeriodBucket | undefined;
};

/** A way to compare. "custom" lets people pick the dates. */
export type PeriodCompareOption = Exclude<PeriodComparison, "none"> | "custom";

export interface PeriodPickerLabels extends RangeCalendarLabels {
  /** The name of the button, where no Field gives it one, and of the popup. Default "Period". */
  period: string;
  /** Stands in the button for a preset that isn't known any more. Default "Choose a period". */
  choosePeriod: string;
  /** Marks dates that are no preset. Default "Custom". */
  custom: string;
  /** Default "Compare". */
  compare: string;
  /** The ways to compare. Default "Period before", "Year before", "Same weekdays a year before" and "Other dates". */
  comparisons: Record<PeriodCompareOption, string>;
  /** Before the dates of the comparison on the button. Default "vs". */
  versus: string;
  /** What a screen reader says in its place. Default "compared with". */
  comparedWith: string;
  /** What the calendar calls a day of the comparison. Default "Comparison". */
  comparison: string;
  /** Why a comparison is off. Default "Nothing before 1 January 2025." The date is written already. */
  nothingBefore: (date: string) => string;
  /** Of dates that were picked to compare with. Default "These dates overlap with the period." */
  overlap: string;
  /** While the period isn't over. Default "Still running: its numbers will change." */
  partial: string;
  /** Names the steps of the chart. Default "Step". */
  bucket: string;
  /** Default "Hour", "Day", "Week" and "Month". */
  buckets: Record<PeriodBucket, string>;
}

const english = {
  period: "Period",
  choosePeriod: "Choose a period",
  custom: "Custom",
  compare: "Compare",
  comparisons: {
    "previous-period": "Period before",
    "previous-year": "Year before",
    "same-weekdays": "Same weekdays a year before",
    custom: "Other dates",
  },
  versus: "vs",
  comparedWith: "compared with",
  comparison: "Comparison",
  nothingBefore: (date) => `Nothing before ${date}.`,
  overlap: "These dates overlap with the period.",
  partial: "Still running: its numbers will change.",
  bucket: "Step",
  buckets: { hour: "Hour", day: "Day", week: "Week", month: "Month" },
} satisfies Partial<PeriodPickerLabels>;

export interface PeriodPickerProps
  extends Pick<DateSettings, "locale" | "timeZone" | "weekStartsOn" | "now">,
    Pick<DatePeriodSettings, "fiscalYearStart" | "completeDays"> {
  /**
   * The period, when you keep it yourself: `{ preset: "last-30-days", compare: "previous-period" }`, or
   * dates in place of the preset. `resolvePeriod` makes dates of it, here and on a server.
   */
  value?: PeriodPickerValue | undefined;
  /** The period at the start. Default `{ preset: "last-30-days" }`. */
  defaultValue?: PeriodPickerValue | undefined;
  /** Runs once, when "Apply" is pressed and something has changed. */
  onValueChange?: ((value: PeriodPickerValue) => void) | undefined;
  /** What can be chosen beside dates. Default: all of `dateRangePresets`. */
  presets?: readonly DatePresetOption[] | undefined;
  /** The ways to compare, in their order. None takes the comparison away. Default all but "custom". */
  compareOptions?: readonly PeriodCompareOption[] | undefined;
  /** Offers the steps of a chart that suit the period. Default `false`. */
  showBuckets?: boolean | undefined;
  /** The first day there are numbers of. */
  min?: PlainDate | undefined;
  /** The last day. Default: today, or yesterday with `completeDays`. `null` for none. */
  max?: PlainDate | null | undefined;
  /** Takes the picker out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** Whether the popup is open, when you control it. */
  open?: boolean | undefined;
  /** Whether it starts open, when you don't. Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Runs when it opens or closes. `details` has the reason, and `cancel()`. */
  onOpenChange?: PopoverProps["onOpenChange"] | undefined;
  /** Your own words. Those you leave out are English, or a DateSettingsProvider's. */
  labels?:
    | { [Name in keyof PeriodPickerLabels]?: PeriodPickerLabels[Name] | undefined }
    | undefined;
  /** A PeriodPickerTrigger and a PeriodPickerContent. */
  children?: ReactNode | undefined;
}

interface PickerContextValue
  extends Pick<PeriodPickerProps, "min" | "disabled" | "fiscalYearStart" | "completeDays"> {
  value: PeriodPickerValue;
  commit: (value: PeriodPickerValue) => void;
  presets: readonly DatePresetOption[];
  compareOptions: readonly PeriodCompareOption[];
  showBuckets: boolean;
  /** `null` on a server that wasn't told the time. */
  today: PlainDate | null;
  max: PlainDate | undefined;
  resolve: (value: PeriodPickerValue) => ResolvedPeriod | null;
}

const PickerContext = createContext<PickerContextValue | null>(null);

function usePicker(part: string): PickerContextValue {
  const picker = useContext(PickerContext);
  if (!picker) throw new Error(`Glowyx UI: ${part} must be inside a PeriodPicker.`);
  return picker;
}

function usePickerWords() {
  const { locale, labels } = useDateSettings();
  return { locale, words: { ...english, ...(labels as Partial<PeriodPickerLabels>) } };
}

const allButCustom = ["previous-period", "previous-year", "same-weekdays"] as const;
const usual: PeriodPickerValue = { preset: "last-30-days" };

const rangeKey = (range: DateRange) => `${range.start ?? ""}/${range.end ?? ""}`;
const keyOf = (value: PeriodPickerValue) => {
  const { compare = "none", bucket = "" } = value;
  const period = "preset" in value ? value.preset : rangeKey(value);
  return [period, typeof compare === "object" ? rangeKey(compare) : compare, bucket].join(" ");
};
const isSame = (a: PeriodPickerValue, b: PeriodPickerValue) => keyOf(a) === keyOf(b);

/** The finest step that a chart shows well: about a point for each day of a quarter. */
function usualBucket(range: DateRange): PeriodBucket {
  const buckets = bucketsFor(range);
  const { start, end } = range;
  const days = start && end ? daysBetween(start, end) + 1 : Number.POSITIVE_INFINITY;
  const points = { hour: days * 24, day: days, week: days / 7, month: 0 };
  return buckets.find((bucket) => points[bucket] <= 92) ?? buckets.at(-1) ?? "month";
}

/** Holds the period and whether the popup is open. It draws nothing itself. */
export function PeriodPicker({
  value: ownValue,
  defaultValue = usual,
  onValueChange,
  presets = dateRangePresets,
  compareOptions = allButCustom,
  showBuckets = false,
  min,
  max: ownMax,
  disabled,
  fiscalYearStart,
  completeDays,
  locale,
  timeZone,
  weekStartsOn,
  now,
  labels,
  open,
  defaultOpen,
  onOpenChange,
  children,
}: PeriodPickerProps) {
  const { key: resets, ref: resetRef } = useFormReset<HTMLElement>();
  const [value, setValue] = useResetValue(resets, ownValue, defaultValue, isSame);
  const settings = useDateSettings({ locale, timeZone, weekStartsOn, now });
  const today = useToday({ timeZone: settings.timeZone, now: settings.now });
  const lastDay = today && completeDays ? addDays(today, -1) : today;
  const resolving = {
    presets,
    weekStartsOn: settings.weekStartsOn,
    fiscalYearStart,
    completeDays,
  };
  const commit = (next: PeriodPickerValue) => {
    if (isSame(next, value)) return;
    setValue(next);
    onValueChange?.(next);
  };
  return (
    <DateSettingsProvider
      {...{ locale, timeZone, weekStartsOn, now }}
      labels={labels as Partial<DateLabels> | undefined}
    >
      <DatePopup
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={onOpenChange}
        resetRef={resetRef}
        resets={resets}
        disabled={disabled}
      >
        <PickerContext.Provider
          value={{
            ...{ value, commit, presets, compareOptions, showBuckets, today, min, disabled },
            ...{ fiscalYearStart, completeDays },
            max: (ownMax === undefined ? lastDay : ownMax) ?? undefined,
            // Dates are the same on any day. Whether they are over, only the popup asks.
            resolve: (value) =>
              today || !("preset" in value)
                ? resolvePeriod(value, today ?? "9999-12-31", resolving)
                : null,
          }}
        >
          {children}
        </PickerContext.Provider>
      </DatePopup>
    </DateSettingsProvider>
  );
}

const compareWith = ({ compare }: PeriodPickerValue): PeriodCompareOption | "none" =>
  typeof compare === "object" ? "custom" : (compare ?? "none");

/** The line that charts draw a comparison with. */
function DashedLine() {
  return (
    <svg
      aria-hidden="true"
      data-slot="period-picker-line"
      viewBox="0 0 16 2"
      className="inline-block h-0.5 w-4 shrink-0"
    >
      <path d="M0 1h16" stroke="currentColor" strokeWidth="2" strokeDasharray="4 2" />
    </svg>
  );
}

export interface PeriodPickerTriggerOwnProps
  extends Pick<FieldTriggerOwnProps, "size" | "variant" | "icon"> {
  /** Everything in one line where there is room, or the comparison always below. Default `"one-line"`. */
  layout?: "one-line" | "two-lines" | undefined;
}

export type PeriodPickerTriggerProps = PeriodPickerTriggerOwnProps &
  Omit<FieldTriggerProps, keyof FieldTriggerOwnProps | "children" | "disabled">;

/** With a comparison it is higher where that has no room beside the period. One line is as high as Input. */
const growingClasses = {
  sm: "[&_[data-slot=field-trigger-frame]]:min-h-(--glowyx-control-sm,--spacing(8)) [&_[role=combobox]]:py-1",
  md: "[&_[data-slot=field-trigger-frame]]:min-h-(--glowyx-control-md,--spacing(10)) [&_[role=combobox]]:py-1.5",
  lg: "[&_[data-slot=field-trigger-frame]]:min-h-(--glowyx-control-lg,--spacing(11)) [&_[role=combobox]]:py-1.5",
};

/** The button: the preset's name, its dates, and what they are compared with. */
export const PeriodPickerTrigger = forwardRef<HTMLButtonElement, PeriodPickerTriggerProps>(
  function PeriodPickerTrigger({ layout = "one-line", size = "md", className, ...props }, ref) {
    const { value, presets, resolve, today, disabled } = usePicker("PeriodPickerTrigger");
    const { locale, words } = usePickerWords();
    // It has no value for a form, but the name, the sentence and the state of a Field around it.
    const group = useFieldGroup({ value: [], disabled });
    const period = resolve(value);
    const dates = period && formatDateRange(period.current, { locale });
    const previous = period?.previous;
    const year = period?.current.end?.slice(0, 4);
    // The year is said once, unless the comparison is of another one.
    const isOneYear = [previous?.start, previous?.end].every((date) => date?.slice(0, 4) === year);
    const compared =
      previous &&
      formatDateRange(previous, {
        locale,
        ...(isOneYear && { parts: { day: "numeric", month: "short" } }),
      });
    const name =
      "preset" in value ? presets.find(({ id }) => id === value.preset)?.label : undefined;
    const isTwoLines = layout === "two-lines" && Boolean(compared);
    return (
      <DatePopupTrigger
        data-slot="period-picker-trigger"
        data-layout={layout}
        {...props}
        size={size}
        className={cn(
          "w-auto max-w-full",
          compared && "[&_[data-slot=field-trigger-frame]]:h-auto",
          compared && (isTwoLines ? "[&_[role=combobox]]:py-2" : growingClasses[size]),
          className,
        )}
        ref={ref}
        group={group}
        label={words.period}
        placeholder={words.choosePeriod}
        clearLabel=""
      >
        {today && !name && !dates ? undefined : (
          <span
            data-slot="period-picker-text"
            className={cn(
              "flex min-w-0 flex-1",
              isTwoLines ? "flex-col" : "flex-wrap items-center gap-x-2",
            )}
          >
            <span
              data-slot="period-picker-current"
              className="flex min-w-0 max-w-full items-baseline gap-2"
            >
              {name && (
                <span
                  data-slot="period-picker-name"
                  className="max-w-full shrink-0 truncate font-medium"
                >
                  {name}
                </span>
              )}
              {(dates || !name) && (
                <bdi
                  data-slot="period-picker-dates"
                  className={cn("truncate tabular-nums", name && "text-muted-foreground")}
                  suppressHydrationWarning
                >
                  {name && (
                    <span data-slot="period-picker-comma" className="sr-only">
                      ,{" "}
                    </span>
                  )}
                  {dates}
                </bdi>
              )}
            </span>
            {compared && (
              <span
                data-slot="period-picker-compared"
                className="flex min-w-0 max-w-full items-center gap-1.5 text-muted-foreground"
              >
                <DashedLine />
                <span aria-hidden="true" data-slot="period-picker-versus">
                  {words.versus}
                </span>
                <span data-slot="period-picker-compared-with" className="sr-only">
                  , {words.comparedWith}{" "}
                </span>
                <bdi
                  data-slot="period-picker-previous"
                  className="truncate tabular-nums"
                  suppressHydrationWarning
                >
                  {compared}
                </bdi>
              </span>
            )}
          </span>
        )}
      </DatePopupTrigger>
    );
  },
);

export type PeriodPickerContentProps = Omit<PopoverContentProps, "children">;

/** The popup: presets, a calendar, the comparison and the steps. It takes PopoverContent's props. */
export const PeriodPickerContent = forwardRef<HTMLDivElement, PeriodPickerContentProps>(
  function PeriodPickerContent(props, ref) {
    const { words } = usePickerWords();
    return (
      <DatePopupContent ref={ref} data-slot="period-picker-content" label={words.period} {...props}>
        <Panel />
      </DatePopupContent>
    );
  },
);

/** What is chosen lives here while the popup is open, so closing it drops what wasn't applied. */
function Panel() {
  const picker = usePicker("PeriodPickerContent");
  const { value, commit, presets, compareOptions, showBuckets, resolve, today } = picker;
  const { min, max, fiscalYearStart, completeDays } = picker;
  const { close } = useDatePopup();
  const { weekStartsOn } = useDateSettings();
  const { locale, words } = usePickerWords();
  const [draft, setDraft] = useState(value);
  // The first day, while the last one is still to come.
  const [half, setHalf] = useState<PlainDate | null>(null);
  // Another value that comes in the meantime makes the draft out of date.
  const known = keyOf(value);
  const [seen, setSeen] = useState(known);
  if (seen !== known) {
    setSeen(known);
    setDraft(value);
    setHalf(null);
  }
  const period = resolve(draft);
  const current: DateRange = period?.current ?? { start: null, end: null };
  const hasAside = compareOptions.length > 0 || showBuckets;
  const view = useRangeView(current, presets.length > 0, hasAside ? 1 : 2);

  const { compare, bucket: chosenBucket } = draft;
  const setPeriod = (next: { preset: string } | DateRange) => {
    setHalf(null);
    // The step that suited the old period may be a smear in the new one.
    setDraft({ ...next, compare });
  };

  /** The dates as Date Presets have them, which don't end "this month" today by themselves. */
  const marked = (): DateRange | null => {
    const range =
      "preset" in draft && today
        ? resolveDatePreset(draft.preset, today, {
            ...{ presets, weekStartsOn, fiscalYearStart, completeDays },
          })
        : null;
    // Dates that happen to be the last 7 days aren't that preset: they stay as they are tomorrow.
    return range
      ? {
          start: range.start && clampDate(range.start, min, max),
          end: range.end && clampDate(range.end, min, max),
        }
      : { start: null, end: null };
  };

  const buckets = bucketsFor(current);
  const bucket =
    chosenBucket && buckets.includes(chosenBucket) ? chosenBucket : usualBucket(current);
  // Another period can take a comparison to before there are numbers. It is marked as off then.
  const isCompareOff =
    typeof compare !== "object" && (!period?.previous || isTooEarly(period.previous, min));
  const previous = isCompareOff ? null : period?.previous;
  const isInComparison = (date: PlainDate) =>
    Boolean(previous?.start && previous.end && date >= previous.start && date <= previous.end);
  const isWhole = !half && Boolean(period) && !(typeof compare === "object" && !previous?.start);

  const days = period?.days;
  return (
    <DatePresetsLinkContext.Provider
      value={{
        value: marked(),
        onValueChange: (range, preset) => {
          setPeriod({ preset: preset.id });
          view.show(range);
        },
        onCustom: () => setPeriod(current),
        min,
        max,
      }}
    >
      <RangePanel
        presets={presets.length > 0 && presets}
        preset={"preset" in draft ? draft.preset : undefined}
        custom
        customLabel={words.custom}
        completeDays={completeDays}
        fiscalYearStart={fiscalYearStart}
        isWide={view.isWide}
        aside={
          hasAside && (
            <div data-slot="period-picker-aside" className="flex flex-col gap-5">
              {compareOptions.length > 0 && (
                <Compare value={draft} period={period} onChange={setDraft} />
              )}
              {showBuckets && (
                <div data-slot="period-picker-buckets" className="flex flex-col gap-2">
                  <span
                    aria-hidden="true"
                    data-slot="period-picker-buckets-label"
                    className="font-medium text-sm"
                  >
                    {words.bucket}
                  </span>
                  <ToggleGroup
                    aria-label={words.bucket}
                    size="sm"
                    value={[bucket]}
                    // One of them always holds.
                    onValueChange={([next]) =>
                      next && setDraft({ ...draft, bucket: next as PeriodBucket })
                    }
                  >
                    {buckets.map((option) => (
                      <Toggle key={option} value={option}>
                        {words.buckets[option]}
                      </Toggle>
                    ))}
                  </ToggleGroup>
                </div>
              )}
            </div>
          )
        }
      >
        <RangeCalendar
          key={view.turn}
          // On a phone the popup is a little wider than a month.
          className="mx-auto"
          aria-label={words.period}
          months={view.months}
          defaultMonth={view.defaultMonth}
          min={min}
          max={max}
          value={half ? { start: half, end: null } : current}
          onDraftChange={(draft) => {
            if (draft?.start) setHalf(draft.start);
          }}
          onValueChange={setPeriod}
          marks={(date) =>
            isInComparison(date) ? { tone: "default", label: words.comparison } : undefined
          }
        />
      </RangePanel>
      <div data-slot="period-picker-footer" className={panelFooterClasses}>
        <div data-slot="period-picker-summary" className="min-w-0 px-1 text-sm">
          <p data-slot="period-picker-chosen" className="m-0 flex flex-wrap gap-x-2">
            <bdi data-slot="period-picker-range" className="font-medium">
              {formatDateRange(half ? { start: half, end: null } : current, { locale })}
            </bdi>
            {!half && days ? (
              <bdi data-slot="period-picker-length" className="text-muted-foreground">
                {countText(days, "day", locale)}
              </bdi>
            ) : null}
          </p>
          {!half && period?.partial && (
            <p data-slot="period-picker-partial" className="m-0 text-muted-foreground">
              {words.partial}
            </p>
          )}
        </div>
        <span
          data-slot="period-picker-actions"
          className="flex grow items-center justify-end gap-1"
        >
          <Button variant="ghost" size="sm" onClick={close}>
            {words.cancel}
          </Button>
          <Button
            size="sm"
            disabled={!isWhole}
            focusableWhenDisabled
            onClick={() => {
              const next = compare && isCompareOff ? { ...draft, compare: "none" as const } : draft;
              commit(showBuckets ? { ...next, bucket } : next);
              close();
            }}
          >
            {words.apply}
          </Button>
        </span>
      </div>
    </DatePresetsLinkContext.Provider>
  );
}

/** A comparison that begins before there are numbers would show growth that isn't there. */
const isTooEarly = (range: DateRange | null | undefined, min: PlainDate | undefined) =>
  Boolean(min && range?.start && range.start < min);

function Compare({
  value,
  period,
  onChange,
}: {
  value: PeriodPickerValue;
  period: ResolvedPeriod | null;
  onChange: (value: PeriodPickerValue) => void;
}) {
  const { compareOptions, resolve, min, max } = usePicker("PeriodPickerContent");
  const { locale, words } = usePickerWords();
  const chosen = compareWith(value);
  // Switched off and on again, it is what it was.
  const [last, setLast] = useState(value.compare);
  const options = compareOptions.map((option) => {
    const range = option === "custom" ? null : resolve({ ...value, compare: option })?.previous;
    const isEarly = isTooEarly(range, min);
    return { option, range, isOff: option !== "custom" && (!range || isEarly), isEarly };
  });
  const choose = (option: PeriodCompareOption) => {
    const own = typeof last === "object" ? last : { start: null, end: null };
    const compare = option === "custom" ? own : option;
    setLast(compare);
    onChange({ ...value, compare });
  };
  const first =
    options.find(
      ({ option, isOff }) => !isOff && option === compareWith({ ...value, compare: last }),
    ) ?? options.find(({ isOff }) => !isOff);
  const picked = typeof value.compare === "object" ? value.compare : null;
  const { current } = period ?? {};
  const isOverlapping = Boolean(
    picked?.start &&
      picked.end &&
      current &&
      picked.start <= (current.end ?? "9999") &&
      picked.end >= (current.start ?? ""),
  );

  return (
    <div data-slot="period-picker-compare" className="flex flex-col gap-3">
      <Field>
        <FieldLabel className="justify-between">
          {words.compare}
          <Switch
            checked={chosen !== "none"}
            disabled={chosen === "none" && !first}
            onCheckedChange={(isOn) =>
              isOn && first ? choose(first.option) : onChange({ ...value, compare: "none" })
            }
          />
        </FieldLabel>
      </Field>
      {chosen !== "none" && (
        <Field>
          <RadioGroup
            aria-label={words.compare}
            value={chosen}
            onValueChange={(option) => choose(option as PeriodCompareOption)}
            className="gap-3"
          >
            {options.map(({ option, range, isOff, isEarly }) => (
              <FieldItem key={option} disabled={isOff}>
                <FieldLabel>
                  <RadioGroupItem value={option} />
                  {words.comparisons[option]}
                </FieldLabel>
                {(range || isEarly) && (
                  <FieldDescription>
                    {isEarly && min
                      ? words.nothingBefore(formatDate(min, { locale, dateStyle: "long" }))
                      : range && (
                          <bdi data-slot="period-picker-option-range">
                            {formatDateRange(range, { locale })}
                          </bdi>
                        )}
                  </FieldDescription>
                )}
              </FieldItem>
            ))}
          </RadioGroup>
        </Field>
      )}
      {picked && (
        <div data-slot="period-picker-other" className="flex flex-col gap-1.5 text-sm">
          <DateRangeField
            size="sm"
            aria-label={words.comparisons.custom}
            min={min}
            max={max}
            value={picked.start || picked.end ? picked : null}
            onValueChange={(range) => {
              const compare = range ?? { start: null, end: null };
              setLast(compare);
              onChange({ ...value, compare });
            }}
          />
          {/* It is there before it says something, or a screen reader may miss it. */}
          <p role="status" data-slot="period-picker-overlap" className="m-0 text-muted-foreground">
            {isOverlapping && words.overlap}
          </p>
        </div>
      )}
    </div>
  );
}
