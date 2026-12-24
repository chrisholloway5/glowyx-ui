"use client";

import { cn } from "cn";
import { Undo2Icon } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { isEditable, matchesHotkey } from "../../lib/hotkey.js";
import { statusChip, statusClasses } from "../../lib/status-styles.js";
import { dismissToast, newToastId, showToast } from "../../lib/toast-store.js";
import { ToastTimer } from "./toast-extras.js";

/** What it says by itself. A function returns the whole sentence. */
export interface UndoToastLabels {
  /** The button. Default "Undo". */
  undo: ReactNode;
  /** Said to screen readers after the title. Default "Undo available". */
  available: string;
  /** While `onUndo` is on its way. Default "Undoing…". */
  undoing: ReactNode;
  /** In place of the title once it is taken back. Default "Restored". */
  restored: ReactNode;
  /** When `onUndo` fails, over the error's message. Default "This couldn't be undone". */
  undoFailed: ReactNode;
}

/** What `useUndoable` says beside that. */
export interface UndoableLabels extends UndoToastLabels {
  /** When `commit` fails, over the error's message. Default "The change couldn't be saved". */
  failed: (count: number) => ReactNode;
  /** The button beside it. Default "Try again". */
  retry: ReactNode;
}

const words: UndoableLabels = {
  undo: "Undo",
  available: "Undo available",
  undoing: "Undoing…",
  restored: "Restored",
  undoFailed: "This couldn't be undone",
  failed: (count) =>
    count === 1 ? "The change couldn't be saved" : `${count} changes couldn't be saved`,
  retry: "Try again",
};

export interface UndoCommitContext {
  /** `true` when the page is being left: pass it to `fetch`, so that the request outlives the page. */
  keepalive: boolean;
}

export interface UndoToastLookOptions {
  /** Milliseconds in which it can be taken back. 0 waits until the toast is closed. Default `8000`. */
  timeout?: number | undefined;
  /**
   * Joins the calls with the same name into one toast, for as long as it is open. Each one starts the
   * time anew, and Undo takes all of them back, the last one first.
   */
  group?: string | undefined;
  /** The button at the end of the title's line, or under the text. Default `"inline"`. */
  layout?: "inline" | "stacked" | undefined;
  /** Shows the time left as a ring round the icon. Default `true`. */
  showTimer?: boolean | undefined;
  /** The icon in the ring. Default: an arrow that turns back. */
  icon?: ReactNode | undefined;
  /**
   * Lets Ctrl+Z, or Command+Z on a Mac, take back the last one. Not in a text field, where it belongs
   * to the text. Default `false`.
   */
  shortcut?: boolean | undefined;
}

export interface UndoToastOptions extends UndoToastLookOptions {
  /** What has happened, such as "Message archived". A function gets how many calls the group holds. */
  title: ReactNode | ((count: number) => ReactNode);
  /** A line of detail under it. */
  description?: ReactNode | undefined;
  /** Takes it back. */
  onUndo: () => unknown;
  /** Makes it final: the time is over, or somebody closed the toast or leaves the page. */
  onCommit?: ((context: UndoCommitContext) => unknown) | undefined;
  /** Its own words, for another language. */
  labels?: Partial<UndoToastLabels> | undefined;
}

export interface UndoToastHandle {
  id: string;
  /** Takes it back now, as the button does. With a `group`, all of it. */
  undo: () => void;
  /** Makes it final now. */
  commit: () => void;
}

interface Batch {
  id: string;
  options: UndoToastOptions;
  calls: Pick<UndoToastOptions, "onUndo" | "onCommit">[];
}

/** What can still be taken back, the oldest first. */
const open = new Set<Batch>();

const isPromise = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | null | undefined)?.then === "function";

/** Runs one after the other, and goes on after one that fails. Without a promise it is done at once. */
function runInTurn(jobs: (() => unknown)[], done: (errors: unknown[]) => void): void {
  const errors: unknown[] = [];
  const next = (from: number): void => {
    for (let index = from; index < jobs.length; index++) {
      try {
        const result = jobs[index]?.();
        if (isPromise(result)) {
          const goOn = () => next(index + 1);
          result.then(goOn, (error) => {
            errors.push(error);
            goOn();
          });
          return;
        }
      } catch (error) {
        errors.push(error);
      }
    }
    done(errors);
  };
  next(0);
}

/** An error's message, or whatever else was thrown that can be read. */
function messageOf(error: unknown): string | undefined {
  const message = (error as { message?: unknown } | null | undefined)?.message ?? error;
  return typeof message === "string" && message ? message : undefined;
}

/** Whoever comes first settles it. */
function settle(batch: Batch): boolean {
  const first = open.delete(batch);
  if (open.size === 0) stopListening();
  return first;
}

function commit(batch: Batch, keepalive = false): void {
  if (!settle(batch)) return;
  for (const { onCommit } of batch.calls) {
    try {
      onCommit?.({ keepalive });
    } catch (error) {
      // One that fails must not keep the others from it. It is reported as any other error.
      void Promise.reject(error);
    }
  }
}

function undo(batch: Batch): void {
  if (!settle(batch)) return;
  const { id, calls, options } = batch;
  const labels = { ...words, ...options.labels };
  let finished = false;
  runInTurn(calls.map(({ onUndo }) => onUndo).reverse(), (errors) => {
    finished = true;
    if (errors.length > 0) {
      showToast(labels.undoFailed, { id, description: messageOf(errors[0]) }, "error");
    } else showToast(labels.restored, { id, timeout: 2000 }, "success");
  });
  if (!finished) showToast(labels.undoing, { id }, "loading");
}

function onPageHide(): void {
  for (const batch of [...open]) {
    commit(batch, true);
    // The page may come back as it was, from the browser's memory. There is nothing left to undo then.
    dismissToast(batch.id);
  }
}

function onKeyDown(event: KeyboardEvent): void {
  if (event.defaultPrevented || event.repeat || !matchesHotkey(event, "mod+z")) return;
  if (isEditable((event.composedPath()[0] as Element | undefined) ?? null)) return;
  const last = [...open].reverse().find(({ options }) => options.shortcut);
  if (!last) return;
  event.preventDefault();
  undo(last);
}

function startListening(): void {
  window.addEventListener("pagehide", onPageHide);
  document.addEventListener("keydown", onKeyDown);
}

function stopListening(): void {
  window.removeEventListener("pagehide", onPageHide);
  document.removeEventListener("keydown", onKeyDown);
}

/**
 * Says what has happened and gives a few seconds to take it back. Of `onUndo` and `onCommit` exactly
 * one runs, once. It needs the `Toaster`, whose clock it goes by: that stops while somebody is with the
 * toasts or in another window.
 */
export function toastUndo(options: UndoToastOptions): UndoToastHandle {
  const { group, onUndo, onCommit } = options;
  const joined =
    group === undefined ? undefined : [...open].find((batch) => batch.options.group === group);
  const batch: Batch = joined ?? { id: newToastId(), options, calls: [] };
  batch.options = options;
  batch.calls.push({ onUndo, onCommit });
  // Again at the end: it is the last one now.
  open.delete(batch);
  if (open.size === 0) startListening();
  open.add(batch);

  const { title, description, timeout = 8000, layout = "inline", showTimer = true, icon } = options;
  const labels = { ...words, ...options.labels };
  const { id } = batch;
  showToast(
    <>
      {typeof title === "function" ? title(batch.calls.length) : title}
      <span data-slot="undo-toast-hint" className="sr-only">
        {` ${labels.available}`}
      </span>
    </>,
    {
      id,
      timeout,
      description,
      icon: showTimer ? (
        <ToastTimer shape="ring">{icon ?? <Undo2Icon />}</ToastTimer>
      ) : (
        <span data-slot="undo-toast-icon" className={cn(statusChip, statusClasses.default)}>
          {icon ?? <Undo2Icon />}
        </span>
      ),
      action: { label: labels.undo, onClick: () => undo(batch) },
      onClose: () => commit(batch),
    },
    undefined,
    { inline: layout === "inline", keep: true },
  );
  return {
    id,
    undo: () => undo(batch),
    commit: () => {
      if (!open.has(batch)) return;
      commit(batch);
      dismissToast(id);
    },
  };
}

export interface UseUndoableOptions<Item> extends UndoToastLookOptions {
  /** Shows the change at once, such as by taking the item out of your list. */
  apply: (item: Item) => void;
  /** Takes it back: when Undo is pressed, and when `commit` fails. */
  revert: (item: Item) => void;
  /**
   * Makes it final, once the time is over. While the page is being left `keepalive` is `true`: pass it to
   * `fetch`. If the promise rejects, the change is taken back and people can try again.
   */
  commit: (item: Item, context: UndoCommitContext) => unknown;
  /** Its own words, for another language. */
  labels?: Partial<UndoableLabels> | undefined;
}

export interface UseUndoableReturn<Item> {
  /**
   * Applies the change to one item and shows the toast with this title. A function as the title gets how
   * many the `group` holds. The same function at every render.
   */
  run: (item: Item, title: UndoToastOptions["title"]) => UndoToastHandle;
  /** The items whose change isn't final yet: those that wait, and those on their way to the server. */
  pending: readonly Item[];
}

/**
 * Changes the page at once and asks the server only when nobody has taken it back. It goes on when the
 * component that called it has gone.
 */
export function useUndoable<Item>(options: UseUndoableOptions<Item>): UseUndoableReturn<Item> {
  const { apply, revert, commit: save, labels: ownLabels, ...look } = options;
  const labels = { ...words, ...ownLabels };
  const [pending, setPending] = useState<readonly { item: Item }[]>([]);
  /** The items that a toast offers to try again. */
  const failed = useRef<{ id: string; items: Item[] } | null>(null);

  const fail = useStableCallback((item: Item, error: unknown) => {
    revert(item);
    // Several that fail together, as they do without a connection, share one toast.
    failed.current ??= { id: newToastId(), items: [] };
    const mine = failed.current;
    const { id, items } = mine;
    items.push(item);
    const forget = () => {
      // Another try may have failed already, and have a toast of its own by the time this one closes.
      if (failed.current === mine) failed.current = null;
    };
    showToast(
      labels.failed(items.length),
      {
        id,
        description: messageOf(error),
        action: {
          label: labels.retry,
          onClick: () => {
            forget();
            for (const each of items) {
              apply(each);
              const entry = { item: each };
              setPending((all) => [...all, entry]);
              // eslint-disable-next-line -- the two call each other, and a press comes long after both are made
              send(entry, { keepalive: false });
            }
          },
        },
        onClose: forget,
      },
      "error",
    );
  });

  const send = useStableCallback((entry: { item: Item }, context: UndoCommitContext) => {
    const end = () => setPending((all) => all.filter((other) => other !== entry));
    runInTurn([() => save(entry.item, context)], (errors) => {
      end();
      if (errors.length > 0) fail(entry.item, errors[0]);
    });
  });

  const run = useStableCallback((item: Item, title: UndoToastOptions["title"]) => {
    const entry = { item };
    apply(item);
    setPending((all) => [...all, entry]);
    return toastUndo({
      ...look,
      labels,
      title,
      onUndo: () => {
        setPending((all) => all.filter((other) => other !== entry));
        revert(item);
      },
      onCommit: (context) => send(entry, context),
    });
  });
  return { run, pending: pending.map(({ item }) => item) };
}
