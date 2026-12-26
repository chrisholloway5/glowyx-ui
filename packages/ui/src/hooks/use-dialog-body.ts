"use client";

import { type ForwardedRef, type RefCallback, type RefObject, useEffect, useState } from "react";
import { useAttach } from "./use-attach.js";
import { useMergedRefs } from "./use-merged-refs.js";
import { type OverlayBodyProps, useOverlayBody } from "./use-overlay-body.js";

const CONTENT = "--glowyx-overlay-content";

/** Writes on the body how high its content is, for `overlayFrameClasses.leastBody`. */
function measure(body: HTMLElement) {
  const least = Number.parseFloat(getComputedStyle(body).minHeight) || 0;
  // Held open by its least height, it doesn't show that its content has got shorter.
  const isHeld = body.scrollHeight <= body.clientHeight && body.offsetHeight <= least + 1;
  const window = body.closest('[role="dialog"], [role="alertdialog"]');
  const place = window?.scrollTop ?? 0;
  if (isHeld) body.style.setProperty(CONTENT, "0px");
  const lines = body.offsetHeight - body.clientHeight;
  body.style.setProperty(CONTENT, `${body.scrollHeight + lines}px`);
  // For that moment the window may have been too short for the place it was scrolled to.
  if (window && window.scrollTop !== place) window.scrollTop = place;
}

/** Measures now, and after each change of the body's size or of what is in it. */
function watch(body: HTMLElement) {
  measure(body);
  if (typeof ResizeObserver === "undefined") return;
  let frame = 0;
  // In the next frame: a size that changes in the middle of the browser's round of new sizes is an error.
  const soon = () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      measure(body);
    });
  };
  const sizes = new ResizeObserver(soon);
  const observe = () => {
    sizes.disconnect();
    for (const element of [body, ...body.children]) sizes.observe(element);
  };
  const children = new MutationObserver(observe);
  children.observe(body, { childList: true });
  observe();
  return () => {
    cancelAnimationFrame(frame);
    sizes.disconnect();
    children.disconnect();
  };
}
const leave = () => undefined;

/**
 * `useOverlayBody` for the body of a Dialog, a Drawer or a Bottom Sheet: it takes the caller's ref
 * along, and finds the window's title by itself. `measured` is for a body with `leastBody` in its classes.
 */
export function useDialogBody(
  given: ForwardedRef<HTMLElement>,
  { measured = false }: { measured?: boolean | undefined } = {},
): {
  ref: RefCallback<HTMLElement>;
  bodyProps: OverlayBodyProps;
} {
  const [labelledBy, setLabelledBy] = useState<string>();
  const { ref, bodyProps } = useOverlayBody<HTMLElement>({ labelledBy });
  useAttach(ref, measured ? watch : leave);
  // After every render: the title may come, go or change its id. The body needs the name only once it
  // overflows, and it renders again then.
  // eslint-disable-next-line -- what it depends on is chosen on purpose
  useEffect(() => {
    const window = ref.current?.closest('[role="dialog"], [role="alertdialog"]');
    setLabelledBy(window?.getAttribute("aria-labelledby") ?? undefined);
  });
  // React 18 types a ref without the null that it has before.
  return { ref: useMergedRefs(ref as RefObject<HTMLElement>, given), bodyProps };
}
