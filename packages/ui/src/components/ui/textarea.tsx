"use client";

import { Input as BaseInput } from "@base-ui/react/input";
import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef, type Ref } from "react";

const textareaClasses = [
  "flex min-h-20 w-full min-w-0 resize-y rounded-md border border-input bg-background px-3 py-2 text-foreground shadow-xs",
  // 16px on small screens stops iOS zooming into the field on focus.
  "text-base sm:text-sm",
  "outline-hidden transition-[color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
  "placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground",
  "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring",
  "aria-invalid:border-destructive aria-invalid:ring-[3px] aria-invalid:ring-destructive/25",
  "data-invalid:border-destructive data-invalid:ring-[3px] data-invalid:ring-destructive/25",
  // Focused while invalid: the ring turns full-strength red, so focus still shows.
  "aria-invalid:focus-visible:ring-destructive data-invalid:focus-visible:ring-destructive",
  "disabled:cursor-not-allowed disabled:opacity-50",
];

export interface TextareaOwnProps {
  /** Grows with its content instead of scrolling, where the browser supports CSS field-sizing. Default `false`. */
  autoGrow?: boolean;
}

/** A textarea's own attributes and events, plus Base UI Input's className, render and onValueChange. */
export type TextareaProps = Omit<ComponentPropsWithoutRef<"textarea">, "className"> &
  Pick<BaseInput.Props, "className" | "render" | "onValueChange"> &
  TextareaOwnProps;

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, autoGrow = false, render, ...props },
  ref,
) {
  return (
    <BaseInput
      // Base UI types the ref for an input; the element rendered here is a textarea.
      ref={ref as Ref<HTMLInputElement>}
      data-slot="textarea"
      data-auto-grow={autoGrow ? "" : undefined}
      render={render ?? <textarea />}
      className={(state) =>
        cn(
          textareaClasses,
          autoGrow && "field-sizing-content",
          typeof className === "function" ? className(state) : className,
        )
      }
      // Base UI types these props for an input too; they are the textarea's, as rendered here.
      {...(props as BaseInput.Props)}
    />
  );
});
