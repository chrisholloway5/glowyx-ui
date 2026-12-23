"use client";

import { AlertDialog as BaseAlertDialog } from "@base-ui/react/alert-dialog";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type ForwardedRef, forwardRef } from "react";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { dialogClasses } from "./dialog.js";

/** Holds the open state. Pass `open` and `onOpenChange` to control it, or `defaultOpen`. */
export const AlertDialog = BaseAlertDialog.Root;

export type AlertDialogProps = BaseAlertDialog.Root.Props;

export type AlertDialogTriggerProps = BaseAlertDialog.Trigger.Props;

export const AlertDialogTrigger = forwardRef<HTMLButtonElement, AlertDialogTriggerProps>(
  function AlertDialogTrigger({ className, ...props }, ref) {
    return (
      <BaseAlertDialog.Trigger
        ref={ref}
        data-slot="alert-dialog-trigger"
        className={mergeClassName("", className)}
        {...props}
      />
    );
  },
);

export interface AlertDialogContentProps
  extends BaseAlertDialog.Popup.Props,
    Pick<BaseAlertDialog.Portal.Props, "container"> {}

/** The alert dialog itself, with its backdrop, centred in a scrollable viewport. It has no close button. */
export const AlertDialogContent = forwardRef<HTMLDivElement, AlertDialogContentProps>(
  function AlertDialogContent({ className, container, ...props }, ref) {
    return (
      <BaseAlertDialog.Portal container={container}>
        <BaseAlertDialog.Backdrop
          data-slot="alert-dialog-backdrop"
          className={dialogClasses.backdrop}
        />
        <BaseAlertDialog.Viewport
          data-slot="alert-dialog-viewport"
          className={dialogClasses.viewport}
        >
          <BaseAlertDialog.Popup
            ref={ref}
            data-slot="alert-dialog-content"
            className={mergeClassName(cn(dialogClasses.popup, "max-w-md"), className)}
            {...props}
          />
        </BaseAlertDialog.Viewport>
      </BaseAlertDialog.Portal>
    );
  },
);

/** Props of AlertDialogHeader and AlertDialogFooter: a `div`'s props plus Base UI's `render` prop. */
export type AlertDialogPartProps = Omit<useRender.ComponentProps<"div">, "ref">;

function useAlertDialogPart(
  slot: string,
  classes: string,
  { render, className, ...props }: AlertDialogPartProps,
  ref: ForwardedRef<HTMLElement>,
) {
  const own: Record<string, unknown> = { "data-slot": slot, className: cn(classes, className) };
  return useRender({ defaultTagName: "div", render, ref, props: mergeProps<"div">(own, props) });
}

/** The title and description. */
export const AlertDialogHeader = forwardRef<HTMLElement, AlertDialogPartProps>(
  function AlertDialogHeader(props, ref) {
    return useAlertDialogPart("alert-dialog-header", dialogClasses.header, props, ref);
  },
);

/** The actions, stacked on small screens with the main action on top, in a row from `sm` up. */
export const AlertDialogFooter = forwardRef<HTMLElement, AlertDialogPartProps>(
  function AlertDialogFooter(props, ref) {
    return useAlertDialogPart("alert-dialog-footer", dialogClasses.footer, props, ref);
  },
);

export type AlertDialogTitleProps = BaseAlertDialog.Title.Props;

export const AlertDialogTitle = forwardRef<HTMLHeadingElement, AlertDialogTitleProps>(
  function AlertDialogTitle({ className, ...props }, ref) {
    return (
      <BaseAlertDialog.Title
        ref={ref}
        data-slot="alert-dialog-title"
        className={mergeClassName(dialogClasses.title, className)}
        {...props}
      />
    );
  },
);

export type AlertDialogDescriptionProps = BaseAlertDialog.Description.Props;

export const AlertDialogDescription = forwardRef<HTMLParagraphElement, AlertDialogDescriptionProps>(
  function AlertDialogDescription({ className, ...props }, ref) {
    return (
      <BaseAlertDialog.Description
        ref={ref}
        data-slot="alert-dialog-description"
        className={mergeClassName(dialogClasses.description, className)}
        {...props}
      />
    );
  },
);

export type AlertDialogCloseProps = BaseAlertDialog.Close.Props;

/** Closes the alert dialog. It has no classes of its own: render a Button through `render`. */
export const AlertDialogClose = forwardRef<HTMLButtonElement, AlertDialogCloseProps>(
  function AlertDialogClose({ className, ...props }, ref) {
    return (
      <BaseAlertDialog.Close
        ref={ref}
        data-slot="alert-dialog-close"
        className={mergeClassName("", className)}
        {...props}
      />
    );
  },
);
