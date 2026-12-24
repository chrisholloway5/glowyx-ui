"use client";

import { type RefObject, useCallback } from "react";
import { useAttach } from "./use-attach.js";
import { useStableCallback } from "./use-stable-callback.js";

type ListenerTarget = "window" | "document" | RefObject<EventTarget | null> | EventTarget | null;

export interface UseEventListenerOptions<T extends ListenerTarget = ListenerTarget> {
  /**
   * What to listen to: `"window"`, `"document"`, a ref, or an object that has events, such as a
   * socket or a MediaQueryList. `null` waits. Default `"window"`.
   */
  target?: T | undefined;
  /** Hears the event on its way down, before what lies inside. Default `false`. */
  capture?: boolean | undefined;
  /**
   * `true` promises not to call `preventDefault`, `false` allows it. Without it the browser decides,
   * and takes `true` for touch and wheel on the window, the document and the body.
   */
  passive?: boolean | undefined;
  /** `false` takes the listener away. Default `true`. */
  enabled?: boolean | undefined;
}

type Heard<T> = T extends "window"
  ? Window
  : T extends "document"
    ? Document
    : T extends { readonly current: infer E }
      ? NonNullable<E>
      : T;

/** The events that an object has an `on…` property for: `onmessage` of a socket gives "message". */
type HandlerEvents<T> = {
  [K in keyof T as K extends `on${infer Name}` ? Name : never]: NonNullable<T[K]> extends (
    event: infer E,
  ) => unknown
    ? E
    : Event;
};

type EventsOf<T> = [T] extends [Window]
  ? WindowEventMap
  : [T] extends [Document]
    ? DocumentEventMap
    : [T] extends [Element]
      ? HTMLElementEventMap
      : HandlerEvents<T>;

function find(target: ListenerTarget): EventTarget | null {
  if (target === "window") return window;
  if (target === "document") return document;
  return target && "current" in target ? target.current : target;
}

/**
 * Listens to an event while the component is mounted. `listener` may be a new function in every
 * render: the newest one runs, and nothing is added anew. In a ref, an element that takes the place
 * of another is found when this component renders.
 *
 * The event's type follows from the target and the name. For an event of your own, write it:
 * `useEventListener<CustomEvent<Item>>("item-added", …)`.
 */
export function useEventListener<
  K extends keyof EventsOf<Heard<NonNullable<T>>>,
  T extends ListenerTarget = "window",
>(
  type: K,
  listener: (event: EventsOf<Heard<NonNullable<T>>>[K]) => void,
  options?: UseEventListenerOptions<T>,
): void;
export function useEventListener<E extends Event = Event>(
  type: string,
  listener: (event: E) => void,
  options?: UseEventListenerOptions,
): void;
export function useEventListener(
  type: string,
  listener: (event: never) => void,
  { target = "window", capture = false, passive, enabled = true }: UseEventListenerOptions = {},
): void {
  const run = useStableCallback(listener as (event: Event) => void);

  const attach = useCallback(
    (from: EventTarget) => {
      // React may draw between two listeners of one event. The click that turned this on would then
      // reach the window later, and be heard as a second one.
      const during = window.event;
      const hear = (event: Event) => {
        if (event !== during) run(event);
      };
      const options = passive === undefined ? { capture } : { capture, passive };
      from.addEventListener(type, hear, options);
      return () => from.removeEventListener(type, hear, options);
    },
    [type, capture, passive, run],
  );

  // useAttach looks after every render, so it finds an element that took another's place. It only
  // hands on what it is given, so this may be any object with events.
  const from = {
    get current() {
      return enabled ? find(target) : null;
    },
  };
  useAttach(from as RefObject<Element | null>, attach);
}
