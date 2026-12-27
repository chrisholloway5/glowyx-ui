"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { cn } from "cn";
import { XIcon } from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type MutableRefObject,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useThemeScope } from "../../hooks/use-theme-scope.js";
import { cardClasses } from "../../lib/card-classes.js";
import { dialogClasses } from "../../lib/dialog-frame.js";
import { safeSeconds } from "../../lib/effect-numbers.js";
import { createFlight } from "../../lib/expanding-card-flight.js";
import { hasFocusGoneOn } from "../../lib/focus-after-menu.js";
import { keepOpenOnToastPress } from "../../lib/keep-open-on-toast-press.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";

export interface ExpandingCardOwnProps {
  /** Whether the large view is open, when you hold that yourself. */
  open?: boolean | undefined;
  /** Whether it is open at first. It then stands there without a flight. Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Runs when it opens or closes, with the reason and a way to stop it. */
  onOpenChange?: ((open: boolean, details: BaseDialog.Root.ChangeEventDetails) => void) | undefined;
  /**
   * How wide the view may get: 32 or 48rem, or the whole window (`"full"`). On a phone each of them
   * fills the screen. Default `"md"`.
   */
  size?: "md" | "lg" | "full" | undefined;
  /** How long the way from the card to the view takes, in seconds. Default `0.4`. */
  duration?: number | undefined;
}

export interface ExpandingCardProps extends ExpandingCardOwnProps {
  /** An `ExpandingCardPreview` and an `ExpandingCardContent`. */
  children?: ReactNode | undefined;
}

interface Store {
  open: boolean;
  size: "md" | "lg" | "full";
  duration: number;
  card: MutableRefObject<HTMLElement | null>;
  trigger: MutableRefObject<HTMLElement | null>;
  /** Whether this is still the view the page began with, which stands there without a flight. */
  isFirstView: (open: boolean) => boolean;
}

const ExpandingCardContext = createContext<Store | null>(null);

function useStore(): Store {
  const store = useContext(ExpandingCardContext);
  if (!store) throw new Error("Glowyx UI: the parts of ExpandingCard have to stand inside one.");
  return store;
}

/**
 * A card that grows into a large view of itself, and back. The view is a modal dialog. It draws no
 * element of its own.
 */
export function ExpandingCard({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  size = "md",
  duration = 0.4,
  children,
}: ExpandingCardProps) {
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const card = useRef<HTMLElement | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const untouched = useRef(open);
  const isFirstView = useCallback((now: boolean) => {
    untouched.current &&= now;
    return untouched.current;
  }, []);
  const store = useMemo<Store>(
    () => ({ open, size, duration: safeSeconds(duration), card, trigger, isFirstView }),
    [open, size, duration, isFirstView],
  );

  const change = (next: boolean, details: BaseDialog.Root.ChangeEventDetails) => {
    // The second press of a double click lands beside the view that the first one opened.
    const again = (details.event as MouseEvent).detail > 1;
    if (!next && details.reason === "outside-press" && again) {
      details.cancel();
      return;
    }
    onOpenChange?.(next, details);
    if (!details.isCanceled) setOwn(next);
  };

  return (
    <ExpandingCardContext.Provider value={store}>
      <BaseDialog.Root open={open} onOpenChange={keepOpenOnToastPress(change)}>
        {children}
      </BaseDialog.Root>
    </ExpandingCardContext.Provider>
  );
}

export type ExpandingCardPreviewProps = PartProps<"div">;

/** The card in the page. It takes the parts of a Card, and keeps its room while the view is open. */
export const ExpandingCardPreview = forwardRef<HTMLElement, ExpandingCardPreviewProps>(
  function ExpandingCardPreview(props, ref) {
    const { card } = useStore();
    return usePart(
      "div",
      "expanding-card-preview",
      cn(
        cardClasses,
        "relative isolate overflow-clip transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none",
        "not-has-[[data-slot=expanding-card-trigger][data-disabled]]:hover:border-input",
        "not-has-[[data-slot=expanding-card-trigger][data-disabled]]:hover:shadow-md",
        // Not visibility: the focus has to come back to the button in it.
        "data-away:opacity-0",
        "outline-ring has-[[data-slot=expanding-card-trigger]:focus-visible]:outline-(length:--glowyx-ring-width,3px) has-[[data-slot=expanding-card-trigger]:focus-visible]:outline-offset-2",
        // Other links and buttons lie above the surface that opens the view.
        "[:where(&)_:where(:is(a,button,input,select,textarea,summary,label):not([data-slot=expanding-card-trigger]))]:relative",
        "[:where(&)_:where(:is(a,button,input,select,textarea,summary,label):not([data-slot=expanding-card-trigger]))]:z-2",
      ),
      props,
      useMergedRefs<HTMLElement>(ref, card),
    );
  },
);

export type ExpandingCardTriggerProps = BaseDialog.Trigger.Props;

/**
 * The button that opens the view, round the title of the card and inside its heading. A press anywhere
 * on the card is one on it.
 */
export const ExpandingCardTrigger = forwardRef<HTMLButtonElement, ExpandingCardTriggerProps>(
  function ExpandingCardTrigger({ className, ...props }, ref) {
    const { trigger } = useStore();
    return (
      <BaseDialog.Trigger
        ref={useMergedRefs<HTMLElement>(ref as ForwardedRef<HTMLElement>, trigger)}
        data-slot="expanding-card-trigger"
        className={mergeClassName(
          cn(
            "cursor-(--glowyx-cursor-action,pointer) appearance-none border-0 bg-transparent p-0 text-start text-inherit [font:inherit] wrap-break-word data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed)",
            "after:absolute after:inset-0 after:z-1 after:content-['']",
            // The card draws the focus.
            "focus-visible:underline focus-visible:outline-0",
          ),
          className,
        )}
        {...props}
      />
    );
  },
);

/** Flies in when the view comes, and home when it goes. */
function useFlight(surface: { readonly current: HTMLElement | null }): void {
  const { open, duration, card, isFirstView } = useStore();
  const reduced = useReducedMotion();
  const [flight] = useState(createFlight);
  const options = useRef({ duration, reduced });
  useIsomorphicLayoutEffect(() => {
    options.current = { duration, reduced };
  });

  useIsomorphicLayoutEffect(() => {
    const popup = surface.current?.parentElement;
    if (!popup || isFirstView(open)) return;
    flight.go(open ? "in" : "out", { popup, card: card.current, ...options.current });
    // What flies is fixed to the window. Somebody who scrolls the view wants to read.
    const room = popup.parentElement;
    room?.addEventListener("scroll", flight.land);
    return () => room?.removeEventListener("scroll", flight.land);
  }, [open, isFirstView]);

  useIsomorphicLayoutEffect(() => flight.stop, [flight]);
}

function Surface() {
  const ref = useRef<HTMLSpanElement>(null);
  useFlight(ref);
  return (
    <span
      ref={ref}
      aria-hidden="true"
      data-slot="expanding-card-surface"
      className={cn(
        "pointer-events-none absolute inset-0 -z-1 box-border overflow-clip rounded-[inherit] border border-border bg-card max-sm:border-0",
        popupClasses.shadow,
        // In dark mode the upper edge catches some light.
        "before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-foreground/20 before:opacity-[var(--glow-dark,0)] before:content-['']",
      )}
    />
  );
}

export interface ExpandingCardContentProps
  extends BaseDialog.Popup.Props,
    Pick<BaseDialog.Portal.Props, "container"> {}

const sizes = {
  md: "max-w-(--glowyx-expanding-card-width,--theme(--container-lg))",
  lg: "max-w-(--glowyx-expanding-card-width,--theme(--container-3xl))",
  full: "max-w-none self-stretch",
};

/** The large view, over the page. When it is higher than the window, it scrolls. */
export const ExpandingCardContent = forwardRef<HTMLDivElement, ExpandingCardContentProps>(
  function ExpandingCardContent({ className, children, container, ...props }, ref) {
    const { size, duration, trigger } = useStore();
    return (
      <BaseDialog.Portal container={container} className={useThemeScope()}>
        <BaseDialog.Backdrop
          forceRender
          data-slot="expanding-card-backdrop"
          className={dialogClasses.backdrop}
          style={{ transitionDuration: `${Math.max(0.15, duration)}s` }}
        />
        <BaseDialog.Viewport
          data-slot="expanding-card-viewport"
          className={cn(dialogClasses.viewport, "max-sm:p-0")}
        >
          <BaseDialog.Popup
            ref={ref}
            data-slot="expanding-card-content"
            data-size={size}
            // Home to the card, also when something else opened the view.
            finalFocus={() =>
              !hasFocusGoneOn("[data-slot=expanding-card-content]") &&
              (trigger.current?.isConnected ? trigger.current : true)
            }
            className={mergeClassName(
              cn(
                "relative isolate box-border flex w-full min-w-0 flex-col overflow-clip rounded-(--glowyx-expanding-card-radius,--theme(--radius-xl)) text-card-foreground outline-none forced-colors:border",
                "max-sm:min-h-dvh max-sm:max-w-none max-sm:self-stretch max-sm:rounded-none max-sm:pt-[env(safe-area-inset-top)] max-sm:pb-[env(safe-area-inset-bottom)]",
                sizes[size],
              ),
              className,
            )}
            {...props}
          >
            <Surface />
            {children}
          </BaseDialog.Popup>
        </BaseDialog.Viewport>
      </BaseDialog.Portal>
    );
  },
);

export type ExpandingCardTitleProps = BaseDialog.Title.Props;

/** The heading of the view, and its accessible name. */
export const ExpandingCardTitle = forwardRef<HTMLHeadingElement, ExpandingCardTitleProps>(
  function ExpandingCardTitle({ className, ...props }, ref) {
    return (
      <BaseDialog.Title
        ref={ref}
        data-slot="expanding-card-title"
        className={mergeClassName(
          "m-0 wrap-break-word font-semibold text-2xl leading-tight tracking-tight",
          className,
        )}
        {...props}
      />
    );
  },
);

export interface ExpandingCardCloseOwnProps {
  /** Accessible name of the round button. Not used with children. Default `"Close"`. */
  closeLabel?: string | undefined;
}

export type ExpandingCardCloseProps = BaseDialog.Close.Props & ExpandingCardCloseOwnProps;

/**
 * Closes the view. As a direct child of the content it stands in the upper corner and stays there while
 * the view scrolls. With children, or with `render`, it is only a button that closes.
 */
export const ExpandingCardClose = forwardRef<HTMLButtonElement, ExpandingCardCloseProps>(
  function ExpandingCardClose({ closeLabel = "Close", className, children, ...props }, ref) {
    const corner = !children && !props.render;
    return (
      <BaseDialog.Close
        ref={ref}
        data-slot="expanding-card-close"
        aria-label={corner ? closeLabel : undefined}
        className={mergeClassName(
          corner
            ? cn(
                "sticky top-3 z-2 order-first ms-auto me-3 mt-3 -mb-12 box-border inline-flex size-9 shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-full border border-border bg-popover p-0 text-popover-foreground shadow-sm hover:bg-muted",
                "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
              )
            : "",
          className,
        )}
        {...props}
      >
        {corner ? <XIcon aria-hidden="true" className="glowyx size-4" /> : children}
      </BaseDialog.Close>
    );
  },
);

export interface ExpandingCardSharedOwnProps {
  /** Names the part. The one of the same name on the other side is where it flies to. */
  name: string;
}

export type ExpandingCardSharedProps = ExpandingCardSharedOwnProps & PartProps<"div">;

/**
 * A part that is in the card and in the view, such as the picture, and travels from one place to the
 * other. Give it its size by a class: a picture in it fills it and is cut to fit.
 */
export const ExpandingCardShared = forwardRef<HTMLElement, ExpandingCardSharedProps>(
  function ExpandingCardShared({ name, children, ...props }, ref) {
    // Inside a heading only a span will do.
    const Inner = props.render ? "span" : "div";
    return usePart(
      "div",
      "expanding-card-shared",
      "min-w-0",
      {
        ...props,
        children: (
          <Inner
            data-slot="expanding-card-shared-part"
            className="block size-full rounded-[inherit] has-[img,video,canvas,picture,svg]:overflow-clip [&>:is(img,video,canvas,picture)]:block [&>:is(img,video,canvas,picture)]:size-full [&>:is(img,video,canvas,picture)]:object-cover"
          >
            {children}
          </Inner>
        ),
      },
      ref,
      { "data-expanding-card-name": name },
    );
  },
);
