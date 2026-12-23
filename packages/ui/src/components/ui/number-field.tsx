"use client";

import { NumberField as BaseNumberField } from "@base-ui/react/number-field";
import { cn } from "cn";
import { MinusIcon, PlusIcon } from "lucide-react";
import { forwardRef } from "react";

type ClassName<State> = string | ((state: State) => string | undefined) | undefined;

/** Our classes first, then the caller's, whether they passed a string or Base UI's state function. */
function mergeClassName<State>(base: string | string[], className: ClassName<State>) {
  return (state: State) => cn(base, typeof className === "function" ? className(state) : className);
}

// The field frame without horizontal padding: the steppers sit inside it, the input is centred.
const groupClasses = [
  "relative flex h-10 w-full min-w-0 items-center gap-1 rounded-md border border-input bg-background px-1 text-foreground shadow-xs",
  "transition-[color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
  "focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring",
  "has-aria-invalid:border-destructive has-aria-invalid:ring-[3px] has-aria-invalid:ring-destructive/25",
  "data-invalid:border-destructive data-invalid:ring-[3px] data-invalid:ring-destructive/25",
  // Focused while invalid: the ring turns full-strength red, so focus still shows.
  "has-aria-invalid:focus-within:ring-destructive data-invalid:focus-within:ring-destructive",
  "data-disabled:cursor-not-allowed data-disabled:opacity-50",
  // A disabled frame dims its input and buttons with it, so the buttons do not dim themselves again.
  "data-disabled:[&_[data-slot][data-disabled]]:opacity-100",
];

const inputClasses = [
  "h-full min-w-0 flex-1 border-0 bg-transparent text-center tabular-nums text-foreground",
  // 16px on small screens stops iOS zooming into the field on focus.
  "text-base sm:text-sm",
  "outline-hidden placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground",
  "disabled:cursor-not-allowed",
];

// Button's ghost look at size-8: the hover fill and the full-strength focus ring.
const stepperClasses = [
  "inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[calc(var(--radius)*4)] bg-transparent text-muted-foreground",
  "outline-hidden transition-[color,background-color,box-shadow] duration-150 motion-reduce:transition-none",
  "hover:bg-muted hover:text-foreground",
  "focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
  "data-disabled:cursor-not-allowed data-disabled:opacity-50",
  "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
];

export interface NumberFieldOwnProps {
  /** Accessible name of the minus button. Default "Decrease". */
  decrementLabel?: string;
  /** Accessible name of the plus button. Default "Increase". */
  incrementLabel?: string;
  /** Shown while the input is empty. */
  placeholder?: string;
}

export type NumberFieldProps = BaseNumberField.Root.Props & NumberFieldOwnProps;

/**
 * A number input with minus and plus buttons. `aria-label`, `aria-labelledby`, `aria-describedby`,
 * `aria-invalid`, `aria-required`, `aria-errormessage` and `placeholder` go to the input; every
 * other prop goes to the root.
 */
export const NumberField = forwardRef<HTMLDivElement, NumberFieldProps>(function NumberField(
  {
    decrementLabel = "Decrease",
    incrementLabel = "Increase",
    placeholder,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    "aria-invalid": ariaInvalid,
    "aria-required": ariaRequired,
    "aria-errormessage": ariaErrorMessage,
    className,
    ...props
  },
  ref,
) {
  return (
    <BaseNumberField.Root
      ref={ref}
      data-slot="number-field"
      className={mergeClassName("w-full", className)}
      {...props}
    >
      <BaseNumberField.Group data-slot="number-field-group" className={cn(groupClasses)}>
        <BaseNumberField.Decrement
          data-slot="number-field-decrement"
          aria-label={decrementLabel}
          className={cn(stepperClasses)}
        >
          <MinusIcon aria-hidden="true" />
        </BaseNumberField.Decrement>
        <BaseNumberField.Input
          data-slot="number-field-input"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          aria-invalid={ariaInvalid}
          aria-required={ariaRequired}
          aria-errormessage={ariaErrorMessage}
          placeholder={placeholder}
          className={cn(inputClasses)}
        />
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
