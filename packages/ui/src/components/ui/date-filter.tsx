"use client";

import type { Popover as BasePopover } from "@base-ui/react/popover";
import { cn } from "cn";
import { ChevronDownIcon, XIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type KeyboardEvent,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { type DateLabels, useDateSettings } from "../../hooks/use-date-settings.js";
import { useToday } from "../../hooks/use-now.js";
import {
  type DateFilterOperator,
  type DateFilterSentences,
  type DateFilterUnit,
  type DateFilterValue,
  dateFilterDays,
  describeDateFilter,
  isWholeDateFilter,
} from "../../lib/date-conditions.js";
import { formatDate, formatDateRange } from "../../lib/date-format.js";
import { isPlainDate, orderDateRange, type PlainDate } from "../../lib/date-utils.js";
import type { InstantLike, TimeZoneId } from "../../lib/time-zone.js";
import { Button } from "./button.js";
import { DateField } from "./date-field.js";
import { DateRangeField } from "./date-range-field.js";
import { NumberField } from "./number-field.js";
import { Popover, PopoverContent, type PopoverContentProps, PopoverTrigger } from "./popover.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.js";

/** The words. `is`, `before` and the like are the sentence on the button, as in describeDateFilter. */
export interface DateFilterLabels
  extends DateFilterSentences,
    Pick<DateLabels, "startDate" | "endDate" | "clear" | "apply"> {
  /** What the list of conditions calls them. Default "is", "is before", "is in the last" and so on. */
  operators: { [Name in DateFilterOperator]?: string | undefined };
  /** Stands behind the name while there is no condition. Default "any". */
  any: string;
  /** The button that takes the condition away. Default "Clear Created". */
  clearFilter: (label: string) => string;
  /** The names of the controls. Default "Condition", "Date", "Number" and "Unit". */
  condition: string;
  date: string;
  amount: string;
  unit: string;
  /** What is matched, below the controls. Default "Only 24 December 2026". */
  only: (date: string) => string;
  /** Default "Up to 23 December 2026". */
  upTo: (date: string) => string;
  /** Default "From 25 December 2026". */
  from: (date: string) => string;
  /** Default "18 – 24 December 2026", as it is written already. */
  within: (range: string) => string;
  /** Default "Only those without a date". */
  withoutDate: string;
  /** Default "Only those with a date". */
  withDate: string;
  /** While the condition isn't whole. Default "Fill this in to filter." */
  incomplete: string;
}

type OwnLabels = { [Name in keyof DateFilterLabels]?: DateFilterLabels[Name] | undefined };

const operatorNames: Record<DateFilterOperator, string> = {
  is: "is",
  before: "is before",
  after: "is after",
  between: "is between",
  last: "is in the last",
  next: "is in the next",
  older: "is longer ago than",
  empty: "is empty",
  "not-empty": "is not empty",
};
const allOperators = Object.keys(operatorNames) as DateFilterOperator[];

const english = {
  any: "any",
  clearFilter: (label) => `Clear ${label}`,
  condition: "Condition",
  date: "Date",
  amount: "Number",
  unit: "Unit",
  only: (date) => `Only ${date}`,
  upTo: (date) => `Up to ${date}`,
  from: (date) => `From ${date}`,
  within: (range) => range,
  withoutDate: "Only those without a date",
  withDate: "Only those with a date",
  incomplete: "Fill this in to filter.",
} satisfies OwnLabels;

/** The container is what its lists, and the form of DateFilter, are rendered into. Default: the page's body. */
interface SharedProps extends Pick<BasePopover.Portal.Props, "container"> {
  /** The condition, when you keep it yourself. `null` is none. */
  value?: DateFilterValue | null | undefined;
  /** The condition at the start, when you don't. Default `null`. */
  defaultValue?: DateFilterValue | null | undefined;
  /** Runs with a whole condition, as plain JSON, or with `null` when it is cleared. */
  onValueChange?: ((value: DateFilterValue | null) => void) | undefined;
  /** The conditions to choose from, in their order. Default: all nine. */
  operators?: readonly DateFilterOperator[] | undefined;
  /** The height of the controls: 32 or 40px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The language of dates and numbers. Default: the DateSettingsProvider's, else the reader's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Where it is today, for "in the last 7 days". Default: the DateSettingsProvider's, else where the reader is. */
  timeZone?: TimeZoneId | undefined;
  /** The time on the server, for what depends on today in its HTML. Default: the DateSettingsProvider's. */
  now?: InstantLike | undefined;
  /** Your own words. Those you leave out are English, or a DateSettingsProvider's. */
  labels?: OwnLabels | undefined;
}

export interface DateFilterContentOwnProps extends SharedProps {
  /** Names the group of controls: the column's name. Leave it out in a popover that has the name. */
  label?: string | undefined;
  /**
   * Tells each change at once and has no Apply button, for a panel that stays open. While the
   * condition isn't whole it tells `null`. Default `false`.
   */
  live?: boolean | undefined;
}

export type DateFilterContentProps = Omit<
  ComponentPropsWithoutRef<"div">,
  "children" | keyof DateFilterContentOwnProps
> &
  DateFilterContentOwnProps;

/** What stands in the controls. All of it is kept, so that another operator finds what still fits. */
interface Draft {
  operator: string;
  /** The day, and the start of "between". */
  date: PlainDate | null;
  end: PlainDate | null;
  amount: number | null;
  unit: DateFilterUnit;
}

const units: readonly DateFilterUnit[] = ["day", "week", "month", "year"];
const dayOr = (date: string | null | undefined) => (isPlainDate(date) ? date : null);

function draftOf(value: DateFilterValue | null, first: string): Draft {
  const { operator = first, date, start, end, amount, unit } = value ?? {};
  return {
    operator,
    date: dayOr(date) ?? dayOr(start),
    end: dayOr(end),
    // Most ask for a week, and a number is quicker to change than to begin.
    amount: amount ?? 7,
    unit: units.find((one) => one === unit) ?? "day",
  };
}

/** Only what the operator needs, so that what is saved holds nothing stale. */
function conditionOf({ operator, date, end, amount, unit }: Draft): DateFilterValue {
  if (operator === "is" || operator === "before" || operator === "after") return { operator, date };
  if (operator === "between") return { operator, ...orderDateRange({ start: date, end }) };
  if (operator === "empty" || operator === "not-empty") return { operator };
  return { operator, amount, unit };
}

/** Which of two days comes first says nothing here, so they change places and nobody is told off. */
function inOrder({ operator, date, end }: Draft): Pick<Draft, "date" | "end"> {
  return operator === "between" && date && end && end < date
    ? { date: end, end: date }
    : { date, end };
}

const isKnown = (operator: string): operator is DateFilterOperator =>
  (allOperators as string[]).includes(operator);

/** "days", as it stands behind a number in the reader's language. */
function unitName(unit: DateFilterUnit, amount: number, locale: Intl.LocalesArgument): string {
  const parts = new Intl.NumberFormat(locale, {
    style: "unit",
    unit,
    unitDisplay: "long",
  }).formatToParts(amount);
  return parts.find(({ type }) => type === "unit")?.value ?? unit;
}

/**
 * The form of Date Filter by itself, for a side panel or a popover of your own: a condition, what it
 * needs, and in words what is matched. Every other prop goes to the element around it.
 */
export const DateFilterContent = forwardRef<HTMLDivElement, DateFilterContentProps>(
  function DateFilterContent(
    {
      value: ownValue,
      defaultValue = null,
      onValueChange,
      operators = allOperators,
      size = "md",
      locale: ownLocale,
      timeZone: ownZone,
      now: ownNow,
      labels,
      label,
      live = false,
      container,
      className,
      onKeyDown,
      ...props
    },
    forwardedRef,
  ) {
    const root = useRef<HTMLDivElement>(null);
    const sentenceId = useId();
    useImperativeHandle(forwardedRef, () => root.current as HTMLDivElement, []);
    const settings = useDateSettings({
      locale: ownLocale,
      timeZone: ownZone,
      now: ownNow,
      labels: { clear: labels?.clear, apply: labels?.apply },
    });
    const { locale } = settings;
    const today = useToday({ timeZone: settings.timeZone, now: settings.now });
    const words = { ...english, ...labels };
    const nameOf = (operator: string) =>
      isKnown(operator) ? (labels?.operators?.[operator] ?? operatorNames[operator]) : operator;

    const [value, setValue] = useControllableState<DateFilterValue | null>({
      value: ownValue,
      defaultValue,
      onValueChange,
    });
    const [first = "is"] = operators;
    const key = JSON.stringify(value);
    // `seen` is the condition the draft belongs to, and `told` one the owner may still send back.
    const [state, setState] = useState(() => ({
      draft: draftOf(value, first),
      seen: key,
      told: key,
    }));
    const [isRefused, setIsRefused] = useState(false);
    let { draft } = state;
    if (state.seen !== key) {
      // A condition that comes from elsewhere takes the place of what stands here.
      if (state.told !== key) draft = draftOf(value, first);
      setState({ draft, seen: key, told: key });
    }

    const { operator } = draft;
    // One that isn't known is left as it came.
    const next = isKnown(operator) ? conditionOf(draft) : value;
    const isWhole = !isKnown(operator) || isWholeDateFilter(next);
    // The line may have said it before, and wouldn't be heard again: the control tells it then.
    const isWrong = isRefused && !isWhole;
    const describedBy = isWrong ? sentenceId : undefined;

    const tell = (condition: DateFilterValue | null, shown: Draft) => {
      const told = JSON.stringify(condition);
      setState({ ...state, draft: shown, seen: key, told });
      return told !== key;
    };
    const change = (part: Partial<Draft>) => {
      const changed = { ...draft, ...part };
      setIsRefused(false);
      if (!live) return setState({ ...state, draft: changed, seen: key });
      const wanted = isKnown(changed.operator) ? conditionOf(changed) : value;
      const told = !isKnown(changed.operator) || isWholeDateFilter(wanted) ? wanted : null;
      if (tell(told, changed)) setValue(told);
    };
    // The same condition once more is told too: a popover around it closes then.
    const settle = (condition: DateFilterValue | null, shown: Draft) => {
      setIsRefused(false);
      if (tell(condition, shown)) setValue(condition);
      else onValueChange?.(value);
    };
    const apply = () => {
      if (isWhole) return settle(next, isKnown(operator) ? { ...draft, ...inOrder(draft) } : draft);
      setIsRefused(true);
      const inputs = Array.from(
        root.current?.querySelectorAll<HTMLInputElement>(
          "[data-date-segment], [data-slot=number-field-input]",
        ) ?? [],
      );
      (inputs.find((input) => input.value === "") ?? inputs[0])?.focus();
    };

    const sentence = (): string => {
      if (!isKnown(operator)) return "";
      if (!isWhole) return words.incomplete ?? english.incomplete;
      if (operator === "empty") return words.withoutDate ?? english.withoutDate;
      if (operator === "not-empty") return words.withDate ?? english.withDate;
      // On a server that wasn't told the time, "the last 7 days" are not known yet.
      const isRelative = operator === "last" || operator === "next" || operator === "older";
      const days =
        today || !isRelative ? dateFilterDays(next, { today: today ?? "2000-01-01" }) : null;
      if (!days) return "";
      const { start, end } = days;
      const write = (date: PlainDate) => formatDate(date, { locale, dateStyle: "long" });
      if (start && start === end) return (words.only ?? english.only)(write(start));
      if (start && end) {
        return (words.within ?? english.within)(
          formatDateRange(days, { locale, dateStyle: "long" }),
        );
      }
      return end
        ? (words.upTo ?? english.upTo)(write(end))
        : (words.from ?? english.from)(write(start ?? ""));
    };

    const options = [...new Set([...operators, operator])].map((one) => ({
      value: one as string,
      label: nameOf(one),
    }));
    const unitOptions = units.map((unit) => ({
      value: unit,
      label: unitName(unit, draft.amount ?? 2, locale),
    }));
    const shared = { size, locale } as const;

    return (
      // biome-ignore lint/a11y/useSemanticElements: a fieldset has a look and a smallest width of its own
      <div
        role="group"
        aria-label={label}
        {...props}
        ref={root}
        data-slot="date-filter-content"
        data-size={size}
        className={cn("relative flex min-w-0 flex-col gap-3", className)}
        onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
          onKeyDown?.(event);
          const isTyping = (event.target as Element).matches("input");
          if (event.key !== "Enter" || !isTyping || event.nativeEvent.isComposing || live) return;
          event.preventDefault();
          apply();
        }}
      >
        <Select
          items={options}
          value={operator}
          onValueChange={(chosen) => chosen && change({ operator: chosen })}
        >
          <SelectTrigger size={size} aria-label={words.condition ?? english.condition}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false} container={container}>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {(operator === "is" || operator === "before" || operator === "after") && (
          <DateField
            {...shared}
            aria-label={words.date ?? english.date}
            invalid={isWrong}
            aria-describedby={describedBy}
            value={draft.date}
            onValueChange={(date) => change({ date })}
          />
        )}
        {operator === "between" && (
          <DateRangeField
            {...shared}
            aria-label={nameOf(operator)}
            invalid={isWrong}
            aria-describedby={describedBy}
            labels={{ startDate: labels?.startDate, endDate: labels?.endDate }}
            allowOpen
            value={{ start: draft.date, end: draft.end }}
            onValueChange={(range) =>
              change({ date: range?.start ?? null, end: range?.end ?? null })
            }
            onInvalid={(reason) => reason === "reversed" && change(inOrder(draft))}
          />
        )}
        {(operator === "last" || operator === "next" || operator === "older") && (
          // Below each other in a narrow panel, where the amount would be cut.
          <div data-slot="date-filter-period" className="flex flex-wrap gap-2">
            <NumberField
              {...shared}
              className="min-w-[min(8rem,100%)] flex-1"
              aria-label={words.amount ?? english.amount}
              aria-invalid={isWrong || undefined}
              aria-describedby={describedBy}
              min={1}
              max={9999}
              format={{ maximumFractionDigits: 0, useGrouping: false }}
              value={draft.amount}
              onValueChange={(amount) => change({ amount })}
            />
            <Select
              items={unitOptions}
              value={draft.unit}
              onValueChange={(unit) => unit && change({ unit })}
            >
              <SelectTrigger
                size={size}
                className="w-auto min-w-[min(7rem,100%)] flex-1"
                aria-label={words.unit ?? english.unit}
              >
                <SelectValue suppressHydrationWarning />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false} container={container}>
                {unitOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <p
          id={sentenceId}
          role="status"
          data-slot="date-filter-matches"
          className={cn(
            "min-h-5 wrap-break-word text-muted-foreground text-sm",
            isWrong && "text-destructive",
          )}
        >
          {/* A range that begins with a digit would be torn apart on a page of the other direction. */}
          <bdi suppressHydrationWarning>{sentence()}</bdi>
        </p>
        <div data-slot="date-filter-actions" className="flex flex-wrap justify-end gap-2">
          <Button size="sm" variant="ghost" onClick={() => settle(null, draftOf(null, first))}>
            {settings.labels.clear}
          </Button>
          {!live && (
            <Button size="sm" onClick={apply}>
              {settings.labels.apply}
            </Button>
          )}
        </div>
      </div>
    );
  },
);

export interface DateFilterOwnProps extends SharedProps {
  /** The name of the column or the property: "Created". */
  label: string;
  /** Takes the filter out of use. What is set stays. Default `false`. */
  disabled?: boolean | undefined;
  /** Whether the form is open, when you control it. */
  open?: boolean | undefined;
  /** Whether it is open at the start. Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Runs when it opens or closes. */
  onOpenChange?: BasePopover.Root.Props["onOpenChange"] | undefined;
  /** Which side of the button it opens on. Default `"bottom"`. */
  side?: PopoverContentProps["side"] | undefined;
  /** How it lines up with the button. Default `"start"`. */
  align?: PopoverContentProps["align"] | undefined;
}

export type DateFilterProps = Omit<
  ComponentPropsWithoutRef<"button">,
  "children" | keyof DateFilterOwnProps
> &
  DateFilterOwnProps;

const triggerClasses = [
  "inline-flex min-w-0 max-w-full cursor-(--glowyx-cursor-action,pointer) select-none items-center gap-1.5 rounded-full border text-sm",
  "transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
  "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-50",
  "forced-colors:disabled:border-[GrayText] forced-colors:disabled:text-[GrayText] forced-colors:disabled:opacity-100",
  "[&_svg]:pointer-events-none [&_svg]:size-3.5 [&_svg]:shrink-0",
];

const triggerLook = {
  empty:
    "border-dashed border-input bg-background text-muted-foreground enabled:hover:bg-muted enabled:hover:text-foreground data-popup-open:bg-muted data-popup-open:text-foreground",
  set: "border-primary bg-[color-mix(in_oklab,var(--primary)_12%,var(--background))] text-foreground enabled:hover:bg-[color-mix(in_oklab,var(--primary)_18%,var(--background))]",
};

const triggerSize = {
  sm: { box: "h-8 ps-3 pe-2.5", room: "pe-8", clear: "end-1" },
  md: { box: "h-10 ps-4 pe-3", room: "pe-10", clear: "end-2" },
};

/**
 * The date condition of a table's column, as a button that says it and opens a small form. It filters
 * nothing by itself: give its value to `matchesDateFilter`, or to `dateFilterRange` for a query.
 * `className` styles the element around it; `ref` and every other prop go to the button.
 */
export const DateFilter = forwardRef<HTMLButtonElement, DateFilterProps>(function DateFilter(
  {
    label,
    value: ownValue,
    defaultValue = null,
    onValueChange,
    operators,
    size = "md",
    locale: ownLocale,
    timeZone,
    now,
    labels,
    disabled = false,
    open: ownOpen,
    defaultOpen = false,
    onOpenChange,
    side,
    align = "start",
    container,
    className,
    ...props
  },
  forwardedRef,
) {
  const trigger = useRef<HTMLButtonElement>(null);
  useImperativeHandle(forwardedRef, () => trigger.current as HTMLButtonElement, []);
  const { locale } = useDateSettings({ locale: ownLocale });
  const [value, setValue] = useControllableState<DateFilterValue | null>({
    value: ownValue,
    defaultValue,
    onValueChange,
  });
  const [openState, setOpenState] = useState(defaultOpen);
  const open = ownOpen ?? openState;
  const actions = useRef<BasePopover.Root.Actions | null>(null);

  const condition = describeDateFilter(value, { locale, dateStyle: "medium", labels });
  const isSet = condition !== "";
  const look = triggerSize[size];
  return (
    <span
      data-slot="date-filter"
      data-size={size}
      data-set={isSet ? "" : undefined}
      className={cn("relative inline-flex min-w-0 max-w-full", className)}
    >
      <Popover
        open={open}
        actionsRef={actions}
        onOpenChange={(next, details) => {
          onOpenChange?.(next, details);
          if (!details.isCanceled) setOpenState(next);
        }}
      >
        <PopoverTrigger
          {...props}
          ref={trigger}
          disabled={disabled}
          data-slot="date-filter-trigger"
          className={cn(
            triggerClasses,
            triggerLook[isSet ? "set" : "empty"],
            look.box,
            isSet && look.room,
          )}
        >
          <span data-slot="date-filter-text" className="truncate">
            {isSet ? label : `${label}:`}{" "}
            <span
              data-slot="date-filter-condition"
              className={isSet ? "font-medium" : undefined}
              suppressHydrationWarning
            >
              {isSet ? condition : (labels?.any ?? english.any)}
            </span>
          </span>
          {!isSet && <ChevronDownIcon aria-hidden="true" />}
        </PopoverTrigger>
        <PopoverContent
          aria-label={label}
          side={side}
          align={align}
          container={container}
          className="w-(--glowyx-date-filter-width,--spacing(80))"
        >
          <DateFilterContent
            value={value}
            onValueChange={(next) => {
              if (JSON.stringify(next) !== JSON.stringify(value)) setValue(next);
              actions.current?.close();
            }}
            {...{ operators, size, timeZone, now, labels, container, locale: ownLocale }}
          />
        </PopoverContent>
      </Popover>
      {isSet && !disabled && (
        <button
          type="button"
          data-slot="date-filter-clear"
          aria-label={(labels?.clearFilter ?? english.clearFilter)(label)}
          className={cn(
            "absolute inset-y-0 my-auto inline-flex size-6 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-full text-muted-foreground",
            "transition-[color,background-color,box-shadow] duration-150 motion-reduce:transition-none",
            "hover:bg-foreground/12 hover:text-foreground",
            "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
            "[&_svg]:pointer-events-none [&_svg]:size-3.5 [&_svg]:shrink-0",
            look.clear,
          )}
          onClick={() => {
            setValue(null);
            // The button goes with the condition, and the focus would go with it.
            trigger.current?.focus();
          }}
        >
          <XIcon aria-hidden="true" />
        </button>
      )}
    </span>
  );
});
