"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import { XIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type Ref,
  useContext,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import {
  DateSegment,
  DateSegmentLiteral,
  type UseDateSegmentsOptions,
  useDateSegments,
} from "../../hooks/use-date-segments.js";
import { type DateLabels, useDateSettings } from "../../hooks/use-date-settings.js";
import { FieldGroupInput, useFieldGroup } from "../../hooks/use-field-group.js";
import { useNow } from "../../hooks/use-now.js";
import { DateFieldDisabledContext } from "../../lib/date-field-context.js";
import type { DateFieldPart, DateFieldToken, HourCycle } from "../../lib/date-format.js";
import type { DateSegmentProblem } from "../../lib/date-segments.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import { type TimeZoneId, timeZoneLabel, toInstant } from "../../lib/time-zone.js";

/** What DateField and TimeField have in common. */
export interface DatePartsOwnProps<Reason extends string> {
  /** Called with a whole value, and with `null` when it is empty or was left without one of its parts. */
  onValueChange?: ((value: string | null) => void) | undefined;
  /** The language whose order, digits and names it has. Default: the DateSettingsProvider's, else the reader's. */
  locale?: Intl.LocalesArgument | undefined;
  /** A clock with AM and PM, or one to 23. Default: the locale's. */
  hourCycle?: HourCycle | undefined;
  /** The name the value is submitted under. */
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
  /** Shows a button that empties the field. Default `false`. */
  clearable?: boolean | undefined;
  /** In front of the parts, such as an icon. */
  prefix?: ReactNode | undefined;
  /** Behind the parts, such as a button. */
  suffix?: ReactNode | undefined;
  /** Called when the focus leaves the field, or Enter is pressed, and what stands there can't be used. */
  onInvalid?: ((reason: DateSegmentProblem | Reason) => void) | undefined;
  /** The first part, to focus the field from code. */
  inputRef?: Ref<HTMLInputElement> | undefined;
  /** Puts the focus in the first part when the field appears. */
  autoFocus?: boolean | undefined;
}

/** The words that both fields have. */
export interface DatePartsLabels extends Pick<DateLabels, "clear" | "empty"> {
  /** What is wrong with a half-filled field. Default "Enter the month and the year too." */
  incomplete: (missing: readonly DateFieldPart[]) => string;
}

type FrameProps = Omit<
  ComponentPropsWithoutRef<"div">,
  "children" | "defaultValue" | "onInvalid" | "prefix" | "autoFocus"
>;

export type DatePartsProps<Reason extends string> = FrameProps & DatePartsOwnProps<Reason>;

interface DatePartsFrameProps<Reason extends string>
  extends DatePartsProps<Reason>,
    Pick<
      UseDateSegmentsOptions<Reason>,
      "value" | "defaultValue" | "min" | "max" | "check" | "step"
    > {
  /** The start of every data-slot. */
  slot: "date-field" | "time-field";
  tokens: readonly DateFieldToken[];
  labels: DateLabels;
  /** The sentence for what is wrong. */
  explain: (problem: DateSegmentProblem | Reason, missing: readonly DateFieldPart[]) => string;
  timeZone?: TimeZoneId | undefined;
  /** The date and time whose zone is named, by the value in the field. `null` is now. */
  zoneAt?: ((value: string | null) => string | null) | undefined;
}

const partNames: Record<DateFieldPart, string> = {
  year: "the year",
  month: "the month",
  day: "the day",
  hour: "the hour",
  minute: "the minutes",
  second: "the seconds",
  dayPeriod: "AM or PM",
};

/** "Enter the month and the year too." */
export function incompleteText(missing: readonly DateFieldPart[]): string {
  const names = missing.map((part) => partNames[part]);
  const last = names.pop();
  return `Enter ${names.length > 0 ? `${names.join(", ")} and ` : ""}${last} too.`;
}

// Not a fixed height as Input's: with a date and a time the parts may need a second line.
const heights: Record<FieldSize, string> = {
  sm: "min-h-(--glowyx-control-sm,--spacing(8)) gap-1.5",
  md: "min-h-(--glowyx-control-md,--spacing(10)) gap-2 py-[min(--spacing(1),(var(--glowyx-control-md,--spacing(10))_-_2px_-_--spacing(7))/2)]",
  lg: "min-h-(--glowyx-control-lg,--spacing(11)) gap-2 py-[min(--spacing(1),(var(--glowyx-control-lg,--spacing(11))_-_2px_-_--spacing(8))/2)]",
};

const partClasses = [
  "h-6 min-w-6 items-center rounded-sm px-1",
  "data-empty:not-focus-within:text-muted-foreground",
  "data-[type=dayPeriod]:text-[0.9em] data-[type=dayPeriod]:not-focus-within:text-muted-foreground",
  "focus-within:bg-primary focus-within:text-primary-foreground",
  // The fill is what says where one types, and forced colours would take it away.
  "forced-colors:focus-within:bg-[Highlight] forced-colors:focus-within:text-[HighlightText] forced-colors:focus-within:forced-color-adjust-none",
];

const slotClasses =
  "flex shrink-0 items-center text-muted-foreground empty:hidden [&_svg]:size-4 [&_svg]:shrink-0";

const clearClasses = [
  "-me-1 inline-flex size-6 shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-sm text-muted-foreground",
  "transition-[color,background-color,box-shadow] duration-150 motion-reduce:transition-none",
  "hover:bg-(--field-hover,--theme(--color-muted)) hover:text-foreground",
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
  "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
];

/** The frame, the parts and the form's side of DateField and TimeField. Not for people: they take those. */
export const DatePartsFrame = forwardRef(function DatePartsFrame<Reason extends string = never>(
  {
    slot,
    tokens,
    labels,
    explain,
    timeZone,
    zoneAt,
    value,
    defaultValue,
    onValueChange,
    min,
    max,
    check,
    step,
    locale,
    // eslint-disable-next-line -- it is only kept out of the rest
    hourCycle: _,
    name,
    form,
    required,
    disabled,
    readOnly,
    invalid,
    size = "md",
    variant,
    clearable = false,
    prefix,
    suffix,
    onInvalid,
    inputRef,
    autoFocus,
    className,
    "aria-describedby": describedBy,
    ...props
  }: DatePartsFrameProps<Reason>,
  forwardedRef: ForwardedRef<HTMLDivElement>,
) {
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwardedRef, () => root.current as HTMLDivElement, []);
  const first = tokens.find(({ type }) => type !== "literal")?.type;
  // biome-ignore lint/correctness/useExhaustiveDependencies: another language can bring another first part
  useImperativeHandle(
    inputRef,
    () => root.current?.querySelector("[data-date-segment]") as HTMLInputElement,
    // eslint-disable-next-line -- what it depends on is chosen on purpose
    [first],
  );
  const inherited = useContext(FieldVariantContext);
  const settings = useDateSettings({ locale, timeZone });
  const [resets, setResets] = useState(0);
  const [isAlone, setIsAlone] = useState(false);

  const field = useDateSegments<Reason>({
    parts: tokens,
    value,
    defaultValue,
    onValueChange,
    min,
    max,
    check,
    step,
    locale: settings.locale,
    timeZone: settings.timeZone,
    readOnly,
    emptyLabel: labels.empty,
    resets,
    onInvalid: (problem) => {
      // In a Field the mark comes with its sentence, when the Field checks. Without one nobody else
      // would say that something is wrong.
      setIsAlone(!root.current?.closest("[data-slot=field]"));
      onInvalid?.(problem);
    },
  });
  const group = useFieldGroup({
    name,
    form,
    value: field.value,
    required,
    disabled,
    readOnly,
    invalid: invalid || (isAlone && field.isMarked),
    message: field.problem ? explain(field.problem, field.missing) : undefined,
  });
  // The group hears of a reset, and the parts have to start again with it.
  if (group.resets !== resets) setResets(group.resets);

  const zoneId = useId();
  const wall = zoneAt?.(field.value) ?? null;
  const now = useNow({ every: "hour", now: settings.now });
  const moment = timeZone && wall ? toInstant(wall, timeZone) : now;
  const zone =
    timeZone && moment !== null && timeZoneLabel(moment, timeZone, settings.locale, "short");
  const described =
    [group.rootProps["aria-describedby"], describedBy, zone && zoneId].filter(Boolean).join(" ") ||
    undefined;
  return (
    <div
      {...mergeProps<"div">(
        group.rootProps,
        field.groupProps,
        props as ComponentPropsWithoutRef<"div">,
      )}
      ref={root}
      data-slot={slot}
      data-size={size}
      aria-describedby={described}
      className={cn(
        fieldClasses.box,
        fieldClasses.frameStates,
        "relative flex cursor-text items-center",
        fieldClasses.padding[size],
        fieldClasses.text[size],
        heights[size],
        fieldVariants[variant ?? inherited],
        className,
      )}
    >
      {prefix != null && (
        <span data-slot={`${slot}-prefix`} className={slotClasses}>
          {prefix}
        </span>
      )}
      <span
        data-slot={`${slot}-start`}
        // Its own padding would put the first part further in than an Input's text.
        className="-ms-1 flex min-w-0 flex-1"
      >
        <span
          data-slot={`${slot}-parts`}
          dir={field.dir}
          translate="no"
          className="flex min-w-0 flex-wrap items-center"
        >
          {field.runs.map(({ dir, segments }, run) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: runs have nothing but their place
              key={run}
              data-slot={`${slot}-run`}
              dir={dir}
              // Large text on a small phone: better a second line than parts outside the frame.
              className="inline-flex max-w-full flex-wrap items-center"
            >
              {segments.map((segment, i) =>
                segment.type === "literal" ? (
                  <DateSegmentLiteral
                    // biome-ignore lint/suspicious/noArrayIndexKey: the same
                    key={i}
                    className="text-muted-foreground"
                  >
                    {segment.text}
                  </DateSegmentLiteral>
                ) : (
                  <DateSegment
                    key={segment.type}
                    segment={segment}
                    className={cn(partClasses)}
                    {...group.partProps}
                    aria-invalid={group.invalid || undefined}
                    aria-describedby={segment.type === first ? described : undefined}
                    autoFocus={segment.type === first ? autoFocus : undefined}
                  />
                ),
              )}
            </span>
          ))}
        </span>
      </span>
      {zone && (
        <span
          id={zoneId}
          data-slot={`${slot}-zone`}
          className="shrink-0 text-muted-foreground"
          // Engines of another age write "GMT" and "GMT+0" for one zone.
          suppressHydrationWarning
        >
          {zone}
        </span>
      )}
      {clearable && !field.isEmpty && !readOnly && !group.disabled && (
        <button
          type="button"
          data-slot={`${slot}-clear`}
          aria-label={labels.clear}
          className={cn(clearClasses)}
          // The focus stays where it is until then: half a date that goes away needs no complaint.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            field.setValue(null);
            root.current?.querySelector<HTMLElement>("[data-date-segment]")?.focus();
          }}
        >
          <XIcon aria-hidden="true" />
        </button>
      )}
      {suffix != null && (
        <span data-slot={`${slot}-suffix`} className={slotClasses}>
          <DateFieldDisabledContext.Provider value={group.disabled}>
            {suffix}
          </DateFieldDisabledContext.Provider>
        </span>
      )}
      <FieldGroupInput {...group.inputProps} />
    </div>
  );
}) as <Reason extends string = never>(
  props: DatePartsFrameProps<Reason> & { ref?: Ref<HTMLDivElement> | undefined },
) => ReactElement;
