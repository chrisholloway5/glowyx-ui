"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  createContext,
  forwardRef,
  type MutableRefObject,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefAttributes,
  useContext,
  useEffect,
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
} from "./bottom-sheet.js";
import {
  Popover,
  PopoverClose,
  type PopoverCloseProps,
  PopoverContent,
  type PopoverContentOwnProps,
  type PopoverContentProps,
  PopoverDescription,
  type PopoverDescriptionProps,
  type PopoverProps,
  PopoverTitle,
  type PopoverTitleProps,
  PopoverTrigger,
  type PopoverTriggerProps,
} from "./popover.js";
import {
  PopoverArrow,
  PopoverBody,
  type PopoverBodyProps,
  PopoverFooter,
  type PopoverFooterProps,
  PopoverHeader,
  type PopoverHeaderProps,
} from "./popover-layout.js";

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

/** Which of the two it is: a panel beside its trigger, or a sheet from the bottom. */
export type ResponsivePopoverMode = "popover" | "sheet";

interface ModeValue {
  /** `null` while nobody knows the screen: on a server, and until the page is hydrated. */
  mode: ResponsivePopoverMode | null;
  /** Keeps the form it opened in until it has gone. */
  hold: (mode: ResponsivePopoverMode | null) => void;
  /** The trigger that opened it last, or the only one. */
  trigger: MutableRefObject<Element | null>;
}
const ModeContext = createContext<ModeValue>({
  mode: null,
  hold: () => {},
  trigger: { current: null },
});

export interface UseResponsivePopoverReturn {
  mode: ResponsivePopoverMode;
}

/**
 * Which form the ResponsivePopover around has, for the few things that differ inside it. It stays the
 * same while the popover is open. On a server and outside of one it is `"popover"`.
 */
export function useResponsivePopover(): UseResponsivePopoverReturn {
  return { mode: useContext(ModeContext).mode ?? "popover" };
}

const useSheet = () => useResponsivePopover().mode === "sheet";

type DetailsOf<Props extends { onOpenChange?: unknown }> =
  NonNullable<Props["onOpenChange"]> extends (open: boolean, details: infer Details) => void
    ? Details
    : never;

/** Why it opened or closed: `reason`, `event`, and `cancel()` to keep it as it is. */
export type ResponsivePopoverChangeDetails = DetailsOf<PopoverProps> | DetailsOf<BottomSheetProps>;

export interface ResponsivePopoverProps<Payload = unknown> {
  /** Whether it is open. Use with `onOpenChange` to control it. */
  open?: boolean | undefined;
  /** Whether it starts open, when you don't control it. Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Called when it opens or closes, in either form. */
  onOpenChange?: ((open: boolean, details: ResponsivePopoverChangeDetails) => void) | undefined;
  /** Called once it has opened or closed, after the movement. */
  onOpenChangeComplete?: ((open: boolean) => void) | undefined;
  /** The media query of the screens on which it is a popover. Default `"(min-width: 40rem)"`. */
  breakpoint?: string | undefined;
  /** The heights at which the sheet rests, as on BottomSheet. Default: that of its content. */
  snapPoints?: BottomSheetProps["snapPoints"] | undefined;
  /** The parts. With several triggers, a function that gets the `payload` of the one that opened it. */
  children?: (ReactNode | ((state: { payload: Payload | undefined }) => ReactNode)) | undefined;
}

/**
 * A Popover on wide screens and a Bottom Sheet on phones, from one set of parts. The form is settled
 * when it opens and stays until it has closed, so half a choice isn't lost when the phone is turned.
 * Pass `open` and `onOpenChange` to control it, or `defaultOpen`.
 */
export function ResponsivePopover<Payload = unknown>({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onOpenChangeComplete,
  breakpoint = "(min-width: 40rem)",
  snapPoints,
  children,
}: ResponsivePopoverProps<Payload>) {
  const wide = useMediaQuery(breakpoint);
  const known = useHydrated();
  const [held, hold] = useState<ResponsivePopoverMode | null>(null);
  const mode = held ?? (known ? (wide ? "popover" : "sheet") : null);
  const trigger = useRef<Element | null>(null);
  const value = useMemo(() => ({ mode, hold, trigger }), [mode]);

  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;

  /** One press asks both of them to open. The one that isn't meant says no. */
  function change(
    form: ResponsivePopoverMode,
    next: boolean,
    details: ResponsivePopoverChangeDetails,
  ) {
    if (mode !== form) {
      details.cancel();
      return;
    }
    onOpenChange?.(next, details);
    if (details.isCanceled) return;
    if (next && details.trigger) trigger.current = details.trigger;
    setOwnOpen(next);
  }

  return (
    <ModeContext.Provider value={value}>
      {/* Both are always there: a root that comes and goes would make the trigger anew, and the focus
          would be lost. */}
      <BottomSheet<Payload>
        snapPoints={snapPoints}
        open={open && mode === "sheet"}
        onOpenChange={(next, details) => change("sheet", next, details)}
        onOpenChangeComplete={onOpenChangeComplete}
      >
        {(sheet) => (
          <Popover<Payload>
            open={open && mode === "popover"}
            onOpenChange={(next, details) => change("popover", next, details)}
            onOpenChangeComplete={onOpenChangeComplete}
          >
            {(popover) =>
              typeof children === "function"
                ? children(mode === "sheet" ? sheet : popover)
                : children
            }
          </Popover>
        )}
      </BottomSheet>
    </ModeContext.Provider>
  );
}

export type ResponsivePopoverTriggerProps<Payload = unknown> = Omit<
  PopoverTriggerProps<Payload>,
  "handle"
>;

/** What the sheet's trigger says of itself, which is wrong while it is a popover. */
const stateOf = ["aria-expanded", "aria-controls", "data-popup-open"] as const;

/** Opens it. It has no classes of its own: render a Button through `render`. */
export const ResponsivePopoverTrigger = forwardRef<
  HTMLButtonElement,
  ResponsivePopoverTriggerProps
>(function ResponsivePopoverTrigger(
  { payload, id, disabled, nativeButton, openOnHover, delay, closeDelay, ...props },
  ref,
) {
  const { trigger } = useContext(ModeContext);
  const sheet = useSheet();
  const own = useRef<HTMLButtonElement>(null);
  const setOwn = useMergedRefs<HTMLButtonElement>(own, ref);
  useEffect(() => {
    // For one that begins open, or that its owner opens: no press says whose it is.
    const element = own.current;
    trigger.current ??= element;
    return () => {
      if (trigger.current === element) trigger.current = null;
    };
  }, [trigger]);
  const shared = { payload, id, disabled, nativeButton };
  return (
    <BottomSheetTrigger
      {...shared}
      ref={setOwn}
      render={(sheetProps) => {
        const rest: Record<string, unknown> = {
          ...sheetProps,
          "data-slot": "responsive-popover-trigger",
        };
        if (!sheet) for (const name of stateOf) delete rest[name];
        // Merged, or a handler of the caller's would take the place of the one that opens the sheet.
        const all = mergeProps<"button">(rest, props as ComponentPropsWithoutRef<"button">);
        return <PopoverTrigger {...shared} {...{ openOnHover, delay, closeDelay }} {...all} />;
      }}
    />
  );
}) as {
  <Payload = unknown>(
    props: ResponsivePopoverTriggerProps<Payload> & RefAttributes<HTMLButtonElement>,
  ): ReactElement;
  displayName?: string | undefined;
};

export type ResponsivePopoverCloseProps = PopoverCloseProps;

/** Closes it. It has no classes of its own: render a Button through `render`. */
export const ResponsivePopoverClose = forwardRef<HTMLButtonElement, ResponsivePopoverCloseProps>(
  function ResponsivePopoverClose(props, ref) {
    const Close = useSheet() ? BottomSheetClose : PopoverClose;
    return <Close ref={ref} data-slot="responsive-popover-close" {...props} />;
  },
);

/** Names the window after its trigger, until it has a title. */
interface Naming {
  /** Says that there is a title, and gives back what says that it has gone. */
  addTitle: () => () => void;
  /** Known before any effect asks. */
  hasTitle: () => boolean;
  /** The id of what names it in place of a title. */
  setName: (id: string | undefined) => void;
}
const NamingContext = createContext<Naming>({
  addTitle: () => () => {},
  hasTitle: () => true,
  setName: () => {},
});

function warnOfNoName(): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  console.warn(
    "Glowyx UI: a ResponsivePopoverContent has no ResponsivePopoverTitle and no aria-label, so it is named after its trigger. As a sheet it covers the trigger, and nobody sees what it is about.",
  );
}

/** Is in the page as long as the window is, its way out included. */
function Inside({ mode, named }: { mode: ResponsivePopoverMode; named: boolean }) {
  const { hold, trigger } = useContext(ModeContext);
  const { hasTitle, setName } = useContext(NamingContext);
  useIsomorphicLayoutEffect(() => {
    hold(mode);
    return () => hold(null);
  }, [hold, mode]);
  useEffect(() => {
    if (named || hasTitle()) return;
    setName(trigger.current?.id);
    warnOfNoName();
  }, [named, hasTitle, setName, trigger]);
  return null;
}

export interface ResponsivePopoverContentOwnProps
  extends Pick<BottomSheetContentOwnProps, "showHandle" | "handleLabels"> {
  /** The popover's width: 16, 18 or 24rem, as its content, or as its trigger. Default `"md"`. */
  size?: PopoverContentOwnProps["size"] | undefined;
  /** Points at the trigger with a small arrow, in the popover only. Default `false`. */
  arrow?: boolean | undefined;
  /** Accessible name of the sheet's handle, which closes it. Default `"Close"`. */
  closeLabel?: string | undefined;
  className?: string | undefined;
  style?: CSSProperties | undefined;
  render?: ReactElement | undefined;
}

/** The props of PopoverContent. Those about its place and its width do nothing in the sheet. */
export interface ResponsivePopoverContentProps
  extends Omit<PopoverContentProps, keyof ResponsivePopoverContentOwnProps | "padding">,
    ResponsivePopoverContentOwnProps {}

/**
 * The window itself: PopoverContent or BottomSheetContent, told apart by `data-mode`. The popover puts
 * the focus on its first control. The sheet takes it itself, since a field would bring up the phone's
 * keyboard. `initialFocus` is for both.
 */
export const ResponsivePopoverContent = forwardRef<HTMLDivElement, ResponsivePopoverContentProps>(
  function ResponsivePopoverContent(
    {
      size,
      arrow = false,
      side,
      sideOffset,
      align,
      alignOffset,
      collisionPadding,
      collisionAvoidance,
      anchor,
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
    /** How many there are, as one may take another's place. */
    const titles = useRef(0);
    const [name, setName] = useState<string>();
    const naming = useMemo<Naming>(
      () => ({
        addTitle() {
          titles.current += 1;
          setName(undefined);
          return () => {
            titles.current -= 1;
          };
        },
        hasTitle: () => titles.current > 0,
        setName,
      }),
      [],
    );
    if (mode === null) return null;
    const named = Boolean(props["aria-label"] || props["aria-labelledby"]);
    // Only when it is needed: an empty one would take the title's place.
    const shared = { "data-mode": mode, ...(name && !named && { "aria-labelledby": name }) };
    const inside = (
      <NamingContext.Provider value={naming}>
        {children}
        <Inside mode={mode} named={named} />
      </NamingContext.Provider>
    );
    if (mode === "popover") {
      return (
        <PopoverContent
          ref={ref}
          {...shared}
          {...{ size, side, sideOffset, align, alignOffset }}
          {...{ collisionPadding, collisionAvoidance, anchor }}
          {...props}
        >
          {arrow && <PopoverArrow />}
          {inside}
        </PopoverContent>
      );
    }
    return (
      <BottomSheetContent
        ref={sheetRef}
        {...shared}
        showHandle={showHandle}
        handleLabels={{ close: closeLabel, ...handleLabels }}
        initialFocus={sheet}
        {...props}
      >
        {inside}
      </BottomSheetContent>
    );
  },
);

export type ResponsivePopoverHeaderProps = PopoverHeaderProps;

/** Title and description. `showCloseButton` is the popover's: the sheet has its handle. */
export const ResponsivePopoverHeader = forwardRef<HTMLElement, ResponsivePopoverHeaderProps>(
  function ResponsivePopoverHeader({ showCloseButton, closeLabel, ...props }, ref) {
    return useSheet() ? (
      <BottomSheetHeader ref={ref} {...props} />
    ) : (
      <PopoverHeader ref={ref} {...{ showCloseButton, closeLabel }} {...props} />
    );
  },
);

export type ResponsivePopoverTitleProps = PopoverTitleProps;

/** The heading and the accessible name. */
export const ResponsivePopoverTitle = forwardRef<HTMLHeadingElement, ResponsivePopoverTitleProps>(
  function ResponsivePopoverTitle(props, ref) {
    const { addTitle } = useContext(NamingContext);
    useIsomorphicLayoutEffect(addTitle, [addTitle]);
    return useSheet() ? (
      <BottomSheetTitle ref={ref} {...props} />
    ) : (
      <PopoverTitle ref={ref} {...props} />
    );
  },
);

export type ResponsivePopoverDescriptionProps = PopoverDescriptionProps;

/** What a screen reader reads after the name. A paragraph: for a list or several paragraphs, pass `render={<div />}`. */
export const ResponsivePopoverDescription = forwardRef<
  HTMLParagraphElement,
  ResponsivePopoverDescriptionProps
>(function ResponsivePopoverDescription(props, ref) {
  return useSheet() ? (
    <BottomSheetDescription ref={ref} {...props} />
  ) : (
    <PopoverDescription ref={ref} {...props} />
  );
});

export type ResponsivePopoverBodyProps = PopoverBodyProps;

/**
 * What stands between the header and the footer, and scrolls when there is too much of it. In the
 * sheet it has the padding, so put everything else into it. A form may stand around the body and the
 * footer, with the class `contents`.
 */
export const ResponsivePopoverBody = forwardRef<HTMLDivElement, ResponsivePopoverBodyProps>(
  function ResponsivePopoverBody(props, ref) {
    return useSheet() ? (
      <BottomSheetBody ref={ref as Ref<HTMLElement>} {...props} />
    ) : (
      <PopoverBody ref={ref} {...props} />
    );
  },
);

export interface ResponsivePopoverFooterOwnProps {
  /** Leaves it out of the popover, for a Done button that only a sheet needs. Default `false`. */
  sheetOnly?: boolean | undefined;
}

export type ResponsivePopoverFooterProps = ResponsivePopoverFooterOwnProps & PopoverFooterProps;

/** Buttons: a row at the end of the popover, stacked across the sheet with the main one on top. */
export const ResponsivePopoverFooter = forwardRef<HTMLElement, ResponsivePopoverFooterProps>(
  function ResponsivePopoverFooter({ sheetOnly = false, className, ...props }, ref) {
    if (useSheet()) {
      return (
        <BottomSheetFooter
          ref={ref}
          // Large enough for a thumb, also those that are small in the popover.
          className={cn("[&>:is(a,button)]:min-h-11 [&>:is(a,button)]:text-sm", className)}
          {...props}
        />
      );
    }
    return sheetOnly ? null : <PopoverFooter ref={ref} className={className} {...props} />;
  },
);
