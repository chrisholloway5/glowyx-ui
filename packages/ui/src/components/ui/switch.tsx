"use client";

import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { forwardRef } from "react";
import { useFormReset } from "../../hooks/use-form-reset.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

export type SwitchProps = Omit<BaseSwitch.Root.Props, "children">;

// Not in className itself: there the shadcn CLI's --rtl adds the rtl: class a second time.
const thumbClasses = [
  "pointer-events-none block size-5 rounded-[calc(var(--radius)*4)] bg-background shadow-xs",
  "transition-transform duration-150 motion-reduce:transition-none",
  "data-checked:translate-x-4 rtl:data-checked:-translate-x-4 data-checked:bg-primary-foreground",
  "forced-colors:bg-[ButtonText] forced-colors:data-checked:bg-[HighlightText]",
  "forced-colors:data-disabled:bg-[GrayText] forced-colors:data-checked:data-disabled:bg-[Canvas]",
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
          "data-readonly:cursor-default data-disabled:cursor-not-allowed data-disabled:opacity-50",
          // The fill says what is on, so it prints without the browser's "background graphics" too.
          "[print-color-adjust:exact]",
          // Forced colours keep only the system's: the track gets a border, which takes its room from
          // the padding, the fill marks it as on, and dashes as invalid.
          "forced-colors:border forced-colors:border-[CanvasText] forced-colors:p-px forced-colors:data-checked:bg-[Highlight]",
          "forced-colors:data-disabled:border-[GrayText] forced-colors:data-disabled:opacity-100 forced-colors:data-checked:data-disabled:bg-[GrayText]",
          "forced-colors:aria-invalid:border-2 forced-colors:aria-invalid:border-dashed forced-colors:aria-invalid:p-0 forced-colors:aria-invalid:bg-clip-padding",
          "forced-colors:data-invalid:border-2 forced-colors:data-invalid:border-dashed forced-colors:data-invalid:p-0 forced-colors:data-invalid:bg-clip-padding",
        ],
        className,
      )}
      {...props}
    >
      <BaseSwitch.Thumb data-slot="switch-thumb" className={thumbClasses} />
    </BaseSwitch.Root>
  );
});
