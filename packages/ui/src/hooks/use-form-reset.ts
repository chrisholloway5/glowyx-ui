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

/** Which child to follow at each level to get from `from` to `to`. */
function pathTo(from: Element, to: Element): number[] {
  const path: number[] = [];
  for (let node = to; node !== from && node.parentElement; node = node.parentElement) {
    path.unshift([...node.parentElement.children].indexOf(node));
  }
  return path;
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
  const focused = useRef<{ in: Element; path: number[] } | null>(null);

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
        focused.current =
          parent && active && parent.contains(active)
            ? { in: parent, path: pathTo(parent, active) }
            : null;
        startAgain();
      });
    };
    root.addEventListener("reset", onReset);
    return () => root.removeEventListener("reset", onReset);
  }, []);

  // The control that had the focus has been replaced by its twin, in the same place.
  // biome-ignore lint/correctness/useExhaustiveDependencies: key says that the twin is there
  useEffect(() => {
    let twin: Element | undefined = focused.current?.in;
    for (const index of focused.current?.path ?? []) twin = twin?.children[index];
    focused.current = null;
    (twin as HTMLElement | undefined)?.focus({ preventScroll: true });
  }, [key]);

  return { key, ref };
}
