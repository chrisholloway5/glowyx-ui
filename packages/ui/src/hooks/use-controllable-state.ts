"use client";

import { useEffect, useInsertionEffect, useRef, useState } from "react";
import { useStableCallback } from "./use-stable-callback.js";

export interface ControllableStateOptions<T, Details extends unknown[] = []> {
  /** The value, when the owner holds it. `undefined` leaves it to the component; `null` is a value. */
  value?: T | undefined;
  /** What the component begins with when it holds the value itself, or a function that makes it. */
  defaultValue: T | (() => T);
  /** Called once in the event that asks for another value, with the details `setValue` was given. */
  onValueChange?: ((value: T, ...details: Details) => void) | undefined;
  /** What your component calls the value, for the warning in development. Default `"value"`. */
  name?: string | undefined;
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warnOfSwitch(name: string, controlled: boolean): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  const initial = `default${name.charAt(0).toUpperCase()}${name.slice(1)}`;
  console.warn(
    controlled
      ? `Glowyx UI: \`${name}\` was undefined at first and now has a value, so the component's own state gives way to it. Pass \`${name}\` from the start, with null for an empty one, or only \`${initial}\`.`
      : `Glowyx UI: \`${name}\` had a value and is now undefined, so the component goes on with its own state. Pass null for an empty \`${name}\`, or only \`${initial}\` from the start.`,
  );
}

/**
 * State that a component keeps itself, or leaves to its owner when it is given a `value`. The setter
 * takes the next value or a function of the last one, and keeps its identity. Call it in events and
 * effects, never while rendering.
 */
export function useControllableState<T, Details extends unknown[] = []>(
  options: ControllableStateOptions<T, Details>,
): [value: T, setValue: (next: T | ((last: T) => T), ...details: Details) => void] {
  const { value, defaultValue, onValueChange, name = "value" } = options;
  const controlled = value !== undefined;
  const [own, setOwn] = useState(defaultValue);
  const [, askOwner] = useState({});
  const current = controlled ? value : own;

  /** What was last asked for, in a box as it may be null. A second change in one event builds on it. */
  const asked = useRef<{ value: T } | null>(null);
  // With this render the owner has answered. Our own state needs no answer: it is what was asked.
  useInsertionEffect(() => {
    if (controlled) asked.current = null;
  });

  const began = useRef({ controlled, warned: false });
  useEffect(() => {
    if (began.current.controlled === controlled || began.current.warned) return;
    began.current.warned = true;
    warnOfSwitch(name, controlled);
  }, [controlled, name]);

  const setValue = useStableCallback((next: T | ((last: T) => T), ...details: Details) => {
    const last = asked.current ? asked.current.value : current;
    const wanted = typeof next === "function" ? (next as (last: T) => T)(last) : next;
    if (Object.is(wanted, last)) return;
    asked.current = { value: wanted };
    // An owner who refuses may not render, and what was asked for would count for ever.
    if (controlled) askOwner({});
    else setOwn(() => wanted);
    onValueChange?.(wanted, ...details);
  });

  return [current, setValue];
}
