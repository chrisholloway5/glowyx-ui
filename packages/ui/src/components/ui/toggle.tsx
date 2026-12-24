"use client";

import { Toggle as BaseToggle } from "@base-ui/react/toggle";
import { cva } from "class-variance-authority";
import { forwardRef, type ReactElement, type RefAttributes, useContext } from "react";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { type ToggleOwnProps, ToggleStyleContext } from "../../lib/toggle-style.js";

export type { ToggleOwnProps };

export type ToggleProps<Value extends string = string> = BaseToggle.Props<Value> & ToggleOwnProps;

const middleSize =
  "h-(--glowyx-toggle-height-md,var(--glowyx-control-md,--spacing(10))) min-w-(--glowyx-toggle-height-md,var(--glowyx-control-md,--spacing(10))) gap-(--glowyx-control-gap-md,--spacing(2)) px-(--glowyx-toggle-pad-md,--spacing(4)) text-(length:--glowyx-control-text-md,--theme(--text-sm))/[var(--tw-leading,--theme(--text-sm--line-height))]";

/**
 * The classes of a Toggle, for a toggle of your own. Call it in a client component: it comes from a
 * file with "use client".
 */
export const toggleVariants = cva(
  [
    // Marks a toggle of the caller's own, which has no data-slot, for styles.css, as in Button.
    "glowyx",
    "inline-flex shrink-0 cursor-(--glowyx-cursor-action,pointer) select-none items-center justify-center whitespace-nowrap",
    // Holds hidden text, which would otherwise escape a scrolling container. Only then, as in Button.
    "[:where(&:has(.sr-only))]:relative",
    "rounded-(--glowyx-toggle-radius,var(--glowyx-radius-control,calc(var(--radius)*4))) border-(length:--glowyx-line,1px) font-medium text-foreground",
    "focus-visible:outline-hidden transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
    // Still while it is out of use, in a disabled fieldset too, as in Button. No specificity of its
    // own, so that the caller's hover: and active: win.
    "[:where(&:not(:disabled,[data-disabled]))]:hover:bg-muted [:where(&:not(:disabled,[data-disabled]))]:active:bg-[color-mix(in_oklab,var(--muted)_90%,var(--foreground))]",
    "focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
    "data-pressed:border-primary data-pressed:bg-primary/10 data-pressed:text-foreground",
    "[:where(&:not(:disabled,[data-disabled]))]:data-pressed:hover:bg-primary/15 [:where(&:not(:disabled,[data-disabled]))]:data-pressed:active:bg-primary/20",
    // disabled: is for a disabled fieldset, which sets no data-disabled on the toggles in it.
    "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-50 data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50",
    // Forced colours take a fill away, so a pressed toggle keeps its own, in system colours. The
    // fills are important because the hover and active ones above come after them in the CSS.
    "forced-colors:data-pressed:border-[Highlight] forced-colors:data-pressed:bg-[Highlight]! forced-colors:data-pressed:text-[HighlightText] forced-colors:data-pressed:forced-color-adjust-none",
    "forced-colors:data-pressed:outline-[CanvasText] forced-colors:data-pressed:[box-shadow:none]",
    // What is inside takes the toggle's colours: a count or a Badge would keep its own on the Highlight.
    "forced-colors:data-pressed:**:border-current! forced-colors:data-pressed:**:bg-transparent! forced-colors:data-pressed:**:text-inherit!",
    "forced-colors:disabled:border-[GrayText] forced-colors:disabled:text-[GrayText] forced-colors:disabled:opacity-100",
    "forced-colors:disabled:data-pressed:border-[GrayText] forced-colors:disabled:data-pressed:bg-[GrayText]! forced-colors:disabled:data-pressed:text-[Canvas]",
    "forced-colors:data-disabled:border-[GrayText] forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
    "forced-colors:data-disabled:data-pressed:border-[GrayText] forced-colors:data-disabled:data-pressed:bg-[GrayText]! forced-colors:data-disabled:data-pressed:text-[Canvas]",
    "[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        default: "border-transparent bg-transparent",
        outline: "border-input bg-background shadow-xs",
      },
      size: {
        sm: "h-(--glowyx-toggle-height-sm,var(--glowyx-control-sm,--spacing(8))) min-w-(--glowyx-toggle-height-sm,var(--glowyx-control-sm,--spacing(8))) gap-(--glowyx-control-gap-sm,--spacing(1.5)) px-(--glowyx-toggle-pad-sm,--spacing(3)) text-(length:--glowyx-control-text-sm,0.8125rem)",
        md: middleSize,
        // shadcn/ui's name for its middle size, which its own Toggle Group passes to toggleVariants.
        default: middleSize,
        lg: "h-(--glowyx-toggle-height-lg,var(--glowyx-control-lg,--spacing(11))) min-w-(--glowyx-toggle-height-lg,var(--glowyx-control-lg,--spacing(11))) gap-(--glowyx-control-gap-lg,--spacing(2)) px-(--glowyx-toggle-pad-lg,--spacing(5)) text-(length:--glowyx-control-text-lg,--theme(--text-base))/[var(--tw-leading,--theme(--text-base--line-height))]",
        "icon-sm":
          "size-(--glowyx-toggle-height-sm,var(--glowyx-control-sm,--spacing(8))) gap-(--glowyx-control-gap-sm,--spacing(1.5)) text-(length:--glowyx-control-text-sm,0.8125rem)",
        icon: "size-(--glowyx-toggle-height-md,var(--glowyx-control-md,--spacing(10))) gap-(--glowyx-control-gap-md,--spacing(2)) text-(length:--glowyx-control-text-md,--theme(--text-sm))/[var(--tw-leading,--theme(--text-sm--line-height))]",
        "icon-lg":
          "size-(--glowyx-toggle-height-lg,var(--glowyx-control-lg,--spacing(11))) gap-(--glowyx-control-gap-lg,--spacing(2)) text-(length:--glowyx-control-text-lg,--theme(--text-base))/[var(--tw-leading,--theme(--text-base--line-height))]",
      },
    },
    defaultVariants: { variant: "default", size: "md" },
  },
);

export const Toggle = forwardRef<HTMLButtonElement, ToggleProps>(function Toggle(
  { variant, size, className, ...props },
  ref,
) {
  const group = useContext(ToggleStyleContext);
  const resolvedVariant = variant ?? group.variant ?? "default";
  const resolvedSize = size ?? group.size ?? "md";
  const classes = toggleVariants({ variant: resolvedVariant, size: resolvedSize });
  return (
    <BaseToggle
      ref={ref}
      data-slot="toggle"
      data-variant={resolvedVariant}
      data-size={resolvedSize}
      className={mergeClassName(classes, className)}
      {...props}
    />
  );
  // forwardRef drops the type parameter, which checks `value` against the group's values.
}) as <Value extends string = string>(
  props: ToggleProps<Value> & RefAttributes<HTMLButtonElement>,
) => ReactElement;
