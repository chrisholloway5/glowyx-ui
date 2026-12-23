"use client";

import { Input as BaseInput } from "@base-ui/react/input";
import { cn } from "cn";
import { forwardRef } from "react";

const inputClasses = [
  "flex h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 py-1 text-foreground shadow-xs",
  // 16px on small screens stops iOS zooming into the field on focus.
  "text-base sm:text-sm",
  "outline-hidden transition-[color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
  "placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground",
  "file:inline-flex file:h-7 file:border-0 file:bg-transparent file:font-medium file:text-foreground file:text-sm",
  "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring",
  "aria-invalid:border-destructive aria-invalid:ring-[3px] aria-invalid:ring-destructive/25",
  "data-invalid:border-destructive data-invalid:ring-[3px] data-invalid:ring-destructive/25",
  // Focused while invalid: the ring turns full-strength red, so focus still shows.
  "aria-invalid:focus-visible:ring-destructive data-invalid:focus-visible:ring-destructive",
  "disabled:cursor-not-allowed disabled:opacity-50",
];

export type InputProps = BaseInput.Props;

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, ...props },
  ref,
) {
  return (
    <BaseInput
      ref={ref}
      data-slot="input"
      className={(state) =>
        cn(inputClasses, typeof className === "function" ? className(state) : className)
      }
      {...props}
    />
  );
});
