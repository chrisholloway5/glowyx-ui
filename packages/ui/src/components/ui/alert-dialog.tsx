"use client";

import { AlertDialog as BaseAlertDialog } from "@base-ui/react/alert-dialog";
import { cn } from "cn";
import { forwardRef, type ReactElement, type RefAttributes } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useThemeScope } from "../../hooks/use-theme-scope.js";
import { dialogClasses } from "../../lib/dialog-frame.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

/**
 * Holds the open state. Pass `open` and `onOpenChange` to control it, or `defaultOpen`. With several
 * triggers, give each a `payload` and pass a function as `children`: it gets the payload of the one
 * that opened it.
 *
 * A payload has to be the same on every render: pass an item of your data, a string or an id. An
 * object written inside the function is new each time, and React stops with an error. Opened through
 * `open`, the alert dialog still has the last trigger's payload: a trigger without a payload clears it.
 */
export const AlertDialog = BaseAlertDialog.Root;

export type AlertDialogProps<Payload = unknown> = BaseAlertDialog.Root.Props<Payload>;

export type AlertDialogTriggerProps<Payload = unknown> = BaseAlertDialog.Trigger.Props<Payload>;

/** Opens the alert dialog. It has no classes of its own: render a Button through `render`. */
export const AlertDialogTrigger = forwardRef<HTMLButtonElement, AlertDialogTriggerProps>(
  function AlertDialogTrigger(props, ref) {
    return <BaseAlertDialog.Trigger ref={ref} data-slot="alert-dialog-trigger" {...props} />;
  },
) as {
  <Payload = unknown>(
    props: AlertDialogTriggerProps<Payload> & RefAttributes<HTMLButtonElement>,
  ): ReactElement;
  displayName?: string | undefined;
};

export interface AlertDialogContentProps
  extends BaseAlertDialog.Popup.Props,
    Pick<BaseAlertDialog.Portal.Props, "container"> {
  /** How wide it may get: 22 or 28rem. Default `"md"`. */
  size?: "sm" | "md" | undefined;
}

const sizeClasses = {
  sm: "max-w-(--glowyx-alert-dialog-width,22rem)",
  md: "max-w-(--glowyx-alert-dialog-width,--theme(--container-md))",
};

/** The alert dialog itself, with its backdrop, centred in a scrollable viewport. It has no close button. */
export const AlertDialogContent = forwardRef<HTMLDivElement, AlertDialogContentProps>(
  function AlertDialogContent({ className, container, size = "md", ...props }, ref) {
    return (
      <BaseAlertDialog.Portal container={container} className={useThemeScope()}>
        {/* forceRender: inside another dialog or drawer, Base UI would leave the backdrop out. */}
        <BaseAlertDialog.Backdrop
          forceRender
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
            data-size={size}
            className={mergeClassName(cn(dialogClasses.popup, sizeClasses[size]), className)}
            {...props}
          />
        </BaseAlertDialog.Viewport>
      </BaseAlertDialog.Portal>
    );
  },
);

export type AlertDialogHeaderProps = PartProps<"div">;

/** The title and description. */
export const AlertDialogHeader = forwardRef<HTMLElement, AlertDialogHeaderProps>(
  function AlertDialogHeader(props, ref) {
    return usePart("div", "alert-dialog-header", dialogClasses.header, props, ref);
  },
);

export type AlertDialogFooterProps = PartProps<"div">;

/** The actions, stacked on small screens with the main action on top, in a row from `sm` up. */
export const AlertDialogFooter = forwardRef<HTMLElement, AlertDialogFooterProps>(
  function AlertDialogFooter(props, ref) {
    return usePart("div", "alert-dialog-footer", dialogClasses.footer, props, ref);
  },
);

export type AlertDialogTitleProps = BaseAlertDialog.Title.Props;

/** The alert dialog's heading and its accessible name. */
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

/** What a screen reader reads after the alert dialog's name. A paragraph: for a list or several paragraphs, pass `render={<div />}`. */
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
  function AlertDialogClose(props, ref) {
    return <BaseAlertDialog.Close ref={ref} data-slot="alert-dialog-close" {...props} />;
  },
);
