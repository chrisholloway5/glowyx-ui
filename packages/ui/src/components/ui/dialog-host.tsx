"use client";

import {
  Component,
  createContext,
  type ReactNode,
  Suspense,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

/** What a dialog opened by `openDialog` gets. Spread it on a Dialog, or on a component that does. */
export interface HostedDialogProps<Answer = unknown> {
  open: boolean;
  /**
   * Closing it this way, as Escape, the backdrop and a close button do, answers `undefined`. An Escape
   * does nothing while a dialog opened later is still open.
   */
  onOpenChange: (open: boolean, details?: { reason: string }) => void;
  /**
   * Tells the host that the closing animation is over. Without it, the dialog is taken out half a
   * second after it closes.
   */
  onOpenChangeComplete: (open: boolean) => void;
  /** Closes the dialog and gives the answer to whoever opened it. */
  close: (answer?: Answer) => void;
}

export interface OpenDialogOptions {
  /** While a dialog with this id is open, opening it again shows no second one: both get its answer. */
  id?: string | undefined;
  /** Closes the dialog when it is aborted, such as when the record it is about has gone. */
  signal?: AbortSignal | undefined;
  /** The `name` of the DialogHost to show it in. Default `"default"`. */
  host?: string | undefined;
}

type OpenDialog = <Answer = unknown>(
  render: (dialog: HostedDialogProps<Answer>) => ReactNode,
  options?: OpenDialogOptions,
) => Promise<Answer | undefined>;

interface Entry {
  key: number;
  id: string | undefined;
  open: boolean;
  render: (dialog: HostedDialogProps) => ReactNode;
  dialog: Omit<HostedDialogProps, "open">;
  promise: Promise<unknown>;
  /** Answers, closes it, and takes it out once it has faded, or at once. */
  end: (answer?: unknown, now?: boolean) => void;
}

/** The dialogs of one host. They wait here until it is mounted. */
interface Shelf {
  entries: readonly Entry[];
  /** The hosts mounted under this name. The first one shows the dialogs. */
  hosts: readonly object[];
  listeners: Set<() => void>;
}

const DEFAULT = "default";
const none: readonly Entry[] = [];
const shelves = new Map<string, Shelf>();
let lastKey = 0;

function shelfOf(name: string): Shelf {
  let shelf = shelves.get(name);
  if (!shelf) {
    shelf = { entries: none, hosts: [], listeners: new Set() };
    shelves.set(name, shelf);
  }
  return shelf;
}

function change(shelf: Shelf, next: Partial<Shelf>) {
  Object.assign(shelf, next);
  for (const listener of shelf.listeners) listener();
}

/** The focused element, also inside a shadow root. */
function focused(): Element | null {
  let element = document.activeElement;
  while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
  return element;
}

/**
 * Where focus can go back to, best first: the element that has it, or that was pressed (Safari gives a
 * pressed button no focus), then the trigger of each menu around it, since a menu's items go with it.
 */
function returnTargets(): Element[] {
  const targets: Element[] = [];
  let element = focused();
  if (!element || element === document.body) {
    const pressed = window.event?.target;
    element = pressed instanceof Element ? pressed.closest("a,button,input,[tabindex]") : null;
  }
  while (element && !targets.includes(element)) {
    targets.push(element);
    const trigger = element.closest("[role=menu]")?.getAttribute("aria-labelledby");
    const root = element.getRootNode() as Document | ShadowRoot;
    element = trigger ? root.getElementById(trigger) : null;
  }
  return targets;
}

/** Steps in only where the dialog itself found nothing to give focus back to. */
function returnFocus(targets: readonly Element[]) {
  const active = focused();
  if (active && active !== document.body) return;
  for (const target of targets) {
    if (!target.isConnected) continue;
    (target as HTMLElement).focus({ preventScroll: true });
    if (focused() === target) return;
  }
}

/**
 * Opens a dialog from any code that runs in the browser, and waits for its answer. The function gets
 * the props for the dialog and returns it. The promise gives what the dialog was closed with, or
 * `undefined` if it was dismissed. It never rejects.
 *
 * The dialog is rendered in the DialogHost: it sees the context providers around the host, not those
 * around the caller. What the function takes from the caller stays as it was at the call.
 */
export const openDialog: OpenDialog = <Answer,>(
  render: (dialog: HostedDialogProps<Answer>) => ReactNode,
  { id, signal, host = DEFAULT }: OpenDialogOptions = {},
): Promise<Answer | undefined> => {
  if (typeof window === "undefined") {
    throw new Error("openDialog works in the browser only: call it from an event or an effect.");
  }
  const shelf = shelfOf(host);
  const same = shelf.entries.find((entry) => id !== undefined && entry.id === id && entry.open);
  if (same) return same.promise as Promise<Answer | undefined>;
  if (signal?.aborted) return Promise.resolve(undefined);

  const key = ++lastKey;
  const targets = returnTargets();
  let answer: (value: unknown) => void = () => {};
  let timer: ReturnType<typeof setTimeout> | undefined;
  let reports = false;

  const abort = () => end();
  function remove() {
    if (!shelf.entries.some((entry) => entry.key === key)) return;
    clearTimeout(timer);
    change(shelf, { entries: shelf.entries.filter((entry) => entry.key !== key) });
    // After the dialog has gone, and after what it does with focus as it goes.
    setTimeout(() => returnFocus(targets));
  }
  function end(value?: unknown, now = false) {
    const entry = shelf.entries.find((each) => each.key === key);
    if (entry?.open) {
      answer(value);
      signal?.removeEventListener("abort", abort);
      change(shelf, {
        entries: shelf.entries.map((each) => (each === entry ? { ...each, open: false } : each)),
      });
      // A dialog that has said it was open will say it is closed. If it can't, it goes all the same.
      timer = setTimeout(remove, reports ? 5000 : 500);
    }
    if (now) remove();
  }
  const promise = new Promise<unknown>((resolve) => {
    answer = resolve;
  });
  const entry: Entry = {
    key,
    id,
    open: true,
    render: render as Entry["render"],
    promise,
    end,
    dialog: {
      close: (value) => end(value),
      onOpenChange(open, details) {
        if (open) return;
        // The dialog on top takes focus a moment after it opens. An Escape before that lands down here.
        const above = shelf.entries.some((each) => each.key > key && each.open);
        if (!(above && details?.reason === "escape-key")) end();
      },
      onOpenChangeComplete(open) {
        if (open) reports = true;
        else if (!shelf.entries.find((each) => each.key === key)?.open) remove();
      },
    },
  };
  signal?.addEventListener("abort", abort);
  change(shelf, { entries: [...shelf.entries, entry] });

  if (shelf.hosts.length === 0) {
    setTimeout(() => {
      if (shelf.hosts.length > 0 || !shelf.entries.some((each) => each.key === key)) return;
      const element = host === DEFAULT ? "<DialogHost />" : `<DialogHost name="${host}" />`;
      console.warn(
        `openDialog is waiting for a host. Render ${element} once, near the root of your app.`,
      );
    }, 2000);
  }
  return promise as Promise<Answer | undefined>;
};

/** Hands one dialog its props. It starts closed, so that it opens with its animation. */
function Hosted({ entry }: { entry: Entry }) {
  const [started, setStarted] = useState(false);
  // eslint-disable-next-line -- only an effect knows it
  useEffect(() => setStarted(true), []);
  return entry.render({ ...entry.dialog, open: started && entry.open });
}

interface BoundaryProps {
  onError: (error: unknown) => void;
  children: ReactNode;
}

/** Keeps an error in one dialog away from the others and from the app. */
class Boundary extends Component<BoundaryProps, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch(error: unknown) {
    this.props.onError(error);
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

const HostName = createContext(DEFAULT);

export interface DialogHostProps {
  /**
   * Tells several hosts apart, such as one in a shadow root or in another window. `openDialog` picks
   * one by its `host` option. Default `"default"`.
   */
  name?: string | undefined;
  /** Called with the error of a dialog that crashed. React also writes it to the console. */
  onError?: ((error: unknown) => void) | undefined;
  /** What stands in it finds this host with `useDialogHost`. An app with one host needs none. */
  children?: ReactNode | undefined;
}

/**
 * The place where the dialogs of `openDialog` are rendered. Put one near the root of the app, inside
 * the providers that the dialogs need. It draws nothing itself.
 */
export function DialogHost({ name = DEFAULT, onError, children }: DialogHostProps) {
  const [self] = useState(() => ({}));
  const shelf = shelfOf(name);
  const subscribe = useMemo(
    () => (listener: () => void) => {
      shelf.listeners.add(listener);
      return () => {
        shelf.listeners.delete(listener);
      };
    },
    [shelf],
  );
  const entries = useSyncExternalStore(
    subscribe,
    () => (shelf.hosts[0] === self ? shelf.entries : none),
    () => none,
  );
  useEffect(() => {
    change(shelf, { hosts: [...shelf.hosts, self] });
    return () => {
      change(shelf, { hosts: shelf.hosts.filter((host) => host !== self) });
      // Strict Mode and hot reload put it back at once, and so does a layout that brings its own.
      queueMicrotask(() => {
        if (shelf.hosts.length > 0) return;
        for (const entry of shelf.entries) entry.end(undefined, true);
      });
    };
  }, [shelf, self]);

  return (
    <HostName.Provider value={name}>
      {children}
      {entries.map((entry) => (
        <Boundary
          key={entry.key}
          onError={(error) => {
            entry.end(undefined, true);
            onError?.(error);
          }}
        >
          {/* A dialog that is still loading must not hide the app behind a fallback of the app's. */}
          <Suspense fallback={null}>
            <Hosted entry={entry} />
          </Suspense>
        </Boundary>
      ))}
    </HostName.Provider>
  );
}

export interface DialogHostActions {
  /** `openDialog` for this host. */
  open: OpenDialog;
  /** Closes every dialog of this host, such as at sign-out. Each answers `undefined`. */
  closeAll: () => void;
}

/** Opens and closes dialogs in the DialogHost around the component, or else in the default one. */
export function useDialogHost(): DialogHostActions {
  const host = useContext(HostName);
  return useMemo(
    () => ({
      open: (render, options) => openDialog(render, { ...options, host: options?.host ?? host }),
      closeAll() {
        for (const entry of shelfOf(host).entries) entry.end();
      },
    }),
    [host],
  );
}
