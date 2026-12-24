"use client";

import { type ForwardedRef, type RefCallback, type RefObject, useEffect, useState } from "react";
import { useMergedRefs } from "./use-merged-refs.js";
import { type OverlayBodyProps, useOverlayBody } from "./use-overlay-body.js";

/**
 * `useOverlayBody` for the body of a Dialog, a Drawer or a Bottom Sheet: it takes the caller's ref
 * along, and finds the window's title by itself.
 */
export function useDialogBody(given: ForwardedRef<HTMLElement>): {
  ref: RefCallback<HTMLElement>;
  bodyProps: OverlayBodyProps;
} {
  const [labelledBy, setLabelledBy] = useState<string>();
  const { ref, bodyProps } = useOverlayBody<HTMLElement>({ labelledBy });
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
