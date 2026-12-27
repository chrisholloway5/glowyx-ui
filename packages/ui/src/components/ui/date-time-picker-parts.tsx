"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import { CalendarClockIcon, XIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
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
import type { UseDateSettingsReturn } from "../../hooks/use-date-settings.js";
import {
  FieldGroupInput,
  type UseFieldGroupOptions,
  useFieldGroup,
} from "../../hooks/use-field-group.js";
import type { DateFieldPart, DateFieldToken } from "../../lib/date-format.js";
import type { DateSegmentProblem } from "../../lib/date-segments.js";
import type { DateTimeProblem } from "../../lib/date-time-picker-value.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import { useDatePopup } from "./date-picker-parts.js";
import { PopoverTrigger } from "./popover.js";

/** The parts of the date and time one types in, and the form's side of them. */

export type DateTimeFieldProblem = DateSegmentProblem | DateTimeProblem;

export interface DateTimeFrameProps
  extends Omit<
      ComponentPropsWithoutRef<"div">,
      "children" | "defaultValue" | "onInvalid" | "prefix" | "autoFocus"
    >,
    Pick<
      UseDateSegmentsOptions<DateTimeProblem>,
      "min" | "max" | "check" | "step" | "onValueChange"
    > {
  tokens: readonly DateFieldToken[];
  settings: UseDateSettingsReturn;
  /** What the parts show. */
  wall: string | null;
  /** What the form gets for it. DateField's frame can only send what it shows, and a moment isn't that. */
  momentFor: (wall: string) => string;
  explain: (
    problem: DateTimeFieldProblem,
    missing: readonly DateFieldPart[],
    wall: string | null,
  ) => string;
  onInvalid: ((reason: DateTimeFieldProblem) => void) | undefined;
  /** The focus has left the parts, or Enter was pressed. */
  onSettle: () => void;
  control: Pick<
    UseFieldGroupOptions,
    "name" | "form" | "required" | "disabled" | "readOnly" | "invalid"
  >;
  size: FieldSize;
  variant: FieldVariant | undefined;
  clearable: boolean;
  prefix: ReactNode;
  /** The short name of the zone. */
  zone: string | undefined;
  /** The name of the button that opens the panel. */
  buttonLabel: string;
  inputRef: Ref<HTMLInputElement> | undefined;
  autoFocus: boolean | undefined;
  /** What only screen readers hear. */
  region: ReactNode;
}

// As a DateField's, so that the two line up in one form.
const gaps: Record<FieldSize, string> = { sm: "gap-1.5", md: "gap-2", lg: "gap-2" };

const partClasses = [
  "h-6 min-w-6 items-center rounded-sm px-1",
  "data-empty:not-focus-within:text-muted-foreground",
  "data-[type=dayPeriod]:text-[0.9em] data-[type=dayPeriod]:not-focus-within:text-muted-foreground",
  "focus-within:bg-primary focus-within:text-primary-foreground",
  // The fill is what says where one types, and forced colours would take it away.
  "forced-colors:focus-within:bg-[Highlight] forced-colors:focus-within:text-[HighlightText] forced-colors:focus-within:forced-color-adjust-none",
];

const buttonClasses = [
  "-me-1 inline-flex shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-sm text-muted-foreground",
  "transition-[color,background-color,box-shadow] duration-150 motion-reduce:transition-none",
  "hover:bg-(--field-hover,--theme(--color-muted)) hover:text-foreground",
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
  "data-popup-open:bg-(--field-hover,--theme(--color-muted)) data-popup-open:text-foreground",
  "disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
];

const openerSize: Record<FieldSize, string> = { sm: "size-6", md: "size-7", lg: "size-7" };

const SEGMENT = "[data-date-segment]";

export const DateTimeFrame = forwardRef<HTMLDivElement, DateTimeFrameProps>(function DateTimeFrame(
  {
    tokens,
    settings,
    wall,
    momentFor,
    onValueChange,
    min,
    max,
    check,
    step,
    explain,
    onInvalid,
    onSettle,
    control,
    size,
    variant,
    clearable,
    prefix,
    zone,
    buttonLabel,
    inputRef,
    autoFocus,
    region,
    className,
    "aria-describedby": describedBy,
    ...props
  },
  forwardedRef,
) {
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwardedRef, () => root.current as HTMLDivElement, []);
  const first = tokens.find(({ type }) => type !== "literal")?.type;
  // biome-ignore lint/correctness/useExhaustiveDependencies: another language can bring another first part
  useImperativeHandle(
    inputRef,
    () => root.current?.querySelector(SEGMENT) as HTMLInputElement,
    // eslint-disable-next-line -- what it depends on is chosen on purpose
    [first],
  );
  const { button: opener } = useDatePopup();
  const inherited = useContext(FieldVariantContext);
  const zoneId = useId();
  const [resets, setResets] = useState(0);
  const [isAlone, setIsAlone] = useState(false);
  const { disabled, readOnly, invalid } = control;

  const field = useDateSegments<DateTimeProblem>({
    parts: tokens,
    value: wall,
    onValueChange,
    min,
    max,
    check,
    step,
    locale: settings.locale,
    timeZone: settings.timeZone,
    readOnly,
    emptyLabel: settings.labels.empty,
    resets,
    onInvalid: (problem) => {
      // In a Field the mark comes with its sentence, when the Field checks. Without one nobody else
      // would say that something is wrong.
      setIsAlone(!root.current?.closest("[data-slot=field]"));
      onInvalid?.(problem);
    },
  });
  const group = useFieldGroup({
    ...control,
    value: field.value === null ? null : momentFor(field.value),
    invalid: invalid || (isAlone && field.isMarked),
    message: field.problem ? explain(field.problem, field.missing, field.value) : undefined,
  });
  // The group hears of a reset, and the parts have to start again with it.
  if (group.resets !== resets) setResets(group.resets);

  const described =
    [group.rootProps["aria-describedby"], describedBy, zone && zoneId].filter(Boolean).join(" ") ||
    undefined;
  return (
    <div
      {...mergeProps<"div">(
        {
          onKeyDown: (event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) onSettle();
          },
          onBlur: ({ currentTarget, target, relatedTarget }) => {
            const { activeElement } = currentTarget.getRootNode() as Document | ShadowRoot;
            // Another window has the focus. One comes back to what one was typing.
            if (activeElement === target || !target.matches(SEGMENT)) return;
            if (currentTarget.contains(relatedTarget) && relatedTarget?.matches(SEGMENT)) return;
            onSettle();
          },
        },
        group.rootProps,
        field.groupProps,
        props as ComponentPropsWithoutRef<"div">,
      )}
      ref={root}
      data-slot="date-time-picker-field"
      data-size={size}
      // Its parts are; the zone and the signs between them would otherwise only look faint.
      aria-disabled={disabled || group.disabled || undefined}
      aria-describedby={described}
      className={cn(
        fieldClasses.box,
        fieldClasses.frameStates,
        "relative flex cursor-text items-center",
        fieldClasses.padding[size],
        fieldClasses.text[size],
        fieldClasses.growing[size],
        gaps[size],
        fieldVariants[variant ?? inherited],
        className,
      )}
    >
      {prefix != null && (
        <span
          data-slot="date-time-picker-prefix"
          className="flex shrink-0 items-center text-muted-foreground empty:hidden [&_svg]:size-4 [&_svg]:shrink-0"
        >
          {prefix}
        </span>
      )}
      <span
        data-slot="date-time-picker-parts"
        dir={field.dir}
        translate="no"
        // Its own padding would put the first part further in than an Input's text.
        className="-ms-1 flex min-w-0 flex-1 flex-wrap items-center"
      >
        {field.runs.map(({ dir, segments }, run) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: runs have nothing but their place
            key={run}
            data-slot="date-time-picker-run"
            dir={dir}
            // Large text on a small phone: better a second line than parts outside the frame.
            className="inline-flex max-w-full flex-wrap items-center"
          >
            {segments.map((segment, i) =>
              segment.type === "literal" ? (
                // biome-ignore lint/suspicious/noArrayIndexKey: the same
                <DateSegmentLiteral key={i} className="text-muted-foreground">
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
      {zone && (
        <span
          id={zoneId}
          data-slot="date-time-picker-zone"
          className="shrink-0 text-muted-foreground"
          // Engines of another age write "GMT" and "GMT+0" for one zone.
          suppressHydrationWarning
        >
          {zone}
        </span>
      )}
      {clearable && !field.isEmpty && !readOnly && !(disabled || group.disabled) && (
        <button
          type="button"
          data-slot="date-time-picker-clear"
          aria-label={settings.labels.clear}
          className={cn(buttonClasses, "size-6")}
          // The focus stays where it is until then: half a date that goes away needs no complaint.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            field.setValue(null);
            root.current?.querySelector<HTMLElement>(SEGMENT)?.focus();
          }}
        >
          <XIcon aria-hidden="true" />
        </button>
      )}
      {/* As date-picker-parts' own, with a clock on it. */}
      <PopoverTrigger
        ref={opener}
        data-slot="date-time-picker-button"
        aria-label={buttonLabel}
        disabled={disabled || group.disabled}
        className={cn(buttonClasses, openerSize[size])}
        suppressHydrationWarning
      >
        <CalendarClockIcon aria-hidden="true" />
      </PopoverTrigger>
      {region}
      <FieldGroupInput {...group.inputProps} />
    </div>
  );
});
