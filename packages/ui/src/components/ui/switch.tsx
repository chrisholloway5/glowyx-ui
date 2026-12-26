"use client";

import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { forwardRef } from "react";
import { useFormReset } from "../../hooks/use-form-reset.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

export type SwitchProps = Omit<BaseSwitch.Root.Props, "children">;

const thumbClasses = [
  "pointer-events-none block size-(--glowyx-switch-thumb,--spacing(5)) shrink-0 rounded-(--glowyx-switch-radius,calc(var(--radius)*4)) bg-background shadow-xs",
  "transition-[margin] duration-150 motion-reduce:transition-none",
  // A margin follows the switch's own direction. rtl: also matches a left-to-right part of a right-to-left page.
  "data-checked:ms-[calc(var(--glowyx-switch-width,--spacing(10))-var(--glowyx-switch-thumb,--spacing(5))-2*var(--glowyx-switch-pad,--spacing(0.5)))] data-checked:bg-primary-foreground",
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
          "peer inline-flex h-(--glowyx-switch-height,--spacing(6)) w-(--glowyx-switch-width,--spacing(10)) shrink-0 items-center rounded-(--glowyx-switch-radius,calc(var(--radius)*4)) bg-input p-(--glowyx-switch-pad,--spacing(0.5)) shadow-xs",
          "focus-visible:outline-hidden transition-[background-color,box-shadow] duration-150 motion-reduce:transition-none",
          "focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
          "data-checked:bg-(--glowyx-switch-fill,--theme(--color-primary))",
          // The track has no border to colour, so the ring alone marks it invalid.
          "aria-invalid:ring-(length:--glowyx-ring-width,3px) aria-invalid:ring-destructive/25",
          "data-invalid:ring-(length:--glowyx-ring-width,3px) data-invalid:ring-destructive/25",
          // Focused while invalid: the ring turns full-strength red, so focus still shows.
          "aria-invalid:focus-visible:ring-destructive data-invalid:focus-visible:ring-destructive",
          "data-readonly:cursor-default data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50",
          // The fill says what is on, so it prints without the browser's "background graphics" too.
          "[print-color-adjust:exact]",
          // Forced colours keep only the system's: the track gets a border, which takes its room from
          // the padding, the fill marks it as on, and dashes as invalid.
          "forced-colors:border forced-colors:border-[CanvasText] forced-colors:p-[calc(var(--glowyx-switch-pad,0.125rem)-1px)] forced-colors:data-checked:bg-[Highlight]",
          "forced-colors:data-disabled:border-[GrayText] forced-colors:data-disabled:opacity-100 forced-colors:data-checked:data-disabled:bg-[GrayText]",
          "forced-colors:aria-invalid:border-2 forced-colors:aria-invalid:border-dashed forced-colors:aria-invalid:p-[calc(var(--glowyx-switch-pad,0.125rem)-2px)] forced-colors:aria-invalid:bg-clip-padding",
          "forced-colors:data-invalid:border-2 forced-colors:data-invalid:border-dashed forced-colors:data-invalid:p-[calc(var(--glowyx-switch-pad,0.125rem)-2px)] forced-colors:data-invalid:bg-clip-padding",
        ],
        className,
      )}
      {...props}
    >
      <BaseSwitch.Thumb data-slot="switch-thumb" className={thumbClasses} />
    </BaseSwitch.Root>
  );
});
