"use client";

import { useEffect, useInsertionEffect, useState } from "react";
import { useStore } from "../lib/use-store.js";

/**
 * `ready`: a new version waits until nobody has the old one open, or has taken over behind this page,
 * which is still the old one. `applying`: it takes over, and then the page is loaded anew.
 */
export type AppUpdateStatus = "none" | "ready" | "applying";

export interface UseAppUpdateOptions {
  /** How often it looks for a new version, in milliseconds. `0` for never. Default an hour. */
  every?: number | undefined;
  /** What tells your worker to call `skipWaiting()`. Default `{ type: "SKIP_WAITING" }`. */
  message?: unknown | undefined;
  /** Default `true`. */
  enabled?: boolean | undefined;
}

export interface UseAppUpdateReturn {
  status: AppUpdateStatus;
  /** Looks now. Resolves with whether a new version waits. */
  check: () => Promise<boolean>;
  /** Changes to the new version and loads the page anew. What isn't saved is lost. */
  apply: () => void;
}

const HOUR = 3_600_000;
/** A worker that doesn't know the message says nothing. After this people may try again. */
const PATIENCE = 5000;
/** The longest a browser's timer waits. A longer one would run out at once. */
const LONGEST = 2 ** 31 - 1;

const onServer = () => "none" as const;

/** Not there on a page without HTTPS, and a frame with `sandbox` may not even ask. */
function workers(): ServiceWorkerContainer | undefined {
  try {
    return navigator.serviceWorker;
  } catch {
    return undefined;
  }
}

/** Waits until a worker is installed, or has failed to. */
const settled = (worker: ServiceWorker | null, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    if (worker?.state !== "installing" || signal.aborted) return resolve();
    worker.addEventListener("statechange", () => resolve(), { once: true, signal });
    signal.addEventListener("abort", () => resolve(), { once: true });
  });

function createWatch() {
  let options: UseAppUpdateOptions = {};
  let status: AppUpdateStatus = "none";
  let watched: { registration: ServiceWorkerRegistration; signal: AbortSignal } | undefined;
  /** Another tab has changed to the new version, or its worker didn't wait. Only this page is old. */
  let isOld = false;
  let last = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let patience: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();

  const set = (next: AppUpdateStatus) => {
    clearTimeout(patience);
    if (next === status) return;
    status = next;
    for (const listener of listeners) listener();
  };

  /** Without a controller this is the first visit, and what waits is no update. */
  const isThere = () =>
    Boolean(
      watched && (isOld || (watched.registration.waiting && navigator.serviceWorker.controller)),
    );
  const look = () => {
    if (status !== "applying") set(isThere() ? "ready" : "none");
  };
  const follow = async () => {
    if (!watched) return;
    const { registration, signal } = watched;
    await settled(registration.installing, signal);
    if (!signal.aborted) look();
  };

  const every = () => options.every ?? HOUR;
  const plan = () => {
    clearTimeout(timer);
    const isWanted = watched && every() > 0 && document.visibilityState !== "hidden";
    if (isWanted) timer = setTimeout(check, Math.min(LONGEST, every()));
  };
  const check = async () => {
    if (!watched) return false;
    const { registration } = watched;
    last = Date.now();
    plan();
    try {
      await registration.update();
    } catch {
      // Without a network nothing is known, and what waited still waits.
    }
    await follow();
    return isThere();
  };

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    read: () => status,
    use(next: UseAppUpdateOptions) {
      const before = every();
      options = next;
      if (every() !== before) plan();
    },
    start() {
      const container = workers();
      if (!container) return;
      const end = new AbortController();
      const { signal } = end;
      let { controller } = container;
      container.ready.then((registration) => {
        if (signal.aborted) return;
        watched = { registration, signal };
        last = Date.now();
        registration.addEventListener("updatefound", follow, { signal });
        follow();
        plan();
      });
      container.addEventListener(
        "controllerchange",
        () => {
          // The first worker of all makes nothing old.
          isOld ||= controller !== null;
          controller = container.controller;
          // Another tab may have changed to it. This one keeps what somebody is writing.
          look();
        },
        { signal },
      );
      document.addEventListener(
        "visibilitychange",
        () => {
          if (every() > 0 && !document.hidden && Date.now() - last >= every()) check();
          else plan();
        },
        { signal },
      );
      return () => {
        end.abort();
        clearTimeout(timer);
        watched = undefined;
        set("none");
      };
    },
    check,
    apply() {
      if (!isThere() || status === "applying") return;
      const waiting = watched?.registration.waiting;
      set("applying");
      // Also when somebody stays, because the page asks whether to leave what isn't saved.
      patience = setTimeout(() => set(isThere() ? "ready" : "none"), PATIENCE);
      if (!waiting) return location.reload();
      // Also when the notice with the button has gone by then: people have said yes.
      const until = Date.now() + PATIENCE;
      const load = () => {
        if (Date.now() < until) location.reload();
      };
      navigator.serviceWorker.addEventListener("controllerchange", load, { once: true });
      waiting.postMessage(options.message ?? { type: "SKIP_WAITING" });
    },
  };
}

/**
 * Tells when a new version of a web app has been loaded behind the open one, and changes to it when
 * people say so. It watches the service worker that your app has registered, and registers none.
 */
export function useAppUpdate({
  every,
  message,
  enabled = true,
}: UseAppUpdateOptions = {}): UseAppUpdateReturn {
  const [watch] = useState(createWatch);
  const status = useStore(watch.subscribe, () => watch.read(), onServer);

  useInsertionEffect(() => watch.use({ every, message }));
  useEffect(() => (enabled ? watch.start() : undefined), [watch, enabled]);

  return { status, check: watch.check, apply: watch.apply };
}
