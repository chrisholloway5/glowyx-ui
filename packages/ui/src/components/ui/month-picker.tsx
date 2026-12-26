"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import { CalendarIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  useContext,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  type DateLabels,
  type DateSettings,
  useDateSettings,
} from "../../hooks/use-date-settings.js";
import {
  FieldGroupInput,
  type FieldGroupValue,
  type UseFieldGroupOptions,
  useFieldGroup,
} from "../../hooks/use-field-group.js";
import { useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useToday } from "../../hooks/use-now.js";
import { formatDate, formatDateRange } from "../../lib/date-format.js";
import { type PeriodValue, periodOf, periodRange, shiftPeriod } from "../../lib/date-periods.js";
import { clampDate, type DateRange, orderDateRange } from "../../lib/date-utils.js";
import type { FieldSize } from "../../lib/field-styles.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { Button } from "./button.js";
import { DateField, type DateFieldProps } from "./date-field.js";
import {
  PickerContent,
  PickerFieldTrigger,
  type PickerForm,
  PickerOpener,
  PickerPartsProvider,
  type PickerTriggerProps,
  usePicker,
  usePickerField,
} from "./picker-parts.js";
import { Popover, type PopoverContentProps, type PopoverProps } from "./popover.js";

/** What is chosen: "2026-12", "2026-Q4" or "2026". */
export type MonthPickerUnit = "month" | "quarter" | "year";

export interface MonthPickerLabels
  extends Pick<
    DateLabels,
    "chooseYear" | "clear" | "nextYear" | "previousYear" | "range" | "selected" | "unavailable"
  > {
  /** The name of what opens the grid while nothing is chosen. Default "Choose a month". */
  choose: (unit: MonthPickerUnit) => string;
  /** The same with a value. Default "Change month, December 2026". */
  change: (unit: MonthPickerUnit, value: string) => string;
  /** Said after the first press of a range. Default "Start March 2026. Choose the last month." */
  chooseEnd: (unit: MonthPickerUnit, start: string) => string;
  /** Said behind the month, quarter or year that today is in. Default "this month". */
  current: (unit: MonthPickerUnit) => string;
  /** What a tile and a value show: "Q4", and with its year "Q4 2026". */
  quarter: (quarter: number, year?: string) => string;
  /** The same for screen readers. Default "Fourth quarter 2026". */
  quarterName: (quarter: number, year: string) => string;
  /** A year that doesn't begin in January. Default "2026/27". */
  fiscalYear: (first: string, last: string) => string;
  /** Default "Previous years". */
  previousYears: string;
  /** Default "Next years". */
  nextYears: string;
  /** Default "start of range". */
  rangeStart: string;
  /** Default "end of range". */
  rangeEnd: string;
}

const ordinals = ["First", "Second", "Third", "Fourth"];
const english = {
  choose: (unit) => `Choose a ${unit}`,
  change: (unit, value) => `Change ${unit}, ${value}`,
  chooseEnd: (unit, start) => `Start ${start}. Choose the last ${unit}.`,
  current: (unit) => `this ${unit}`,
  quarter: (quarter, year) => (year ? `Q${quarter} ${year}` : `Q${quarter}`),
  quarterName: (quarter, year) => `${ordinals[quarter - 1]} quarter ${year}`,
  fiscalYear: (first, last) => `${first}/${last.slice(-2)}`,
  previousYears: "Previous years",
  nextYears: "Next years",
  rangeStart: "start of range",
  rangeEnd: "end of range",
} satisfies Partial<MonthPickerLabels>;

/** One month, quarter or year. */
export interface MonthSingleChoice {
  /** Chooses a first and a last one. Default `false`. */
  range?: false | undefined;
  /** The value, when you keep it yourself: "2026-12", "2026-Q4" or "2026". `null` is empty. */
  value?: PeriodValue | null | undefined;
  /** What it starts with, and goes back to when the form resets. Default empty. */
  defaultValue?: PeriodValue | null | undefined;
  onValueChange?: ((value: PeriodValue | null) => void) | undefined;
  /** The name the value is submitted under. */
  name?: string | undefined;
  names?: undefined | undefined;
}

/** From one month, quarter or year to another. */
export interface MonthRangeChoice {
  range: true;
  /** The value, when you keep it yourself: both ends as "2026-12", "2026-Q4" or "2026". */
  value?: DateRange | null | undefined;
  /** What it starts with, and goes back to when the form resets. Default empty. */
  defaultValue?: DateRange | null | undefined;
  /** Called when both ends are chosen, the earlier one first. */
  onValueChange?: ((value: DateRange | null) => void) | undefined;
  /** The names the two ends are submitted under. */
  names?: readonly [start: string, end: string] | undefined;
  name?: undefined | undefined;
}

type MonthValue = PeriodValue | DateRange | null;

/** What MonthGrid and MonthPicker have in common. */
export interface MonthPickerOptions extends Pick<DateSettings, "locale" | "timeZone" | "now"> {
  /** What a tile is. Default `"month"`. */
  unit?: MonthPickerUnit | undefined;
  /** The first one allowed, as a month, a quarter, a year or a day. The month that a day is in can be chosen. */
  min?: string | null | undefined;
  /** The last one allowed. */
  max?: string | null | undefined;
  /** Rules out some of them. It gets a value such as "2026-12". A range doesn't run over one. */
  isDisabled?: ((value: PeriodValue) => boolean) | undefined;
  /**
   * The month in which quarters and years begin, 1 to 12. With 4, "2026-Q1" is April to June, and
   * the year is written 2026/27. Default 1.
   */
  fiscalYearStart?: number | undefined;
  /** The height of a tile, and of the field: 32, 40 or 44px. Default `"md"`. */
  size?: FieldSize | undefined;
  /** Refuses an empty value. Default `false`. */
  required?: boolean | undefined;
  /** Takes it out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** It can be read and submitted but not changed. Default `false`. */
  readOnly?: boolean | undefined;
  /** Marks it as wrong, whatever is in it. */
  invalid?: boolean | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** Your own words. Those you leave out are English, or a DateSettingsProvider's. */
  labels?: { [Name in keyof MonthPickerLabels]?: MonthPickerLabels[Name] | undefined } | undefined;
}

/** What is known of a tile that is drawn. */
export interface MonthGridItemState {
  /** It is chosen, or an end of the range. */
  selected: boolean;
  /** It lies between the two ends. */
  inRange: boolean;
  /** Today is in it. */
  current: boolean;
  /** It can't be chosen. */
  unavailable: boolean;
}

export interface MonthGridOwnProps {
  /** The year that is shown, such as "2026". Use with `onYearChange`. */
  year?: string | undefined;
  /** The year at the start. Default: that of the value, else this one, or the nearest allowed. */
  defaultYear?: string | undefined;
  /** Runs when another year is to be shown. */
  onYearChange?: ((year: string) => void) | undefined;
  /** What stands under the name in a tile, such as a sum. It has one short line. */
  renderItem?: ((value: PeriodValue, state: MonthGridItemState) => ReactNode) | undefined;
  /** Said behind the name of a tile: what `renderItem` shows, or why it can't be chosen. */
  getItemDescription?: ((value: PeriodValue) => string | undefined) | undefined;
  /** Tells each step of a range: with the first end alone, and with `null` when it is given up. */
  onDraftChange?: ((draft: DateRange | null) => void) | undefined;
}

type OwnNames = keyof MonthPickerOptions | keyof MonthSingleChoice | keyof MonthGridOwnProps;

export type MonthGridProps = MonthGridOwnProps &
  MonthPickerOptions &
  (MonthSingleChoice | MonthRangeChoice) &
  Omit<HTMLAttributes<HTMLDivElement>, OwnNames | "children">;

const rangeOf = (value: MonthValue): DateRange =>
  typeof value === "string"
    ? { start: value, end: value }
    : orderDateRange(value ?? { start: null, end: null });

const sameValue = (a: MonthValue, b: MonthValue) => {
  const [first, second] = [rangeOf(a), rangeOf(b)];
  return first.start === second.start && first.end === second.end;
};

const formValue = (value: MonthValue, isRange: boolean): FieldGroupValue => {
  const { start, end } = rangeOf(value);
  return isRange ? [start, end] : start;
};

const controlOf = (props: MonthPickerOptions & (MonthSingleChoice | MonthRangeChoice)) =>
  ({
    name: props.range ? props.names : props.name,
    required: props.required,
    disabled: props.disabled,
    readOnly: props.readOnly,
    invalid: props.invalid,
    form: props.form,
  }) satisfies PickerForm;

/** The words, and how months, quarters and years are written. */
function useMonthWords(options: MonthPickerOptions) {
  const { unit = "month", fiscalYearStart = 1, labels = {} } = options;
  const { chooseYear, clear, nextYear, previousYear, range, selected, unavailable } = labels;
  const settings = useDateSettings({
    locale: options.locale,
    timeZone: options.timeZone,
    now: options.now,
    labels: { chooseYear, clear, nextYear, previousYear, range, selected, unavailable },
  });
  const { locale } = settings;
  const own = Object.entries(labels).filter(([, label]) => label !== undefined);
  const words: MonthPickerLabels = {
    ...english,
    ...settings.labels,
    ...Object.fromEntries(own),
  };
  // Months stand in calendar years, whenever the books are closed.
  const periods = { fiscalYearStart: unit === "month" ? 1 : fiscalYearStart };
  const yearText = (year: string) => {
    const write = (value: string) =>
      formatDate(`${value}-01`, { locale, parts: { year: "numeric" } });
    const isWhole = periods.fiscalYearStart === 1;
    return isWhole ? write(year) : words.fiscalYear(write(year), write(shiftPeriod(year, 1)));
  };
  const monthText = (date: string, month: "long" | "short") =>
    formatDate(date.slice(0, 7), { locale, parts: { month } });
  const textOf = (value: PeriodValue) => {
    if (value.length === 4) return yearText(value);
    return value.includes("Q")
      ? words.quarter(Number(value.at(-1)), yearText(value.slice(0, 4)))
      : formatDate(value, { locale, dateStyle: "long" });
  };
  return {
    unit,
    settings,
    words,
    periods,
    yearText,
    monthText,
    textOf,
    /** In full, for screen readers: "First quarter 2026, January to March". */
    nameOf: (value: PeriodValue) => {
      if (!value.includes("Q")) return textOf(value);
      const { start, end } = periodRange(value, periods);
      const months = words.range(monthText(start, "long"), monthText(end, "long"));
      return `${words.quarterName(Number(value.at(-1)), yearText(value.slice(0, 4)))}, ${months}`;
    },
    /** What a field shows. */
    rangeText: (value: MonthValue) => {
      const { start, end } = rangeOf(value);
      if (!start || !end) return start || end ? textOf((start ?? end) as string) : "";
      if (start === end) return textOf(start);
      return unit === "month"
        ? formatDateRange({ start, end }, { locale, dateStyle: "long" })
        : `${textOf(start)} – ${textOf(end)}`;
    },
  };
}

interface MonthContextValue {
  options: MonthPickerOptions & { range?: boolean | undefined };
  value: MonthValue;
  setValue: (value: MonthValue) => void;
  close: () => void;
}

const MonthContext = createContext<MonthContextValue | null>(null);

function useMonthPicker(part: string): MonthContextValue {
  const picker = useContext(MonthContext);
  if (!picker) throw new Error(`Glowyx UI: ${part} must be inside a MonthPicker.`);
  return picker;
}

/** Twelve years together: 2016 to 2027. The format has room for the years 1 to 9999. */
function yearsAround(year: string): PeriodValue[] {
  const first = Math.min(Math.max(Math.floor(Number(year) / 12) * 12, 1), 9988);
  return Array.from({ length: 12 }, (_, i) => String(first + i).padStart(4, "0"));
}

const tilesOf = (unit: MonthPickerUnit, year: string): PeriodValue[] =>
  unit === "year"
    ? yearsAround(year)
    : unit === "quarter"
      ? [1, 2, 3, 4].map((quarter) => `${year}-Q${quarter}`)
      : Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`);

const sizeClasses: Record<FieldSize, string> = {
  sm: "w-(--glowyx-month-picker-width,--spacing(56)) text-[0.8125rem] [--glowyx-month-tile:var(--glowyx-month-picker-month-height,2rem)]",
  md: "w-(--glowyx-month-picker-width,--spacing(64)) text-sm [--glowyx-month-tile:var(--glowyx-month-picker-month-height,2.5rem)]",
  lg: "w-(--glowyx-month-picker-width,--spacing(76)) text-base [--glowyx-month-tile:var(--glowyx-month-picker-month-height,2.75rem)]",
};

const tileClasses = [
  "relative col-start-1 row-start-1 flex h-full min-h-(--glowyx-month-tile) w-full flex-col items-center justify-center gap-0.5 rounded-(--glowyx-month-picker-month-radius,--theme(--radius-md)) px-1 py-1.5",
  "cursor-(--glowyx-cursor-action,pointer) select-none border-0 bg-transparent text-center text-inherit [font:inherit] leading-tight wrap-anywhere",
  "transition-[color,background-color,box-shadow] duration-150 motion-reduce:transition-none",
  "focus-visible:z-10 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
  "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-50 forced-colors:disabled:text-[GrayText] forced-colors:disabled:opacity-100",
  // The keys and the focus still reach it.
  "aria-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) aria-disabled:opacity-50 forced-colors:aria-disabled:text-[GrayText] forced-colors:aria-disabled:opacity-100",
].join(" ");

const chosenTile = [
  "bg-(--glowyx-month-picker-fill,--theme(--color-primary)) text-primary-foreground [print-color-adjust:exact]",
  "shadow-[0_0_14px_-2px_color-mix(in_oklab,var(--glowyx-month-picker-fill,--theme(--color-primary))_calc(var(--glow-dark,0)*75%),transparent)]",
  "forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none",
].join(" ");

/** The band of a range, behind the tiles, from edge to edge of each row. */
const bandClasses = [
  "before:absolute before:inset-y-0.5 before:bg-(--glowyx-month-picker-fill,--theme(--color-primary))/12 before:content-['']",
  "first-of-type:before:rounded-s-(--glowyx-month-picker-month-radius,--theme(--radius-md)) last-of-type:before:rounded-e-(--glowyx-month-picker-month-radius,--theme(--radius-md))",
  "data-preview:before:border-(color:--glowyx-month-picker-fill,--theme(--color-primary))/60 data-preview:before:border-y data-preview:before:border-dashed",
  "forced-colors:before:border-[Highlight] forced-colors:before:border-y",
].join(" ");

interface MonthViewProps extends MonthGridOwnProps, Omit<HTMLAttributes<HTMLDivElement>, OwnNames> {
  options: MonthContextValue["options"];
  value: MonthValue;
  onChoose: (value: MonthValue) => void;
  /** A press on the chosen one takes it away again. */
  canEmpty: boolean;
  forwardedRef: ForwardedRef<HTMLDivElement>;
}

function MonthView({
  options,
  value,
  onChoose,
  canEmpty,
  forwardedRef,
  year: ownerYear,
  defaultYear,
  onYearChange,
  renderItem,
  getItemDescription,
  onDraftChange,
  className,
  children,
  onBlur,
  onKeyDown: ownKeyDown,
  ...props
}: MonthViewProps) {
  const { min, max, isDisabled, size = "md", disabled = false, readOnly = false } = options;
  const isRange = options.range === true;
  const { unit, settings, words, periods, yearText, monthText, textOf, nameOf, rangeText } =
    useMonthWords(options);
  const today = useToday({ timeZone: settings.timeZone, now: settings.now });
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwardedRef, () => root.current as HTMLDivElement, []);

  const { start, end } = rangeOf(value);
  const [ownYear, setOwnYear] = useState(() => defaultYear ?? (start ?? end)?.slice(0, 4) ?? null);
  const [jumping, setJumping] = useState(false);
  const [focused, setFocused] = useState<PeriodValue | null>(null);
  const [anchor, setAnchor] = useState<PeriodValue | null>(null);
  const [hovered, setHovered] = useState<PeriodValue | null>(null);
  const [message, setMessage] = useState("");
  /** What gets the focus as soon as it is drawn. */
  const waiting = useRef<string | null>(null);

  // A value from outside, such as the field beside the grid, brings its year along.
  const [seen, setSeen] = useState(value);
  if (!sameValue(seen, value)) {
    setSeen(value);
    const shown = start ?? end;
    if (shown) {
      setOwnYear(shown.slice(0, 4));
      setFocused(shown);
    }
  }

  const minDay = min ? periodRange(min, periods).start : null;
  const maxDay = max ? periodRange(max, periods).end : null;
  const now = today && clampDate(today, minDay, maxDay);
  const year = ownerYear ?? ownYear ?? (now && periodOf(now, "year", periods));

  // The years to jump to are a grid like the others.
  const kind = jumping ? "year" : unit;
  const columns = kind === "quarter" ? 2 : 3;
  const tiles = year ? tilesOf(kind, year) : [];
  const rows = Array.from({ length: tiles.length / columns }, (_, row) =>
    tiles.slice(row * columns, (row + 1) * columns),
  );
  const dates = (tile: PeriodValue) => periodRange(tile, periods);
  const isBeyond = (tile: PeriodValue) =>
    Boolean((minDay && dates(tile).end < minDay) || (maxDay && dates(tile).start > maxDay));
  const isOff = (tile: PeriodValue) => isBeyond(tile) || Boolean(!jumping && isDisabled?.(tile));
  /** Whether one that is ruled out lies on the way from the first end. */
  const isCutOff = (tile: PeriodValue) => {
    if (!anchor || !isDisabled || jumping) return false;
    const by = tile < anchor ? -1 : 1;
    for (let at = anchor; at !== tile; ) {
      const next = shiftPeriod(at, by, periods);
      if (next === at || isOff(next)) return true;
      at = next;
    }
    return false;
  };
  const isUnavailable = (tile: PeriodValue) => isOff(tile) || isCutOff(tile);
  const current = today && periodOf(today, kind, periods);

  const heading = !year
    ? ""
    : kind === "year"
      ? `${yearText(tiles[0] as string)} – ${yearText(tiles.at(-1) as string)}`
      : yearText(year);

  const tabStop =
    [focused, ...(jumping ? [year] : [start, end]), current].find(
      (tile) => tile && tiles.includes(tile) && !isBeyond(tile),
    ) ??
    tiles.find((tile) => !isBeyond(tile)) ??
    tiles[0];

  const showYear = (next: string) => {
    if (next === year) return;
    setOwnYear(next);
    onYearChange?.(next);
  };

  const focusWaiting = () => {
    const target = waiting.current && root.current?.querySelector<HTMLElement>(waiting.current);
    // A grid whose year is set from outside may draw the tile later.
    if (!target) return;
    waiting.current = null;
    const active = (target.getRootNode() as Document | ShadowRoot).activeElement;
    const isElsewhere =
      active && active !== target.ownerDocument.body && !root.current?.contains(active);
    if (!isElsewhere) target.focus();
  };
  useIsomorphicLayoutEffect(focusWaiting);

  const moveTo = (target: PeriodValue) => {
    const low = minDay && periodOf(minDay, kind, periods);
    const high = maxDay && periodOf(maxDay, kind, periods);
    const tile = clampDate(target, low, high);
    setFocused(tile);
    setMessage("");
    waiting.current = `[data-value="${tile}"]`;
    if (tiles.includes(tile)) focusWaiting();
    else showYear(tile.slice(0, 4));
  };

  const jump = (open: boolean) => {
    setJumping(open);
    setFocused(null);
    setMessage("");
    waiting.current = "[data-picker-start]";
  };

  const setDraft = (next: PeriodValue | null) => {
    setAnchor(next);
    setHovered(null);
    onDraftChange?.(next ? { start: next, end: null } : null);
  };

  const giveUp = useRef<(() => void) | null>(null);
  useEffect(() => {
    giveUp.current = anchor ? () => onDraftChange?.(null) : null;
  });
  // A popup that is closed takes the half range with it.
  useEffect(() => () => giveUp.current?.(), []);

  const press = (tile: PeriodValue) => {
    // Safari gives a pressed button no focus.
    if (!isBeyond(tile)) moveTo(tile);
    if (isUnavailable(tile)) return;
    if (jumping) {
      jump(false);
      showYear(tile);
    } else if (readOnly) {
      return;
    } else if (!isRange) {
      onChoose(canEmpty && tile === value ? null : tile);
    } else if (!anchor) {
      setDraft(tile);
      setMessage(words.chooseEnd(unit, textOf(tile)));
    } else {
      const chosen = orderDateRange({ start: anchor, end: tile });
      setAnchor(null);
      setHovered(null);
      setMessage(rangeText(chosen));
      // It is no news from outside: the year in view stays.
      setSeen(chosen);
      onChoose(chosen);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    ownKeyDown?.(event);
    const { key } = event;
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (key === "Escape") {
      if (!anchor && !jumping) return;
      // One step back. The next one closes the popup around it.
      event.stopPropagation();
      event.preventDefault();
      if (jumping) jump(false);
      else setDraft(null);
      return;
    }
    const tile = (event.target as HTMLElement).dataset.value;
    if (!tile) return;
    const isRtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const steps: Record<string, number> = {
      ArrowLeft: isRtl ? 1 : -1,
      ArrowRight: isRtl ? -1 : 1,
      ArrowUp: -columns,
      ArrowDown: columns,
      Home: -tiles.indexOf(tile),
      End: tiles.length - 1 - tiles.indexOf(tile),
      PageUp: -tiles.length,
      PageDown: tiles.length,
    };
    const step = steps[key];
    if (step === undefined) return;
    event.preventDefault();
    moveTo(shiftPeriod(tile, step, periods));
  };

  const goTo = (by: -1 | 1) => {
    const edge = tiles.at(by < 0 ? 0 : -1);
    const isLast =
      !year ||
      !edge ||
      Boolean(by < 0 ? minDay && dates(edge).start <= minDay : maxDay && dates(edge).end >= maxDay);
    const isBlock = kind === "year";
    return {
      label:
        by < 0
          ? isBlock
            ? words.previousYears
            : words.previousYear
          : isBlock
            ? words.nextYears
            : words.nextYear,
      disabled: disabled || isLast,
      go: () => {
        if (isLast) return;
        const next = shiftPeriod(year, isBlock ? by * 12 : by, periods);
        waiting.current = null;
        showYear(next);
        const last = tilesOf(kind, next);
        setMessage(
          isBlock
            ? words.range(yearText(last[0] as string), yearText(last.at(-1) as string))
            : yearText(next),
        );
      },
    };
  };

  /** The range that is drawn: what is chosen, or what a press would choose. */
  const drawn = anchor
    ? orderDateRange({ start: anchor, end: hovered ?? anchor })
    : isRange
      ? { start, end }
      : { start: null, end: null };

  const drawTile = (tile: PeriodValue) => {
    const isEnd = !jumping && (tile === drawn.start || tile === drawn.end);
    const inRange = Boolean(
      !jumping && drawn.start && drawn.end && tile > drawn.start && tile < drawn.end,
    );
    const selected = jumping
      ? tile === year
      : isRange
        ? anchor
          ? tile === anchor
          : isEnd
        : tile === value;
    const isBand = isEnd && drawn.start !== drawn.end && Boolean(drawn.start && drawn.end);
    const unavailable = isUnavailable(tile);
    const state = { selected, inRange: inRange && !anchor, current: tile === current, unavailable };
    const description = jumping ? undefined : getItemDescription?.(tile);
    const below = jumping ? null : renderItem?.(tile, state);
    const choice =
      isRange && !jumping && drawn.start !== drawn.end
        ? isEnd && selected
          ? tile === drawn.start
            ? words.rangeStart
            : words.rangeEnd
          : inRange && !anchor && words.selected
        : selected && words.selected;
    const { start: from, end: to } = dates(tile);
    const text =
      tile.length === 4
        ? yearText(tile)
        : kind === "quarter"
          ? words.quarter(Number(tile.at(-1)))
          : monthText(tile, "short");
    const name = nameOf(tile);
    // Who speaks to the computer says what they see: "Jan".
    const isSaid = name.split(/[^\p{L}\p{N}]+/u).includes(text);
    const hasBelow = below != null && below !== false;
    // One without a note stands level with the others.
    const hasRoom = !jumping && renderItem !== undefined;
    const hasNotes = kind === "quarter" || hasRoom;
    const mark = state.current && (
      <span
        aria-hidden="true"
        data-slot="month-grid-mark"
        className={cn(
          "absolute size-1 rounded-full bg-current",
          selected ? "forced-colors:bg-[HighlightText]" : "forced-colors:bg-[CanvasText]",
          hasNotes
            ? "-end-2.5 top-1/2 -translate-y-1/2"
            : size === "sm"
              ? "bottom-0.5"
              : "bottom-1",
        )}
      />
    );
    return (
      // biome-ignore lint/a11y/useFocusableInteractive: the button in it has the focus
      // biome-ignore lint/a11y/useSemanticElements: cells of a table don't stretch the button in them
      <div
        key={tile}
        role="gridcell"
        data-slot="month-grid-cell"
        data-selected={selected ? "" : undefined}
        data-in-range={inRange ? "" : undefined}
        data-preview={anchor ? "" : undefined}
        aria-selected={selected || (inRange && !anchor) || undefined}
        aria-disabled={unavailable || undefined}
        className={cn(
          "relative grid p-0.5",
          (inRange || isBand) && bandClasses,
          inRange && "before:inset-x-0",
          isBand &&
            (tile === drawn.start
              ? "before:start-1/2 before:end-0 last-of-type:before:hidden"
              : "before:start-0 before:end-1/2 first-of-type:before:hidden"),
        )}
      >
        <button
          type="button"
          data-slot="month-grid-item"
          data-value={tile}
          {...(tile === tabStop && { "data-picker-start": "", "data-field-group-part": "" })}
          disabled={disabled}
          tabIndex={tile === tabStop ? 0 : -1}
          aria-label={[
            !isSaid && text,
            name,
            state.current && words.current(kind),
            choice,
            unavailable && !description && words.unavailable,
            description,
          ]
            .filter(Boolean)
            .join(", ")}
          aria-current={state.current ? "date" : undefined}
          // Not `disabled`: the keys walk over it, so that one learns that it is off.
          aria-disabled={unavailable || undefined}
          className={cn(
            tileClasses,
            kind === "quarter" && "min-h-[calc(var(--glowyx-month-tile)+1.25rem)]",
            hasNotes && "pb-6",
            kind === "quarter" && hasRoom && "pb-10",
            selected
              ? cn(
                  chosenTile,
                  // Not see-through: the band of a range is behind one half of it.
                  "disabled:bg-[color-mix(in_oklab,var(--glowyx-month-picker-fill,var(--primary))_50%,var(--background))] disabled:opacity-100",
                )
              : inRange
                ? "hover:not-disabled:not-aria-disabled:bg-(--glowyx-month-picker-fill,--theme(--color-primary))/12"
                : isBand
                  ? // Where the range would end. The band doesn't show through.
                    "bg-[color-mix(in_oklab,var(--glowyx-month-picker-fill,var(--primary))_24%,var(--background))] forced-colors:outline"
                  : "[:where(&:not(:disabled,[aria-disabled]))]:hover:bg-muted [:where(&:not(:disabled,[aria-disabled]))]:hover:forced-colors:outline",
            state.current && "font-semibold",
            state.current && !selected && "text-primary",
          )}
          onClick={() => press(tile)}
          onFocus={() => {
            setFocused(tile);
            // Or a grid that nobody has moved would follow midnight into the next year.
            if (year) setOwnYear(year);
            if (anchor && !unavailable) setHovered(tile);
          }}
          onPointerEnter={({ pointerType }) => {
            if (anchor && !unavailable && pointerType !== "touch") setHovered(tile);
          }}
          suppressHydrationWarning
        >
          <span
            data-slot="month-grid-label"
            className={cn(
              "relative max-w-full",
              // Ruled out by the app, unlike one beyond the limits.
              isOff(tile) && !isBeyond(tile) && "line-through",
            )}
            suppressHydrationWarning
          >
            {text}
            {hasNotes && mark}
          </span>
          {!hasNotes && mark}
        </button>
        {/* Not in the button, whose visible words are its name. */}
        {hasNotes && (
          <span
            data-slot="month-grid-notes"
            className={cn(
              "pointer-events-none z-10 col-start-1 row-start-1 flex min-w-0 flex-col self-end px-1 pb-1.5 text-center text-xs tabular-nums",
              selected
                ? "text-primary-foreground forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none"
                : "text-muted-foreground",
              (disabled || unavailable) &&
                "opacity-50 forced-colors:text-[GrayText] forced-colors:opacity-100",
            )}
          >
            {kind === "quarter" && (
              <span
                aria-hidden="true"
                data-slot="month-grid-months"
                className="truncate"
                suppressHydrationWarning
              >
                {monthText(from, "short")}–{monthText(to, "short")}
              </span>
            )}
            {hasBelow && (
              <span
                aria-hidden={description ? true : undefined}
                data-slot="month-grid-content"
                className="truncate"
              >
                {below}
              </span>
            )}
          </span>
        )}
      </div>
    );
  };

  const steps = [goTo(-1), goTo(1)];
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the keys of the buttons in it
    <div
      ref={root}
      data-slot="month-grid"
      data-size={size}
      data-disabled={disabled ? "" : undefined}
      onKeyDown={onKeyDown}
      onBlur={(event) => {
        onBlur?.(event);
        const { currentTarget, relatedTarget } = event;
        // Safari says "nowhere" when a button of the header is pressed.
        if (relatedTarget && !currentTarget.contains(relatedTarget) && anchor) setDraft(null);
      }}
      className={cn(
        "relative flex max-w-full flex-col gap-2 text-foreground",
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      <div data-slot="month-grid-header" className="flex min-h-8 items-center justify-end gap-x-2">
        <div data-slot="month-grid-caption" className="me-auto min-w-0 flex-1 font-medium">
          {unit === "year" ? (
            <span data-slot="month-grid-title" className="block ps-2" suppressHydrationWarning>
              {heading}
            </span>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              disabled={disabled || !year}
              aria-expanded={jumping}
              aria-label={`${heading}, ${words.chooseYear}`}
              className="max-w-full gap-1 px-2 text-[length:inherit] tabular-nums data-disabled:opacity-100"
              onClick={() => jump(!jumping)}
              suppressHydrationWarning
            >
              {heading}
              <ChevronDownIcon
                aria-hidden="true"
                data-slot="month-grid-chevron"
                className={cn(
                  "text-muted-foreground transition-transform duration-150 motion-reduce:transition-none",
                  jumping && "rotate-180",
                )}
              />
            </Button>
          )}
        </div>
        <div data-slot="month-grid-steps" className="flex shrink-0">
          {/* eslint-disable-next-line -- it wants what an earlier render or an event left there */}
          {steps.map(({ label, disabled: isLast, go }, index) => (
            <Button
              key={index === 0 ? "previous" : "next"}
              variant="ghost"
              size="icon-sm"
              aria-label={label}
              // The last press switches the button off, and it keeps the focus.
              disabled={isLast}
              focusableWhenDisabled={!disabled}
              onClick={go}
            >
              {index === 0 ? (
                <ChevronLeftIcon
                  data-slot="month-grid-step-icon"
                  aria-hidden="true"
                  className="rtl:rotate-180"
                />
              ) : (
                <ChevronRightIcon
                  data-slot="month-grid-step-icon"
                  aria-hidden="true"
                  className="rtl:rotate-180"
                />
              )}
            </Button>
          ))}
        </div>
      </div>
      {/* biome-ignore lint/a11y/useSemanticElements: rows of a table don't stretch the buttons in them */}
      <div
        role="grid"
        data-slot="month-grid-tiles"
        aria-label={heading || undefined}
        aria-busy={year ? undefined : true}
        aria-multiselectable={isRange || undefined}
        aria-readonly={readOnly || undefined}
        aria-disabled={disabled || undefined}
        onPointerLeave={() => setHovered(null)}
        className={cn(
          "flex flex-col",
          kind === "quarter"
            ? "min-h-[calc((var(--glowyx-month-tile)+1.5rem)*2)]"
            : "min-h-[calc((var(--glowyx-month-tile)+0.25rem)*4)]",
        )}
        suppressHydrationWarning
      >
        {rows.map((row) => (
          // biome-ignore lint/a11y/useFocusableInteractive: a tile in it has the focus
          // biome-ignore lint/a11y/useSemanticElements: the same
          <div
            key={row[0]}
            role="row"
            data-slot="month-grid-row"
            className={cn("grid", columns === 2 ? "grid-cols-2" : "grid-cols-3")}
          >
            {row.map(drawTile)}
          </div>
        ))}
      </div>
      {/* The arrow keys move the focus, which is said by itself. */}
      <span aria-live="polite" data-slot="month-grid-status" className="sr-only">
        {message}
      </span>
      {children}
    </div>
  );
}

/** What says what can be chosen, and what is the grid's own. */
function splitProps(props: MonthGridProps) {
  const { unit, range, min, max, isDisabled, fiscalYearStart, size, labels, ...rest } = props;
  const { locale, timeZone, now, readOnly, disabled, ...others } = rest;
  /* eslint-disable @typescript-eslint/no-unused-vars -- they are only kept out of the rest */
  const {
    value: _,
    defaultValue,
    onValueChange,
    name,
    names,
    required,
    invalid,
    form,
    ...view
  } = others;
  /* eslint-enable @typescript-eslint/no-unused-vars */
  return {
    options: {
      ...{ unit, range, min, max, isDisabled, fiscalYearStart, size, labels },
      ...{ locale, timeZone, now, readOnly, disabled },
    },
    view,
  };
}

/** A grid in the page: it holds its value and is one control of its Field and form. */
const GridAlone = forwardRef<HTMLDivElement, MonthGridProps>(function GridAlone(props, ref) {
  const { value: ownValue, defaultValue = null, onValueChange } = props;
  const { options, view } = splitProps(props);
  const [resets, setResets] = useState(0);
  const [value, setValue] = useResetValue<MonthValue>(resets, ownValue, defaultValue, sameValue);
  const group = useFieldGroup({
    ...(controlOf(props) as UseFieldGroupOptions),
    value: formValue(value, props.range === true) as string | null,
  });
  if (group.resets !== resets) setResets(group.resets);
  return (
    <MonthView
      {...mergeProps<"div">(group.rootProps, view as HTMLAttributes<HTMLDivElement>)}
      forwardedRef={ref}
      options={{ ...options, disabled: group.disabled }}
      value={value}
      onChoose={(next) => {
        setValue(next);
        (onValueChange as ((value: MonthValue) => void) | undefined)?.(next);
      }}
      canEmpty={!props.required}
    >
      <FieldGroupInput {...group.inputProps} />
    </MonthView>
  );
});

/**
 * The tiles of a year, or of twelve years, to choose one from, or a first and a last one. In a
 * MonthPicker it takes the value, the unit and the limits from there. Name it with `aria-label`, or
 * put a Field around it.
 */
export const MonthGrid = forwardRef<HTMLDivElement, MonthGridProps>(function MonthGrid(props, ref) {
  const picker = useContext(MonthContext);
  if (!picker) return <GridAlone ref={ref} {...props} />;
  return (
    <MonthView
      {...splitProps(props).view}
      forwardedRef={ref}
      options={picker.options}
      value={picker.value}
      onChoose={(next) => {
        picker.setValue(next);
        picker.close();
      }}
      canEmpty={false}
    />
  );
});

export type MonthPickerProps = MonthPickerOptions &
  (MonthSingleChoice | MonthRangeChoice) &
  Pick<PopoverProps, "open" | "defaultOpen" | "onOpenChange"> & {
    /** A MonthPickerField or a MonthPickerTrigger, and the MonthPickerContent. */
    children?: ReactNode | undefined;
  };

/** A month, a quarter or a year in a field, with a grid to choose it from. It draws no element. */
export function MonthPicker(props: MonthPickerProps) {
  const { children, open, defaultOpen, onOpenChange, ...options } = props;
  const { value, setValue, parts, popoverProps } = usePicker<MonthValue>({
    value: options.value,
    defaultValue: options.defaultValue ?? null,
    onValueChange: options.onValueChange as ((value: MonthValue) => void) | undefined,
    onOpenChange,
    same: sameValue,
  });
  return (
    <MonthContext.Provider value={{ options, value, setValue, close: parts.close }}>
      <PickerPartsProvider value={parts}>
        <Popover open={open} defaultOpen={defaultOpen} {...popoverProps}>
          {children}
        </Popover>
      </PickerPartsProvider>
    </MonthContext.Provider>
  );
}

export type MonthPickerFieldProps = Omit<
  DateFieldProps,
  | keyof MonthPickerOptions
  | "defaultValue"
  | "granularity"
  | "hourCycle"
  | "isDateDisabled"
  | "minuteStep"
  | "name"
  | "onValueChange"
  | "value"
> &
  Pick<DateFieldProps, "labels">;

/** A month to type, with a button that opens the grid. It takes DateField's other props. */
export const MonthPickerField = forwardRef<HTMLDivElement, MonthPickerFieldProps>(
  function MonthPickerField({ labels, suffix, onBlur, onKeyDown, ...props }, forwardedRef) {
    const { options, value, setValue } = useMonthPicker("MonthPickerField");
    const { unit, words, rangeText } = useMonthWords(options);
    if (unit !== "month" || options.range) {
      throw new Error(
        "Glowyx UI: MonthPickerField types a single month. For quarters, years and ranges take MonthPickerTrigger.",
      );
    }
    const field = usePickerField(forwardedRef);
    const { min, max, isDisabled, locale, size = "md", disabled = false, readOnly } = options;
    const { name, required, invalid, form } = controlOf(options as MonthPickerOptions);
    const text = rangeText(value);
    return (
      <DateField
        {...props}
        {...{ locale, size, disabled, readOnly, required, invalid, form }}
        name={name as string | undefined}
        // eslint-disable-next-line -- it wants what an earlier render or an event left there
        ref={field.ref}
        granularity="month"
        value={value as string | null}
        onValueChange={setValue}
        // The month that a day is in counts whole.
        min={min && periodRange(min).start.slice(0, 7)}
        max={max && periodRange(max).end.slice(0, 7)}
        isDateDisabled={isDisabled}
        labels={{
          ...labels,
          clear: labels?.clear ?? words.clear,
          unavailable: labels?.unavailable ?? "This month isn't available.",
        }}
        suffix={
          <>
            {suffix}
            <PickerOpener
              slot="month-picker-opener"
              label={text ? words.change(unit, text) : words.choose(unit)}
              size={size}
              disabled={disabled || readOnly === true}
            >
              <CalendarIcon aria-hidden="true" />
            </PickerOpener>
          </>
        }
        onBlur={(event) => {
          onBlur?.(event);
          field.onBlur(event);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          field.onKeyDown(event);
        }}
      />
    );
  },
);

export type MonthPickerTriggerProps = PickerTriggerProps;

/** A button that looks like a select, shows the value and opens the grid. `className` styles its frame. */
export const MonthPickerTrigger = forwardRef<HTMLButtonElement, MonthPickerTriggerProps>(
  function MonthPickerTrigger({ placeholder, icon, ...props }, ref) {
    const { options, value, setValue } = useMonthPicker("MonthPickerTrigger");
    const { unit, words, rangeText } = useMonthWords(options);
    return (
      <PickerFieldTrigger
        size={options.size}
        {...props}
        ref={ref}
        slot="month-picker-trigger"
        control={controlOf(options as MonthPickerOptions)}
        value={formValue(value, options.range === true)}
        text={rangeText(value)}
        placeholder={placeholder ?? words.choose(unit)}
        icon={icon === undefined ? <CalendarIcon /> : icon}
        clearLabel={words.clear}
        onClear={() => setValue(null)}
      />
    );
  },
);

export type MonthPickerContentProps = PopoverContentProps;

/** The popup. Without children it holds a MonthGrid. */
export const MonthPickerContent = forwardRef<HTMLDivElement, MonthPickerContentProps>(
  function MonthPickerContent({ children, className, ...props }, ref) {
    const { options } = useMonthPicker("MonthPickerContent");
    const { unit, words } = useMonthWords(options);
    return (
      <PickerContent
        ref={ref}
        aria-label={words.choose(unit)}
        className={mergeClassName("w-auto p-3", className)}
        {...props}
      >
        {children ?? <MonthGrid />}
      </PickerContent>
    );
  },
);
