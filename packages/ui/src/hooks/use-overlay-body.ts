"use client";

import { type HTMLAttributes, type RefObject, useEffect, useRef, useState } from "react";
import { isFocusable, tabbableIn } from "../lib/tabbable.js";
import { useScrollState } from "./use-scroll-state.js";

export interface UseOverlayBodyOptions {
  /** The id of the window's title. It names the body while the body is a Tab stop. */
  labelledBy?: string | undefined;
}

export interface OverlayBodyProps
  extends Pick<HTMLAttributes<HTMLElement>, "tabIndex" | "role" | "aria-labelledby"> {
  /** `""` while there is more above, for the line under the head. */
  "data-more-above"?: "" | undefined;
  /** `""` while there is more below, for the line over the foot. */
  "data-more-below"?: "" | undefined;
}

export interface UseOverlayBodyReturn<E extends HTMLElement> {
  /** For the element that scrolls. */
  ref: RefObject<E | null>;
  /** To be spread on the same element, before the caller's own props. */
  bodyProps: OverlayBodyProps;
}

/** What can make something in the body focusable, or take that away. */
const attributeFilter = [
  "class",
  "contenteditable",
  "controls",
  "disabled",
  "hidden",
  "href",
  "inert",
  "open",
  "style",
  "tabindex",
];

/**
 * For the scrolling body of a window, together with `overlayFrameClasses.body`. It says whether there is
 * more above and below. While the body overflows and holds nothing that takes the focus, it makes the
 * body itself a Tab stop, or nobody could scroll it with the keyboard.
 */
export function useOverlayBody<E extends HTMLElement = HTMLDivElement>({
  labelledBy,
}: UseOverlayBodyOptions = {}): UseOverlayBodyReturn<E> {
  const ref = useRef<E>(null);
  const { atStart, atEnd, overflowing } = useScrollState({ target: ref, threshold: 1 });
  const [isStop, setIsStop] = useState(false);

  useEffect(() => {
    const body = ref.current;
    if (!body || !overflowing) {
      // Everything fits now. A body that has the focus keeps it, or Tab would begin at the page's top.
      if (!body || body !== focusedIn(body)) {
        setIsStop(false);
        return;
      }
      const leave = () => setIsStop(false);
      body.addEventListener("blur", leave);
      return () => body.removeEventListener("blur", leave);
    }

    let frame = 0;
    const look = () => {
      frame = 0;
      // Taken away from a body that has the focus, the focus would be nowhere.
      if (body !== focusedIn(body)) setIsStop(!holdsStop(body));
    };
    /** Once a frame, however fast the content comes in. */
    const lookSoon = () => {
      frame ||= requestAnimationFrame(look);
    };
    look();
    const changes = new MutationObserver(lookSoon);
    changes.observe(body, { subtree: true, childList: true, attributeFilter });
    body.addEventListener("blur", lookSoon);
    return () => {
      cancelAnimationFrame(frame);
      changes.disconnect();
      body.removeEventListener("blur", lookSoon);
    };
  }, [overflowing]);

  return {
    ref,
    bodyProps: {
      "data-more-above": overflowing && !atStart ? "" : undefined,
      "data-more-below": overflowing && !atEnd ? "" : undefined,
      ...(isStop && {
        tabIndex: 0,
        // A region needs a name.
        role: labelledBy ? "region" : "group",
        "aria-labelledby": labelledBy,
      }),
    },
  };
}

/** Whether Tab stops at anything in it. A long list has a button near its top, and isn't read to its end. */
function holdsStop(body: Element): boolean {
  for (const element of body.querySelectorAll<HTMLElement>("button, a[href], input, [tabindex]")) {
    if (element.tabIndex >= 0 && isFocusable(element)) return true;
  }
  return tabbableIn(body).length > 0;
}

/** What has the focus in the document or the shadow root that `element` is in. */
function focusedIn(element: Element): Element | null {
  return (element.getRootNode() as Document | ShadowRoot).activeElement;
}
