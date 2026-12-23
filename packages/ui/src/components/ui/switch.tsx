"use client";

import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { forwardRef } from "react";
import { useFormReset } from "../../hooks/use-form-reset.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

export type SwitchProps = BaseSwitch.Root.Props;

// Not in className itself: there the shadcn CLI's --rtl adds the rtl: class a second time.
const thumbClasses = [
  "pointer-events-none block size-5 rounded-[calc(var(--radius)*4)] bg-background shadow-xs",
  "transition-transform duration-150 motion-reduce:transition-none",
  "data-checked:translate-x-4 rtl:data-checked:-translate-x-4 data-checked:bg-primary-foreground",
].join(" ");

export const Switch = forwardRef<HTMLElement, SwitchProps>(function Switch(
  { className, ...props },
  forwardedRef,
) {
  const { key, ref } = useFormReset(forwardedRef);
  return (
    <BaseSwitch.Root
      key={key}
      ref={ref}
      data-slot="switch"
      className={mergeClassName(
        [
          "peer inline-flex h-6 w-10 shrink-0 items-center rounded-[calc(var(--radius)*4)] bg-input p-0.5 shadow-xs",
          "focus-visible:outline-hidden transition-[background-color,box-shadow] duration-150 motion-reduce:transition-none",
          "focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "data-checked:bg-primary",
          // The track has no border to colour, so the ring alone marks it invalid.
          "aria-invalid:ring-[3px] aria-invalid:ring-destructive/25",
          "data-invalid:ring-[3px] data-invalid:ring-destructive/25",
          // Focused while invalid: the ring turns full-strength red, so focus still shows.
          "aria-invalid:focus-visible:ring-destructive data-invalid:focus-visible:ring-destructive",
          "data-disabled:cursor-not-allowed data-disabled:opacity-50",
        ],
        className,
      )}
      {...props}
    >
      <BaseSwitch.Thumb data-slot="switch-thumb" className={thumbClasses} />
    </BaseSwitch.Root>
  );
});
