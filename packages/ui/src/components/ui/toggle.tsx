"use client";

import { Toggle as BaseToggle } from "@base-ui/react/toggle";
import { cva } from "class-variance-authority";
import { cn } from "cn";
import { createContext, forwardRef, useContext } from "react";

export interface ToggleOwnProps {
  /** `"default"` has no border until pressed; `"outline"` has an input-coloured border. Default `"default"`. */
  variant?: "default" | "outline";
  /** Height: sm 32px, md 40px, lg 44px. An icon-only toggle is square. Default `"md"`. */
  size?: "sm" | "md" | "lg";
}

export type ToggleProps = BaseToggle.Props & ToggleOwnProps;

export const toggleVariants = cva(
  [
    "inline-flex shrink-0 cursor-pointer select-none items-center justify-center whitespace-nowrap",
    "rounded-[calc(var(--radius)*4)] border font-medium text-foreground",
    "outline-hidden transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
    "hover:bg-muted",
    "focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    "data-pressed:border-accent-foreground data-pressed:bg-accent data-pressed:text-accent-foreground data-pressed:hover:bg-accent",
    "data-disabled:cursor-not-allowed data-disabled:opacity-50",
    "[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        default: "border-transparent bg-transparent",
        outline: "border-input bg-background shadow-xs",
      },
      size: {
        sm: "h-8 min-w-8 gap-1.5 px-2 text-[0.8125rem]",
        md: "h-10 min-w-10 gap-2 px-2.5 text-sm",
        lg: "h-11 min-w-11 gap-2 px-3 text-base",
      },
    },
    defaultVariants: { variant: "default", size: "md" },
  },
);

/** Lets a ToggleGroup set the variant and size of the toggles inside it. */
export const ToggleStyleContext = createContext<ToggleOwnProps>({});

export const Toggle = forwardRef<HTMLButtonElement, ToggleProps>(function Toggle(
  { variant, size, className, ...props },
  ref,
) {
  const group = useContext(ToggleStyleContext);
  const resolvedVariant = variant ?? group.variant ?? "default";
  const resolvedSize = size ?? group.size ?? "md";
  return (
    <BaseToggle
      ref={ref}
      data-slot="toggle"
      data-variant={resolvedVariant}
      data-size={resolvedSize}
      className={(state) =>
        cn(
          toggleVariants({ variant: resolvedVariant, size: resolvedSize }),
          typeof className === "function" ? className(state) : className,
        )
      }
      {...props}
    />
  );
});
