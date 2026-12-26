"use client";

import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { CheckboxGroup as BaseCheckboxGroup } from "@base-ui/react/checkbox-group";
import { CheckIcon, MinusIcon } from "lucide-react";
import { forwardRef } from "react";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

export type CheckboxProps = Omit<BaseCheckbox.Root.Props, "children">;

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
          "peer inline-flex align-middle size-(--glowyx-checkbox-size,--spacing(4)) shrink-0 items-center justify-center rounded-(--glowyx-checkbox-radius,var(--glowyx-radius-mark,min(calc(var(--radius)/3),0.375rem))) border-(length:--glowyx-checkbox-line,var(--glowyx-line,1px)) border-input bg-background p-0 text-primary-foreground shadow-xs",
          "focus-visible:outline-hidden transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
          "focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
          "data-checked:border-(color:--glowyx-checkbox-fill,--theme(--color-primary)) data-checked:bg-(--glowyx-checkbox-fill,--theme(--color-primary))",
          "data-indeterminate:border-(color:--glowyx-checkbox-fill,--theme(--color-primary)) data-indeterminate:bg-(--glowyx-checkbox-fill,--theme(--color-primary))",
          "aria-invalid:border-destructive aria-invalid:ring-(length:--glowyx-ring-width,3px) aria-invalid:ring-destructive/25",
          "not-forced-colors:aria-invalid:data-checked:border-destructive not-forced-colors:aria-invalid:data-indeterminate:border-destructive",
          "data-invalid:border-destructive data-invalid:ring-(length:--glowyx-ring-width,3px) data-invalid:ring-destructive/25",
          // Focused while invalid: the ring turns full-strength red, so focus still shows.
          "aria-invalid:focus-visible:ring-destructive data-invalid:focus-visible:ring-destructive",
          "data-readonly:cursor-default data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50",
          // The fill says what is on, so it prints without the browser's "background graphics" too.
          // An empty box does without: from the dark theme it would come out as a black one.
          "data-checked:[print-color-adjust:exact] data-indeterminate:[print-color-adjust:exact]",
          // Forced colours keep only the system's: the fill marks it as on, and dashes as invalid.
          // The outline names its colour, or Firefox would draw it in the text's, unseen on the page.
          "forced-colors:data-disabled:border-[GrayText] forced-colors:data-disabled:opacity-100",
          "forced-colors:data-checked:border-[CanvasText] forced-colors:data-checked:bg-[Highlight] forced-colors:data-checked:text-[HighlightText] forced-colors:data-checked:outline-[Highlight]",
          "forced-colors:data-checked:data-disabled:border-[GrayText] forced-colors:data-checked:data-disabled:bg-[GrayText] forced-colors:data-checked:data-disabled:text-[Canvas]",
          "forced-colors:data-indeterminate:border-[CanvasText] forced-colors:data-indeterminate:bg-[Highlight] forced-colors:data-indeterminate:text-[HighlightText] forced-colors:data-indeterminate:outline-[Highlight]",
          "forced-colors:data-indeterminate:data-disabled:border-[GrayText] forced-colors:data-indeterminate:data-disabled:bg-[GrayText] forced-colors:data-indeterminate:data-disabled:text-[Canvas]",
          "forced-colors:aria-invalid:border-2 forced-colors:aria-invalid:border-dashed forced-colors:aria-invalid:bg-clip-padding",
          "forced-colors:data-invalid:border-2 forced-colors:data-invalid:border-dashed forced-colors:data-invalid:bg-clip-padding",
        ],
        className,
      )}
      {...props}
    >
      <BaseCheckbox.Indicator
        data-slot="checkbox-indicator"
        className="flex items-center justify-center text-current [&>svg]:size-(--glowyx-checkbox-mark,--spacing(3.5))"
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

const sameItems = (a: string[], b: string[]) =>
  a.length === b.length && a.every((item) => b.includes(item));

export type CheckboxGroupProps = BaseCheckboxGroup.Props;

export const CheckboxGroup = forwardRef<HTMLDivElement, CheckboxGroupProps>(function CheckboxGroup(
  { className, value, defaultValue = [], onValueChange, ...props },
  forwardedRef,
) {
  const { key, ref } = useFormReset(forwardedRef);
  const [current, setCurrent] = useResetValue(key, value, defaultValue, sameItems);
  return (
    <BaseCheckboxGroup
      ref={ref}
      data-slot="checkbox-group"
      className={mergeClassName(
        [holdHiddenInputs, "flex flex-col gap-(--glowyx-gap-stack,--spacing(3))"],
        className,
      )}
      {...props}
      value={current}
      onValueChange={(next, details) => {
        onValueChange?.(next, details);
        if (!details.isCanceled) setCurrent(next);
      }}
    />
  );
});
