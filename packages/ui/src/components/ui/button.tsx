"use client";

import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "cn";
import { LoaderCircle } from "lucide-react";
import { forwardRef } from "react";
import { buttonVariants } from "../../lib/button-variants.js";

export { buttonVariants };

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
      data-slot="button"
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
