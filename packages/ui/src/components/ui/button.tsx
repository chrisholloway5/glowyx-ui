"use client";

import { Button as BaseButton } from "@base-ui/react/button";
import { LoaderCircle } from "lucide-react";
import { forwardRef } from "react";
import { buttonVariants } from "../../lib/button-variants.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

export { buttonVariants };

export interface ButtonOwnProps {
  /** How much the button stands out. Default `"default"`. */
  variant?: "default" | "secondary" | "outline" | "ghost" | "destructive" | "link" | undefined;
  /**
   * Height and padding: `sm` 32px, `md` 40px, `lg` 44px. The icon sizes are squares of 24, 32, 40
   * and 44px; give them an `aria-label`. `"default"` is another name for `"md"`, for code written
   * for shadcn/ui. Default `"md"`.
   */
  size?: "sm" | "md" | "default" | "lg" | "icon-xs" | "icon-sm" | "icon" | "icon-lg" | undefined;
  /** Shows a spinner and blocks clicks while keeping focus and the accessible name. Default `false`. */
  loading?: boolean | undefined;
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
    <LoaderCircle
      aria-hidden="true"
      data-slot="button-spinner"
      className="animate-spin motion-reduce:animate-none"
    />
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
      className={mergeClassName(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {loading && size.startsWith("icon") ? (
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
