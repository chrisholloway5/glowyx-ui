import { cn } from "cn";
import { type ForwardedRef, forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { statusClasses } from "../../lib/status-styles.js";

export interface BadgeOwnProps {
  /** The look: a fill, an outline or a status. Default "default". */
  variant?:
    | "default"
    | "secondary"
    | "outline"
    | "info"
    | "success"
    | "warning"
    | "error"
    | undefined;
}

export type BadgeProps = BadgeOwnProps & PartProps<"span">;

const variantClasses: Record<NonNullable<BadgeOwnProps["variant"]>, string> = {
  default: "bg-primary text-primary-foreground",
  secondary: "bg-secondary text-secondary-foreground",
  outline: "border-border text-foreground",
  info: statusClasses.info,
  success: statusClasses.success,
  warning: statusClasses.warning,
  error: statusClasses.error,
};

/** A short label for a status, a count or a category, on one line. Render it as a link with `render`. */
export const Badge = forwardRef<HTMLElement, BadgeProps>(function Badge(
  { variant = "default", ...props },
  ref,
) {
  return usePart(
    "span",
    "badge",
    cn(
      // Holds hidden text, which would otherwise escape a scrolling container. Only then, as in Button.
      "[:where(&:has(.sr-only))]:relative",
      "inline-flex w-fit [:where(&)]:h-(--glowyx-badge-height,revert-layer) shrink-0 items-center gap-1 whitespace-nowrap rounded-(--glowyx-badge-radius,var(--glowyx-radius-chip,calc(var(--radius)*4))) border-(length:--glowyx-badge-line,var(--glowyx-line,1px)) border-transparent px-(--glowyx-badge-pad,--spacing(2)) py-0.5 font-(number:--glowyx-badge-weight,--theme(--font-weight-medium)) text-(length:--glowyx-badge-text,--theme(--text-xs))/[var(--tw-leading,--theme(--text-xs--line-height))] tabular-nums [print-color-adjust:exact] focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background [&>svg]:pointer-events-none [&>svg]:size-3 [&>svg]:shrink-0",
      variantClasses[variant],
    ),
    props,
    ref as ForwardedRef<HTMLElement>,
    { "data-variant": variant },
  );
});
