"use client";

import { type RefObject, useEffect, useState } from "react";
import { isApple, isEditable, matchesHotkey, parseHotkey } from "../lib/hotkey.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseHeldKeyOptions {
  /** Counts only while the focus is in this element. Without it, anywhere on the page. */
  target?: RefObject<Element | null> | undefined;
  /**
   * Counts a key also while the focus is where people type. Shift, Alt, Ctrl and Command always do,
   * as they write nothing. Default `false`.
   */
  inFields?: boolean | undefined;
  /** `false` listens to nothing and answers `false`. Default `true`. */
  enabled?: boolean | undefined;
  /** Called at each change. Each `true` is followed by a `false`, also when the component goes. */
  onChange?: ((held: boolean) => void) | undefined;
}

/** What key, pointer and drag events all have. */
interface WithModifiers extends Event {
  shiftKey: boolean;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  getModifierState?(key: string): boolean;
}

type Modifier = "shift" | "alt" | "ctrl" | "meta";

const modifiers: Readonly<Record<string, Modifier | "mod">> = {
  shift: "shift",
  alt: "alt",
  option: "alt",
  ctrl: "ctrl",
  control: "ctrl",
  meta: "meta",
  cmd: "meta",
  command: "meta",
  mod: "mod",
};

/**
 * What says which modifiers are down. During a drag of the browser's own only the last. Not the wheel:
 * a pinch on a trackpad is one with Ctrl, though nobody holds it.
 */
const signs = ["keydown", "keyup", "pointermove", "pointerdown", "pointerup", "dragover"];

/** Which modifier it is on this keyboard, or `undefined` for any other key. */
function modifierOf(key: string): Modifier | undefined {
  const name = key.trim().toLowerCase();
  const modifier = Object.hasOwn(modifiers, name) ? modifiers[name] : undefined;
  return modifier === "mod" ? (isApple() ? "meta" : "ctrl") : modifier;
}

function isDown(modifier: Modifier, event: WithModifiers): boolean {
  // AltGr, which writes an @ on a German keyboard, says it is Ctrl and Alt on Windows. On a Mac it is
  // another word for Option.
  if (
    (modifier === "alt" || modifier === "ctrl") &&
    !isApple() &&
    event.getModifierState?.("AltGraph")
  ) {
    return false;
  }
  return event[`${modifier}Key`];
}

/**
 * `true` while `key` is held down: `"shift"`, `"alt"`, `"ctrl"`, `"meta"`, `"mod"` (Command on a Mac,
 * Ctrl elsewhere), `"space"`, or any one key as `useHotkey` writes it. It lets go when the window
 * loses the focus, and each move of the pointer mends what a system dialog swallowed.
 *
 * In a handler of an event, read `event.shiftKey` instead. To act on a press, take `useHotkey`.
 */
export function useHeldKey(
  key: string,
  { target, inFields = false, enabled = true, onChange }: UseHeldKeyOptions = {},
): boolean {
  const [held, setHeld] = useState(false);
  const callChange = useStableCallback(onChange);

  useEffect(() => {
    if (!enabled) return;
    const page = target?.current?.ownerDocument ?? document;
    const view = page.defaultView ?? window;
    const apple = isApple();
    const modifier = modifierOf(key);
    const hotkey = modifier ? undefined : parseHotkey(key);
    const stop = new AbortController();

    let modifierDown = false;
    /** The places on the keyboard that are down, and whether Command was down with them. */
    const places = new Map<string, boolean>();
    let told = false;

    const tell = (focusIsInside = isInside()) => {
      const next = (modifierDown || places.size > 0) && focusIsInside;
      if (next === told) return;
      told = next;
      setHeld(next);
      callChange(next);
    };
    function isInside(): boolean {
      if (!target) return true;
      const element = target.current;
      const { activeElement } = (element?.getRootNode() ?? page) as Document | ShadowRoot;
      return element?.contains(activeElement) === true;
    }
    const letGo = () => {
      modifierDown = false;
      places.clear();
      tell();
    };

    const readKey = (event: KeyboardEvent) => {
      // A browser that fills in a form sends a keydown without a key.
      if (!hotkey || !event.key) return;
      const place = event.code || event.key.toLowerCase();
      if (event.type === "keyup") {
        // By its place: with Shift let go first, the key that wrote "!" is a "1" when it comes up.
        places.delete(place);
        return;
      }
      const { ctrlKey: ctrl, metaKey: meta, altKey: alt, shiftKey: shift } = event;
      // Other keys may be down with it. Only the key itself counts here.
      if (!matchesHotkey(event, { ...hotkey, mod: false, ctrl, meta, alt, shift })) return;
      if (!inFields && isEditable(event.composedPath()[0] ?? null)) return;
      places.set(place, meta);
    };

    const onSign = (event: WithModifiers) => {
      if (event.type.startsWith("key")) readKey(event as Event as KeyboardEvent);
      if (modifier) modifierDown = isDown(modifier, event);
      // A Mac never says that a key came up while Command was down.
      if (apple && places.size > 0) {
        for (const [place, withCommand] of places) {
          if (event.metaKey) places.set(place, true);
          else if (withCommand) places.delete(place);
        }
      }
      tell();
    };

    // First of all, so that nobody who stops an event keeps it from us.
    const options = { capture: true, passive: true, signal: stop.signal };
    for (const type of signs) {
      view.addEventListener(type, onSign as (event: Event) => void, options);
    }
    view.addEventListener(
      "blur",
      (event) => event.target === event.currentTarget && letGo(),
      options,
    );
    page.addEventListener("visibilitychange", () => page.hidden && letGo(), options);
    // The browser's own menu swallows what comes up while it is open. One of the page's doesn't, and
    // it says so by preventDefault, hence last of all.
    view.addEventListener("contextmenu", (event) => event.defaultPrevented || letGo(), {
      signal: stop.signal,
    });
    if (target) {
      view.addEventListener("focusin", () => tell(), options);
      // On its way to another element, the next event knows. Else it is nowhere now.
      view.addEventListener("focusout", (event) => event.relatedTarget || tell(false), options);
    }

    return () => {
      stop.abort();
      letGo();
    };
  }, [key, target, inFields, enabled, callChange]);

  return enabled && held;
}
