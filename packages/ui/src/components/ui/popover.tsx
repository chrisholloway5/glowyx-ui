"use client";

import { Popover as BasePopover } from "@base-ui/react/popover";
import { cn } from "cn";
import { forwardRef, type ReactElement, type RefAttributes } from "react";
import { keepOpenOnToastPress } from "../../lib/keep-open-on-toast-press.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";

export type PopoverProps<Payload = unknown> = BasePopover.Root.Props<Payload>;

/** Holds the open state. Pass `openOnHover` to PopoverTrigger to open it on hover too. */
export function Popover<Payload = unknown>({ onOpenChange, ...props }: PopoverProps<Payload>) {
  return <BasePopover.Root onOpenChange={keepOpenOnToastPress(onOpenChange)} {...props} />;
}

export type PopoverTriggerProps<Payload = unknown> = BasePopover.Trigger.Props<Payload>;

export const PopoverTrigger = forwardRef<HTMLButtonElement, PopoverTriggerProps>(
  function PopoverTrigger(props, ref) {
    return <BasePopover.Trigger ref={ref} data-slot="popover-trigger" {...props} />;
  },
) as <Payload = unknown>(
  props: PopoverTriggerProps<Payload> & RefAttributes<HTMLButtonElement>,
) => ReactElement;

const popoverClasses = [
  "flex w-72 flex-col gap-3 p-4",
  // Never taller than the space beside the trigger: what doesn't fit scrolls. The scroll padding
  // keeps the focus ring of a control that Tab scrolls to clear of the edge. At the end of the popover
  // the page stays still, or a half-filled form would leave the screen.
  "max-h-(--available-height) scroll-py-4 overflow-y-auto overscroll-contain",
  // Holds what is absolute inside it, such as `sr-only` text and the hidden input of a Checkbox:
  // that would escape the scrolling and make the page longer.
  "relative",
  // Browsers draw a scrollbar's track square, over the round corners.
  "[scrollbar-color:var(--input)_transparent]",
  // In a column, a part that scrolls itself, such as a text area, would otherwise be squashed before
  // the popover scrolls. `:where` lets a class on the part win.
  "[:where(&.flex-col)>*]:shrink-0",
];

export interface PopoverContentProps
  extends BasePopover.Popup.Props,
    Pick<
      BasePopover.Positioner.Props,
      "side" | "sideOffset" | "align" | "alignOffset" | "collisionPadding" | "anchor"
    >,
    Pick<BasePopover.Portal.Props, "container"> {}

/**
 * The panel. It scrolls when it is taller than the space beside its trigger. For a list that scrolls
 * by itself between a title and a button, give the list `flex-1 overflow-y-auto`.
 */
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
            className={mergeClassName(cn(popupClasses.surface, popoverClasses), className)}
            {...props}
          />
        </BasePopover.Positioner>
      </BasePopover.Portal>
    );
  },
);

export type PopoverTitleProps = BasePopover.Title.Props;

/** Names the popover for screen readers. */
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

/**
 * Describes the popover to screen readers. It is a paragraph, so it can't hold a list or another
 * paragraph: for those, pass `render={<div />}`.
 */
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

export const PopoverClose = forwardRef<HTMLButtonElement, PopoverCloseProps>(
  function PopoverClose(props, ref) {
    return <BasePopover.Close ref={ref} data-slot="popover-close" {...props} />;
  },
);
