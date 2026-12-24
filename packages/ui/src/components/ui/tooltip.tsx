"use client";

import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { forwardRef, type ReactElement, type RefAttributes } from "react";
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
    Pick<BaseTooltip.Portal.Props, "container"> {}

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
      ...props
    },
    ref,
  ) {
    return (
      <BaseTooltip.Portal container={container}>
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
            className={mergeClassName(
              [
                popupClasses.motion,
                "wrap-break-word max-w-[min(20rem,var(--available-width))] rounded-md bg-foreground px-2.5 py-1.5 text-background text-xs forced-colors:border",
                // Too many words scroll. Browsers draw a scrollbar's track square, over the corners.
                "max-h-(--available-height) overflow-y-auto [scrollbar-color:currentColor_transparent]",
              ],
              className,
            )}
            {...props}
          />
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    );
  },
);
