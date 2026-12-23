"use client";

import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { XIcon } from "lucide-react";
import { type ForwardedRef, forwardRef } from "react";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { dialogClasses, keepOpenOnToastPress } from "./dialog.js";

/** The edge a drawer slides in from. */
export type DrawerSide = "top" | "right" | "bottom" | "left";

const swipeDirections = {
  top: "up",
  right: "right",
  bottom: "down",
  left: "left",
} as const satisfies Record<DrawerSide, BaseDrawer.Root.Props["swipeDirection"]>;

export interface DrawerProps extends Omit<BaseDrawer.Root.Props, "swipeDirection"> {
  /** The edge it slides in from, and the way it is swiped away. Default `"right"`. */
  side?: DrawerSide;
}

/** Holds the open state. Pass `open` and `onOpenChange` to control it, or `defaultOpen`. */
export function Drawer({ side = "right", onOpenChange, ...props }: DrawerProps) {
  return (
    <BaseDrawer.Root
      swipeDirection={swipeDirections[side]}
      onOpenChange={keepOpenOnToastPress(onOpenChange)}
      {...props}
    />
  );
}

export type DrawerTriggerProps = BaseDrawer.Trigger.Props;

export const DrawerTrigger = forwardRef<HTMLButtonElement, DrawerTriggerProps>(
  function DrawerTrigger({ className, ...props }, ref) {
    return (
      <BaseDrawer.Trigger
        ref={ref}
        data-slot="drawer-trigger"
        className={mergeClassName("", className)}
        {...props}
      />
    );
  },
);

const drawerClasses = {
  // The backdrop fades with the swipe, on top of the dialog backdrop's own open and close fade.
  backdrop: cn(
    dialogClasses.backdrop,
    "opacity-[calc(1-var(--drawer-swipe-progress,0))] data-swiping:transition-none",
  ),
  viewport: "fixed inset-0 z-50",
  popup: [
    "fixed flex flex-col bg-popover text-popover-foreground outline-hidden",
    popupClasses.shadow,
    "transition-transform duration-150 ease-out motion-reduce:transition-none data-swiping:transition-none data-swiping:select-none",
    // right
    "data-[swipe-direction=right]:inset-y-0 data-[swipe-direction=right]:right-0 data-[swipe-direction=right]:w-[min(24rem,calc(100vw-3rem))] data-[swipe-direction=right]:rounded-l-xl data-[swipe-direction=right]:[transform:translateX(var(--drawer-swipe-movement-x,0px))]",
    "data-[swipe-direction=right]:data-ending-style:[transform:translateX(100%)] data-[swipe-direction=right]:data-starting-style:[transform:translateX(100%)]",
    // left
    "data-[swipe-direction=left]:inset-y-0 data-[swipe-direction=left]:left-0 data-[swipe-direction=left]:w-[min(24rem,calc(100vw-3rem))] data-[swipe-direction=left]:rounded-r-xl data-[swipe-direction=left]:[transform:translateX(var(--drawer-swipe-movement-x,0px))]",
    "data-[swipe-direction=left]:data-ending-style:[transform:translateX(-100%)] data-[swipe-direction=left]:data-starting-style:[transform:translateX(-100%)]",
    // down: the drawer sits at the bottom
    "data-[swipe-direction=down]:inset-x-0 data-[swipe-direction=down]:bottom-0 data-[swipe-direction=down]:max-h-[calc(100dvh-3rem)] data-[swipe-direction=down]:rounded-t-xl data-[swipe-direction=down]:[transform:translateY(var(--drawer-swipe-movement-y,0px))]",
    "data-[swipe-direction=down]:data-ending-style:[transform:translateY(100%)] data-[swipe-direction=down]:data-starting-style:[transform:translateY(100%)]",
    // up: the drawer sits at the top
    "data-[swipe-direction=up]:inset-x-0 data-[swipe-direction=up]:top-0 data-[swipe-direction=up]:max-h-[calc(100dvh-3rem)] data-[swipe-direction=up]:rounded-b-xl data-[swipe-direction=up]:[transform:translateY(var(--drawer-swipe-movement-y,0px))]",
    "data-[swipe-direction=up]:data-ending-style:[transform:translateY(-100%)] data-[swipe-direction=up]:data-starting-style:[transform:translateY(-100%)]",
  ].join(" "),
  inner: "flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain p-6",
};

export interface DrawerContentProps
  extends BaseDrawer.Popup.Props,
    Pick<BaseDrawer.Portal.Props, "container"> {
  /** Shows an icon button, named by `closeLabel`, in the top-right corner. Default `true`. */
  showCloseButton?: boolean;
  /** Accessible name of the close button. Default `"Close"`. */
  closeLabel?: string;
}

/** The drawer itself, with its backdrop. It slides in from the edge `Drawer`'s `side` names and scrolls its own content. */
export const DrawerContent = forwardRef<HTMLDivElement, DrawerContentProps>(function DrawerContent(
  { className, children, container, showCloseButton = true, closeLabel = "Close", ...props },
  ref,
) {
  return (
    <BaseDrawer.Portal container={container}>
      <BaseDrawer.Backdrop data-slot="drawer-backdrop" className={drawerClasses.backdrop} />
      <BaseDrawer.Viewport data-slot="drawer-viewport" className={drawerClasses.viewport}>
        <BaseDrawer.Popup
          ref={ref}
          data-slot="drawer-content"
          className={mergeClassName(drawerClasses.popup, className)}
          {...props}
        >
          <BaseDrawer.Content data-slot="drawer-inner" className={drawerClasses.inner}>
            {children}
          </BaseDrawer.Content>
          {showCloseButton && (
            <BaseDrawer.Close
              data-slot="drawer-close"
              aria-label={closeLabel}
              className={dialogClasses.close}
            >
              <XIcon aria-hidden="true" />
            </BaseDrawer.Close>
          )}
        </BaseDrawer.Popup>
      </BaseDrawer.Viewport>
    </BaseDrawer.Portal>
  );
});

/** Props of DrawerHeader and DrawerFooter: a `div`'s props plus Base UI's `render` prop. */
export type DrawerPartProps = Omit<useRender.ComponentProps<"div">, "ref">;

function useDrawerPart(
  slot: string,
  classes: string,
  { render, className, ...props }: DrawerPartProps,
  ref: ForwardedRef<HTMLElement>,
) {
  const own: Record<string, unknown> = { "data-slot": slot, className: cn(classes, className) };
  return useRender({ defaultTagName: "div", render, ref, props: mergeProps<"div">(own, props) });
}

/** Title and description, kept clear of the close button. */
export const DrawerHeader = forwardRef<HTMLElement, DrawerPartProps>(
  function DrawerHeader(props, ref) {
    return useDrawerPart("drawer-header", cn(dialogClasses.header, "pr-10"), props, ref);
  },
);

/** Actions, kept at the bottom, stacked on small screens with the main action on top, in a row from `sm` up. */
export const DrawerFooter = forwardRef<HTMLElement, DrawerPartProps>(
  function DrawerFooter(props, ref) {
    return useDrawerPart("drawer-footer", cn(dialogClasses.footer, "mt-auto"), props, ref);
  },
);

export type DrawerTitleProps = BaseDrawer.Title.Props;

export const DrawerTitle = forwardRef<HTMLHeadingElement, DrawerTitleProps>(function DrawerTitle(
  { className, ...props },
  ref,
) {
  return (
    <BaseDrawer.Title
      ref={ref}
      data-slot="drawer-title"
      className={mergeClassName(dialogClasses.title, className)}
      {...props}
    />
  );
});

export type DrawerDescriptionProps = BaseDrawer.Description.Props;

export const DrawerDescription = forwardRef<HTMLParagraphElement, DrawerDescriptionProps>(
  function DrawerDescription({ className, ...props }, ref) {
    return (
      <BaseDrawer.Description
        ref={ref}
        data-slot="drawer-description"
        className={mergeClassName(dialogClasses.description, className)}
        {...props}
      />
    );
  },
);

export type DrawerCloseProps = BaseDrawer.Close.Props;

/** Closes the drawer. It has no classes of its own: render a Button through `render`. */
export const DrawerClose = forwardRef<HTMLButtonElement, DrawerCloseProps>(function DrawerClose(
  { className, ...props },
  ref,
) {
  return (
    <BaseDrawer.Close
      ref={ref}
      data-slot="drawer-close"
      className={mergeClassName("", className)}
      {...props}
    />
  );
});
