"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { cn } from "cn";
import { XIcon } from "lucide-react";
import { forwardRef, type ReactElement, type RefAttributes } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { dialogClasses } from "../../lib/dialog-frame.js";
import { keepOpenOnToastPress } from "../../lib/keep-open-on-toast-press.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

export type DialogProps<Payload = unknown> = BaseDialog.Root.Props<Payload>;

/**
 * Holds the open state. Pass `open` and `onOpenChange` to control it, or `defaultOpen`. With several
 * triggers, give each a `payload` and pass a function as `children`: it gets the payload of the one
 * that opened it.
 *
 * A payload has to be the same on every render: pass an item of your data, a string or an id. An
 * object written inside the function is new each time, and React stops with an error. Opened through
 * `open`, the dialog still has the last trigger's payload: a trigger without a payload clears it.
 */
export function Dialog<Payload = unknown>({ onOpenChange, ...props }: DialogProps<Payload>) {
  return <BaseDialog.Root onOpenChange={keepOpenOnToastPress(onOpenChange)} {...props} />;
}

export type DialogTriggerProps<Payload = unknown> = BaseDialog.Trigger.Props<Payload>;

/** Opens the dialog. It has no classes of its own: render a Button through `render`. */
export const DialogTrigger = forwardRef<HTMLButtonElement, DialogTriggerProps>(
  function DialogTrigger(props, ref) {
    return <BaseDialog.Trigger ref={ref} data-slot="dialog-trigger" {...props} />;
  },
) as {
  <Payload = unknown>(
    props: DialogTriggerProps<Payload> & RefAttributes<HTMLButtonElement>,
  ): ReactElement;
  displayName?: string | undefined;
};

export type DialogCloseProps = BaseDialog.Close.Props;

/** Closes the dialog. It has no classes of its own: render a Button through `render`. */
export const DialogClose = forwardRef<HTMLButtonElement, DialogCloseProps>(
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
      {/* forceRender: inside another dialog or drawer, Base UI would leave the backdrop out. */}
      <BaseDialog.Backdrop
        forceRender
        data-slot="dialog-backdrop"
        className={dialogClasses.backdrop}
      />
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

export type DialogHeaderProps = PartProps<"div">;

/** Title and description, kept clear of the close button. */
export const DialogHeader = forwardRef<HTMLElement, DialogHeaderProps>(
  function DialogHeader(props, ref) {
    return usePart("div", "dialog-header", cn(dialogClasses.header, "pe-10"), props, ref);
  },
);

export type DialogFooterProps = PartProps<"div">;

/** Actions, stacked on small screens with the main action on top, in a row from `sm` up. */
export const DialogFooter = forwardRef<HTMLElement, DialogFooterProps>(
  function DialogFooter(props, ref) {
    return usePart("div", "dialog-footer", dialogClasses.footer, props, ref);
  },
);

export type DialogTitleProps = BaseDialog.Title.Props;

/** The dialog's heading and its accessible name. */
export const DialogTitle = forwardRef<HTMLHeadingElement, DialogTitleProps>(function DialogTitle(
  { className, ...props },
  ref,
) {
  return (
    <BaseDialog.Title
      ref={ref}
      data-slot="dialog-title"
      className={mergeClassName(dialogClasses.title, className)}
      {...props}
    />
  );
});

export type DialogDescriptionProps = BaseDialog.Description.Props;

/** What a screen reader reads after the dialog's name. A paragraph: for a list or several paragraphs, pass `render={<div />}`. */
export const DialogDescription = forwardRef<HTMLParagraphElement, DialogDescriptionProps>(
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
