"use client";

import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import { cn } from "cn";
import { XIcon } from "lucide-react";
import { forwardRef, type ReactElement, type RefAttributes } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { dialogClasses } from "../../lib/dialog-frame.js";
import { keepOpenOnToastPress } from "../../lib/keep-open-on-toast-press.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";

/** The edge a drawer slides in from. */
export type DrawerSide = "top" | "right" | "bottom" | "left";

const swipeDirections = {
  top: "up",
  right: "right",
  bottom: "down",
  left: "left",
} as const satisfies Record<DrawerSide, BaseDrawer.Root.Props["swipeDirection"]>;

/** Base UI's props without `swipeDirection`, which `side` sets, and its snap points, which this drawer doesn't follow. */
export interface DrawerProps<Payload = unknown>
  extends Omit<
    BaseDrawer.Root.Props<Payload>,
    | "swipeDirection"
    | "snapPoints"
    | "snapPoint"
    | "defaultSnapPoint"
    | "onSnapPointChange"
    | "snapToSequentialPoints"
  > {
  /** The edge it slides in from, and the way it is swiped away. Default `"right"`. */
  side?: DrawerSide | undefined;
}

/**
 * Holds the open state. Pass `open` and `onOpenChange` to control it, or `defaultOpen`. With several
 * triggers, give each a `payload` and pass a function as `children`: it gets the payload of the one
 * that opened it.
 *
 * A payload has to be the same on every render: pass an item of your data, a string or an id. An
 * object written inside the function is new each time, and React stops with an error. Opened through
 * `open`, the drawer still has the last trigger's payload: a trigger without a payload clears it.
 */
export function Drawer<Payload = unknown>({
  side = "right",
  onOpenChange,
  ...props
}: DrawerProps<Payload>) {
  return (
    <BaseDrawer.Root
      swipeDirection={swipeDirections[side]}
      onOpenChange={keepOpenOnToastPress(onOpenChange)}
      {...props}
    />
  );
}

export type DrawerTriggerProps<Payload = unknown> = BaseDrawer.Trigger.Props<Payload>;

/** Opens the drawer. It has no classes of its own: render a Button through `render`. */
export const DrawerTrigger = forwardRef<HTMLButtonElement, DrawerTriggerProps>(
  function DrawerTrigger(props, ref) {
    return <BaseDrawer.Trigger ref={ref} data-slot="drawer-trigger" {...props} />;
  },
) as {
  <Payload = unknown>(
    props: DrawerTriggerProps<Payload> & RefAttributes<HTMLButtonElement>,
  ): ReactElement;
  displayName?: string | undefined;
};

const drawerClasses = {
  // The backdrop fades with the swipe, on top of the dialog backdrop's own open and close fade.
  backdrop: cn(
    dialogClasses.backdrop,
    "opacity-[calc(1-var(--drawer-swipe-progress,0))] data-swiping:transition-none",
  ),
  viewport: "fixed inset-0 z-50",
  popup: [
    "fixed flex flex-col bg-popover text-popover-foreground outline-none",
    popupClasses.shadow,
    "forced-colors:border",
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
  /** Shows an icon button, named by `closeLabel`, in the top-right corner (top-left in right-to-left text). Default `true`. */
  showCloseButton?: boolean | undefined;
  /** Accessible name of the close button. Default `"Close"`. */
  closeLabel?: string | undefined;
}

/** The drawer itself, with its backdrop. It slides in from the edge `Drawer`'s `side` names and scrolls its own content. */
export const DrawerContent = forwardRef<HTMLDivElement, DrawerContentProps>(function DrawerContent(
  { className, children, container, showCloseButton = true, closeLabel = "Close", ...props },
  ref,
) {
  return (
    <BaseDrawer.Portal container={container}>
      {/* forceRender: inside another dialog or drawer, Base UI would leave the backdrop out. */}
      <BaseDrawer.Backdrop
        forceRender
        data-slot="drawer-backdrop"
        className={drawerClasses.backdrop}
      />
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

export type DrawerHeaderProps = PartProps<"div">;

/** Title and description, kept clear of the close button. */
export const DrawerHeader = forwardRef<HTMLElement, DrawerHeaderProps>(
  function DrawerHeader(props, ref) {
    return usePart("div", "drawer-header", cn(dialogClasses.header, "pe-10"), props, ref);
  },
);

export type DrawerFooterProps = PartProps<"div">;

/** Actions, kept at the bottom, stacked on small screens with the main action on top, in a row from `sm` up. */
export const DrawerFooter = forwardRef<HTMLElement, DrawerFooterProps>(
  function DrawerFooter(props, ref) {
    return usePart("div", "drawer-footer", cn(dialogClasses.footer, "mt-auto"), props, ref);
  },
);

export type DrawerTitleProps = BaseDrawer.Title.Props;

/** The drawer's heading and its accessible name. */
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

/** What a screen reader reads after the drawer's name. A paragraph: for a list or several paragraphs, pass `render={<div />}`. */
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
export const DrawerClose = forwardRef<HTMLButtonElement, DrawerCloseProps>(
  function DrawerClose(props, ref) {
    return <BaseDrawer.Close ref={ref} data-slot="drawer-close" {...props} />;
  },
);
