"use client";

import { Input as BaseInput } from "@base-ui/react/input";
import { cn } from "cn";
import { forwardRef } from "react";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

const inputClasses = [
  "flex py-1",
  "file:inline-flex file:h-7 file:border-0 file:bg-transparent file:font-medium file:text-foreground file:text-sm",
];

export interface InputOwnProps {
  /** The height and the text, as Button's: 32, 40 or 44px high. Default `"md"`. */
  size?: FieldSize | undefined;
}

/** Every prop of Base UI's Input, but with our `size` in place of HTML's, which counts characters. */
export type InputProps = Omit<BaseInput.Props, "size"> & InputOwnProps;

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { size = "md", className, ...props },
  ref,
) {
  return (
    <BaseInput
      ref={ref}
      data-slot="input"
      className={mergeClassName(
        cn(
          fieldClasses.box,
          fieldClasses.height[size],
          fieldClasses.padding[size],
          fieldClasses.text[size],
          fieldClasses.typing,
          fieldClasses.states,
          inputClasses,
        ),
        className,
      )}
      {...props}
    />
  );
});
