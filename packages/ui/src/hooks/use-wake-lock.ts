"use client";

import { useEffect } from "react";
import { useStore } from "../lib/use-store.js";
import { useHydrated } from "./use-hydrated.js";
import { usePageVisible } from "./use-page-visible.js";

export interface UseWakeLockReturn {
  /** Whether the screen is really kept on for this component now. */
  active: boolean;
  /** Whether the browser can do it. `undefined` on a server and until the page is hydrated. */
  supported: boolean | undefined;
  /** Why the browser refused, such as to save power. `undefined` while nothing is wrong. */
  error: Error | undefined;
}

type State = Pick<UseWakeLockReturn, "active" | "error">;

// The page has one lock, however many components want it.
const idle: State = { active: false, error: undefined };
let state = idle;
let holders = 0;
/** Whether the lock is held, or the browser still has to answer. */
let taken = false;
/** Gives back the lock, or the one the browser hasn't answered about yet. */
let letGo: (() => void) | undefined;
const listeners = new Set<() => void>();

function setState(next: State): void {
  state = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getState = () => state;
const getServerState = () => idle;

/** Missing in older browsers, and on a page without https. */
const wakeLock = () => (navigator as { wakeLock?: WakeLock }).wakeLock;

/** Asks once. After a refusal or a loss it is asked again only when somebody holds it anew. */
function ask(api: WakeLock): () => void {
  taken = true;
  setState(idle);
  let wanted = true;
  let lock: WakeLockSentinel | undefined;
  const release = () => {
    // It may be gone already: the browser takes it back by itself when the page is hidden.
    lock?.release().catch(() => {});
  };
  api.request("screen").then(
    (given) => {
      lock = given;
      if (!wanted) {
        release();
        return;
      }
      taken = !given.released;
      setState({ active: taken, error: undefined });
      given.addEventListener("release", () => {
        if (!wanted) return;
        taken = false;
        setState(idle);
      });
    },
    (error: Error) => {
      if (!wanted) return;
      taken = false;
      setState({ active: false, error });
    },
  );
  return () => {
    wanted = false;
    taken = false;
    release();
    setState(idle);
  };
}

function hold(): (() => void) | undefined {
  const api = wakeLock();
  if (!api) return;
  holders += 1;
  if (!taken) letGo = ask(api);
  return () => {
    holders -= 1;
    if (holders === 0) letGo?.();
  };
}

/**
 * Keeps the screen from going dark while `wanted` is true and the page is seen. The browser lets go
 * whenever the page is hidden; here it is asked again when people come back.
 */
export function useWakeLock(wanted: boolean): UseWakeLockReturn {
  const visible = usePageVisible();
  const hydrated = useHydrated();
  const { active, error } = useStore(subscribe, getState, getServerState);

  useEffect(() => {
    if (wanted && visible) return hold();
  }, [wanted, visible]);

  return {
    active: wanted && active,
    supported: hydrated ? wakeLock() !== undefined : undefined,
    error: wanted ? error : undefined,
  };
}
