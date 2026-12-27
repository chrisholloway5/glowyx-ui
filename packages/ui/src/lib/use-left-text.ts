import { type FocusEvent, type FocusEventHandler, type RefObject, useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { useStableCallback } from "../hooks/use-stable-callback.js";

export interface LeftText {
  onFocus: () => void;
  onBlur: FocusEventHandler<HTMLElement>;
}

/**
 * When the text that is left in a box is taken, as by a field that makes chips of it: once the focus
 * leaves what `onFocus` and `onBlur` are on, and before the form is sent. Not while another window is
 * in front, whose reader comes back, and not before a press ends: a chip more, or a line that folds,
 * would move Save away from under the mouse. `isLeft` tells whether the focus has gone.
 */
export function useLeftText(
  input: RefObject<HTMLInputElement | null>,
  take: (isLeft: boolean, event: Event) => void,
): LeftText {
  const isPressing = useRef(false);
  const isLeaving = useRef(false);
  const takeNow = useStableCallback((isLeft: boolean, event: Event) =>
    flushSync(() => take(isLeft, event)),
  );
  const beforeSubmit = useStableCallback((event: Event) => {
    if (event.target === input.current?.form) takeNow(false, event);
  });

  useEffect(() => {
    const page = input.current?.ownerDocument;
    // The document sees no form that stands in a shadow root.
    const root = input.current?.getRootNode();
    if (!page || !root) return;
    const onDown = () => {
      isPressing.current = true;
    };
    // Before the click does anything: what it presses may read the value.
    const onClick = (event: Event) => {
      isPressing.current = false;
      if (isLeaving.current) takeNow(true, event);
      isLeaving.current = false;
    };
    // The click comes right after this, or never, if the mouse has moved on to something else.
    const onUp = (event: Event) => {
      setTimeout(onClick, 0, event);
    };
    page.addEventListener("mousedown", onDown, true);
    page.addEventListener("mouseup", onUp, true);
    page.addEventListener("click", onClick, true);
    // Neither comes when the press has dragged something.
    page.addEventListener("drop", onUp, true);
    page.addEventListener("dragend", onUp, true);
    root.addEventListener("submit", beforeSubmit, true);
    return () => {
      page.removeEventListener("mousedown", onDown, true);
      page.removeEventListener("mouseup", onUp, true);
      page.removeEventListener("click", onClick, true);
      page.removeEventListener("drop", onUp, true);
      page.removeEventListener("dragend", onUp, true);
      root.removeEventListener("submit", beforeSubmit, true);
    };
  }, [input, takeNow, beforeSubmit]);

  return {
    onFocus: () => {
      isLeaving.current = false;
    },
    onBlur: ({ currentTarget, relatedTarget, nativeEvent }: FocusEvent<HTMLElement>) => {
      const { activeElement } = currentTarget.getRootNode() as Document | ShadowRoot;
      // With another window in front the page still names the box as the one with the focus.
      if ([relatedTarget, activeElement].some((one) => currentTarget.contains(one))) return;
      if (isPressing.current) isLeaving.current = true;
      else take(true, nativeEvent);
    },
  };
}
