"use client";

import { Popover as BasePopover } from "@base-ui/react/popover";
import { cn } from "cn";
import { forwardRef } from "react";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";

/** Holds the open state. Pass `openOnHover` to PopoverTrigger to open it on hover too. */
export const Popover = BasePopover.Root;
export type PopoverProps = BasePopover.Root.Props;

export type PopoverTriggerProps = BasePopover.Trigger.Props;

export const PopoverTrigger = forwardRef<HTMLButtonElement, PopoverTriggerProps>(
  function PopoverTrigger({ className, ...props }, ref) {
    return (
      <BasePopover.Trigger
        ref={ref}
        data-slot="popover-trigger"
        className={mergeClassName("", className)}
        {...props}
      />
    );
  },
);

export interface PopoverContentProps
  extends BasePopover.Popup.Props,
    Pick<
      BasePopover.Positioner.Props,
      "side" | "sideOffset" | "align" | "alignOffset" | "collisionPadding" | "anchor"
    >,
    Pick<BasePopover.Portal.Props, "container"> {}

export const PopoverContent = forwardRef<HTMLDivElement, PopoverContentProps>(
  function PopoverContent(
    {
      className,
      side,
      sideOffset = 4,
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
      <BasePopover.Portal container={container}>
        <BasePopover.Positioner
          data-slot="popover-positioner"
          className={popupClasses.positioner}
          side={side}
          sideOffset={sideOffset}
          align={align}
          alignOffset={alignOffset}
          collisionPadding={collisionPadding}
          anchor={anchor}
        >
          <BasePopover.Popup
            ref={ref}
            data-slot="popover-content"
            className={mergeClassName(
              cn(popupClasses.surface, "flex w-72 flex-col gap-3 p-4"),
              className,
            )}
            {...props}
          />
        </BasePopover.Positioner>
      </BasePopover.Portal>
    );
  },
);

export type PopoverTitleProps = BasePopover.Title.Props;

export const PopoverTitle = forwardRef<HTMLHeadingElement, PopoverTitleProps>(function PopoverTitle(
  { className, ...props },
  ref,
) {
  return (
    <BasePopover.Title
      ref={ref}
      data-slot="popover-title"
      className={mergeClassName("font-medium text-sm leading-snug", className)}
      {...props}
    />
  );
});

export type PopoverDescriptionProps = BasePopover.Description.Props;

export const PopoverDescription = forwardRef<HTMLParagraphElement, PopoverDescriptionProps>(
  function PopoverDescription({ className, ...props }, ref) {
    return (
      <BasePopover.Description
        ref={ref}
        data-slot="popover-description"
        className={mergeClassName("text-muted-foreground text-sm", className)}
        {...props}
      />
    );
  },
);

export type PopoverCloseProps = BasePopover.Close.Props;

export const PopoverClose = forwardRef<HTMLButtonElement, PopoverCloseProps>(function PopoverClose(
  { className, ...props },
  ref,
) {
  return (
    <BasePopover.Close
      ref={ref}
      data-slot="popover-close"
      className={mergeClassName("", className)}
      {...props}
    />
  );
});
