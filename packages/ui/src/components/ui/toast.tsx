"use client";

import { Toast as BaseToast, type ToastManagerAddOptions } from "@base-ui/react/toast";
import { cn } from "cn";
import { LoaderCircleIcon, XIcon } from "lucide-react";
import { forwardRef, type ReactNode, useEffect } from "react";
import { buttonVariants } from "../../lib/button-variants.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { statusChip, statusClasses, statusIcons } from "../../lib/status-styles.js";

/** Where the toasts stack. */
export type ToastPosition =
  "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";

type SwipeDirections = NonNullable<BaseToast.Root.Props["swipeDirection"]>;

// Tailwind only writes the classes it finds spelled out, so every position is a literal.
const positionClasses: Record<ToastPosition, string> = {
  "top-left": "top-4 left-4 flex-col sm:top-6 sm:left-6",
  "top-center": "top-4 left-1/2 flex-col -translate-x-1/2 sm:top-6",
  "top-right": "top-4 right-4 flex-col sm:top-6 sm:right-6",
  "bottom-left": "bottom-4 left-4 flex-col-reverse sm:bottom-6 sm:left-6",
  "bottom-center": "bottom-4 left-1/2 flex-col-reverse -translate-x-1/2 sm:bottom-6",
  "bottom-right": "bottom-4 right-4 flex-col-reverse sm:right-6 sm:bottom-6",
};

/** A toast enters 8px in from the edge its stack sits against. */
const enterClasses: Record<ToastPosition, string> = {
  "top-left": "data-starting-style:-translate-y-2",
  "top-center": "data-starting-style:-translate-y-2",
  "top-right": "data-starting-style:-translate-y-2",
  "bottom-left": "data-starting-style:translate-y-2",
  "bottom-center": "data-starting-style:translate-y-2",
  "bottom-right": "data-starting-style:translate-y-2",
};

const swipeDirections: Record<ToastPosition, SwipeDirections> = {
  "top-left": ["up", "left"],
  "top-center": ["up"],
  "top-right": ["up", "right"],
  "bottom-left": ["down", "left"],
  "bottom-center": ["down"],
  "bottom-right": ["down", "right"],
};

const toastClasses = {
  viewport: "fixed z-60 flex w-[calc(100vw-2rem)] gap-2 outline-none sm:w-90",
  root: [
    "relative flex w-full items-start gap-3 rounded-lg border border-border bg-popover p-4 pe-10 text-popover-foreground",
    popupClasses.shadow,
    "data-limited:hidden",
    // The slide uses the `translate` property and the swipe uses `transform`, so the
    // transition never animates a swipe that follows the finger.
    "transition-[opacity,translate] duration-150 ease-out motion-reduce:transition-none data-swiping:transition-none",
    "data-ending-style:opacity-0 data-starting-style:opacity-0",
    "[transform:translate(var(--toast-swipe-movement-x,0px),var(--toast-swipe-movement-y,0px))]",
  ].join(" "),
  content: "flex min-w-0 flex-1 flex-col gap-1",
  // A long URL or id breaks to fit the column, which min-w-0 lets shrink below the word's width.
  title: "wrap-break-word font-medium text-sm",
  description: "wrap-break-word text-muted-foreground text-sm",
  action: cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-2 self-start"),
  close: cn(
    buttonVariants({ variant: "ghost", size: "icon" }),
    "absolute end-3 top-3 size-7 text-muted-foreground hover:text-foreground",
  ),
};

type Status = "info" | "success" | "warning" | "error";
type AddOptions = ToastManagerAddOptions<object>;

const manager = BaseToast.createToastManager();
let mountedToasters = 0;
let nextId = 0;
/** Calls made while no Toaster is mounted, oldest first, each with its id. */
let pending: (AddOptions & { id: string })[] = [];

function newId(): string {
  return `glowyx-toast-${++nextId}`;
}

function add(options: AddOptions & { id: string }): string {
  const { id } = options;
  const entry = options;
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

/** React can't render an Error, and `.catch((e) => toast.error(e))` type-checks: its message is what to show. */
function text(content: ReactNode | Error): ReactNode {
  return content instanceof Error ? content.message : content;
}

function show(
  title: ReactNode | Error,
  { action, description, id = newId(), ...options }: ToastOptions = {},
  type?: Status,
  priority?: ToastOptions["priority"],
): string {
  // The toast can still be pressed while it fades, so a double click reaches its action twice.
  let ran = false;
  return add({
    title: text(title),
    type,
    // Base UI merges a call with the id of a toast on screen into that toast. Each option starts
    // at its default, so the call replaces the toast and keeps nothing it leaves out.
    description: text(description),
    onClose: undefined,
    actionProps: undefined,
    ...options,
    // Undefined leaves it to the Toaster.
    timeout: options.timeout ?? (action ? 0 : undefined),
    // The status's own priority holds unless the call names one.
    priority: options.priority ?? priority,
    id,
    // Pressing the action runs it once, then closes the toast.
    ...(action && {
      actionProps: {
        children: action.label,
        onClick: () => {
          if (ran) return;
          ran = true;
          action.onClick();
          dismiss(id);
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
    error: (title: ReactNode | Error, options?: ToastOptions) =>
      show(title, options, "error", "high"),
    promise<T>(promise: Promise<T>, messages: ToastPromiseMessages<T>): Promise<T> {
      const id = add({ title: messages.loading, type: "loading", id: newId() });
      // The outcome is shown with the loading toast's id: it replaces that toast while it is on
      // screen, and shows as a toast again once it has been closed.
      promise.then(
        (value) => show(resolve(messages.success, value), { id }, "success"),
        (error: unknown) => show(resolve(messages.error, error), { id }, "error", "high"),
      );
      return promise;
    },
    dismiss,
  },
);

/**
 * A pointer press on a toast's button must not move focus. Focus leaving an open non-modal Dialog or
 * Drawer would close it, and a closing toast would drop focus to the page. Keyboard focus is unchanged.
 */
function keepFocus(event: { preventDefault(): void }) {
  event.preventDefault();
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

function ToastList({ position, closeLabel }: { position: ToastPosition; closeLabel: string }) {
  const { toasts } = BaseToast.useToastManager();
  return toasts.map((item) => (
    <BaseToast.Root
      key={item.id}
      toast={item}
      swipeDirection={swipeDirections[position]}
      // Base UI hides a high-priority toast, and every close button, until focus or the pointer is in
      // the stack: it expects a pile that opens then, and ours is always open. Undefined undoes it.
      aria-hidden={undefined}
      // Base UI reads a high-priority toast out from an alert of its own. Off, so that the region
      // around this one doesn't read it a second time.
      aria-live={item.priority === "high" ? "off" : undefined}
      data-slot="toast"
      className={`${toastClasses.root} ${enterClasses[position]}`}
    >
      <ToastIcon type={item.type} />
      <BaseToast.Content data-slot="toast-content" className={toastClasses.content}>
        <BaseToast.Title data-slot="toast-title" className={toastClasses.title} />
        <BaseToast.Description data-slot="toast-description" className={toastClasses.description} />
        <BaseToast.Action
          data-slot="toast-action"
          className={toastClasses.action}
          onMouseDown={keepFocus}
        />
      </BaseToast.Content>
      <BaseToast.Close
        data-slot="toast-close"
        aria-label={closeLabel}
        aria-hidden={undefined}
        className={toastClasses.close}
        onMouseDown={keepFocus}
      >
        <XIcon aria-hidden="true" />
      </BaseToast.Close>
    </BaseToast.Root>
  ));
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
      <BaseToast.Portal container={container}>
        <BaseToast.Viewport
          ref={ref}
          aria-label={label}
          {...props}
          // After the props: an open Dialog knows a press on a toast by it, and stays open.
          data-slot="toast-viewport"
          className={mergeClassName(
            cn(toastClasses.viewport, positionClasses[position]),
            className,
          )}
        >
          <ToastList position={position} closeLabel={closeLabel} />
        </BaseToast.Viewport>
      </BaseToast.Portal>
    </BaseToast.Provider>
  );
});
