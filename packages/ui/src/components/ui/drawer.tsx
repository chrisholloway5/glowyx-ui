"use client";

import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import { cn } from "cn";
import { XIcon } from "lucide-react";
import {
  createContext,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useResizeHandle } from "../../hooks/use-resize-handle.js";
import { useThemeScope } from "../../hooks/use-theme-scope.js";
import { dialogClasses } from "../../lib/dialog-frame.js";
import { keepOpenOnToastPress } from "../../lib/keep-open-on-toast-press.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { overlayFrameClasses as frame } from "../../lib/overlay-frame.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { WindowLayoutContext } from "../../lib/window-layout.js";

// Physical sides: right-2 left-2. Its edge is a side of the screen, whichever way the page reads.

/** The edge a drawer slides in from. */
export type DrawerSide = "top" | "right" | "bottom" | "left";

const swipeDirections = {
  top: "up",
  right: "right",
  bottom: "down",
  left: "left",
} as const satisfies Record<DrawerSide, BaseDrawer.Root.Props["swipeDirection"]>;

/** Base UI's props without `swipeDirection`, which `side` sets, and its snap points, which this drawer doesn't follow. */
export interface DrawerProps<Payload = unknown>
  extends Omit<
    BaseDrawer.Root.Props<Payload>,
    | "swipeDirection"
    | "snapPoints"
    | "snapPoint"
    | "defaultSnapPoint"
    | "onSnapPointChange"
    | "snapToSequentialPoints"
  > {
  /** The edge it slides in from, and the way it is swiped away. Default `"right"`. */
  side?: DrawerSide | undefined;
}

interface DrawerValue {
  side: DrawerSide;
  modal: DrawerProps["modal"];
  /** The drawer, while the page beside it is in use. */
  beside: { current: HTMLElement | null };
}
const DrawerContext = createContext<DrawerValue>({
  side: "right",
  modal: true,
  beside: { current: null },
});

/**
 * Holds the open state. Pass `open` and `onOpenChange` to control it, or `defaultOpen`. With several
 * triggers, give each a `payload` and pass a function as `children`: it gets the payload of the one
 * that opened it.
 *
 * A payload has to be the same on every render: pass an item of your data, a string or an id. An
 * object written inside the function is new each time, and React stops with an error. Opened through
 * `open`, the drawer still has the last trigger's payload: a trigger without a payload clears it.
 */
export function Drawer<Payload = unknown>({
  side = "right",
  onOpenChange,
  ...props
}: DrawerProps<Payload>) {
  const { modal = true } = props;
  const beside = useRef<HTMLElement | null>(null);
  const value = useMemo(() => ({ side, modal, beside }), [side, modal]);
  return (
    <DrawerContext.Provider value={value}>
      <BaseDrawer.Root
        swipeDirection={swipeDirections[side]}
        // eslint-disable-next-line -- it wants what an earlier render or an event left there
        onOpenChange={keepOpenOnToastPress((open, details) => {
          // While the focus is in the page beside the drawer, Escape is the page's.
          if (
            !open &&
            details.reason === "escape-key" &&
            beside.current &&
            !details.event.composedPath().includes(beside.current)
          ) {
            details.cancel();
            details.allowPropagation();
            return;
          }
          onOpenChange?.(open, details);
        })}
        {...props}
      />
    </DrawerContext.Provider>
  );
}

export type DrawerTriggerProps<Payload = unknown> = BaseDrawer.Trigger.Props<Payload>;

/** Opens the drawer. It has no classes of its own: render a Button through `render`. */
export const DrawerTrigger = forwardRef<HTMLButtonElement, DrawerTriggerProps>(
  function DrawerTrigger(props, ref) {
    return <BaseDrawer.Trigger ref={ref} data-slot="drawer-trigger" {...props} />;
  },
) as {
  <Payload = unknown>(
    props: DrawerTriggerProps<Payload> & RefAttributes<HTMLButtonElement>,
  ): ReactElement;
  displayName?: string | undefined;
};

const drawerClasses = {
  // The backdrop fades with the swipe, on top of the dialog backdrop's own open and close fade.
  backdrop: cn(
    dialogClasses.backdrop,
    "opacity-[calc(1-var(--drawer-swipe-progress,0))] data-swiping:transition-none",
  ),
  viewport: "fixed inset-0 z-50",
  popup: [
    "fixed flex flex-col bg-popover text-popover-foreground outline-none",
    popupClasses.shadow,
    "forced-colors:border",
    "transition-transform duration-150 ease-out motion-reduce:transition-none data-swiping:transition-none data-swiping:select-none",
    // right
    "data-[swipe-direction=right]:inset-y-0 data-[swipe-direction=right]:right-0 data-[swipe-direction=right]:w-[min(var(--glowyx-drawer-size,var(--glowyx-width-sheet,24rem)),calc(100vw-3rem))] data-[swipe-direction=right]:rounded-l-(--glowyx-drawer-radius,--theme(--radius-xl)) data-[swipe-direction=right]:[transform:translateX(var(--drawer-swipe-movement-x,0px))]",
    "data-[swipe-direction=right]:data-ending-style:[transform:translateX(100%)] data-[swipe-direction=right]:data-starting-style:[transform:translateX(100%)]",
    // left
    "data-[swipe-direction=left]:inset-y-0 data-[swipe-direction=left]:left-0 data-[swipe-direction=left]:w-[min(var(--glowyx-drawer-size,var(--glowyx-width-sheet,24rem)),calc(100vw-3rem))] data-[swipe-direction=left]:rounded-r-(--glowyx-drawer-radius,--theme(--radius-xl)) data-[swipe-direction=left]:[transform:translateX(var(--drawer-swipe-movement-x,0px))]",
    "data-[swipe-direction=left]:data-ending-style:[transform:translateX(-100%)] data-[swipe-direction=left]:data-starting-style:[transform:translateX(-100%)]",
    // down: the drawer sits at the bottom
    "data-[swipe-direction=down]:inset-x-0 data-[swipe-direction=down]:bottom-0 data-[swipe-direction=down]:max-h-[calc(100dvh-3rem)] data-[swipe-direction=down]:rounded-t-(--glowyx-drawer-radius,--theme(--radius-xl)) data-[swipe-direction=down]:[transform:translateY(var(--drawer-swipe-movement-y,0px))]",
    "data-[swipe-direction=down]:data-ending-style:[transform:translateY(100%)] data-[swipe-direction=down]:data-starting-style:[transform:translateY(100%)]",
    // up: the drawer sits at the top
    "data-[swipe-direction=up]:inset-x-0 data-[swipe-direction=up]:top-0 data-[swipe-direction=up]:max-h-[calc(100dvh-3rem)] data-[swipe-direction=up]:rounded-b-(--glowyx-drawer-radius,--theme(--radius-xl)) data-[swipe-direction=up]:[transform:translateY(var(--drawer-swipe-movement-y,0px))]",
    "data-[swipe-direction=up]:data-ending-style:[transform:translateY(-100%)] data-[swipe-direction=up]:data-starting-style:[transform:translateY(-100%)]",
  ].join(" "),
  inner:
    "flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain p-(--glowyx-drawer-pad,var(--glowyx-pad-dialog,--spacing(6)))",
};

/** Beside the popup's own classes. A drawer from above or below is as high as its content but for "full". */
const sizeClasses = {
  sm: "data-[swipe-direction=right]:w-[min(20rem,calc(100vw-3rem))] data-[swipe-direction=left]:w-[min(20rem,calc(100vw-3rem))]",
  md: "",
  lg: "data-[swipe-direction=right]:w-[min(32rem,calc(100vw-3rem))] data-[swipe-direction=left]:w-[min(32rem,calc(100vw-3rem))]",
  // On a phone a strip of the page would only take room away.
  xl: [
    "data-[swipe-direction=right]:w-screen data-[swipe-direction=left]:w-screen max-sm:data-[swipe-direction=right]:rounded-none max-sm:data-[swipe-direction=left]:rounded-none",
    "sm:data-[swipe-direction=right]:w-[min(48rem,calc(100vw-3rem))] sm:data-[swipe-direction=left]:w-[min(48rem,calc(100vw-3rem))]",
  ].join(" "),
  full: [
    "data-[swipe-direction=right]:w-screen data-[swipe-direction=right]:rounded-none data-[swipe-direction=left]:w-screen data-[swipe-direction=left]:rounded-none",
    "data-[swipe-direction=down]:h-dvh data-[swipe-direction=down]:max-h-full data-[swipe-direction=down]:rounded-none data-[swipe-direction=up]:h-dvh data-[swipe-direction=up]:max-h-full data-[swipe-direction=up]:rounded-none",
  ].join(" "),
};

const floatingClasses = {
  base: [
    "data-[swipe-direction=right]:inset-y-2 data-[swipe-direction=right]:right-2 data-[swipe-direction=right]:rounded-(--glowyx-drawer-radius,--theme(--radius-xl)) data-[swipe-direction=left]:inset-y-2 data-[swipe-direction=left]:left-2 data-[swipe-direction=left]:rounded-(--glowyx-drawer-radius,--theme(--radius-xl))",
    "data-[swipe-direction=down]:inset-x-2 data-[swipe-direction=down]:bottom-2 data-[swipe-direction=down]:rounded-(--glowyx-drawer-radius,--theme(--radius-xl)) data-[swipe-direction=up]:inset-x-2 data-[swipe-direction=up]:top-2 data-[swipe-direction=up]:rounded-(--glowyx-drawer-radius,--theme(--radius-xl))",
    // Further, by the gap and most of the shadow.
    "data-[swipe-direction=right]:data-ending-style:[transform:translateX(calc(100%+1.5rem))] data-[swipe-direction=right]:data-starting-style:[transform:translateX(calc(100%+1.5rem))]",
    "data-[swipe-direction=left]:data-ending-style:[transform:translateX(calc(-100%-1.5rem))] data-[swipe-direction=left]:data-starting-style:[transform:translateX(calc(-100%-1.5rem))]",
    "data-[swipe-direction=down]:data-ending-style:[transform:translateY(calc(100%+1.5rem))] data-[swipe-direction=down]:data-starting-style:[transform:translateY(calc(100%+1.5rem))]",
    "data-[swipe-direction=up]:data-ending-style:[transform:translateY(calc(-100%-1.5rem))] data-[swipe-direction=up]:data-starting-style:[transform:translateY(calc(-100%-1.5rem))]",
  ].join(" "),
  // The two that take a whole phone leave the gap on both sides.
  wide: "data-[swipe-direction=right]:max-w-[calc(100vw-1rem)] data-[swipe-direction=left]:max-w-[calc(100vw-1rem)] max-sm:data-[swipe-direction=right]:rounded-(--glowyx-drawer-radius,--theme(--radius-xl)) max-sm:data-[swipe-direction=left]:rounded-(--glowyx-drawer-radius,--theme(--radius-xl))",
  full: "data-[swipe-direction=down]:h-[calc(100dvh-1rem)] data-[swipe-direction=up]:h-[calc(100dvh-1rem)]",
};

const framedClasses = {
  // The keyboard of a phone lies over the page: Base UI says how high it is.
  edge: "data-[swipe-direction=right]:bottom-[var(--drawer-keyboard-inset,0px)] data-[swipe-direction=left]:bottom-[var(--drawer-keyboard-inset,0px)] data-[swipe-direction=down]:bottom-[var(--drawer-keyboard-inset,0px)]",
  floating:
    "data-[swipe-direction=right]:bottom-[calc(0.5rem+var(--drawer-keyboard-inset,0px))] data-[swipe-direction=left]:bottom-[calc(0.5rem+var(--drawer-keyboard-inset,0px))] data-[swipe-direction=down]:bottom-[calc(0.5rem+var(--drawer-keyboard-inset,0px))]",
  height:
    "data-[swipe-direction=down]:max-h-[calc(100dvh-3rem-var(--drawer-keyboard-inset,0px))] data-[swipe-direction=up]:max-h-[calc(100dvh-3rem-var(--drawer-keyboard-inset,0px))]",
  heightFull:
    "data-[swipe-direction=down]:max-h-[calc(100%-var(--drawer-keyboard-inset,0px))] data-[swipe-direction=up]:max-h-[calc(100%-var(--drawer-keyboard-inset,0px))]",
};

/** It moves away from its edge when another drawer opens from it, so that both can be seen. */
const pushedClasses =
  "data-nested-drawer-open:data-[swipe-direction=right]:[transform:translateX(-1rem)] data-nested-drawer-open:data-[swipe-direction=left]:[transform:translateX(1rem)] data-nested-drawer-open:data-[swipe-direction=down]:[transform:translateY(-1rem)] data-nested-drawer-open:data-[swipe-direction=up]:[transform:translateY(1rem)]";

/** On a phone the size decides. */
const widthClasses =
  "sm:data-[swipe-direction=right]:w-[min(var(--glowyx-drawer-width),calc(100vw-3rem))] sm:data-[swipe-direction=left]:w-[min(var(--glowyx-drawer-width),calc(100vw-3rem))]";

export interface DrawerContentOwnProps {
  /**
   * How wide a drawer from the left or the right is: 20, 24, 32 or 48rem, or `"full"` for the whole
   * screen. `"xl"` too takes all of a phone. One from above or below is as high as its content, or
   * with `"full"` as high as the screen. Default `"md"`.
   */
  size?: "sm" | "md" | "lg" | "xl" | "full" | undefined;
  /** `"floating"` keeps it 8px away from the edges of the screen. Default `"edge"`. */
  variant?: "edge" | "floating" | undefined;
  /**
   * `"none"` leaves the page beside it as bright as it is. Together with `modal={false}` on Drawer
   * the page can be used as well. Default `"dim"`.
   */
  backdrop?: "dim" | "none" | undefined;
  /**
   * What scrolls when it is higher than the screen: all of the content (`"all"`), or only the
   * DrawerBody between a head and a foot that stay in view (`"body"`). Default `"all"`.
   */
  scroll?: "all" | "body" | undefined;
  /**
   * Lets people move the inner edge of a drawer from the left or the right, by dragging or with the
   * arrow keys. Not on a phone. Default `false`.
   */
  resizable?: boolean | undefined;
  /** The width of a resizable drawer, in px. Use with `onWidthChange` to control it. */
  width?: number | undefined;
  /** The width it begins with, in px. Default: that of `size`. */
  defaultWidth?: number | undefined;
  /** How narrow it gets, in px. Default `280`. */
  minWidth?: number | undefined;
  /** How wide it gets, in px. A strip of the page is always left. Default `960`. */
  maxWidth?: number | undefined;
  /** Called with the width that a drag ends with, and with that of every key. */
  onWidthChange?: ((width: number) => void) | undefined;
  /** The name of the edge that changes the width. Default `"Change width"`. */
  resizeLabel?: string | undefined;
  /** Shows an icon button, named by `closeLabel`, in the top-right corner (top-left in right-to-left text). Default `true`. */
  showCloseButton?: boolean | undefined;
  /** Accessible name of the close button. Default `"Close"`. */
  closeLabel?: string | undefined;
}

export interface DrawerContentProps
  extends BaseDrawer.Popup.Props,
    Pick<BaseDrawer.Portal.Props, "container">,
    DrawerContentOwnProps {}

interface DrawerEdgeProps {
  drawer: RefObject<HTMLElement | null>;
  side: "left" | "right";
  /** The width that was asked for. */
  width: number | undefined;
  min: number;
  max: number;
  label: string;
  /** The width while it is dragged, `undefined` afterwards. */
  onDraft: (width: number | undefined) => void;
  onWidth: (width: number) => void;
}

/** The inner edge of a resizable drawer. It is in the page only while the drawer is open. */
function DrawerEdge({ drawer, side, width, min, max, label, onDraft, onWidth }: DrawerEdgeProps) {
  const [measured, setMeasured] = useState({ width: 0, room: max });
  useEffect(() => {
    const popup = drawer.current;
    const page = popup?.ownerDocument.defaultView;
    if (!popup || !page) return;
    const measure = () => {
      const rem = Number.parseFloat(
        page.getComputedStyle(popup.ownerDocument.documentElement).fontSize,
      );
      const now = { width: popup.offsetWidth, room: page.innerWidth - 3 * (rem || 16) };
      setMeasured((last) => (last.width === now.width && last.room === now.room ? last : now));
    };
    measure();
    page.addEventListener("resize", measure);
    // Its width changes with `size` and with classes too.
    const sizes = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);
    sizes?.observe(popup);
    return () => {
      page.removeEventListener("resize", measure);
      sizes?.disconnect();
    };
  }, [drawer]);

  const most = Math.max(min, Math.min(max, measured.room));
  const { handleProps, dragging } = useResizeHandle({
    size: Math.min(most, Math.max(min, width ?? measured.width)),
    min,
    max: most,
    side: side === "right" ? "end" : "start",
    onResize: onDraft,
    onResizeEnd: onWidth,
  });
  // Also after a drag that Escape took back.
  useEffect(() => {
    if (!dragging) onDraft(undefined);
  }, [dragging, onDraft]);

  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: its role, separator, is among the handle's props
    <div
      {...handleProps}
      // Its side is a side of the screen, whichever way the page reads.
      dir="ltr"
      data-slot="drawer-edge"
      data-base-ui-swipe-ignore=""
      aria-label={label}
      className={cn(
        "absolute inset-y-0 z-10 flex w-6 items-center justify-center focus-visible:outline-hidden max-sm:hidden",
        "after:h-10 after:w-(--glowyx-drawer-handle,--spacing(1)) after:rounded-full after:bg-input after:transition-[background-color,box-shadow] after:duration-150 after:content-[''] motion-reduce:after:transition-none forced-colors:after:bg-[CanvasText]",
        "hover:after:bg-ring focus-visible:after:bg-ring focus-visible:after:ring-(length:--glowyx-ring-width,3px) focus-visible:after:ring-ring data-dragging:after:bg-ring forced-colors:hover:after:bg-[Highlight] forced-colors:focus-visible:after:bg-[Highlight] forced-colors:data-dragging:after:bg-[Highlight] forced-colors:focus-visible:after:outline-2 forced-colors:focus-visible:after:outline-[Highlight] forced-colors:focus-visible:after:outline-solid",
        side === "right" ? "left-0 -translate-x-1/2" : "right-0 translate-x-1/2",
      )}
    />
  );
}

/** Says the new title when what is in the drawer changes while the focus is in the page beside it. */
function DrawerNews({ drawer }: { drawer: RefObject<HTMLElement | null> }) {
  const { announce, region } = useAnnounce();
  useEffect(() => {
    const popup = drawer.current;
    if (!popup) return;
    const read = () => popup.querySelector("[data-slot=drawer-title]")?.textContent ?? "";
    let title = read();
    const changes = new MutationObserver(() => {
      const now = read();
      if (now === title) return;
      title = now;
      const { activeElement } = popup.getRootNode() as Document | ShadowRoot;
      if (!popup.contains(activeElement)) announce(now);
    });
    changes.observe(popup, { subtree: true, childList: true, characterData: true });
    return () => changes.disconnect();
  }, [drawer, announce]);
  return region;
}

/** The drawer itself, with its backdrop. It slides in from the edge `Drawer`'s `side` names and scrolls its own content. */
export const DrawerContent = forwardRef<HTMLDivElement, DrawerContentProps>(function DrawerContent(
  {
    className,
    children,
    container,
    size = "md",
    variant = "edge",
    backdrop = "dim",
    scroll = "all",
    resizable = false,
    width,
    defaultWidth,
    minWidth = 280,
    maxWidth = 960,
    onWidthChange,
    resizeLabel = "Change width",
    showCloseButton = true,
    closeLabel = "Close",
    ...props
  },
  ref,
) {
  const { side, modal, beside } = useContext(DrawerContext);
  const framed = scroll === "body";
  const floating = variant === "floating";
  const inUse = modal === false && backdrop === "none";
  const drawer = useRef<HTMLDivElement>(null);
  const popupRef = useMergedRefs(drawer, inUse ? beside : undefined, ref);

  const [own, setOwn] = useState(defaultWidth);
  const [draft, setDraft] = useState<number>();
  const asked = draft ?? width ?? own;
  const edge = resizable && (side === "left" || side === "right") ? side : undefined;

  const layout = useMemo(
    () => ({ framed, closeButton: showCloseButton }),
    [framed, showCloseButton],
  );
  const viewport = (
    <BaseDrawer.Viewport
      data-slot="drawer-viewport"
      className={cn(
        drawerClasses.viewport,
        framed && frame.room,
        backdrop === "none" && "pointer-events-none",
      )}
      style={
        edge && asked !== undefined
          ? ({ "--glowyx-drawer-width": `${asked}px` } as object)
          : undefined
      }
    >
      <BaseDrawer.Popup
        ref={popupRef}
        data-slot="drawer-content"
        data-size={size}
        data-variant={variant}
        className={mergeClassName(
          cn(
            drawerClasses.popup,
            sizeClasses[size],
            floating && floatingClasses.base,
            floating && (size === "xl" || size === "full") && floatingClasses.wide,
            floating && size === "full" && floatingClasses.full,
            framed && framedClasses[variant],
            framed && (size === "full" ? framedClasses.heightFull : framedClasses.height),
            (framed || floating) && pushedClasses,
            edge && asked !== undefined && widthClasses,
            backdrop === "none" && "data-open:pointer-events-auto",
          ),
          className,
        )}
        {...props}
      >
        <BaseDrawer.Content
          data-slot="drawer-inner"
          className={cn(
            drawerClasses.inner,
            framed && "gap-0 p-0 [--glowyx-overlay-pad:var(--glowyx-drawer-pad)]",
          )}
        >
          <WindowLayoutContext.Provider value={layout}>{children}</WindowLayoutContext.Provider>
        </BaseDrawer.Content>
        {showCloseButton && (
          <BaseDrawer.Close
            data-slot="drawer-close"
            aria-label={closeLabel}
            className={cn(
              dialogClasses.close,
              framed && "max-sm:end-2 max-sm:top-3",
              // In the middle of a DrawerBar.
              "[[data-slot=drawer-inner]:has([data-slot=drawer-bar])+&]:end-3 [[data-slot=drawer-inner]:has([data-slot=drawer-bar])+&]:top-3",
            )}
          >
            <XIcon aria-hidden="true" />
          </BaseDrawer.Close>
        )}
        {edge && (
          <DrawerEdge
            drawer={drawer}
            side={edge}
            width={asked}
            min={minWidth}
            max={maxWidth}
            label={resizeLabel}
            onDraft={setDraft}
            onWidth={(next) => {
              setDraft(undefined);
              setOwn(next);
              onWidthChange?.(next);
            }}
          />
        )}
        {inUse && <DrawerNews drawer={drawer} />}
      </BaseDrawer.Popup>
    </BaseDrawer.Viewport>
  );
  return (
    <BaseDrawer.Portal container={container} className={useThemeScope()}>
      {/* forceRender: inside another dialog or drawer, Base UI would leave the backdrop out. */}
      {backdrop === "dim" && (
        <BaseDrawer.Backdrop
          forceRender
          data-slot="drawer-backdrop"
          className={drawerClasses.backdrop}
        />
      )}
      {framed ? (
        <BaseDrawer.VirtualKeyboardProvider>{viewport}</BaseDrawer.VirtualKeyboardProvider>
      ) : (
        viewport
      )}
    </BaseDrawer.Portal>
  );
});

interface DividedProps {
  /**
   * In a drawer with `scroll="body"`: keeps the line towards the body there always, not only while
   * content is out of sight that way. Default `false`.
   */
  divided?: boolean | undefined;
}

export interface DrawerHeaderProps extends PartProps<"div">, DividedProps {}

/** Title and description, kept clear of the close button. */
export const DrawerHeader = forwardRef<HTMLElement, DrawerHeaderProps>(function DrawerHeader(
  { divided = false, ...props },
  ref,
) {
  const { framed } = useContext(WindowLayoutContext);
  const classes = cn(
    dialogClasses.header,
    framed ? cn(frame.head, "pe-16 max-sm:pe-14", divided && frame.headDivided) : "pe-10",
  );
  return usePart("div", "drawer-header", classes, props, ref);
});

export interface DrawerFooterProps extends PartProps<"div">, DividedProps {}

/** Actions, kept at the bottom, stacked on small screens with the main action on top, in a row from `sm` up. */
export const DrawerFooter = forwardRef<HTMLElement, DrawerFooterProps>(function DrawerFooter(
  { divided = false, ...props },
  ref,
) {
  const { framed } = useContext(WindowLayoutContext);
  const classes = cn(
    dialogClasses.footer,
    "mt-auto",
    framed &&
      cn(
        frame.foot,
        // Clear of the bar at the bottom of a phone without a home button.
        "pb-[max(var(--glowyx-overlay-pad,var(--glowyx-pad-dialog,1.5rem)),env(safe-area-inset-bottom))] max-sm:pb-[max(1rem,env(safe-area-inset-bottom))]",
        divided && frame.footDivided,
      ),
  );
  return usePart("div", "drawer-footer", classes, props, ref);
});

export type DrawerTitleProps = BaseDrawer.Title.Props;

/** The drawer's heading and its accessible name. */
export const DrawerTitle = forwardRef<HTMLHeadingElement, DrawerTitleProps>(function DrawerTitle(
  { className, ...props },
  ref,
) {
  return (
    <BaseDrawer.Title
      ref={ref}
      data-slot="drawer-title"
      className={mergeClassName(dialogClasses.title, className)}
      {...props}
    />
  );
});

export type DrawerDescriptionProps = BaseDrawer.Description.Props;

/** What a screen reader reads after the drawer's name. A paragraph: for a list or several paragraphs, pass `render={<div />}`. */
export const DrawerDescription = forwardRef<HTMLParagraphElement, DrawerDescriptionProps>(
  function DrawerDescription({ className, ...props }, ref) {
    return (
      <BaseDrawer.Description
        ref={ref}
        data-slot="drawer-description"
        className={mergeClassName(dialogClasses.description, className)}
        {...props}
      />
    );
  },
);

export type DrawerCloseProps = BaseDrawer.Close.Props;

/** Closes the drawer. It has no classes of its own: render a Button through `render`. */
export const DrawerClose = forwardRef<HTMLButtonElement, DrawerCloseProps>(
  function DrawerClose(props, ref) {
    return <BaseDrawer.Close ref={ref} data-slot="drawer-close" {...props} />;
  },
);
