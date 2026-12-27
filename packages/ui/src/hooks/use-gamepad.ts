"use client";

import { useEffect, useRef, useState } from "react";
import { useFrame } from "./use-frame.js";
import { usePageVisible } from "./use-page-visible.js";
import { useStableCallback } from "./use-stable-callback.js";

/** One controller, as it is at one moment. */
export interface GamepadState {
  /** The browser's number for it. When it is unplugged, another one may get the same. */
  index: number;
  /** The browser's name for it, such as `"Wireless Controller"`. */
  id: string;
  /** Whether each button is down. */
  buttons: readonly boolean[];
  /** How far each button is pressed, from 0 to 1, for triggers. */
  values: readonly number[];
  /** Where the sticks are, from -1 to 1: across and down for each. */
  axes: readonly number[];
}

export interface UseGamepadOptions {
  /** How far a stick may stand off its middle and still count as 0, from 0 to 1. Default `0.15`. */
  deadZone?: number | undefined;
  /** Called once for each button that goes down, not for one that is held since before the component came. */
  onPress?: ((button: number, pad: GamepadState) => void) | undefined;
  /** Called once for each button that comes up, also when its controller goes or the page is hidden. */
  onRelease?: ((button: number, pad: GamepadState) => void) | undefined;
}

export interface UseGamepadReturn {
  /** The controllers that are there. Browsers show one only after a button of it was pressed. */
  pads: readonly GamepadState[];
}

const NONE: readonly GamepadState[] = [];

/** Two places are enough for a hand, and a stick that trembles draws nothing anew. */
const round = (value: number) => Math.round(value * 100) / 100 || 0;

/** Begins at 0 where the dead zone ends, so that nothing jumps there. */
const push = (value: number, deadZone: number) =>
  round(Math.sign(value) * Math.min(1, Math.max(0, Math.abs(value) - deadZone) / (1 - deadZone)));

function readPads(deadZone: number): GamepadState[] {
  let found: readonly (Gamepad | null)[] = [];
  try {
    found = navigator.getGamepads?.() ?? [];
  } catch {
    // A frame may not be allowed to ask.
  }
  return Array.from(found).flatMap((pad) =>
    pad
      ? {
          index: pad.index,
          id: pad.id,
          buttons: pad.buttons.map(({ pressed }) => pressed),
          values: pad.buttons.map(({ value }) => round(value)),
          axes: pad.axes.map((value) => push(value, deadZone)),
        }
      : [],
  );
}

const sameList = (a: readonly unknown[], b: readonly unknown[]) =>
  a.length === b.length && a.every((value, at) => value === b[at]);

const isOne = (a: GamepadState) => (b: GamepadState) => a.index === b.index && a.id === b.id;

const samePad = (a: GamepadState, b: GamepadState | undefined) =>
  b !== undefined &&
  isOne(a)(b) &&
  sameList(a.buttons, b.buttons) &&
  sameList(a.values, b.values) &&
  sameList(a.axes, b.axes);

/** An error of the app's own is one for the console: the other buttons are told all the same. */
function call(handler: UseGamepadOptions["onPress"], button: number, pad: GamepadState) {
  try {
    handler?.(button, pad);
  } catch (error) {
    if (typeof reportError === "function") reportError(error);
    else console.error(error);
  }
}

/**
 * The game controllers: which are there, which buttons are down and where the sticks are. Browsers
 * send no event for a button, so this looks in each frame, but only while a controller is there and
 * the page is shown, and it draws only when something has changed.
 */
export function useGamepad({
  deadZone = 0.15,
  onPress,
  onRelease,
}: UseGamepadOptions = {}): UseGamepadReturn {
  const [pads, setPads] = useState(NONE);
  /** The same without waiting for a render. */
  const last = useRef(NONE);
  const visible = usePageVisible();

  const take = useStableCallback((next: readonly GamepadState[], isHeld = false) => {
    const before = last.current;
    if (next.length === before.length && next.every((pad, at) => samePad(pad, before[at]))) return;
    last.current = next;
    setPads(next);
    for (const old of before) {
      const pad = next.find(isOne(old));
      old.buttons.forEach((isDown, button) => {
        if (isDown && !pad?.buttons[button]) call(onRelease, button, pad ?? old);
      });
    }
    for (const pad of next) {
      const old = before.find(isOne(pad));
      pad.buttons.forEach((isDown, button) => {
        if (isDown && !old?.buttons[button] && !isHeld) call(onPress, button, pad);
      });
    }
  });
  const look = useStableCallback(() => take(readPads(deadZone)));
  // What is held down when the component comes was pressed for something else, such as the button that
  // opened it.
  const begin = useStableCallback(() => take(readPads(deadZone), last.current === NONE));

  useFrame(look, visible && pads.length > 0);

  useEffect(() => {
    if (!visible) {
      // No frame comes any more, and a car would drive on by itself.
      take(
        last.current.map((pad) => ({
          ...pad,
          buttons: pad.buttons.map(() => false),
          values: pad.values.map(() => 0),
          axes: pad.axes.map(() => 0),
        })),
      );
      return;
    }
    // One that is there already sends no event.
    begin();
    window.addEventListener("gamepadconnected", look);
    window.addEventListener("gamepaddisconnected", look);
    return () => {
      window.removeEventListener("gamepadconnected", look);
      window.removeEventListener("gamepaddisconnected", look);
    };
  }, [visible, begin, look, take]);

  return { pads };
}
