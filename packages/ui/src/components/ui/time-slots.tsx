"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { Toggle as BaseToggle } from "@base-ui/react/toggle";
import { ToggleGroup as BaseToggleGroup } from "@base-ui/react/toggle-group";
import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { formatDate, formatTimeOfDay, type HourCycle } from "../../lib/date-format.js";
import { directionOf } from "../../lib/date-segments.js";
import type { PlainDate, PlainDateTime } from "../../lib/date-utils.js";
import type { FieldSize } from "../../lib/field-styles.js";
import {
  epochOf,
  type TimeZoneId,
  timeZoneLabel,
  toInstant,
  toWallTime,
} from "../../lib/time-zone.js";
import { Button, type ButtonProps } from "./button.js";
import { FormValue } from "./form-value.js";

export interface TimeSlotsLabels {
  /** Names the times. Default "Times on Thursday 24 December". */
  times: (date: string) => string;
  /** Before noon. Default "Morning". */
  morning: string;
  /** From noon on. Default "Afternoon". */
  afternoon: string;
  /** From 17:00 on. Default "Evening". */
  evening: string;
  /** Places left. Default "2 left". */
  left: (seats: number) => string;
  /** Said behind a time that is taken. Default "taken". */
  taken: string;
  /** When a chosen time is taken in the meantime. Default "14:00 was just taken. Choose another time." */
  gone: (times: string, count: number) => string;
  /** Said when times have loaded. Default "12 free times". */
  count: (count: number) => string;
  /** Default "Loading times". */
  loading: string;
  /** Default "No free times on Thursday 24 December." */
  empty: (date: string) => string;
  /** Default "Next free time". */
  findNext: string;
  /** Default "The times could not be loaded." */
  error: string;
  /** Default "Try again". */
  retry: string;
  /** Default "Confirm". */
  confirm: string;
}

const english: TimeSlotsLabels = {
  times: (date) => `Times on ${date}`,
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
  left: (seats) => `${seats} left`,
  taken: "taken",
  gone: (times, count) =>
    `${times} ${count === 1 ? "was" : "were"} just taken. Choose another time.`,
  count: (count) => (count === 1 ? "1 free time" : `${count} free times`),
  loading: "Loading times",
  empty: (date) => `No free times on ${date}.`,
  findNext: "Next free time",
  error: "The times could not be loaded.",
  retry: "Try again",
  confirm: "Confirm",
};

export interface TimeSlotOption {
  /** The moment it starts, such as `"2026-12-24T14:00:00Z"`. */
  start: string;
  /** The moment it ends, which is written behind the start. */
  end?: string | undefined;
  /** It is taken. */
  disabled?: boolean | undefined;
  /** A few words below the time, such as "with Dr Osei". */
  note?: string | undefined;
  /** Places left, written below the time. With `0` it is taken. */
  seats?: number | undefined;
}

export type TimeSlotsLayout = "grid" | "list" | "row";

export interface TimeSlotsOwnProps {
  /** The day that the times are for, such as `"2026-12-24"`. A time on another day gets its weekday. */
  date: PlainDate;
  /** The times as moments: `"2026-12-24T14:00:00Z"`, or objects. `null` while they load. */
  slots?: readonly (string | TimeSlotOption)[] | null | undefined;
  /** Whose clock the times are written in. Default: that of DateSettingsProvider, else the visitor's. */
  timeZone?: TimeZoneId | undefined;
  /** Default: that of DateSettingsProvider, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** 12 for AM and PM, or 24. Default: the locale's. */
  hourCycle?: HourCycle | undefined;
  /**
   * In parts of the day, or by the name that a function gives. Default: parts of the day for more than
   * eight times, except in a row.
   */
  group?:
    | "none"
    | "part-of-day"
    | ((slot: TimeSlotOption, time: PlainDateTime) => string)
    | undefined;
  /** As many side by side as fit, one below the other, or a row that scrolls. Default `"grid"`. */
  layout?: TimeSlotsLayout | undefined;
  /** The height: 32, 40 or 44px. Default `"md"`. */
  size?: FieldSize | undefined;
  /** Keeps taken times in their place, struck through. Default `false`: they are left out. */
  showTaken?: boolean | undefined;
  /** Draws grey tiles, as high as the last times were. Default `false`. */
  loading?: boolean | undefined;
  /** What stands there without a free time. Default: a sentence with the day. */
  empty?: ReactNode | undefined;
  /** Adds a button to a day without a free time. With a promise it turns until that is done. */
  onFindNext?: (() => unknown) | undefined;
  /** What stands there when the times could not be loaded. `true` for a sentence of our own. */
  loadError?: ReactNode | undefined;
  /** Adds a button to `loadError`. With a promise it turns until that is done. */
  onRetry?: (() => unknown) | undefined;
  /** Sent with the form: the start of the time. In a Field, set it there. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** Holds the form back without a time. Default `false`. */
  required?: boolean | undefined;
  /** Takes it out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** The times can be read, and not changed. Default `false`. */
  readOnly?: boolean | undefined;
  /** Marks it as wrong. In a Field, use the Field's `invalid`. */
  invalid?: boolean | undefined;
  /** Your own words. */
  labels?: { [Name in keyof TimeSlotsLabels]?: TimeSlotsLabels[Name] | undefined } | undefined;
  /** Your own TimeSlotGroups and TimeSlots, in place of those made of `slots`. */
  children?: ReactNode | undefined;
}

/** One time, which is the default, or several. */
export type TimeSlotsSelection =
  | {
      multiple?: false | undefined;
      /** The start of the chosen time, when you keep it yourself. */
      value?: string | null | undefined;
      /** What it starts with, and goes back to when the form resets. */
      defaultValue?: string | null | undefined;
      /** Called with the start as `slots` has it, and with `null` when the chosen time is taken. */
      onValueChange?: ((value: string | null) => void) | undefined;
      /** Puts a button beside the chosen time. With a promise it turns until that is done. */
      onConfirm?: ((value: string) => unknown) | undefined;
    }
  | {
      multiple: true;
      value?: readonly string[] | undefined;
      defaultValue?: readonly string[] | undefined;
      /** Called with the starts, the earliest first. */
      onValueChange?: ((value: string[]) => void) | undefined;
      onConfirm?: undefined | undefined;
    };

export type TimeSlotsProps = TimeSlotsOwnProps &
  TimeSlotsSelection &
  Omit<
    ComponentPropsWithoutRef<"div">,
    "children" | "defaultValue" | keyof TimeSlotsOwnProps | keyof TimeSlotsSelection
  >;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const said = new Set<string>();

function warn(message: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  if (said.has(message)) return;
  said.add(message);
  console.warn(`Glowyx UI: ${message}`);
}

interface Slot extends TimeSlotOption {
  at: number;
  isTaken: boolean;
}

const isTaken = ({ disabled, seats }: Pick<TimeSlotOption, "disabled" | "seats">) =>
  disabled === true || (seats !== undefined && seats <= 0);

/** In order, without what is no moment and without the second of two at one moment. */
function readSlots(slots: TimeSlotsOwnProps["slots"]): Slot[] {
  const found = new Map<number, Slot>();
  for (const each of slots ?? []) {
    const slot = typeof each === "string" ? { start: each } : each;
    try {
      const at = epochOf(slot.start);
      const read = { ...slot, at, isTaken: isTaken(slot) };
      // Two people may offer the same time, and one of them is free.
      if (found.get(at)?.isTaken !== false) found.set(at, read);
    } catch (error) {
      warn(`TimeSlots leaves out a time: ${(error as Error).message}`);
    }
  }
  return [...found.values()].sort((a, b) => a.at - b.at);
}

interface Clock {
  locale: Intl.LocalesArgument;
  timeZone: TimeZoneId;
  hourCycle: HourCycle;
}

/** "14:00", and "02:30 GMT+2" in the hour that the clock goes through twice. */
function writeTime(at: number, end: string | undefined, { timeZone, ...options }: Clock): string {
  const wall = toWallTime(at, timeZone);
  let text = formatTimeOfDay(wall, options);
  if (end) text += `–${formatTimeOfDay(toWallTime(end, timeZone), options)}`;
  // Clocks are put back by an hour, and by half of one on Lord Howe Island.
  const isTwice = [-60, -30, 30, 60].some(
    (minutes) => toWallTime(at + minutes * 60_000, timeZone) === wall,
  );
  return isTwice ? `${text} ${timeZoneLabel(at, timeZone, options.locale)}` : text;
}

const weekdayOf = (day: PlainDate, locale: Intl.LocalesArgument) =>
  formatDate(day, { locale, parts: { weekday: "long" } });

/** What stands below a time: "Friday · 2 left". */
const writeNotes = (
  { note, seats = 0 }: Pick<TimeSlotOption, "note" | "seats">,
  words: TimeSlotsLabels,
  day?: string | false,
) => [day, note, seats > 0 && words.left(seats)].filter(Boolean).join(" · ");

interface Shared extends Clock {
  layout: TimeSlotsLayout;
  size: FieldSize;
  multiple: boolean;
  readOnly: boolean;
  words: TimeSlotsLabels;
  chosen: string | null;
  /** The button beside the chosen time. */
  confirm: ReactNode;
  /** Draws a grey place of the same size. */
  isGhost: boolean;
}

const SharedContext = createContext<Shared | null>(null);
/** The day that needs no name, because the list or the group has it. */
const DayContext = createContext<PlainDate>("");

function useShared(part: string): Shared {
  const shared = useContext(SharedContext);
  if (!shared) throw new Error(`Glowyx UI: ${part} must stand inside a TimeSlots.`);
  return shared;
}

/** A button that turns while what it began is going on. */
function Press({ run, ...props }: ButtonProps & { run: () => unknown }) {
  const [isWaiting, setIsWaiting] = useState(false);
  return (
    <Button
      type="button"
      loading={isWaiting}
      {...props}
      onClick={() => {
        const answer = run();
        if (typeof (answer as Promise<unknown> | undefined)?.then !== "function") return;
        setIsWaiting(true);
        void Promise.resolve(answer).finally(() => setIsWaiting(false));
      }}
    />
  );
}

const ghost =
  "pointer-events-none animate-pulse border-transparent bg-muted shadow-none *:invisible motion-reduce:animate-none forced-colors:border-[GrayText]";

const slotClasses = [
  "relative inline-flex min-w-0 cursor-(--glowyx-cursor-action,pointer) select-none flex-col items-center justify-center rounded-(--glowyx-time-slots-radius,--theme(--radius-md)) border border-input bg-background py-1 text-center font-medium text-foreground shadow-xs",
  "transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
  "[&:not(:disabled,[data-disabled],[data-readonly],[data-pressed],[data-checked])]:hover:bg-muted",
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
  "[&:is([data-pressed],[data-checked])]:border-(color:--glowyx-time-slots-fill,--theme(--color-primary)) [&:is([data-pressed],[data-checked])]:bg-(--glowyx-time-slots-fill,--theme(--color-primary)) [&:is([data-pressed],[data-checked])]:text-primary-foreground [&:is([data-pressed],[data-checked])]:[print-color-adjust:exact]",
  // A soft light around it, which only a dark page shows.
  "[&:is([data-pressed],[data-checked]):not(:focus-visible)]:shadow-[0_0_0.75rem_color-mix(in_oklab,var(--glowyx-time-slots-fill,--theme(--color-primary))_calc(45%_*_var(--glow-dark,0)),transparent)]",
  "data-readonly:cursor-default [&[data-readonly]:not([data-pressed],[data-checked])]:bg-muted",
  "group-data-invalid/slots:border-destructive group-data-invalid/slots:focus-visible:ring-destructive forced-colors:group-data-invalid/slots:border-2 forced-colors:group-data-invalid/slots:border-dashed",
  "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-50 data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50",
  // Forced colours take the fill away, which is all that says that it is chosen.
  "forced-colors:[&:is([data-pressed],[data-checked])]:border-[Highlight] forced-colors:[&:is([data-pressed],[data-checked])]:bg-[Highlight] forced-colors:[&:is([data-pressed],[data-checked])]:text-[HighlightText] forced-colors:[&:is([data-pressed],[data-checked])]:forced-color-adjust-none forced-colors:[&:is([data-pressed],[data-checked])]:outline-[CanvasText]",
  "forced-colors:[&:is(:disabled,[data-disabled])]:border-[GrayText] forced-colors:[&:is(:disabled,[data-disabled])]:text-[GrayText] forced-colors:[&:is(:disabled,[data-disabled])]:opacity-100",
  "forced-colors:[&:is(:disabled,[data-disabled]):is([data-pressed],[data-checked])]:bg-[GrayText] forced-colors:[&:is(:disabled,[data-disabled]):is([data-pressed],[data-checked])]:text-[Canvas]",
].join(" ");

const sizes: Record<FieldSize, { height: string; slot: string; note: string }> = {
  sm: {
    height: "min-h-(--glowyx-time-slots-height,--spacing(8))",
    slot: "px-2.5 text-[0.8125rem]/5",
    note: "text-[0.6875rem]/4",
  },
  md: {
    height: "min-h-(--glowyx-time-slots-height,--spacing(10))",
    slot: "px-3 text-sm/5",
    note: "text-xs/4",
  },
  lg: {
    height: "min-h-(--glowyx-time-slots-height,--spacing(11))",
    slot: "px-4 text-base/6",
    note: "text-[0.8125rem]/4.5",
  },
};

const layouts: Record<TimeSlotsLayout, string> = {
  // As wide as the longest time, so that times stand under each other in every row.
  grid: "grid grid-cols-[repeat(auto-fill,minmax(min(100%,var(--glowyx-time-slots-width,6rem)),1fr))] gap-(--glowyx-time-slots-gap,--spacing(2))",
  list: "flex flex-col gap-(--glowyx-time-slots-gap,--spacing(2))",
  row: "flex gap-(--glowyx-time-slots-gap,--spacing(2))",
};

export interface TimeSlotOwnProps extends Omit<TimeSlotOption, "start"> {
  /** The moment it starts. It is what `onValueChange` gives, and what a form gets. */
  value: string;
  /** Your own content, in place of the time and its note. */
  children?: ReactNode | undefined;
}

export type TimeSlotProps = TimeSlotOwnProps &
  Omit<ComponentPropsWithoutRef<"button">, "type" | "form" | "name" | keyof TimeSlotOwnProps>;

/** One time as a button. The time is written in the zone, the language and the clock of its TimeSlots. */
export const TimeSlot = forwardRef<HTMLElement, TimeSlotProps>(function TimeSlot(
  { value, end, disabled, note, seats, className, children, ...props },
  ref,
) {
  const shared = useShared("TimeSlot");
  const { locale, timeZone, layout, size, words, readOnly, isGhost } = shared;
  const listed = useContext(DayContext);
  const taken = isTaken({ disabled, seats });
  const at = epochOf(value);
  const day = toWallTime(at, timeZone).slice(0, 10);
  const notes = writeNotes({ note, seats }, words, day !== listed && weekdayOf(day, locale));

  const own = {
    ...props,
    "data-slot": "time-slot",
    className: cn(
      slotClasses,
      sizes[size].height,
      sizes[size].slot,
      layout === "row" && "shrink-0 whitespace-nowrap",
      layout === "list" && "w-full",
      // Of the two, the button is the one to press.
      shared.confirm &&
        "flex-1 [&:is([data-pressed],[data-checked])]:bg-(--glowyx-time-slots-fill,--theme(--color-primary))/10 [&:is([data-pressed],[data-checked])]:text-foreground",
      isGhost && ghost,
      className,
    ),
    children: children ?? (
      <>
        <span
          data-slot="time-slot-time"
          dir={directionOf(locale)}
          className={cn("tabular-nums", taken && "line-through")}
          suppressHydrationWarning
        >
          {writeTime(at, end, shared)}
        </span>
        {/* Between two words for those who hear them. Nothing shows it. */}{" "}
        {notes && (
          <span
            data-slot="time-slot-note"
            dir="auto"
            suppressHydrationWarning
            className={cn(
              "wrap-anywhere font-normal text-muted-foreground [:is([data-pressed],[data-checked])>&]:text-inherit forced-colors:text-inherit",
              sizes[size].note,
            )}
          >
            {notes}
          </span>
        )}{" "}
        {taken && (
          <span data-slot="time-slot-taken" className="sr-only">
            {words.taken}
          </span>
        )}
      </>
    ),
  };
  if (isGhost) {
    return <span {...(own as ComponentPropsWithoutRef<"span">)} data-slot="time-slot-loading" />;
  }
  if (shared.multiple) {
    return (
      <BaseToggle
        {...own}
        value={value}
        ref={ref as ForwardedRef<HTMLButtonElement>}
        disabled={taken}
        // A toggle can't say that it is read-only. This one it says, and it can be reached.
        aria-disabled={readOnly || undefined}
        data-readonly={readOnly ? "" : undefined}
      />
    );
  }
  const radio = (
    // All times stand in one Field, and each would take its id.
    <BaseField.Item render={contentsOnly}>
      <BaseRadio.Root {...(own as object)} value={value} ref={ref} disabled={taken} />
    </BaseField.Item>
  );
  if (!shared.confirm) return radio;
  const isChosen = shared.chosen === value;
  return (
    // Always there: a radio button that moved to another parent would lose the focus.
    <span
      data-slot="time-slot-pair"
      className={isChosen ? cn("flex min-w-0 gap-2", layout === "grid" && "flex-col") : "contents"}
    >
      {radio}
      {isChosen && shared.confirm}
    </span>
  );
});

export interface TimeSlotGroupOwnProps {
  /** What stands over the times. Default: the weekday of `date`. */
  title?: ReactNode | undefined;
  /** The day of these times, if it isn't that of the TimeSlots around them. */
  date?: PlainDate | undefined;
  children?: ReactNode | undefined;
}

export type TimeSlotGroupProps = TimeSlotGroupOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof TimeSlotGroupOwnProps>;

/** Some of the times, under a title of their own. The arrow keys go on through all groups. */
export const TimeSlotGroup = forwardRef<HTMLDivElement, TimeSlotGroupProps>(function TimeSlotGroup(
  { title, date, className, children, ...props },
  ref,
) {
  const id = useId();
  const { layout, locale, isGhost } = useShared("TimeSlotGroup");
  const listed = useContext(DayContext);
  const day = date ?? listed;
  return (
    <DayContext.Provider value={day}>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would take the group's name into a form */}
      <div
        ref={ref}
        role="group"
        aria-labelledby={id}
        data-slot="time-slot-group"
        className={cn("flex min-w-0 flex-col gap-2", layout === "row" && "shrink-0", className)}
        {...props}
      >
        <span
          id={id}
          data-slot="time-slot-group-title"
          className={cn(
            "font-medium text-muted-foreground text-xs",
            isGhost && [ghost, "w-fit rounded-sm"],
          )}
        >
          <span data-slot="time-slot-group-name">{title ?? weekdayOf(day, locale)}</span>
        </span>
        <div data-slot="time-slot-group-items" className={layouts[layout]}>
          {children}
        </div>
      </div>
    </DayContext.Provider>
  );
});

interface Shown {
  date: PlainDate;
  slots: Slot[];
}

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;
const isSame = (a: readonly string[], b: readonly string[]) => String(a) === String(b);
const listOf = (value: unknown): readonly string[] | undefined =>
  value === undefined ? undefined : value === null ? [] : ([value].flat() as string[]);

/** The moment, or what no slot has. */
function momentOf(value: string): number {
  try {
    return epochOf(value);
  } catch {
    return Number.NaN;
  }
}

/**
 * The free times of one day as buttons, one or several to choose. The times are moments, and are
 * written in the zone of whoever books. Every other prop goes to the element around them.
 */
export const TimeSlots = forwardRef<HTMLDivElement, TimeSlotsProps>(function TimeSlots(
  {
    date,
    slots,
    value,
    defaultValue,
    onValueChange,
    onConfirm,
    multiple = false,
    timeZone: ownZone,
    locale: ownLocale,
    hourCycle: ownCycle,
    group,
    layout: ownLayout,
    size = "md",
    showTaken = false,
    loading = false,
    empty,
    onFindNext,
    loadError,
    onRetry,
    name,
    form,
    required = false,
    disabled = false,
    readOnly = false,
    invalid = false,
    labels,
    className,
    children,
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
  const { locale, timeZone, hourCycle } = useDateSettings({
    locale: ownLocale,
    timeZone: ownZone,
    hourCycle: ownCycle,
  });
  const { announce, region } = useAnnounce();
  const words = useMemo(() => {
    const own = Object.entries(labels ?? {}).filter(([, word]) => word !== undefined);
    return { ...english, ...Object.fromEntries(own) } as TimeSlotsLabels;
  }, [labels]);
  const layout = ownLayout ?? (onConfirm ? "list" : "grid");
  const clock = { locale, timeZone, hourCycle };

  // With parts of your own and no slots, only you know what is free.
  const isOwn = children != null && slots === undefined;
  const isLoading = loading || (!isOwn && slots == null && !loadError);
  const all = readSlots(slots);
  const free = all.filter((slot) => !slot.isTaken);
  const shown = showTaken ? all : free;

  const starts = new Map(all.map((slot) => [slot.at, slot.start]));
  const [held, setHeld] = useResetValue(resets, listOf(value), listOf(defaultValue) ?? [], isSame);
  // One moment can be written in two ways, and the buttons know it as `slots` has it.
  const chosen = held.map((each) => starts.get(momentOf(each)) ?? each);
  const [gone, setGone] = useState({ date, text: "" });

  const change = (next: string[]) => {
    const sorted = next.sort((a, b) => momentOf(a) - momentOf(b));
    setHeld(sorted);
    (onValueChange as ((value: string[] | string | null) => void) | undefined)?.(
      multiple ? sorted : (sorted[0] ?? null),
    );
  };

  const day = formatDate(date, {
    locale,
    parts: { weekday: "long", day: "numeric", month: "long" },
  });
  const focusRef = {
    get current() {
      const find = (what: string) => root.current?.querySelector<HTMLElement>(what);
      const slot = "[data-slot=time-slot]";
      return (
        find(`${slot}[tabindex='0']`) ??
        // New ones get their one stop with Tab a moment later.
        find(`${slot}:not(:disabled,[data-disabled])`) ??
        find("[data-slot=time-slots-action]") ??
        null
      );
    },
  };

  const known = useRef<{ key: string; date: string; free: Set<number> } | null>(null);
  const hasWaited = useRef(false);
  const wantsFocus = useRef(false);
  const [isConfirming, setIsConfirming] = useState(false);
  /** The moment that was confirmed here. When it goes from the list, nobody else has taken it. */
  const confirmed = useRef(Number.NaN);
  const key = `${date} ${free.map((slot) => slot.at)}`;
  // biome-ignore lint/correctness/useExhaustiveDependencies: only other times are news
  useEffect(() => {
    if (isOwn) return;
    if (isLoading) {
      hasWaited.current = true;
      return;
    }
    // New times are often here before the answer is, which says whose this one is.
    if (isConfirming) return;
    const news: string[] = [];
    const before = known.current;
    if (!loadError && before?.key !== key) {
      const now = new Set(free.map((slot) => slot.at));
      known.current = { key, date, free: now };
      const wasHere = (at: number) =>
        toWallTime(at, timeZone).startsWith(date) || (before?.date === date && before.free.has(at));
      // A time on a day that isn't in view may still be free.
      const lost = chosen.filter((each) => {
        const at = momentOf(each);
        return !now.has(at) && (Number.isNaN(at) || wasHere(at));
      });
      if (lost.length && !readOnly && !disabled) {
        const times = lost.map(momentOf).filter((at) => at !== confirmed.current);
        if (times.length) {
          const real = times.filter((at) => !Number.isNaN(at));
          const text = words.gone(
            real.map((at) => writeTime(at, undefined, clock)).join(", "),
            real.length,
          );
          setGone({ date, text });
          news.push(text);
        }
        change(chosen.filter((each) => !lost.includes(each)));
      }
    }
    if (hasWaited.current) {
      hasWaited.current = false;
      if (loadError) news.push(typeof loadError === "string" ? loadError : words.error);
      else if (free.length) news.push(words.count(free.length));
      else news.push(typeof empty === "string" ? empty : words.empty(day));
      // The button that brought these times is gone, and the focus with it.
      if (wantsFocus.current && document.activeElement === document.body) focusRef.current?.focus();
      wantsFocus.current = false;
    }
    if (news.length) announce(news.join(" "));
    // eslint-disable-next-line -- only other times are news
  }, [key, isLoading, Boolean(loadError), isConfirming]);

  const [first] = chosen;
  useEffect(() => {
    const view = root.current?.querySelector("[data-slot=time-slots-list]");
    const slot = view?.querySelector("[data-slot=time-slot][data-checked]");
    if (layout !== "row" || !first || !view || !slot) return;
    // By hand, as scrollIntoView moves the page too.
    const frame = view.getBoundingClientRect();
    const { left, right } = slot.getBoundingClientRect();
    if (left < frame.left) view.scrollLeft -= frame.left - left + 4;
    else if (right > frame.right) view.scrollLeft += right - frame.right + 4;
  }, [first, layout]);

  // The last times keep their place while others load, so that nothing jumps.
  const [last, setLast] = useState<Shown & { key: string }>({ key: "", date, slots: [] });
  if (!isLoading && shown.length && last.key !== key) setLast({ key, date, slots: shown });

  /** The times under their titles, or all in one. */
  const draw = ({ date, slots }: Shown, zone: TimeZoneId) => {
    const tiles = (some: readonly Slot[]) =>
      some.map(({ at, isTaken, start, end, note, seats }) => (
        <TimeSlot key={at} value={start} {...{ end, note, seats }} disabled={isTaken} />
      ));
    const by = group ?? (layout !== "row" && slots.length > 8 ? "part-of-day" : "none");
    if (by === "none")
      return (
        <div data-slot="time-slots-items" className={layouts[layout]}>
          {tiles(slots)}
        </div>
      );
    const groups = new Map<string, { title: string; date: PlainDate; slots: Slot[] }>();
    for (const slot of slots) {
      const wall = toWallTime(slot.at, zone);
      const on = typeof by === "function" ? date : wall.slice(0, 10);
      const hour = Number(wall.slice(11, 13));
      const part = hour < 12 ? words.morning : hour < 17 ? words.afternoon : words.evening;
      const title =
        typeof by === "function" ? by(slot, wall) : on === date ? part : weekdayOf(on, locale);
      const found = groups.get(title) ?? { title, date: on, slots: [] };
      found.slots.push(slot);
      groups.set(title, found);
    }
    return (
      <div
        data-slot="time-slots-groups"
        className={cn("flex", layout === "row" ? "gap-6" : "flex-col gap-4")}
      >
        {[...groups.values()].map((each) => (
          <TimeSlotGroup key={each.title} title={each.title} date={each.date}>
            {tiles(each.slots)}
          </TimeSlotGroup>
        ))}
      </div>
    );
  };

  const [picked] = chosen;
  const isStill = readOnly || isConfirming;
  const confirm = (isOff: boolean) =>
    onConfirm && !multiple ? (
      <Press
        size={size}
        data-slot="time-slots-confirm"
        className={cn(
          "h-auto flex-1 rounded-(--glowyx-time-slots-radius,--theme(--radius-md)) px-3 transition-[background-color,box-shadow,opacity] duration-150 starting:opacity-0 motion-reduce:transition-none",
          sizes[size].height,
        )}
        disabled={isOff || readOnly}
        run={() => {
          const answer = onConfirm(picked ?? "");
          confirmed.current = momentOf(picked ?? "");
          if (typeof (answer as Promise<unknown> | undefined)?.then !== "function") return;
          setIsConfirming(true);
          return Promise.resolve(answer)
            .catch((error) => {
              confirmed.current = Number.NaN;
              throw error;
            })
            .finally(() => setIsConfirming(false));
        }}
      >
        {words.confirm}
      </Press>
    ) : null;
  const shared: Shared = {
    ...clock,
    layout,
    size,
    multiple,
    readOnly: isStill,
    words,
    chosen: picked ?? null,
    confirm: null,
    isGhost: false,
  };

  // Before the first ones came, eight half hours stand for times that nobody has seen yet.
  const grey: Shown = last.slots.length
    ? last
    : shown.length
      ? { date, slots: shown }
      : {
          date,
          slots: Array.from({ length: 8 }, (_, i) => {
            const at = epochOf(toInstant(`${date}T09:00`, timeZone)) + i * 1_800_000;
            return { at, start: new Date(at).toISOString(), isTaken: false };
          }),
        };
  // A short note fits in one line, in its smaller letters. A long one wraps.
  const widest = Math.max(
    // In a grid the button stands below its time, and has to fit too.
    onConfirm ? words.confirm.length : 0,
    ...(isLoading ? grey.slots : shown).flatMap((slot) => [
      writeTime(slot.at, slot.end, clock).length,
      Math.min(writeNotes(slot, words).length, 14) * 0.85,
    ]),
  );

  const message = (text: ReactNode, action: string, run: (() => unknown) | undefined) => (
    <div
      data-slot="time-slots-message"
      className="flex flex-col items-center gap-3 rounded-lg border border-input border-dashed px-4 py-6 text-center text-muted-foreground text-sm"
    >
      <div data-slot="time-slots-text" className="wrap-anywhere" suppressHydrationWarning>
        {text}
      </div>
      {run && (
        <Press
          variant="outline"
          size="sm"
          data-slot="time-slots-action"
          disabled={disabled}
          run={() => {
            wantsFocus.current = true;
            return run();
          }}
        >
          {action}
        </Press>
      )}
    </div>
  );

  return (
    <div
      {...props}
      ref={ref}
      data-slot="time-slots"
      data-layout={layout}
      data-size={size}
      aria-busy={isLoading || undefined}
      className={cn("relative flex w-full min-w-0 flex-col gap-3", className)}
      style={
        {
          "--glowyx-time-slots-width": widest > 0 ? `calc(${widest}ch + 2rem)` : undefined,
          ...props.style,
        } as CSSProperties
      }
    >
      <FormValue
        value={multiple ? chosen : (picked ?? null)}
        name={name}
        form={form}
        required={required}
        disabled={disabled}
        readOnly={readOnly}
        focusRef={focusRef}
      >
        {(field) => {
          if (isLoading) {
            return (
              <div data-slot="time-slots-loading">
                <span data-slot="time-slots-status" className="sr-only">
                  {words.loading}
                </span>
                <div
                  aria-hidden="true"
                  data-slot="time-slots-ghosts"
                  className={cn(layout === "row" && "-m-1 overflow-hidden p-1")}
                >
                  <SharedContext.Provider value={{ ...shared, isGhost: true }}>
                    <DayContext.Provider value={grey.date}>
                      {draw(grey, timeZone)}
                    </DayContext.Provider>
                  </SharedContext.Provider>
                </div>
              </div>
            );
          }
          if (loadError) {
            return message(loadError === true ? words.error : loadError, words.retry, onRetry);
          }
          if (!isOwn && !shown.length) {
            return message(empty ?? words.empty(day), words.findNext, onFindNext);
          }
          const named = labelledBy ?? (label ? undefined : field["aria-labelledby"]);
          const list = {
            "aria-label": named ? undefined : (label ?? words.times(day)),
            suppressHydrationWarning: true,
            "aria-labelledby": named,
            "aria-describedby":
              [field["aria-describedby"], describedBy].filter(Boolean).join(" ") || undefined,
            "data-slot": "time-slots-list",
            "data-invalid": invalid || field.invalid ? "" : undefined,
            className: cn(
              "group/slots block",
              // Room for the ring around a button that has the focus.
              layout === "row" && "-m-1 overflow-x-auto p-1",
              onConfirm && layout === "grid" && "[&_.grid]:items-start",
            ),
            disabled: field.disabled,
            onFocus: field.onFocus,
            onBlur: field.onBlur,
            children: (
              <SharedContext.Provider value={{ ...shared, confirm: confirm(field.disabled) }}>
                <DayContext.Provider value={date}>
                  {children ?? draw({ date, slots: shown }, timeZone)}
                </DayContext.Provider>
              </SharedContext.Provider>
            ),
          };
          return multiple ? (
            <BaseToggleGroup
              {...list}
              multiple
              value={chosen}
              onValueChange={(next) => {
                if (readOnly) return;
                setGone({ date, text: "" });
                change(next);
              }}
            />
          ) : (
            // In a Field, Base UI gives every radio the Field's label, and sends its value once more.
            <BaseField.Root render={contentsOnly}>
              <BaseRadioGroup
                {...list}
                aria-required={field["aria-required"]}
                aria-invalid={invalid || field.invalid || undefined}
                readOnly={isStill}
                value={picked ?? null}
                onValueChange={(next) => {
                  setGone({ date, text: "" });
                  confirmed.current = Number.NaN;
                  if (next) change([next]);
                }}
              />
            </BaseField.Root>
          );
        }}
      </FormValue>
      {gone.text && gone.date === date && !isLoading && (
        <p
          aria-hidden="true"
          data-slot="time-slots-gone"
          className="m-0 text-destructive text-sm forced-colors:font-medium"
        >
          {gone.text}
        </p>
      )}
      {region}
    </div>
  );
});
