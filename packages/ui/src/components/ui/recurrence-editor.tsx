"use client";

import { cn } from "cn";
import { RepeatIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { formatDate, weekdayNames } from "../../lib/date-format.js";
import type { PlainDate, PlainDateTime, Weekday } from "../../lib/date-utils.js";
import {
  describeRecurrence,
  formatRecurrence,
  parseRecurrence,
  type RecurrenceFrequency,
  type RecurrenceLabels,
  type RecurrenceNth,
  type RecurrenceRule,
} from "../../lib/recurrence.js";
import {
  commonRules,
  countFor,
  dayOfRule,
  daysLike,
  isSameRule,
  keyOfDay,
  missingDay,
  moveRule,
  nextDays,
  type RecurrenceDay,
  ruleFor,
  untilFor,
  weekdayOf,
  withDay,
  withLimits,
} from "../../lib/recurrence-choices.js";
import type { TimeZoneId } from "../../lib/time-zone.js";
import { Button } from "./button.js";
import { DatePicker, DatePickerContent, DatePickerField } from "./date-picker.js";
import { Dialog, DialogContent, DialogFooter, DialogTitle } from "./dialog.js";
import { Field, FieldError, Fieldset } from "./field.js";
import { FormValue } from "./form-value.js";
import { NativeSelect } from "./native-select.js";
import { NumberField } from "./number-field.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.js";
import { WeekdayPicker } from "./weekday-picker.js";

/** The words. Names of days and months, and dates, are written already. */
export interface RecurrenceEditorLabels {
  /** The first row, the whole group and the dialog. Default "Repeats". */
  repeats: string;
  /** No repeating, and no end. Default "Never". */
  never: string;
  /** Default "Daily". */
  daily: string;
  /** Default "Weekly". */
  weekly: string;
  /** Default "Monthly". */
  monthly: string;
  /** Default "Yearly". */
  yearly: string;
  /** Before the number. Default "Every". */
  every: string;
  /** Behind it. Default "weeks". */
  unit: (frequency: RecurrenceFrequency, interval: number) => string;
  /** Default "On". */
  on: string;
  /** A day of every month. Default "Day 24". */
  monthDay: (day: number) => string;
  /** `month` is for a rule for years. Default "The last day", "The last day of February". */
  lastDay: (month: string | null) => string;
  /** Default "The fourth Thursday", "The fourth Thursday of November". */
  nth: (nth: RecurrenceNth, weekday: string, month: string | null) => string;
  /** Below a day that not every month has. Default "Months without day 31 are left out". */
  missing: (day: number, frequency: RecurrenceFrequency) => string;
  /** Default "Ends". */
  ends: string;
  /** Default "On a day". */
  endsOn: string;
  /** Before the number of times. Default "After". */
  endsAfter: string;
  /** The name of the date field. Default "Last day". */
  endDay: string;
  /** The name of the field for it. Default "Number of times". */
  endCount: string;
  /** Behind it. Default "times". */
  times: (count: number) => string;
  /** Default "On 24 December 2026 at the earliest". */
  tooEarly: (date: string) => string;
  /** Default "On 24 December 2027 at the latest". */
  tooLate: (date: string) => string;
  /** Before the next dates. Default "Next". */
  next: string;
  /** In place of the sentence. Default "Doesn't repeat". */
  once: string;
  /** For a rule that says more than can be set here. Default "Repeats by a rule from another app". */
  foreign: string;
  /** Sets a plain rule in its place. Default "Replace". */
  replace: string;
  /** Opens the dialog of the short form. Default "Custom…". */
  custom: string;
  /** Closes that dialog and keeps what is in it. Default "Done". */
  done: string;
  /** Default "Cancel", or a DateSettingsProvider's. */
  cancel: string;
  /** The sentences: see describeRecurrence. */
  sentences: Partial<RecurrenceLabels>;
}

const units = { daily: "day", weekly: "week", monthly: "month", yearly: "year" };
const ordinals = { 1: "first", 2: "second", 3: "third", 4: "fourth", [-1]: "last" };
const inMonth = (text: string, month: string | null) => (month ? `${text} of ${month}` : text);

const english: Omit<RecurrenceEditorLabels, "cancel"> = {
  repeats: "Repeats",
  never: "Never",
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  yearly: "Yearly",
  every: "Every",
  unit: (frequency, interval) => `${units[frequency]}${interval === 1 ? "" : "s"}`,
  on: "On",
  monthDay: (day) => `Day ${day}`,
  lastDay: (month) => inMonth("The last day", month),
  nth: ({ week }, weekday, month) => inMonth(`The ${ordinals[week]} ${weekday}`, month),
  missing: (day, frequency) =>
    frequency === "yearly"
      ? "Only in leap years, as the others have no 29 February"
      : `Months without day ${day} are left out`,
  ends: "Ends",
  endsOn: "On a day",
  endsAfter: "After",
  endDay: "Last day",
  endCount: "Number of times",
  times: (count) => (count === 1 ? "time" : "times"),
  tooEarly: (date) => `On ${date} at the earliest`,
  tooLate: (date) => `On ${date} at the latest`,
  next: "Next",
  once: "Doesn't repeat",
  foreign: "Repeats by a rule from another app",
  replace: "Replace",
  custom: "Custom…",
  done: "Done",
  sentences: {},
};

export interface RecurrenceSelectOwnProps {
  /**
   * The first time, which always happens: a day, or a day with its time on the event's own clock. The
   * choices are made from it, and a rule that came from it moves along when it changes.
   */
  start: PlainDate | PlainDateTime;
  /** The event's zone, for the end of a rule in text when `start` has a time. */
  timeZone?: TimeZoneId | undefined;
  /** What can be chosen. Default: all four. */
  frequencies?: readonly RecurrenceFrequency[] | undefined;
  /** The most times it can happen. With a limit, every rule has an end. */
  maxCount?: number | undefined;
  /** The latest end. */
  maxUntil?: PlainDate | undefined;
  /** Leaves out "Never". Default `false`. */
  required?: boolean | undefined;
  /** The height of the fields: 32 or 40px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /** Sent with the form as the text of the rule, and empty for never. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** The language. Default: the DateSettingsProvider's, else the reader's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Where a week begins. Every second week counts from there too. Default: the locale's. */
  weekStartsOn?: Weekday | undefined;
  /** The words, for another language. */
  labels?:
    | {
        [Name in keyof RecurrenceEditorLabels]?: RecurrenceEditorLabels[Name] | undefined;
      }
    | undefined;
}

/** The rule as the text of iCalendar, which is the default, or as an object. `null` is never. */
export type RecurrenceValueProps =
  | {
      /** Default `"text"`: "FREQ=WEEKLY;BYDAY=TH". */
      valueAs?: "text" | undefined;
      /** The rule, when you keep it yourself. */
      value?: string | null | undefined;
      /** The rule at the start, and after a reset of the form. Default `null`. */
      defaultValue?: string | null | undefined;
      /** Runs for every change, also when the rule moves along with `start`. */
      onValueChange?: ((value: string | null) => void) | undefined;
    }
  | {
      valueAs: "object";
      value?: RecurrenceRule | null | undefined;
      defaultValue?: RecurrenceRule | null | undefined;
      onValueChange?: ((value: RecurrenceRule | null) => void) | undefined;
    };

/** What belongs to neither form's element. */
const ruleProps = [
  ...(["start", "timeZone", "frequencies", "maxCount", "maxUntil"] as const),
  ...(["valueAs", "value", "defaultValue", "onValueChange"] as const),
  ...(["locale", "weekStartsOn", "labels"] as const),
];
type RuleProps = Pick<
  RecurrenceSelectOwnProps,
  Extract<(typeof ruleProps)[number], keyof RecurrenceSelectOwnProps>
> &
  RecurrenceValueProps;

/** Takes what says something of the rule out of the props. The rest is the element's. */
function split<Props extends RuleProps>(props: Props) {
  const entries = Object.entries(props);
  const isRule = ([key]: [string, unknown]) => (ruleProps as readonly string[]).includes(key);
  return [
    Object.fromEntries(entries.filter(isRule)) as unknown as RuleProps,
    Object.fromEntries(entries.filter((entry) => !isRule(entry))) as Omit<Props, keyof RuleProps>,
  ] as const;
}

const every = ["daily", "weekly", "monthly", "yearly"] as const;

/** A rule, the text of one that isn't understood, or neither. */
interface Held {
  rule: RecurrenceRule | null;
  foreign: string | null;
}

const isSameHeld = (one: unknown, other: unknown) => JSON.stringify(one) === JSON.stringify(other);

/** What both forms share: the value, the words, and what the start says. */
function useRecurrence(props: RuleProps, resets: number) {
  const { start, timeZone, value, defaultValue = null, valueAs = "text", labels } = props;
  const { frequencies = every, maxCount, maxUntil } = props;
  const settings = useDateSettings({ locale: props.locale, weekStartsOn: props.weekStartsOn });
  const { locale } = settings;
  const said = Object.entries(labels ?? {}).filter(([, word]) => word !== undefined);
  const words: RecurrenceEditorLabels = {
    ...english,
    cancel: settings.labels.cancel,
    ...Object.fromEntries(said),
  };
  const day = start.slice(0, 10);
  const zone = start.length > 10 ? timeZone : undefined;

  const [held, setHeld] = useResetValue<string | RecurrenceRule | null>(
    resets,
    value,
    defaultValue,
    isSameHeld,
  );
  const read = (): Held => {
    if (!held) return { rule: null, foreign: null };
    if (typeof held !== "string") return { rule: held, foreign: null };
    const rule = parseRecurrence(held, { start, timeZone: zone });
    return "unsupported" in rule ? { rule: null, foreign: held } : { rule, foreign: null };
  };
  const { rule, foreign } = read();
  const write = (next: RecurrenceRule) => formatRecurrence(next, { timeZone: zone });
  const describe = (next: RecurrenceRule) =>
    describeRecurrence(next, { start: day, locale, labels: words.sentences });

  const change = (next: RecurrenceRule | null) => {
    const out = next && valueAs === "text" ? write(next) : next;
    if (isSameHeld(out, held)) return;
    setHeld(out);
    (props.onValueChange as ((value: unknown) => void) | undefined)?.(out);
  };

  const before = useRef(day);
  useIsomorphicLayoutEffect(() => {
    const from = before.current;
    before.current = day;
    if (!rule || from === day) return;
    const moved = moveRule(rule, from, day);
    if (moved !== rule) change(moved);
  });

  return {
    ...{ rule, foreign, change, day, words, settings, describe, write, frequencies },
    limits: { maxCount, maxUntil },
    /** What the form gets. */
    text: foreign ?? (rule ? (typeof held === "string" ? held : write(rule)) : ""),
  };
}

type Recurrence = ReturnType<typeof useRecurrence>;

const heights = { sm: "@sm/recurrence:min-h-8", md: "@sm/recurrence:min-h-10" };

interface RowsProps {
  recurrence: Recurrence;
  rule: RecurrenceRule | null;
  foreign: string | null;
  onRuleChange: (rule: RecurrenceRule | null) => void;
  hasNever: boolean;
  preview: number;
  size: "sm" | "md";
  disabled: boolean;
  isReadOnly: boolean;
}

/** The one to begin with, where somebody hasn't said. */
const plainest = (frequencies: readonly RecurrenceFrequency[]) =>
  frequencies.includes("weekly") ? "weekly" : (frequencies[0] ?? "daily");

/** The fields and the sentence, for the page and for the dialog of the short form. */
function RecurrenceRows({
  recurrence: { day, words, settings, describe, frequencies, limits },
  rule,
  foreign,
  onRuleChange,
  hasNever,
  preview,
  size,
  disabled,
  isReadOnly,
}: RowsProps) {
  const id = useId();
  const { locale, weekStartsOn } = settings;
  /** What somebody is typing that is no answer yet. The rule stays a right one meanwhile. */
  const [draft, setDraft] = useState<{ of: "interval" | "count" | "until"; value: unknown } | null>(
    null,
  );
  /** The end before somebody began to type: on the way to a wrong one there are others, all unmeant. */
  const untilBefore = useRef(rule?.until);
  const root = useRef<HTMLDivElement>(null);
  useFocusHandover(root, foreign === null, () => root.current?.querySelector("select"));
  const { announce, region } = useAnnounce();
  const say = (next: RecurrenceRule | null) => {
    announce(next ? describe(next) : words.once);
    onRuleChange(next);
  };

  const put = (next: RecurrenceRule) => {
    const begins = rule?.weekStartsOn ?? weekStartsOn;
    const counts = next.frequency === "weekly" && next.interval > 1 && begins !== 1;
    say({ ...next, weekStartsOn: counts ? begins : undefined });
  };
  const start = (frequency: RecurrenceFrequency) =>
    put(withLimits(ruleFor(frequency, day, rule ?? undefined), limits));
  const long = (date: PlainDate) => formatDate(date, { locale, dateStyle: "long" });

  if (foreign !== null) {
    return (
      <div
        ref={root}
        data-slot="recurrence-editor-foreign"
        className="relative flex min-w-0 flex-col items-start gap-2 rounded-md bg-muted p-3 text-foreground text-sm"
      >
        <span data-slot="recurrence-editor-sentence" className="font-medium">
          {words.foreign}
        </span>
        {/* The rule is the same text in every language. */}
        <code
          dir="ltr"
          data-slot="recurrence-editor-code"
          className="max-w-full text-muted-foreground text-xs wrap-anywhere"
        >
          {foreign}
        </code>
        {!isReadOnly && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => start(plainest(frequencies))}
          >
            {words.replace}
          </Button>
        )}
        {region}
      </div>
    );
  }

  /** `Name` is a span over a group, which has no single field to go to. */
  const row = (
    key: string,
    label: string,
    control: (labelId: string) => ReactNode,
    Name: "label" | "span" = "label",
  ) => (
    <div
      data-slot="recurrence-editor-row"
      className="grid min-w-0 gap-x-4 gap-y-1.5 @sm/recurrence:grid-cols-[6.5rem_minmax(0,1fr)]"
    >
      <Name
        id={`${id}-${key}-label`}
        {...(Name === "label" && { htmlFor: `${id}-${key}` })}
        data-slot="recurrence-editor-label"
        className={cn(
          "flex min-w-0 items-center self-start font-medium text-foreground text-sm wrap-anywhere",
          heights[size],
        )}
      >
        {label}
      </Name>
      <div
        data-slot="recurrence-editor-controls"
        className="flex min-w-0 flex-wrap items-center gap-2"
      >
        {control(`${id}-${key}-label`)}
      </div>
    </div>
  );

  const number = (
    of: "interval" | "count",
    value: number,
    max: number,
    unit: string,
    name: { "aria-label": string } | { "aria-labelledby": string },
  ) => (
    <span data-slot="recurrence-editor-number" className="inline-flex items-center gap-2">
      <Field>
        <NumberField
          id={`${id}-${of}`}
          {...name}
          className="w-24"
          size={size}
          min={1}
          max={max}
          disabled={disabled}
          locale={locale}
          value={draft?.of === of ? null : value}
          onValueChange={(next) => {
            // An empty box counts as 1 and stays empty until somebody leaves it.
            setDraft(next === null ? { of, value: null } : null);
            if (rule) put({ ...rule, [of]: Math.min(Math.max(Math.round(next ?? 1), 1), max) });
          }}
        />
      </Field>
      <span
        id={`${id}-${of}-unit`}
        data-slot="recurrence-editor-unit"
        className="text-muted-foreground text-sm"
      >
        {unit}
      </span>
    </span>
  );

  const { maxCount, maxUntil } = limits;
  const isLimited = maxCount !== undefined || maxUntil !== undefined;
  const typed = draft?.of === "until" ? (draft.value as PlainDate | null) : undefined;
  const wrongEnd =
    typed && typed < day
      ? words.tooEarly(long(day))
      : typed && maxUntil && typed > maxUntil && words.tooLate(long(maxUntil));

  const dayText = ({ monthDay = 1, nth }: RecurrenceDay, { frequency, month }: RecurrenceRule) => {
    const isYearly = frequency === "yearly";
    // A leap year, for 29 February.
    const inYear = `2024-${month === undefined ? day.slice(5, 7) : String(month).padStart(2, "0")}`;
    const name = isYearly ? formatDate(`${inYear}-01`, { locale, parts: { month: "long" } }) : null;
    if (nth) {
      return words.nth(nth, weekdayNames(locale, "long", 0)[nth.weekday] as string, name);
    }
    if (monthDay === -1) return words.lastDay(name);
    if (!isYearly) return words.monthDay(monthDay);
    return formatDate(`${inYear}-${String(monthDay).padStart(2, "0")}`, {
      locale,
      parts: { month: "long", day: "numeric" },
    });
  };

  const onRow = () => {
    if (!rule || rule.frequency === "daily") return null;
    if (rule.frequency === "weekly") {
      return row(
        "on",
        words.on,
        (labelId) => (
          <Field className="min-w-0 flex-1">
            <WeekdayPicker
              aria-labelledby={labelId}
              size={size}
              required
              disabled={disabled}
              locale={locale}
              weekStartsOn={weekStartsOn}
              value={rule.weekdays?.length ? rule.weekdays : [weekdayOf(day)]}
              onValueChange={(weekdays: Weekday[]) => put({ ...rule, weekdays })}
            />
          </Field>
        ),
        "span",
      );
    }
    const own = dayOfRule(rule, day);
    const isOther = rule.month !== undefined && rule.month !== Number(day.slice(5, 7));
    // A rule made by hand, or in another app, may name a day that the start isn't.
    const days = isOther ? [] : daysLike(day);
    if (!days.some((one) => keyOfDay(one) === keyOfDay(own))) days.unshift(own);
    const missing = missingDay(rule, day);
    return row("on", words.on, () => (
      <>
        <Field className="min-w-0 flex-1">
          <NativeSelect
            id={`${id}-on`}
            size={size}
            disabled={disabled}
            aria-describedby={missing === null ? undefined : `${id}-missing`}
            value={keyOfDay(own)}
            onValueChange={(key) => {
              const chosen = days.find((one) => keyOfDay(one) === key);
              if (chosen) put(withDay(rule, chosen, day));
            }}
          >
            {days.map((one) => (
              <option key={keyOfDay(one)} value={keyOfDay(one)} suppressHydrationWarning>
                {dayText(one, rule)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        {missing !== null && (
          <span
            id={`${id}-missing`}
            data-slot="recurrence-editor-note"
            className="basis-full text-muted-foreground text-sm"
          >
            {words.missing(missing, rule.frequency)}
          </span>
        )}
      </>
    ));
  };

  const ends = rule?.until ? "until" : rule?.count ? "count" : "never";
  const next = rule && preview > 0 ? nextDays(rule, day, preview) : [];

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only hears that the focus has left a field
    <div
      ref={root}
      data-slot="recurrence-editor-rows"
      className="relative flex min-w-0 flex-col gap-4"
      onBlur={({ target, relatedTarget }) => {
        if (!target.closest("[data-slot=field]")?.contains(relatedTarget)) setDraft(null);
      }}
    >
      {!isReadOnly &&
        row("repeats", words.repeats, () => (
          <Field className="min-w-0 flex-1">
            <NativeSelect
              id={`${id}-repeats`}
              size={size}
              disabled={disabled}
              value={rule?.frequency ?? "never"}
              onValueChange={(chosen) =>
                chosen === "never" ? say(null) : start(chosen as RecurrenceFrequency)
              }
            >
              {(hasNever || !rule) && <option value="never">{words.never}</option>}
              {every.map(
                (frequency) =>
                  (frequencies.includes(frequency) || rule?.frequency === frequency) && (
                    <option key={frequency} value={frequency}>
                      {words[frequency]}
                    </option>
                  ),
              )}
            </NativeSelect>
          </Field>
        ))}
      {!isReadOnly &&
        rule &&
        row("interval", words.every, (labelId) =>
          number("interval", rule.interval, 999, words.unit(rule.frequency, rule.interval), {
            "aria-labelledby": `${labelId} ${id}-interval-unit`,
          }),
        )}
      {!isReadOnly && onRow()}
      {!isReadOnly &&
        rule &&
        row("ends", words.ends, () => (
          <>
            <Field className="min-w-28 flex-1">
              <NativeSelect
                id={`${id}-ends`}
                size={size}
                disabled={disabled}
                value={ends}
                onValueChange={(chosen) => {
                  const open = { ...rule, until: undefined, count: undefined };
                  setDraft(null);
                  if (chosen === "until") {
                    put({ ...open, until: untilFor(rule.frequency, day, limits) });
                  } else if (chosen === "count") put({ ...open, count: countFor(limits) });
                  else put(open);
                }}
              >
                {(!isLimited || ends === "never") && <option value="never">{words.never}</option>}
                {(!isLimited || maxUntil || ends === "until") && (
                  <option value="until">{words.endsOn}</option>
                )}
                {(!isLimited || maxCount || ends === "count") && (
                  <option value="count">{words.endsAfter}</option>
                )}
              </NativeSelect>
            </Field>
            {rule.until && (
              <Field
                className="min-w-40 flex-1"
                invalid={Boolean(wrongEnd)}
                onFocus={({ currentTarget, relatedTarget }) => {
                  if (!currentTarget.contains(relatedTarget)) untilBefore.current = rule.until;
                }}
              >
                <DatePicker
                  locale={locale}
                  weekStartsOn={weekStartsOn}
                  disabled={disabled}
                  min={day}
                  max={maxUntil}
                  value={typed === undefined ? rule.until : typed}
                  onValueChange={(until) => {
                    const fits = until && until >= day && !(maxUntil && until > maxUntil);
                    setDraft(fits ? null : { of: "until", value: until });
                    put({ ...rule, until: fits ? until : (untilBefore.current ?? rule.until) });
                  }}
                >
                  <DatePickerField aria-label={words.endDay} size={size} />
                  <DatePickerContent />
                </DatePicker>
                {wrongEnd && <FieldError>{wrongEnd}</FieldError>}
              </Field>
            )}
            {rule.count !== undefined &&
              number("count", rule.count, maxCount ?? 999, words.times(rule.count), {
                "aria-label": words.endCount,
              })}
          </>
        ))}
      <div
        data-slot="recurrence-editor-summary"
        className="flex min-w-0 gap-2.5 rounded-md bg-muted p-3 text-foreground text-sm"
      >
        <RepeatIcon
          aria-hidden="true"
          data-slot="recurrence-editor-icon"
          className="mt-[calc((1lh-1rem)/2)] size-4 shrink-0 text-muted-foreground"
        />
        <div data-slot="recurrence-editor-text" className="flex min-w-0 flex-col gap-1">
          <span
            data-slot="recurrence-editor-sentence"
            className="wrap-break-word"
            suppressHydrationWarning
          >
            {rule ? describe(rule) : words.once}
          </span>
          {next.length > 0 && (
            <span
              data-slot="recurrence-editor-next"
              className="flex flex-wrap gap-x-3 text-muted-foreground text-xs/5"
            >
              <span data-slot="recurrence-editor-next-label">{words.next}</span>
              {next.map((date) => (
                <time key={date} dateTime={date} suppressHydrationWarning>
                  {formatDate(date, {
                    locale,
                    parts: { weekday: "short", day: "numeric", month: "short", year: "numeric" },
                  })}
                </time>
              ))}
            </span>
          )}
        </div>
      </div>
      {region}
    </div>
  );
}

type ElementProps<Element extends "div" | "button"> = Omit<
  ComponentPropsWithoutRef<Element>,
  keyof RecurrenceSelectOwnProps | keyof RecurrenceValueProps | "children"
>;

export interface RecurrenceEditorOwnProps extends RecurrenceSelectOwnProps {
  /** So many of the next dates stand below the sentence. Default `3`. */
  preview?: number | undefined;
  /** Shows the sentence alone. The rule is still sent. Default `false`. */
  readOnly?: boolean | undefined;
}

export type RecurrenceEditorProps = RecurrenceEditorOwnProps &
  RecurrenceValueProps &
  ElementProps<"div">;

/**
 * Says how something repeats: how often, on which days and how long, with the whole rule as a sentence
 * and its next dates below. `aria-label` names it, and every other prop goes to the element around it.
 */
export const RecurrenceEditor = forwardRef<HTMLDivElement, RecurrenceEditorProps>(
  function RecurrenceEditor(props, forwardedRef) {
    const { key, ref } = useFormReset(forwardedRef);
    const [own, others] = split(props);
    const {
      required = false,
      size = "md",
      disabled = false,
      readOnly = false,
      preview = 3,
      name,
      form,
      className,
      "aria-label": label,
      "aria-labelledby": labelledBy,
      "aria-describedby": describedBy,
      ...rest
    } = others;
    const recurrence = useRecurrence(own, key);
    const { rule, foreign, words, change, text } = recurrence;
    const group = useRef<HTMLFieldSetElement>(null);
    const focusRef = {
      get current() {
        return group.current?.querySelector<HTMLElement>("select, button") ?? null;
      },
    };
    return (
      <div
        {...rest}
        ref={ref}
        data-slot="recurrence-editor"
        data-size={size}
        className={cn("@container/recurrence relative w-full min-w-0", className)}
      >
        <FormValue
          value={text}
          name={name}
          form={form}
          disabled={disabled}
          readOnly={readOnly}
          focusRef={focusRef}
        >
          {(field) => (
            <Fieldset
              ref={group}
              data-slot="recurrence-editor-group"
              className="min-w-0"
              disabled={field.disabled}
              aria-label={
                labelledBy || field["aria-labelledby"] ? undefined : (label ?? words.repeats)
              }
              aria-labelledby={labelledBy ?? (label ? undefined : field["aria-labelledby"])}
              aria-describedby={
                [field["aria-describedby"], describedBy].filter(Boolean).join(" ") || undefined
              }
              onFocus={field.onFocus}
              onBlur={field.onBlur}
            >
              <RecurrenceRows
                {...{ recurrence, rule, foreign, size, preview, isReadOnly: readOnly }}
                onRuleChange={change}
                hasNever={!required}
                disabled={field.disabled}
              />
            </Fieldset>
          )}
        </FormValue>
      </div>
    );
  },
);

export type RecurrenceSelectProps = RecurrenceSelectOwnProps &
  RecurrenceValueProps &
  ElementProps<"button">;

/** What is worked on in the dialog. It counts once somebody presses Done. */
function CustomRule({
  recurrence,
  onDone,
  onCancel,
  ...rows
}: Pick<RowsProps, "recurrence" | "hasNever" | "size"> & {
  onDone: (rule: RecurrenceRule | null) => void;
  onCancel: () => void;
}) {
  const { words, day, frequencies, limits } = recurrence;
  const [held, setHeld] = useState<Held>(() =>
    recurrence.rule || recurrence.foreign !== null
      ? recurrence
      : { rule: withLimits(ruleFor(plainest(frequencies), day), limits), foreign: null },
  );
  return (
    <>
      <div data-slot="recurrence-select-editor" className="@container/recurrence min-w-0">
        <RecurrenceRows
          {...rows}
          {...{ recurrence, rule: held.rule, foreign: held.foreign, preview: 3 }}
          disabled={false}
          isReadOnly={false}
          onRuleChange={(rule) => setHeld({ rule, foreign: null })}
        />
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          {words.cancel}
        </Button>
        <Button
          type="button"
          onClick={() => (held.foreign === null ? onDone(held.rule) : onCancel())}
        >
          {words.done}
        </Button>
      </DialogFooter>
    </>
  );
}

const CUSTOM = "custom";

/**
 * The short form: the rules that most people want, in a select, and "Custom…" for a Recurrence Editor
 * in a dialog. In a Field its label names it. Every other prop, and `ref`, goes to the button.
 */
export const RecurrenceSelect = forwardRef<HTMLButtonElement, RecurrenceSelectProps>(
  function RecurrenceSelect(props, forwardedRef) {
    const trigger = useRef<HTMLButtonElement>(null);
    const { key, ref } = useFormReset(useMergedRefs(trigger, forwardedRef));
    const [own, others] = split(props);
    const { required = false, size = "md", disabled, name, form, className, ...rest } = others;
    const recurrence = useRecurrence(own, key);
    const { rule, foreign, words, change, text, day, settings, describe, write } = recurrence;
    const [isOpen, setIsOpen] = useState(false);

    const common = commonRules(day, settings.weekend, recurrence.frequencies).map((each) =>
      withLimits(each, recurrence.limits),
    );
    const chosen = rule && common.find((each) => isSameRule(each, rule, day));
    const items: { value: string | null; label: string }[] = [
      ...common.map((each) => ({ value: write(each), label: describe(each) })),
      { value: CUSTOM, label: words.custom },
    ];
    if (rule && !chosen) items.splice(-1, 0, { value: text, label: describe(rule) });
    if (foreign !== null) items.splice(-1, 0, { value: foreign, label: words.foreign });
    if (!required || !text) items.unshift({ value: null, label: words.once });

    return (
      <>
        <Select
          items={items}
          name={name}
          form={form}
          disabled={disabled}
          value={chosen ? write(chosen) : text || null}
          onValueChange={(next) => {
            if (next === CUSTOM) setIsOpen(true);
            else change(common.find((each) => write(each) === next) ?? null);
          }}
        >
          <SelectTrigger
            aria-label={rest["aria-labelledby"] ? undefined : words.repeats}
            {...rest}
            ref={ref}
            data-slot="recurrence-select"
            size={size}
            className={cn("w-full", className)}
          >
            <SelectValue
              className="data-placeholder:text-inherit forced-colors:data-placeholder:text-inherit"
              suppressHydrationWarning
            />
          </SelectTrigger>
          <SelectContent>
            {items.map(({ value, label }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogContent finalFocus={trigger} closeLabel={words.cancel}>
            <DialogTitle>{words.repeats}</DialogTitle>
            <CustomRule
              {...{ recurrence, size, hasNever: !required }}
              onCancel={() => setIsOpen(false)}
              onDone={(next) => {
                change(next);
                setIsOpen(false);
              }}
            />
          </DialogContent>
        </Dialog>
      </>
    );
  },
);
