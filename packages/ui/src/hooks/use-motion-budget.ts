"use client";

import { useStore } from "../lib/use-store.js";
import { useMotionScope } from "./use-motion-scope.js";
import { useReducedMotion } from "./use-reduced-motion.js";

/**
 * `less`: the battery runs low, somebody saves data, or the page can't keep up. `still`: somebody has
 * asked the system for less motion, or has paused the page.
 */
export type MotionBudget = "full" | "less" | "still";

export interface UseMotionBudgetOptions {
  /** `false` leaves out how smoothly the page runs. Default `true`. */
  measure?: boolean | undefined;
}

/** A frame that took longer is one that people see as a jerk: fewer than 25 in a second. */
const SLOW = 40;
/** This share of slow frames is too many. */
const TOO_MANY = 0.25;
/** How long it looks at the frames, in milliseconds. */
const LOOK = 1000;
/** A longer pause is no slow frame: a computer that slept, a dialog, or a browser that rests the page. */
const PAUSE = 500;
/** A page that has just come has other things to do, so it looks after this. */
const SETTLE = 2000;
/** How long it rests after a look at which all was well. */
const REST = 10_000;
/** Below this and not charging, the battery runs low. */
const LOW = 0.2;

interface Battery extends EventTarget {
  level: number;
  charging: boolean;
}

interface Connection extends EventTarget {
  saveData?: boolean | undefined;
}

/** One answer for the whole page. It is looked for while somebody listens, and forgotten after that. */
function share(look: (set: (answer: boolean) => void) => () => void) {
  let answer = false;
  let end: (() => void) | undefined;
  const listeners = new Set<() => void>();
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      end ??= look((next) => {
        if (next === answer) return;
        answer = next;
        for (const each of listeners) each();
      });
      return () => {
        listeners.delete(listener);
        if (listeners.size) return;
        end?.();
        end = undefined;
        answer = false;
      };
    },
    read: () => answer,
  };
}

const device = () =>
  navigator as Navigator & {
    connection?: Connection | undefined;
    getBattery?: (() => Promise<Battery>) | undefined;
  };
const savesData = () => device().connection?.saveData === true;

const saving = share((set) => {
  const { connection, getBattery } = device();
  let battery: Battery | undefined;
  let isOver = false;
  const look = () =>
    set(savesData() || (battery !== undefined && battery.level < LOW && !battery.charging));
  connection?.addEventListener?.("change", look);
  getBattery?.call(navigator).then(
    (found) => {
      if (isOver) return;
      battery = found;
      battery.addEventListener("levelchange", look);
      battery.addEventListener("chargingchange", look);
      look();
    },
    // A frame may not be allowed to ask.
    () => {},
  );
  look();
  return () => {
    isOver = true;
    connection?.removeEventListener?.("change", look);
    battery?.removeEventListener("levelchange", look);
    battery?.removeEventListener("chargingchange", look);
  };
});

const jerking = share((set) => {
  let frame = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** One bad second may be a page that loads, two in a row are a page that can't keep up. */
  let wasBad = false;
  let isSure = false;

  const look = () => {
    let began: number | undefined;
    let last = 0;
    let count = 0;
    let slow = 0;
    const step = (now: number) => {
      began ??= now;
      if (now > began) {
        count++;
        if (now - last > SLOW) slow++;
      }
      if (now - last > PAUSE && now > began) return plan(SETTLE);
      last = now;
      if (now - began < LOOK) {
        frame = requestAnimationFrame(step);
        return;
      }
      const isBad = slow / count > TOO_MANY;
      // It stays so: what is less by now would run smoothly, and begin all over again.
      if (isBad && wasBad) {
        isSure = true;
        return set(true);
      }
      wasBad = isBad;
      plan(isBad ? 0 : REST);
    };
    frame = requestAnimationFrame(step);
  };
  const plan = (wait: number) => {
    timer = setTimeout(look, wait);
  };
  const rest = () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
  };
  const begin = () => {
    rest();
    wasBad = false;
    if (document.visibilityState !== "hidden" && !isSure) plan(SETTLE);
  };

  begin();
  document.addEventListener("visibilitychange", begin);
  return () => {
    rest();
    document.removeEventListener("visibilitychange", begin);
  };
});

const never = () => () => {};
const no = () => false;

/**
 * How much may move on this page now. `"still"` while somebody asks the system for less motion, or has
 * paused this part of the page with a `PauseMotionButton`.
 * `"less"` while the battery is under a fifth and not charging, while the browser saves data, and
 * once the page has jerked for two seconds. Else `"full"`, as on a server.
 *
 * All components share one look at it. Not every browser tells of the battery and of saving data;
 * the frames and reduced motion work in all of them.
 */
export function useMotionBudget({ measure = true }: UseMotionBudgetOptions = {}): MotionBudget {
  const isStill = useReducedMotion();
  const isPaused = useMotionScope()?.paused === true;
  // Known at once, so that a film isn't begun first and taken away again.
  const isSaving = useStore(saving.subscribe, () => savesData() || saving.read(), no);
  const isJerking = useStore(
    measure ? jerking.subscribe : never,
    () => measure && jerking.read(),
    no,
  );
  if (isStill || isPaused) return "still";
  return isSaving || isJerking ? "less" : "full";
}
