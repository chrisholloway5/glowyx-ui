"use client";

import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { forwardRef, type ReactElement, type RefAttributes } from "react";
import { useThemeScope } from "../../hooks/use-theme-scope.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";

/** Lets neighbouring tooltips share their delay: once one has shown, the next opens at once. */
export const TooltipProvider = BaseTooltip.Provider;
export type TooltipProviderProps = BaseTooltip.Provider.Props;

/** Holds the open state. */
export const Tooltip = BaseTooltip.Root;
export type TooltipProps<Payload = unknown> = BaseTooltip.Root.Props<Payload>;

export type TooltipTriggerProps<Payload = unknown> = BaseTooltip.Trigger.Props<Payload>;

/**
 * The control the tooltip labels. A disabled Button can't be reached with the keyboard, and its
 * tooltip mostly doesn't show on hover either, unless it also has `focusableWhenDisabled`.
 */
export const TooltipTrigger = forwardRef<HTMLButtonElement, TooltipTriggerProps>(
  function TooltipTrigger(props, ref) {
    return <BaseTooltip.Trigger ref={ref} data-slot="tooltip-trigger" {...props} />;
  },
) as <Payload = unknown>(
  props: TooltipTriggerProps<Payload> & RefAttributes<HTMLButtonElement>,
) => ReactElement;

export interface TooltipContentProps
  extends BaseTooltip.Popup.Props,
    Pick<
      BaseTooltip.Positioner.Props,
      "side" | "sideOffset" | "align" | "alignOffset" | "collisionPadding" | "anchor"
    >,
    Pick<BaseTooltip.Portal.Props, "container"> {
  /**
   * `"inverted"` is a dark label on a light page and a light one on a dark page. `"surface"` looks
   * like a Popover, for two lines or a small picture. Default `"inverted"`.
   */
  variant?: "inverted" | "surface" | undefined;
  /** The size of the text and the room around it. `"md"` suits two lines. Default `"sm"`. */
  size?: "sm" | "md" | undefined;
}

const contentClasses = {
  base: [
    popupClasses.motion,
    "group/tooltip wrap-break-word max-w-[min(20rem,var(--available-width))] rounded-(--glowyx-tooltip-radius,--theme(--radius-md))",
    // Too many words scroll. Browsers draw a scrollbar's track square, over the corners.
    "max-h-(--available-height) overflow-y-auto [scrollbar-color:currentColor_transparent]",
    // A box that scrolls would cut off a TooltipArrow. It also takes 5px of the way to the trigger.
    "has-[>[data-slot=tooltip-arrow]]:relative has-[>[data-slot=tooltip-arrow]]:max-h-none has-[>[data-slot=tooltip-arrow]]:overflow-visible",
    "[&:is([data-side=top],[data-side=bottom]):has(>[data-slot=tooltip-arrow])]:my-[5px]",
    "[&:not([data-side=top],[data-side=bottom]):has(>[data-slot=tooltip-arrow])]:mx-[5px]",
    "[&:not([data-side=top],[data-side=bottom]):has(>[data-slot=tooltip-arrow])]:max-w-[min(20rem,calc(var(--available-width)-10px))]",
  ].join(" "),
  variant: {
    inverted:
      "bg-(--glowyx-tooltip-bg,--theme(--color-foreground)) text-(color:--glowyx-tooltip-fg,--theme(--color-background)) forced-colors:border",
    surface: `border-(length:--glowyx-line,1px) border-border bg-popover text-popover-foreground ${popupClasses.shadow}`,
  },
  size: {
    sm: "px-(--glowyx-tooltip-pad,--spacing(2.5)) py-1.5 text-(length:--glowyx-tooltip-text,--theme(--text-xs))/[var(--tw-leading,--theme(--text-xs--line-height))]",
    md: "px-(--glowyx-tooltip-pad,--spacing(3)) py-2 text-(length:--glowyx-tooltip-text,--theme(--text-sm))/[var(--tw-leading,--theme(--text-sm--line-height))]",
  },
};

/** A visual label: screen readers don't read it, so give an icon-only trigger an `aria-label` too. */
export const TooltipContent = forwardRef<HTMLDivElement, TooltipContentProps>(
  function TooltipContent(
    {
      className,
      side,
      // Clear of a Button's focus ring, which reaches 5px out.
      sideOffset = 8,
      align,
      alignOffset,
      collisionPadding,
      anchor,
      container,
      variant = "inverted",
      size = "sm",
      ...props
    },
    ref,
  ) {
    return (
      <BaseTooltip.Portal container={container} className={useThemeScope()}>
        <BaseTooltip.Positioner
          data-slot="tooltip-positioner"
          className={popupClasses.positioner}
          side={side}
          sideOffset={sideOffset}
          align={align}
          alignOffset={alignOffset}
          collisionPadding={collisionPadding}
          anchor={anchor}
        >
          <BaseTooltip.Popup
            ref={ref}
            data-slot="tooltip-content"
            data-variant={variant}
            data-size={size}
            className={mergeClassName(
              [contentClasses.base, contentClasses.variant[variant], contentClasses.size[size]],
              className,
            )}
            {...props}
          />
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    );
  },
);
