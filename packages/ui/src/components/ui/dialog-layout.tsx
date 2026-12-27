"use client";

import { cn } from "cn";
import { forwardRef, useContext } from "react";
import { useDialogBody } from "../../hooks/use-dialog-body.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { overlayFrameClasses as frame } from "../../lib/overlay-frame.js";
import { WindowLayoutContext } from "../../lib/window-layout.js";

export type DialogBodyProps = PartProps<"div">;

const ScrollingBody = forwardRef<HTMLElement, DialogBodyProps>(function ScrollingBody(props, ref) {
  const body = useDialogBody(ref, { measured: true });
  return usePart("div", "dialog-body", cn(frame.body, frame.leastBody), props, body.ref, {
    ...body.bodyProps,
  });
});

const PlainBody = forwardRef<HTMLElement, DialogBodyProps>(function PlainBody(props, ref) {
  return usePart("div", "dialog-body", "min-w-0", props, ref);
});

/**
 * What stands between DialogHeader and DialogFooter. In a DialogContent with `scroll="body"` it is all
 * that scrolls, so that the title and the buttons stay in view. A form may stand around the body and
 * the footer, with the class `contents`.
 */
export const DialogBody = forwardRef<HTMLElement, DialogBodyProps>(function DialogBody(props, ref) {
  const { framed } = useContext(WindowLayoutContext);
  return framed ? <ScrollingBody {...props} ref={ref} /> : <PlainBody {...props} ref={ref} />;
});
