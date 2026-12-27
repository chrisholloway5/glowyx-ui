"use client";

import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import { cn } from "cn";
import {
  createContext,
  type FocusEvent,
  forwardRef,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefAttributes,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useDialogBody } from "../../hooks/use-dialog-body.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useThemeScope } from "../../hooks/use-theme-scope.js";
import { dialogClasses } from "../../lib/dialog-frame.js";
import { keepOpenOnToastPress } from "../../lib/keep-open-on-toast-press.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { overlayFrameClasses as frame } from "../../lib/overlay-frame.js";
import { popupClasses } from "../../lib/popup-styles.js";
import {
  heightAt,
  highestPoint,
  type SheetHeight,
  type SnapPoint,
  sheetHeights,
  sortSnapPoints,
} from "../../lib/sheet-heights.js";

/**
 * A height at which the sheet rests: a share of the screen from 0 to 1, px above 1, or a text such as
 * `"20rem"`.
 */
export type BottomSheetSnapPoint = SnapPoint;

type BaseSnapDetails = BaseDrawer.Root.SnapPointChangeEventDetails;

/** What changed the height. Call `cancel()` to leave it as it is. */
export interface BottomSheetSnapPointChangeDetails {
  /** Base UI's reasons, and `"handle"` for the button in the grip and `"focus"` for a field that was out of sight. */
  reason: BaseSnapDetails["reason"] | "handle" | "focus";
  event: Event;
  cancel: () => void;
  readonly isCanceled: boolean;
}

/** Base UI's props, with `sequential` and `dismissible` in place of two of them. */
export interface BottomSheetProps<Payload = unknown>
  extends Omit<
    BaseDrawer.Root.Props<Payload>,
    | "swipeDirection"
    | "snapPoints"
    | "snapPoint"
    | "defaultSnapPoint"
    | "onSnapPointChange"
    | "snapToSequentialPoints"
    | "disablePointerDismissal"
  > {
  /**
   * The heights it rests at, in any order: shares of the screen from 0 to 1, px above 1, or texts such
   * as `"20rem"`. None is higher than the content. Default: one height, that of the content.
   */
  snapPoints?: readonly BottomSheetSnapPoint[] | undefined;
  /** The height it stands at: one of `snapPoints`. Use with `onSnapPointChange` to control it. */
  snapPoint?: BottomSheetSnapPoint | undefined;
  /** The height it opens at. Default: the lowest. */
  defaultSnapPoint?: BottomSheetSnapPoint | undefined;
  /** Called with the new height, also when somebody closes it: it then goes back to the one it opens at. */
  onSnapPointChange?:
    | ((snapPoint: BottomSheetSnapPoint, details: BottomSheetSnapPointChangeDetails) => void)
    | undefined;
  /** Stops at each height on the way, however fast the flick. Default `false`. */
  sequential?: boolean | undefined;
  /**
   * `false` keeps it open when it is swiped down, when Escape is pressed and on a press outside. A
   * BottomSheetClose still closes it. Default `true`.
   */
  dismissible?: boolean | undefined;
}

interface SheetValue {
  points: readonly BottomSheetSnapPoint[];
  point: BottomSheetSnapPoint | undefined;
  move: (
    point: BottomSheetSnapPoint,
    reason: BottomSheetSnapPointChangeDetails["reason"],
    event: Event,
  ) => void;
  modal: BottomSheetProps["modal"];
  dismissible: boolean;
  sheet: { current: HTMLElement | null };
}
const SheetContext = createContext<SheetValue>({
  points: [],
  point: undefined,
  move: () => {},
  modal: true,
  dismissible: true,
  sheet: { current: null },
});

/** Ways to close it that people take by accident, or that no button of the caller's asks for. */
const dismissals: ReadonlySet<string> = new Set([
  "escape-key",
  "outside-press",
  "swipe",
  "focus-out",
  "close-watcher",
]);

/**
 * Holds the open state and the height. Pass `open` and `onOpenChange` to control it, or `defaultOpen`.
 * With several triggers, give each a `payload` and pass a function as `children`: it gets the payload
 * of the one that opened it. A payload has to be the same on every render.
 *
 * With `modal={false}` the page behind stays in use, as a map does, and a press on it doesn't close
 * the sheet.
 */
export function BottomSheet<Payload = unknown>({
  snapPoints,
  snapPoint,
  defaultSnapPoint,
  onSnapPointChange,
  sequential = false,
  dismissible = true,
  modal = true,
  onOpenChange,
  onOpenChangeComplete,
  ...props
}: BottomSheetProps<Payload>) {
  // By what is in it: written in the caller's JSX, the list is another one at every render.
  const key = JSON.stringify(snapPoints ?? []);
  const points = useMemo(() => sortSnapPoints(JSON.parse(key) as BottomSheetSnapPoint[]), [key]);
  const [own, setOwn] = useState<BottomSheetSnapPoint>();
  const known = (each: BottomSheetSnapPoint | undefined) =>
    each !== undefined && points.includes(each) ? each : undefined;
  const first = known(defaultSnapPoint) ?? points[0];
  const point = known(snapPoint ?? own) ?? first;

  const change = useStableCallback(
    (next: BottomSheetSnapPoint, details: BottomSheetSnapPointChangeDetails) => {
      if (Object.is(next, point)) return;
      onSnapPointChange?.(next, details);
      if (!details.isCanceled) setOwn(next);
    },
  );
  const move: SheetValue["move"] = useStableCallback((next, reason, event) => {
    let canceled = false;
    change(next, {
      reason,
      event,
      cancel: () => {
        canceled = true;
      },
      get isCanceled() {
        return canceled;
      },
    });
  });

  const sheet = useRef<HTMLElement | null>(null);
  const value = useMemo(
    () => ({ points, point, move, modal, dismissible, sheet }),
    [points, point, move, modal, dismissible],
  );
  return (
    <SheetContext.Provider value={value}>
      <BaseDrawer.Root
        {...props}
        modal={modal}
        swipeDirection="down"
        disablePointerDismissal={modal === false}
        // eslint-disable-next-line -- it wants what an earlier render or an event left there
        onOpenChange={keepOpenOnToastPress((open, details) => {
          if (!open && !dismissible && dismissals.has(details.reason)) {
            details.cancel();
            return;
          }
          // While the focus is in the page behind, Escape is the page's.
          if (
            !open &&
            modal === false &&
            details.reason === "escape-key" &&
            sheet.current &&
            !details.event.composedPath().includes(sheet.current)
          ) {
            details.cancel();
            details.allowPropagation();
            return;
          }
          onOpenChange?.(open, details);
        })}
        onOpenChangeComplete={(open) => {
          // Base UI goes back to the first height only when somebody closes the sheet, not its owner.
          if (!open) setOwn(undefined);
          onOpenChangeComplete?.(open);
        }}
        {...(point !== undefined && {
          snapPoints: points as BottomSheetSnapPoint[],
          snapPoint: point,
          defaultSnapPoint: first,
          snapToSequentialPoints: sequential,
          onSnapPointChange: (
            next: BottomSheetSnapPoint | null,
            details: BaseDrawer.Root.SnapPointChangeEventDetails,
          ) => {
            // None: a swipe is about to close it.
            if (next !== null) change(next, details);
            else if (!dismissible) details.cancel();
          },
        })}
      />
    </SheetContext.Provider>
  );
}

export type BottomSheetTriggerProps<Payload = unknown> = BaseDrawer.Trigger.Props<Payload>;

/** Opens the sheet. It has no classes of its own: render a Button through `render`. */
export const BottomSheetTrigger = forwardRef<HTMLButtonElement, BottomSheetTriggerProps>(
  function BottomSheetTrigger(props, ref) {
    return <BaseDrawer.Trigger ref={ref} data-slot="bottom-sheet-trigger" {...props} />;
  },
) as {
  <Payload = unknown>(
    props: BottomSheetTriggerProps<Payload> & RefAttributes<HTMLButtonElement>,
  ): ReactElement;
  displayName?: string | undefined;
};

interface HeightsValue {
  /** The heights it really has, lowest first. None before it is measured, or without snap points. */
  heights: readonly SheetHeight[];
  at: number;
  /** Whether nothing of it is out of sight below the screen. */
  whole: boolean;
}
const HeightsContext = createContext<HeightsValue>({ heights: [], at: 0, whole: true });

const px = (value: string) => Number.parseFloat(value) || 0;

/** Measures the sheet and the screen, and says at which of its heights it stands. */
function useHeights(sheet: RefObject<HTMLElement | null>, mounted: HTMLElement | null) {
  const { points, point } = useContext(SheetContext);
  const [box, setBox] = useState({ screen: 0, sheet: 0, rem: 16 });
  const several = points.length > 0;
  useIsomorphicLayoutEffect(() => {
    const popup = sheet.current;
    const viewport = popup?.parentElement;
    if (!several || !mounted || !popup || !viewport) return;
    const root = popup.ownerDocument.documentElement;
    const measure = () => {
      const now = {
        screen: viewport.offsetHeight,
        sheet: popup.offsetHeight,
        rem: px(getComputedStyle(root).fontSize) || 16,
      };
      setBox((last) =>
        last.screen === now.screen && last.sheet === now.sheet && last.rem === now.rem ? last : now,
      );
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const sizes = new ResizeObserver(measure);
    sizes.observe(viewport);
    sizes.observe(popup);
    return () => sizes.disconnect();
  }, [sheet, several, mounted]);
  return useMemo(() => {
    const heights = sheetHeights(points, box);
    const at = point === undefined ? 0 : heightAt(heights, point, box);
    return { heights, at, whole: at >= heights.length - 1 };
  }, [points, point, box]);
}

export interface BottomSheetContentOwnProps {
  /** `"md"` keeps it 40rem wide and in the middle on a wide screen, `"full"` goes from edge to edge. Default `"md"`. */
  width?: "md" | "full" | undefined;
  /** Shows the BottomSheetHandle. Default `true`. */
  showHandle?: boolean | undefined;
  /** The words of the handle. */
  handleLabels?: Partial<BottomSheetHandleLabels> | undefined;
}

export interface BottomSheetContentProps
  extends BaseDrawer.Popup.Props,
    Pick<BaseDrawer.Portal.Props, "container">,
    BottomSheetContentOwnProps {}

const sheetClasses = {
  backdrop: {
    // It has one height, and fades with the swipe that closes it.
    one: "opacity-[calc(1-var(--drawer-swipe-progress,0))]",
    // Lighter below the highest. The page is out of use, so it never goes away altogether.
    several: "opacity-[calc(1-0.45*var(--drawer-swipe-progress,0))]",
    // The page is in use, but for what the highest height leaves of it.
    open: "pointer-events-none opacity-[calc(1-var(--drawer-swipe-progress,0))]",
  },
  // Its padding is what the keyboard covers, so that the sheet stands on the keyboard.
  viewport: `fixed inset-0 z-50 flex flex-col items-center justify-end pb-[var(--drawer-keyboard-inset,0px)] ${frame.room}`,
  popup: [
    "relative flex max-h-[min(100cqh-1.5rem,var(--glowyx-bottom-sheet-most,100cqh))] min-h-0 w-full shrink-0 flex-col rounded-t-(--glowyx-bottom-sheet-radius,1.25rem) border border-border border-b-0 bg-popover text-popover-foreground outline-none",
    popupClasses.shadow,
    // Pulled higher than it goes, it shows no gap below.
    "after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-24 after:bg-popover after:content-['']",
    "[transform:translateY(calc(var(--drawer-snap-point-offset,0px)+var(--drawer-swipe-movement-y,0px)))] transition-transform duration-250 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none data-swiping:transition-none data-swiping:select-none",
    "data-ending-style:[transform:translateY(100%)] data-starting-style:[transform:translateY(100%)]",
    // Another sheet opens from it: its upper edge stays in sight behind that one.
    "data-nested-drawer-open:origin-top data-nested-drawer-open:[transform:translateY(calc(var(--drawer-snap-point-offset,0px)-0.75rem))_scale(0.95)]",
    // With hardly any height left there is no room for a body between a head and a foot.
    "[@container_overlay-room_(max-height:18rem)]:overflow-y-auto",
  ].join(" "),
};

/**
 * The sheet itself, with its backdrop and its handle. It is as high as what is in it, up to the
 * highest of its `snapPoints` and to the screen's height less 1.5rem. Longer content goes into a BottomSheetBody, which scrolls.
 */
export const BottomSheetContent = forwardRef<HTMLDivElement, BottomSheetContentProps>(
  function BottomSheetContent(
    {
      className,
      children,
      container,
      width = "md",
      showHandle = true,
      handleLabels,
      onFocus,
      ...props
    },
    ref,
  ) {
    const { points, modal, move, sheet } = useContext(SheetContext);
    const [mounted, setMounted] = useState<HTMLElement | null>(null);
    const popupRef = useMergedRefs<HTMLElement>(sheet, setMounted, ref as Ref<HTMLElement>);
    const value = useHeights(sheet, mounted);
    const several = points.length > 1;
    const { heights, at, whole } = value;

    /** What takes the focus out of sight, below the screen or under the foot, comes into sight. */
    const reveal = (event: FocusEvent<HTMLElement>) => {
      const popup = sheet.current;
      const foot = popup?.querySelector<HTMLElement>("[data-slot=bottom-sheet-footer]");
      const now = heights[at];
      if (whole || !now || !popup) return;
      // The sheet itself, its foot, and what is in another window that opened from it.
      if (event.target === popup || foot?.contains(event.target)) return;
      if (!popup.contains(event.target)) return;
      // A press on a button must not take it away from under the finger.
      if (!event.target.matches(":focus-visible")) return;
      const { top } = popup.getBoundingClientRect();
      const need =
        event.target.getBoundingClientRect().bottom - top + (foot?.offsetHeight ?? 0) + 8;
      if (need <= now.height) return;
      const next = heights.find(({ height }) => height >= need) ?? heights[heights.length - 1];
      if (next) move(next.point, "focus", event.nativeEvent);
    };

    return (
      <BaseDrawer.Portal container={container} className={useThemeScope()}>
        {/* A page in use is dimmed only when there is a height at which it isn't. */}
        {(modal !== false || several) && (
          // forceRender: inside another dialog or drawer, Base UI would leave the backdrop out.
          <BaseDrawer.Backdrop
            forceRender
            data-slot="bottom-sheet-backdrop"
            className={cn(
              dialogClasses.backdrop,
              "duration-250 data-swiping:transition-none",
              sheetClasses.backdrop[modal === false ? "open" : several ? "several" : "one"],
            )}
          />
        )}
        <BaseDrawer.VirtualKeyboardProvider>
          <BaseDrawer.Viewport
            data-slot="bottom-sheet-viewport"
            className={cn(sheetClasses.viewport, modal === false && "pointer-events-none")}
            // No higher than it ever stands, or the end of what scrolls in it would stay below the screen.
            style={
              points.length > 0
                ? ({ "--glowyx-bottom-sheet-most": highestPoint(points) } as object)
                : undefined
            }
          >
            <BaseDrawer.Popup
              ref={popupRef}
              data-slot="bottom-sheet-content"
              data-width={width}
              className={mergeClassName(
                cn(
                  sheetClasses.popup,
                  width === "md" && "max-w-(--glowyx-bottom-sheet-width,40rem)",
                  modal === false && "data-open:pointer-events-auto",
                ),
                className,
              )}
              {...props}
              onFocus={(event) => {
                onFocus?.(event);
                reveal(event);
              }}
            >
              <HeightsContext.Provider value={value}>
                {showHandle && <BottomSheetHandle labels={handleLabels} />}
                {children}
              </HeightsContext.Provider>
            </BaseDrawer.Popup>
          </BaseDrawer.Viewport>
        </BaseDrawer.VirtualKeyboardProvider>
      </BaseDrawer.Portal>
    );
  },
);

/** One of the heights of a sheet, for its words. */
export interface BottomSheetHeight {
  /** Its place among the heights, 0 for the lowest. */
  index: number;
  /** How many heights there are. */
  count: number;
  /** How high it is against the highest, from 0 to 100. */
  percent: number;
}

export interface BottomSheetHandleLabels {
  /** The name of the handle: where the sheet stands, and what a press does. Default: "Half open, change height". */
  handle: (height: BottomSheetHeight) => string;
  /** Said when the height has changed. Default: "Half open". */
  height: (height: BottomSheetHeight) => string;
  /** The name of the handle of a sheet with one height, which closes it. Default `"Close"`. */
  close: string;
}

const heightText = ({ index, count, percent }: BottomSheetHeight) => {
  if (index === count - 1) return "Fully open";
  return percent === 50 ? "Half open" : `${percent}% open`;
};
const defaultLabels: BottomSheetHandleLabels = {
  handle: (height) => `${heightText(height)}, change height`,
  height: heightText,
  close: "Close",
};

export interface BottomSheetHandleOwnProps {
  /** The words it writes itself. */
  labels?: Partial<BottomSheetHandleLabels> | undefined;
}

export interface BottomSheetHandleProps
  extends BottomSheetHandleOwnProps,
    Omit<PartProps<"div">, "children"> {}

const grip = (
  <span
    aria-hidden="true"
    data-slot="bottom-sheet-grip"
    className="h-1 w-9 rounded-full bg-input forced-colors:bg-[CanvasText]"
  />
);

/** A hand is never quite still: a move of less than this is a press. */
const STILL = 4;

/**
 * The grip at the top, drawn by BottomSheetContent unless `showHandle` is `false`. It can be dragged,
 * and is a button: a press goes to the next height, the arrow keys up and down. In a sheet with one
 * height a press closes it.
 */
export const BottomSheetHandle = forwardRef<HTMLElement, BottomSheetHandleProps>(
  function BottomSheetHandle({ labels, onPointerDown, onClick, ...props }, ref) {
    const words = { ...defaultLabels, ...labels };
    const { points, move, dismissible } = useContext(SheetContext);
    const { heights, at } = useContext(HeightsContext);
    const { announce, region } = useAnnounce({ delay: 300 });
    const button = useRef<HTMLButtonElement>(null);

    const heightOf = (index: number): BottomSheetHeight => {
      const highest = heights[heights.length - 1]?.height || 1;
      const percent = Math.round(((heights[index]?.height ?? 0) / highest) * 100);
      return { index, count: heights.length, percent };
    };
    /** The height that a press or a key has asked for. */
    const asked = useRef<number | undefined>(undefined);
    const step = (index: number, event: Event) => {
      const next = heights[index];
      if (!next || index === at) return;
      asked.current = index;
      move(next.point, "handle", event);
    };
    // Said once it stands there: its owner may keep it where it is.
    const say = useStableCallback(() => announce(words.height(heightOf(at))));
    useEffect(() => {
      if (asked.current !== at) return;
      asked.current = undefined;
      say();
    }, [at, say]);

    // Before it is measured nobody can press it, but the button should be the one that stays.
    const several = points.length > 1 && heights.length !== 1;
    const classes =
      "pointer-events-none flex h-6 w-11 items-center justify-center rounded-md focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset";
    let control: ReactNode = grip;
    if (several) {
      control = (
        <button
          ref={button}
          type="button"
          data-slot="bottom-sheet-handle-button"
          className={classes}
          onClick={(event) => step((at + 1) % heights.length, event.nativeEvent)}
          onKeyDown={(event) => {
            const by = { ArrowUp: 1, ArrowDown: -1 }[event.key];
            if (!by || event.altKey || event.ctrlKey || event.metaKey) return;
            event.preventDefault();
            step(at + by, event.nativeEvent);
          }}
        >
          {grip}
          <span data-slot="bottom-sheet-handle-text" className="sr-only">
            {words.handle(heightOf(at))}
          </span>
        </button>
      );
    } else if (dismissible) {
      control = (
        <BaseDrawer.Close
          ref={button}
          data-slot="bottom-sheet-handle-button"
          aria-label={words.close}
          className={classes}
        >
          {grip}
        </BaseDrawer.Close>
      );
    }

    /** Whether a mouse has just pressed: some browsers send a click to the strip after it, others don't. */
    const pressed = useRef(false);
    return usePart(
      "div",
      "bottom-sheet-handle",
      "relative flex h-6 w-full shrink-0 cursor-(--glowyx-cursor-drag,grab) touch-none items-center justify-center active:cursor-grabbing",
      {
        ...props,
        children: (
          <>
            {control}
            {several && region}
          </>
        ),
        // Base UI never drags by a button, so the strip round it takes the pointer, and hands a press on.
        onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
          onPointerDown?.(event);
          pressed.current = false;
          if (event.pointerType === "touch" || event.button !== 0) return;
          const { clientX, clientY, pointerId } = event;
          const page = event.currentTarget.ownerDocument;
          const up = (end: globalThis.PointerEvent) => {
            if (end.pointerId !== pointerId) return;
            page.removeEventListener("pointerup", up);
            page.removeEventListener("pointercancel", up);
            const far = Math.hypot(end.clientX - clientX, end.clientY - clientY);
            pressed.current = true;
            if (end.type === "pointerup" && far < STILL) button.current?.click();
          };
          page.addEventListener("pointerup", up);
          page.addEventListener("pointercancel", up);
        },
        onClick: (event: MouseEvent<HTMLDivElement>) => {
          onClick?.(event);
          // The button's own, from the keyboard or from this strip.
          if (button.current?.contains(event.target as Node)) return;
          if (!pressed.current) button.current?.click();
          pressed.current = false;
        },
      },
      ref,
    );
  },
);

export type BottomSheetHeaderProps = PartProps<"div">;

/** Title and description. A mouse can drag the sheet by it. */
export const BottomSheetHeader = forwardRef<HTMLElement, BottomSheetHeaderProps>(
  function BottomSheetHeader(props, ref) {
    const classes = cn(
      dialogClasses.header,
      frame.head,
      "[[data-slot=bottom-sheet-handle]+&]:pt-1 max-sm:[[data-slot=bottom-sheet-handle]+&]:pt-1",
    );
    return usePart("div", "bottom-sheet-header", classes, props, ref);
  },
);

export type BottomSheetBodyProps = PartProps<"div">;

/**
 * What stands between the header and the footer. It scrolls at the highest height only: below that the
 * first pull makes the sheet higher. A form may stand around the body and the footer, with the class
 * `contents`.
 */
export const BottomSheetBody = forwardRef<HTMLElement, BottomSheetBodyProps>(
  function BottomSheetBody(props, ref) {
    const { whole } = useContext(HeightsContext);
    const body = useDialogBody(ref);
    const classes = cn(
      frame.body,
      "[&:not(:has(~*))]:pb-[max(1.5rem,env(safe-area-inset-bottom))] max-sm:[&:not(:has(~*))]:pb-[max(1.5rem,env(safe-area-inset-bottom))]",
      !whole && "overflow-y-hidden",
    );
    // Base UI's Content, in which a mouse marks text and doesn't drag.
    const content = usePart("div", "bottom-sheet-body", classes, props, body.ref, {
      ...body.bodyProps,
    });
    return <BaseDrawer.Content render={content} />;
  },
);

export type BottomSheetFooterProps = PartProps<"div">;

/** Actions, always at the bottom of what can be seen, stacked on small screens with the main action on top. */
export const BottomSheetFooter = forwardRef<HTMLElement, BottomSheetFooterProps>(
  function BottomSheetFooter(props, ref) {
    const { sheet } = useContext(SheetContext);
    const { heights, whole } = useContext(HeightsContext);
    const foot = useRef<HTMLElement>(null);
    const least = heights[0]?.height;
    useEffect(() => {
      const popup = sheet.current;
      if (!popup) return;
      // Base UI writes how far the sheet is down to its style, also while a finger drags it, and what
      // is in it can't read those variables. A style written now is drawn in the same frame.
      const follow = () => {
        // It goes away with the sheet.
        if (!foot.current || popup.hasAttribute("data-ending-style")) return;
        const read = (name: string) => px(popup.style.getPropertyValue(name));
        const down = read("--drawer-snap-point-offset") + read("--drawer-swipe-movement-y");
        // Below its lowest height it is on its way out too.
        const most = least === undefined ? 0 : popup.offsetHeight - least;
        const lift = Math.max(0, Math.min(down, most));
        foot.current.style.transform = lift ? `translateY(${-lift}px)` : "";
      };
      follow();
      const styles = new MutationObserver(follow);
      styles.observe(popup, { attributes: true, attributeFilter: ["style"] });
      return () => styles.disconnect();
    }, [sheet, least]);
    const classes = cn(
      dialogClasses.footer,
      frame.foot,
      // Clear of the bar at the bottom of a phone without a home button.
      "relative z-10 bg-popover pb-[max(1.5rem,env(safe-area-inset-bottom))] max-sm:pb-[max(1rem,env(safe-area-inset-bottom))]",
      // In step with the sheet, or it would leave its place on the way.
      "transition-transform duration-250 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none in-data-starting-style:transition-none in-data-swiping:transition-none",
      // The body goes on under it.
      !whole && frame.footDivided,
    );
    return usePart(
      "div",
      "bottom-sheet-footer",
      classes,
      props,
      useMergedRefs<HTMLElement>(foot, ref),
    );
  },
);

export type BottomSheetTitleProps = BaseDrawer.Title.Props;

/** The sheet's heading and its accessible name. */
export const BottomSheetTitle = forwardRef<HTMLHeadingElement, BottomSheetTitleProps>(
  function BottomSheetTitle({ className, ...props }, ref) {
    return (
      <BaseDrawer.Title
        ref={ref}
        data-slot="bottom-sheet-title"
        className={mergeClassName(dialogClasses.title, className)}
        {...props}
      />
    );
  },
);

export type BottomSheetDescriptionProps = BaseDrawer.Description.Props;

/** What a screen reader reads after the sheet's name. A paragraph: for a list or several paragraphs, pass `render={<div />}`. */
export const BottomSheetDescription = forwardRef<HTMLParagraphElement, BottomSheetDescriptionProps>(
  function BottomSheetDescription({ className, ...props }, ref) {
    return (
      <BaseDrawer.Description
        ref={ref}
        data-slot="bottom-sheet-description"
        className={mergeClassName(dialogClasses.description, className)}
        {...props}
      />
    );
  },
);

export type BottomSheetCloseProps = BaseDrawer.Close.Props;

/** Closes the sheet. It has no classes of its own: render a Button through `render`. */
export const BottomSheetClose = forwardRef<HTMLButtonElement, BottomSheetCloseProps>(
  function BottomSheetClose(props, ref) {
    return <BaseDrawer.Close ref={ref} data-slot="bottom-sheet-close" {...props} />;
  },
);

export type BottomSheetSwipeAreaProps = BaseDrawer.SwipeArea.Props;

/** A strip along the bottom of the screen from which a swipe upwards opens the sheet. Goes into BottomSheet, and needs a trigger beside it for those who don't swipe. */
export const BottomSheetSwipeArea = forwardRef<HTMLDivElement, BottomSheetSwipeAreaProps>(
  function BottomSheetSwipeArea({ className, ...props }, ref) {
    return (
      <BaseDrawer.SwipeArea
        ref={ref}
        data-slot="bottom-sheet-swipe-area"
        className={mergeClassName("fixed inset-x-0 bottom-0 z-40 h-6 touch-pan-x", className)}
        {...props}
      />
    );
  },
);
