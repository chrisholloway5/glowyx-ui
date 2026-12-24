"use client";

import { Input as BaseInput } from "@base-ui/react/input";
import { cn } from "cn";
import { forwardRef, useContext } from "react";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

/** Every other control one types in reads the roles alone, so these are Input's own. */
const inputSizes: Record<FieldSize, string> = {
  sm: "h-(--glowyx-input-height-sm,var(--glowyx-control-sm,--spacing(8))) px-(--glowyx-input-pad-sm,var(--glowyx-fields-pad,var(--glowyx-pad-field-sm,--spacing(2.5)))) sm:[--field-text:var(--glowyx-input-text,var(--glowyx-control-text-sm,0.8125rem))]",
  md: "h-(--glowyx-input-height-md,var(--glowyx-control-md,--spacing(10))) px-(--glowyx-input-pad-md,var(--glowyx-fields-pad,var(--glowyx-pad-field-md,--spacing(3)))) sm:[--field-text:var(--glowyx-input-text,var(--glowyx-control-text-md,0.875rem))]",
  lg: "h-(--glowyx-input-height-lg,var(--glowyx-control-lg,--spacing(11))) px-(--glowyx-input-pad-lg,var(--glowyx-fields-pad,var(--glowyx-pad-field-lg,--spacing(4)))) sm:[--field-text:var(--glowyx-input-text,var(--glowyx-control-text-lg,--theme(--text-base)))]",
};

const inputClasses = [
  "rounded-(--glowyx-input-radius,var(--glowyx-fields-corner,var(--glowyx-radius-field,--theme(--radius-md)))) border-(length:--glowyx-input-line,var(--glowyx-line,1px)) [--field-bg:var(--glowyx-input-bg,var(--glowyx-fields-fill,var(--background)))]",
  "flex py-1",
  // A file input's button: a pill as high as the padding leaves room for, in the field's own font.
  "file:me-3 file:h-full file:min-h-5 file:rounded-(--glowyx-radius-control,calc(var(--radius)*4)) file:border-0 file:bg-secondary file:px-3",
  "file:font-[family-name:inherit] file:font-medium file:text-[length:inherit] file:text-secondary-foreground file:leading-none",
  // It answers the mouse as a secondary Button does.
  "file:cursor-(--glowyx-cursor-action,pointer) disabled:file:cursor-(--glowyx-cursor-disabled,not-allowed)",
  "enabled:file:hover:bg-[color-mix(in_oklab,var(--secondary)_93%,var(--foreground))]",
  // Forced colours paint over the fill, so an edge shows where the button is.
  "forced-colors:file:border",
  "forced-colors:disabled:file:border-[GrayText] forced-colors:disabled:file:text-[GrayText]",
];

const fileClasses = [
  // The button sits as far from the field's start as from its top and bottom.
  "ps-1",
  // Safari places the file's name without the button's margin, so the text's indent makes up the
  // gap. It is the only browser that knows hanging-punctuation.
  "supports-[hanging-punctuation:first]:indent-2 file:indent-0",
];

export interface InputOwnProps {
  /** The height and the text, as Button's: 32, 40 or 44px high. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
}

/** Every prop of Base UI's Input, but with our `size` in place of HTML's, which counts characters. */
export type InputProps = Omit<BaseInput.Props, "size"> & InputOwnProps;

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { size = "md", variant: variantProp, className, ...props },
  ref,
) {
  const inherited = useContext(FieldVariantContext);
  const variant = variantProp ?? inherited;
  return (
    <BaseInput
      ref={ref}
      data-slot="input"
      className={mergeClassName(
        cn(
          fieldClasses.box,
          fieldClasses.text[size],
          fieldClasses.typing,
          fieldClasses.states,
          inputSizes[size],
          inputClasses,
          fieldVariants[variant],
          props.type === "file" && fileClasses,
          // The button's own fill can hardly be told from the soft one.
          props.type === "file" && variant === "soft" && "file:bg-background",
        ),
        className,
      )}
      {...props}
    />
  );
});
