"use client";

import { Popover as BasePopover } from "@base-ui/react/popover";
import { cn } from "cn";
import {
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useMemo,
  useRef,
  useState,
} from "react";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useThemeScope } from "../../hooks/use-theme-scope.js";
import { keepOpenOnToastPress } from "../../lib/keep-open-on-toast-press.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { PopoverLayoutContext, type PopoverLayoutValue } from "../../lib/popover-layout-context.js";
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
  "flex w-(--glowyx-popover-width,--spacing(72)) flex-col gap-(--glowyx-gap-stack,--spacing(3)) p-(--glowyx-popover-pad,--spacing(4)) rounded-(--glowyx-popover-radius,var(--glowyx-radius-popup,--theme(--radius-lg))) shadow-[shadow:var(--glowyx-popover-shadow,var(--glowyx-shadow-popup,var(--popup-shadow,0_12px_32px_oklch(0.18_0.02_265_/_0.2))))]",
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

/** The variable tells the parts of popover-layout.tsx how far they are from the edge. */
const sizes = {
  sm: "w-64 p-3 [--glowyx-popover-padding:0.75rem]",
  md: "",
  lg: "w-96",
  auto: "w-max max-w-[min(32rem,var(--available-width))]",
  trigger: "w-(--anchor-width) min-w-48",
};

const edgeToEdge = "gap-0 p-0 [--glowyx-popover-padding:0px]";

/** The height of a PopoverArrow, in pixels. */
const ARROW = 6;

export interface PopoverContentOwnProps {
  /**
   * How wide it is: `"sm"` 16rem with less padding, `"md"` 18rem, `"lg"` 24rem, `"auto"` as wide as its
   * content, up to 32rem, `"trigger"` as wide as its trigger, but at least 12rem. Never wider than the
   * screen. Default `"md"`.
   */
  size?: "sm" | "md" | "lg" | "auto" | "trigger" | undefined;
  /** `"none"` lets a list or a picture go to the edge. Default `"md"`. */
  padding?: "md" | "none" | undefined;
}

export interface PopoverContentProps
  extends PopoverContentOwnProps,
    BasePopover.Popup.Props,
    Pick<
      BasePopover.Positioner.Props,
      | "side"
      | "sideOffset"
      | "align"
      | "alignOffset"
      | "collisionPadding"
      | "collisionAvoidance"
      | "anchor"
    >,
    Pick<BasePopover.Portal.Props, "container"> {}

/**
 * The panel. It scrolls when it is taller than the space beside its trigger. For content that scrolls
 * between a title and a button that stay, put it in a PopoverBody.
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
      collisionAvoidance,
      anchor,
      container,
      size,
      padding,
      children,
      ...props
    },
    ref,
  ) {
    const popup = useRef<HTMLDivElement>(null);
    const setPopup = useMergedRefs(ref, popup);
    const [arrowPadding, setArrowPadding] = useState<number | null>(null);
    const firstFocus: PopoverLayoutValue["firstFocus"] = useRef(null);
    const layout = useMemo(() => ({ setArrowPadding, firstFocus }), []);
    const hasArrow = arrowPadding !== null;
    return (
      <BasePopover.Portal container={container} className={useThemeScope()}>
        <BasePopover.Positioner
          data-slot="popover-positioner"
          className={popupClasses.positioner}
          side={side}
          sideOffset={
            !hasArrow
              ? sideOffset
              : typeof sideOffset === "function"
                ? (data) => sideOffset(data) + ARROW
                : sideOffset + ARROW
          }
          align={align}
          alignOffset={alignOffset}
          collisionPadding={collisionPadding}
          collisionAvoidance={collisionAvoidance}
          arrowPadding={arrowPadding ?? undefined}
          anchor={anchor}
        >
          <BasePopover.Popup
            ref={setPopup}
            data-slot="popover-content"
            data-size={size}
            data-padding={padding}
            // As Base UI does by itself, but for a close button in the header, which comes first and
            // is the last thing people want. By touch no field gets it, or the keyboard would open.
            initialFocus={(type) =>
              type === "touch"
                ? popup.current
                : ((popup.current && firstFocus.current?.(popup.current)) ?? true)
            }
            className={mergeClassName(
              cn(
                popupClasses.surface,
                popoverClasses,
                sizes[size ?? "md"],
                padding === "none" && edgeToEdge,
              ),
              className,
            )}
            {...props}
          >
            <PopoverLayoutContext.Provider value={layout}>{children}</PopoverLayoutContext.Provider>
          </BasePopover.Popup>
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
