"use client";

import { Button as BaseButton } from "@base-ui/react/button";
import { cva } from "class-variance-authority";
import { cn } from "cn";
import { LoaderCircle } from "lucide-react";
import { forwardRef } from "react";

export const buttonVariants = cva(
  [
    "inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap",
    // Pill at the default radius; follows --radius down to square at 0.
    "rounded-[calc(var(--radius)*4)] font-medium text-sm",
    "outline-hidden transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
    "focus-visible:ring-[3px] focus-visible:ring-ring/50",
    "data-disabled:cursor-not-allowed data-disabled:not-aria-busy:opacity-50 aria-busy:cursor-progress",
    "[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        outline: "border border-input bg-background text-foreground hover:bg-muted",
        ghost: "text-foreground hover:bg-muted",
        destructive:
          "bg-destructive text-destructive-foreground shadow-xs hover:bg-destructive/90 focus-visible:ring-destructive/40",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-8 gap-1.5 px-3.5 text-[0.8125rem]",
        md: "h-10 px-5",
        lg: "h-11 px-6 text-base",
        icon: "size-10",
      },
    },
    defaultVariants: { variant: "default", size: "md" },
  },
);

export interface ButtonOwnProps {
  /** How much the button stands out. Default `"default"`. */
  variant?: "default" | "secondary" | "outline" | "ghost" | "destructive" | "link";
  /** Height and padding. `"icon"` is square; give it an `aria-label`. Default `"md"`. */
  size?: "sm" | "md" | "lg" | "icon";
  /** Shows a spinner and blocks clicks while keeping focus and the accessible name. Default `false`. */
  loading?: boolean;
}

export type ButtonProps = BaseButton.Props & ButtonOwnProps;

export const Button = forwardRef<HTMLElement, ButtonProps>(function Button(
  {
    variant = "default",
    size = "md",
    loading = false,
    disabled,
    focusableWhenDisabled,
    className,
    children,
    ...props
  },
  ref,
) {
  const spinner = (
    <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
  );
  return (
    <BaseButton
      ref={ref}
      data-variant={variant}
      data-size={size}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      focusableWhenDisabled={loading || focusableWhenDisabled}
      className={(state) =>
        cn(
          buttonVariants({ variant, size }),
          typeof className === "function" ? className(state) : className,
        )
      }
      {...props}
    >
      {loading && size === "icon" ? (
        spinner
      ) : (
        <>
          {loading && spinner}
          {children}
        </>
      )}
    </BaseButton>
  );
});
