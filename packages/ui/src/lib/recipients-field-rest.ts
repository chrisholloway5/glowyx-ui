import { type FocusEvent, type FocusEventHandler, type RefObject, useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { useStableCallback } from "../hooks/use-stable-callback.js";

export interface RecipientsRest {
  onFocus: () => void;
  onBlur: FocusEventHandler<HTMLElement>;
}

/**
 * When the text that is left in a box is taken: once the focus leaves what `onFocus` and `onBlur` are
 * on, and before the form is sent. Not while another window is in front, whose reader comes back, and
 * not before a press ends: a chip more, or a line that folds, would move Save away from under the
 * mouse. `isLeft` tells whether the focus has gone.
 */
export function useRecipientsRest(
  input: RefObject<HTMLInputElement | null>,
  take: (isLeft: boolean) => void,
): RecipientsRest {
  const isPressing = useRef(false);
  const isLeaving = useRef(false);
  const takeNow = useStableCallback((isLeft: boolean) => flushSync(() => take(isLeft)));
  const beforeSubmit = useStableCallback((event: Event) => {
    if (event.target === input.current?.form) takeNow(false);
  });

  useEffect(() => {
    const page = input.current?.ownerDocument;
    if (!page) return;
    const onDown = () => {
      isPressing.current = true;
    };
    // Before the click does anything: what it presses may read the recipients.
    const onClick = () => {
      isPressing.current = false;
      if (isLeaving.current) takeNow(true);
      isLeaving.current = false;
    };
    // The click comes right after this, or never, if the mouse has moved on to something else.
    const onUp = () => {
      setTimeout(onClick, 0);
    };
    page.addEventListener("mousedown", onDown, true);
    page.addEventListener("mouseup", onUp, true);
    page.addEventListener("click", onClick, true);
    // Neither comes when the press has dragged something.
    page.addEventListener("drop", onUp, true);
    page.addEventListener("dragend", onUp, true);
    page.addEventListener("submit", beforeSubmit, true);
    return () => {
      page.removeEventListener("mousedown", onDown, true);
      page.removeEventListener("mouseup", onUp, true);
      page.removeEventListener("click", onClick, true);
      page.removeEventListener("drop", onUp, true);
      page.removeEventListener("dragend", onUp, true);
      page.removeEventListener("submit", beforeSubmit, true);
    };
  }, [input, takeNow, beforeSubmit]);

  return {
    onFocus: () => {
      isLeaving.current = false;
    },
    onBlur: ({ currentTarget, relatedTarget }: FocusEvent<HTMLElement>) => {
      const { activeElement } = currentTarget.getRootNode() as Document | ShadowRoot;
      // With another window in front the page still names the box as the one with the focus.
      if ([relatedTarget, activeElement].some((one) => currentTarget.contains(one))) return;
      if (isPressing.current) isLeaving.current = true;
      else take(true);
    },
  };
}
