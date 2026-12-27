"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import { XIcon } from "lucide-react";
import {
  type ClipboardEvent,
  type ComponentPropsWithoutRef,
  type FocusEvent,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
  useContext,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import {
  DateSegment,
  type DateSegmentPart,
  useDateSegments,
} from "../../hooks/use-date-segments.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { FieldGroupInput, useFieldGroup } from "../../hooks/use-field-group.js";
import { writeDigits } from "../../lib/date-segments.js";
import { type DurationUnit, formatDuration } from "../../lib/duration-format.js";
import {
  durationRules,
  isUnitLetter,
  lengthExamples,
  lengthOf,
  readLength,
  shownUnits,
  stepLength,
  unitName,
  unitSeconds,
  unitWords,
  wholeLength,
} from "../../lib/duration-parts.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import { Toggle } from "./toggle.js";
import { ToggleGroup } from "./toggle-group.js";

/** Why a length can't be used. "unreadable" is a text that is none. */
export type DurationFieldProblem = "unreadable" | "too-short" | "too-long";

export interface DurationFieldPreset {
  /** Counts `unit`, as the value does. */
  value: number;
  /** Default: the length, "1 hr 30 min". */
  label?: string | undefined;
}

export interface DurationFieldLabels {
  /** A part that isn't filled in. Default "Empty". */
  empty: string;
  /** The name of the button that empties the field. Default "Clear". */
  clear: string;
  /** The name of the chips. Default "Common lengths". */
  presets: string;
  /** What stands below an empty text. Both examples are in the reader's language. Default "Try 1h 30m or 90 min". */
  example: (first: string, second: string) => string;
  /** Default "Enter a length of time, such as 1h 30m or 90 min." */
  unreadable: (first: string, second: string) => string;
  /** Default "Enter 15 minutes or more." The length is written already. */
  tooShort: (min: string) => string;
  /** Default "Enter 8 hours or less." */
  tooLong: (max: string) => string;
}

const english = {
  presets: "Common lengths",
  example: (first, second) => `Try ${first} or ${second}`,
  unreadable: (first, second) => `Enter a length of time, such as ${first} or ${second}.`,
  tooShort: (min) => `Enter ${min} or more.`,
  tooLong: (max) => `Enter ${max} or less.`,
} satisfies Partial<DurationFieldLabels>;

export interface DurationFieldOwnProps {
  /** What the value counts, and `min`, `max`, `step` and `presets` with it. Default `"minute"`. */
  unit?: DurationUnit | undefined;
  /** The parts that are shown. Default: the hours and what is below them, down to `unit`. */
  units?: readonly DurationUnit[] | undefined;
  /** A number for each part, or one text such as "1h 30m". Default `"parts"`. */
  entry?: "parts" | "text" | undefined;
  /** The shortest length allowed. A shorter one can be typed and is then wrong. Default 0. */
  min?: number | undefined;
  /** The longest length allowed. */
  max?: number | undefined;
  /** What the arrow keys add, to the next full step. Default: 1 in the smallest part. */
  step?: number | undefined;
  /** Lengths to choose with one press, as chips below the field. */
  presets?: readonly (number | DurationFieldPreset)[] | undefined;
  /** The language of the units and the digits. Default: the DateSettingsProvider's, else the reader's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The name the value is submitted under. */
  name?: string | undefined;
  /** The id of a form that isn't around the field. */
  form?: string | undefined;
  /** Refuses an empty field. Zero is a value. Default `false`. */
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
  /** Shows a button that empties the field. Default `false`. */
  clearable?: boolean | undefined;
  /** Before the length, such as an icon. */
  prefix?: ReactNode | undefined;
  /** Behind the length, such as a button. */
  suffix?: ReactNode | undefined;
  /** Called when the focus leaves the field, or Enter is pressed, and what stands there can't be used. */
  onInvalid?: ((reason: DurationFieldProblem) => void) | undefined;
  /** The first part or the text, to focus the field from code. */
  inputRef?: Ref<HTMLInputElement> | undefined;
  /** Puts the focus in the field when it appears. */
  autoFocus?: boolean | undefined;
  /** Your own words. Those you leave out are English, or a DateSettingsProvider's. */
  labels?:
    | { [Name in keyof DurationFieldLabels]?: DurationFieldLabels[Name] | undefined }
    | undefined;
}

export interface DurationFieldNumberProps {
  /** `"number"` counts `unit`, `"iso"` is a text such as "PT1H30M". Default `"number"`. */
  valueAs?: "number" | undefined;
  /** The length, when you keep it yourself. `null` is empty, and 0 is not. */
  value?: number | null | undefined;
  /** What it starts with, and goes back to when the form resets. Default empty. */
  defaultValue?: number | null | undefined;
  /** Called with the length, and with `null` when the field is empty or holds a text that is none. */
  onValueChange?: ((value: number | null) => void) | undefined;
}

export interface DurationFieldIsoProps {
  valueAs: "iso";
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  onValueChange?: ((value: string | null) => void) | undefined;
}

export type DurationFieldProps = Omit<
  ComponentPropsWithoutRef<"div">,
  keyof DurationFieldOwnProps | "children" | "defaultValue"
> &
  DurationFieldOwnProps &
  (DurationFieldNumberProps | DurationFieldIsoProps);

/** Stands in a part that is empty. A 0 would be a value. */
const NONE = "–";

const gaps: Record<FieldSize, string> = { sm: "gap-1.5", md: "gap-2", lg: "gap-2" };

const partClasses = [
  "h-6 items-center rounded-sm px-1",
  // Chromium draws the text of an input that is higher than its line one pixel lower than the unit beside it.
  "[&>input]:my-auto [&>input]:h-[1lh]",
  "data-empty:not-focus-within:text-muted-foreground",
  "focus-within:bg-primary focus-within:text-primary-foreground",
  // The fill is what says where one types, and forced colours would take it away.
  "forced-colors:focus-within:bg-[Highlight] forced-colors:focus-within:text-[HighlightText] forced-colors:focus-within:forced-color-adjust-none",
];

const textClasses = [
  "min-w-0 flex-1 border-0 bg-transparent p-0 text-[length:inherit] text-inherit leading-[inherit] outline-none",
  "disabled:cursor-[inherit] forced-colors:disabled:text-[GrayText]",
  fieldClasses.typing,
];

// A length that we wrote reads in its own language's direction, whatever the page's is.
// Physical sides: text-left, text-right. It stays on the side of the page where it was typed.
const writtenClasses = "text-left [unicode-bidi:plaintext] rtl:text-right";

const slotClasses =
  "flex shrink-0 items-center text-muted-foreground empty:hidden [&_svg]:size-4 [&_svg]:shrink-0";

const clearClasses = [
  "-me-1 inline-flex size-6 shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-sm text-muted-foreground",
  "transition-[color,background-color,box-shadow] duration-150 motion-reduce:transition-none",
  "hover:bg-(--field-hover,--theme(--color-muted)) hover:text-foreground",
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
  "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
];

const directions: Record<string, 1 | -1 | undefined> = {
  ArrowUp: 1,
  PageUp: 1,
  ArrowDown: -1,
  PageDown: -1,
};

/** Whether a key is meant for the field, and not for the browser, an input method or somebody before us. */
const isOurs = (event: KeyboardEvent) =>
  !(event.ctrlKey || event.metaKey || event.altKey) &&
  !event.defaultPrevented &&
  !event.nativeEvent.isComposing;

/**
 * A length of time, such as 1 hour 30 minutes: a number for each unit, or one text that is read. The
 * value is a number of `unit`, or ISO text. `className`, `ref` and every other prop go to the element
 * around the field and its chips. To focus the field from code, use `inputRef`.
 */
export const DurationField = forwardRef<HTMLDivElement, DurationFieldProps>(function DurationField(
  {
    valueAs = "number",
    value: ownValue,
    defaultValue = null,
    onValueChange,
    unit = "minute",
    units,
    entry = "parts",
    min = 0,
    max = Number.POSITIVE_INFINITY,
    step = 0,
    presets,
    locale: ownLocale,
    name,
    form,
    required,
    disabled,
    readOnly = false,
    invalid,
    size = "md",
    variant,
    clearable = false,
    prefix,
    suffix,
    onInvalid,
    inputRef,
    autoFocus,
    labels,
    className,
    id,
    "aria-label": label,
    "aria-labelledby": labelledBy,
    "aria-describedby": describedBy,
    ...props
  },
  forwardedRef,
) {
  const isText = entry === "text";
  const shown = shownUnits(unit, units);
  const [firstUnit = unit] = shown;
  const lastUnit = shown.at(-1) ?? unit;

  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwardedRef, () => root.current as HTMLDivElement, []);
  /** Another first part is another input. */
  const first = isText ? "[data-field-group-part]" : `[data-date-segment=${firstUnit}]`;
  const control = () => root.current?.querySelector<HTMLInputElement>(first);
  useImperativeHandle(inputRef, () => root.current?.querySelector(first) as HTMLInputElement, [
    first,
  ]);
  const inherited = useContext(FieldVariantContext);
  const lineId = useId();
  const { announce, region } = useAnnounce();
  const settings = useDateSettings({
    locale: ownLocale,
    labels: { clear: labels?.clear, empty: labels?.empty },
  });
  const { locale } = settings;
  const say = <Name extends keyof typeof english>(which: Name) =>
    (labels?.[which] ?? english[which]) as DurationFieldLabels[Name];

  // Everything is counted in seconds from here on.
  const [least, most, grid] = [min, max, step].map((count) => count * unitSeconds[unit]) as [
    number,
    number,
    number,
  ];
  const write = (length: number, style: "long" | "short" | "narrow" = "long") =>
    formatDuration(length, { units: shown, style, locale });

  const [own, setOwn] = useState<number | string | null>(defaultValue);
  const given = ownValue === undefined ? own : ownValue;
  const length = lengthOf(given, unit);
  /** What is being typed as a text. `null` while the field shows its value. */
  const [typing, setTyping] = useState<string | null>(null);
  const [isMarked, setIsMarked] = useState(false);
  // A value that comes from the owner takes the place of what is being typed.
  const [known, setKnown] = useState(given);
  if (known !== given) {
    setKnown(given);
    setTyping(null);
  }

  const read = (text: string) =>
    // What the field wrote itself, brought back by hand, is still the value with all it holds.
    length !== null && text.trim() === write(length, "narrow")
      ? length
      : readLength(text, shown, locale);
  // The form has the length from the first key on, whatever sends it.
  const current = typing === null ? length : read(typing);
  const isUnreadable = current === null && Boolean(typing?.trim());

  const problemOf = (seconds: number | null): DurationFieldProblem | undefined => {
    if (seconds === null) return;
    const seen = wholeLength(seconds, shown);
    return seen < least ? "too-short" : seen > most ? "too-long" : undefined;
  };
  const problem = isUnreadable ? "unreadable" : problemOf(current);
  if (isMarked && !problem) setIsMarked(false);
  const explain = (reason: DurationFieldProblem) => {
    if (reason === "unreadable") return say("unreadable")(...lengthExamples(shown, locale));
    return reason === "too-short" ? say("tooShort")(write(least)) : say("tooLong")(write(most));
  };
  const complain = (reason: DurationFieldProblem) => {
    // In a Field the mark comes with its sentence, when the Field checks. Without one nobody else
    // would say that something is wrong.
    setIsMarked(!root.current?.closest("[data-slot=field]"));
    onInvalid?.(reason);
  };

  const asValue = (seconds: number) =>
    valueAs === "iso" ? formatDuration(seconds, { style: "iso" }) : seconds / unitSeconds[unit];
  const change = (next: number | null) => {
    if (next === length) return;
    const value = next === null ? null : asValue(next);
    setOwn(value);
    setKnown(value);
    (onValueChange as ((value: number | string | null) => void) | undefined)?.(value);
  };

  const group = useFieldGroup({
    name,
    form,
    value: current === null ? null : String(asValue(current)),
    required,
    disabled,
    readOnly,
    invalid: invalid || isMarked,
    message: problem && explain(problem),
  });
  const [resets, setResets] = useState(0);
  if (group.resets !== resets) {
    setResets(group.resets);
    setOwn(defaultValue);
    setTyping(null);
    setIsMarked(false);
  }
  const isFixed = group.disabled || readOnly;

  // As a text the parts rest, and only hold the value.
  const field = useDateSegments<DurationFieldProblem>({
    parts: shown.map((type) => ({ type })),
    rules: durationRules(shown, locale, most),
    value: length === null ? null : String(wholeLength(length, shown)),
    onValueChange: (text) => change(text === null ? null : Number(text)),
    check: (text) => problemOf(Number(text)),
    // What is left half filled is whole, so the reason is always one of ours.
    onInvalid: (reason) => complain(reason as DurationFieldProblem),
    locale,
    readOnly,
    emptyLabel: settings.labels.empty,
    resets: group.resets,
  });

  /** Where an arrow key goes from here, or `null` for any other key. */
  const stepBy = (event: KeyboardEvent, part: DurationUnit): number | null => {
    const by = directions[event.key];
    if (!by || readOnly || !isOurs(event)) return null;
    event.preventDefault();
    const leap = event.key.startsWith("Page");
    return stepLength(current, part, by, { shown, step: grid, min: least, max: most, leap });
  };

  const take = () => {
    if (typing === null) return;
    if (!isUnreadable) setTyping(null);
    change(current);
    if (problem) complain(problem);
  };

  /** Below a text: what is wrong, what it was taken for, or how it could be written. */
  const description = (() => {
    if (!isText) return null;
    if (isMarked && problem) return explain(problem);
    if (current !== null) return write(current);
    return isUnreadable || isFixed ? null : say("example")(...lengthExamples(shown, locale));
  })();
  const described =
    [group.rootProps["aria-describedby"], describedBy, description && lineId]
      .filter(Boolean)
      .join(" ") || undefined;
  const names = {
    "aria-label": label,
    "aria-labelledby": labelledBy ?? group.rootProps["aria-labelledby"],
    "aria-describedby": described,
  };

  const drawPart = (segment: DateSegmentPart) => {
    const part = segment.type as DurationUnit;
    const { inputProps } = segment;
    const count = inputProps["aria-valuenow"];
    // Not "01", which would be a clock's.
    const text = count === undefined ? segment.text : writeDigits(String(count), locale);
    const words = unitWords(part, count ?? 0, locale);
    const below = shown[shown.indexOf(part) + 1];
    // A date has no day 0, so its parts would take away the only number there is.
    const keepZero = () => {
      if (count === undefined && text) change(length ?? 0);
    };
    const copy = (event: ClipboardEvent<HTMLInputElement>) => {
      if (length === null) return;
      event.preventDefault();
      event.clipboardData.setData("text/plain", write(length, "short"));
    };
    return (
      // biome-ignore lint/a11y/noStaticElementInteractions: a press on "hr" means the number beside it
      <span
        key={part}
        data-slot="duration-field-part"
        className="inline-flex items-center whitespace-nowrap"
        onMouseDown={(event) => {
          if (event.button !== 0 || (event.target as Element).closest("input")) return;
          event.preventDefault();
          event.currentTarget.querySelector("input")?.focus();
        }}
      >
        {words.before && <Unit className="ps-1">{words.before}</Unit>}
        <DateSegment
          segment={{
            ...segment,
            text,
            placeholder: NONE,
            room: [text || NONE],
            inputProps: {
              ...inputProps,
              value: text,
              placeholder: NONE,
              "aria-label": unitName(part, locale),
              onKeyDown: (event) => {
                const next = stepBy(event, part);
                if (next !== null) {
                  change(next);
                  // As if it had just got the focus: the next digit begins another number.
                  inputProps.onFocus(event as unknown as FocusEvent<HTMLInputElement>);
                } else if (
                  below &&
                  count !== undefined &&
                  isOurs(event) &&
                  /^\p{L}$/u.test(event.key) &&
                  isUnitLetter(event.key, part, locale)
                ) {
                  event.preventDefault();
                  root.current?.querySelector<HTMLElement>(`[data-date-segment=${below}]`)?.focus();
                } else {
                  if (event.key === "Enter") keepZero();
                  inputProps.onKeyDown(event);
                }
              },
              onBlur: (event) => {
                keepZero();
                inputProps.onBlur(event);
              },
              onCopy: copy,
              onCut: (event) => {
                copy(event);
                if (!readOnly) field.setValue(null);
              },
            },
          }}
          className={cn(partClasses)}
          {...group.partProps}
          aria-invalid={group.invalid || undefined}
          aria-describedby={part === firstUnit ? described : undefined}
          autoFocus={part === firstUnit ? autoFocus : undefined}
        />
        {words.after && <Unit>{words.after}</Unit>}
      </span>
    );
  };

  return (
    <div
      {...mergeProps<"div">(group.rootProps, props)}
      {...(isText ? notAGroup : { ...names, id, "aria-disabled": group.disabled || undefined })}
      ref={root}
      data-slot="duration-field"
      data-entry={entry}
      data-size={size}
      // Beside others in a narrow row the parts go below each other, and never over their frame.
      className={cn("relative w-full", isText ? "min-w-0" : "min-w-min", className)}
    >
      <div
        {...(isText
          ? {
              onMouseDown: (event: MouseEvent<HTMLDivElement>) => {
                const target = event.target as Element;
                if (event.button !== 0 || target.closest("a, button, input, label")) return;
                event.preventDefault();
                control()?.focus();
              },
            }
          : field.groupProps)}
        data-slot="duration-field-frame"
        data-invalid={group.invalid ? "" : undefined}
        data-readonly={readOnly ? "" : undefined}
        className={cn(
          fieldClasses.box,
          fieldClasses.frameStates,
          "relative flex cursor-text items-center",
          fieldClasses.padding[size],
          fieldClasses.text[size],
          // With days and seconds the parts may need a second line.
          fieldClasses.growing[size],
          gaps[size],
          fieldVariants[variant ?? inherited],
        )}
      >
        {prefix != null && (
          <span data-slot="duration-field-prefix" className={slotClasses}>
            {prefix}
          </span>
        )}
        {isText ? (
          <input
            {...group.partProps}
            {...names}
            id={id}
            type="text"
            autoComplete="off"
            spellCheck={false}
            // biome-ignore lint/a11y/noAutofocus: only where the caller asks for it
            autoFocus={autoFocus}
            data-slot="duration-field-input"
            className={cn(textClasses, typing === null && length !== null && writtenClasses)}
            value={typing ?? (length === null ? "" : write(length, "narrow"))}
            onChange={({ target }) => {
              setTyping(target.value);
              const next = read(target.value);
              announce(next === null ? "" : write(next));
            }}
            onKeyDown={(event) => {
              const next = stepBy(event, lastUnit);
              if (next !== null) {
                setTyping(null);
                change(next);
                announce(write(next));
              } else if (event.key === "Enter" && isOurs(event)) {
                // The form is sent by this very key, with what it says when the key is through.
                flushSync(take);
              }
            }}
            onBlur={({ currentTarget }) => {
              // Somebody who looks something up in another window comes back to what they were typing.
              const { activeElement } = currentTarget.getRootNode() as Document | ShadowRoot;
              if (activeElement !== currentTarget) take();
            }}
          />
        ) : (
          <span data-slot="duration-field-start" className="flex min-w-0 flex-1">
            <span
              data-slot="duration-field-parts"
              dir={field.dir}
              translate="no"
              // Its own padding would put the first part further in than an Input's text.
              className="-ms-1 flex min-w-0 flex-wrap items-center gap-x-1"
            >
              {field.segments.map((segment) => segment.type !== "literal" && drawPart(segment))}
            </span>
          </span>
        )}
        {clearable && !isFixed && (typing || !field.isEmpty) && (
          <button
            type="button"
            data-slot="duration-field-clear"
            aria-label={settings.labels.clear}
            className={cn(clearClasses)}
            // The focus stays where it is until then: a text that goes away needs no complaint.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              setTyping(null);
              field.setValue(null);
              control()?.focus();
            }}
          >
            <XIcon aria-hidden="true" />
          </button>
        )}
        {suffix != null && (
          <span data-slot="duration-field-suffix" className={slotClasses}>
            {suffix}
          </span>
        )}
        <FieldGroupInput {...group.inputProps} />
      </div>
      {isText && (
        <p
          id={lineId}
          data-slot="duration-field-reading"
          // Its room is kept, so that nothing below moves while somebody types.
          className={cn(
            "mt-1.5 wrap-break-word text-muted-foreground",
            size === "sm" ? "min-h-4 text-xs" : "min-h-5 text-sm",
            // The Field's own sentence stands in its place then.
            "empty:in-[[data-slot=field][data-invalid]]:hidden",
            isMarked && "text-destructive",
          )}
        >
          {description && <bdi suppressHydrationWarning>{description}</bdi>}
        </p>
      )}
      {isText && region}
      {presets && presets.length > 0 && (
        <ToggleGroup
          data-slot="duration-field-presets"
          aria-label={say("presets")}
          variant="outline"
          size="sm"
          className="mt-2"
          disabled={isFixed}
          value={current === null ? [] : [String(current)]}
          onValueChange={([next]) => {
            // Without one, the chosen chip was pressed again, and stays chosen.
            if (next === undefined) return;
            setTyping(null);
            change(Number(next));
          }}
        >
          {presets.map((preset) => {
            const { value, label } = typeof preset === "number" ? { value: preset } : preset;
            const seconds = lengthOf(value, unit) ?? 0;
            return (
              <Toggle key={value} value={String(seconds)}>
                <bdi suppressHydrationWarning>{label ?? write(seconds, "short")}</bdi>
              </Toggle>
            );
          })}
        </ToggleGroup>
      )}
    </div>
  );
});

/** Only the input inside is the control, so the name and the hint are its own. */
const notAGroup = {
  role: undefined,
  "aria-labelledby": undefined,
  "aria-describedby": undefined,
};

/** The short word beside a number. Screen readers have it with the number: "1 hour". */
function Unit({ className, children }: { className?: string | undefined; children: string }) {
  return (
    <span
      aria-hidden="true"
      data-slot="duration-field-unit"
      className={cn("text-muted-foreground", className)}
      // Engines of another age write "hr" and "hrs" for one length.
      suppressHydrationWarning
    >
      {children}
    </span>
  );
}
