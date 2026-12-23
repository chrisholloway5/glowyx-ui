"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { cn } from "cn";
import { XIcon } from "lucide-react";
import { forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { dialogClasses, keepOpenOnToastPress } from "../../lib/dialog-frame.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

export type DialogProps = BaseDialog.Root.Props;

/** Holds the open state. Pass `open` and `onOpenChange` to control it, or `defaultOpen`. */
export function Dialog({ onOpenChange, ...props }: DialogProps) {
  return <BaseDialog.Root onOpenChange={keepOpenOnToastPress(onOpenChange)} {...props} />;
}

export const DialogTrigger = forwardRef<HTMLButtonElement, BaseDialog.Trigger.Props>(
  function DialogTrigger(props, ref) {
    return <BaseDialog.Trigger ref={ref} data-slot="dialog-trigger" {...props} />;
  },
);

export const DialogClose = forwardRef<HTMLButtonElement, BaseDialog.Close.Props>(
  function DialogClose(props, ref) {
    return <BaseDialog.Close ref={ref} data-slot="dialog-close" {...props} />;
  },
);

export interface DialogContentProps
  extends BaseDialog.Popup.Props,
    Pick<BaseDialog.Portal.Props, "container"> {
  /** Shows an icon button, named by `closeLabel`, in the top-right corner (top-left in right-to-left text). Default `true`. */
  showCloseButton?: boolean | undefined;
  /** Accessible name of the close button. Default `"Close"`. */
  closeLabel?: string | undefined;
}

/** The dialog itself, with its backdrop, centred in a scrollable viewport. */
export const DialogContent = forwardRef<HTMLDivElement, DialogContentProps>(function DialogContent(
  { className, children, showCloseButton = true, closeLabel = "Close", container, ...props },
  ref,
) {
  return (
    <BaseDialog.Portal container={container}>
      <BaseDialog.Backdrop data-slot="dialog-backdrop" className={dialogClasses.backdrop} />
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
export type DialogPartProps = PartProps<"div">;

/** Title and description, kept clear of the close button. */
export const DialogHeader = forwardRef<HTMLElement, DialogPartProps>(
  function DialogHeader(props, ref) {
    return usePart("div", "dialog-header", cn(dialogClasses.header, "pe-10"), props, ref);
  },
);

/** Actions, stacked on small screens with the main action on top, in a row from `sm` up. */
export const DialogFooter = forwardRef<HTMLElement, DialogPartProps>(
  function DialogFooter(props, ref) {
    return usePart("div", "dialog-footer", dialogClasses.footer, props, ref);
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
