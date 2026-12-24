import { Toast as BaseToast, type ToastManagerAddOptions } from "@base-ui/react/toast";
import { createContext, type ReactNode } from "react";

/**
 * What `toast()` and its relatives write, and the Toaster reads. Kept free of "use client" and of the
 * Toaster's own code, so that each of them can be imported without the others.
 */

type ToastStatus = "info" | "success" | "warning" | "error";

export interface ToastButton {
  label: ReactNode;
  onClick: () => void;
}

/** How far a toast's task has got, beside the toast itself: a new figure draws the figure, not the toast. */
export interface ToastProgressState {
  value: number | null;
  description: ReactNode;
}

export interface ToastProgressCell {
  get: () => ToastProgressState;
  subscribe: (listener: () => void) => () => void;
  /** Shows what is new, at most every 100 ms. The last of it always arrives. */
  set: (change: Partial<ToastProgressState>) => void;
}

const PACE = 100;

function createProgressCell(first: ToastProgressState): ToastProgressCell {
  let shown = first;
  let next = first;
  let last = Number.NEGATIVE_INFINITY;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();
  const write = () => {
    timer = undefined;
    last = Date.now();
    shown = next;
    for (const listener of listeners) listener();
  };
  return {
    get: () => shown,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    set: (change) => {
      // On top of what still waits to be shown, or a line of detail that came with it would be lost.
      next = { ...next, ...change };
      if (timer !== undefined) return;
      const wait = last + PACE - Date.now();
      // A clock that was set back must not hold a figure for longer than a step.
      if (wait > 0) timer = setTimeout(write, Math.min(wait, PACE));
      else write();
    },
  };
}

export interface ToastData {
  /** Read at once, by the Toaster's Alerts. */
  high: boolean;
  icon: ReactNode | undefined;
  progress: ToastProgressCell | undefined;
  secondary: ToastButton | undefined;
  dismissible: boolean;
  timer: boolean;
  /** The action stands at the end of the title's line, and not under the text. */
  inline: boolean;
}

/** The toast's own clock, for what draws the time left. `null` outside a toast that has one. */
export interface ToastClock {
  /** Milliseconds from the start to the end. */
  timeout: number;
  running: boolean;
  /** Another number when the clock starts anew. */
  turn: number;
}
export const ToastClockContext = createContext<ToastClock | null>(null);

type Entry = ToastManagerAddOptions<ToastData> & { id: string };

export const toastManager = BaseToast.createToastManager<ToastData>();
let mountedToasters = 0;
let nextId = 0;
/** The toast whose button is at work, until a call shows another in its place. */
let acting: string | undefined;
/** Calls made while no Toaster is mounted, oldest first, each with its id. */
let pending: Entry[] = [];
/** The open toasts that come back when a Toaster goes and another comes, as on a change of layout. */
const kept = new Map<string, Entry>();

export function newToastId(): string {
  return `glowyx-toast-${++nextId}`;
}

function add(entry: Entry): string {
  const { id } = entry;
  if (id === acting) acting = undefined;
  if (mountedToasters > 0) {
    toastManager.add(entry);
  } else {
    const index = pending.findIndex((queued) => queued.id === id);
    if (index === -1) pending.push(entry);
    else pending[index] = entry;
  }
  return id;
}

/** For a Toaster's effect: shows what has waited for one. */
export function connectToaster(): () => void {
  mountedToasters++;
  const queued = pending;
  pending = [];
  for (const entry of queued) toastManager.add(entry);
  return () => {
    mountedToasters--;
    if (mountedToasters === 0) pending = [...kept.values()];
  };
}

export function dismissToast(id?: string): void {
  const dropped = pending.filter((entry) => id === undefined || entry.id === id);
  pending = pending.filter((entry) => !dropped.includes(entry));
  toastManager.close(id);
  // These were open once, so somebody waits to hear that they are closed.
  for (const entry of dropped) if (kept.has(entry.id)) entry.onClose?.();
}

export interface ToastOptions {
  /** A line of detail under the title. Given an Error, it shows its message. */
  description?: ReactNode | Error | undefined;
  /** A button that runs `onClick` once, then closes the toast. The toast waits for it: see `timeout`. */
  action?: { label: ReactNode; onClick: () => void } | undefined;
  /** A second, quieter button after `action`. Of the two, only the first one pressed counts. */
  secondaryAction?: { label: ReactNode; onClick: () => void } | undefined;
  /**
   * A picture before the text, such as an Avatar, or `null` for none. An icon given to `toast.success`
   * and its like takes the place of the tick in the coloured disc.
   */
  icon?: ReactNode | undefined;
  /**
   * How far a task has got, from 0 to 100, as a bar under the text, or `null` for a length nobody
   * knows. For an upload from beginning to end take `toastProgress`.
   */
  progress?: number | null | undefined;
  /**
   * `false` takes away the close button and the swipe, for work that has to stay in sight. Escape still
   * closes a toast that has the focus. Default `true`.
   */
  dismissible?: boolean | undefined;
  /** Shows the time left as a thin line at the lower edge. Default `false`. */
  showTimer?: boolean | undefined;
  /**
   * Milliseconds before it goes away. 0 keeps it until it is closed. Default: 0 with a button or with
   * `progress`, so that everyone has the time to reach it, and otherwise the Toaster's.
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

// Not public: `typeof toast` says the same, and `Toast` would read as the type of one toast.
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
export function toastText(content: ReactNode | Error): ReactNode {
  const { message } = (content ?? {}) as { message?: unknown };
  return typeof message === "string" ? message : (content as ReactNode);
}

/** The second press of a double click. By then the next toast may have moved under the pointer. */
export function isRepeatClick(event: { detail: number }): boolean {
  return event.detail > 1;
}

/** What our own toasts can do beside the options of `toast()`. */
interface Extras {
  inline?: boolean | undefined;
  /** Comes back with the next Toaster, instead of going with this one. */
  keep?: boolean | undefined;
  /** Written to from outside. */
  onProgress?: ((cell: ToastProgressCell) => void) | undefined;
}

export function showToast(
  title: ReactNode | Error,
  {
    action,
    secondaryAction,
    icon,
    progress,
    dismissible = true,
    showTimer = false,
    description,
    id = newToastId(),
    priority,
    onClose,
    ...options
  }: ToastOptions = {},
  type?: ToastStatus | "loading",
  { inline = false, keep = false, onProgress }: Extras = {},
): string {
  // The toast can still be pressed while it fades, and only one of two buttons may count.
  let ran = false;
  const run = (button: ToastButton) => () => {
    if (ran) return;
    ran = true;
    acting = id;
    try {
      button.onClick();
    } finally {
      // An action that throws must not leave a button that does nothing. One that shows its
      // outcome with this toast's id has replaced the toast already.
      if (acting === id) dismissToast(id);
      acting = undefined;
    }
  };
  const shown = toastText(title);
  const detail = toastText(description);
  const cell =
    progress === undefined
      ? undefined
      : createProgressCell({ value: progress, description: detail });
  if (cell) onProgress?.(cell);
  const waits = Boolean(action || secondaryAction || cell);
  const runAction = action && run(action);
  const entry: Entry = {
    // A failure without a message would be a red box with nothing in it, and nothing to read out.
    title: type === "error" && (shown ?? "") === "" ? "Error" : shown,
    type,
    // Base UI merges a call with the id of a toast on screen into that toast. Each option starts
    // at its default, so the call replaces the toast and keeps nothing it leaves out.
    description: detail,
    actionProps: undefined,
    ...options,
    onClose: keep
      ? () => {
          kept.delete(id);
          onClose?.();
        }
      : onClose,
    // Undefined leaves it to the Toaster.
    timeout: options.timeout ?? (waits ? 0 : undefined),
    // Not Base UI's own `priority`: see the Toaster's Alerts.
    data: {
      high: (priority ?? (type === "error" ? "high" : "low")) === "high",
      icon,
      progress: cell,
      secondary: secondaryAction && { ...secondaryAction, onClick: run(secondaryAction) },
      dismissible,
      timer: showTimer,
      inline,
    },
    id,
    // Pressing the action runs it once, then closes the toast.
    ...(action && {
      actionProps: {
        children: action.label,
        onClick: (event) => {
          if (!isRepeatClick(event)) runAction?.();
        },
      },
    }),
  };
  if (keep) kept.set(id, entry);
  else kept.delete(id);
  return add(entry);
}

function resolve<A, T>(message: T | ((arg: A) => T), arg: A): T {
  return typeof message === "function" ? (message as (arg: A) => T)(arg) : message;
}

/** Shows a toast and returns its id. `<Toaster />` must be rendered somewhere to show it. */
export const toast: ToastFunction = Object.assign(
  (title: ReactNode | Error, options?: ToastOptions) => showToast(title, options),
  {
    info: (title: ReactNode | Error, options?: ToastOptions) => showToast(title, options, "info"),
    success: (title: ReactNode | Error, options?: ToastOptions) =>
      showToast(title, options, "success"),
    warning: (title: ReactNode | Error, options?: ToastOptions) =>
      showToast(title, options, "warning"),
    error: (title: ReactNode | Error, options?: ToastOptions) => showToast(title, options, "error"),
    promise<T>(promise: Promise<T>, messages: ToastPromiseMessages<T>): Promise<T> {
      const id = showToast(messages.loading, undefined, "loading");
      // The outcome is shown with the loading toast's id: it replaces that toast while it is on
      // screen, and shows as a toast again once it has been closed.
      promise.then(
        (value) => {
          let title: ReactNode;
          try {
            title = resolve(messages.success, value);
          } catch (error) {
            // Nothing to show, and nothing left to wait for.
            dismissToast(id);
            throw error;
          }
          showToast(title, { id }, "success");
        },
        (reason: unknown) => {
          let title: ReactNode | Error;
          try {
            title = resolve(messages.error, reason);
          } finally {
            showToast(title, { id }, "error");
          }
        },
      );
      return promise;
    },
    dismiss: dismissToast,
  },
);
