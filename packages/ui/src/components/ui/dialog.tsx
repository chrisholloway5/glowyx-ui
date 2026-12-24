"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { cn } from "cn";
import { XIcon } from "lucide-react";
import {
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useCallback,
  useContext,
  useMemo,
  useRef,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useThemeScope } from "../../hooks/use-theme-scope.js";
import { keepAboveKeyboard } from "../../lib/above-keyboard.js";
import { dialogClasses } from "../../lib/dialog-frame.js";
import { keepOpenOnToastPress } from "../../lib/keep-open-on-toast-press.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { overlayFrameClasses as frame } from "../../lib/overlay-frame.js";
import { WindowLayoutContext } from "../../lib/window-layout.js";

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

export interface DialogContentOwnProps {
  /**
   * How wide it may get: 24, 32, 48 or 64rem, or `"full"` for the whole window. A narrower screen
   * takes it all but its margin. Default `"md"`.
   */
  size?: "sm" | "md" | "lg" | "xl" | "full" | undefined;
  /**
   * What scrolls when it is higher than the screen: all of it over the page (`"page"`), or only the
   * DialogBody between a head and a foot that stay in view (`"body"`). Default `"page"`.
   */
  scroll?: "page" | "body" | undefined;
  /**
   * `"top"` holds its upper edge still while its content grows and shrinks, as for a search. Default
   * `"center"`.
   */
  position?: "center" | "top" | undefined;
  /** Shows an icon button, named by `closeLabel`, in the top-right corner (top-left in right-to-left text). Default `true`. */
  showCloseButton?: boolean | undefined;
  /** Accessible name of the close button. Default `"Close"`. */
  closeLabel?: string | undefined;
}

export interface DialogContentProps
  extends BaseDialog.Popup.Props,
    Pick<BaseDialog.Portal.Props, "container">,
    DialogContentOwnProps {}

const sizeClasses = {
  sm: "max-w-(--glowyx-width-dialog-sm,--theme(--container-sm))",
  md: "max-w-(--glowyx-dialog-width,var(--glowyx-width-dialog,--theme(--container-lg)))",
  lg: "max-w-(--glowyx-width-dialog-lg,--theme(--container-3xl))",
  xl: "max-w-5xl",
  // Its foot goes to the bottom, also when there is little between the two.
  full: "max-w-none self-stretch max-sm:rounded-none max-sm:forced-colors:border-0 [&>[data-slot=dialog-footer]]:mt-auto",
};

/** The dialog itself, with its backdrop, centred in a scrollable viewport. */
export const DialogContent = forwardRef<HTMLDivElement, DialogContentProps>(function DialogContent(
  {
    className,
    children,
    size = "md",
    scroll = "page",
    position = "center",
    showCloseButton = true,
    closeLabel = "Close",
    container,
    ...props
  },
  ref,
) {
  const framed = scroll === "body";
  const layout = useMemo(
    () => ({ framed, closeButton: showCloseButton }),
    [framed, showCloseButton],
  );
  const stop = useRef<(() => void) | undefined>(undefined);
  const viewport = useCallback(
    (box: HTMLDivElement | null) => {
      stop.current?.();
      stop.current = framed && box ? keepAboveKeyboard(box) : undefined;
    },
    [framed],
  );
  return (
    <BaseDialog.Portal container={container} className={useThemeScope()}>
      {/* forceRender: inside another dialog or drawer, Base UI would leave the backdrop out. */}
      <BaseDialog.Backdrop
        forceRender
        data-slot="dialog-backdrop"
        className={dialogClasses.backdrop}
      />
      <BaseDialog.Viewport
        ref={viewport}
        data-slot="dialog-viewport"
        className={cn(
          dialogClasses.viewport,
          framed &&
            "top-[var(--glowyx-keyboard-above,0px)] bottom-[var(--glowyx-keyboard-below,0px)]",
          framed && frame.room,
          position === "top" && "items-start sm:pt-[12dvh]",
          size === "full" && "max-sm:p-0 sm:pt-6",
        )}
      >
        <BaseDialog.Popup
          ref={ref}
          data-slot="dialog-content"
          data-size={size}
          className={mergeClassName(
            cn(
              dialogClasses.popup,
              sizeClasses[size],
              framed && "gap-0 p-0 [--glowyx-overlay-pad:var(--glowyx-dialog-pad)]",
              framed && frame.window,
            ),
            className,
          )}
          {...props}
        >
          <WindowLayoutContext.Provider value={layout}>{children}</WindowLayoutContext.Provider>
          {showCloseButton && (
            <BaseDialog.Close
              data-slot="dialog-close"
              aria-label={closeLabel}
              className={cn(dialogClasses.close, framed && "max-sm:end-2 max-sm:top-3")}
            >
              <XIcon aria-hidden="true" />
            </BaseDialog.Close>
          )}
        </BaseDialog.Popup>
      </BaseDialog.Viewport>
    </BaseDialog.Portal>
  );
});

interface DividedProps {
  /**
   * In a dialog with `scroll="body"`: keeps the line towards the body there always, not only while
   * content is out of sight that way. Default `false`.
   */
  divided?: boolean | undefined;
}

export interface DialogHeaderProps extends PartProps<"div">, DividedProps {}

/** Title and description, kept clear of the close button. */
export const DialogHeader = forwardRef<HTMLElement, DialogHeaderProps>(function DialogHeader(
  { divided = false, ...props },
  ref,
) {
  const { framed } = useContext(WindowLayoutContext);
  const classes = cn(
    dialogClasses.header,
    framed ? cn(frame.head, "pe-16 max-sm:pe-14", divided && frame.headDivided) : "pe-10",
  );
  return usePart("div", "dialog-header", classes, props, ref);
});

export interface DialogFooterProps extends PartProps<"div">, DividedProps {}

/** Actions, stacked on small screens with the main action on top, in a row from `sm` up. */
export const DialogFooter = forwardRef<HTMLElement, DialogFooterProps>(function DialogFooter(
  { divided = false, ...props },
  ref,
) {
  const { framed } = useContext(WindowLayoutContext);
  const classes = cn(
    dialogClasses.footer,
    framed && frame.foot,
    framed && divided && frame.footDivided,
  );
  return usePart("div", "dialog-footer", classes, props, ref);
});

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
