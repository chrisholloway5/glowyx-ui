"use client";

import { cn } from "cn";
import { ClockIcon } from "lucide-react";
import {
  createContext,
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type RefObject,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  type DateLabels,
  type DateSettings,
  useDateSettings,
} from "../../hooks/use-date-settings.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useNow } from "../../hooks/use-now.js";
import {
  type DateFieldPart,
  dateFieldNames,
  dateFieldOrder,
  formatTimeOfDay,
  normalizeDigits,
} from "../../lib/date-format.js";
import { type DateSegmentProblem, writePart } from "../../lib/date-segments.js";
import { minutesToTime, type PlainTime, parseTime, timeToMinutes } from "../../lib/date-utils.js";
import { formatDuration } from "../../lib/duration-format.js";
import type { FieldSize } from "../../lib/field-styles.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { toWallTime } from "../../lib/time-zone.js";
import { DatePartsFrame, type DatePartsProps, incompleteText } from "./date-field-parts.js";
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
import { ScrollFade } from "./scroll-fade.js";
import type { TimeFieldLabels } from "./time-field.js";

export interface TimePickerLabels extends Pick<DateLabels, "clear"> {
  /** The name of what opens the times while none is chosen. Default "Choose a time". */
  choose: string;
  /** The same with a time chosen. Default "Change time, 14:30". */
  change: (time: string) => string;
  /** Stands in place of the list when the limits leave no time. Default "No times available." */
  none: string;
}

const english = {
  choose: "Choose a time",
  change: (time: string) => `Change time, ${time}`,
  none: "No times available.",
} satisfies Partial<TimePickerLabels>;

/** What a TimePicker tells its parts. */
export interface TimePickerOwnProps
  extends Pick<DateSettings, "locale" | "hourCycle" | "timeZone" | "now"> {
  /** The value, when you keep it yourself: "14:30", on a clock to 24 whatever is shown. `null` is empty. */
  value?: PlainTime | null | undefined;
  /** What it starts with, and goes back to when the form resets. Default empty. */
  defaultValue?: PlainTime | null | undefined;
  /** Called with a whole time, typed or chosen, and with `null` when it is emptied. */
  onValueChange?: ((value: PlainTime | null) => void) | undefined;
  /** The first time allowed. After `max` it means the evening before: "22:00" to "06:00" is the night. */
  min?: PlainTime | null | undefined;
  /** The last time allowed. */
  max?: PlainTime | null | undefined;
  /** How many minutes lie between two times on offer. Others can still be typed. Default 15. */
  step?: number | undefined;
  /** The last part of a time. With "second" the value is "14:30:05". Default `"minute"`. */
  granularity?: "minute" | "second" | undefined;
  /** Rules out some times. It gets one such as "14:30". */
  isTimeDisabled?: ((time: PlainTime) => boolean) | undefined;
  /** The height of the field and of the rows: 32, 40 or 44px for the field. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The name the value is submitted under. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** Refuses an empty value. Default `false`. */
  required?: boolean | undefined;
  /** Takes it out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** It can be read and submitted but not changed. Default `false`. */
  readOnly?: boolean | undefined;
  /** Marks it as wrong, whatever is in it. */
  invalid?: boolean | undefined;
  /** Your own words. Those you leave out are English, or a DateSettingsProvider's. */
  labels?: { [Name in keyof TimePickerLabels]?: TimePickerLabels[Name] | undefined } | undefined;
}

export type TimePickerProps = TimePickerOwnProps &
  Pick<PopoverProps, "open" | "defaultOpen" | "onOpenChange"> & {
    /** A TimePickerField or a TimePickerTrigger, and the TimePickerContent. */
    children?: ReactNode | undefined;
  };

interface TimeContextValue {
  options: TimePickerOwnProps;
  value: PlainTime | null;
  setValue: (value: PlainTime | null) => void;
  close: () => void;
}

const TimeContext = createContext<TimeContextValue | null>(null);

const pad = (value: number) => String(value).padStart(2, "0");
/** "14:30" as "14:30:00", so that all times compare. */
const whole = (time: PlainTime) => (time.length > 5 ? time : `${time}:00`);

/** Whether a time is allowed. Limits with the night between them turn round. */
function isWithin(
  time: PlainTime,
  min: PlainTime | null | undefined,
  max: PlainTime | null | undefined,
): boolean {
  const late = !min || whole(time) >= whole(min);
  const early = !max || whole(time) <= whole(max);
  return min && max && whole(min) > whole(max) ? late || early : late && early;
}

/** What every part needs: the picker, the words and how a time is written. */
function useTimePicker(part: string) {
  const picker = useContext(TimeContext);
  if (!picker) throw new Error(`Glowyx UI: ${part} must be inside a TimePicker.`);
  const {
    labels = {},
    granularity = "minute",
    step = 15,
    size = "md",
    ...options
  } = picker.options;
  const settings = useDateSettings({
    locale: options.locale,
    hourCycle: options.hourCycle,
    timeZone: options.timeZone,
    now: options.now,
    labels: { clear: labels.clear },
  });
  const { locale, hourCycle } = settings;
  return {
    ...picker,
    options,
    granularity,
    // One that isn't a number of minutes would never end.
    step: Math.min(Math.max(Math.trunc(step) || 1, 1), 1440),
    size,
    settings,
    words: {
      clear: settings.labels.clear,
      choose: labels.choose ?? english.choose,
      change: labels.change ?? english.change,
      none: labels.none ?? english.none,
    } satisfies TimePickerLabels,
    write: (time: PlainTime) =>
      formatTimeOfDay(time, { locale, hourCycle, seconds: granularity === "second" }),
    isFree: (time: PlainTime) =>
      isWithin(time, options.min, options.max) && !options.isTimeDisabled?.(time.slice(0, 5)),
  };
}

const controlOf = ({ name, form, required, disabled, readOnly, invalid }: TimePickerOwnProps) =>
  ({ name, form, required, disabled, readOnly, invalid }) satisfies PickerForm;

/** A time of day, typed or picked. It holds the value and draws no element. */
export function TimePicker(props: TimePickerProps) {
  const { children, open, defaultOpen, onOpenChange, ...options } = props;
  const { value, setValue, parts, popoverProps } = usePicker<PlainTime | null>({
    value: options.value,
    defaultValue: options.defaultValue ?? null,
    onValueChange: options.onValueChange,
    onOpenChange,
  });
  return (
    <TimeContext.Provider value={{ options, value, setValue, close: parts.close }}>
      <PickerPartsProvider value={parts}>
        <Popover open={open} defaultOpen={defaultOpen} {...popoverProps}>
          {children}
        </Popover>
      </PickerPartsProvider>
    </TimeContext.Provider>
  );
}

export interface TimePickerFieldLabels extends TimeFieldLabels {
  /** Default "This time isn't available." */
  unavailable: string;
}

/** Why a typed time can't be used. */
export type TimePickerProblem = Exclude<DateSegmentProblem, "impossible"> | "step" | "unavailable";

export interface TimePickerFieldOwnProps {
  /** Refuses a time between two steps, counted from midnight. It can otherwise be typed. Default `false`. */
  strictStep?: boolean | undefined;
  /** Called when the focus leaves the field, or Enter is pressed, and what stands there can't be used. */
  onInvalid?: ((reason: TimePickerProblem) => void) | undefined;
  /** Your own words for what is wrong. */
  labels?:
    | { [Name in keyof TimePickerFieldLabels]?: TimePickerFieldLabels[Name] | undefined }
    | undefined;
}

export type TimePickerFieldProps = TimePickerFieldOwnProps &
  Omit<
    DatePartsProps<never>,
    keyof TimePickerOwnProps | keyof TimePickerFieldOwnProps | "defaultValue"
  >;

const fieldEnglish = {
  incomplete: incompleteText,
  tooEarly: (min) => `Enter ${min} or later.`,
  tooLate: (max) => `Enter ${max} or earlier.`,
  outside: (min, max) => `Enter a time from ${min} to ${max}.`,
  step: (minutes) => `Enter a time in steps of ${minutes} minutes.`,
  unavailable: "This time isn't available.",
} satisfies Partial<TimePickerFieldLabels>;

/** A Time Field with a button that opens the times. */
export const TimePickerField = forwardRef<HTMLDivElement, TimePickerFieldProps>(
  function TimePickerField(
    { strictStep = false, labels, onInvalid, suffix, onBlur, onKeyDown, ...props },
    forwardedRef,
  ) {
    const { options, value, setValue, granularity, step, size, settings, words, write } =
      useTimePicker("TimePickerField");
    const field = usePickerField(forwardedRef);
    const { locale, hourCycle } = settings;
    const { min, max, isTimeDisabled, disabled = false, readOnly = false } = options;
    const say = <Name extends keyof typeof fieldEnglish>(name: Name) =>
      (labels?.[name] ?? fieldEnglish[name]) as TimePickerFieldLabels[Name];
    return (
      <DatePartsFrame<"step" | "unavailable">
        {...props}
        {...controlOf(options)}
        {...{ locale, value, min, max, step, size }}
        // eslint-disable-next-line -- it wants what an earlier render or an event left there
        ref={field.ref}
        slot="time-field"
        tokens={dateFieldOrder(locale, granularity, { hourCycle, timeOnly: true })}
        labels={{
          ...settings.labels,
          clear: labels?.clear ?? words.clear,
          empty: labels?.empty ?? settings.labels.empty,
        }}
        onValueChange={setValue}
        check={(time) => {
          if (isTimeDisabled?.(time.slice(0, 5))) return "unavailable";
          return strictStep && timeToMinutes(time) % step !== 0 ? "step" : undefined;
        }}
        // A time that is whole is always possible.
        onInvalid={(problem) => onInvalid?.(problem as TimePickerProblem)}
        explain={(problem, missing) => {
          if (problem === "incomplete") return say("incomplete")(missing);
          if (problem === "unavailable") return say("unavailable");
          if (problem === "step") return say("step")(step);
          if (min && max && min > max) return say("outside")(write(min), write(max));
          return problem === "too-early"
            ? say("tooEarly")(min ? write(min) : "")
            : say("tooLate")(max ? write(max) : "");
        }}
        suffix={
          <>
            {suffix}
            <PickerOpener
              slot="time-picker-opener"
              label={value ? words.change(write(value)) : words.choose}
              size={size}
              disabled={disabled || readOnly}
            >
              <ClockIcon aria-hidden="true" />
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

export type TimePickerTriggerProps = PickerTriggerProps;

/** A button that looks like a select, shows the time and opens the others. `className` styles its frame. */
export const TimePickerTrigger = forwardRef<HTMLButtonElement, TimePickerTriggerProps>(
  function TimePickerTrigger({ placeholder, icon, ...props }, ref) {
    const { options, value, setValue, size, words, write } = useTimePicker("TimePickerTrigger");
    return (
      <PickerFieldTrigger
        size={size}
        {...props}
        ref={ref}
        slot="time-picker-trigger"
        control={controlOf(options)}
        value={value}
        text={value ? write(value) : ""}
        placeholder={placeholder ?? words.choose}
        icon={icon === undefined ? <ClockIcon /> : icon}
        clearLabel={words.clear}
        onClear={() => setValue(null)}
      />
    );
  },
);

export type TimePickerContentProps = PopoverContentProps;

/**
 * The popup. Without children it holds a TimePickerList for steps of 15 minutes or more, else
 * TimePickerColumns.
 */
export const TimePickerContent = forwardRef<HTMLDivElement, TimePickerContentProps>(
  function TimePickerContent({ children, className, ...props }, ref) {
    const { step, granularity, words } = useTimePicker("TimePickerContent");
    const isList = step >= 15 && granularity === "minute";
    return (
      <PickerContent
        ref={ref}
        aria-label={words.choose}
        // The times scroll by themselves.
        className={mergeClassName("w-auto min-w-28 gap-0 overflow-hidden p-0", className)}
        {...props}
      >
        {children ?? (isList ? <TimePickerList /> : <TimePickerColumns />)}
      </PickerContent>
    );
  },
);

/** The minutes of the reader's day, or of the zone's. `null` until the page is hydrated. */
function useMinuteOfDay(settings: ReturnType<typeof useDateSettings>): number | null {
  const now = useNow({ now: settings.now });
  return now === null ? null : timeToMinutes(toWallTime(now, settings.timeZone).slice(11));
}

/** Puts what is marked `data-picker-target` in the middle, and again when `place` changes. */
function useCentred(list: RefObject<HTMLDivElement | null>, place: string | null) {
  // Not each time the list is drawn: somebody may be scrolling.
  useIsomorphicLayoutEffect(() => {
    const target = list.current?.querySelector<HTMLElement>("[data-picker-target]");
    if (!list.current || !target) return;
    // Who walks through it by keys has it in view, and wouldn't want it to jump.
    if (list.current.contains((target.getRootNode() as Document | ShadowRoot).activeElement))
      return;
    // Not scrollIntoView, which moves the page too.
    // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
    list.current.scrollTop =
      target.offsetTop - (list.current.clientHeight - target.offsetHeight) / 2;
  }, [place]);
}

const optionClasses = [
  "group/option relative flex shrink-0 cursor-(--glowyx-cursor-action,pointer) select-none items-center rounded-sm tabular-nums whitespace-nowrap focus:outline-hidden",
  "transition-[color,background-color] duration-150 motion-reduce:transition-none",
  // The fill alone is too faint to say where the keys are.
  "hover:bg-muted focus:bg-muted focus:inset-ring focus:inset-ring-input",
  "data-selected:bg-(--glowyx-time-picker-fill,--theme(--color-primary)) data-selected:text-primary-foreground data-selected:[print-color-adjust:exact]",
  "data-selected:focus:z-10 data-selected:focus:inset-ring-0 data-selected:focus:ring-2 data-selected:focus:ring-ring data-selected:focus:ring-offset-1 data-selected:focus:ring-offset-popover",
  "data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50 data-disabled:focus:inset-ring-foreground",
  "forced-colors:hover:outline forced-colors:focus:-outline-offset-2 forced-colors:focus:outline-2 forced-colors:focus:outline-[Highlight] forced-colors:focus:outline-solid",
  "forced-colors:data-selected:bg-[Highlight] forced-colors:data-selected:text-[HighlightText] forced-colors:data-selected:forced-color-adjust-none forced-colors:data-selected:focus:outline-[HighlightText]",
  "forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
].join(" ");

const optionSizes: Record<FieldSize, string> = {
  sm: "min-h-(--glowyx-time-picker-row-height,--spacing(7)) text-[0.8125rem]",
  md: "min-h-(--glowyx-time-picker-row-height,--spacing(8)) text-sm",
  lg: "min-h-(--glowyx-time-picker-row-height,--spacing(10)) text-base",
};

interface Choice<Value> {
  value: Value;
  text: string;
  isOff: boolean;
  /** Its name, when that says more than the text. */
  label?: string | undefined;
  /** What it shows in place of the text. */
  content?: ReactNode | undefined;
}

interface OptionsProps<Value> extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  slot: string;
  choices: readonly Choice<Value>[];
  selected: Value | null;
  /** What it opens at, and where Tab comes in. */
  target: Value | null | undefined;
  /** When this changes, the target is put in the middle. */
  place: string | null;
  onChoose: (value: Value) => void;
  /** Choosing as the arrow keys move, and not by Enter. */
  followsKeys?: boolean | undefined;
  /** Whether the focus begins here when the popup opens. */
  isStart: boolean;
  disabled: boolean | undefined;
  size: FieldSize;
  optionClassName: string;
  fade: number;
  forwardedRef?: Ref<HTMLDivElement> | undefined;
}

/** "1430" finds "14:30", "9" finds "09:00", and "p" finds "PM". */
const typedForm = (text: string) =>
  normalizeDigits(text)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
const isBegunBy = (text: string, typed: string) =>
  typedForm(text).startsWith(typed) || typedForm(text).replace(/^0/, "").startsWith(typed);

/** A second between two letters begins a new word. */
const PAUSE = 1000;

/** A listbox with one tab stop. Base UI's is a preview yet, whose name may change under an app. */
function Options<Value extends string | number>({
  slot,
  choices,
  selected,
  target,
  place,
  onChoose,
  followsKeys = false,
  isStart,
  disabled = false,
  size,
  optionClassName,
  fade,
  forwardedRef,
  className,
  onKeyDown,
  ...props
}: OptionsProps<Value>) {
  const list = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs(list, forwardedRef);
  const typed = useRef({ text: "", at: 0 });
  const [active, setActive] = useState<Value | null>(null);
  useCentred(list, place);

  const has = (value: Value | null | undefined) => choices.some((one) => one.value === value);
  const tabStop = [active, selected, target].find(has) ?? choices[0]?.value;
  const choose = ({ value, isOff }: Choice<Value>) => {
    if (!isOff && !disabled) onChoose(value);
  };

  const find = (key: string, at: number, timeStamp: number): number => {
    const last = typed.current;
    const isLonger = last.text !== "" && timeStamp - last.at < PAUSE;
    const search = (text: string, from: number) => {
      typed.current = { text, at: timeStamp };
      const order = choices.map((_, i) => (from + i) % choices.length);
      return order.find((i) => isBegunBy(choices[i]?.text ?? "", text)) ?? -1;
    };
    const letter = typedForm(key);
    const found = isLonger ? search(last.text + letter, at) : -1;
    // The letter alone goes on to the next that begins with it.
    return found >= 0 ? found : search(letter, at + 1);
  };

  const onListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    const { key, target } = event;
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const options = [...event.currentTarget.querySelectorAll<HTMLElement>("[role=option]")];
    const at = options.indexOf(target as HTMLElement);
    const choice = choices[at];
    if (!choice) return;
    const last = options.length - 1;
    const steps: Record<string, number> = {
      ArrowUp: at - 1,
      ArrowDown: at + 1,
      PageUp: at - 6,
      PageDown: at + 6,
      Home: 0,
      End: last,
    };
    let next = steps[key];
    if (key === "Enter" || key === " ") choose(choice);
    else if (next === undefined) {
      if (Array.from(key).length !== 1 || !typedForm(key)) return;
      next = find(key, at, event.timeStamp);
    }
    event.preventDefault();
    if (next === undefined || (next < 0 && key.length === 1)) return;
    const to = Math.min(Math.max(next, 0), last);
    if (to === at) return;
    options[to]?.focus();
    if (followsKeys) choose(choices[to] as Choice<Value>);
  };

  return (
    <ScrollFade
      {...props}
      ref={ref}
      size={fade}
      role="listbox"
      tabIndex={-1}
      aria-disabled={disabled || undefined}
      data-slot={slot}
      className={cn("flex flex-col overscroll-contain p-1", className)}
      onKeyDown={onListKeyDown}
    >
      {choices.map((choice) => {
        const { value, text, isOff, label, content } = choice;
        const isTarget = value === target;
        return (
          // biome-ignore lint/a11y/useKeyWithClickEvents: the list hears the keys
          <div
            key={value}
            role="option"
            data-slot="time-picker-option"
            data-value={value}
            data-selected={value === selected ? "" : undefined}
            data-disabled={isOff ? "" : undefined}
            data-picker-target={isTarget ? "" : undefined}
            data-picker-start={isTarget && isStart ? "" : undefined}
            aria-selected={value === selected}
            // The keys walk over it, so that one learns that it is off.
            aria-disabled={isOff || undefined}
            aria-label={label}
            tabIndex={value === tabStop && !disabled ? 0 : -1}
            className={cn(
              optionClasses,
              optionSizes[size],
              optionClassName,
              disabled &&
                "pointer-events-none opacity-50 forced-colors:text-[GrayText] forced-colors:opacity-100",
            )}
            onFocus={() => setActive(value)}
            onClick={() => choose(choice)}
            suppressHydrationWarning
          >
            {content ?? text}
          </div>
        );
      })}
    </ScrollFade>
  );
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warnOfRows(count: number) {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  console.warn(
    `Glowyx UI: a TimePickerList with ${count} times takes long to draw and to read. Use TimePickerColumns, or a larger step.`,
  );
}

const DAY = 1440;

/** The times on offer in their order, which goes on past midnight where the limits do. */
function timesOf(
  step: number,
  min: PlainTime | null | undefined,
  max: PlainTime | null | undefined,
  from: PlainTime | undefined,
): PlainTime[] {
  const first = from ? timeToMinutes(from) : min ? Math.ceil(timeToMinutes(min) / step) * step : 0;
  // From a start, a max before it is on the next day.
  const least = min ?? (from && max ? from : null);
  const times: PlainTime[] = [];
  for (let at = from ? first + step : first; at < first + DAY; at += step) {
    const time = minutesToTime(at);
    if (!isWithin(time, least, max)) {
      // The first step may lie beyond a `min` with seconds, and a start before the first time allowed.
      const isEarly = at === first || (from && min && at < DAY && whole(time) < whole(min));
      if (times.length === 0 && isEarly) continue;
      break;
    }
    // Without a start, a day ends at midnight unless the limits go over it.
    if (!from && at >= DAY && !(min && max && whole(min) > whole(max))) break;
    times.push(time);
  }
  return times;
}

export interface TimePickerListOwnProps {
  /**
   * Begins one step after this time, such as the start of a meeting, and writes how long it is from
   * there beside each: "1 hr 30 min". Without a `max` it goes on past midnight.
   */
  durationFrom?: PlainTime | undefined;
  /** What stands behind a time, such as "2 tables left". Screen readers read it too. */
  getTimeDescription?: ((time: PlainTime) => string | undefined) | undefined;
}

export type TimePickerListProps = TimePickerListOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, "children" | "defaultValue" | "onChange">;

/** All times in one list, a step apart. It opens at the chosen one, or at the next from now. */
export const TimePickerList = forwardRef<HTMLDivElement, TimePickerListProps>(
  function TimePickerList({ durationFrom, getTimeDescription, className, ...props }, ref) {
    const picker = useTimePicker("TimePickerList");
    const { options, value, setValue, close, step, size, settings, words, write, isFree } = picker;
    const { locale } = settings;
    const minuteOfDay = useMinuteOfDay(settings);
    const times = timesOf(step, options.min, options.max, durationFrom);

    // It opens at one that can be chosen, if there is any.
    const free = times.filter(isFree);
    const offered = free.length > 0 ? free : times;
    /** The time that is the fewest minutes away, by the way they are counted. */
    const nearest = (
      among: readonly PlainTime[],
      away: (time: PlainTime) => number,
    ): PlainTime | undefined => {
      let best: PlainTime | undefined;
      for (const time of among) if (best === undefined || away(time) < away(best)) best = time;
      return best;
    };
    const after = (from: number, to: number) => (((to - from) % DAY) + DAY) % DAY;
    const chosen = value && times.find((time) => whole(time) === whole(value));
    // How far the next is from now says nothing about a length from a start.
    const next =
      minuteOfDay === null || durationFrom
        ? undefined
        : nearest(offered, (time) => after(minuteOfDay, timeToMinutes(time)));
    const target = value
      ? nearest(times, (time) => {
          const [a, b] = [timeToMinutes(value), timeToMinutes(time)];
          return Math.min(after(a, b), after(b, a));
        })
      : (next ?? (durationFrom ? offered[0] : undefined));
    const count = times.length;
    useEffect(() => {
      if (count > 300) warnOfRows(count);
    }, [count]);

    if (count === 0) {
      return (
        <p data-slot="time-picker-empty" className="m-0 px-3 py-2 text-muted-foreground text-sm">
          {words.none}
        </p>
      );
    }
    return (
      <Options
        aria-label={words.choose}
        {...props}
        forwardedRef={ref}
        slot="time-picker-list"
        selected={chosen || null}
        target={target}
        place={target ? (value ?? "now") : null}
        isStart
        disabled={options.disabled}
        size={size}
        fade={6}
        // Half a row at the end says that it goes on.
        className={cn(
          "max-h-[min(var(--glowyx-time-picker-list-height,15.25rem),var(--available-height,15.25rem))]",
          className,
        )}
        optionClassName="justify-between gap-6 px-2.5"
        onChoose={(time) => {
          if (options.readOnly) return;
          setValue(time);
          close();
        }}
        choices={times.map((time) => {
          const text = write(time);
          const minutes = durationFrom
            ? after(timeToMinutes(durationFrom), timeToMinutes(time))
            : null;
          const notes = [
            minutes !== null && formatDuration(minutes, { unit: "minute", style: "short", locale }),
            getTimeDescription?.(time),
          ].filter(Boolean);
          return {
            value: time,
            text,
            isOff: !isFree(time),
            label: [text, ...notes].join(", "),
            content: (
              <>
                <span
                  data-slot="time-picker-time"
                  className="flex items-center gap-2 group-data-disabled/option:line-through"
                  suppressHydrationWarning
                >
                  {text}
                  {time === next && (
                    <span
                      aria-hidden="true"
                      data-slot="time-picker-now"
                      className="size-1.5 rounded-full bg-(--glowyx-time-picker-fill,--theme(--color-primary)) group-data-selected/option:bg-current forced-colors:bg-[CanvasText]"
                    />
                  )}
                </span>{" "}
                {notes.length > 0 && (
                  <span
                    data-slot="time-picker-note"
                    className="text-muted-foreground text-xs group-data-selected/option:text-inherit forced-colors:text-inherit"
                  >
                    {notes.join(", ")}
                  </span>
                )}
              </>
            ),
          };
        })}
        suppressHydrationWarning
      />
    );
  },
);

/** One of the columns: the hours, the minutes. */
type ColumnProps = Pick<OptionsProps<number>, "choices" | "selected" | "target" | "onChoose">;

const range = (count: number, step = 1) =>
  Array.from({ length: Math.ceil(count / step) }, (_, i) => i * step);

/** The nearest of some numbers. */
const nearestTo = (value: number, numbers: readonly number[]) =>
  [...numbers].sort((a, b) => Math.abs(a - value) - Math.abs(b - value))[0];

export type TimePickerColumnsProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "defaultValue" | "onChange"
>;

/** Hours, minutes and AM and PM beside each other, and seconds with `granularity="second"`. */
export const TimePickerColumns = forwardRef<HTMLDivElement, TimePickerColumnsProps>(
  function TimePickerColumns({ className, onKeyDown, ...props }, ref) {
    const picker = useTimePicker("TimePickerColumns");
    const { options, value, setValue, close, granularity, step, size, settings, words } = picker;
    const { locale, hourCycle } = settings;
    const { min, max, isTimeDisabled } = options;
    const minuteOfDay = useMinuteOfDay(settings);
    /** What is chosen while there is no hour, and so no value yet. */
    const [draft, setDraft] = useState<{ minute?: number; half?: 0 | 1 }>({});

    const read = value ? parseTime(value) : null;
    const hour = read?.hours ?? null;
    const minute = read?.minutes ?? draft.minute ?? null;
    const second = read?.seconds ?? null;
    const hasSeconds = granularity === "second";
    const minutes = range(60, Math.min(step, 60));

    const isMinuteFree = (h: number, m: number) => {
      const time = `${pad(h)}:${pad(m)}`;
      if (isTimeDisabled?.(time)) return false;
      return isWithin(time, min, max) || (hasSeconds && isWithin(`${time}:59`, min, max));
    };
    const isSecondFree = (h: number, m: number, s: number) =>
      isWithin(`${pad(h)}:${pad(m)}:${pad(s)}`, min, max);
    const isHourFree = (h: number) => minutes.some((m) => isMinuteFree(h, m));

    const wanted = hourCycle === 12;
    const nowHour = minuteOfDay === null ? null : Math.floor(minuteOfDay / 60);
    const hoursOf = (half: number) => range(12).map((h) => h + half * 12);
    const isHalfFree = (half: number) => hoursOf(half).some(isHourFree);
    const likely = draft.half ?? ((nowHour ?? 0) < 12 ? 0 : 1);
    const half = hour === null ? (isHalfFree(likely) ? likely : 1 - likely) : hour < 12 ? 0 : 1;
    const hours = wanted ? hoursOf(half) : range(24);

    const hold = (part: typeof draft) => {
      if (!options.readOnly) setDraft({ ...draft, ...part });
    };
    /** Gives out the time, or the nearest one in this hour that is free. */
    const choose = (h: number, m: number, s: number) => {
      if (options.readOnly) return;
      const free = [m, ...minutes].filter((one) => isMinuteFree(h, one));
      const toMinute = nearestTo(m, free);
      if (toMinute === undefined) return;
      const time = `${pad(h)}:${pad(toMinute)}`;
      if (!hasSeconds) return setValue(time);
      const seconds = [s, ...range(60)].filter((one) => isSecondFree(h, toMinute, one));
      setValue(`${time}:${pad(nearestTo(s, seconds) ?? 0)}`);
    };

    const freeHours = hours.filter(isHourFree);
    const columns: Partial<Record<DateFieldPart, ColumnProps>> = {
      hour: {
        choices: hours.map((h) => ({
          value: h,
          text: writePart("hour", h, locale, wanted),
          isOff: !isHourFree(h),
        })),
        selected: hour,
        target:
          hour ??
          (nowHour === null
            ? null
            : (freeHours.find((h) => h >= nowHour) ?? freeHours[0] ?? hours[0] ?? null)),
        onChoose: (h) => choose(h, minute ?? 0, second ?? 0),
      },
      minute: {
        choices: minutes.map((m) => ({
          value: m,
          text: writePart("minute", m, locale, wanted),
          isOff: hour === null ? !hours.some((h) => isMinuteFree(h, m)) : !isMinuteFree(hour, m),
        })),
        selected: minute,
        target: nearestTo(minute ?? 0, minutes) ?? null,
        onChoose: (m) => (hour === null ? hold({ minute: m }) : choose(hour, m, second ?? 0)),
      },
      second: {
        choices: range(60).map((s) => ({
          value: s,
          text: writePart("second", s, locale, wanted),
          isOff: hour === null || minute === null || !isSecondFree(hour, minute, s),
        })),
        selected: second,
        target: second ?? 0,
        onChoose: (s) => hour !== null && minute !== null && choose(hour, minute, s),
      },
      dayPeriod: {
        choices: [0, 1].map((one) => ({
          value: one,
          text: writePart("dayPeriod", one, locale, wanted),
          isOff: !isHalfFree(one),
        })),
        selected: hour === null && draft.half === undefined ? null : half,
        target: half,
        onChoose: (one) => {
          const to = one as 0 | 1;
          if (hour === null) return hold({ half: to });
          const nearest = nearestTo((hour % 12) + to * 12, hoursOf(to).filter(isHourFree));
          if (nearest !== undefined) choose(nearest, minute ?? 0, second ?? 0);
        },
      },
    };
    const names = dateFieldNames(locale);
    const order = dateFieldOrder(locale, granularity, { hourCycle, timeOnly: true }).flatMap(
      ({ type }) => (type === "literal" ? [] : [type]),
    );
    return (
      // biome-ignore lint/a11y/useSemanticElements: a fieldset can't be laid out like this
      <div
        ref={ref}
        role="group"
        aria-label={words.choose}
        data-slot="time-picker-columns"
        // The hour stays on the left of the minutes in Arabic and Hebrew too.
        dir="ltr"
        onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
          onKeyDown?.(event);
          const { key, currentTarget, target } = event;
          // Alt and an arrow leaf through the browser's pages.
          if (event.altKey || event.ctrlKey || event.metaKey) return;
          // The option has chosen itself by now.
          if (key === "Enter") close();
          if (key !== "ArrowLeft" && key !== "ArrowRight") return;
          event.preventDefault();
          const lists = [...currentTarget.querySelectorAll("[role=listbox]")];
          const at = lists.findIndex((list) => list.contains(target as Node));
          const list = lists[at + (key === "ArrowRight" ? 1 : -1)];
          (
            list?.querySelector<HTMLElement>("[data-picker-target]") ??
            list?.querySelector<HTMLElement>("[role=option]")
          )?.focus();
        }}
        className={cn(
          "flex",
          // By hand: with Tailwind's own class for lines between things, a browser styles much of the page
          // again whenever a menu or a dialog opens. In a layer, so that an app's class for them still wins.
          "[@layer_glowyx-lines]:[&>:where(:not(:last-child))]:border-e",
          "[@layer_glowyx-lines]:[&>:where(:not(:last-child))]:border-border",
          "forced-colors:[@layer_glowyx-lines]:[&>:where(:not(:last-child))]:border-[CanvasText]",
          className,
        )}
        suppressHydrationWarning
        {...props}
      >
        {order.map((part) => {
          const column = columns[part];
          return (
            column && (
              <Options
                key={part}
                {...column}
                aria-label={names[part]}
                slot="time-picker-column"
                place={column.target == null ? null : String(column.target)}
                followsKeys
                isStart={part === "hour"}
                disabled={options.disabled}
                size={size}
                fade={8}
                className="max-h-[min(var(--glowyx-time-picker-list-height,14rem),var(--available-height,14rem))] w-14 flex-1 [scrollbar-width:none]"
                optionClassName="justify-center"
                suppressHydrationWarning
              />
            )
          );
        })}
      </div>
    );
  },
);
