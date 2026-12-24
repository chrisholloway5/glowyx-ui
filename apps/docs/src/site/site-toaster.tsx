"use client";

import { Toaster } from "glowyx-ui";
import { useEffect, useSyncExternalStore } from "react";

let others = 0;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
function add(count: number) {
  others += count;
  for (const listener of listeners) listener();
}

/** Counts as one for as long as it stands on the page. */
function join(): () => void {
  add(1);
  return () => add(-1);
}

/** The toasts of the whole site. Every Toaster draws every toast, so it leaves while another is there. */
export function SiteToaster() {
  const alone = useSyncExternalStore(
    subscribe,
    () => others === 0,
    () => true,
  );
  return alone ? <Toaster /> : null;
}

/** Stands beside a scene that brings a Toaster of its own. */
export function OwnToaster() {
  useEffect(join, []);
  return null;
}
