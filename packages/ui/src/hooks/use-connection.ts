"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useStore } from "../lib/use-store.js";
import { usePageVisible } from "./use-page-visible.js";

export type ConnectionStatus = "online" | "offline" | "checking";

export interface UseConnectionOptions {
  /**
   * How to find out whether requests get through: an address of your own server, or a function whose
   * promise says so. Any answer from the address counts, also a 404. Without it, only the browser's
   * word is left.
   */
  ping?: string | (() => Promise<boolean>) | undefined;
  /**
   * The waits before each new try while offline, in milliseconds. The last one repeats. Up to a fifth
   * is added by chance. Default `[2000, 5000, 15000, 30000]`.
   */
  interval?: readonly number[] | undefined;
  /** `false` stops looking, and says `"online"`. Default `true`. */
  enabled?: boolean | undefined;
}

interface Answer {
  /**
   * `"checking"` while a try runs that follows a sign of trouble or of its end. A try that repeats while
   * offline leaves it at `"offline"`, so that a notice doesn't flicker.
   */
  status: ConnectionStatus;
  /** When `status` changed last, as a time stamp. `null` until it does. */
  since: number | null;
  /** When the next try is due, as a time stamp, for a countdown. `null` when none is planned. */
  retryAt: number | null;
}

export interface UseConnectionReturn extends Answer {
  /** Tries now. Resolves with whether it got through. The same function at every render. */
  check: () => Promise<boolean>;
  /**
   * For a data layer: `false` when a request failed for want of an answer, `true` when one came. A
   * failure leads to a check, not straight to offline. The same function at every render.
   */
  report: (ok: boolean) => void;
}

const INTERVAL = [2000, 5000, 15_000, 30_000];
/** How long a ping may take, in milliseconds. */
const LIMIT = 8000;
/** The longest a browser's timer waits. A longer one would run out at once. */
const LONGEST = 2 ** 31 - 1;

const start: Answer = { status: "online", since: null, retryAt: null };
const onServer = () => start;

/** The browser is only to be trusted when it says no. */
const browserIsOffline = () => navigator.onLine === false;

/** Whether the server answered at all, whatever it said. */
async function answers(address: string, signal: AbortSignal): Promise<boolean> {
  const { origin, protocol } = new URL(address, location.href);
  // What another server answers may not be read, and needn't be.
  const elsewhere = origin !== location.origin;
  const response = await fetch(address, {
    cache: "no-store",
    credentials: "omit",
    signal,
    ...(elsewhere ? { mode: "no-cors" } : { redirect: "manual" }),
  });
  // Without encryption a hotel's sign-in page may stand in for the server, and sends people on to its
  // own address. With it nobody can, so a redirect is the server's.
  return response.type !== "opaqueredirect" || protocol === "https:";
}

/** Asks once, and gives up when `signal` says so. A ping that fails in any way is a no. */
function gotThrough(
  ping: NonNullable<UseConnectionOptions["ping"]>,
  signal: AbortSignal,
): Promise<boolean> {
  const answer = Promise.resolve().then(() =>
    typeof ping === "function" ? ping() : answers(ping, signal),
  );
  const givenUp = new Promise<boolean>((resolve) => {
    signal.addEventListener("abort", () => resolve(false), { once: true });
  });
  return Promise.race([answer, givenUp]).catch(() => false);
}

/** Holds what is known, and plans the tries. Outside of React, so that each event is heard once. */
function createWatch() {
  let answer = start;
  let options: UseConnectionOptions = {};
  let visible = true;
  let running = false;
  let tries = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let current: { stop: () => void; result: Promise<boolean> } | undefined;
  const listeners = new Set<() => void>();

  const set = (status: ConnectionStatus, retryAt: number | null = null) => {
    const since = status === answer.status ? answer.since : Date.now();
    if (status === answer.status && retryAt === answer.retryAt) return;
    answer = { status, since, retryAt };
    for (const listener of listeners) listener();
  };

  const forget = () => {
    clearTimeout(timer);
    current?.stop();
    current = undefined;
  };

  /** Offline, with the next try planned if one can be made. */
  const fail = () => {
    clearTimeout(timer);
    // Without a ping there is nothing to try, and without a network it would only cost battery: the
    // browser says when that is back.
    if (!options.ping || !visible || browserIsOffline()) {
      set("offline");
      return;
    }
    const waits = options.interval?.length ? options.interval : INTERVAL;
    const wait = waits[Math.min(tries, waits.length - 1)] ?? 0;
    // A thousand clients that lost the server together shouldn't all come back in the same second.
    const ms = Math.min(LONGEST, Math.max(0, wait) * (1 + Math.random() * 0.2));
    tries += 1;
    set("offline", Date.now() + ms);
    timer = setTimeout(() => void look(), ms);
  };

  const succeed = () => {
    forget();
    tries = 0;
    set("online");
  };

  /** One try. Whoever asks while one runs gets the same answer. */
  const look = (): Promise<boolean> => {
    if (current) return current.result;
    clearTimeout(timer);
    const { ping } = options;
    if (!ping) {
      const ok = !browserIsOffline();
      if (ok) succeed();
      else fail();
      return Promise.resolve(ok);
    }
    // The time that was announced is over, whatever comes of it.
    set(answer.status);
    const controller = new AbortController();
    const limit = setTimeout(() => controller.abort(), LIMIT);
    const stop = () => {
      clearTimeout(limit);
      controller.abort();
    };
    const mine = {
      stop,
      result: gotThrough(ping, controller.signal).then((ok) => {
        clearTimeout(limit);
        // Something later has settled it: an event of the browser, or a report.
        if (current !== mine) return answer.status === "online";
        current = undefined;
        if (ok) succeed();
        else fail();
        return ok;
      }),
    };
    current = mine;
    return mine.result;
  };

  const doubt = () => {
    set("checking");
    void look();
  };

  const watch = {
    answer: () => answer,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    setOptions(next: UseConnectionOptions) {
      options = next;
    },
    check(): Promise<boolean> {
      if (!running) return Promise.resolve(true);
      // Somebody pressed a button and wants to see that something happens.
      if (options.ping) set("checking");
      return look();
    },
    report(ok: boolean) {
      if (!running) return;
      if (ok) {
        if (answer.status !== "online") succeed();
        return;
      }
      if (answer.status !== "online") return;
      if (options.ping) doubt();
      // Nothing can be asked. One lost request isn't an outage, unless the browser says so too.
      else if (browserIsOffline()) fail();
    },
    setVisible(next: boolean) {
      if (next === visible) return;
      visible = next;
      if (!running || answer.status !== "offline") return;
      clearTimeout(timer);
      if (!next) {
        if (!current) set("offline");
      } else if (!browserIsOffline()) void look();
    },
    start(isVisible: boolean) {
      running = true;
      visible = isVisible;
      const lost = () => {
        forget();
        tries = 0;
        fail();
      };
      const back = () => {
        forget();
        tries = 0;
        if (options.ping) doubt();
        else succeed();
      };
      window.addEventListener("offline", lost);
      window.addEventListener("online", back);
      if (browserIsOffline()) lost();
      return () => {
        running = false;
        window.removeEventListener("offline", lost);
        window.removeEventListener("online", back);
        forget();
        tries = 0;
        set("online");
      };
    },
  };
  return watch;
}

/**
 * Whether requests get through. The browser's `navigator.onLine` is only sure when it says no: a
 * virtual network adapter or a hotel's sign-in page makes it say yes for ever. So this believes the
 * browser when it says that the connection is gone, and asks your server whether it is back.
 *
 * On a server and while the page wakes up the status is `"online"`.
 */
export function useConnection(options: UseConnectionOptions = {}): UseConnectionReturn {
  const { ping, interval, enabled = true } = options;
  const [watch] = useState(createWatch);
  const visible = usePageVisible();
  const isVisible = useRef(visible);
  const answer = useStore(watch.subscribe, watch.answer, onServer);

  // No dependencies on purpose: a ping written in the render is another function each time, and only
  // the last one counts.
  useEffect(() => {
    watch.setOptions({ ping, interval });
  });

  useEffect(() => {
    isVisible.current = visible;
    watch.setVisible(visible);
  }, [watch, visible]);

  useEffect(() => {
    if (enabled) return watch.start(isVisible.current);
  }, [watch, enabled]);

  const check = useCallback(() => watch.check(), [watch]);
  const report = useCallback((ok: boolean) => watch.report(ok), [watch]);
  return { ...answer, check, report };
}
