"use client";

import {
  type Ref,
  type RefObject,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import { multiplier, safeSeconds } from "../lib/effect-numbers.js";
import type { IconPart } from "../lib/icon-parts.js";
import { useAttach } from "./use-attach.js";
import { useReducedMotion } from "./use-reduced-motion.js";
import { useRunning } from "./use-running.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface IconMotionActions {
  /** Plays the icon. While it plays already, this changes nothing. */
  play: () => void;
  /** Ends an icon that repeats. The movement under way goes on to its end, so that nothing jumps. */
  stop: () => void;
}

export interface IconMotionOptions {
  /**
   * What plays the icon. `"hover"`: a pointer on the button, link or menu item around the icon, or the
   * keyboard's focus on it. `"view"`: the icon comes on screen, once. `"none"`: only `playKey` and
   * `actionsRef`. Default `"hover"`.
   */
  trigger?: "hover" | "view" | "none" | undefined;
  /**
   * How many times it plays in a row. `"infinite"` goes on while the pointer or the focus stays, and
   * without one of them until `stop()`. Off screen and in a hidden tab it rests. Default `1`.
   */
  repeat?: number | "infinite" | undefined;
  /** Seconds between two of them. Default `0.6`. */
  rest?: number | undefined;
  /** `2` plays twice as fast. `0` plays nothing. Default `1`. */
  speed?: number | undefined;
  /** Plays the icon each time this value changes, such as a count of messages. Not when the page opens. */
  playKey?: unknown | undefined;
  /** Receives `play()` and `stop()`, to play the icon from your own code. */
  actionsRef?: Ref<IconMotionActions> | undefined;
}

/** From the start of its first movement until its last one is over. */
interface Run {
  parts: readonly IconPart[];
  /** The movements under way. Empty between two repetitions. */
  animations: Animation[];
  /** How many times it still begins. */
  left: number;
  /** Whether a pointer or the focus began it. An endless one then lasts as long as they stay. */
  hovered: boolean;
  /** Set when the next repetition waits for the icon to be seen. */
  waiting: boolean;
  timer: ReturnType<typeof setTimeout> | undefined;
}

/**
 * What a person presses. A button switches pointer events off for the icon in it, so listening on the
 * icon alone would never play it there, and elsewhere only on the few pixels of its lines.
 */
const pressable =
  "a,button,summary,label,[role=button],[role=link],[role=switch],[role=tab],[role=option],[role=radio],[role=checkbox],[role^=menuitem],[data-icon-trigger]";
const disabled = ":disabled,[aria-disabled=true],[data-disabled]";
const triggerOf = (icon: SVGSVGElement) => icon.closest(pressable) ?? icon;

/**
 * Plays the movements of `parts` on the elements in the svg that are marked `data-part="0"`,
 * `data-part="1"` and so on. An element whose movement has an `origin` needs it as its
 * `transform-origin`. Where the browser has no `element.animate`, and with reduced motion, the icon
 * stands still.
 */
export function useIconMotion(
  ref: RefObject<SVGSVGElement | null>,
  parts: readonly IconPart[],
  {
    trigger = "hover",
    repeat = 1,
    rest = 0.6,
    speed = 1,
    playKey,
    actionsRef,
  }: IconMotionOptions = {},
): void {
  const endless = repeat === "infinite" || repeat === Number.POSITIVE_INFINITY;
  const times = endless ? Number.POSITIVE_INFINITY : Math.max(1, Math.floor(repeat as number) || 1);
  const reduced = useReducedMotion();
  // An icon that plays once on hover needs nobody to watch it: a list may hold hundreds of them.
  const nothing = useRef<SVGSVGElement>(null);
  const seen = useRunning(times > 1 || trigger === "view" ? ref : nothing);

  const run = useRef<Run | null>(null);
  const held = useRef({ pointer: false, focus: false });

  const cancel = useCallback(() => {
    const now = run.current;
    run.current = null;
    clearTimeout(now?.timer);
    for (const animation of now?.animations ?? []) animation.cancel();
  }, []);

  const begin = useStableCallback((now: Run) => {
    // `repeat` may have become smaller on the way. One that was endless then has played enough.
    now.left = now.left > times && !Number.isFinite(now.left) ? 0 : Math.min(now.left, times);
    // A button that is taken out of use hears of no blur, and in some browsers of no leave.
    if (ref.current && triggerOf(ref.current).matches(disabled)) {
      held.current = { pointer: false, focus: false };
    }
    const letGo = endless && now.hovered && !held.current.pointer && !held.current.focus;
    if (now.left < 1 || letGo) {
      run.current = null;
      return;
    }
    now.waiting = times > 1 && !seen;
    if (now.waiting) return;
    now.left -= 1;

    const rate = multiplier(speed);
    let last: Animation | undefined;
    let longest = -1;
    now.parts.forEach(({ motion }, index) => {
      const element = motion && ref.current?.querySelector(`[data-part="${index}"]`);
      if (!element || typeof element.animate !== "function") return;
      const { keyframes, duration, delay = 0, easing = "linear" } = motion;
      const animation = element.animate(keyframes, {
        duration: duration / rate,
        delay: delay / rate,
        easing,
      });
      now.animations.push(animation);
      if (duration + delay <= longest) return;
      longest = duration + delay;
      last = animation;
    });
    if (!last) {
      run.current = null;
      return;
    }
    last.onfinish = () => {
      now.animations = [];
      if (now.left < 1) run.current = null;
      // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
      else now.timer = setTimeout(() => begin(now), safeSeconds(rest) * 1000);
    };
  });

  const start = useStableCallback((hovered: boolean) => {
    if (reduced || !(speed > 0)) return;
    const now = run.current;
    if (!now) {
      run.current = {
        parts,
        animations: [],
        left: times,
        hovered,
        waiting: false,
        timer: undefined,
      };
      begin(run.current);
    } else if (endless) {
      // Either it goes on, though stop() was called, or it no longer hangs on the pointer alone.
      now.hovered = hovered && (now.hovered || now.left < 1);
      now.left = times;
    }
  });

  const listen = useCallback(
    (icon: SVGSVGElement) => {
      if (trigger !== "hover") return;
      const target = triggerOf(icon);
      const hold = (by: "pointer" | "focus") => {
        if (target.matches(disabled)) return;
        held.current[by] = true;
        start(true);
      };
      const enter = () => hold("pointer");
      const leave = () => {
        held.current.pointer = false;
      };
      // A press focuses the button too, and has played the icon when the pointer came.
      const focus = (event: Event) => {
        if ((event.target as Element).matches(":focus-visible")) hold("focus");
      };
      const blur = () => {
        held.current.focus = false;
      };
      target.addEventListener("pointerenter", enter);
      target.addEventListener("pointerleave", leave);
      target.addEventListener("focusin", focus);
      target.addEventListener("focusout", blur);
      return () => {
        target.removeEventListener("pointerenter", enter);
        target.removeEventListener("pointerleave", leave);
        target.removeEventListener("focusin", focus);
        target.removeEventListener("focusout", blur);
        held.current = { pointer: false, focus: false };
      };
    },
    [trigger, start],
  );
  useAttach(ref, listen);

  useImperativeHandle(
    actionsRef,
    () => ({
      play: () => start(false),
      stop: () => {
        const now = run.current;
        if (now?.animations.length) now.left = 0;
        else cancel();
      },
    }),
    [start, cancel],
  );

  useEffect(() => {
    if (reduced) cancel();
  }, [reduced, cancel]);

  useEffect(() => {
    const now = run.current;
    if (!now || now.parts === parts) return;
    // Parts written inside a component are new in every render, and mostly the same drawing.
    if (JSON.stringify(now.parts) === JSON.stringify(parts)) now.parts = parts;
    else cancel();
  }, [parts, cancel]);

  const viewed = useRef(false);
  useEffect(() => {
    if (seen && run.current?.waiting) begin(run.current);
    if (trigger !== "view" || !seen || viewed.current) return;
    viewed.current = true;
    start(false);
  }, [seen, trigger, begin, start]);

  const lastKey = useRef(playKey);
  useEffect(() => {
    if (Object.is(lastKey.current, playKey)) return;
    lastKey.current = playKey;
    start(false);
  }, [playKey, start]);

  useEffect(
    () => () => {
      cancel();
      viewed.current = false;
    },
    [cancel],
  );
}
