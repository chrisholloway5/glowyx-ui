"use client";

import { Button as BaseButton } from "@base-ui/react/button";
import { LoaderCircle } from "lucide-react";
import { forwardRef } from "react";
import { buttonVariants } from "../../lib/button-variants.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

/**
 * Button's classes, for a link that should look like one. This file is a client module, so a server
 * component imports it from `lib/button-variants` instead.
 */
export { buttonVariants };

export interface ButtonOwnProps {
  /** How much the button stands out. Default `"default"`. */
  variant?: "default" | "secondary" | "outline" | "ghost" | "destructive" | "link" | undefined;
  /**
   * Height and padding: `sm` 32px, `md` 40px, `lg` 44px. The icon sizes are squares of 24, 32, 40
   * and 44px; name them with an `aria-label`. To resize an icon, put a class such as `size-5` on
   * the icon itself. `"default"` is another name for `"md"`, for code
   * written for shadcn/ui. Default `"md"`.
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
  const classes = buttonVariants({ variant, size });
  return (
    <BaseButton
      ref={ref}
      data-slot="button"
      data-variant={variant}
      data-size={size}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      focusableWhenDisabled={loading || focusableWhenDisabled}
      // Out of use, it answers neither pointer nor press. Taken out rather than overridden, so that
      // the caller's own colours still win.
      className={mergeClassName(
        disabled || loading ? classes.replace(/ (?:hover|active):\S+/g, "") : classes,
        className,
      )}
      {...props}
    >
      {/* A page translator puts elements of its own in place of text, and React then throws when it
          has to move that text or put something before it. So the spinner comes last and is shown
          first by its order, and an icon size always has its span. */}
      {size.startsWith("icon") ? (
        // There is room for one icon: the spinner takes its place, and hidden text keeps naming it.
        <span data-slot="button-label" className={loading ? "sr-only" : "contents"}>
          {children}
        </span>
      ) : (
        children
      )}
      {loading && (
        <LoaderCircle
          aria-hidden="true"
          data-slot="button-spinner"
          className="-order-1 animate-spin motion-reduce:animate-none"
        />
      )}
    </BaseButton>
  );
});
