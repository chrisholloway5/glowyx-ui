"use client";

import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { forwardRef, type ReactElement, type RefAttributes } from "react";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

export type RadioGroupProps<Value = unknown> = BaseRadioGroup.Props<Value>;

const Group = forwardRef<HTMLDivElement, RadioGroupProps>(function RadioGroup(
  { className, value, defaultValue = null, onValueChange, ...props },
  forwardedRef,
) {
  const { key, ref } = useFormReset(forwardedRef);
  const [current, setCurrent] = useResetValue(key, value, defaultValue);
  return (
    <BaseRadioGroup
      ref={ref}
      data-slot="radio-group"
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

// forwardRef loses the type of the value, so that onValueChange would not know what it is given.
export const RadioGroup = Group as <Value>(
  props: RadioGroupProps<Value> & RefAttributes<HTMLDivElement>,
) => ReactElement;

export type RadioGroupItemProps = Omit<BaseRadio.Root.Props, "children">;

export const RadioGroupItem = forwardRef<HTMLElement, RadioGroupItemProps>(function RadioGroupItem(
  { className, ...props },
  forwardedRef,
) {
  const { key, ref } = useFormReset(forwardedRef);
  return (
    <BaseRadio.Root
      key={key}
      ref={ref}
      data-slot="radio-group-item"
      className={mergeClassName(
        [
          "peer inline-flex align-middle size-(--glowyx-radio-group-size,--spacing(4)) shrink-0 items-center justify-center rounded-full border-(length:--glowyx-radio-group-line,var(--glowyx-line,1px)) border-input bg-background p-0 text-primary-foreground shadow-xs",
          "focus-visible:outline-hidden transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
          "focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
          "data-checked:border-(color:--glowyx-radio-group-fill,--theme(--color-primary)) data-checked:bg-(--glowyx-radio-group-fill,--theme(--color-primary))",
          "aria-invalid:border-destructive aria-invalid:ring-(length:--glowyx-ring-width,3px) aria-invalid:ring-destructive/25",
          "not-forced-colors:aria-invalid:data-checked:border-destructive",
          "data-invalid:border-destructive data-invalid:ring-(length:--glowyx-ring-width,3px) data-invalid:ring-destructive/25",
          // Focused while invalid: the ring turns full-strength red, so focus still shows.
          "aria-invalid:focus-visible:ring-destructive data-invalid:focus-visible:ring-destructive",
          "data-readonly:cursor-default data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50",
          // The fill says what is on, so it prints without the browser's "background graphics" too.
          // An empty one does without: from the dark theme it would come out as a black one.
          "data-checked:[print-color-adjust:exact]",
          // Forced colours keep only the system's: the fill marks it as on, and dashes as invalid.
          // The outline names its colour, or Firefox would draw it in the text's, unseen on the page.
          "forced-colors:data-disabled:border-[GrayText] forced-colors:data-disabled:opacity-100",
          "forced-colors:data-checked:border-[CanvasText] forced-colors:data-checked:bg-[Highlight] forced-colors:data-checked:text-[HighlightText] forced-colors:data-checked:outline-[Highlight]",
          "forced-colors:data-checked:data-disabled:border-[GrayText] forced-colors:data-checked:data-disabled:bg-[GrayText] forced-colors:data-checked:data-disabled:text-[Canvas]",
          "forced-colors:aria-invalid:border-2 forced-colors:aria-invalid:border-dashed forced-colors:aria-invalid:bg-clip-padding",
          "forced-colors:data-invalid:border-2 forced-colors:data-invalid:border-dashed forced-colors:data-invalid:bg-clip-padding",
        ],
        className,
      )}
      {...props}
    >
      <BaseRadio.Indicator
        data-slot="radio-group-indicator"
        className="flex items-center justify-center"
        render={(indicatorProps) => (
          <span {...indicatorProps}>
            <span
              aria-hidden="true"
              data-slot="radio-group-dot"
              className="size-(--glowyx-radio-group-mark,--spacing(2)) rounded-full bg-current forced-color-adjust-none"
            />
          </span>
        )}
      />
    </BaseRadio.Root>
  );
});
