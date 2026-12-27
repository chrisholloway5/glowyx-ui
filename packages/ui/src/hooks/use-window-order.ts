"use client";

import { useCallback, useEffect, useState } from "react";
import { useStore } from "../lib/use-store.js";

/** The open windows from back to front. Another list at each change. */
let order: readonly HTMLElement[] = [];
/** The same ones as they were opened. F6 goes by this one: the other changes with every step. */
let opened: readonly HTMLElement[] = [];
const listeners = new Set<() => void>();
/** What had the focus in the page before it went into a window. */
let left: HTMLElement | null = null;

function change(next: readonly HTMLElement[]) {
  order = next;
  for (const listener of [...listeners]) listener();
}

/** A modal dialog takes the windows out of use, like the rest of the page. */
const isInUse = (popup: HTMLElement) => !popup.closest("[inert], [aria-hidden=true]");

/** F6 goes from the page to the first window, on to the next ones, and back to where it was in the page. */
function onKeyDown(event: KeyboardEvent) {
  if (event.key !== "F6" || event.ctrlKey || event.altKey || event.metaKey) return;
  if (event.defaultPrevented) return;
  const windows = opened.filter(isInUse);
  if (windows.length === 0) return;
  event.preventDefault();
  const active = document.activeElement;
  // 0 is the page.
  const from = windows.findIndex((popup) => popup.contains(active)) + 1;
  const stops = windows.length + 1;
  const to = (from + (event.shiftKey ? stops - 1 : 1)) % stops;
  if (from === 0) left = active instanceof HTMLElement ? active : null;
  if (to > 0) windows[to - 1]?.focus();
  else if (left?.isConnected && left !== document.body) left.focus();
  else (active as HTMLElement | null)?.blur();
}

/** A window that opens takes the focus itself, and F6 goes back from there too. */
function onFocusIn({ target, relatedTarget: from }: FocusEvent) {
  const isInWindow = (node: EventTarget | null) =>
    opened.some((popup) => popup.contains(node as Node | null));
  if (!isInWindow(target) || isInWindow(from)) return;
  // A menu of the window is none of the page's parts, and gone by then.
  if (from instanceof HTMLElement && !from.closest("[data-base-ui-portal]")) left = from;
}

/** A press in a frame is one that the page never hears of. All it sees is that the focus is there. */
function onBlur() {
  // Firefox says where the focus is only after this event.
  setTimeout(() => {
    const active = document.activeElement;
    if (active?.tagName !== "IFRAME") return;
    const popup = opened.find((other) => other.contains(active));
    if (popup) toFront(popup);
  });
}

function toFront(popup: HTMLElement) {
  if (order.at(-1) === popup || !order.includes(popup)) return;
  change([...order.filter((other) => other !== popup), popup]);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
const read = () => order;
const none: readonly HTMLElement[] = [];
const readOnServer = () => none;

/** The open windows from back to front. */
export const windowOrder = read;

/** The level of the one in front, when there are more windows than levels. */
const TOP = 8;

export interface WindowOrder {
  /**
   * From `0`, at the back, to `8`. The nine windows in front each have their own, those behind them share
   * `0`. One that closes keeps its level, and so fades away where it is.
   */
  level: number;
  /** Whether another one is in front of it. */
  isBehind: boolean;
  /** Brings it to the front. */
  raise: () => void;
}

/**
 * The place of a window among all that are open on the page. A new one comes to the front. Their
 * elements never move in the page, which would load a video in them again: only `level` changes.
 */
export function useWindowOrder(popup: HTMLElement | null, isOpen: boolean): WindowOrder {
  const now = useStore(subscribe, read, readOnServer);

  useEffect(() => {
    if (!popup || !isOpen) return;
    if (opened.length === 0) {
      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("focusin", onFocusIn);
      window.addEventListener("blur", onBlur);
    }
    opened = [...opened, popup];
    change([...order, popup]);
    return () => {
      opened = opened.filter((other) => other !== popup);
      if (opened.length === 0) {
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("focusin", onFocusIn);
        window.removeEventListener("blur", onBlur);
        left = null;
      }
      change(order.filter((other) => other !== popup));
    };
  }, [popup, isOpen]);

  const raise = useCallback(() => {
    if (popup) toFront(popup);
  }, [popup]);

  const at = popup ? now.indexOf(popup) : -1;
  const inFront = now.length - 1 - at;
  const [last, setLast] = useState(0);
  const level = at < 0 ? last : Math.max(0, Math.min(at, TOP - inFront));
  if (level !== last) setLast(level);
  return { level, isBehind: at >= 0 && inFront > 0, raise };
}
