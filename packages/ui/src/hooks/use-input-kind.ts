"use client";

import { useSyncExternalStore } from "react";
import { isEditable } from "../lib/hotkey.js";

export type InputKind = "keyboard" | "mouse" | "pen" | "touch";

/** How far a mouse has to go, in pixels. A knock on the table moves it as well. */
const KNOCK = 4;
/** How long after a pointer a click may still be its own, in milliseconds. */
const SAME_PRESS = 500;

let kind: InputKind | undefined;
let listening = false;
/** Where the pointer lay when something else was used last. */
let rest: { type: string; x: number; y: number } | undefined;
let pressedAt = Number.NEGATIVE_INFINITY;
const listeners = new Set<() => void>();

function ofPointer({ pointerType }: PointerEvent): InputKind | undefined {
  // Browsers leave it empty when they don't know.
  return pointerType === "mouse" || pointerType === "pen" || pointerType === "touch"
    ? pointerType
    : undefined;
}

/** Whether somebody gets about or gives a command with this key, and doesn't just write. */
function isCommand(event: KeyboardEvent): boolean {
  const { key } = event;
  // A browser that fills in a form sends a keydown without a key; a phone's keyboard says it is 229.
  if (!key || event.isComposing || event.keyCode === 229 || key === "Unidentified") return false;
  if (/^(Shift|Control|Alt|AltGraph|Meta|Fn|CapsLock|NumLock)$/.test(key)) return false;
  if (!isEditable(event.composedPath()[0] ?? null)) return true;
  // In a field Enter and the arrows belong to the writing, and the keyboard on a screen has them too.
  if (key === "Tab" || key === "Escape") return true;
  // AltGr says that it is Ctrl and Alt, and writes an @.
  return (event.ctrlKey || event.metaKey) && !event.getModifierState("AltGraph");
}

/** What an event says about the hand, or `undefined` if nothing. */
function read(event: Event): InputKind | undefined {
  switch (event.type) {
    case "keydown":
      return isCommand(event as KeyboardEvent) ? "keyboard" : undefined;
    case "pointerdown":
    case "pointerup":
      pressedAt = event.timeStamp;
      return ofPointer(event as PointerEvent);
    case "pointermove": {
      const next = ofPointer(event as PointerEvent);
      if (!next || next === kind) return undefined;
      const { screenX: x, screenY: y } = event as PointerEvent;
      if (rest?.type !== next) rest = { type: next, x, y };
      return Math.hypot(x - rest.x, y - rest.y) >= KNOCK ? next : undefined;
    }
    case "click": {
      const pointer = ofPointer(event as PointerEvent);
      if (pointer) return pointer;
      // A screen reader or somebody's voice presses without a pointer, and that is no first or second
      // click: its count is 0. So is a script's, which isn't trusted. An older Safari counts a mouse's
      // but doesn't name it.
      return event.isTrusted &&
        (event as MouseEvent).detail === 0 &&
        event.timeStamp - pressedAt > SAME_PRESS
        ? "keyboard"
        : undefined;
    }
    default:
      return undefined;
  }
}

function onEvent(event: Event): void {
  const next = read(event);
  if (!next) return;
  // The way of the mouse is measured from here.
  rest = undefined;
  if (next === kind) return;
  kind = next;
  for (const listener of [...listeners]) listener();
}

function listen(): void {
  if (listening || typeof window === "undefined") return;
  listening = true;
  for (const type of ["keydown", "pointerdown", "pointerup", "pointermove", "click"]) {
    window.addEventListener(type, onEvent, { capture: true, passive: true });
  }
}

function subscribe(listener: () => void): () => void {
  listen();
  listeners.add(listener);
  // The page goes on listening: a hint that appears later would else begin with an old answer.
  return () => void listeners.delete(listener);
}

/**
 * What somebody used last, as `useInputKind` says it, for a handler of an event: nothing renders. The
 * first call begins to listen, and reads the event that is going on.
 */
export function getInputKind(): InputKind | undefined {
  if (!listening && typeof window !== "undefined") {
    listen();
    if (window.event) onEvent(window.event);
  }
  return kind;
}

/**
 * What somebody is using just now: `"keyboard"`, `"mouse"`, `"pen"` or `"touch"`, and `undefined`
 * until the first sign, on a server and while hydrating. It renders only when that changes.
 *
 * For hints that suit the hand. Never take a control away because of it, and leave focus rings to
 * `focus-visible:`.
 */
export function useInputKind(): InputKind | undefined {
  return useSyncExternalStore(
    subscribe,
    () => kind,
    () => undefined,
  );
}
