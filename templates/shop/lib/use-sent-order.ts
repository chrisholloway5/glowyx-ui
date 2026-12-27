import { useMemo, useSyncExternalStore } from "react";
import { keptDays } from "@/content/shop";
import type { Wanted } from "./server";

/** An order that was sent and has no answer yet. */
export interface SentOrder {
  id: string;
  /** When it was sent, in milliseconds. */
  at: number;
  email: string;
  lines: readonly Wanted[];
  /** Everything that makes it this order and no other: the same again gets the same id. */
  what: string;
  /** The ids that the steps of the till have for it, one in each window that has sent it. They ask by these. */
  asked: readonly string[];
}

const KEY = "shop-sent";
const listeners = new Set<() => void>();
/** For a browser that keeps nothing: then it lasts as long as the page. */
let unkept: string | null = null;

function readText(): string | null {
  try {
    return unkept ?? localStorage.getItem(KEY);
  } catch {
    return unkept;
  }
}

/**
 * Written at once and not a moment later, as `useRemembered` does it: it has to stand there before the order leaves, or
 * a second window that sends the same knows nothing of it.
 */
function write(order: SentOrder | null): void {
  const text = order && JSON.stringify(order);
  unkept = null;
  try {
    if (text === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, text);
  } catch {
    unkept = text;
  }
  for (const listener of listeners) listener();
}

function orderIn(text: string | null): SentOrder | null {
  try {
    const { id, at, email, lines, what, asked } = JSON.parse(text ?? "null") ?? {};
    const isOrder = typeof id === "string" && typeof at === "number" && Array.isArray(lines);
    const isOld = Date.now() - at > keptDays.sent * 86_400_000;
    if (!isOrder || isOld) return null;
    const known = Array.isArray(asked) ? asked.map(String) : [];
    return { id, at, lines, email: String(email), what: String(what), asked: known };
  } catch {
    return null;
  }
}

/** What is there at this moment, also from another window. */
export const readSent = (): SentOrder | null => orderIn(readText());

/** Only this one: another window may have sent another since. */
const forgetSent = (id: string): void => {
  if (readSent()?.id === id) write(null);
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  // From other windows. A page that Back has brought out of the browser's memory has heard nothing meanwhile.
  window.addEventListener("storage", listener);
  window.addEventListener("pageshow", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
    window.removeEventListener("pageshow", listener);
  };
}

/**
 * The order whose answer is missing. It outlives the tab: whoever sends the same basket again, from another tab or on
 * the next day, sends it with the same id, and the server sees that it has it.
 */
export function useSentOrder() {
  const text = useSyncExternalStore(subscribe, readText, () => null);
  const sent = useMemo(() => orderIn(text), [text]);
  return { sent, setSent: write, forgetSent };
}
