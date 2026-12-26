"use client";

import { cn } from "cn";
import { forwardRef, type ReactNode, useContext } from "react";
import { useDialogBody } from "../../hooks/use-dialog-body.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { overlayFrameClasses as frame } from "../../lib/overlay-frame.js";
import { WindowLayoutContext } from "../../lib/window-layout.js";
import { DrawerTitle } from "./drawer.js";

export type DrawerBodyProps = PartProps<"div">;

const ScrollingBody = forwardRef<HTMLElement, DrawerBodyProps>(function ScrollingBody(props, ref) {
  const body = useDialogBody(ref, { measured: true });
  return usePart("div", "drawer-body", cn(frame.body, frame.leastBody), props, body.ref, {
    ...body.bodyProps,
  });
});

const PlainBody = forwardRef<HTMLElement, DrawerBodyProps>(function PlainBody(props, ref) {
  return usePart("div", "drawer-body", "min-w-0", props, ref);
});

/**
 * What stands between DrawerHeader, or a DrawerBar, and DrawerFooter. In a DrawerContent with
 * `scroll="body"` it is all that scrolls, so that the title and the buttons stay in view. A form may
 * stand around the body and the footer, with the class `contents`.
 */
export const DrawerBody = forwardRef<HTMLElement, DrawerBodyProps>(function DrawerBody(props, ref) {
  const { framed } = useContext(WindowLayoutContext);
  return framed ? <ScrollingBody {...props} ref={ref} /> : <PlainBody {...props} ref={ref} />;
});

export interface DrawerBarOwnProps {
  /** Before the title: Back, or Previous and Next. */
  start?: ReactNode | undefined;
  /**
   * After the title: the actions. An OverflowList in here puts those that have no room into its menu
   * before the title is cut.
   */
  end?: ReactNode | undefined;
  /** Keeps the line towards the body there always, not only while content is under it. Default `false`. */
  divided?: boolean | undefined;
  /** The title, which names the drawer. */
  children?: ReactNode | undefined;
}

export interface DrawerBarProps
  extends DrawerBarOwnProps,
    Omit<PartProps<"div">, keyof DrawerBarOwnProps> {}

/** A head of one line, 56px high, in place of DrawerHeader: buttons, the title, and actions. */
export const DrawerBar = forwardRef<HTMLElement, DrawerBarProps>(function DrawerBar(
  { start, end, divided = false, children, ...props },
  ref,
) {
  const { framed, closeButton } = useContext(WindowLayoutContext);
  return usePart(
    "div",
    "drawer-bar",
    cn(
      "flex min-h-(--glowyx-drawer-layout-bar-height,--spacing(14)) shrink-0 items-center gap-2 ps-3",
      closeButton ? "pe-12" : "pe-3",
      framed ? divided && frame.headDivided : "-mx-3 -mt-6",
      !framed && divided && "border-b border-border",
      // A phone with very large text has no room for a line of all three: the title gets its own.
      "[@container_overlay-room_(max-width:16rem)]:flex-wrap [@container_overlay-room_(max-width:16rem)]:py-3",
    ),
    {
      ...props,
      children: (
        <>
          {start && (
            <div data-slot="drawer-bar-start" className="flex shrink-0 items-center gap-1">
              {start}
            </div>
          )}
          <DrawerTitle
            // Cut off, it can still be read.
            title={typeof children === "string" ? children : undefined}
            className={cn(
              "min-w-0 flex-auto truncate text-base [@container_overlay-room_(max-width:16rem)]:basis-full [@container_overlay-room_(max-width:16rem)]:whitespace-normal [@container_overlay-room_(max-width:16rem)]:ps-1",
              !start && "ps-3 max-sm:ps-1",
            )}
          >
            {children}
          </DrawerTitle>
          {end && (
            <div
              data-slot="drawer-bar-end"
              // The list gives way first, down to its menu, and only then the title.
              className="flex shrink-0 items-center justify-end gap-1 has-[>[data-slot=overflow-list]]:min-w-9 has-[>[data-slot=overflow-list]]:shrink-999 [&>[data-slot=overflow-list]]:justify-end"
            >
              {end}
            </div>
          )}
        </>
      ),
    },
    ref,
  );
});
