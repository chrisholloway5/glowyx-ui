"use client";

import { type EffectCallback, useCallback, useEffect, useRef, useState } from "react";
import { useStableCallback } from "./use-stable-callback.js";

/** Keeps TypeScript from guessing the names here. Its own `NoInfer` is missing in older versions. */
type NoInfer<T> = [T][T extends unknown ? 0 : never];

/** What `enter` is given. */
export interface MachineEntry<Event extends string = string> {
  /** Sends an event, but only as long as this state lasts: a late answer changes nothing. */
  send: (event: Event) => void;
  /** Aborted when the state is left. Give it to a request. */
  signal: AbortSignal;
}

/** What one state leads to, and what happens in it. */
export interface MachineState<State extends string = string, Event extends string = string> {
  /** The state that each event leads to. An event that isn't here does nothing. */
  on?: { readonly [E in Event]?: NoInfer<State> } | undefined;
  /** The state that follows by itself after so many milliseconds. */
  after?: { readonly [milliseconds: number]: NoInfer<State> } | undefined;
  /**
   * Runs once the state is entered, as an effect does. What it returns runs when the state is left and
   * when the component goes.
   */
  enter?: ((entry: MachineEntry<NoInfer<Event>>) => ReturnType<EffectCallback>) | undefined;
}

export interface StateMachine<State extends string = string, Event extends string = string> {
  /** The state it begins in. */
  initial: NoInfer<State>;
  states: { readonly [S in State]: MachineState<State, Event> };
}

export interface UseStateMachineOptions<
  State extends string = string,
  Event extends string = string,
> {
  /** Called once for each change. `event` is `null` when the time of a state was up. */
  onChange?: ((state: State, previous: State, event: Event | null) => void) | undefined;
}

export interface UseStateMachineReturn<
  State extends string = string,
  Event extends string = string,
> {
  state: State;
  /** Sends an event. Nothing happens when the present state doesn't know it. */
  send: (event: Event) => void;
  /** Whether the present state knows an event, as for a button. */
  can: (event: Event) => boolean;
}

/** Not by `in`, or "constructor" would be an event. */
function targetOf<State extends string>(state: MachineState<State> | undefined, event: string) {
  const { on } = state ?? {};
  return on && Object.hasOwn(on, event) ? on[event] : undefined;
}

/**
 * Names the states that something can be in and what leads from one to the next, so that the others
 * can't happen: no second request while one is on its way, no "sent" and "failed" at once.
 *
 * The machine may be written in the component: its functions then see the newest props, and a new object
 * begins nothing anew.
 */
export function useStateMachine<State extends string, Event extends string>(
  machine: StateMachine<State, Event>,
  { onChange }: UseStateMachineOptions<NoInfer<State>, NoInfer<Event>> = {},
): UseStateMachineReturn<State, Event> {
  // A new object with each entry, also when a state leads to itself.
  const [now, setNow] = useState<{ readonly state: State }>(() => ({ state: machine.initial }));
  // Two events may come before the next render: the second begins where the first has led.
  const latest = useRef(now);

  const go = useStableCallback((state: State | undefined, event: Event | null) => {
    if (state === undefined || !Object.hasOwn(machine.states, state)) return;
    const previous = latest.current.state;
    latest.current = { state };
    setNow(latest.current);
    onChange?.(state, previous, event);
  });
  const send = useStableCallback((event: Event) => {
    go(targetOf(machine.states[latest.current.state], event), event);
  });

  const enter = useStableCallback((entry: { readonly state: State }) => {
    const { after = {}, enter } = machine.states[entry.state] ?? {};
    const end = new AbortController();
    /** The state may be over already, and React only about to say so. */
    const isHere = () => latest.current === entry && !end.signal.aborted;
    const timers = Object.entries(after)
      // A browser can't wait longer than 24 days, and would go on at once.
      .filter(([time]) => Number(time) < 2 ** 31)
      .map(([time, next]) =>
        setTimeout(() => {
          if (isHere()) go(next as State, null);
        }, Number(time)),
      );
    const leave = enter?.({
      send: (event) => {
        if (isHere()) send(event);
      },
      signal: end.signal,
    });
    return () => {
      for (const timer of timers) clearTimeout(timer);
      end.abort();
      leave?.();
    };
  });
  useEffect(() => enter(now), [enter, now]);

  const { states } = machine;
  const can = useCallback(
    (event: Event) => targetOf(states[now.state], event) !== undefined,
    [states, now],
  );
  return { state: now.state, send, can };
}
