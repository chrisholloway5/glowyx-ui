"use client";

import {
  type MutableRefObject,
  type Ref,
  type RefCallback,
  useCallback,
  useEffect,
  useReducer,
  useRef,
} from "react";

/** The form a control submits with. Its input is the element, is inside it or comes right after it, and knows a form linked by id. */
function formOf(element: Element | null): HTMLFormElement | null {
  if (!element) return null;
  const candidates = [element, element.querySelector("input"), element.nextElementSibling];
  const input = candidates.find((candidate) => candidate?.matches("input"));
  return (input as HTMLInputElement | undefined)?.form ?? element.closest("form");
}

/**
 * A selector that leads from `from` to `to`. It counts elements of one kind at each level: an open
 * control has extra ones, such as a hidden button to close its list, that its twin starts without.
 */
function pathTo(from: Element, to: Element): string {
  let path = "";
  for (let node = to; node !== from && node.parentElement; node = node.parentElement) {
    const alike = [...node.parentElement.children].filter((el) => el.localName === node.localName);
    path = ` > ${node.localName}:nth-of-type(${alike.indexOf(node) + 1})${path}`;
  }
  return `:scope${path}`;
}

/** The part of a control in `parent` that opened the popup `active` is in. The popup itself is in a portal. */
function openerOf(active: Element, parent: Element): Element | undefined {
  const root = active.getRootNode() as Document | ShadowRoot;
  return [...parent.querySelectorAll("[aria-controls]")].find((opener) =>
    root.getElementById(opener.getAttribute("aria-controls") ?? "")?.contains(active),
  );
}

/**
 * Starts a control again when its form resets: a reset button, or React 19 after a form action.
 * The browser resets the hidden input a control submits, but can't reach what the control shows, so
 * the two would disagree from then on. Put `key` and `ref` on the control's root. An uncontrolled
 * control goes back to its default and a controlled one keeps its value; the focus stays put.
 */
export function useFormReset<E extends Element>(
  forwardedRef?: Ref<E>,
): { key: number; ref: RefCallback<E> } {
  const [key, startAgain] = useReducer((count: number) => count + 1, 0);
  const element = useRef<E | null>(null);
  const cleanUp = useRef<(() => void) | null>(null);
  const focused = useRef<{ element: Element; in: Element; path: string } | null>(null);

  const ref = useCallback(
    (node: E | null) => {
      element.current = node;
      if (typeof forwardedRef === "function") {
        // A ref function may return its own clean-up (React 19), and then expects no call with null.
        if (node === null && cleanUp.current) {
          cleanUp.current();
          cleanUp.current = null;
          return;
        }
        const returned: unknown = forwardedRef(node);
        cleanUp.current = typeof returned === "function" ? (returned as () => void) : null;
      } else if (forwardedRef) {
        (forwardedRef as MutableRefObject<E | null>).current = node;
      }
    },
    [forwardedRef],
  );

  useEffect(() => {
    // The event doesn't leave a shadow root, and a form owns only the controls in its own tree.
    const root = (element.current?.getRootNode() ?? document) as Document | ShadowRoot;
    const onReset = (event: Event) => {
      const form = formOf(element.current);
      if (!form || form !== event.target) return;
      // After the page's own listeners: one of them may call the reset off.
      queueMicrotask(() => {
        if (event.defaultPrevented) return;
        const parent = element.current?.parentElement;
        const active = root.activeElement;
        const from =
          parent && active && (parent.contains(active) ? active : openerOf(active, parent));
        focused.current = from ? { element: active, in: parent, path: pathTo(parent, from) } : null;
        startAgain();
      });
    };
    root.addEventListener("reset", onReset);
    return () => root.removeEventListener("reset", onReset);
  }, []);

  // If the element that had the focus went with the old control, its twin in the same place takes over.
  // biome-ignore lint/correctness/useExhaustiveDependencies: key says that the twin is there
  useEffect(() => {
    const was = focused.current;
    focused.current = null;
    if (!was || was.element.isConnected) return;
    was.in.querySelector<HTMLElement>(was.path)?.focus({ preventScroll: true });
  }, [key]);

  return { key, ref };
}
