"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { XIcon } from "lucide-react";
import { type ForwardedRef, forwardRef } from "react";
import { buttonVariants } from "./button.js";

type ClassName<State> = string | ((state: State) => string | undefined) | undefined;

/** Our classes first, then the caller's, whether they passed a string or Base UI's state function. */
function mergeClassName<State>(base: string, className: ClassName<State>) {
  return (state: State) => cn(base, typeof className === "function" ? className(state) : className);
}

/** Holds the open state. Pass `open` and `onOpenChange` to control it, or `defaultOpen`. */
export const Dialog = BaseDialog.Root;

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

export interface DialogContentProps extends BaseDialog.Popup.Props {
  /** Shows an icon button labelled "Close" in the top-right corner. Default `true`. */
  showCloseButton?: boolean;
}

/** The dialog itself, with its backdrop, centred in a scrollable viewport. */
export const DialogContent = forwardRef<HTMLDivElement, DialogContentProps>(function DialogContent(
  { className, children, showCloseButton = true, ...props },
  ref,
) {
  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop
        data-slot="dialog-overlay"
        className={cn(
          "fixed inset-0 z-50 bg-foreground/22 dark:bg-black/60",
          "transition-opacity duration-150 ease-out motion-reduce:transition-none",
          "data-ending-style:opacity-0 data-starting-style:opacity-0",
          // iOS Safari: keep the backdrop covering the page while the toolbar resizes.
          "supports-[-webkit-touch-callout:none]:absolute",
        )}
      />
      <BaseDialog.Viewport
        data-slot="dialog-viewport"
        className="fixed inset-0 z-50 grid place-items-center overflow-y-auto overscroll-contain p-4 sm:p-6"
      >
        <BaseDialog.Popup
          ref={ref}
          data-slot="dialog-content"
          className={mergeClassName(
            cn(
              "relative flex w-full max-w-lg flex-col gap-5 rounded-xl bg-popover p-6 text-popover-foreground outline-hidden",
              "shadow-[0_12px_32px_color-mix(in_oklch,var(--foreground)_20%,transparent)] dark:shadow-[0_12px_32px_oklch(0_0_0/0.5)]",
              "transition-[opacity,scale] duration-150 ease-out motion-reduce:transition-none",
              "data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
            ),
            className,
          )}
          {...props}
        >
          {children}
          {showCloseButton && (
            <BaseDialog.Close
              data-slot="dialog-close"
              aria-label="Close"
              className={cn(
                buttonVariants({ variant: "ghost", size: "icon" }),
                "absolute top-4 right-4 size-8 text-muted-foreground hover:text-foreground",
              )}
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
    return useDialogPart("dialog-header", "flex flex-col gap-1.5 pr-10", props, ref);
  },
);

/** Actions, stacked on small screens with the main action on top, in a row from `sm` up. */
export const DialogFooter = forwardRef<HTMLElement, DialogPartProps>(
  function DialogFooter(props, ref) {
    return useDialogPart(
      "dialog-footer",
      "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
      props,
      ref,
    );
  },
);

export const DialogTitle = forwardRef<HTMLHeadingElement, BaseDialog.Title.Props>(
  function DialogTitle({ className, ...props }, ref) {
    return (
      <BaseDialog.Title
        ref={ref}
        data-slot="dialog-title"
        className={mergeClassName("font-semibold text-lg leading-snug tracking-tight", className)}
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
        className={mergeClassName("text-muted-foreground text-sm", className)}
        {...props}
      />
    );
  },
);
