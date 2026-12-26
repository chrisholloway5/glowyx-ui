"use client";

import { Toast as BaseToast } from "@base-ui/react/toast";
import { cn } from "cn";
import { LoaderCircleIcon, XIcon } from "lucide-react";
import {
  type CSSProperties,
  type FocusEvent,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type Touch,
  type TouchEvent,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useThemeScope } from "../../hooks/use-theme-scope.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { type Status, statusChip, statusClasses, statusIcons } from "../../lib/status-styles.js";
import {
  connectToaster,
  isRepeatClick,
  ToastClockContext,
  type ToastData,
  type ToastProgressCell,
  toastManager,
} from "../../lib/toast-store.js";
import { quietButtonsOnSolid, toneChipOnSolid, toneSurfaces } from "../../lib/tone-styles.js";
import { Progress } from "./progress.js";
import { ToastTimer } from "./toast-extras.js";

/** Where the toasts stack. */
export type ToastPosition =
  "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";

type SwipeDirections = NonNullable<BaseToast.Root.Props["swipeDirection"]>;

// Tailwind only writes the classes it finds spelled out, so every position is a literal. The negative
// margin and the padding cancel out: they widen the box, to the edges of a narrow screen and no further,
// so that its scrollbar stays on screen.
const positionClasses: Record<ToastPosition, string> = {
  "top-left":
    "left-(--glowyx-toast-edge,--spacing(4)) -ml-4 flex-col px-4 sm:left-(--glowyx-toast-edge,--spacing(6)) sm:-ml-6 sm:pr-8 sm:pl-6",
  "top-center": "left-1/2 flex-col -translate-x-1/2 px-4 sm:px-8",
  "top-right":
    "right-(--glowyx-toast-edge,--spacing(4)) -mr-4 flex-col px-4 sm:right-(--glowyx-toast-edge,--spacing(6)) sm:-mr-6 sm:pr-6 sm:pl-8",
  "bottom-left":
    "left-(--glowyx-toast-edge,--spacing(4)) -ml-4 flex-col-reverse px-4 sm:left-(--glowyx-toast-edge,--spacing(6)) sm:-ml-6 sm:pr-8 sm:pl-6",
  "bottom-center": "left-1/2 flex-col-reverse -translate-x-1/2 px-4 sm:px-8",
  "bottom-right":
    "right-(--glowyx-toast-edge,--spacing(4)) -mr-4 flex-col-reverse px-4 sm:right-(--glowyx-toast-edge,--spacing(6)) sm:-mr-6 sm:pr-6 sm:pl-8",
};

/**
 * A toast enters 8px in from the edge its stack sits against. The newest comes first in the DOM: at the
 * bottom of the screen that is the lowest, so it is raised, or the next one's shadow falls on its face.
 */
const enterClasses: Record<ToastPosition, string> = {
  "top-left": "data-starting-style:-translate-y-(--glowyx-travel-md,8px)",
  "top-center": "data-starting-style:-translate-y-(--glowyx-travel-md,8px)",
  "top-right": "data-starting-style:-translate-y-(--glowyx-travel-md,8px)",
  "bottom-left":
    "z-[calc(100-var(--toast-index))] data-starting-style:translate-y-(--glowyx-travel-md,8px)",
  "bottom-center":
    "z-[calc(100-var(--toast-index))] data-starting-style:translate-y-(--glowyx-travel-md,8px)",
  "bottom-right":
    "z-[calc(100-var(--toast-index))] data-starting-style:translate-y-(--glowyx-travel-md,8px)",
};

const swipeDirections: Record<ToastPosition, SwipeDirections> = {
  "top-left": ["up", "left"],
  "top-center": ["up"],
  "top-right": ["up", "right"],
  "bottom-left": ["down", "left"],
  "bottom-center": ["down"],
  "bottom-right": ["down", "right"],
};

// Not to be taken for the page's own scrollbar, which may be right beside it.
const thinScrollbar = "[scrollbar-color:var(--input)_transparent] [scrollbar-width:thin]";

const toastClasses = {
  viewport: [
    // As high as the screen, less its margins, wherever a caller moves its edges: a taller stack scrolls.
    // The width holds its own limit: as a max-w- behind sm: it would win over the caller's.
    // Presses go through it, so that the page beside the toasts stays in use.
    "pointer-events-none fixed inset-y-(--glowyx-toast-edge,--spacing(4)) z-60 flex w-[calc(100vw-2*var(--glowyx-toast-edge,1rem))] gap-(--glowyx-toast-gap,--spacing(2)) overflow-y-auto overflow-x-hidden outline-none sm:inset-y-(--glowyx-toast-edge,--spacing(6)) sm:w-[min(var(--glowyx-toast-width,--spacing(90)),calc(100vw-2*var(--glowyx-toast-edge,1.5rem)))]",
    // Above the bars at the lower edge of the window, fixed ones and those that stick there for a while.
    // Not beyond half of a low window, where the toasts would have no room left.
    "bottom-[calc(var(--glowyx-toast-edge,--spacing(4))+min(50vh,max(var(--glowyx-inset-bottom,0px),var(--glowyx-covered-bottom,0px))))] sm:bottom-[calc(var(--glowyx-toast-edge,--spacing(6))+min(50vh,max(var(--glowyx-inset-bottom,0px),var(--glowyx-covered-bottom,0px))))]",
    // A box that scrolls clips on every side. This gives the shadow room outside the width and height
    // above, and keeps a toast that takes focus out of that room, part of which is off the screen.
    "-my-11 box-content scroll-py-11 py-11",
    // F6 puts focus on this box, which has no edge of its own to mark: its toasts show the ring.
    "[&:focus-visible_[data-slot=toast]]:outline-hidden [&:focus-visible_[data-slot=toast]]:ring-(length:--glowyx-ring-width,3px) [&:focus-visible_[data-slot=toast]]:ring-ring",
    thinScrollbar,
  ].join(" "),
  root: [
    "pointer-events-auto relative flex w-full shrink-0 items-start gap-3 rounded-(--glowyx-toast-radius,var(--glowyx-radius-popup,--theme(--radius-lg))) border-(length:--glowyx-line,1px) border-border bg-popover p-(--glowyx-toast-pad,--spacing(4)) pe-12 text-popover-foreground",
    "shadow-[shadow:var(--glowyx-toast-shadow,var(--glowyx-shadow-popup,var(--popup-shadow,0_12px_32px_oklch(0.18_0.02_265_/_0.2))))]",
    "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
    "data-limited:hidden",
    // The slide uses the `translate` property and the swipe uses `transform`, so the
    // transition never animates a swipe that follows the finger.
    "transition-[opacity,translate] duration-150 ease-out motion-reduce:transition-none data-swiping:transition-none",
    "data-ending-style:opacity-0 data-starting-style:opacity-0",
    "[transform:translate(var(--toast-swipe-movement-x,0px),var(--toast-swipe-movement-y,0px))]",
  ].join(" "),
  content: "flex max-h-[50dvh] min-w-0 flex-1 flex-col gap-1",
  // A long message scrolls here, so the buttons stay in view. The margin and the padding cancel out:
  // they leave room for the focus ring of a link at the edge.
  text: [
    "-m-1 flex min-h-0 flex-col gap-1 overflow-y-auto rounded-sm p-1 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
    thinScrollbar,
    // While it overflows it is a Tab stop, and its last line fades: a scrollbar may be hidden until it
    // is used. The padding ends the text above the fade. Not with focus: a mask cuts the ring off too.
    "[&[tabindex]]:pb-8 [&[tabindex]:not(:focus-visible)]:[mask-image:linear-gradient(to_top,transparent,#000_2rem)] forced-colors:[mask-image:none]!",
  ].join(" "),
  // A long URL or id breaks to fit the column, which min-w-0 lets shrink below the word's width. The
  // title's line is as high as the icon.
  title: "wrap-break-word font-medium text-sm leading-6",
  description: "wrap-break-word text-muted-foreground text-sm",
  // A long label wraps, so that all of it can be read.
  action: cn(
    buttonVariants({ variant: "outline", size: "sm" }),
    "mt-2 h-auto min-h-8 max-w-full self-start whitespace-normal py-1 text-start",
  ),
  secondary: cn(
    buttonVariants({ variant: "ghost", size: "sm" }),
    "h-auto min-h-8 max-w-full whitespace-normal py-1 text-start",
  ),
  close: cn(
    buttonVariants({ variant: "ghost", size: "icon" }),
    "absolute end-3 top-3.5 size-7 text-muted-foreground hover:text-foreground",
  ),
  // The two quieter greys, the bar and the line are made for a popover's surface.
  solid: [
    "[&_[data-slot=toast-description]]:text-inherit [&_[data-slot=toast-figure]]:text-inherit [&_[data-slot=toast-text]]:[--ring:currentColor]",
    "[&_[data-slot=progress-track]]:bg-current/25 [&_[data-slot=progress-indicator]]:bg-current forced-colors:[&_[data-slot=progress-indicator]]:bg-[Highlight] [&>[data-slot=toast-timer]]:text-current/60",
    quietButtonsOnSolid,
  ].join(" "),
};

/**
 * A pile: every toast hangs from the edge, and only moves, so that one that comes or goes pushes no
 * other. Closed, each looks out 8px behind the one before it and is as high as the newest, whose words
 * alone are seen. Open, they stand as in a list. The newest has the same place in both.
 */
const pile = {
  // It takes no room by itself, since what is in it hangs. Open, the viewport has to know how far to scroll.
  box: "relative h-(--toast-frontmost-height) w-full shrink-0 [[data-expanded]>&]:h-(--glowyx-toast-pile-height)",
  root: [
    "absolute inset-x-0 z-[calc(100-var(--toast-index))]",
    "h-[var(--toast-frontmost-height,var(--toast-height))] overflow-hidden data-expanded:h-(--toast-height) data-expanded:overflow-visible",
    "[translate:0_calc(var(--glowyx-toast-way)*var(--toast-index)*8px)] data-expanded:[translate:0_calc(var(--glowyx-toast-way)*(var(--toast-offset-y)+var(--toast-index)*8px))]",
    "[scale:calc(1-var(--toast-index)*0.05)] data-expanded:[scale:1]",
    "data-starting-style:[translate:0_calc(var(--glowyx-toast-way)*-1*var(--glowyx-travel-md,8px))]!",
    "transition-[opacity,translate,scale,height] [&>*]:transition-opacity motion-reduce:[&>*]:transition-none",
    // The gap to the newer one belongs to the toast. Or the pointer would fall through it, and close the
    // pile that it has just opened.
    "data-expanded:after:absolute data-expanded:after:inset-x-0 data-expanded:after:h-2",
  ].join(" "),
  top: "top-0 origin-bottom [--glowyx-toast-way:1] data-expanded:after:bottom-full",
  bottom: "bottom-0 origin-top [--glowyx-toast-way:-1] data-expanded:after:top-full",
  behind: "not-data-expanded:[&>*]:opacity-0",
  // Of a pile of ten, three are enough to see that it is one.
  deep: "not-data-expanded:opacity-0",
};

export { type ToastOptions, type ToastPromiseMessages, toast } from "../../lib/toast-store.js";

type ToastItem = BaseToast.Root.ToastObject<ToastData>;

/**
 * A pointer press on a toast's button must not move focus. An open Popover or non-modal Dialog that
 * focus has left no longer returns it when it closes, and a closing toast would drop focus to the page.
 * Keyboard focus is unchanged.
 */
function keepFocus(event: { preventDefault(): void }) {
  event.preventDefault();
}

/**
 * Enter presses a button when it goes down, and again and again while it is held. A toast's button
 * closes the toast, so focus moves on: without this, the rest would press whatever it moved to.
 */
function ignoreHeldEnter({ key, repeat, currentTarget }: KeyboardEvent) {
  if (key !== "Enter" || repeat) return;
  const page = currentTarget.ownerDocument;
  const onKeyDown = (event: globalThis.KeyboardEvent) => {
    if (event.repeat) event.preventDefault();
    else page.removeEventListener("keydown", onKeyDown, true);
  };
  page.addEventListener("keydown", onKeyDown, true);
}

function ToastIcon({ item, solid }: { item: ToastItem; solid: boolean }) {
  const { type, data } = item;
  const icon = data?.icon;
  if (icon === null || icon === false) return null;
  const chips = solid ? toneChipOnSolid : statusClasses;
  if (type === "loading") {
    return (
      <span data-slot="toast-icon" aria-hidden="true" className={cn(statusChip, chips.default)}>
        {icon ?? (
          <LoaderCircleIcon
            data-slot="toast-spinner"
            className="animate-spin motion-reduce:animate-none"
          />
        )}
      </span>
    );
  }
  const status = statusOf(type);
  if (status !== "default") {
    const StatusIcon = statusIcons[status];
    return (
      <span data-slot="toast-icon" aria-hidden="true" className={cn(statusChip, chips[status])}>
        {icon ?? <StatusIcon />}
      </span>
    );
  }
  return icon === undefined ? null : (
    <span
      data-slot="toast-icon"
      aria-hidden="true"
      // As high as the title's line, so that a small icon stands beside its middle.
      className="flex min-h-6 shrink-0 items-center justify-center [&>svg:not([class*='size-'])]:size-5"
    >
      {icon}
    </span>
  );
}

function statusOf(type: string | undefined): Status {
  return type === "info" || type === "success" || type === "warning" || type === "error"
    ? type
    : "default";
}

const useProgress = (cell: ToastProgressCell) =>
  useSyncExternalStore(cell.subscribe, cell.get, cell.get);

const percentOf = (value: number) =>
  Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;

/** The figure at the end of the title's line. Hidden from screen readers: the bar has it. */
function ToastFigure({ cell }: { cell: ToastProgressCell }) {
  const { value } = useProgress(cell);
  if (value === null) return null;
  return (
    <span
      data-slot="toast-figure"
      aria-hidden="true"
      className="shrink-0 text-muted-foreground text-sm tabular-nums leading-6"
    >
      {/* Rounded down: 99.6% isn't done. */}
      {new Intl.NumberFormat(undefined, { style: "percent" }).format(
        Math.floor(percentOf(value)) / 100,
      )}
    </span>
  );
}

/** Says nothing by itself when it changes, or a screen reader would talk through the whole upload. */
function ToastDetail({ cell }: { cell: ToastProgressCell }) {
  return (
    <BaseToast.Description
      data-slot="toast-description"
      aria-live="off"
      className={toastClasses.description}
    >
      {useProgress(cell).description}
    </BaseToast.Description>
  );
}

function ToastBar({ cell, titleId }: { cell: ToastProgressCell; titleId: string }) {
  const { value } = useProgress(cell);
  return (
    <Progress
      value={value === null ? null : Math.floor(percentOf(value))}
      aria-labelledby={titleId}
      aria-live="off"
      className="mt-2 mb-1 shrink-0 [&_[data-slot=progress-track]]:h-1"
    />
  );
}

/** The title and the description. While they are taller than their box, it joins the Tab order. */
function ToastText({ cell, titleId }: { cell: ToastProgressCell | undefined; titleId: string }) {
  const text = useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = useState(false);
  useEffect(() => {
    const box = text.current;
    if (!box) return;
    const measure = () => setOverflows(box.scrollHeight > box.clientHeight);
    measure();
    // Not every environment has ResizeObserver (jsdom, for one): the first measure still stands.
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      ref={text}
      data-slot="toast-text"
      tabIndex={overflows ? 0 : undefined}
      className={toastClasses.text}
    >
      {cell ? (
        <>
          <div data-slot="toast-title-row" className="flex items-start justify-between gap-3">
            <BaseToast.Title
              id={titleId}
              data-slot="toast-title"
              className={cn(toastClasses.title, "min-w-0")}
            />
            <ToastFigure cell={cell} />
          </div>
          <ToastDetail cell={cell} />
        </>
      ) : (
        <>
          <BaseToast.Title data-slot="toast-title" className={toastClasses.title} />
          <BaseToast.Description
            data-slot="toast-description"
            className={toastClasses.description}
          />
        </>
      )}
    </div>
  );
}

/** Whether `box` has more to show to a finger that moves down, or up. */
function hasMore(box: Element, down: boolean): boolean {
  const hidden = box.scrollHeight - box.clientHeight;
  // A stack at the bottom of the screen starts at its end, and scrolls from 0 to -hidden.
  const reversed = getComputedStyle(box).flexDirection === "column-reverse";
  const above = reversed ? hidden + box.scrollTop : box.scrollTop;
  return down ? above > 1 : hidden - above > 1;
}

/**
 * Lets a finger scroll the toasts. Base UI keeps every touch on a toast for its swipe, and stops the
 * browser from scrolling with it, in a listener on the toast itself. These handlers run before that
 * one: a touch that starts out up or down, over something that scrolls, never gets there. Toasts that
 * can only be swiped up or down (`sideways` is false) still are, once there is no more to scroll to.
 */
function useTouchScroll(sideways: boolean) {
  const touch = useRef<{ x: number; y: number; scrolls?: boolean }>({ x: 0, y: 0 });
  return {
    onTouchStartCapture(event: TouchEvent) {
      const { clientX: x, clientY: y } = event.touches[0] as Touch;
      touch.current = { x, y };
    },
    onTouchMoveCapture(event: TouchEvent<HTMLElement>) {
      const { x, y, scrolls } = touch.current;
      if (scrolls === undefined) {
        const { clientX, clientY } = event.touches[0] as Touch;
        const boxes = [
          (event.target as Element).closest("[data-slot=toast-text]"),
          event.currentTarget.closest("[data-slot=toast-viewport]"),
        ];
        touch.current.scrolls =
          Math.abs(clientY - y) > Math.abs(clientX - x) &&
          boxes.some(
            (box) =>
              box !== null &&
              (hasMore(box, clientY > y) || (sideways && hasMore(box, clientY <= y))),
          );
      }
      if (touch.current.scrolls) event.stopPropagation();
    },
  };
}

/**
 * Keeps focus in a toast that is replaced while its button, or a link in it, has focus and goes. Focus
 * would fall to the page without a blur, and Base UI, which takes it to be still in the toasts, would
 * keep every one of them from timing out.
 */
function useKeptFocus(toasts: ToastItem[]) {
  const focused = useRef<HTMLElement | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a toast's content only goes when they change
  useEffect(() => {
    const toast = focused.current;
    if (!toast || toast.ownerDocument.activeElement !== toast.ownerDocument.body) return;
    focused.current = null;
    toast.focus();
  }, [toasts]);
  return {
    onFocus(event: FocusEvent<HTMLElement>) {
      focused.current = event.currentTarget;
    },
    onBlur() {
      focused.current = null;
    },
  };
}

/** Whether the window has the focus, as Base UI sees it: without it the toasts' clocks stand still. */
function useWindowFocus(): boolean {
  const [focused, setFocused] = useState(true);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Both are also heard for the elements in the page. The window's own focus comes from nowhere.
    const onBlur = (event: Event) => {
      if (event.target !== window) return;
      clearTimeout(timer);
      setFocused(false);
    };
    const onFocus = (event: globalThis.FocusEvent) => {
      if (event.relatedTarget) return;
      clearTimeout(timer);
      timer = setTimeout(() => setFocused(true));
    };
    window.addEventListener("blur", onBlur, true);
    window.addEventListener("focus", onFocus, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("blur", onBlur, true);
      window.removeEventListener("focus", onFocus, true);
    };
  }, []);
  return focused;
}

/** The second button, for which Base UI has no part. */
function SecondaryAction({ item, solid }: { item: ToastItem; solid: boolean }) {
  const button = item.data?.secondary;
  if (!button) return null;
  return (
    <button
      type="button"
      data-slot="toast-secondary-action"
      data-variant={solid ? "ghost" : undefined}
      className={toastClasses.secondary}
      onMouseDown={keepFocus}
      onKeyDown={ignoreHeldEnter}
      onClick={(event: MouseEvent) => {
        if (!isRepeatClick(event)) button.onClick();
      }}
    >
      {button.label}
    </button>
  );
}

interface ToastListProps {
  position: ToastPosition;
  closeLabel: string;
  appearance: "card" | "solid";
  stack: "list" | "pile";
  timeout: number;
}

interface ToastCardProps {
  item: ToastItem;
  solid: boolean;
  closeLabel: string;
}

/** What is in a toast. */
function ToastCard({ item, solid, closeLabel }: ToastCardProps) {
  const { progress: cell, secondary, dismissible = true, inline } = item.data ?? {};
  const titleId = useId();
  const action = (
    <BaseToast.Action
      data-slot="toast-action"
      data-variant={solid ? "outline" : undefined}
      className={
        inline || secondary
          ? cn(toastClasses.action, inline ? "-my-1 ms-auto self-center" : "mt-0")
          : toastClasses.action
      }
      onMouseDown={keepFocus}
      onKeyDown={ignoreHeldEnter}
    />
  );
  return (
    <>
      <ToastIcon item={item} solid={solid} />
      <BaseToast.Content
        data-slot="toast-content"
        className={
          inline
            ? cn(
                toastClasses.content,
                "flex-row flex-wrap items-center gap-x-3 gap-y-2 [&>[data-slot=toast-text]]:flex-[1_1_6rem]",
              )
            : toastClasses.content
        }
      >
        <ToastText cell={cell} titleId={titleId} />
        {cell && <ToastBar cell={cell} titleId={titleId} />}
        {secondary ? (
          <div data-slot="toast-actions" className="mt-2 flex flex-wrap gap-2">
            {action}
            <SecondaryAction item={item} solid={solid} />
          </div>
        ) : (
          action
        )}
      </BaseToast.Content>
      {dismissible && (
        <BaseToast.Close
          data-slot="toast-close"
          data-variant={solid ? "ghost" : undefined}
          aria-label={closeLabel}
          // Base UI hides it until focus or the pointer is in the stack: it expects a pile that opens
          // then, and a list is always open. Undefined undoes it.
          aria-hidden={undefined}
          className={toastClasses.close}
          onMouseDown={keepFocus}
          onKeyDown={ignoreHeldEnter}
          onClick={(event) => {
            if (isRepeatClick(event)) event.preventBaseUIHandler();
          }}
        >
          <XIcon aria-hidden="true" />
        </BaseToast.Close>
      )}
      {item.data?.timer && <ToastTimer />}
    </>
  );
}

function ToastList({ position, closeLabel, appearance, stack, timeout }: ToastListProps) {
  const { toasts } = BaseToast.useToastManager<ToastData>();
  const touchScroll = useTouchScroll(swipeDirections[position].length > 1);
  const keptFocus = useKeptFocus(toasts);
  const windowFocused = useWindowFocus();
  const solid = appearance === "solid";
  const piled = stack === "pile";
  const atTop = position.startsWith("top");
  const open = toasts.filter((item) => item.transitionStatus !== "ending" && !item.limited);

  const list = toasts.map((item) => {
    const place = open.indexOf(item);
    const time = item.type === "loading" ? 0 : (item.timeout ?? timeout);
    return (
      <BaseToast.Root
        key={item.id}
        toast={item}
        swipeDirection={item.data?.dismissible === false ? [] : swipeDirections[position]}
        // Alerts reads a high-priority toast. Off, so that the region around this one doesn't read it
        // a second time.
        {...(item.data?.high && { role: "alertdialog", "aria-live": "off" })}
        {...touchScroll}
        {...keptFocus}
        data-slot="toast"
        className={cn(
          toastClasses.root,
          piled
            ? [
                pile.root,
                atTop ? pile.top : pile.bottom,
                place > 0 && pile.behind,
                place > 2 && pile.deep,
              ]
            : enterClasses[position],
          item.data?.dismissible === false && "pe-4",
          solid && [toneSurfaces.solid[statusOf(item.type)], toastClasses.solid],
        )}
        // Its state is the only place where Base UI says whether somebody is with the toasts.
        render={(props, { expanded }) => (
          <ToastClockContext.Provider
            value={
              time > 0
                ? { timeout: time, running: windowFocused && !expanded, turn: item.updateKey ?? 0 }
                : null
            }
          >
            <div {...props} />
          </ToastClockContext.Provider>
        )}
      >
        <ToastCard item={item} solid={solid} closeLabel={closeLabel} />
      </BaseToast.Root>
    );
  });
  if (!piled) return list;
  const heights = open.reduce((sum, { height = 0 }) => sum + height + 8, -8);
  return (
    <div
      data-slot="toast-pile"
      className={pile.box}
      style={{ "--glowyx-toast-pile-height": `${Math.max(0, heights)}px` } as CSSProperties}
    >
      {list}
    </div>
  );
}

/**
 * One toast's words, for a screen reader. Not its title and description themselves: a link in them
 * would be a second Tab stop, which nobody sees, and an id would be in the page twice.
 */
function ToastAlert({ item }: { item: ToastItem }) {
  const [words, setWords] = useState<string[]>([]);
  // Not whenever the toast changes: innerText is another while the limit hides it, and is read again.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the title and description are what it reads
  useEffect(() => {
    const parts = item.ref?.current?.querySelectorAll<HTMLElement>(
      "[data-slot=toast-title], [data-slot=toast-description]",
    );
    // innerText keeps lines apart, where textContent runs them together. jsdom has only the second.
    // biome-ignore lint/performance/useDomNodeTextContent: see above
    const read = Array.from(parts ?? [], (part) => part.innerText ?? part.textContent);
    // After the alert itself is in the page. Set at once, it would also fail the lint rules of React.
    queueMicrotask(() => setWords(read));
  }, [item.ref, item.title, item.description]);
  return (
    <div role="alert" aria-atomic="true" data-slot="toast-alert" className="sr-only">
      <div>{words[0]}</div>
      <div>{words[1]}</div>
    </div>
  );
}

/**
 * Reads the high-priority toasts out, each once, as it arrives. Base UI does so for toasts with its
 * `priority`, but takes its alerts away while focus is in the stack: an error that arrives then goes
 * unread, and every error on screen is read again when focus leaves. It also hides those toasts from
 * screen readers. In the viewport, which an open modal leaves alone, as it does every live region.
 */
function Alerts() {
  const { toasts } = BaseToast.useToastManager<ToastData>();
  return toasts.map((item) => item.data?.high && <ToastAlert key={item.id} item={item} />);
}

export interface ToasterOwnProps extends Pick<BaseToast.Portal.Props, "container"> {
  /** Where the toasts stack. Default `"bottom-right"`. */
  position?: ToastPosition | undefined;
  /**
   * The most toasts on screen at once. The newest show; an older one comes back if a newer one
   * closes before its time is up. Default 3.
   */
  limit?: number | undefined;
  /**
   * Milliseconds before a toast goes away. 0 keeps toasts until they are closed. Default 5000.
   * A toast with an `action` stays until it is used or closed, unless its own `timeout` says otherwise.
   */
  timeout?: number | undefined;
  /**
   * A card with a coloured icon, or one filled with the colour of its status. Default `"card"`.
   */
  appearance?: "card" | "solid" | undefined;
  /**
   * `"list"` shows every toast whole. In a `"pile"` the older ones lie behind the newest until somebody
   * points at them, taps them or comes to them with the keyboard. Default `"list"`.
   */
  stack?: "list" | "pile" | undefined;
  /** The landmark's accessible name. Default `"Notifications"`. */
  label?: string | undefined;
  /** Accessible name of each toast's close button. Default `"Close"`. */
  closeLabel?: string | undefined;
}
export type ToasterProps = ToasterOwnProps & Omit<BaseToast.Viewport.Props, "children">;

/**
 * Shows the toasts `toast()` makes. Render it once, in the root layout. Its ref, `className` and
 * the props that aren't its own go to the viewport, the box that holds the toasts.
 */
export const Toaster = forwardRef<HTMLDivElement, ToasterProps>(function Toaster(
  {
    position = "bottom-right",
    limit = 3,
    timeout = 5000,
    appearance = "card",
    stack = "list",
    label = "Notifications",
    closeLabel = "Close",
    container,
    className,
    onKeyDown,
    ...props
  },
  ref,
) {
  // A child's effects run before its parent's, so the Provider has subscribed by the time this flushes.
  useEffect(connectToaster, []);
  return (
    <BaseToast.Provider toastManager={toastManager} limit={limit} timeout={timeout}>
      <BaseToast.Portal container={container} className={useThemeScope()}>
        <BaseToast.Viewport
          ref={ref}
          aria-label={label}
          {...props}
          // Escape closes the toast that has focus. Heard by the page too, it would also close the
          // Dialog, Drawer or Popover behind the toasts, with what was typed in it.
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (event.key === "Escape") event.stopPropagation();
          }}
          // After the props: an open Dialog, Drawer or Popover knows a press on a toast by it, and
          // stays open.
          data-slot="toast-viewport"
          className={mergeClassName(
            cn(toastClasses.viewport, positionClasses[position]),
            className,
          )}
        >
          <ToastList {...{ position, closeLabel, appearance, stack, timeout }} />
          <Alerts />
        </BaseToast.Viewport>
      </BaseToast.Portal>
    </BaseToast.Provider>
  );
});
