"use client";

import { Toast as BaseToast, type ToastManagerAddOptions } from "@base-ui/react/toast";
import { cn } from "cn";
import { LoaderCircleIcon, XIcon } from "lucide-react";
import {
  type FocusEvent,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  type Touch,
  type TouchEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { useThemeScope } from "../../hooks/use-theme-scope.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { statusChip, statusClasses, statusIcons } from "../../lib/status-styles.js";

/** Where the toasts stack. */
export type ToastPosition =
  "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";

type SwipeDirections = NonNullable<BaseToast.Root.Props["swipeDirection"]>;

// Tailwind only writes the classes it finds spelled out, so every position is a literal. The negative
// margin and the padding cancel out: they widen the box, to the edges of a narrow screen and no further,
// so that its scrollbar stays on screen.
const positionClasses: Record<ToastPosition, string> = {
  "top-left": "left-4 -ml-4 flex-col px-4 sm:left-6 sm:-ml-6 sm:pr-8 sm:pl-6",
  "top-center": "left-1/2 flex-col -translate-x-1/2 px-4 sm:px-8",
  "top-right": "right-4 -mr-4 flex-col px-4 sm:right-6 sm:-mr-6 sm:pr-6 sm:pl-8",
  "bottom-left": "left-4 -ml-4 flex-col-reverse px-4 sm:left-6 sm:-ml-6 sm:pr-8 sm:pl-6",
  "bottom-center": "left-1/2 flex-col-reverse -translate-x-1/2 px-4 sm:px-8",
  "bottom-right": "right-4 -mr-4 flex-col-reverse px-4 sm:right-6 sm:-mr-6 sm:pr-6 sm:pl-8",
};

/**
 * A toast enters 8px in from the edge its stack sits against. The newest comes first in the DOM: at the
 * bottom of the screen that is the lowest, so it is raised, or the next one's shadow falls on its face.
 */
const enterClasses: Record<ToastPosition, string> = {
  "top-left": "data-starting-style:-translate-y-2",
  "top-center": "data-starting-style:-translate-y-2",
  "top-right": "data-starting-style:-translate-y-2",
  "bottom-left": "z-[calc(100-var(--toast-index))] data-starting-style:translate-y-2",
  "bottom-center": "z-[calc(100-var(--toast-index))] data-starting-style:translate-y-2",
  "bottom-right": "z-[calc(100-var(--toast-index))] data-starting-style:translate-y-2",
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
    // Presses go through it, so that the page beside the toasts stays in use.
    "pointer-events-none fixed inset-y-4 z-60 flex w-[calc(100vw-2rem)] gap-2 overflow-y-auto overflow-x-hidden outline-none sm:inset-y-6 sm:w-90",
    // A box that scrolls clips on every side. This gives the shadow room outside the width and height
    // above, and keeps a toast that takes focus out of that room, part of which is off the screen.
    "-my-11 box-content scroll-py-11 py-11",
    // F6 puts focus on this box, which has no edge of its own to mark: its toasts show the ring.
    "[&:focus-visible>[data-slot=toast]]:outline-hidden [&:focus-visible>[data-slot=toast]]:ring-[3px] [&:focus-visible>[data-slot=toast]]:ring-ring",
    thinScrollbar,
  ].join(" "),
  root: [
    "pointer-events-auto relative flex w-full shrink-0 items-start gap-3 rounded-lg border border-border bg-popover p-4 pe-12 text-popover-foreground",
    popupClasses.shadow,
    "focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring",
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
    "-m-1 flex min-h-0 flex-col gap-1 overflow-y-auto rounded-sm p-1 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring",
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
  close: cn(
    buttonVariants({ variant: "ghost", size: "icon" }),
    "absolute end-3 top-3.5 size-7 text-muted-foreground hover:text-foreground",
  ),
};

type Status = "info" | "success" | "warning" | "error";
/** `high` toasts are read at once, by Alerts. */
type ToastData = { high: boolean };
type ToastItem = BaseToast.Root.ToastObject<ToastData>;
type AddOptions = ToastManagerAddOptions<ToastData>;

const manager = BaseToast.createToastManager<ToastData>();
let mountedToasters = 0;
let nextId = 0;
/** The toast whose action is running, until a call shows another in its place. */
let acting: string | undefined;
/** Calls made while no Toaster is mounted, oldest first, each with its id. */
let pending: (AddOptions & { id: string })[] = [];

function newId(): string {
  return `glowyx-toast-${++nextId}`;
}

function add(options: AddOptions & { id: string }): string {
  const { id } = options;
  const entry = options;
  if (id === acting) acting = undefined;
  if (mountedToasters > 0) {
    manager.add(entry);
  } else {
    const index = pending.findIndex((queued) => queued.id === id);
    if (index === -1) pending.push(entry);
    else pending[index] = entry;
  }
  return id;
}

function dismiss(id?: string): void {
  pending = id === undefined ? [] : pending.filter((entry) => entry.id !== id);
  manager.close(id);
}

export interface ToastOptions {
  /** A line of detail under the title. Given an Error, it shows its message. */
  description?: ReactNode | Error | undefined;
  /** A button that runs `onClick` once, then closes the toast. The toast waits for it: see `timeout`. */
  action?: { label: ReactNode; onClick: () => void } | undefined;
  /**
   * Milliseconds before it goes away. 0 keeps it until it is closed. Default: 0 with an `action`,
   * so that everyone has the time to reach it, and otherwise the Toaster's.
   */
  timeout?: number | undefined;
  /** `"high"` is read at once. Default `"low"`, and `"high"` for `toast.error`. */
  priority?: "low" | "high" | undefined;
  /** Showing a toast with an id that is already showing replaces it in place. */
  id?: string | undefined;
  /** Called when it closes: by its button, its action, a swipe, its timeout or `toast.dismiss`. */
  onClose?: (() => void) | undefined;
}

export interface ToastPromiseMessages<T> {
  /** The title while the promise is pending. */
  loading: ReactNode;
  /** The title once it resolves, or a function that makes it from the value. */
  success: ReactNode | ((value: T) => ReactNode);
  /** The title once it rejects, or a function that makes it from the reason. Given an Error, it shows its message. */
  error: ReactNode | Error | ((error: unknown) => ReactNode | Error);
}

// Not exported: `typeof toast` says the same, and `Toast` would read as the type of one toast.
interface ToastFunction {
  /** Shows a toast and returns its id. Given an Error as its title, it shows the error's message. */
  (title: ReactNode | Error, options?: ToastOptions): string;
  info(title: ReactNode | Error, options?: ToastOptions): string;
  success(title: ReactNode | Error, options?: ToastOptions): string;
  warning(title: ReactNode | Error, options?: ToastOptions): string;
  /** An error is read at once, over what a screen reader is saying. */
  error(title: ReactNode | Error, options?: ToastOptions): string;
  /**
   * Shows loading, then the outcome in its place, or as a new toast if the loading one was closed.
   * Returns the promise it was given.
   */
  promise<T>(promise: Promise<T>, messages: ToastPromiseMessages<T>): Promise<T>;
  /** Closes one toast, or every toast when given no id. */
  dismiss(id?: string): void;
}

/**
 * React can't render an Error, and `.catch((e) => toast.error(e))` type-checks: its message is what to
 * show. So is that of anything else thrown that has one, such as the JSON of a failed request.
 */
function text(content: ReactNode | Error): ReactNode {
  const { message } = (content ?? {}) as { message?: unknown };
  return typeof message === "string" ? message : (content as ReactNode);
}

/** The second press of a double click. By then the next toast may have moved under the pointer. */
function isRepeatClick(event: { detail: number }): boolean {
  return event.detail > 1;
}

function show(
  title: ReactNode | Error,
  { action, description, id = newId(), priority, ...options }: ToastOptions = {},
  type?: Status,
): string {
  // The toast can still be pressed while it fades.
  let ran = false;
  const shown = text(title);
  return add({
    // A failure without a message would be a red box with nothing in it, and nothing to read out.
    title: type === "error" && (shown ?? "") === "" ? "Error" : shown,
    type,
    // Base UI merges a call with the id of a toast on screen into that toast. Each option starts
    // at its default, so the call replaces the toast and keeps nothing it leaves out.
    description: text(description),
    onClose: undefined,
    actionProps: undefined,
    ...options,
    // Undefined leaves it to the Toaster.
    timeout: options.timeout ?? (action ? 0 : undefined),
    // Not Base UI's own `priority`: see Alerts.
    data: { high: (priority ?? (type === "error" ? "high" : "low")) === "high" },
    id,
    // Pressing the action runs it once, then closes the toast.
    ...(action && {
      actionProps: {
        children: action.label,
        onClick: (event) => {
          if (ran || isRepeatClick(event)) return;
          ran = true;
          acting = id;
          try {
            action.onClick();
          } finally {
            // An action that throws must not leave a button that does nothing. One that shows its
            // outcome with this toast's id has replaced the toast already.
            if (acting === id) dismiss(id);
            acting = undefined;
          }
        },
      },
    }),
  });
}

function resolve<A, T>(message: T | ((arg: A) => T), arg: A): T {
  return typeof message === "function" ? (message as (arg: A) => T)(arg) : message;
}

/** Shows a toast and returns its id. `<Toaster />` must be rendered somewhere to show it. */
export const toast: ToastFunction = Object.assign(
  (title: ReactNode | Error, options?: ToastOptions) => show(title, options),
  {
    info: (title: ReactNode | Error, options?: ToastOptions) => show(title, options, "info"),
    success: (title: ReactNode | Error, options?: ToastOptions) => show(title, options, "success"),
    warning: (title: ReactNode | Error, options?: ToastOptions) => show(title, options, "warning"),
    error: (title: ReactNode | Error, options?: ToastOptions) => show(title, options, "error"),
    promise<T>(promise: Promise<T>, messages: ToastPromiseMessages<T>): Promise<T> {
      const id = add({ title: messages.loading, type: "loading", id: newId() });
      // The outcome is shown with the loading toast's id: it replaces that toast while it is on
      // screen, and shows as a toast again once it has been closed.
      promise.then(
        (value) => {
          let title: ReactNode;
          try {
            title = resolve(messages.success, value);
          } catch (error) {
            // Nothing to show, and nothing left to wait for.
            dismiss(id);
            throw error;
          }
          show(title, { id }, "success");
        },
        (reason: unknown) => {
          let title: ReactNode | Error;
          try {
            title = resolve(messages.error, reason);
          } finally {
            show(title, { id }, "error");
          }
        },
      );
      return promise;
    },
    dismiss,
  },
);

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

function ToastIcon({ type }: { type?: string | undefined }) {
  if (type === "loading") {
    return (
      <span
        data-slot="toast-icon"
        aria-hidden="true"
        className={cn(statusChip, statusClasses.default)}
      >
        <LoaderCircleIcon
          data-slot="toast-spinner"
          className="animate-spin motion-reduce:animate-none"
        />
      </span>
    );
  }
  if (type !== "info" && type !== "success" && type !== "warning" && type !== "error") return null;
  const StatusIcon = statusIcons[type];
  return (
    <span data-slot="toast-icon" aria-hidden="true" className={cn(statusChip, statusClasses[type])}>
      <StatusIcon />
    </span>
  );
}

/** The title and the description. While they are taller than their box, it joins the Tab order. */
function ToastText() {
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
      <BaseToast.Title data-slot="toast-title" className={toastClasses.title} />
      <BaseToast.Description data-slot="toast-description" className={toastClasses.description} />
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

function ToastList({ position, closeLabel }: { position: ToastPosition; closeLabel: string }) {
  const { toasts } = BaseToast.useToastManager<ToastData>();
  const touchScroll = useTouchScroll(swipeDirections[position].length > 1);
  const keptFocus = useKeptFocus(toasts);
  return toasts.map((item) => (
    <BaseToast.Root
      key={item.id}
      toast={item}
      swipeDirection={swipeDirections[position]}
      // Alerts reads a high-priority toast. Off, so that the region around this one doesn't read it
      // a second time.
      {...(item.data?.high && { role: "alertdialog", "aria-live": "off" })}
      {...touchScroll}
      {...keptFocus}
      data-slot="toast"
      className={`${toastClasses.root} ${enterClasses[position]}`}
    >
      <ToastIcon type={item.type} />
      <BaseToast.Content data-slot="toast-content" className={toastClasses.content}>
        <ToastText />
        <BaseToast.Action
          data-slot="toast-action"
          className={toastClasses.action}
          onMouseDown={keepFocus}
          onKeyDown={ignoreHeldEnter}
        />
      </BaseToast.Content>
      <BaseToast.Close
        data-slot="toast-close"
        aria-label={closeLabel}
        // Base UI hides it until focus or the pointer is in the stack: it expects a pile that opens
        // then, and ours is always open. Undefined undoes it.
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
    </BaseToast.Root>
  ));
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
  useEffect(() => {
    mountedToasters++;
    const queued = pending;
    pending = [];
    for (const entry of queued) manager.add(entry);
    return () => {
      mountedToasters--;
    };
  }, []);
  return (
    <BaseToast.Provider toastManager={manager} limit={limit} timeout={timeout}>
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
          <ToastList position={position} closeLabel={closeLabel} />
          <Alerts />
        </BaseToast.Viewport>
      </BaseToast.Portal>
    </BaseToast.Provider>
  );
});
