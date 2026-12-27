"use client";

import { NumberField as BaseNumberField } from "@base-ui/react/number-field";
import { cn } from "cn";
import { MinusIcon, PlusIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { useEarlyText } from "../../hooks/use-early-text.js";
import { useFormReset, useOwnerValue, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import {
  type NumberScrubTarget,
  numberScrubTargets,
  scrubDetails,
} from "../../lib/number-scrub-target.js";

// The frame is the root, where a caller's className goes. The steppers sit inside it, so it has less
// padding at its sides than Input.
const frameClasses = [
  fieldClasses.box,
  fieldClasses.frameStates,
  "rounded-(--glowyx-number-field-radius,var(--glowyx-fields-corner,var(--glowyx-radius-field,--theme(--radius-md)))) px-1 text-center",
];

const inputClasses = [
  fieldClasses.typing,
  // The text is the frame's. The width is there for narrow rows: without it, the input asks for the
  // browser's 20 characters.
  "h-full min-h-(--glowyx-target,--spacing(6)) w-full min-w-0 flex-1 border-0 bg-transparent text-[length:inherit] text-inherit tabular-nums [text-align:inherit]",
  // A number that is cut off would read as another number.
  "text-ellipsis outline-none disabled:cursor-(--glowyx-cursor-disabled,not-allowed)",
];

// Button's ghost look: the hover fill and the full-strength focus ring. A square 3px clear of the
// frame, so 24, 32 or 36px at the three sizes, and never less than the 24px a finger needs.
const stepperClasses = [
  "inline-flex aspect-square [:where(&)]:w-(--glowyx-number-field-step-width,revert-layer) h-[calc(100%-6px)] min-h-(--glowyx-target,--spacing(6)) shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-(--glowyx-radius-control,calc(var(--radius)*4)) bg-transparent text-muted-foreground",
  "focus-visible:outline-hidden transition-[color,background-color,box-shadow] duration-150 motion-reduce:transition-none",
  "hover:bg-(--field-hover,--theme(--color-muted)) hover:text-foreground",
  "focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
  "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50 data-readonly:invisible",
  "forced-colors:data-disabled:opacity-100",
  "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
];

/**
 * Base UI puts a paste into the input from code, which maxLength doesn't limit. A paste that is too
 * long is left to the browser instead, which cuts it as it does in any other input.
 */
function holdPasteTo(maxLength: number): BaseNumberField.Input.Props["onPaste"] {
  return (event) => {
    const { value, selectionStart, selectionEnd } = event.currentTarget;
    const kept = value.length - ((selectionEnd ?? 0) - (selectionStart ?? 0));
    if (kept + event.clipboardData.getData("text/plain").length > maxLength) {
      event.preventBaseUIHandler();
    }
  };
}

/** Types the text that stands in the input once more, for React, which wasn't there the first time. */
function typeAgain(input: HTMLInputElement) {
  const { value } = input;
  const { prototype } = (input.ownerDocument.defaultView ?? window).HTMLInputElement;
  // React hears of a change only where the text isn't the one that it has seen last.
  input.value = input.defaultValue;
  Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

export interface NumberFieldOwnProps {
  /** The height and the text, as Button's: 32, 40 or 44px high. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** Accessible name of the minus button. Default "Decrease". */
  decrementLabel?: string | undefined;
  /** Accessible name of the plus button. Default "Increase". */
  incrementLabel?: string | undefined;
  /** Shown while the input is empty. */
  placeholder?: string | undefined;
  /** What the browser may fill in. Default `"off"`. */
  autoComplete?: ComponentPropsWithoutRef<"input">["autoComplete"] | undefined;
  /**
   * The most characters a person can type or paste. Signs and separators count, so leave room for
   * them: 1,234 takes five.
   */
  maxLength?: number | undefined;
}

/** Every prop of Base UI's Root but `children`: Number Field draws its own parts. */
export type NumberFieldProps = Omit<BaseNumberField.Root.Props, "children"> & NumberFieldOwnProps;

/**
 * A number input with minus and plus buttons. `aria-label`, `aria-labelledby`, `aria-describedby`,
 * `aria-invalid`, `aria-required`, `aria-errormessage`, `placeholder`, `autoFocus`, `autoComplete`,
 * `inputMode`, `enterKeyHint`, `maxLength` and `tabIndex` go to the input; every other prop, and
 * `ref`, goes to the root. To focus the field from code, use `inputRef`.
 */
export const NumberField = forwardRef<HTMLDivElement, NumberFieldProps>(function NumberField(
  {
    size = "md",
    variant,
    decrementLabel = "Decrease",
    incrementLabel = "Increase",
    placeholder,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    "aria-invalid": ariaInvalid,
    "aria-required": ariaRequired,
    "aria-errormessage": ariaErrorMessage,
    autoFocus,
    autoComplete,
    inputMode,
    enterKeyHint,
    maxLength,
    tabIndex,
    className,
    value,
    defaultValue = null,
    onValueChange,
    ...props
  },
  forwardedRef,
) {
  const { key, ref } = useFormReset(forwardedRef);
  // Held here and not by Base UI, so that a Number Scrub in the field's label can change it.
  const [current, setCurrent] = useResetValue(key, useOwnerValue(value, null), defaultValue);
  const change: NonNullable<NumberFieldProps["onValueChange"]> = (next, details) => {
    onValueChange?.(next, details);
    if (!details.isCanceled) setCurrent(next);
  };
  const input = useRef<HTMLInputElement>(null);
  const target: { current: NumberScrubTarget } = useRef({
    value: current,
    change: () => {},
    commit: () => {},
  });
  useEffect(() => {
    const { min, max, step, smallStep, largeStep, onValueCommitted } = props;
    target.current = {
      ...{ value: current, min, max, step, smallStep, largeStep },
      change: (next, event) => change(next, scrubDetails(event)),
      commit: (next, event) =>
        onValueCommitted?.(next, scrubDetails(event) as BaseNumberField.Root.CommitEventDetails),
    };
    // A reset of the form brings another input.
    if (input.current) numberScrubTargets.set(input.current, target);
  });
  /** Where the caret was in a number that was typed before React was there, or that they had left it. */
  const [early, setEarly] = useState<{ start: number | null; end: number | null } | "left">();
  useEarlyText(input, (field) => {
    const { selectionStart: start, selectionEnd: end } = field;
    setEarly(field.matches(":focus") ? { start, end } : "left");
    typeAgain(field);
  });
  // Once it has been drawn, which moves the caret to the end. Leaving the field brings a number to
  // its limits, and that was missed too.
  useIsomorphicLayoutEffect(() => {
    if (early === "left") {
      input.current?.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    } else if (early) {
      input.current?.setSelectionRange(early.start, early.end);
    }
  }, [early]);
  const inherited = useContext(FieldVariantContext);
  // Only those that are given: Base UI's input has an autoComplete and an inputMode of its own,
  // which an undefined would take away.
  const inputProps = {
    // Not when a reset has drawn the field again: the focus stays where it is.
    ...(autoFocus !== undefined && { autoFocus: autoFocus && key === 0 }),
    ...(autoComplete !== undefined && { autoComplete }),
    ...(inputMode !== undefined && { inputMode }),
    ...(enterKeyHint !== undefined && { enterKeyHint }),
    ...(maxLength !== undefined && { maxLength, onPaste: holdPasteTo(maxLength) }),
    ...(tabIndex !== undefined && { tabIndex }),
  };
  return (
    <BaseNumberField.Root
      key={key}
      ref={ref}
      data-slot="number-field"
      className={mergeClassName(
        cn(
          frameClasses,
          fieldClasses.height[size],
          fieldClasses.text[size],
          fieldVariants[variant ?? inherited],
        ),
        className,
      )}
      {...props}
      value={current}
      onValueChange={change}
    >
      <BaseNumberField.Group
        data-slot="number-field-group"
        className="relative flex h-full items-center gap-1"
      >
        {/* First in the document, because a label around the field belongs to the first control in it. */}
        <BaseNumberField.Input
          ref={input}
          data-slot="number-field-input"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          aria-invalid={ariaInvalid}
          aria-required={ariaRequired}
          aria-errormessage={ariaErrorMessage}
          placeholder={placeholder}
          {...inputProps}
          className={cn(inputClasses)}
        />
        <BaseNumberField.Decrement
          data-slot="number-field-decrement"
          aria-label={decrementLabel}
          className={cn(stepperClasses, "-order-1")}
        >
          <MinusIcon aria-hidden="true" />
        </BaseNumberField.Decrement>
        <BaseNumberField.Increment
          data-slot="number-field-increment"
          aria-label={incrementLabel}
          className={cn(stepperClasses)}
        >
          <PlusIcon aria-hidden="true" />
        </BaseNumberField.Increment>
      </BaseNumberField.Group>
    </BaseNumberField.Root>
  );
});
