"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import { CalendarIcon } from "lucide-react";
import { type FocusEvent, forwardRef, type ReactNode, useId, useRef, useState } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { FieldGroupInput, useFieldGroup } from "../../hooks/use-field-group.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { formatDate, type HourCycle } from "../../lib/date-format.js";
import {
  daysBetween,
  isPlainDate,
  type PlainDate,
  type PlainDateTime,
  type PlainTime,
  parseTime,
} from "../../lib/date-utils.js";
import type { FieldSize } from "../../lib/field-styles.js";
import type { FieldVariant } from "../../lib/field-variants.js";
import {
  type LooseDateReading,
  type ParseLooseDateOptions,
  parseLooseDate,
} from "../../lib/loose-date.js";
import { type TimeZoneId, toWallTime } from "../../lib/time-zone.js";
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  type AutocompleteInputProps,
  AutocompleteItem,
  AutocompleteList,
} from "./autocomplete.js";

/** Why a text or a date can't be used. "unreadable" is a text that is no date. */
export type DateTextInputProblem = "unreadable" | "too-early" | "too-late";

export interface DateTextInputLabels {
  /**
   * What stands below the empty field. Both examples come in the reader's language. Default "Try 24
   * December or tomorrow".
   */
  example: (date: string, day: string) => string;
  /** Default "Enter a date, such as 24 December or tomorrow." */
  unreadable: (date: string, day: string) => string;
  /** Default "Enter 1 January 2026 or later." The date is written already. */
  tooEarly: (min: string) => string;
  /** Default "Enter 31 December 2026 or earlier." */
  tooLate: (max: string) => string;
  /** The name of the button that empties the field. Default "Clear". */
  clear: string;
}

const english: Omit<DateTextInputLabels, "clear"> = {
  example: (date, day) => `Try ${date} or ${day}`,
  unreadable: (date, day) => `Enter a date, such as ${date} or ${day}.`,
  tooEarly: (min) => `Enter ${min} or later.`,
  tooLate: (max) => `Enter ${max} or earlier.`,
};

export interface DateTextInputOwnProps {
  /** The date, when you keep it yourself: "2026-12-24", or "2026-12-24T15:00" with `withTime`. `null` is none. */
  value?: PlainDate | PlainDateTime | null | undefined;
  /** What it starts with, and goes back to when the form resets. Default empty. */
  defaultValue?: PlainDate | PlainDateTime | null | undefined;
  /**
   * Runs when a text is taken, by Enter, Tab, leaving the field or choosing a suggestion: with the
   * date, or with `null` for an empty field and for a text that can't be read.
   */
  onValueChange?: ((value: PlainDate | PlainDateTime | null) => void) | undefined;
  /** Lists the readings while a text has more than one. Default `true`. */
  suggestions?: boolean | undefined;
  /** Which "Friday" and which "24/12" are meant: the next, the last or the closest. Default `"future"`. */
  bias?: ParseLooseDateOptions["bias"] | undefined;
  /** Reads a time too, "tomorrow at 3pm", and gives date-times. Default `false`. */
  withTime?: boolean | undefined;
  /** The time of a date that was typed without one, with `withTime`. Default `"09:00"`. */
  defaultTime?: PlainTime | undefined;
  /** Reads words of your own, such as "payday". It is asked first, and gives a date or `null`. */
  parse?: ParseLooseDateOptions["parse"] | undefined;
  /** The first date allowed. An earlier one can be typed and is then wrong. */
  min?: string | null | undefined;
  /** The last date allowed. A day counts with all its hours. */
  max?: string | null | undefined;
  /** The language that is read and written. Default: the DateSettingsProvider's, else the reader's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Where it is today. Default: the DateSettingsProvider's, else where the reader is. */
  timeZone?: TimeZoneId | undefined;
  /** A clock with AM and PM, or one to 23. Default: the locale's. */
  hourCycle?: HourCycle | undefined;
  /** The name the date is submitted under: the date, and not the text. */
  name?: string | undefined;
  /** The id of a form that isn't around the field. */
  form?: string | undefined;
  /** Refuses an empty field. Default `false`. */
  required?: boolean | undefined;
  /** Takes the field out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** It can be read, focused, copied and submitted but not changed. Default `false`. */
  readOnly?: boolean | undefined;
  /** Marks the field as wrong, whatever is in it. */
  invalid?: boolean | undefined;
  /** The height and the text, as Input's: 32, 40 or 44px high. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** Before the text. `null` for none. Default: a calendar. */
  icon?: ReactNode | undefined;
  /** Shows a button that empties the field. Default `false`. */
  clearable?: boolean | undefined;
  /** Called when a text or a date that can't be used is taken. */
  onInvalid?: ((reason: DateTextInputProblem) => void) | undefined;
  /** Your own words. Those you leave out are English. */
  labels?:
    | { [Name in keyof DateTextInputLabels]?: DateTextInputLabels[Name] | undefined }
    | undefined;
}

export type DateTextInputProps = Omit<
  AutocompleteInputProps,
  | keyof DateTextInputOwnProps
  | "className"
  | "showClear"
  | "clearLabel"
  | "statusLabel"
  | "loading"
  | "render"
> &
  DateTextInputOwnProps & {
    /** For the element around the field and the line below it. */
    className?: string | undefined;
  };

interface Row extends LooseDateReading {
  /** "tomorrow", "in 8 days". */
  distance: string;
}

/** What is being typed, and what it can mean. */
interface Typing {
  text: string;
  rows: Row[];
}

const isDate = (value: string | null | undefined): value is string => {
  const [day, time, rest] = (value ?? "").split("T");
  return isPlainDate(day) && (time === undefined || parseTime(time) !== null) && rest === undefined;
};

// A date that we wrote reads in its own language's direction: "18. März" would lose its 18 on a page
// from right to left.
// Physical sides: text-right. On such a page it stays on the right, where it was typed.
const writtenClasses = "[&_input]:[unicode-bidi:plaintext] rtl:[&_input]:text-right";

/** Only the input inside is the control, so the name and the hint are its own. */
const notAGroup = {
  role: undefined,
  "aria-labelledby": undefined,
  "aria-describedby": undefined,
};

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

/**
 * One text field that reads dates as people write them: "24 dec", "tomorrow", "in 3 weeks". Below it
 * stands what the text was taken for. `className` styles the whole; `ref` and every other prop go to
 * the input.
 */
export const DateTextInput = forwardRef<HTMLInputElement, DateTextInputProps>(
  function DateTextInput(
    {
      value: ownValue,
      defaultValue = null,
      onValueChange,
      suggestions = true,
      bias = "future",
      withTime = false,
      defaultTime,
      parse,
      min,
      max,
      locale: ownLocale,
      timeZone: ownZone,
      hourCycle: ownHourCycle,
      name,
      form,
      required,
      disabled,
      readOnly = false,
      invalid,
      size = "md",
      variant,
      icon = <CalendarIcon />,
      clearable = false,
      onInvalid,
      labels,
      className,
      onBlur,
      onKeyDown,
      "aria-describedby": describedBy,
      ...props
    },
    forwardedRef,
  ) {
    const root = useRef<HTMLDivElement>(null);
    const input = useRef<HTMLInputElement>(null);
    const ref = useMergedRefs(input, forwardedRef);
    const lineId = useId();
    const { announce, region } = useAnnounce();
    const settings = useDateSettings({
      locale: ownLocale,
      timeZone: ownZone,
      hourCycle: ownHourCycle,
      labels: { clear: labels?.clear },
    });
    const { locale, hourCycle, timeZone } = settings;

    const [own, setOwn] = useState(defaultValue);
    const given = ownValue === undefined ? own : ownValue;
    const value = isDate(given) ? given : null;
    /** `null` while the field shows its value. */
    const [typing, setTyping] = useState<Typing | null>(null);
    const [open, setOpen] = useState(false);
    const [isMarked, setIsMarked] = useState(false);
    // A date that comes from the owner takes the place of what is being typed.
    const [known, setKnown] = useState(value);
    if (known !== value) {
      setKnown(value);
      setTyping(null);
    }
    const highlighted = useRef<Row | undefined>(undefined);

    const write = (date: string, dateStyle: "long" | "full" = "long") =>
      formatDate(date, { locale, dateStyle, ...(withTime && { timeStyle: "short", hourCycle }) });
    const say = <Name extends keyof typeof english>(name: Name) => labels?.[name] ?? english[name];

    const isEarly = (date: string) => Boolean(min) && date.slice(0, min?.length) < String(min);
    const isLate = (date: string) => Boolean(max) && date.slice(0, max?.length) > String(max);
    const problemOf = (text: string, date: string | null): DateTextInputProblem | null => {
      if (!date) return text.trim() ? "unreadable" : null;
      return isEarly(date) ? "too-early" : isLate(date) ? "too-late" : null;
    };

    /** Reads with the day it is now: a page may stand open overnight. */
    const read = (text: string): Row[] => {
      const today = toWallTime(Date.now(), timeZone).slice(0, 10);
      // What the field wrote itself, brought back by hand.
      const kept = value && text.trim() === write(value) ? () => value : parse;
      const away = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
      const isOut = (date: string) => Number(isEarly(date) || isLate(date));
      return parseLooseDate(text, {
        ...{ locale, today, bias, withTime, defaultTime, hourCycle },
        parse: kept,
      })
        .map((reading) => ({
          ...reading,
          distance: away.format(daysBetween(today, reading.value.slice(0, 10)), "day"),
        }))
        .sort((a, b) => isOut(a.value) - isOut(b.value));
    };

    const examples = () => {
      const date = formatDate("2026-12-24T15:00", {
        locale,
        hourCycle,
        parts: {
          day: "numeric",
          month: "long",
          ...(withTime && { hour: "numeric", minute: "2-digit" }),
        },
      });
      const day = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
      return [date, day.format(bias === "past" ? -1 : 1, "day")] as const;
    };
    const explain = (problem: DateTextInputProblem): string => {
      if (problem === "unreadable") return say("unreadable")(...examples());
      return problem === "too-early"
        ? say("tooEarly")(write(min as string))
        : say("tooLate")(write(max as string));
    };

    const text = typing ? typing.text : value ? write(value) : "";
    // The form has the date from the first key on, whatever sends it.
    const current = typing ? (typing.rows[0]?.value ?? null) : value;
    const problem = problemOf(text, current);
    if (isMarked && !problem) setIsMarked(false);

    const group = useFieldGroup({
      value: current,
      name,
      form,
      required,
      disabled,
      readOnly,
      invalid: invalid || isMarked,
      message: problem ? explain(problem) : undefined,
    });
    const [resets, setResets] = useState(0);
    if (group.resets !== resets) {
      setResets(group.resets);
      setOwn(defaultValue);
      setTyping(null);
      setIsMarked(false);
    }

    /** Takes what is typed, or the reading somebody chose, and writes it in the locale's form. */
    const take = (chosen?: Row, typed = typing): DateTextInputProblem | null => {
      if (!typed && !chosen) return null;
      const written = typed?.text ?? "";
      const next = (chosen ?? read(written)[0])?.value ?? null;
      const wrong = problemOf(chosen ? "" : written, next);
      setOpen(false);
      setTyping(wrong === "unreadable" ? { text: written, rows: [] } : null);
      setOwn(next);
      setKnown(next);
      if (next !== value) onValueChange?.(next);
      if (wrong) {
        // In a Field the mark comes with its sentence, when the Field checks. Without one nobody else
        // would say that something is wrong.
        setIsMarked(!root.current?.closest("[data-slot=field]"));
        onInvalid?.(wrong);
      }
      return wrong;
    };

    const leave = (event: FocusEvent<HTMLInputElement>) => {
      // Somebody who looks something up in another window comes back to what they were typing.
      const { activeElement } = event.currentTarget.getRootNode() as Document | ShadowRoot;
      if (activeElement !== event.currentTarget) take();
    };

    const rows = typing?.rows ?? [];
    // One reading stands below the field already: a list of it would only cover what comes next.
    const offered = suggestions && rows.length > 1;
    const isOpen = open && offered;
    const labelledBy = group.rootProps["aria-labelledby"];
    const isDisabled = group.partProps.disabled;
    const isIdle = !typing && !value;
    const line = (() => {
      if (isMarked && problem) return explain(problem);
      if (typing?.text.trim()) {
        const [first] = rows;
        return (
          first && (
            <>
              <span data-slot="date-text-input-date" className="text-foreground">
                {first.label}
              </span>{" "}
              {first.distance}
            </>
          )
        );
      }
      if (value && !typing) return write(value, "full");
      return isDisabled || readOnly ? null : say("example")(...examples());
    })();

    return (
      <div
        {...group.rootProps}
        {...notAGroup}
        ref={root}
        data-slot="date-text-input"
        data-size={size}
        className={cn("relative w-full min-w-0", className)}
      >
        {/* In a Field of its own: the input would take the label and send the text, and not the date. */}
        <BaseField.Root render={contentsOnly}>
          <Autocomplete
            items={suggestions ? rows : []}
            filter={null}
            mode={suggestions ? "list" : "none"}
            itemToStringValue={(row: Row) => row.label}
            value={text}
            disabled={isDisabled}
            readOnly={readOnly}
            form={form}
            open={isOpen}
            onOpenChange={(next) => setOpen(next)}
            onItemHighlighted={(row) => {
              highlighted.current = row;
            }}
            onItemSelect={(row: Row) => {
              take(row);
              announce("");
            }}
            onValueChange={(next, { reason }) => {
              if (reason === "item-press") return;
              const typed = { text: next, rows: read(next) };
              if (reason === "clear-press") {
                take(undefined, typed);
                return;
              }
              setTyping(typed);
              setOpen(true);
              announce(typed.rows[0]?.label ?? "");
            }}
          >
            <AutocompleteInput
              autoComplete="off"
              {...props}
              {...group.partProps}
              ref={ref}
              size={size}
              variant={variant}
              className={!typing && value ? writtenClasses : undefined}
              icon={icon}
              showClear={clearable && !isIdle}
              clearLabel={settings.labels.clear}
              // Its readings are said, and not how many there are.
              statusLabel={() => ""}
              {...(labelledBy && { "aria-labelledby": labelledBy })}
              aria-describedby={
                [group.rootProps["aria-describedby"], describedBy, line && lineId]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
              {...(!suggestions && {
                role: "textbox",
                "aria-expanded": undefined,
                "aria-haspopup": undefined,
                "aria-autocomplete": undefined,
              })}
              onBlur={(event) => {
                onBlur?.(event);
                leave(event);
              }}
              onKeyDown={(event) => {
                onKeyDown?.(event);
                if (event.defaultPrevented || event.nativeEvent.isComposing) return;
                const chosen = isOpen ? highlighted.current : undefined;
                if (event.key === "Tab") {
                  // Without a marked suggestion, leaving the field takes the text.
                  if (chosen) take(chosen);
                } else if (event.key === "Enter" && !chosen && typing) {
                  // Enter takes the text, and the next one sends the form: a guess is seen before it
                  // goes. On a suggestion, the list takes that one.
                  event.preventDefault();
                  const wrong = take();
                  announce(wrong ? explain(wrong) : "");
                } else if (event.key === "Escape" && !isOpen) {
                  // The text stays, and a dialog around the field hears of the key.
                  event.preventBaseUIHandler();
                  event.preventDefault();
                }
              }}
            />
            {suggestions && (
              <AutocompleteContent>
                <AutocompleteList>
                  {(row: Row) => (
                    // With large text the distance goes below the date, before the date breaks.
                    <AutocompleteItem key={row.value} value={row} className="flex-wrap gap-y-0">
                      <span data-slot="date-text-input-option" className="min-w-0 flex-1 basis-40">
                        {row.label}
                      </span>
                      <span data-slot="date-text-input-distance" className="text-muted-foreground">
                        {row.distance}
                      </span>
                    </AutocompleteItem>
                  )}
                </AutocompleteList>
              </AutocompleteContent>
            )}
          </Autocomplete>
        </BaseField.Root>
        <p
          id={lineId}
          data-slot="date-text-input-reading"
          // Its room is kept, so that nothing below moves while somebody types.
          className={cn(
            "mt-1.5 wrap-break-word text-muted-foreground",
            size === "sm" ? "min-h-4 text-xs" : "min-h-5 text-sm",
            // The Field's own sentence stands in its place then.
            "empty:in-[[data-slot=field][data-invalid]]:hidden",
            isMarked && "text-destructive",
          )}
        >
          {line && <bdi suppressHydrationWarning>{line}</bdi>}
        </p>
        {region}
        <FieldGroupInput {...group.inputProps} />
      </div>
    );
  },
);
