"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { XIcon } from "lucide-react";
import { type ForwardedRef, forwardRef } from "react";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { buttonVariants } from "./button.js";

/**
 * The frame Dialog, Alert Dialog and Drawer share, by part. Not exported from the package.
 * The close button's position and size are here so every frame that has one matches.
 */
export const dialogClasses = {
  backdrop: [
    "fixed inset-0 z-50 bg-foreground/22 dark:bg-black/60",
    "transition-opacity duration-150 ease-out motion-reduce:transition-none",
    "data-ending-style:opacity-0 data-starting-style:opacity-0",
    // iOS Safari: keep the backdrop covering the page while the toolbar resizes.
    "supports-[-webkit-touch-callout:none]:absolute",
  ].join(" "),
  viewport:
    "fixed inset-0 z-50 grid place-items-center overflow-y-auto overscroll-contain p-4 sm:p-6",
  popup: [
    // min-w-0: as the viewport's grid item, content wider than the screen would otherwise widen it.
    "relative flex w-full min-w-0 max-w-lg flex-col gap-5 rounded-xl bg-popover p-6 text-popover-foreground outline-hidden",
    popupClasses.shadow,
    "transition-[opacity,scale] duration-150 ease-out motion-reduce:transition-none",
    "data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
  ].join(" "),
  header: "flex flex-col gap-1.5",
  footer: "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
  title: "wrap-break-word font-semibold text-lg leading-snug tracking-tight",
  description: "wrap-break-word text-muted-foreground text-sm",
  close: cn(
    buttonVariants({ variant: "ghost", size: "icon" }),
    "absolute top-4 right-4 size-8 text-muted-foreground hover:text-foreground",
  ),
};

/**
 * Wraps `onOpenChange` so a popup stays open when the press that would close it landed on a toast.
 * Base UI counts a toast, which sits outside the popup, as an outside press. Not exported from the package.
 */
export function keepOpenOnToastPress<
  Details extends { reason: string; event: Event; cancel(): void },
>(
  onOpenChange?: (open: boolean, details: Details) => void,
): (open: boolean, details: Details) => void {
  return (open, details) => {
    const target = details.event.target;
    if (
      !open &&
      details.reason === "outside-press" &&
      target instanceof Element &&
      target.closest('[data-slot="toast-viewport"]')
    ) {
      details.cancel();
      return;
    }
    onOpenChange?.(open, details);
  };
}

export type DialogProps = BaseDialog.Root.Props;

/** Holds the open state. Pass `open` and `onOpenChange` to control it, or `defaultOpen`. */
export function Dialog({ onOpenChange, ...props }: DialogProps) {
  return <BaseDialog.Root onOpenChange={keepOpenOnToastPress(onOpenChange)} {...props} />;
}

export const DialogTrigger = forwardRef<HTMLButtonElement, BaseDialog.Trigger.Props>(
  function DialogTrigger({ className, ...props }, ref) {
    return (
      <BaseDialog.Trigger
        ref={ref}
        data-slot="dialog-trigger"
        className={mergeClassName("", className)}
        {...props}
      />
    );
  },
);

export const DialogClose = forwardRef<HTMLButtonElement, BaseDialog.Close.Props>(
  function DialogClose({ className, ...props }, ref) {
    return (
      <BaseDialog.Close
        ref={ref}
        data-slot="dialog-close"
        className={mergeClassName("", className)}
        {...props}
      />
    );
  },
);

export interface DialogContentProps
  extends BaseDialog.Popup.Props,
    Pick<BaseDialog.Portal.Props, "container"> {
  /** Shows an icon button, named by `closeLabel`, in the top-right corner. Default `true`. */
  showCloseButton?: boolean;
  /** Accessible name of the close button. Default `"Close"`. */
  closeLabel?: string;
}

/** The dialog itself, with its backdrop, centred in a scrollable viewport. */
export const DialogContent = forwardRef<HTMLDivElement, DialogContentProps>(function DialogContent(
  { className, children, showCloseButton = true, closeLabel = "Close", container, ...props },
  ref,
) {
  return (
    <BaseDialog.Portal container={container}>
      <BaseDialog.Backdrop data-slot="dialog-overlay" className={dialogClasses.backdrop} />
      <BaseDialog.Viewport data-slot="dialog-viewport" className={dialogClasses.viewport}>
        <BaseDialog.Popup
          ref={ref}
          data-slot="dialog-content"
          className={mergeClassName(dialogClasses.popup, className)}
          {...props}
        >
          {children}
          {showCloseButton && (
            <BaseDialog.Close
              data-slot="dialog-close"
              aria-label={closeLabel}
              className={dialogClasses.close}
            >
              <XIcon aria-hidden="true" />
            </BaseDialog.Close>
          )}
        </BaseDialog.Popup>
      </BaseDialog.Viewport>
    </BaseDialog.Portal>
  );
});

/** Props of DialogHeader and DialogFooter: a `div`'s props plus Base UI's `render` prop. */
export type DialogPartProps = Omit<useRender.ComponentProps<"div">, "ref">;

function useDialogPart(
  slot: string,
  classes: string,
  { render, className, ...props }: DialogPartProps,
  ref: ForwardedRef<HTMLElement>,
) {
  const own: Record<string, unknown> = { "data-slot": slot, className: cn(classes, className) };
  return useRender({ defaultTagName: "div", render, ref, props: mergeProps<"div">(own, props) });
}

/** Title and description, kept clear of the close button. */
export const DialogHeader = forwardRef<HTMLElement, DialogPartProps>(
  function DialogHeader(props, ref) {
    return useDialogPart("dialog-header", cn(dialogClasses.header, "pr-10"), props, ref);
  },
);

/** Actions, stacked on small screens with the main action on top, in a row from `sm` up. */
export const DialogFooter = forwardRef<HTMLElement, DialogPartProps>(
  function DialogFooter(props, ref) {
    return useDialogPart("dialog-footer", dialogClasses.footer, props, ref);
  },
);

export const DialogTitle = forwardRef<HTMLHeadingElement, BaseDialog.Title.Props>(
  function DialogTitle({ className, ...props }, ref) {
    return (
      <BaseDialog.Title
        ref={ref}
        data-slot="dialog-title"
        className={mergeClassName(dialogClasses.title, className)}
        {...props}
      />
    );
  },
);

export const DialogDescription = forwardRef<HTMLParagraphElement, BaseDialog.Description.Props>(
  function DialogDescription({ className, ...props }, ref) {
    return (
      <BaseDialog.Description
        ref={ref}
        data-slot="dialog-description"
        className={mergeClassName(dialogClasses.description, className)}
        {...props}
      />
    );
  },
);
