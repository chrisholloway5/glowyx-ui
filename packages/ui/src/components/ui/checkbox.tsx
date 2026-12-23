"use client";

import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { CheckboxGroup as BaseCheckboxGroup } from "@base-ui/react/checkbox-group";
import { CheckIcon, MinusIcon } from "lucide-react";
import { forwardRef } from "react";
import { useFormReset } from "../../hooks/use-form-reset.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

export type CheckboxProps = BaseCheckbox.Root.Props;

export const Checkbox = forwardRef<HTMLElement, CheckboxProps>(function Checkbox(
  { className, ...props },
  forwardedRef,
) {
  const { key, ref } = useFormReset(forwardedRef);
  return (
    <BaseCheckbox.Root
      key={key}
      ref={ref}
      data-slot="checkbox"
      className={mergeClassName(
        [
          "peer inline-flex size-4 shrink-0 items-center justify-center rounded-[min(calc(var(--radius)/3),0.375rem)] border border-input bg-background p-0 text-primary-foreground shadow-xs",
          "focus-visible:outline-hidden transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
          "focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "data-checked:border-primary data-checked:bg-primary",
          "data-indeterminate:border-primary data-indeterminate:bg-primary",
          "aria-invalid:border-destructive aria-invalid:ring-[3px] aria-invalid:ring-destructive/25",
          "data-invalid:border-destructive data-invalid:ring-[3px] data-invalid:ring-destructive/25",
          // Focused while invalid: the ring turns full-strength red, so focus still shows.
          "aria-invalid:focus-visible:ring-destructive data-invalid:focus-visible:ring-destructive",
          "data-disabled:cursor-not-allowed data-disabled:opacity-50",
        ],
        className,
      )}
      {...props}
    >
      <BaseCheckbox.Indicator
        data-slot="checkbox-indicator"
        className="flex items-center justify-center text-current [&>svg]:size-3.5"
        render={(indicatorProps, state) => (
          <span {...indicatorProps}>
            {state.indeterminate ? (
              <MinusIcon aria-hidden="true" />
            ) : (
              <CheckIcon aria-hidden="true" />
            )}
          </span>
        )}
      />
    </BaseCheckbox.Root>
  );
});

export type CheckboxGroupProps = BaseCheckboxGroup.Props;

export const CheckboxGroup = forwardRef<HTMLDivElement, CheckboxGroupProps>(function CheckboxGroup(
  { className, ...props },
  forwardedRef,
) {
  const { key, ref } = useFormReset(forwardedRef);
  return (
    <BaseCheckboxGroup
      key={key}
      ref={ref}
      data-slot="checkbox-group"
      className={mergeClassName([holdHiddenInputs, "flex flex-col gap-3"], className)}
      {...props}
    />
  );
});
