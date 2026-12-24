"use client";

import { type RefObject, useCallback, useState } from "react";
import { type Hotkey, isApple, isEditable, matchesHotkey, parseHotkey } from "../lib/hotkey.js";
import { useAttach } from "./use-attach.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseHotkeyOptions {
  /** Answers only while the focus is in this element. Without it, anywhere on the page. */
  target?: RefObject<Element | null> | undefined;
  /** Default `true`. */
  enabled?: boolean | undefined;
  /**
   * Whether it answers while the focus is where people type. `"auto"` lets through what types
   * nothing: Escape, the F keys, and shortcuts with Ctrl or Command that don't edit text. It also
   * leaves letters, Enter and Space to a menu or list that has the focus, and Enter and Space to a
   * button. Default `"auto"`.
   */
  inFields?: "auto" | boolean | undefined;
  /** Answers also while a modal dialog is open that `target` isn't in. Default `false`. */
  inDialogs?: boolean | undefined;
  /** Runs again and again while the keys are held. Default `false`. */
  repeat?: boolean | undefined;
  /** Keeps the browser from doing what it does with these keys. Default `true`. */
  preventDefault?: boolean | undefined;
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

/** The longest pause between the steps of a sequence, in milliseconds. */
const PAUSE = 1000;
/** How many presses are kept for sequences. */
const KEPT = 12;

const sequences = new Map<string, readonly Hotkey[]>();

/** Says in development which shortcuts a page never hears. */
function warnIfTaken(keys: string, steps: readonly Hotkey[]): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  const taken = steps.some(
    ({ key, alt, mod, ctrl, meta }) =>
      /^[wtn]$/.test(key) && !alt && (mod || (isApple() ? meta : ctrl)),
  );
  if (taken) {
    console.warn(
      `Glowyx UI: the browser keeps "${keys}" for its own tabs and windows, so useHotkey never hears it in a tab.`,
    );
  }
}

/** The steps of `"g then h"`, or the one of `"mod+k"`. */
function readSteps(keys: string): readonly Hotkey[] {
  let steps = sequences.get(keys);
  if (!steps) {
    steps = keys
      .trim()
      .replace(/\s+/g, " ")
      .split(/ then /i)
      .map(parseHotkey);
    sequences.set(keys, steps);
    if (typeof window !== "undefined") warnIfTaken(keys, steps);
  }
  return steps;
}

/** Whether the last presses are the first `count` steps. */
const endsWith = (pressed: readonly KeyboardEvent[], steps: readonly Hotkey[], count: number) =>
  pressed.length >= count &&
  pressed.slice(-count).every((event, index) => {
    const step = steps[index];
    return step !== undefined && matchesHotkey(event, step);
  });

/** With Ctrl or Command, and with Shift as well. */
const editing = ["z", "v", "backspace", "delete", "home", "end", "left", "right", "up", "down"];
/** With Ctrl or Command alone. */
const editingPlain = ["a", "b", "c", "i", "u", "x", "y"];

const editsText = (event: KeyboardEvent) =>
  editing.some((key) => matchesHotkey(event, `mod+${key}`)) ||
  editing.some((key) => matchesHotkey(event, `mod+shift+${key}`)) ||
  editingPlain.some((key) => matchesHotkey(event, `mod+${key}`));

/** Here a letter finds the item that begins with it, and Enter and Space choose one. */
const FINDS_BY_LETTER =
  '[role="menu"],[role="menubar"],[role="listbox"],[role="tree"],[role="combobox"]';
/** Here Enter or Space is a press. */
const PRESSED_BY_KEY =
  'a[href],button,summary,input,[role="button"],[role="link"],[role="checkbox"],[role="radio"],[role="switch"],[role="tab"]';

/** Whether the key belongs to what has the focus. */
function isTaken(
  event: KeyboardEvent,
  inFields: "auto" | boolean,
  target: Element | null | undefined,
): boolean {
  if (inFields === true) return false;
  // The first of the path is the element itself, where event.target is only its shadow root's host.
  const focused = event.composedPath()[0] as Element | undefined;
  const withCommand = event.ctrlKey || event.metaKey;
  if (isEditable(focused ?? null)) {
    if (inFields === false) return true;
    return withCommand ? editsText(event) : !/^(Escape|F\d+)$/.test(event.key);
  }
  if (withCommand || !focused?.closest) return false;
  if (/^(Enter| )$/.test(event.key)) {
    if (focused.matches(PRESSED_BY_KEY)) return true;
  } else if ([...event.key].length > 1) return false;
  // A Select without a value has the focus on what stands around its list.
  const finder =
    focused.closest(FINDS_BY_LETTER) ??
    (focused.matches('[role="presentation"]') ? focused.querySelector(FINDS_BY_LETTER) : null);
  // Whoever names the list itself as the target wants keys in it.
  return finder !== null && !(target && finder.contains(target));
}

/** The browser's own dialog. A browser that doesn't know `:modal` throws. */
function isNativeModal(dialog: Element): boolean {
  try {
    return dialog.matches("dialog:modal");
  } catch {
    return false;
  }
}

function isModal(dialog: Element, page: Document): boolean {
  if (dialog.closest('[aria-hidden="true"],[inert]')) return false;
  if (dialog.checkVisibility?.() === false) return false;
  if (dialog.getAttribute("aria-modal") === "true" || isNativeModal(dialog)) return true;
  // Base UI's dialogs don't say that they are modal. They hide the rest of the page, apart from what
  // is announced and from other popups.
  let hidden = false;
  for (const control of page.querySelectorAll("a[href],button,input,select,textarea,[tabindex]")) {
    if (dialog.contains(control) || control.getAttribute("aria-hidden") === "true") continue;
    if (control.closest("[aria-live],[data-base-ui-portal]")) continue;
    if (!control.closest('[aria-hidden="true"],[inert]')) return false;
    hidden = true;
  }
  return hidden;
}

/** Whether a modal dialog is open that `target` isn't in. */
function isBehindDialog(page: Document, target: Element | null | undefined): boolean {
  const open = page.querySelectorAll(
    '[aria-modal="true"],[role="dialog"]:not([data-closed]),[role="alertdialog"]:not([data-closed]),dialog[open]',
  );
  const top = [...open].reverse().find((dialog) => isModal(dialog, page));
  return top !== undefined && !(target && top.contains(target));
}

interface Listener {
  /** Its place in the order of mounting. */
  order: number;
  /** What was going on when it was added. That press isn't meant for it. */
  during: Event | undefined;
  /** How many steps the last presses complete: 0 for none, -1 in the middle of a sequence. */
  match: (pressed: readonly KeyboardEvent[]) => number;
  run: (event: KeyboardEvent) => void;
}

interface Page {
  /** The one that mounted last comes first. */
  listeners: Listener[];
  stop: () => void;
}

const pages = new WeakMap<Document, Page>();

function openPage(document: Document): Page {
  const listeners: Listener[] = [];
  let pressed: KeyboardEvent[] = [];
  let last = 0;

  function onKeyDown(event: KeyboardEvent): void {
    // A browser that fills in a form sends a keydown without a key.
    if (event.defaultPrevented || !event.key) return;
    // Shift on its way to "?" is no step of a sequence.
    if (/^(Shift|Control|Alt|AltGraph|Meta|CapsLock)$/.test(event.key)) return;
    const now = Date.now();
    if (now - last > PAUSE) pressed = [];
    last = now;
    if (!event.repeat) pressed = [...pressed, event].slice(-KEPT);

    const presses = event.repeat ? [event] : pressed;
    let answers: Listener | undefined;
    let steps = 0;
    let between = false;
    for (const listener of listeners) {
      if (listener.during === event) continue;
      const count = listener.match(presses);
      if (count < 0) between = true;
      // The H of "g then h" isn't somebody's plain H.
      if (count > steps) {
        steps = count;
        answers = listener;
      }
    }
    if (steps > 1) pressed = [];
    if (answers) answers.run(event);
    // "mod+k then s": the browser's own mod+k would take the focus away. A plain letter does nothing.
    else if (between && (event.ctrlKey || event.metaKey)) event.preventDefault();
  }

  document.addEventListener("keydown", onKeyDown);
  return { listeners, stop: () => document.removeEventListener("keydown", onKeyDown) };
}

function addListener(document: Document, listener: Listener): () => void {
  const page = pages.get(document) ?? openPage(document);
  pages.set(document, page);
  const { listeners } = page;
  const after = listeners.findIndex((other) => other.order < listener.order);
  listeners.splice(after < 0 ? listeners.length : after, 0, listener);
  return () => {
    listeners.splice(listeners.indexOf(listener), 1);
    if (listeners.length > 0) return;
    page.stop();
    pages.delete(document);
  };
}

let mounted = 0;

/**
 * Runs `handler` on a shortcut: `"mod+k"` (Command on a Mac, Ctrl elsewhere), `"?"`, `"escape"`, a
 * sequence such as `"g then h"`, or several of them in an array. `null` switches it off.
 *
 * If two components ask for the same keys, the one that mounted last answers, and the other again when
 * it is gone. A single letter without a `target` gets in the way of people who speak to their
 * computer: let them turn it off.
 */
export function useHotkey(
  keys: string | readonly string[] | null,
  handler: (event: KeyboardEvent) => void,
  options: UseHotkeyOptions = {},
): void {
  const {
    target,
    enabled = true,
    inFields = "auto",
    inDialogs = false,
    repeat = false,
    preventDefault = true,
  } = options;
  const shortcuts = (typeof keys === "string" ? [keys] : (keys ?? [])).map(readSteps);
  // Counted while rendering, as effects run from the inside out: a page has to win over the app
  // around it also when both come at once.
  const [order] = useState(() => {
    mounted += 1;
    return mounted;
  });

  const match = useStableCallback((pressed: readonly KeyboardEvent[]): number => {
    const event = pressed.at(-1);
    if (!event) return 0;
    let count = 0;
    let between = false;
    for (const steps of shortcuts) {
      if (endsWith(pressed, steps, steps.length)) count = Math.max(count, steps.length);
      else between ||= steps.some((_, index) => index > 0 && endsWith(pressed, steps, index));
    }
    if (count === 0 && !between) return 0;
    const inside = target?.current;
    if (target && !(inside && event.composedPath().includes(inside))) return 0;
    if (isTaken(event, inFields, inside)) return 0;
    if (!inDialogs && isBehindDialog(event.view?.document ?? document, inside)) return 0;
    if (count > 0) return count;
    return preventDefault ? -1 : 0;
  });

  const run = useStableCallback((event: KeyboardEvent): void => {
    // Also for a held key that isn't to run again, or holding mod+s would save the page.
    if (preventDefault) event.preventDefault();
    if (!event.repeat || repeat) handler(event);
  });

  const attach = useCallback(
    (page: Document) => addListener(page, { order, during: window.event, match, run }),
    [order, match, run],
  );
  const listens = enabled && shortcuts.length > 0;
  const page = {
    get current() {
      return listens ? (target?.current?.ownerDocument ?? document) : null;
    },
  };
  // useAttach only hands on what it is given, so this may be the document.
  useAttach(
    page as unknown as RefObject<Element | null>,
    attach as unknown as (e: Element) => () => void,
  );
}
