"use client";

import { Input as BaseInput } from "@base-ui/react/input";
import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef, type Ref, useContext } from "react";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { fieldClasses } from "../../lib/field-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

const textareaClasses = [
  fieldClasses.box,
  fieldClasses.area,
  fieldClasses.text.md,
  fieldClasses.typing,
  fieldClasses.states,
  "flex min-h-(--glowyx-textarea-min-height,--spacing(20)) rounded-(--glowyx-textarea-radius,var(--glowyx-radius-field,--theme(--radius-md))) border-(length:--glowyx-textarea-line,var(--glowyx-line,1px)) px-(--glowyx-textarea-pad,var(--glowyx-pad-field-md,--spacing(3))) resize-y py-(--glowyx-textarea-pad,--spacing(2))",
];

export interface TextareaOwnProps {
  /** Grows with its content instead of scrolling, where the browser supports CSS field-sizing. Default `false`. */
  autoGrow?: boolean | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
}

/** A textarea's own attributes and events, plus Base UI Input's className, render and onValueChange. */
export type TextareaProps = Omit<ComponentPropsWithoutRef<"textarea">, "className"> &
  Pick<BaseInput.Props, "className" | "render" | "onValueChange"> &
  TextareaOwnProps;

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, autoGrow = false, variant, render, ...props },
  ref,
) {
  const inherited = useContext(FieldVariantContext);
  return (
    <BaseInput
      // Base UI types the ref for an input; the element rendered here is a textarea.
      ref={ref as Ref<HTMLInputElement>}
      data-slot="textarea"
      data-auto-grow={autoGrow ? "" : undefined}
      render={render ?? <textarea />}
      className={mergeClassName(
        cn(
          textareaClasses,
          fieldVariants[variant ?? inherited],
          autoGrow && "field-sizing-content",
        ),
        className,
      )}
      // Base UI types these props for an input too; they are the textarea's, as rendered here.
      {...(props as BaseInput.Props)}
    />
  );
});
