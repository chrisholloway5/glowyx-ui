"use client";

import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";
import { forwardRef } from "react";

export type RadioGroupProps = BaseRadioGroup.Props;

export const RadioGroup = forwardRef<HTMLDivElement, RadioGroupProps>(function RadioGroup(
  { className, ...props },
  ref,
) {
  return (
    <BaseRadioGroup
      ref={ref}
      data-slot="radio-group"
      className={(state) =>
        cn("flex flex-col gap-3", typeof className === "function" ? className(state) : className)
      }
      {...props}
    />
  );
});

export type RadioGroupItemProps = BaseRadio.Root.Props;

export const RadioGroupItem = forwardRef<HTMLElement, RadioGroupItemProps>(function RadioGroupItem(
  { className, ...props },
  ref,
) {
  return (
    <BaseRadio.Root
      ref={ref}
      data-slot="radio-group-item"
      className={(state) =>
        cn(
          "peer inline-flex size-4 shrink-0 items-center justify-center rounded-full border border-input bg-background p-0 text-primary-foreground shadow-xs",
          "outline-hidden transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
          "focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "data-checked:border-primary data-checked:bg-primary",
          "aria-invalid:border-destructive aria-invalid:ring-[3px] aria-invalid:ring-destructive/25",
          "data-invalid:border-destructive data-invalid:ring-[3px] data-invalid:ring-destructive/25",
          // Focused while invalid: the ring turns full-strength red, so focus still shows.
          "aria-invalid:focus-visible:ring-destructive data-invalid:focus-visible:ring-destructive",
          "data-disabled:cursor-not-allowed data-disabled:opacity-50",
          typeof className === "function" ? className(state) : className,
        )
      }
      {...props}
    >
      <BaseRadio.Indicator
        data-slot="radio-group-indicator"
        className="flex items-center justify-center"
        render={(indicatorProps) => (
          <span {...indicatorProps}>
            <span aria-hidden="true" className="size-2 rounded-full bg-current" />
          </span>
        )}
      />
    </BaseRadio.Root>
  );
});
