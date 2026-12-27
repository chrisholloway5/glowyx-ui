"use client";

import {
  type MutableRefObject,
  type Ref,
  type RefCallback,
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";

/** The form a control submits with. Its input is the element, is inside it or comes right after it, and knows a form linked by id. */
function formOf(element: Element | null): HTMLFormElement | null {
  if (!element) return null;
  // The first that has one: a parent checkbox in a group submits nothing, so it may not be linked.
  for (const node of [element, ...element.querySelectorAll("input"), element.nextElementSibling]) {
    const form = node?.matches("input") && (node as HTMLInputElement).form;
    if (form) return form;
  }
  return element.closest("form");
}

const passed = new WeakMap<Event, Promise<void>>();

/** When `event` has been all through the page: once for every control, so that all start again together. */
function hasPassed(event: Event): Promise<void> {
  const known = passed.get(event) ?? new Promise<void>((done) => setTimeout(done, 0));
  passed.set(event, known);
  return known;
}

/**
 * A selector that leads from `from` to `to`, empty if they are the same. It counts elements of one
 * kind at each level: an open control has extra ones, such as a hidden button to close its list,
 * that its twin starts without.
 */
function pathTo(from: Element, to: Element): string {
  let path = "";
  for (let node = to; node !== from && node.parentElement; node = node.parentElement) {
    const alike = [...node.parentElement.children].filter((el) => el.localName === node.localName);
    path = ` > ${node.localName}:nth-of-type(${alike.indexOf(node) + 1})${path}`;
  }
  return path && `:scope${path}`;
}

/** The part of a control that can have the focus: its root, or the last `part` before its input. */
function focusableOf(element: Element | null, part: string | undefined): Element | undefined {
  if (!element || !part) return element ?? undefined;
  return [...(element.parentElement?.querySelectorAll(part) ?? [])]
    .filter((el) => el.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING)
    .pop();
}

/**
 * Whether `active` is in the popup that `opener` opened, which is in a portal. `opener` names a list,
 * and the focus may be on the frame around it.
 */
function isInPopupOf(opener: Element, active: Element): boolean {
  const root = opener.getRootNode() as Document | ShadowRoot;
  const id = opener.getAttribute("aria-controls");
  const controlled = id ? root.getElementById(id) : null;
  if (!controlled) return false;
  return controlled.contains(active) || (active.contains(controlled) && !active.contains(opener));
}

/** What has the focus now, and the way to it if it is in `own`, or in the popup that a `part` opened. */
function focusFrom(own: Element, part: string | undefined) {
  const { activeElement: element } = own.getRootNode() as Document | ShadowRoot;
  if (element && own.contains(element)) return { own, element, path: pathTo(own, element) };
  return { own, element, path: part && element && isInPopupOf(own, element) ? "" : null };
}

/** Gives a control's element to the ref its user passed. Returns the ref's own clean-up, if it has one. */
function attach<E>(ref: Ref<E> | undefined, node: E | null): (() => void) | null {
  if (typeof ref === "function") {
    const returned: unknown = ref(node);
    return typeof returned === "function" ? (returned as () => void) : null;
  }
  if (ref) (ref as MutableRefObject<E | null>).current = node;
  return null;
}

/**
 * Starts a control again when its form resets: a reset button, or React 19 after a form action.
 * The browser resets the hidden input a control submits, but can't reach what the control shows, so
 * the two would disagree from then on. Put `key` and `ref` on the control's root. An uncontrolled
 * control goes back to its default and a controlled one keeps its value; the focus stays put. A new
 * root that takes the focus gives it back, but a control with a `part` must see to that itself: it
 * heeds `autoFocus` only while `key` is 0.
 *
 * A control without an element around all of it puts `ref` on an input after its parts, and says with
 * the selector `part` which of them takes the focus. Nothing else beside it is the hook's business.
 * `element` is what `ref` is on.
 *
 * A reset passes by while the control matches the selector `busy`: starting again would take a
 * slider's thumb out of the hand that is dragging it.
 */
export function useFormReset<E extends Element>(
  forwardedRef?: Ref<E>,
  { part, busy }: { part?: string | undefined; busy?: string | undefined } = {},
): { key: number; ref: RefCallback<E>; element: { readonly current: E | null } } {
  const [key, startAgain] = useReducer((count: number) => count + 1, 0);
  const element = useRef<E | null>(null);
  const cleanUp = useRef<(() => void) | null>(null);
  // Empty but between a reset and the moment when the control has started again.
  const focused = useRef<ReturnType<typeof focusFrom> | null>(null);

  const ref = useCallback(
    (node: E | null) => {
      element.current = node;
      // A ref function may return its own clean-up (React 19), and then expects no call with null.
      if (node === null && cleanUp.current) {
        cleanUp.current();
        cleanUp.current = null;
        return;
      }
      cleanUp.current = attach(forwardedRef, node);
      // The new control has had its autoFocus and its user's ref by now, and the page's effects come
      // later: if it has the focus, it took it from what still is on the page.
      const was = focused.current;
      if (node && was && was.own !== node && focusFrom(node, undefined).path !== null) {
        if (was.element?.isConnected) (was.element as HTMLElement).focus({ preventScroll: true });
      }
    },
    [forwardedRef],
  );

  useEffect(() => {
    // The event doesn't leave a shadow root, and a form owns only the controls in its own tree.
    const root = (element.current?.getRootNode() ?? document) as Document | ShadowRoot;
    const restart = (event: Event) => {
      // Later, if the reset is still on its way through the page: a listener may call it off, and the
      // browser resets its own inputs last. A microtask can run between two listeners.
      if (event.eventPhase !== Event.NONE) {
        hasPassed(event).then(() => restart(event));
        return;
      }
      if (event.defaultPrevented || (busy && element.current?.matches(busy))) return;
      const own = focusableOf(element.current, part);
      focused.current = own ? focusFrom(own, part) : null;
      startAgain();
    };
    const onReset = (event: Event) => {
      const form = formOf(element.current);
      if (form && form === event.target) queueMicrotask(() => restart(event));
    };
    // The page may move the focus before React has replaced the control, into the old one even.
    const onFocus = () => {
      const was = focused.current;
      if (was?.own.isConnected) focused.current = focusFrom(was.own, part);
    };
    // On its way down, so that a page that stops the event on its way up doesn't hide it.
    root.addEventListener("reset", onReset, true);
    root.addEventListener("focusin", onFocus, true);
    return () => {
      root.removeEventListener("reset", onReset, true);
      root.removeEventListener("focusin", onFocus, true);
    };
  }, [part, busy]);

  // If the element that had the focus went with the old control, its twin in the same place takes
  // over, unless the page has moved the focus since.
  // biome-ignore lint/correctness/useExhaustiveDependencies: key says that the twin is there
  useEffect(() => {
    const was = focused.current;
    focused.current = null;
    if (!was || was.path === null || was.element?.isConnected) return;
    // A slider hides its thumbs until it has measured them, in a microtask that it queued before this one.
    queueMicrotask(() => {
      const own = focusableOf(element.current, part);
      // A group stays, so nothing went with it.
      if (!own || own === was.own) return;
      const { activeElement, body } = own.ownerDocument;
      if (activeElement && activeElement !== body) return;
      const twin = was.path ? own.querySelector(was.path) : own;
      (twin as HTMLElement | null)?.focus({ preventScroll: true });
    });
  }, [key, part]);

  return { key, ref, element };
}

/**
 * The value of a control that holds other parts of the page, such as a group. It goes back to its
 * default when `key` of useFormReset changes, so the control needs no `key` of its own, which would
 * throw away the state of everything in it. A `value` from the owner wins. A value that is the
 * `same` as the default stays: a Field takes any other for an answer, and drops a server's error.
 */
export function useResetValue<Value>(
  key: number,
  value: Value | undefined,
  defaultValue: Value,
  same: (a: Value, b: Value) => boolean = Object.is,
): [Value, (next: Value) => void] {
  const [own, setOwn] = useState(() => defaultValue);
  const [seen, setSeen] = useState(key);
  if (seen !== key) {
    setSeen(key);
    if (!same(own, defaultValue)) setOwn(() => defaultValue);
  }
  return [value === undefined ? own : value, (next) => setOwn(() => next)];
}

/**
 * What the owner of a control says. One who has given a value is in charge from then on: undefined is
 * then `empty`. Without this, `useResetValue` would bring back what the user did last.
 */
export function useOwnerValue<Value>(value: Value | undefined, empty: Value): Value | undefined {
  const [owned, setOwned] = useState(value !== undefined);
  if (value !== undefined && !owned) setOwned(true);
  return value === undefined && owned ? empty : value;
}
