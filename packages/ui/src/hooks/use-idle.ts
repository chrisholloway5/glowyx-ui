"use client";

import { useEffect, useRef, useState } from "react";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseIdleOptions {
  /**
   * Called once when the time is over. `since` is the moment of the last sign of life, as
   * `Date.now()` gives it.
   */
  onIdle?: ((since: number) => void) | undefined;
  /** Called once when somebody is back. */
  onActive?: (() => void) | undefined;
  /** A name. All tabs of the site that use the same one count as one. Without it each counts alone. */
  tabs?: string | undefined;
  /** Counts as a sign of life for as long as it is `true`: while a video plays. Default `false`. */
  ignoreWhile?: boolean | undefined;
  /** Default `true`. */
  enabled?: boolean | undefined;
}

/** The longest a browser's timer waits. A longer one would run out at once. */
const LONGEST = 2 ** 31 - 1;
/** How often the other tabs hear of it, in milliseconds. */
const TELL_EVERY = 1000;

/** What only a person does. A scroll isn't there, as scripts do it too; what causes it is. */
const signs = ["pointerdown", "keydown", "input", "wheel", "touchstart", "touchmove", "dragover"];

/** The time stored for a name, or 0. Storage may be forbidden. */
function readTold(key: string | undefined): number {
  try {
    return (key && Number(localStorage.getItem(key))) || 0;
  } catch {
    return 0;
  }
}

/**
 * `true` once nobody has moved, pressed, typed, touched or scrolled for `after` milliseconds. It is
 * right again as soon as a sleeping computer wakes up: the first press doesn't count before the night
 * has.
 *
 * On a server and at first it is `false`. Reading and listening make no events, so never take
 * something away without a warning.
 */
export function useIdle(
  after: number,
  { onIdle, onActive, tabs, ignoreWhile = false, enabled = true }: UseIdleOptions = {},
): boolean {
  const [idle, setIdle] = useState(false);
  const settings = useStableCallback(() => ({ after, ignoreWhile }));
  const callIdle = useStableCallback(onIdle);
  const callActive = useStableCallback(onActive);
  const look = useRef<(() => void) | undefined>(undefined);

  useEffect(() => {
    if (!enabled) return;
    const key = tabs === undefined ? undefined : `glowyx-idle:${tabs}`;
    const stop = new AbortController();
    let last = Date.now();
    let away = false;
    let held = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let teller: ReturnType<typeof setTimeout> | undefined;
    let told = 0;
    let place = "";

    const change = (next: boolean) => {
      if (away === next) return;
      away = next;
      setIdle(next);
      if (next) callIdle(last);
      else callActive();
    };

    /** Tells the other tabs: later, so that all that listen here have asked for the old time first. */
    const tell = () => {
      if (key === undefined || teller !== undefined) return;
      const wait = Math.min(TELL_EVERY, Math.max(0, told + TELL_EVERY - Date.now()));
      teller = setTimeout(() => {
        teller = undefined;
        told = Date.now();
        try {
          if (last > readTold(key) || readTold(key) > told) localStorage.setItem(key, `${last}`);
        } catch {
          // Full, or forbidden: this tab counts alone.
        }
      }, wait);
    };

    const ask = () => {
      clearTimeout(timer);
      const now = Date.now();
      const { after, ignoreWhile } = settings();
      // Also in the moment it is let go, which is when the time begins.
      if (ignoreWhile || held) {
        last = now;
        tell();
      }
      held = ignoreWhile;
      // The clock was set back, here or since another tab wrote.
      last = Math.min(now, Math.max(last, Math.min(now, readTold(key))));
      const rest = last + after - now;
      change(rest <= 0);
      if (rest <= 0) return;
      // The other tabs mustn't run out while this one is held.
      const next = ignoreWhile && key !== undefined ? Math.max(TELL_EVERY, rest / 3) : rest;
      if (next < Number.POSITIVE_INFINITY) timer = setTimeout(ask, Math.min(LONGEST, next));
    };

    const live = () => {
      // First whether it was too late already. Asking every time would be a new timer for every move.
      if (!away && Date.now() - last >= settings().after) ask();
      last = Date.now();
      tell();
      if (away) ask();
    };

    const listen = (target: EventTarget, type: string, listener: (event: Event) => void) =>
      target.addEventListener(type, listener, {
        capture: true,
        passive: true,
        signal: stop.signal,
      });

    for (const type of signs) listen(window, type, live);
    listen(window, "pointermove", (event) => {
      // Some systems report a mouse that lies still, and browsers do when the page moves under it.
      const { screenX, screenY } = event as PointerEvent;
      const now = `${screenX} ${screenY}`;
      if (now === place) return;
      // The first one only says where the mouse lies, as when a dialog opens under it.
      const moved = place !== "";
      place = now;
      if (moved) live();
    });
    // A screen reader presses without a pointer. So does a script, but that isn't trusted.
    listen(window, "click", (event) => {
      if (event.isTrusted) live();
    });

    listen(window, "focus", ask);
    listen(window, "pageshow", ask);
    listen(document, "visibilitychange", () => {
      ask();
      if (!away && document.visibilityState !== "hidden") live();
    });
    listen(window, "storage", (event) => {
      const { key: changed, oldValue, newValue } = event as StorageEvent;
      if (key === undefined || changed !== key || !newValue) return;
      // Nobody was in any tab before this. A tab that slept may not have noticed.
      const before = Math.max(last, Number(oldValue));
      if (oldValue && Number(newValue) - before >= settings().after) {
        last = before;
        change(true);
      }
      ask();
    });

    look.current = ask;
    // Opening the page is a sign of life.
    tell();
    return () => {
      look.current = undefined;
      clearTimeout(timer);
      clearTimeout(teller);
      stop.abort();
      setIdle(false);
    };
  }, [enabled, tabs, settings, callIdle, callActive]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: asked again whenever the answer may differ.
  useEffect(() => look.current?.(), [after, ignoreWhile, enabled, tabs]);

  return idle;
}
