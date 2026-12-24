"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  createContext,
  forwardRef,
  type ReactElement,
  type Ref,
  type RefAttributes,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMediaQuery } from "../../hooks/use-media-query.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import {
  BottomSheet,
  BottomSheetBody,
  BottomSheetClose,
  BottomSheetContent,
  type BottomSheetContentOwnProps,
  BottomSheetDescription,
  BottomSheetFooter,
  BottomSheetHeader,
  type BottomSheetProps,
  BottomSheetTitle,
  BottomSheetTrigger,
  type BottomSheetTriggerProps,
} from "./bottom-sheet.js";
import {
  type DialogCloseProps,
  DialogContent,
  type DialogContentOwnProps,
  type DialogContentProps,
  DialogDescription,
  type DialogDescriptionProps,
  DialogFooter,
  type DialogFooterProps,
  DialogHeader,
  type DialogHeaderProps,
  DialogTitle,
  type DialogTitleProps,
} from "./dialog.js";
import { DialogBody, type DialogBodyProps } from "./dialog-layout.js";

/** Which of the two it is: a window in the middle, or a sheet from the bottom. */
export type ResponsiveDialogMode = "dialog" | "sheet";

interface ModeValue {
  /** `null` while nobody knows the screen: on a server, and until the page is hydrated. */
  mode: ResponsiveDialogMode | null;
  /** Keeps the form it opened in until it has gone. */
  hold: (mode: ResponsiveDialogMode | null) => void;
}
const ModeContext = createContext<ModeValue>({ mode: null, hold: () => {} });

export interface UseResponsiveDialogReturn {
  mode: ResponsiveDialogMode;
}

/**
 * Which form the ResponsiveDialog around has, for the few things that differ inside it. It stays the
 * same while the dialog is open. On a server and outside of one it is `"dialog"`.
 */
export function useResponsiveDialog(): UseResponsiveDialogReturn {
  return { mode: useContext(ModeContext).mode ?? "dialog" };
}

export interface ResponsiveDialogOwnProps {
  /** The media query of the screens on which it is a dialog. Default `"(min-width: 40rem)"`. */
  breakpoint?: string | undefined;
}

/** The props of BottomSheet, of which those about heights do nothing in the dialog. */
export interface ResponsiveDialogProps<Payload = unknown>
  extends ResponsiveDialogOwnProps,
    BottomSheetProps<Payload> {}

/**
 * A Dialog on wide screens and a Bottom Sheet on phones, from one set of parts. The form is settled
 * when it opens and stays until it has closed, so what somebody has typed isn't lost when the phone
 * is turned. Pass `open` and `onOpenChange` to control it, or `defaultOpen`.
 */
export function ResponsiveDialog<Payload = unknown>({
  breakpoint = "(min-width: 40rem)",
  ...props
}: ResponsiveDialogProps<Payload>) {
  const wide = useMediaQuery(breakpoint);
  const known = useHydrated();
  const [held, hold] = useState<ResponsiveDialogMode | null>(null);
  const mode = held ?? (known ? (wide ? "dialog" : "sheet") : null);
  const value = useMemo(() => ({ mode, hold }), [mode]);
  return (
    <ModeContext.Provider value={value}>
      {/* The sheet's root does for both, as Base UI's two share their state. Another one would make
          the trigger anew, and it would lose the focus. */}
      <BottomSheet {...props} />
    </ModeContext.Provider>
  );
}

export type ResponsiveDialogTriggerProps<Payload = unknown> = BottomSheetTriggerProps<Payload>;

/** Opens it. It has no classes of its own: render a Button through `render`. */
export const ResponsiveDialogTrigger = forwardRef<HTMLButtonElement, ResponsiveDialogTriggerProps>(
  function ResponsiveDialogTrigger(props, ref) {
    return <BottomSheetTrigger ref={ref} data-slot="responsive-dialog-trigger" {...props} />;
  },
) as {
  <Payload = unknown>(
    props: ResponsiveDialogTriggerProps<Payload> & RefAttributes<HTMLButtonElement>,
  ): ReactElement;
  displayName?: string | undefined;
};

export type ResponsiveDialogCloseProps = DialogCloseProps;

/** Closes it. It has no classes of its own: render a Button through `render`. */
export const ResponsiveDialogClose = forwardRef<HTMLButtonElement, ResponsiveDialogCloseProps>(
  function ResponsiveDialogClose(props, ref) {
    return <BottomSheetClose ref={ref} data-slot="responsive-dialog-close" {...props} />;
  },
);

/** Is in the page as long as the window is, its way out included. */
function Hold({ mode }: { mode: ResponsiveDialogMode }) {
  const { hold } = useContext(ModeContext);
  useIsomorphicLayoutEffect(() => {
    hold(mode);
    return () => hold(null);
  }, [hold, mode]);
  return null;
}

export interface ResponsiveDialogContentOwnProps
  extends Pick<DialogContentOwnProps, "size" | "scroll" | "position" | "showCloseButton">,
    Pick<BottomSheetContentOwnProps, "showHandle" | "handleLabels"> {
  /** Accessible name of the dialog's close button and of the sheet's handle. Default `"Close"`. */
  closeLabel?: string | undefined;
  className?: string | undefined;
  style?: CSSProperties | undefined;
  render?: ReactElement | undefined;
}

/** The props of DialogContent. `size`, `scroll`, `position` and `showCloseButton` are the dialog's alone. */
export interface ResponsiveDialogContentProps
  extends Omit<DialogContentProps, keyof ResponsiveDialogContentOwnProps>,
    ResponsiveDialogContentOwnProps {}

/**
 * The window itself: DialogContent or BottomSheetContent. The dialog puts the focus in its first
 * field. The sheet takes it itself, since a field would bring up the phone's keyboard over what one
 * should read first. `initialFocus` is for both.
 */
export const ResponsiveDialogContent = forwardRef<HTMLDivElement, ResponsiveDialogContentProps>(
  function ResponsiveDialogContent(
    {
      size,
      scroll,
      position,
      showCloseButton,
      closeLabel = "Close",
      showHandle,
      handleLabels,
      children,
      ...props
    },
    ref,
  ) {
    const { mode } = useContext(ModeContext);
    const sheet = useRef<HTMLDivElement>(null);
    const sheetRef = useMergedRefs<HTMLDivElement>(sheet, ref as Ref<HTMLDivElement>);
    if (mode === null) return null;
    if (mode === "dialog") {
      return (
        <DialogContent
          ref={ref}
          data-mode="dialog"
          {...{ size, scroll, position, showCloseButton, closeLabel }}
          {...props}
        >
          <Hold mode="dialog" />
          {children}
        </DialogContent>
      );
    }
    return (
      <BottomSheetContent
        ref={sheetRef}
        data-mode="sheet"
        showHandle={showHandle}
        handleLabels={{ close: closeLabel, ...handleLabels }}
        initialFocus={sheet}
        {...props}
      >
        <Hold mode="sheet" />
        {children}
      </BottomSheetContent>
    );
  },
);

const useSheet = () => useResponsiveDialog().mode === "sheet";

export type ResponsiveDialogHeaderProps = DialogHeaderProps;

/** Title and description. */
export const ResponsiveDialogHeader = forwardRef<HTMLElement, ResponsiveDialogHeaderProps>(
  function ResponsiveDialogHeader({ divided, ...props }, ref) {
    return useSheet() ? (
      <BottomSheetHeader ref={ref} {...props} />
    ) : (
      <DialogHeader ref={ref} divided={divided} {...props} />
    );
  },
);

export type ResponsiveDialogBodyProps = DialogBodyProps;

/**
 * What stands between the header and the footer. In the sheet it scrolls, and has the padding there,
 * so put everything else into it. A form may stand around the body and the footer, with the class
 * `contents`.
 */
export const ResponsiveDialogBody = forwardRef<HTMLElement, ResponsiveDialogBodyProps>(
  function ResponsiveDialogBody(props, ref) {
    return useSheet() ? (
      <BottomSheetBody ref={ref} {...props} />
    ) : (
      <DialogBody ref={ref} {...props} />
    );
  },
);

export type ResponsiveDialogFooterProps = DialogFooterProps;

/** Actions: a row at the end of the dialog, stacked across the sheet with the main action on top. */
export const ResponsiveDialogFooter = forwardRef<HTMLElement, ResponsiveDialogFooterProps>(
  function ResponsiveDialogFooter({ divided, className, ...props }, ref) {
    return useSheet() ? (
      <BottomSheetFooter
        ref={ref}
        // Large enough for a thumb.
        className={cn("[&>:is(a,button)]:min-h-11", className)}
        {...props}
      />
    ) : (
      <DialogFooter ref={ref} divided={divided} className={className} {...props} />
    );
  },
);

export type ResponsiveDialogTitleProps = DialogTitleProps;

/** The heading and the accessible name. */
export const ResponsiveDialogTitle = forwardRef<HTMLHeadingElement, ResponsiveDialogTitleProps>(
  function ResponsiveDialogTitle(props, ref) {
    return useSheet() ? (
      <BottomSheetTitle ref={ref} {...props} />
    ) : (
      <DialogTitle ref={ref} {...props} />
    );
  },
);

export type ResponsiveDialogDescriptionProps = DialogDescriptionProps;

/** What a screen reader reads after the name. A paragraph: for a list or several paragraphs, pass `render={<div />}`. */
export const ResponsiveDialogDescription = forwardRef<
  HTMLParagraphElement,
  ResponsiveDialogDescriptionProps
>(function ResponsiveDialogDescription(props, ref) {
  return useSheet() ? (
    <BottomSheetDescription ref={ref} {...props} />
  ) : (
    <DialogDescription ref={ref} {...props} />
  );
});
